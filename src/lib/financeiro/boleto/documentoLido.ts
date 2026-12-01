/**
 * CAIXA-VINCULAR-01 · "O DOCUMENTO MANDA" (Gabriel 28/11; Chat 29/11 10:33, caso Energisa da Santa Rita) — o que a Caixa LEU de um arquivo,
 * no formato de documento (o tipo certo e os dados para o cadastro do documento) e o que ele MUDA no lançamento escolhido. PURA.
 *   · fatura de consumo (NF3e) → NF (chave, nº, série, emitente CNPJ, valor, vencimento, linha digitável → Boleto);
 *   · guia do FGTS (GFD) → Guia (valor, vencimento, Pix copia e cola → PIX);
 *   · NF-e → NF (chave, nº, emitente, valor, 1º vencimento);
 *   · nada lido (PDF escaneado, folha…) → null: a tela diz o que faltou e o operador escolhe o tipo.
 * O BOLETO segue o caminho dele (ligar + `fn_boleto_programar`, 113640); aqui são os outros.
 */
import type { LinhaDaCaixa } from './caixaPorEmail';
import { dataBR, type LancamentoParaVincular } from './vincularDaCaixa';

export type EspecieDoDocumento = 'nf' | 'boleto' | 'guia' | 'comprovante' | 'recibo' | 'outro';
export const ROTULO_DA_ESPECIE: Record<EspecieDoDocumento, string> = {
  nf: 'Nota fiscal', boleto: 'Boleto', guia: 'Guia', comprovante: 'Comprovante', recibo: 'Recibo', outro: 'Outro',
};
export interface DocumentoLido {
  especie: EspecieDoDocumento;
  rotulo: string;
  numero: string | null; serie: string | null; chave: string | null; emissao: string | null;
  valor: number | null; vencimento: string | null;
  emitenteNome: string | null; emitenteDocumento: string | null;
  /** o que o documento traz para pagar: a linha digitável (Boleto) ou o Pix copia e cola (PIX) */
  forma: 'Boleto' | 'PIX' | null; dados: string | null;
  origemVencimento: 'nota' | 'boleto';
}

const soDigitos = (s: string | null | undefined) => (s ?? '').replace(/\D/g, '');
const numeroComPontos = (n: string) => soDigitos(n).replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** o documento que a linha LEU (null = nada que mande no lançamento) */
export function documentoDaLinha(l: LinhaDaCaixa): DocumentoLido | null {
  if (l.fatura) {
    const f = l.fatura;
    return {
      especie: 'nf', rotulo: `Conta de energia (NF3e) nº ${numeroComPontos(f.numero)} série ${f.serie}`,
      numero: f.numero, serie: f.serie, chave: f.chave, emissao: null, valor: f.valor, vencimento: f.vencimento,
      emitenteNome: f.concessionaria.nome, emitenteDocumento: soDigitos(f.concessionaria.cnpj) || null,
      forma: f.linhaDigitavel ? 'Boleto' : null, dados: f.linhaDigitavel ?? null, origemVencimento: 'nota',
    };
  }
  if (l.gfd) {
    const g = l.gfd;
    return {
      especie: 'guia', rotulo: `Guia do FGTS ${g.competencia.slice(5, 7)}/${g.competencia.slice(0, 4)}`,
      numero: g.identificador, serie: null, chave: null, emissao: null, valor: g.valor, vencimento: g.vencimento,
      emitenteNome: null, emitenteDocumento: null, forma: g.pix ? 'PIX' : null, dados: g.pix ?? null, origemVencimento: 'boleto',
    };
  }
  /* CAIXA-DANFSE-01: a NFS-e entra como NF (as espécies novas do lançamento ainda não existem; o selo a diz NFS-e) com o nº, a emissão, o
     valor e o prestador (CNPJ → o fornecedor). Sem vencimento (a NFS-e não tem): o do lançamento fica. O código de verificação NÃO é chave. */
  if (l.nfse) {
    const n = l.nfse;
    return {
      especie: 'nf', rotulo: `NFS-e nº ${n.numero}`, numero: n.numero, serie: null, chave: null, emissao: n.emissao,
      valor: n.valor, vencimento: null, emitenteNome: n.emitente.nome, emitenteDocumento: n.emitente.documento,
      forma: null, dados: null, origemVencimento: 'nota',
    };
  }
  if (l.nota) {
    const n = l.nota;
    return {
      especie: 'nf', rotulo: `NF-e nº ${numeroComPontos(n.numero)}`, numero: n.numero, serie: null, chave: n.chave, emissao: null,
      valor: n.valor, vencimento: n.vencimento, emitenteNome: n.emitente, emitenteDocumento: soDigitos(n.chave.slice(6, 20)) || null,
      forma: null, dados: null, origemVencimento: 'nota',
    };
  }
  return null;
}

/** o que faltou ler num arquivo que não deu documento (a tela diz e o operador escolhe o tipo) */
export function oQueFaltou(l: LinhaDaCaixa): string[] {
  if (documentoDaLinha(l) || l.boleto) return [];
  return ['tipo do documento', 'valor', 'vencimento', 'emitente'];
}

const valorBR = (v: number | null | undefined) => (v == null ? '—' : Math.abs(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const STATUS: Record<string, string> = { previsto: 'Previsto', programado: 'Programado', agendado: 'Agendado', realizado: 'Pago', conciliado: 'Conciliado' };
const mascarar = (doc: string) => (doc.length === 14 ? `${doc.slice(0, 2)}.${doc.slice(2, 5)}.${doc.slice(5, 8)}/${doc.slice(8, 12)}-${doc.slice(12)}` : doc);

export interface MudancaDoLancamento { campo: string; hoje: string; depois: string; muda: boolean }
/** a confirmação LADO A LADO: o lançamento hoje × com o documento (o documento manda; só previsto/programado mudam) */
export function mudancasDoDocumento(d: DocumentoLido, alvo: LancamentoParaVincular & { documentos?: string[] }): MudancaDoLancamento[] {
  const muda = alvo.status === 'previsto' || alvo.status === 'programado';
  const linhas: MudancaDoLancamento[] = [];
  const valorDepois = muda && d.valor != null ? d.valor : Math.abs(alvo.valor);
  linhas.push({ campo: 'Valor', hoje: valorBR(alvo.valor), depois: valorBR(valorDepois), muda: Math.abs(valorDepois - Math.abs(alvo.valor)) > 0.005 });
  const vencDepois = muda && d.vencimento ? d.vencimento : alvo.vencimento;
  linhas.push({ campo: 'Vencimento', hoje: dataBR(alvo.vencimento), depois: dataBR(vencDepois), muda: vencDepois !== alvo.vencimento });
  const statusDepois = alvo.status === 'previsto' ? 'programado' : alvo.status;
  linhas.push({ campo: 'Status', hoje: STATUS[alvo.status] ?? alvo.status, depois: STATUS[statusDepois] ?? statusDepois, muda: statusDepois !== alvo.status });
  if (muda && d.forma) linhas.push({ campo: 'Forma', hoje: '—', depois: d.forma === 'PIX' ? 'PIX (copia e cola da guia)' : 'Boleto (linha digitável)', muda: true });
  if (d.emitenteDocumento && !soDigitos(alvo.documento)) {
    linhas.push({ campo: 'Fornecedor', hoje: `${alvo.fornecedor ?? '—'} · sem CNPJ`, depois: `ganha o CNPJ ${mascarar(d.emitenteDocumento)}`, muda: true });
  }
  linhas.push({ campo: 'Documento', hoje: alvo.documentos?.length ? alvo.documentos.join(' · ') : 'nenhum', depois: `+ ${d.rotulo}`, muda: true });
  return linhas;
}
