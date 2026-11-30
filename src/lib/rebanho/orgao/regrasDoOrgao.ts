/**
 * REBANHO-ORGAO-01 (Gabriel 29/11 09:42/10:0x) — as REGRAS DO ÓRGÃO por UF (tabela `orgao_regras`, editável pelo admin; nunca texto fixo
 * no código): o guia "ⓘ Como fazer" e os índices de MORTES + CONSUMO no semestre por faixa. Acima do índice a tela AVISA e pede o laudo —
 * nunca bloqueia (a decisão é do produtor/veterinário com o órgão).
 */
import type { Faixa } from './tipos';

export interface RegrasDoOrgao { uf: string; orgao: string; guiaTexto: string; guiaFonte: string | null; indiceAte12: number; indiceAdulto: number;
  /** R8 (Gabriel 29/11 10:48): % do saldo anterior de cada faixa que passa para a seguinte por semestre onde o mapa junta faixas (119310; sem a coluna = 50) */
  evolucaoPct: number }

const ehObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const num = (x: unknown): number | null => {
  const n = typeof x === 'number' ? x : typeof x === 'string' ? Number(x) : NaN;
  return Number.isFinite(n) ? n : null;
};

/** A linha do banco → as regras, ou null (sem a forma = nada; nunca inventa índice). */
export function regrasDoBanco(r: unknown): RegrasDoOrgao | null {
  if (!ehObj(r) || typeof r.uf !== 'string' || typeof r.orgao !== 'string' || typeof r.guia_texto !== 'string') return null;
  const ate12 = num(r.indice_morte_ate12); const adulto = num(r.indice_morte_adulto);
  if (ate12 === null || adulto === null) return null;
  return { uf: r.uf, orgao: r.orgao, guiaTexto: r.guia_texto, guiaFonte: typeof r.guia_fonte === 'string' ? r.guia_fonte : null, indiceAte12: ate12, indiceAdulto: adulto,
    evolucaoPct: num(r.evolucao_pct_semestre) ?? 50 };
}

/** Mortes + consumo da faixa acima do índice do órgão no semestre? A base é o que a faixa teve (saldo do órgão + nascimentos).
 *  null = dentro do índice, sem regra ou sem base (nunca um aviso inventado). */
export function acimaDoIndice(l: { faixa: Faixa; iagro: number | null; nascimentos: number | null; mortesConsumo: number }, r: RegrasDoOrgao | null):
  { taxa: number; indice: number } | null {
  if (!r || l.iagro === null || l.mortesConsumo <= 0) return null;
  const base = l.iagro + (l.nascimentos ?? 0);
  if (base <= 0) return null;
  const taxa = Math.round((l.mortesConsumo / base) * 1000) / 10;
  const indice = l.faixa === 0 ? r.indiceAte12 : r.indiceAdulto;
  return taxa > indice ? { taxa, indice } : null;
}
