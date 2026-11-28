/**
 * REBANHO-ORGAO-01 F3 (Gabriel 28/11: "não tem opção de consumo?") — CONSUMO separado de MORTES, como a planilha dele de mai/26.
 * A conta do Sugerido usa a soma (órgão + nasc. − mortes − consumo + entra − passa). Dado FICTÍCIO.
 */
import { describe, expect, it } from 'vitest';
import { propostaDaDeclaracao, type EntradaDaProposta } from './propostaDaDeclaracao';
import { comEditado, editadosDoBanco } from './montarDeclaracao';

const BASE: EntradaDaProposta = {
  referencia: '2026-11-30', desde: '2026-05-04',
  fazendas: [{ id: 'A', iagro: { F: [10, 10, 10, 40], M: [0, 0, 0, 0] }, jaDeclarado: null, rebanhoHoje: [{ categoria: 'vacas', cab: 35 }] }],
  nascimentos: [], reclassificacoes: [], ajustes: [],
  mortesConsumo: [
    { fazendaId: 'A', data: '2026-06-10', tipo: 'morte', categoria: 'vacas', cab: 2 },
    { fazendaId: 'A', data: '2026-08-01', tipo: 'consumo', categoria: 'vacas', cab: 3 },
  ],
};

describe('Consumo separado de Mortes', () => {
  it('a morte vai para Mortes, o consumo para Consumo; a conta usa a soma', () => {
    const l = propostaDaDeclaracao(BASE).fazendas[0].linhas.F[3];
    expect([l.mortes, l.consumo, l.mortesConsumo]).toEqual([2, 3, 5]);
    expect([l.sugerido.mortes, l.sugerido.consumo]).toEqual([2, 3]);
    expect(l.proposto).toBe(40 - 5 + l.entra);
  });
  it('editar Consumo muda só o consumo (e tira o legado da faixa); o legado "mortes e consumo" se reparte: consumo sugerido primeiro', () => {
    const ed = comEditado(editadosDoBanco({ F: { mortesConsumo: { 3: 4 } } }), { sexo: 'F', campo: 'consumo', faixa: 3 }, 1);
    expect(ed.F).toEqual({ consumo: { 3: 1 } });
    const r = propostaDaDeclaracao({ ...BASE, editados: { A: ed } }).fazendas[0].linhas.F[3];
    expect([r.mortes, r.consumo]).toEqual([2, 1]);
    const leg = propostaDaDeclaracao({ ...BASE, editados: { A: editadosDoBanco({ F: { mortesConsumo: { 3: 4 } } }) } }).fazendas[0].linhas.F[3];
    expect([leg.mortes, leg.consumo, leg.mortesConsumo]).toEqual([1, 3, 4]);
    /* o legado MENOR que o consumo sugerido: tudo é consumo (nunca mais do que o editado) */
    const menor = propostaDaDeclaracao({ ...BASE, editados: { A: editadosDoBanco({ F: { mortesConsumo: { 3: 2 } } }) } }).fazendas[0].linhas.F[3];
    expect([menor.mortes, menor.consumo, menor.mortesConsumo]).toEqual([0, 2, 2]);
  });
});
