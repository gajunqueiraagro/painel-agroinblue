/**
 * OC-LISTA-LAYOUT-01 (mock v2 aprovado 01/12, D2) — a CATEGORIA animal de uma OC na lista da Central, a partir dos LOTES dela
 * (`zoo_operacao_lotes.categoria_negociada`, a mesma consulta que dá Cab. e Kg méd.; nenhuma 2ª fonte). O rótulo é o do sistema
 * (`CATEGORIAS`), na ordem do sistema:
 *  - sem lote (ou sem categoria em nenhum) → "—" (dado ausente);
 *  - 1 categoria → o nome ("Vacas");
 *  - 2 → "Bois + Vacas";
 *  - 3 ou mais → "misto (N)".
 * O `title` lista SEMPRE as cabeças por categoria ("Bois 64 · Vacas 57"); lote sem quantidade conta "—".
 */
import { CATEGORIAS } from '@/types/cattle';

export interface LoteDaCategoria { categoria_negociada: string | null; qtd_negociada: number | null }
export interface CategoriaDaOC { texto: string; title: string | undefined }

const rotuloDe = (c: string) => CATEGORIAS.find((k) => k.value === c)?.label ?? c;
const ordemDe = (c: string) => { const i = CATEGORIAS.findIndex((k) => k.value === c); return i < 0 ? CATEGORIAS.length : i; };

export function categoriaDaOC(lotes: readonly LoteDaCategoria[] | undefined): CategoriaDaOC {
  const porCategoria = new Map<string, number | null>();
  for (const l of lotes ?? []) {
    const c = l.categoria_negociada?.trim();
    if (!c) continue;
    const antes = porCategoria.get(c);
    const soma = antes === undefined ? l.qtd_negociada : antes == null || l.qtd_negociada == null ? null : antes + l.qtd_negociada;
    porCategoria.set(c, soma);
  }
  if (porCategoria.size === 0) return { texto: '—', title: undefined };
  const cats = [...porCategoria.keys()].sort((a, b) => ordemDe(a) - ordemDe(b));
  const title = cats.map((c) => `${rotuloDe(c)} ${porCategoria.get(c) ?? '—'}`).join(' · ');
  const texto = cats.length === 1 ? rotuloDe(cats[0]) : cats.length === 2 ? `${rotuloDe(cats[0])} + ${rotuloDe(cats[1])}` : `misto (${cats.length})`;
  return { texto, title };
}
