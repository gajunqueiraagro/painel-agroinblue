/**
 * MAPA-ZOOM-EDICAO-01 (Gabriel 29/11 22:07: "o zoom pula DEPOIS DE SOLTAR o ponto") — o mapa NUNCA muda o zoom sozinho.
 *
 * O Leaflet, ao baixar o zoom máximo (`setMaxZoom`) abaixo do zoom de agora, PUXA a vista para o novo máximo. Dois lugares faziam isso:
 *  - o fundo do Google lê o zoom máximo da área visível a cada `moveend` (`camadaDoFundo`) e o aplicava cru;
 *  - a saída da edição (`useEdicaoDoPoligono`) voltava o zoom ao máximo nativo do fundo.
 * A regra única: se o zoom de agora passou do máximo do fundo, a imagem do último nível que o fundo tem é ESTICADA (`maxNativeZoom`) e o
 * teto do mapa fica no zoom de agora; quem desce o zoom é só o operador (roda, +/−).
 */
import L from 'leaflet';

/** O último máximo NATIVO do fundo de cada mapa (o que o provedor tem de imagem), mesmo quando o teto do mapa ficou acima dele. */
const nativos = new WeakMap<L.Map, number>();

export function nativoDoFundo(mapa: L.Map): number | null {
  return nativos.get(mapa) ?? null;
}

export function zoomMaximoSemPular(mapa: L.Map, maximo: number): void {
  nativos.set(mapa, maximo);
  const agora = mapa.getZoom();
  if (!(agora > maximo)) {
    mapa.eachLayer((l) => { if (l instanceof L.TileLayer) l.options.maxNativeZoom = undefined; });
    mapa.setMaxZoom(maximo);
    return;
  }
  const teto = Math.ceil(agora);
  mapa.eachLayer((l) => {
    if (!(l instanceof L.TileLayer)) return;
    l.options.maxNativeZoom = maximo;
    if ((l.options.maxZoom ?? 0) < teto) l.options.maxZoom = teto;
  });
  mapa.setMaxZoom(Math.max(teto, mapa.getMaxZoom()));
}
