/**
 * VALOR-TERRA-01 (Gabriel 03/12 07:59; D1–D4 08:05) — o VALOR DA TERRA da fazenda como SÉRIE no tempo, lido da `fn_terra_da_fazenda`.
 * O lugar é o do PATR-01: o bem de categoria `terra` da fazenda + `patrimonio_avaliacoes` (base terra_nua / terra_formada). O BANCO calcula
 * tudo (total = área da MATRÍCULA gravada na avaliação × R$/ha — D1; a projeção pelo % da fazenda — D3; os últimos 5 e os próximos 5 anos — D4);
 * aqui só se lê (o que não vier é null = "—") e se escrevem as palavras.
 */
export type FonteDaTerra = 'laudo' | 'pesquisa_regional' | 'oferta_mercado' | 'vtn_itr' | 'estimativa_consultor';
export const FONTES_DA_TERRA: readonly { valor: FonteDaTerra; rotulo: string }[] = [
  { valor: 'laudo', rotulo: 'Laudo/avaliação' }, { valor: 'pesquisa_regional', rotulo: 'Pesquisa regional' },
  { valor: 'oferta_mercado', rotulo: 'Oferta de mercado' }, { valor: 'vtn_itr', rotulo: 'VTN do ITR' },
  { valor: 'estimativa_consultor', rotulo: 'Estimativa do consultor' },
];
export const rotuloDaFonte = (f: string | null): string => FONTES_DA_TERRA.find(x => x.valor === f)?.rotulo ?? (f ?? '—');
export const rotuloDaBase = (b: string | null): string => (b === 'terra_nua' ? 'Terra nua' : b === 'terra_formada' ? 'Terra formada' : '—');

export interface AvaliacaoDaTerra {
  id: string; data: string; valorHa: number | null; areaHa: number | null; valorTotal: number | null;
  base: 'terra_nua' | 'terra_formada'; fonteTipo: string | null; fonte: string | null; observacao: string | null;
}
export interface AnoDaTerra { ano: number; valorHa: number | null; valorTotal: number | null; tipo: 'historico' | 'projecao' }
export interface TerraDaFazenda {
  matriculaHa: number | null;
  /** % ao ano (referência do consultor, D3); null = não definida */
  valorizacaoPct: number | null;
  valorizacaoDefinidaEm: string | null;
  avaliacoes: AvaliacaoDaTerra[];
  /** os 10 anos do gráfico (D4): os últimos 5 com avaliação (o valor vigente no fim do ano) e os próximos 5 projetados */
  anos: AnoDaTerra[];
  anoAtual: number;
}

const obj = (x: unknown): Record<string, unknown> | null => (typeof x === 'object' && x !== null && !Array.isArray(x) ? Object.fromEntries(Object.entries(x)) : null);
const texto = (x: unknown): string | null => (typeof x === 'string' && x.trim() !== '' ? x : null);
const numero = (x: unknown): number | null => {
  const n = typeof x === 'number' ? x : typeof x === 'string' && x.trim() !== '' ? Number(x) : NaN;
  return Number.isFinite(n) ? n : null;
};

/** a resposta da `fn_terra_da_fazenda`; linha sem id/data/base fica de fora (nunca inventada). null = resposta torta. */
export function terraDoBanco(j: unknown): TerraDaFazenda | null {
  const r = obj(j);
  if (!r || r.ok !== true || !Array.isArray(r.avaliacoes) || !Array.isArray(r.anos)) return null;
  const avaliacoes = r.avaliacoes.flatMap((x): AvaliacaoDaTerra[] => {
    const a = obj(x); const id = a ? texto(a.id) : null; const data = a ? texto(a.data) : null;
    const base = a?.base === 'terra_nua' || a?.base === 'terra_formada' ? a.base : null;
    if (!a || !id || !data || !base) return [];
    return [{ id, data, valorHa: numero(a.valor_ha), areaHa: numero(a.area_ha), valorTotal: numero(a.valor_total), base,
      fonteTipo: texto(a.fonte_tipo), fonte: texto(a.fonte), observacao: texto(a.observacao) }];
  });
  const anos = r.anos.flatMap((x): AnoDaTerra[] => {
    const a = obj(x); const ano = a ? numero(a.ano) : null;
    const tipo = a?.tipo === 'historico' || a?.tipo === 'projecao' ? a.tipo : null;
    return a && ano != null && tipo ? [{ ano, valorHa: numero(a.valor_ha), valorTotal: numero(a.valor_total), tipo }] : [];
  });
  return { matriculaHa: numero(r.matricula_ha), valorizacaoPct: numero(r.valorizacao_anual_pct), valorizacaoDefinidaEm: texto(r.valorizacao_definida_em),
    avaliacoes, anos, anoAtual: numero(r.ano_atual) ?? new Date().getFullYear() };
}

/** a avaliação vigente = a de data mais recente */
export const vigente = (t: TerraDaFazenda): AvaliacaoDaTerra | null =>
  [...t.avaliacoes].sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : 0))[0] ?? null;

/** a matrícula de HOJE difere da gravada na avaliação vigente? (D1: o histórico não muda sozinho; a tela avisa) */
export function matriculaMudou(t: TerraDaFazenda): number | null {
  const v = vigente(t);
  if (!v || v.areaHa == null || t.matriculaHa == null) return null;
  const d = Math.round((t.matriculaHa - v.areaHa) * 100) / 100;
  return Math.abs(d) >= 0.01 ? d : null;
}
