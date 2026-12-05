/**
 * HOTFIX VG × CONCILIAÇÃO (Gabriel 16:03, Chat 16:05) — o caixa da Visão geral é o da CONCILIAÇÃO: lê a linha 'total' de
 * `fn_conciliacao_resumo_mes` de cada mês pedido (o mesmo cache da Conciliação) e só ARRUMA para o bloco: o saldo inicial do 1º mês, o saldo do
 * sistema do último, entradas e saídas COM TERCEIROS somadas mês a mês (o "no ano") e a diferença da Conciliação (a do último mês; no ano, a
 * maior em módulo). Faltando qualquer mês: nulo inteiro (a tela mostra "—", nunca zero). PURA.
 */
import type { LinhaResumo } from '@/lib/conciliacao/resumoDoDono';

export type LinhaDoCaixa = Pick<LinhaResumo, 'nivel' | 'saldo_inicial' | 'saldo_sistema' | 'entradas_terceiros' | 'saidas_terceiros' | 'diferenca'>;

export interface CaixaDaConciliacao { saldoInicial: number | null; saldoFinal: number | null; entradas: number; saidas: number; diferenca: number | null }

export function caixaDaConciliacao(meses: readonly (readonly LinhaDoCaixa[] | null)[]): CaixaDaConciliacao | null {
  if (meses.length === 0) return null;
  const totais = meses.map((m) => m?.find((l) => l.nivel === 'total') ?? null);
  if (totais.some((t) => t == null)) return null;
  const ts = totais.filter((t): t is LinhaDoCaixa => t != null);
  const difs = ts.map((t) => t.diferenca).filter((d): d is number => d != null);
  return {
    saldoInicial: ts[0].saldo_inicial,
    saldoFinal: ts[ts.length - 1].saldo_sistema,
    entradas: Math.round(ts.reduce((s, t) => s + Math.abs(t.entradas_terceiros), 0) * 100) / 100,
    saidas: Math.round(ts.reduce((s, t) => s + Math.abs(t.saidas_terceiros), 0) * 100) / 100,
    diferenca: difs.length ? difs.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a), 0) : null,
  };
}
