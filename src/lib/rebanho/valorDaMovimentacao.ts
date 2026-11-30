/**
 * CONSUMO-VALOR-KG-ARROBA-01 (mock aprovado pelo Gabriel 30/11 16:31, D1) — o VALOR DA MOVIMENTAÇÃO em 4 formas: por cabeça · por kg ·
 * por @ · total. O operador digita em QUALQUER uma; as outras e o total saem daqui. Grava-se sempre o TOTAL (a base é a lente da
 * digitação, não um dado). @ viva = kg ÷ 30 (`KG_POR_ARROBA`, a constante do sistema).
 *
 * ⚠ NULL, NUNCA ZERO: sem quantidade (ou sem peso, nas bases por kg/@) a conta não existe e o resultado é `null` — zero afirmaria um
 * valor que ninguém informou (a mesma regra que o Consumo e a Morte já tinham).
 */
import { KG_POR_ARROBA } from '@/types/cattle';

export type BaseDoValor = 'cab' | 'kg' | 'arroba' | 'total';

export const ROTULO_DA_BASE: Record<BaseDoValor, string> = { cab: 'por cabeça', kg: 'por kg', arroba: 'por @', total: 'total' };

export const BASES_DO_VALOR: readonly { valor: BaseDoValor; rotulo: string; unidade: string }[] = [
  { valor: 'cab', rotulo: 'por cabeça', unidade: 'R$ / cab' },
  { valor: 'kg', rotulo: 'por kg', unidade: 'R$ / kg' },
  { valor: 'arroba', rotulo: 'por @', unidade: 'R$ / @' },
  { valor: 'total', rotulo: 'total', unidade: 'R$' },
];

const redondo = (v: number) => Math.round(v * 100) / 100;

/** Por quanto multiplicar o número digitado para chegar ao total. `pesoKgCab` é o peso por cabeça. */
export function fatorDaBase(base: BaseDoValor, qtd: number, pesoKgCab: number): number | null {
  if (base === 'total') return 1;
  if (!(qtd > 0)) return null;
  if (base === 'cab') return qtd;
  if (!(pesoKgCab > 0)) return null;
  const kg = qtd * pesoKgCab;
  return base === 'kg' ? kg : kg / KG_POR_ARROBA;
}

/** O total que será gravado, a partir do número digitado na base escolhida. */
export function totalDoValor(base: BaseDoValor, digitado: number | null, qtd: number, pesoKgCab: number): number | null {
  if (digitado == null || !Number.isFinite(digitado)) return null;
  const f = fatorDaBase(base, qtd, pesoKgCab);
  return f == null ? null : redondo(digitado * f);
}

export interface FormasDoValor {
  total: number | null;
  porCab: number | null;
  porKg: number | null;
  porArroba: number | null;
  /** @ por cabeça (kg ÷ 30), para a linha "16,00 @ = 480 kg ÷ 30" */
  arrobasCab: number | null;
}

/** As 4 formas de um total (as que têm conta). */
export function formasDoTotal(total: number | null, qtd: number, pesoKgCab: number): FormasDoValor {
  const arrobasCab = pesoKgCab > 0 ? pesoKgCab / KG_POR_ARROBA : null;
  const por = (b: BaseDoValor) => {
    if (total == null) return null;
    const f = fatorDaBase(b, qtd, pesoKgCab);
    return f == null || f === 0 ? null : redondo(total / f);
  };
  return { total, porCab: por('cab'), porKg: por('kg'), porArroba: por('arroba'), arrobasCab };
}

/** Converte o número digitado de uma base para outra (trocar a base não muda o total). */
export function trocarDeBase(de: BaseDoValor, para: BaseDoValor, digitado: number | null, qtd: number, pesoKgCab: number): number | null {
  const total = totalDoValor(de, digitado, qtd, pesoKgCab);
  if (total == null) return null;
  const f = fatorDaBase(para, qtd, pesoKgCab);
  return f == null || f === 0 ? null : redondo(total / f);
}

/** D2 — a sugestão quando o mês não tem preço de estoque: de onde veio, para a tela DIZER. */
export type FonteDaSugestao = { tipo: 'valor_rebanho'; anoMes: string } | { tipo: 'venda'; data: string };
export interface SugestaoDePreco { precoKg: number; fonte: FonteDaSugestao }

/** "valor do rebanho de out/2026" · "a venda de 14/08/2026" */
export function fraseDaFonte(f: FonteDaSugestao): string {
  if (f.tipo === 'valor_rebanho') {
    const [a, m] = f.anoMes.split('-');
    const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][Number(m) - 1] ?? m;
    return `valor do rebanho de ${MES}/${a}`;
  }
  const [a, m, d] = f.data.split('-');
  return `a venda de ${d}/${m}/${a}`;
}
