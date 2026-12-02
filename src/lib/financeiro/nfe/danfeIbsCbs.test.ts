/**
 * NOTA-PDF-IBS-CBS-01 (Gabriel 02/12 11:45) — o DANFE do layout da REFORMA TRIBUTÁRIA (IBS/CBS) chama o quadro dos totais de
 * "TOTAL DOS PRODUTOS E TOTAL DA NOTA" (não há "CÁLCULO DO IMPOSTO"). Sintético: o DANFE de sempre (`danfeSintetico`) com o título trocado
 * e os blocos novos ("TOTAL DO IBS / CBS / IS", "TIPO DE REGIME DE APURAÇÃO DO IBS E DA CBS"). O PDF real fica fora do repo.
 */
import { describe, expect, it } from 'vitest';
import { notaDoDanfe, type ItemDoDanfe } from './danfe';
import { PAGINAS_DANFE_SINTETICO } from './__fixtures__/danfeSintetico';

const layoutDaReforma = (paginas: ItemDoDanfe[][]): ItemDoDanfe[][] => paginas.map((p, i) => {
  /* o layout da reforma: o título dos totais e os cabeçalhos "VLR UNIT"/"VLR TOTAL" (sem ponto) nos itens */
  const novo: Record<string, string> = { 'CÁLCULO DO IMPOSTO': 'TOTAL DOS PRODUTOS E TOTAL DA NOTA', 'V.UNIT.': 'VLR UNIT', 'V.TOTAL': 'VLR TOTAL' };
  const trocadas = p.map((it) => (novo[it.str] ? { ...it, str: novo[it.str] } : it));
  if (i !== 0) return trocadas;
  const titulo = p.find((it) => it.str === 'CÁLCULO DO IMPOSTO');
  if (!titulo) return trocadas;
  return [...trocadas,
    { ...titulo, str: 'TIPO DE REGIME DE APURAÇÃO DO IBS E DA CBS', x: titulo.x + 300, y: titulo.y + 120 },
    { ...titulo, str: 'TOTAL DO IBS / CBS / IS', y: titulo.y - 40 },
    { ...titulo, str: 'VALOR DA CBS', y: titulo.y - 48 },
    { ...titulo, str: '0,00', y: titulo.y - 56 }];
});

describe('NOTA-PDF-IBS-CBS-01 — DANFE com o layout IBS/CBS', () => {
  it('o título trocado existe no sintético (sem ele o teste não prova nada)', () => {
    const p = layoutDaReforma(PAGINAS_DANFE_SINTETICO);
    expect(p.flat().some((it) => it.str === 'VLR TOTAL')).toBe(true);
    expect(p.flat().some((it) => it.str === 'V.TOTAL')).toBe(false);
    expect(p.flat().some((it) => it.str === 'TOTAL DOS PRODUTOS E TOTAL DA NOTA')).toBe(true);
    expect(p.flat().some((it) => it.str === 'CÁLCULO DO IMPOSTO')).toBe(false);
  });
  it('lê o total, os produtos e o desconto pelo "TOTAL DOS PRODUTOS E TOTAL DA NOTA" — nunca "Nota sem valor total"', () => {
    const r = notaDoDanfe(layoutDaReforma(PAGINAS_DANFE_SINTETICO));
    if (r.ok === false) throw new Error(r.frase);
    expect(r.nota.totais).toEqual({ produtosCent: 204000, freteCent: 0, descontoCent: 7344, notaCent: 196656 });
    expect(r.nota.somaDuplicatasCent).toBe(196656);
  });
  it('NOTA-PDF-IBS-CBS-02: os ITENS com o cabeçalho "VLR TOTAL" — os mesmos do DANFE de sempre, nunca 0 itens', () => {
    const antes = notaDoDanfe(PAGINAS_DANFE_SINTETICO);
    const r = notaDoDanfe(layoutDaReforma(PAGINAS_DANFE_SINTETICO));
    if (antes.ok === false) throw new Error(antes.frase);
    if (r.ok === false) throw new Error(r.frase);
    expect(r.nota.itens.length).toBeGreaterThan(0);
    expect(r.nota.itens.map((i) => [i.descricao, i.quantidade, i.unitarioCent, i.valorCent]))
      .toEqual(antes.nota.itens.map((i) => [i.descricao, i.quantidade, i.unitarioCent, i.valorCent]));
  });
});
