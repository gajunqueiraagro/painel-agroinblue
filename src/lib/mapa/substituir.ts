/**
 * MAPA-SUBSTITUI-01 — o quadro mês × antes/depois da prévia do "+ Novo / Substitui a partir de <mês>" (os números são do banco,
 * `fn_mapa_substituir` com simular; a tela só monta as linhas e a frase de cada mês). Nenhuma conta de área aqui.
 */
export interface MesDoQuadro { anoMes: string; antesHa: number; depoisHa: number; texto: string }

const num = (v: unknown): number => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' && !Number.isNaN(Number(v)) ? Number(v) : 0);
const ehRegistro = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** "2026-12" → "12/2026" */
export const mesBR = (anoMes: string) => `${anoMes.slice(5, 7)}/${anoMes.slice(0, 4)}`;

/** As linhas do quadro: antes do mês = os antigos ("último mês" no anterior); do mês em diante = o novo. */
export function linhasDoQuadro(bruto: unknown, ctx: { mes: string; nomeNovo: string; nAntigos: number }): MesDoQuadro[] {
  if (!Array.isArray(bruto)) return [];
  const antigos = ctx.nAntigos === 0 ? '—' : ctx.nAntigos === 1 ? '1 antigo' : `${ctx.nAntigos} antigos`;
  return bruto.filter(ehRegistro).map(l => {
    const anoMes = typeof l.ano_mes === 'string' ? l.ano_mes : '';
    const ultimo = anoMes < ctx.mes && ctx.nAntigos > 0 && mesAnterior(ctx.mes) === anoMes;
    const texto = anoMes >= ctx.mes ? `${ctx.nomeNovo || 'o novo'} (novo)` : ultimo ? `${antigos} (último mês)` : antigos;
    return { anoMes, antesHa: num(l.antes_ha), depoisHa: num(l.depois_ha), texto };
  }).filter(l => l.anoMes !== '');
}

/** "2026-12" → "2026-11"; "2027-01" → "2026-12" */
export function mesAnterior(anoMes: string): string {
  const a = Number(anoMes.slice(0, 4)), m = Number(anoMes.slice(5, 7));
  return m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, '0')}`;
}

/** "2026-11" → "2026-12"; "2026-12" → "2027-01" */
export function mesSeguinte(anoMes: string): string {
  const a = Number(anoMes.slice(0, 4)), m = Number(anoMes.slice(5, 7));
  return m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, '0')}`;
}
