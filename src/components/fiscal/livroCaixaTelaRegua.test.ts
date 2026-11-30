/**
 * LIVRO CAIXA F2 — acertos do gate de 30/11 (régua de corte): fora de tabela nada de "…"; em tabela o texto corta com "…" e o inteiro
 * no `title`, número nunca corta. Trava na fonte (o layout se mede no `check:ui-cortes`, cenas livro-caixa*).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const src = readFileSync('src/components/fiscal/LivroCaixaTela.tsx', 'utf8');
const trecho = (de: string, ate: string) => src.slice(src.indexOf(de), src.indexOf(ate, src.indexOf(de)));

describe('Livro Caixa — a régua de corte', () => {
  it('o chip do produtor mostra o NOME INTEIRO (sem truncate nem largura máxima); a fila de chips rola no lugar', () => {
    const chip = trecho('function ChipDoProdutor', 'function FaixaDoExercicio');
    expect(chip).not.toMatch(/truncate/);
    expect(chip).not.toMatch(/max-w-\[/);
    expect(chip).toContain('whitespace-nowrap');
    expect(src).toMatch(/overflow-x-auto" data-testid="livro-caixa-produtores"/);
  });

  it('as dívidas do Demonstrativo são uma TABELA: o nome do contrato corta com o inteiro no title, o saldo não corta', () => {
    const div = trecho('data-testid="dem-dividas"', 'data-testid="dem-dividas-total"');
    expect(div).toContain('<table');
    expect(div).toMatch(/<td className="truncate px-1" title=\{c\.nome\}>/);
    expect(div).toMatch(/<td className="whitespace-nowrap px-1 text-right">/);
    expect(div).not.toMatch(/<span className="[^"]*truncate[^"]*" title=\{c\.nome\}/);
  });
});
