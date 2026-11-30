/**
 * CONSUMO-VALOR-KG-ARROBA-01 — as 4 formas do valor da movimentação (mock aprovado 30/11 16:31). Casos do dado real da Santa Rita:
 * Vacas out/2026 a R$ 12,00/kg; 1 cab de 480 kg = 16,00 @.
 */
import { describe, it, expect } from 'vitest';
import { fatorDaBase, totalDoValor, formasDoTotal, trocarDeBase, fraseDaFonte } from './valorDaMovimentacao';
import { KG_POR_ARROBA, kgToArrobas } from '@/types/cattle';

describe('CONSUMO-VALOR-KG-ARROBA-01 — o valor em 4 formas', () => {
  it('@ viva = kg ÷ 30, a constante única do sistema', () => {
    expect(KG_POR_ARROBA).toBe(30);
    expect(kgToArrobas(480)).toBe(16);
  });

  it('qualquer base dá o MESMO total: R$ 12,00/kg · R$ 360,00/@ · R$ 5.760,00/cab · R$ 5.760,00', () => {
    expect(totalDoValor('kg', 12, 1, 480)).toBe(5760);
    expect(totalDoValor('arroba', 360, 1, 480)).toBe(5760);
    expect(totalDoValor('cab', 5760, 1, 480)).toBe(5760);
    expect(totalDoValor('total', 5760, 1, 480)).toBe(5760);
  });

  it('mais de uma cabeça: por kg e por @ usam o peso TOTAL (qtd × peso por cabeça)', () => {
    expect(totalDoValor('kg', 10, 2, 140)).toBe(2800);
    expect(totalDoValor('arroba', 300, 2, 150)).toBe(3000);
    expect(totalDoValor('cab', 1000, 3, 0)).toBe(3000);
  });

  it('as formas de um total (o 06/11 da Santa Rita: R$ 4.025,00, 1 vaca de 350 kg)', () => {
    const f = formasDoTotal(4025, 1, 350);
    expect(f).toEqual({ total: 4025, porCab: 4025, porKg: 11.5, porArroba: 345, arrobasCab: 350 / 30 });
  });

  it('NULL, nunca zero: sem quantidade não há conta; sem peso não há por kg nem por @', () => {
    expect(fatorDaBase('cab', 0, 480)).toBeNull();
    expect(fatorDaBase('kg', 1, 0)).toBeNull();
    expect(fatorDaBase('arroba', 1, 0)).toBeNull();
    expect(totalDoValor('kg', 12, 1, 0)).toBeNull();
    expect(totalDoValor('cab', null, 1, 480)).toBeNull();
    expect(totalDoValor('total', 100, 0, 0)).toBe(100);
    const f = formasDoTotal(1000, 2, 0);
    expect([f.porCab, f.porKg, f.porArroba, f.arrobasCab]).toEqual([500, null, null, null]);
    expect(formasDoTotal(null, 1, 480).porKg).toBeNull();
  });

  it('trocar de base converte o número e mantém o total', () => {
    expect(trocarDeBase('kg', 'arroba', 12, 1, 480)).toBe(360);
    expect(trocarDeBase('arroba', 'cab', 360, 1, 480)).toBe(5760);
    expect(trocarDeBase('cab', 'kg', 5760, 2, 480)).toBe(12);
    expect(trocarDeBase('kg', 'cab', 12, 0, 480)).toBeNull();
  });

  it('a fonte da sugestão é DITA: "valor do rebanho de out/2026" · "a venda de 14/08/2026"', () => {
    expect(fraseDaFonte({ tipo: 'valor_rebanho', anoMes: '2026-10' })).toBe('valor do rebanho de out/2026');
    expect(fraseDaFonte({ tipo: 'venda', data: '2026-08-14' })).toBe('a venda de 14/08/2026');
  });
});
