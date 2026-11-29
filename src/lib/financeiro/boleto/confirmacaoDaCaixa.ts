/**
 * CAIXA-VINCULAR-01 · CONFIRMAÇÃO ALINHADA (Chat 29/11 11:03 (1)(2); PADRÃO-UI §4) — UMA tabela Campo · No arquivo · No sistema · ✓/≠, as
 * linhas SEMPRE na mesma ordem (Documento/nº · Emitente/Fornecedor · Vencimento · Valor · Parcela · Fazenda · Status · Descrição), a
 * diferença marcada NA linha. NOTA PARCELADA (NF 763.360 Alta Genetics, NJ: 2.808,00 = 8 × 351,00): a parcela se compara com a parcela e o
 * total com a soma das N — nunca "valor difere 87,5%"; só "difere" quando nem o total nem a parcela batem. PURA.
 */
import { avaliar, dataBR, mesmoNumero, type LidoParaVincular, type LancamentoParaVincular } from './vincularDaCaixa';
import type { DocumentoLido } from './documentoLido';

export type Marca = 'ok' | 'difere' | null;
export interface CelulaDoSistema { texto: string; marca: Marca; titulo?: string }
export interface LinhaDaConfirmacao { campo: string; arquivo: string; sistema: CelulaDoSistema[] }
export interface AlvoDaConfirmacao extends LancamentoParaVincular {
  fazenda: string | null; documentos: string[]; parcelamento?: { k: number; n: number; soma: number; ids: string[] } | null;
}

const valorBR = (v: number | null | undefined) => (v == null ? '—' : Math.abs(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const STATUS: Record<string, string> = { previsto: 'Previsto', programado: 'Programado', agendado: 'Agendado', realizado: 'Pago', conciliado: 'Conciliado' };
const MEIO = 0.005;

/** a NF é o TOTAL do parcelamento do alvo (a soma das N bate com o valor da nota) */
export function notaDoParcelamento(lido: Pick<LidoParaVincular, 'valor'>, a: AlvoDaConfirmacao): boolean {
  return !!a.parcelamento && a.parcelamento.n > 1 && lido.valor != null && Math.abs(a.parcelamento.soma - lido.valor) <= MEIO + 0.005 * a.parcelamento.n;
}

/** "8 × 351,00" quando as N são iguais; senão "soma das 8" */
function fracao(a: AlvoDaConfirmacao): string {
  const p = a.parcelamento;
  if (!p) return '';
  return Math.abs(p.soma - p.n * Math.abs(a.valor)) <= MEIO * p.n ? `${p.n} × ${valorBR(a.valor)}` : `soma das ${p.n}`;
}

export function linhasDaConfirmacao(lido: LidoParaVincular & { arquivo: string }, doc: DocumentoLido | null, alvos: readonly AlvoDaConfirmacao[]): LinhaDaConfirmacao[] {
  const cel = (f: (a: AlvoDaConfirmacao) => CelulaDoSistema) => alvos.map(f);
  const numeroLido = doc?.numero ?? lido.numeroDoc ?? null;
  const linhas: LinhaDaConfirmacao[] = [
    { campo: 'Documento / nº', arquivo: doc?.rotulo ?? (numeroLido ? `nº ${numeroLido}` : lido.arquivo),
      sistema: cel((a) => {
        const texto = [a.numeroDocumento ? `nº ${a.numeroDocumento}` : null, a.documentos.length ? a.documentos.join(' · ') : null].filter(Boolean).join(' · ') || 'nenhum';
        const bate = !!numeroLido && (mesmoNumero(numeroLido, a.numeroDocumento) || a.documentos.some((d) => mesmoNumero(numeroLido, d.replace(/ · \d+ arquivos$/, ''))));
        return { texto, marca: bate ? 'ok' : null };
      }) },
    { campo: 'Emitente / Fornecedor', arquivo: lido.nome ?? (lido.documento ? lido.documento : 'não lido'),
      sistema: cel((a) => {
        const b = avaliar(lido, a).beneficiario;
        return { texto: a.fornecedor ?? '—', marca: b ? 'ok' : lido.documento ? 'difere' : null, titulo: b ? undefined : lido.documento ? 'outro fornecedor' : 'fornecedor não lido no documento' };
      }) },
    { campo: 'Vencimento', arquivo: dataBR(lido.vencimento),
      sistema: cel((a) => ({ texto: dataBR(a.vencimento), marca: lido.vencimento && a.vencimento ? (lido.vencimento.slice(0, 10) === a.vencimento.slice(0, 10) ? 'ok' : 'difere') : null })) },
    { campo: 'Valor', arquivo: valorBR(lido.valor) + (alvos.some((a) => notaDoParcelamento(lido, a)) ? ' (total da NF)' : ''),
      sistema: cel((a) => {
        if (notaDoParcelamento(lido, a)) return { texto: `${valorBR(a.valor)} (parcela)`, marca: 'ok', titulo: `NF total ${valorBR(lido.valor)} = ${fracao(a)}` };
        return { texto: valorBR(a.valor), marca: lido.valor == null ? null : Math.abs(Math.abs(a.valor) - lido.valor) <= MEIO ? 'ok' : 'difere' };
      }) },
  ];
  if (alvos.some((a) => a.parcelamento)) {
    linhas.push({ campo: 'Parcela', arquivo: alvos.some((a) => notaDoParcelamento(lido, a)) ? `NF total ${valorBR(lido.valor)}` : '—',
      sistema: cel((a) => (a.parcelamento
        ? { texto: `${a.parcelamento.k}/${a.parcelamento.n}${notaDoParcelamento(lido, a) ? ` · NF = ${fracao(a)}` : ` · soma ${valorBR(a.parcelamento.soma)}`}`,
            marca: notaDoParcelamento(lido, a) ? 'ok' : null }
        : { texto: 'à vista', marca: null })) });
  }
  linhas.push(
    { campo: 'Fazenda', arquivo: '—', sistema: cel((a) => ({ texto: a.fazenda ?? '—', marca: null })) },
    { campo: 'Status', arquivo: '—', sistema: cel((a) => ({ texto: `${STATUS[a.status] ?? a.status}${a.pagamento && (a.status === 'realizado' || a.status === 'conciliado') ? ` em ${dataBR(a.pagamento)}` : ''}`, marca: null })) },
    { campo: 'Descrição', arquivo: lido.arquivo, sistema: cel((a) => ({ texto: a.descricao ?? '—', marca: null })) },
  );
  return linhas;
}
