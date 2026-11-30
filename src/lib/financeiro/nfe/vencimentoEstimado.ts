/**
 * NOTA-SEM-DUPLICATA-ESTIMADO-01 (mock aprovado 30/11 11:10; lote 113710) + Chat 11:47/11:49 — o VENCIMENTO ESTIMADO da nota sem duplicata
 * e o que acontece quando a CONTA muda. PURA.
 *   · conta de CARTÃO → o vencimento da FATURA em que a compra cai (`faturaDaCompra`, a regra de toda porta), selo "estimado · fatura de dez";
 *   · senão → a `fn_estimativa_do_pagamento`: o prazo médio do fornecedor em 12 m (≥ 3 compras) ou a emissão + 30;
 *   · TROCAR A CONTA recalcula enquanto o vencimento é 'estimado'; o digitado ('manual') NUNCA é sobrescrito calado — vira o chip
 *     "usar o vencimento da fatura: 16/12 ⟲"; o que veio da nota ou de documento não muda.
 */
import { faturaDaCompra, type DiasDaFatura } from '@/lib/financeiro/pagamentoNoCartao';

export type OrigemDoCampo = 'nota' | 'documento' | 'extrato' | 'manual' | 'estimado';
export type BaseDoEstimado = 'fatura' | 'prazo_medio' | 'emissao_30';
export interface EstimativaDoPagamento {
  vencimento: string; base: 'prazo_medio' | 'emissao_30'; dias: number; compras: number;
  contaId: string | null; contaVezes: number; contaDe: number; forma: string | null; formaVezes: number;
}
export interface VencimentoEstimado { data: string; base: BaseDoEstimado; selo: string; porque: string }

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const somaDias = (iso: string, n: number) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const dataBR = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

/** o vencimento estimado pela conta escolhida (cartão = a fatura) e pela estimativa do fornecedor; sem emissão = null */
export function vencimentoEstimado(emissao: string | null, cartao: DiasDaFatura | null, estimativa: EstimativaDoPagamento | null): VencimentoEstimado | null {
  if (!emissao || !/^\d{4}-\d{2}-\d{2}/.test(emissao)) return null;
  const compra = emissao.slice(0, 10);
  if (cartao?.vencimento) {
    const f = faturaDaCompra(compra, cartao.vencimento.dia, cartao.fechamento);
    if (f) return { data: f, base: 'fatura', selo: `estimado · fatura de ${MESES[Number(f.slice(5, 7)) - 1]}`,
      porque: `A nota não traz duplicata. Pago no cartão: a compra de ${dataBR(compra)} cai na fatura que vence em ${dataBR(f)}.` };
  }
  if (estimativa && estimativa.base === 'prazo_medio') {
    return { data: somaDias(compra, estimativa.dias), base: 'prazo_medio', selo: 'estimado',
      porque: `A nota não traz duplicata. Estimado pelo prazo médio deste fornecedor nos últimos 12 meses: ${estimativa.dias} dias (${estimativa.compras} compras).` };
  }
  return { data: somaDias(compra, 30), base: 'emissao_30', selo: 'estimado',
    porque: 'A nota não traz duplicata e o fornecedor não tem histórico suficiente: estimado em emissão + 30 dias.' };
}

/** a conta mudou: o que fazer com o vencimento (recalcula o estimado; o digitado vira chip; o da nota/documento fica) */
export function aoTrocarAConta(atual: { data: string; origem: OrigemDoCampo | null }, novo: VencimentoEstimado | null):
  { data: string; origem: OrigemDoCampo | null; chip: { texto: string; data: string } | null } {
  if (!novo) return { ...atual, chip: null };
  if (atual.origem === 'estimado' || atual.origem == null || atual.data === '') return { data: novo.data, origem: 'estimado', chip: null };
  if (atual.origem === 'manual' && atual.data !== novo.data) {
    return { ...atual, chip: { texto: `usar o vencimento ${novo.base === 'fatura' ? 'da fatura' : 'estimado'}: ${dataBR(novo.data).slice(0, 5)} ⟲`, data: novo.data } };
  }
  return { ...atual, chip: null };
}
