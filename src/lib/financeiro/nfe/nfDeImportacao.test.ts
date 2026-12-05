/** NOTA-ETAPA1-CANDIDATOS-01 — o número da importação do banco não é NF (números SINTÉTICOS no formato do OFX). */
import { describe, it, expect } from 'vitest';
import { ehNumeroDeImportacao, numeroDeNotaDoLancamento } from './nfDeImportacao';

describe('ehNumeroDeImportacao — AAAAMMDD + 1 dígito + valor × 1000', () => {
  it('o caso do print: 02/04/2026 · 49.830,60 → "20260402149830600" é da importação', () => {
    expect(ehNumeroDeImportacao('20260402149830600', ['2026-04-02'], 4983060)).toBe(true);
    expect(ehNumeroDeImportacao('20260528149830600', [null, '2026-05-28', null], 4983060)).toBe(true);
    expect(ehNumeroDeImportacao('20261103212345670', ['2026-11-03'], 1234567)).toBe(true);   // outro dígito do meio (crédito)
  });
  it('NF de verdade, data que não é do lançamento, valor diferente, texto com letra: NÃO', () => {
    expect(ehNumeroDeImportacao('000.086.106', ['2026-04-02'], 4983060)).toBe(false);
    expect(ehNumeroDeImportacao('86106', ['2026-04-02'], 4983060)).toBe(false);
    expect(ehNumeroDeImportacao('20260403149830600', ['2026-04-02'], 4983060)).toBe(false);
    expect(ehNumeroDeImportacao('20260402149830700', ['2026-04-02'], 4983060)).toBe(false);
    expect(ehNumeroDeImportacao('2026040214983060A', ['2026-04-02'], 4983060)).toBe(false);
    expect(ehNumeroDeImportacao(null, ['2026-04-02'], 4983060)).toBe(false);
  });
  it('numeroDeNotaDoLancamento: o da importação vira null; o resto passa igual', () => {
    expect(numeroDeNotaDoLancamento('20260402149830600', ['2026-04-02'], 4983060)).toBeNull();
    expect(numeroDeNotaDoLancamento('000.086.106', ['2026-04-02'], 4983060)).toBe('000.086.106');
  });
});

describe('lerJaLancados — o nº da importação chega vazio (a etapa 1 nunca o mostra nem o trata como "outra nota")', () => {
  it('o do OFX vira null; a NF de verdade fica', async () => {
    const { lerJaLancados } = await import('./jaLancada');
    const base = { valor_cent: 4983060, vencimento: '2026-04-02', pagamento: '2026-04-02', competencia: '2026-04-02', por: ['valor'], parcelas: [] };
    const [a, b] = lerJaLancados([{ ...base, id: 'a', numero_documento: '20260402149830600' }, { ...base, id: 'b', numero_documento: '86106' }]);
    expect([a.numeroDocumento, b.numeroDocumento]).toEqual([null, '86106']);
  });
});
