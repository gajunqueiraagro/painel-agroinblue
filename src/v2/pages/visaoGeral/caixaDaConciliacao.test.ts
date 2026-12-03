/* HOTFIX VG × CONCILIAÇÃO (Chat 16:05) — o caixa da Visão geral é a linha 'total' da Conciliação; sem resposta, nulo (nunca zero) */
import { describe, it, expect } from 'vitest';
import { caixaDaConciliacao, type LinhaDoCaixa } from './caixaDaConciliacao';

const conta: LinhaDoCaixa = { nivel: 'conta', saldo_inicial: 1, saldo_sistema: 2, entradas_terceiros: 999, saidas_terceiros: -999, diferenca: 7 };
const mes = (x: Partial<LinhaDoCaixa>): LinhaDoCaixa[] => [conta, { nivel: 'total', saldo_inicial: 0, saldo_sistema: 0, entradas_terceiros: 0, saidas_terceiros: 0, diferenca: 0, ...x }];

describe('o caixa da Visão geral = a Conciliação (render-only)', () => {
  it('NJ out/26: os números da Conciliação, as saídas com o sinal tirado, diferença 0', () => {
    expect(caixaDaConciliacao([mes({ saldo_inicial: 1281055.45, entradas_terceiros: 1142589.89, saidas_terceiros: -1908909.79, saldo_sistema: 514735.55, diferenca: 0 })]))
      .toEqual({ saldoInicial: 1281055.45, saldoFinal: 514735.55, entradas: 1142589.89, saidas: 1908909.79, diferenca: 0 });
  });
  it('no ano: o inicial do 1º mês, o final do último, entradas/saídas somadas, a maior diferença', () => {
    const r = caixaDaConciliacao([mes({ saldo_inicial: 100, entradas_terceiros: 10, saidas_terceiros: -5, saldo_sistema: 105 }),
      mes({ saldo_inicial: 105, entradas_terceiros: 20, saidas_terceiros: -30, saldo_sistema: 94, diferenca: -1 })]);
    expect(r).toEqual({ saldoInicial: 100, saldoFinal: 94, entradas: 30, saidas: 35, diferenca: -1 });
  });
  it('faltando um mês (carregando ou erro): nulo inteiro — a tela mostra "—", nunca zero', () => {
    expect(caixaDaConciliacao([mes({}), null])).toBeNull();
    expect(caixaDaConciliacao([[conta]])).toBeNull();
    expect(caixaDaConciliacao([])).toBeNull();
  });
});
