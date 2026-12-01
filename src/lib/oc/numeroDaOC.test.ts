import { describe, it, expect } from 'vitest';
import { numeroDaOC } from '@/lib/oc/numeroDaOC';
import { formatKg } from '@/lib/calculos/formatters';

describe('OC-LISTA-LAYOUT-01 — o número da OC (nada de id na tela)', () => {
  it('4 algarismos; acima de 9999, todos', () => {
    expect([1, 63, 999, 9999, 12345].map(numeroDaOC)).toEqual(['0001', '0063', '0999', '9999', '12345']);
  });
  it('sem número = "—" (ausente), nunca zero nem o id', () => {
    expect([null, undefined, 0, -1, Number.NaN].map(numeroDaOC)).toEqual(['—', '—', '—', '—', '—']);
  });
});

describe('OC-LISTA-LAYOUT-01 — regra do peso (Gabriel 01/12): sempre 2 casas, pelo formatador único', () => {
  it('com a unidade ("530,00 kg") e sem ela na coluna que já diz kg ("460,02")', () => {
    expect(formatKg(530)).toBe('530,00 kg');
    expect(formatKg(460.0167, { semUnidade: true })).toBe('460,02');
    expect(formatKg(1234.5, { semUnidade: true })).toBe('1.234,50');
  });
});
