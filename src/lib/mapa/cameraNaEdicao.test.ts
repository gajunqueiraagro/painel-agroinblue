/**
 * MAPA-ZOOM-EDICAO-02 — a câmera não se mexe sozinha na edição (Leaflet de verdade, no jsdom):
 *   C1 SEM o desligamento: 5 duplos cliques no mapa = o zoom sobe (é o gatilho do print do Gabriel)
 *   C2 COM `semZoomDoDuploClique`: 5 duplos cliques (criar ponto na linha, dois cliques num vértice) = zoom e centro iguais
 *   C3 o hook da edição chama o desligamento ao abrir QUALQUER modo (fonte) e a saída religa
 */
import { describe, expect, it } from 'vitest';
import L from 'leaflet';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { semZoomDoDuploClique } from './cameraNaEdicao';

const mapaEm = (zoom: number) => {
  const div = document.createElement('div');
  Object.defineProperty(div, 'clientWidth', { value: 400 }); Object.defineProperty(div, 'clientHeight', { value: 300 });
  document.body.appendChild(div);
  return L.map(div, { maxZoom: 22, zoomAnimation: false, fadeAnimation: false, markerZoomAnimation: false }).setView([-20, -54], zoom);
};
/* o duplo clique como o Leaflet o recebe: o evento do mapa com a posição (o meio da tela) */
const duploClique = (m: L.Map) => m.fire('dblclick', { latlng: m.getCenter(), containerPoint: L.point(200, 150), originalEvent: { shiftKey: false } });

describe('MAPA-ZOOM-EDICAO-02 — a câmera na edição', () => {
  it('C1 sem o desligamento o duplo clique aproxima (o gatilho)', () => {
    const m = mapaEm(16);
    for (let k = 0; k < 5; k++) duploClique(m);
    expect(m.getZoom()).toBeGreaterThan(16);
  });
  it('C2 com o desligamento: 5 gestos seguidos, zoom e centro iguais', () => {
    const m = mapaEm(16);
    const antes = { z: m.getZoom(), c: m.getCenter() };
    semZoomDoDuploClique(m);
    semZoomDoDuploClique(m);
    for (let k = 0; k < 5; k++) duploClique(m);
    expect(m.getZoom()).toBe(antes.z);
    expect(m.getCenter().lat).toBeCloseTo(antes.c.lat, 9);
    expect(m.getCenter().lng).toBeCloseTo(antes.c.lng, 9);
  });
  it('C3 o hook desliga ao abrir qualquer modo e religa ao sair', () => {
    const h = readFileSync(resolve(__dirname, '../../hooks/useEdicaoDoPoligono.ts'), 'utf8').replace(/\s+/g, ' ');
    expect(h).toContain('encerrar(); semZoomDoDuploClique(mapa);');
    expect(h).toContain('mapa.doubleClickZoom.enable();');
  });
});
