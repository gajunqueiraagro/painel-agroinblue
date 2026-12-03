/** CAD-FAZENDAS-02 (Gabriel 07:44 b) — o CAR na lista: abreviado sem cortar o número no meio; o inteiro vai no title (números INVENTADOS). */
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
import { carCurto } from './ListaDeFazendas';

describe('CAD-FAZENDAS-02 · CAR curto', () => {
  it('recibo do SICAR (UF-IBGE-hash) → UF e município com "…"; curto fica inteiro; minúscula e espaço não importam', () => {
    expect(carCurto('MS-5003207-1A2B3C4D5E6F7A8B9C0D1E2F3A4B5C6D')).toBe('MS-5003207…');
    expect(carCurto(' ms-5002704-ffeeddccbbaa99887766554433221100 ')).toBe('MS-5002704…');
    expect(carCurto('MS-1')).toBe('MS-1');
    expect(carCurto('12345678901234')).toBe('1234567890…');
  });
});
