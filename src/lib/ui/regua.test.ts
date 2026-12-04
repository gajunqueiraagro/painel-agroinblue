/* REGUA-UNICA-01 — a régua é UMA: cada classe pronta de `regua.ts` diz o número do `regua.json` (o mesmo que o check:regua lê) */
import { describe, it, expect } from 'vitest';
import R from './regua.json';
import { CLASSE_REGUA, REGUA } from './regua';

const px = (classe: string, prefixo: 'text' | 'h') => Number((classe.match(new RegExp(`\\b${prefixo}-\\[([\\d.]+)px\\]`)) ?? [])[1]);

describe('REGUA-UNICA-01 — a régua do CPR, fonte única', () => {
  it('os números da régua de 14:46 (texto 10 · cabeçalho 9,5 · data 9 · linha 24 · controle 24/10 · aba 26 · títulos 14 · Financeiro 9/19,5)', () => {
    expect(REGUA).toEqual({ texto: 10, cabecalho: 9.5, data: 9, linha: 24, controleAltura: 24, controleFonte: 10, aba: 26, tituloTela: 14, tituloModal: 14,
      tabelaFinanceiroTexto: 9, tabelaFinanceiroLinha: 19.5, destaque: 24 });
  });
  it('cada classe pronta diz o número do JSON (mudar um sem o outro reprova)', () => {
    expect(px(CLASSE_REGUA.texto, 'text')).toBe(R.texto);
    expect(px(CLASSE_REGUA.cabecalho, 'text')).toBe(R.cabecalho);
    expect(px(CLASSE_REGUA.data, 'text')).toBe(R.data);
    expect(px(CLASSE_REGUA.linha, 'h')).toBe(R.linha);
    expect([px(CLASSE_REGUA.controle, 'h'), px(CLASSE_REGUA.controle, 'text')]).toEqual([R.controle.altura, R.controle.fonte]);
    expect([px(CLASSE_REGUA.aba, 'h'), px(CLASSE_REGUA.aba, 'text')]).toEqual([R.aba, R.controle.fonte]);
    expect(px(CLASSE_REGUA.tituloTela, 'text')).toBe(R.tituloTela);
    expect(px(CLASSE_REGUA.tituloModal, 'text')).toBe(R.tituloModal);
    expect(px(CLASSE_REGUA.destaque, 'text')).toBe(R.destaque);
  });
});
