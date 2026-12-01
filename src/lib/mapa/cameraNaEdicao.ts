/**
 * MAPA-ZOOM-EDICAO-02 (Gabriel 01/12 11:42, Itacolomi › Esperança › Validação, "Sucuri II": a CADA arrastar/criar ponto o mapa aproximava sozinho,
 * cada vez mais) — durante a EDIÇÃO a câmera é só do operador (roda, +/−, arrastar o mapa). O gatilho: o zoom do DUPLO CLIQUE do Leaflet ficava
 * LIGADO na edição de VÉRTICES (só os modos de desenhar o desligavam): criar ponto clicando na linha, ou dois cliques num vértice, viravam um
 * duplo clique no mapa = +1 de zoom. Aqui o desligamento vale para TODO modo de edição; a saída (`limparCamada`) religa.
 */
import type L from 'leaflet';

/** Desliga o zoom do duplo clique (o único zoom automático de um gesto de edição). Idempotente. */
export function semZoomDoDuploClique(mapa: L.Map): void {
  if (mapa.doubleClickZoom.enabled()) mapa.doubleClickZoom.disable();
}
