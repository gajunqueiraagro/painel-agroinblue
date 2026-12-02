/** CONC-EXATA-PROGRESSO-01 — as etapas da busca das exatas com os números REAIS da mesa (números sintéticos). */
import { describe, it, expect } from 'vitest';
import { etapasDasExatas, fracaoDaBarra } from './etapas';

const base = { movimentos: 225, lancamentos: 412, feitos: 0, total: 160, exatas: 0, buscando: false, buscou: false };

describe('etapasDasExatas', () => {
  it('antes de buscar: ler e lançamentos feitos, o resto futuro, nada estimado', () => {
    const e = etapasDasExatas(base);
    expect(e.map((x) => x.estado)).toEqual(['feito', 'feito', 'futuro', 'futuro', 'futuro']);
    expect(e[0].valor).toBe('225 movimentos');
    expect(e[1].valor).toBe('412 lançamentos');
    expect(e[4].valor).toBe('— exatas · — sem par');
  });
  it('buscando 73/160 com 24 achadas: comparar é a ATUAL com a barra; pré-marcar anda junto', () => {
    const e = etapasDasExatas({ ...base, buscou: true, buscando: true, feitos: 73, exatas: 24 });
    expect(e.map((x) => x.estado)).toEqual(['feito', 'feito', 'atual', 'andando', 'futuro']);
    expect(e[2].valor).toBe('73/160');
    expect(e[2].progresso).toEqual({ feitos: 73, total: 160 });
    expect(e[3].valor).toBe('24 achadas até agora');
  });
  it('terminou: tudo feito, "Pronto · 47 exatas · 113 sem par", sem barra', () => {
    const e = etapasDasExatas({ ...base, buscou: true, buscando: false, feitos: 160, exatas: 47 });
    expect(e.map((x) => x.estado)).toEqual(['feito', 'feito', 'feito', 'feito', 'feito']);
    expect(e[4].valor).toBe('47 exatas · 113 sem par');
    expect(e[2].progresso).toBeUndefined();
  });
  it('singular: 1 movimento, 1 lançamento, 1 exata', () => {
    const e = etapasDasExatas({ movimentos: 1, lancamentos: 1, feitos: 1, total: 1, exatas: 1, buscou: true, buscando: false });
    expect([e[0].valor, e[1].valor, e[4].valor]).toEqual(['1 movimento', '1 lançamento', '1 exata · 0 sem par']);
  });
  it('a barra fica entre 0 e 1 (total 0 = 0)', () => {
    expect(fracaoDaBarra({ feitos: 73, total: 160 })).toBeCloseTo(0.456, 3);
    expect(fracaoDaBarra({ feitos: 5, total: 0 })).toBe(0);
    expect(fracaoDaBarra({ feitos: 9, total: 4 })).toBe(1);
  });
});
