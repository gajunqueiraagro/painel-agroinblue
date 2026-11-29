/** Chat 29/11 11:05 — a busca da Caixa: texto, CNPJ, nº, valor ("2808" e "2.808,00"), descrição do lançamento ligado; grupos só com o que casou. */
import { describe, expect, it } from 'vitest';
import { casaNaCaixa, termoDaCaixa, valorDoTermo } from './buscaDaCaixa';

const NF = { textos: ['NF 763360 Alta Genetics', 'ALTA GENETICS DO BRASIL', 'Semen 2364 da cris kriz'], documentos: ['763360', '12345678000190'], valores: [2808] };
describe('busca da Caixa', () => {
  it('S1 o valor: "2808", "2.808,00", "R$ 2.808,00" e "2.808" casam 2.808,00; "61,29" é 61,29', () => {
    expect([valorDoTermo('2808'), valorDoTermo('2.808,00'), valorDoTermo('R$ 2.808,00'), valorDoTermo('2.808'), valorDoTermo('61,29')]).toEqual([2808, 2808, 2808, 2808, 61.29]);
    expect(casaNaCaixa(NF, termoDaCaixa('2.808,00'))).toBe(true);
    expect(casaNaCaixa(NF, termoDaCaixa('2808'))).toBe(true);
    expect(casaNaCaixa(NF, termoDaCaixa('351,00'))).toBe(false);
  });
  it('S2 texto sem acento/maiúscula (emitente, descrição do lançamento ligado), nº e CNPJ pelos dígitos', () => {
    expect(casaNaCaixa(NF, termoDaCaixa('genétics'))).toBe(true);
    expect(casaNaCaixa(NF, termoDaCaixa('cris kriz'))).toBe(true);
    expect(casaNaCaixa(NF, termoDaCaixa('763.360'))).toBe(true);
    expect(casaNaCaixa(NF, termoDaCaixa('12.345.678'))).toBe(true);
    expect(casaNaCaixa(NF, termoDaCaixa('energisa'))).toBe(false);
    expect(casaNaCaixa(NF, termoDaCaixa('  '))).toBe(true);
  });
});
