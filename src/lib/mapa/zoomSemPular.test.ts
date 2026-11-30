/**
 * MAPA-ZOOM-EDICAO-01 — o mapa nunca muda o zoom sozinho (Leaflet de verdade, no jsdom):
 *   Z1 o fundo diz um máximo ABAIXO do zoom de agora: o zoom fica; a imagem estica (maxNativeZoom) e o teto fica no zoom de agora
 *   Z2 o fundo diz um máximo ACIMA: o teto é o do fundo e nada estica
 *   Z3 o nativo fica guardado para quem sai da edição
 */
import { describe, expect, it } from 'vitest';
import L from 'leaflet';
import { nativoDoFundo, zoomMaximoSemPular } from './zoomSemPular';

const mapaEm = (zoom: number) => {
  const div = document.createElement('div');
  Object.defineProperty(div, 'clientWidth', { value: 400 }); Object.defineProperty(div, 'clientHeight', { value: 300 });
  document.body.appendChild(div);
  const m = L.map(div, { maxZoom: 22, zoomAnimation: false, fadeAnimation: false, markerZoomAnimation: false }).setView([-20, -54], zoom);
  const fundo = L.tileLayer('data:,{z}{x}{y}', { maxZoom: 22 }).addTo(m);
  return { m, fundo };
};

describe('MAPA-ZOOM-EDICAO-01 — zoomMaximoSemPular', () => {
  it('Z1 máximo abaixo do zoom de agora: o zoom NÃO pula; o fundo estica', () => {
    const { m, fundo } = mapaEm(22);
    zoomMaximoSemPular(m, 20);
    expect(m.getZoom()).toBe(22);
    expect(fundo.options.maxNativeZoom).toBe(20);
    expect(m.getMaxZoom()).toBe(22);
  });
  it('Z2 máximo acima: o teto é o do fundo, nada estica', () => {
    const { m, fundo } = mapaEm(15);
    zoomMaximoSemPular(m, 20);
    expect(m.getZoom()).toBe(15);
    expect(m.getMaxZoom()).toBe(20);
    expect(fundo.options.maxNativeZoom).toBeUndefined();
  });
  it('Z3 o nativo fica guardado', () => {
    const { m } = mapaEm(18);
    expect(nativoDoFundo(m)).toBeNull();
    zoomMaximoSemPular(m, 19);
    expect(nativoDoFundo(m)).toBe(19);
  });
});
