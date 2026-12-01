/**
 * CONSUMO-VALOR-KG-ARROBA-01 D3 (mock aprovado 30/11 16:31) — o valor do consumo grava na MOVIMENTAÇÃO (`valor_total`), como a Morte.
 * Antes ia só ao financeiro e a lista (Saídas › Cons.) mostrava "-" com valor existindo. O ramo vive dentro do `valorTotalFinal` do
 * LancamentosTab (componente de 6 mil linhas, sem como montá-lo aqui): a trava é na fonte, como as outras do arquivo.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const src = readFileSync('src/pages/LancamentosTab.tsx', 'utf8');
const ramo = src.slice(src.indexOf('const valorTotalFinal = isBoitelVenda'), src.indexOf('const abateDataVenda'));

describe('o consumo grava o valor na movimentação', () => {
  it('o `valorTotalFinal` tem o ramo do consumo com o total do componente (null vira undefined, nunca zero)', () => {
    expect(ramo).toMatch(/: isConsumo\s*\?\s*\(consumoValorTotal \?\? undefined\)/);
    expect(ramo).not.toMatch(/consumoValorTotal \?\? 0/);
  });
  it('o financeiro do consumo nasce do MESMO total', () => {
    expect(src).toMatch(/gerarFinanceiroConsumo\(\{[\s\S]{0,900}valorTotal: consumoValorTotal,/);
  });
});
