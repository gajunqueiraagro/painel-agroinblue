/**
 * Pacote do mapa 03 (noite 01→02/12) — dado SINTÉTICO:
 *   B1–B5 MAPA-AREA-DENTRO-DO-PASTO-01: a área que fura (D1) inteira dentro do PASTO vira buraco; pasto dentro de pasto e sem classificação
 *         seguem recusando; fora do pasto, a frase de sempre; a frase âmbar (mock A) e a da barra (mock B: bruto − dentro = útil)
 *   U1    MAPA-UNIR-QUEBRA: área nunca se une a pasto (só pastos ou só áreas passa)
 *   L1–L3 BUG MAPA-APAGAR-LOTE: resultado agrupado, nunca id; a seleção perde apagados e já apagados
 */
import { describe, expect, it } from 'vitest';
import { furaOPasto, fraseDosFuros, recortarOuFurar, recusaDaUniao } from './edicaoDoPoligono';
import { brutoEDentroHa, fraseDoUtil } from './areaNaValidacao';
import { idsQueSaemDaSelecao, linhasDoResultado } from './apagarEmLote';
import { areaEmHectares } from './areaDoPoligono';

const quad = (x0: number, y0: number, x1: number, y1: number): GeoJSON.Polygon =>
  ({ type: 'Polygon', coordinates: [[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]] });
const PASTO = quad(-48, -15, -47.98, -15.02);            // ~4,6 km²
const MATA = quad(-47.995, -15.005, -47.99, -15.01);     // inteira dentro
const PARCIAL = quad(-47.985, -15.005, -47.97, -15.01);  // metade dentro
const viz = (id: string, tipo: string, g: GeoJSON.Polygon) => ({ id, nome: id, tipo, geojson: g });

describe('pacote do mapa 03', () => {
  it('B1 D1: o que fura o pasto', () => {
    for (const t of ['reserva_legal', 'app', 'varzea_brejo', 'represa_acude', 'lagoa', 'benfeitoria', 'oficina', 'estrada', 'pista', 'cascalheira', 'descarte'])
      expect(furaOPasto(t)).toBe(true);
    for (const t of ['curral', 'manga', 'praca_alimentacao', 'confinamento', 'embarcadouro_brete', 'pasto', 'outra', 'area_total', null])
      expect(furaOPasto(t)).toBe(false);
  });
  it('B2 a Mata inteira dentro do pasto vira buraco; a parcial recorta como hoje', () => {
    const r = recortarOuFurar(PASTO, [viz('Mata', 'reserva_legal', MATA), viz('Estrada', 'estrada', PARCIAL)], new Set(), true);
    if ('motivo' in r) throw new Error(r.motivo);
    expect(r.valor.furos.map(f => f.id)).toEqual(['Mata']);
    expect(r.valor.recortes.map(x => x.id)).toEqual(['Estrada']);
    expect(r.valor.forma.type).toBe('Polygon');
    if (r.valor.forma.type !== 'Polygon') return;
    expect(r.valor.forma.coordinates.length).toBe(2); // anel externo + o buraco
    expect(areaEmHectares(r.valor.forma)).toBeCloseTo(areaEmHectares(PASTO) - areaEmHectares(MATA), 3);
  });
  it('B3 seguem recusando: pasto dentro de pasto, sem classificação, curral; e fora da edição de pasto', () => {
    const nao = (tipo: string, pasto = true) => {
      const r = recortarOuFurar(PASTO, [viz('X', tipo, MATA)], new Set(), pasto);
      return 'motivo' in r ? r.motivo : null;
    };
    expect(nao('pasto')).toBe('X é pasto: pasto dentro de pasto não — apague antes ou desenhe sem ele.');
    expect(nao('outra')).toContain('classifique antes');
    expect(nao('curral')).toContain('ficaria inteiro dentro do polígono novo');
    expect(nao('reserva_legal', false)).toContain('ficaria inteiro dentro do polígono novo');
  });
  it('B4 a frase âmbar (mock A)', () => {
    expect(fraseDosFuros([{ id: 'm', nome: 'Mata', areaHa: 3.4 }], 12.2)).toBe('Mata (3,40 ha) inteira dentro: vira buraco do pasto · útil 12,20 ha');
    expect(fraseDosFuros([{ id: 'm', nome: 'Mata', areaHa: 3.4 }, { id: 's', nome: 'Sede', areaHa: 1.1 }], 10))
      .toBe('2 áreas (4,50 ha) inteiras dentro: viram buracos do pasto · útil 10,00 ha');
  });
  it('B5 a barra do pasto com buraco (mock B): bruto − quem está dentro = útil', () => {
    const furado: GeoJSON.Polygon = { type: 'Polygon', coordinates: [PASTO.coordinates[0], [...MATA.coordinates[0]].reverse()] };
    const b = brutoEDentroHa(furado);
    expect(b).not.toBeNull();
    expect(brutoEDentroHa(PASTO)).toBeNull();
    expect(fraseDoUtil(PASTO, [])).toBeNull();
    const f = fraseDoUtil(furado, [{ id: 'm', nome: 'Mata', tipo: 'reserva_legal', geojson: MATA }, { id: 'p', nome: 'P2', tipo: 'pasto', geojson: MATA }]);
    expect(f).toMatch(/^[\d.,]+ ha − [\d,]+ Mata = [\d.,]+ útil$/);
    expect(fraseDoUtil(furado, [])).toMatch(/ buraco = /);
  });
  it('U1 área não se une a pasto', () => {
    expect(recusaDaUniao([{ nome: '01A', tipo: 'pasto', pasto_id: 'p1' }, { nome: 'RESERVA', tipo: 'reserva_legal', pasto_id: null }]))
      .toBe('RESERVA (Reserva legal / mata nativa) não se une a pasto: tire-o da união.');
    expect(recusaDaUniao([{ nome: 'A', tipo: 'pasto', pasto_id: 'p1' }, { nome: 'B', tipo: 'pasto', pasto_id: 'p2' }])).toBeNull();
    expect(recusaDaUniao([{ nome: 'A', tipo: 'app', pasto_id: null }, { nome: 'B', tipo: 'reserva_legal', pasto_id: null }])).toBeNull();
    expect(recusaDaUniao([{ nome: 'A', tipo: 'pasto', pasto_id: 'p1' }, { nome: 'B', tipo: 'outra', pasto_id: null }])).toBeNull();
  });
  it('L1 os ligados numa linha, os já apagados contados, nunca id', () => {
    const r = { apagados: ['a1'], jaApagados: ['fdfdb614-x', 'y'], recusas: [
      { id: 'c', nome: 'Corredor 2B', frase: 'ligado', ligadoAPasto: true }, { id: 'l', nome: 'L1', frase: 'ligado', ligadoAPasto: true },
      { id: 'q', nome: 'Q', frase: 'versão mudou', ligadoAPasto: false }] };
    const linhas = linhasDoResultado(r);
    expect(linhas).toEqual(['2 ligados a pasto: Corredor 2B, L1 — desligue o vínculo ou use Encerrar em lote', 'Q: versão mudou', '2 já tinham sido apagados']);
    expect(linhas.join(' ')).not.toContain('fdfdb614');
  });
  it('L2 tudo apagado = nenhuma linha; só já apagados = a contagem', () => {
    expect(linhasDoResultado({ apagados: ['a'], jaApagados: [], recusas: [] })).toEqual([]);
    expect(linhasDoResultado({ apagados: ['a'], jaApagados: ['b'], recusas: [] })).toEqual([]);
    expect(linhasDoResultado({ apagados: [], jaApagados: ['b'], recusas: [] })).toEqual(['1 já tinha sido apagado']);
  });
  it('L3 a seleção perde os apagados e os já apagados (as recusas ficam)', () => {
    expect(idsQueSaemDaSelecao({ apagados: ['a'], jaApagados: ['b'], recusas: [{ id: 'c', nome: 'C', frase: 'x', ligadoAPasto: true }] })).toEqual(['a', 'b']);
  });
});
