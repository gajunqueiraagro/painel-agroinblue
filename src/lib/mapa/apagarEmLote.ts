/**
 * BUG MAPA-APAGAR-LOTE (Gabriel 01/12 15:03, Chat 17:40) — o resultado do "Apagar N selecionados" em frases AGRUPADAS, nunca id na tela.
 *   - o que já tinha sido apagado (o id não existe mais) conta em silêncio: "33 já tinham sido apagados";
 *   - os ligados a pasto numa linha só: "4 ligados a pasto: Corredor 2B, L1, L2, Pasto 01 — desligue o vínculo ou use Encerrar em lote";
 *   - as outras recusas agrupadas pela frase do banco.
 * A seleção perde os apagados E os já apagados (senão o próximo clique repete os ids mortos).
 */
export interface RecusaDoLote { id: string; nome: string; frase: string; ligadoAPasto: boolean }
export interface ResultadoDoLote { apagados: string[]; jaApagados: string[]; recusas: RecusaDoLote[] }

export const FRASE_LIGADOS = 'desligue o vínculo ou use Encerrar em lote';

/** As linhas do diálogo (na ordem: ligados, outras recusas por frase, já apagados). Vazio = tudo apagado. */
export function linhasDoResultado(r: ResultadoDoLote): string[] {
  const linhas: string[] = [];
  const ligados = r.recusas.filter(x => x.ligadoAPasto);
  if (ligados.length > 0) {
    linhas.push(`${ligados.length} ${ligados.length === 1 ? 'ligado' : 'ligados'} a pasto: ${ligados.map(x => x.nome).join(', ')} — ${FRASE_LIGADOS}`);
  }
  const porFrase = new Map<string, string[]>();
  for (const x of r.recusas.filter(y => !y.ligadoAPasto)) porFrase.set(x.frase, [...(porFrase.get(x.frase) ?? []), x.nome]);
  for (const [frase, nomes] of porFrase) linhas.push(`${nomes.join(', ')}: ${frase}`);
  if (r.jaApagados.length > 0 && (r.recusas.length > 0 || r.apagados.length === 0)) {
    linhas.push(r.jaApagados.length === 1 ? '1 já tinha sido apagado' : `${r.jaApagados.length} já tinham sido apagados`);
  }
  return linhas;
}

/** Os ids que saem da seleção depois do lote: os apagados agora e os que já não existiam. */
export function idsQueSaemDaSelecao(r: ResultadoDoLote): string[] {
  return [...r.apagados, ...r.jaApagados];
}
