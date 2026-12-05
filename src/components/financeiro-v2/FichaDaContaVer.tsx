/**
 * CADASTROS-PADRAO-01 — o modo VER da conta/cartão (mock aprovado, Gabriel 15:42; Chat 15:48 "abas iguais nos 2 modos"): as MESMAS abas do
 * modo EDITAR, cada uma como ficha de banco (rótulo cinza + valor, seções com linha fina). Só LÊ o formulário que o modal já montou
 * (`formularioDaConta`) — nenhuma leitura própria; os nomes (banco, fazenda, titular, conta que paga) chegam prontos do modal.
 * ⚠ O FINAL do cartão aparece "•••• 3146" — o número inteiro nunca existe no sistema. O CPF do titular aparece mascarado (***.214.004-**).
 */
import { SecaoDaFicha, type ItemDaFicha } from '@/components/cadastro/FichaVer';
import { formatIsoToBr } from '@/components/ui/date-picker';
import { formatarDocumento } from '@/lib/fornecedores/fornecedorTexto';
import {
  brl, diaDoCampo, documentoMascarado, ROTULO_FIM_DE_SEMANA, ROTULO_FORMA_FATURA, type CampoQueFalta, type FormularioConta,
} from '@/lib/financeiro/contasBancarias';

export type AbaDaFichaVer = 'dados' | 'gerente' | 'saldo' | 'importacao';

/** CONTAS-TITULAR-COLUNA-01: a MESMA máscara da lista e do Exportar (`documentoMascarado`); documento de outro tamanho, como a tela escreve */
export function documentoNaFicha(doc: string): string {
  return documentoMascarado(doc) || formatarDocumento(doc);
}

export const finalNaFicha = (f: string): string => (f.trim() ? `•••• ${f.trim()}` : '');

const ROTULO_TIPO: Record<FormularioConta['tipo'], string> = { cc: 'conta corrente', inv: 'investimento', cartao: 'cartão de crédito', caixa: 'caixa físico' };
const ROTULO_FORMATO: Record<string, string> = { ofx: 'OFX', planilha: 'planilha', pdf: 'PDF', sem_extrato: 'sem extrato' };

export interface NomesDaFicha {
  banco: string; bandeira: string; fazenda: string; titular: string; titularDocumento: string; pagaPela: string; vinculada: string; comprovante: string;
}

export function FichaDaContaVer({ aba, form, nomes, faltas }: {
  aba: AbaDaFichaVer; form: FormularioConta; nomes: NomesDaFicha; faltas: readonly CampoQueFalta[];
}) {
  const f = new Set(faltas);
  const cartao = form.tipo === 'cartao';
  const caixa = form.tipo === 'caixa';
  const dia = (v: string) => { const d = diaDoCampo(v); return d == null ? '' : `dia ${String(d).padStart(2, '0')}`; };

  if (aba === 'dados') {
    const identificacao: ItemDaFicha[] = [
      { rotulo: 'Nome da conta', valor: form.nome, span: 2, testId: 'ver-nome' },
      { rotulo: 'Código · apelido', valor: [form.codigo, form.apelido].filter(s => s.trim()).join(' · '), testId: 'ver-codigo' },
      { rotulo: 'Situação', valor: form.ativa ? 'ativa' : 'inativa', testId: 'ver-situacao' },
      { rotulo: 'Inativa desde', valor: !form.ativa && form.inativaDesde ? formatIsoToBr(form.inativaDesde) : '', data: true, testId: 'ver-inativa-desde' },
      { rotulo: 'Tipo', valor: ROTULO_TIPO[form.tipo], testId: 'ver-tipo' },
      { rotulo: 'Fazenda', valor: nomes.fazenda, testId: 'ver-fazenda' },
    ];
    const banco: ItemDaFicha[] = cartao ? [
      { rotulo: 'Banco emissor', valor: nomes.banco, falta: f.has('banco'), span: 2, testId: 'ver-banco' },
      { rotulo: 'Final', valor: finalNaFicha(form.cartaoFinal), falta: f.has('final'), numero: true, testId: 'ver-final' },
      { rotulo: 'Bandeira', valor: nomes.bandeira, testId: 'ver-bandeira' },
      { rotulo: 'Limite', valor: form.limite != null ? brl(form.limite) : '', numero: true, testId: 'ver-limite' },
      { rotulo: 'Fecha', valor: dia(form.diaFechamento), falta: f.has('fechamento'), numero: true, testId: 'ver-fecha' },
      { rotulo: 'Vence', valor: dia(form.diaVencimento), falta: f.has('vencimento'), numero: true, testId: 'ver-vence' },
      { rotulo: 'Fim de semana', valor: form.fimDeSemana ? ROTULO_FIM_DE_SEMANA[form.fimDeSemana] : '', testId: 'ver-fim-de-semana' },
      { rotulo: 'Conta que paga a fatura', valor: nomes.pagaPela, falta: f.has('pagaPela'), span: 2, testId: 'ver-paga-pela' },
      { rotulo: 'Como paga', valor: form.formaPagamentoFatura ? ROTULO_FORMA_FATURA[form.formaPagamentoFatura] : '', testId: 'ver-como-paga' },
    ] : caixa ? [] : [
      { rotulo: 'Banco', valor: nomes.banco, falta: f.has('banco'), span: 2, testId: 'ver-banco' },
      { rotulo: 'Agência', valor: form.agencia, falta: f.has('agencia'), numero: true, testId: 'ver-agencia' },
      { rotulo: 'Conta e dígito', valor: form.contaComDigito, falta: f.has('conta'), numero: true, testId: 'ver-conta' },
      { rotulo: 'Chave Pix', valor: form.chavePix, span: 2, testId: 'ver-pix' },
    ];
    const titular: ItemDaFicha[] = caixa ? [] : [
      { rotulo: 'Titular', valor: nomes.titular, falta: f.has('titular'), span: 2, testId: 'ver-titular' },
      { rotulo: 'CPF ou CNPJ', valor: nomes.titularDocumento ? documentoNaFicha(nomes.titularDocumento) : '', numero: true, testId: 'ver-titular-documento' },
    ];
    return (<>
      <SecaoDaFicha titulo="Identificação" itens={identificacao} testId="ver-identificacao" />
      {!caixa && <SecaoDaFicha titulo={cartao ? 'Cartão e fatura' : 'Dados bancários'} dica={cartao ? 'só o final (4 dígitos), nunca o número inteiro' : undefined}
        itens={[...banco, ...titular]} testId="ver-dados-bancarios" />}
      <SecaoDaFicha titulo="Observação" itens={[{ rotulo: 'Observação', valor: form.observacao, span: 4, testId: 'ver-observacao' }]} testId="ver-observacao-bloco" />
    </>);
  }

  if (aba === 'gerente') return (<>
    <SecaoDaFicha titulo="Gerente" colunas={3} testId="ver-gerente" itens={[
      { rotulo: 'Nome', valor: form.gerenteNome }, { rotulo: 'Telefone', valor: form.gerenteTelefone, numero: true },
      { rotulo: 'Celular ou WhatsApp', valor: form.gerenteCelular, numero: true }, { rotulo: 'E-mail', valor: form.gerenteEmail, span: 2 },
      { rotulo: 'Desde', valor: form.gerenteDesde ? formatIsoToBr(form.gerenteDesde) : '', data: true },
    ]} />
    <SecaoDaFicha titulo="Agência" colunas={3} testId="ver-agencia-bloco" itens={[
      { rotulo: 'Endereço', valor: form.agenciaEndereco, span: 2 }, { rotulo: 'Cidade e UF', valor: form.agenciaCidadeUf },
      { rotulo: 'Telefone da agência', valor: form.agenciaTelefone, numero: true }, { rotulo: 'Outro contato', valor: form.agenciaOutroContato, span: 2 },
      { rotulo: 'Observação de contato', valor: form.agenciaObservacao, span: 3 },
    ]} />
  </>);

  if (aba === 'saldo') return (
    <SecaoDaFicha titulo="Ponto de partida da conta" colunas={2} testId="ver-saldo" itens={[
      { rotulo: 'Saldo em', valor: form.saldoEm ? formatIsoToBr(form.saldoEm) : '', falta: true, data: true, testId: 'ver-saldo-em' },
      { rotulo: 'Saldo inicial', valor: form.saldoInicial != null ? brl(form.saldoInicial) : '', falta: true, numero: true, testId: 'ver-saldo-inicial' },
      { rotulo: 'Comprovante do saldo', valor: nomes.comprovante, span: 2, testId: 'ver-comprovante' },
    ]} />
  );

  return (
    <SecaoDaFicha titulo="Como a conta é reconhecida na importação" colunas={3} testId="ver-importacao" itens={[
      { rotulo: 'Nomes no extrato ou na planilha', valor: form.nomesReconhecimento.join(' · '), span: 3, testId: 'ver-nomes' },
      { rotulo: 'Formato do extrato', valor: form.formato ? ROTULO_FORMATO[form.formato] ?? '' : '', testId: 'ver-formato' },
      ...(form.tipo === 'cc' || form.tipo === 'inv'
        ? [{ rotulo: form.tipo === 'inv' ? 'Conta corrente onde esta vive' : 'Investimento que vive dentro desta', valor: nomes.vinculada, span: 2 as const }] : []),
    ]} />
  );
}
