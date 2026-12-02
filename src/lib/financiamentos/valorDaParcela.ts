/**
 * PARCELA-LEVAR-ALTERACAO-01 — o caso real da Belpremium (Chat 02/12 08:16; Gabriel 08:10, NJ, parcela 1/6 no Ourocard): ele digitou
 * 1.560,06 no "Valor (R$)" querendo o TOTAL da compra, mas o campo é a PARCELA. PURO, em CENTAVOS inteiros:
 *  (1) o rótulo diz que é a parcela ("Valor da parcela 1/6") e a compra aparece ("compra: R$ X em 6×");
 *  (2) a tabela de parcelas da aba Pagamento mostra a PRÉVIA do que o Salvar vai gravar (a parcela mudada marcada + o total novo);
 *  (3) a opção explícita "todas as não pagas para R$ Y (total Z)" — a MESMA `fn_parcelamento_editar_parcelas` da lista final;
 *  (4) parcela de CARTÃO não "vence" (é paga pela fatura): "na fatura de dd/mm" / "paga na fatura".
 * ⚠ PARCELA PAGA NUNCA MUDA (a regra do `edicaoDaParcela`): em "todas", as pagas ficam com o valor delas.
 */
import { brCentavos, centavos } from '@/lib/financiamentos/parcelasLivres';
import type { SituacaoDaParcela, SituacaoDoContrato } from '@/lib/financiamentos/situacaoDoContrato';
import type { LinhaDaParcela } from '@/lib/financeiro/parcelasNoPagamento';

/** (1) o rótulo do campo de valor: numa parcela, "Valor da parcela k/N *"; fora dela, o de sempre */
export function rotuloDoValor(parcela: { numero: number; total: number } | null): string {
  return parcela ? `Valor da parcela ${parcela.numero}/${parcela.total} *` : 'Valor (R$) *';
}

/** (1) "compra: R$ 4.249,56 em 6×" */
export const fraseDaCompra = (totalCent: number, n: number): string => `compra: R$ ${brCentavos(totalCent)} em ${n}×`;

export type EscolhaDoValor = 'so-esta' | 'todas';

export interface ValorEmTodas {
  lista: { id: string; data_vencimento: string | null; valor: number }[];
  totalDepoisCent: number;
  /** quantas OUTRAS parcelas não pagas mudariam de valor (0 = a opção não tem sentido) */
  outrasMudam: number;
  valorCent: number;
}

const paga = (s: SituacaoDaParcela) => s === 'paga' || s === 'parcial';

/** (3) todas as NÃO pagas com o valor do modal; o vencimento muda só nesta. `null` = não é parcela viva ou esta está paga. */
export function valorEmTodas(situacao: SituacaoDoContrato, lancamentoId: string, valorDoModal: number, vencimentoDoModal: string | null): ValorEmTodas | null {
  const alvo = situacao.parcelas.find((p) => p.lancamentoId === lancamentoId);
  if (!alvo || paga(alvo.situacao)) return null;
  const valorCent = centavos(Math.abs(valorDoModal));
  const vencimento = vencimentoDoModal?.trim() ? vencimentoDoModal.trim() : null;
  let soma = 0;
  let outrasMudam = 0;
  const lista = situacao.parcelas.map((p) => {
    const muda = !paga(p.situacao);
    const cent = muda ? valorCent : centavos(p.valorTotal);
    if (muda && p.id !== alvo.id && cent !== centavos(p.valorTotal)) outrasMudam += 1;
    soma += cent;
    return { id: p.id, data_vencimento: p.id === alvo.id ? vencimento : p.dataVencimento, valor: cent / 100 };
  });
  return { lista, totalDepoisCent: soma, outrasMudam, valorCent };
}

/** (2) as linhas da tabela com a PRÉVIA da lista que o Salvar grava: valor e vencimento da lista; `muda` = difere do gravado. */
export function linhasComAPrevia(situacao: SituacaoDoContrato, linhas: readonly LinhaDaParcela[],
  lista: readonly { id: string; data_vencimento: string | null; valor: number }[]): LinhaDaParcela[] {
  const porLanc = new Map<string, { data_vencimento: string | null; valor: number }>();
  for (const p of situacao.parcelas) {
    const novo = lista.find((x) => x.id === p.id);
    if (novo && p.lancamentoId) porLanc.set(p.lancamentoId, novo);
  }
  return linhas.map((l) => {
    const novo = l.lancamentoId ? porLanc.get(l.lancamentoId) : undefined;
    if (!novo) return l;
    const valorCent = centavos(novo.valor);
    const muda = valorCent !== l.valorCent || novo.data_vencimento !== l.vencimento;
    return muda ? { ...l, valorCent, vencimento: novo.data_vencimento, muda: true } : l;
  });
}

const ddmm = (iso: string | null) => (iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : null);
const ddmmaaaa = (iso: string | null) => (iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : null);

/** (4) o status da linha: no CARTÃO a parcela não vence — "na fatura de dd/mm" (não paga) / "paga na fatura"; fora do cartão, nulo (o de sempre) */
export function statusNoCartao(l: Pick<LinhaDaParcela, 'situacao' | 'vencimento'>, cartao: boolean): { rotulo: string; title: string; paga: boolean } | null {
  if (!cartao || l.situacao === 'parcial') return null;
  if (l.situacao === 'paga') return { rotulo: 'paga na fatura', title: 'Parcela de cartão: paga pela fatura', paga: true };
  const d = ddmm(l.vencimento);
  return d
    ? { rotulo: `na fatura de ${d}`, title: `Parcela de cartão: entra na fatura que vence em ${ddmmaaaa(l.vencimento)} (não fica vencida)`, paga: false }
    : { rotulo: 'na fatura', title: 'Parcela de cartão: entra numa fatura (sem vencimento)', paga: false };
}
