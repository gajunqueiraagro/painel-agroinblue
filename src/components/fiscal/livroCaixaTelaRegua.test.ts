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

/* D1 (Chat 30/11 07:12, "tudo menor"): a RÉGUA COMPACTA — texto 10 (cabeçalho 9,5), título 12, controle 22; nada a 11/13 nem botão/campo de 26 */
describe('Livro Caixa — a régua compacta (D1)', () => {
  it('nenhum texto acima de 12px, nenhum 11px, e o título no teto de 12', () => {
    const tamanhos = [...src.matchAll(/text-\[([0-9.]+)px\]/g)].map((m) => Number(m[1]));
    expect(tamanhos.length).toBeGreaterThan(10);
    expect(tamanhos.filter((t) => t > 12 || t === 11)).toEqual([]);
    expect(src).toMatch(/DialogTitle className="text-\[12px\]"/);
  });
  it('botão e campo dos modais na altura compacta (22px), nunca 26', () => {
    expect(src).not.toMatch(/h-\[26px\]/);
    expect(src).toMatch(/<Button size="sm" className="h-\[22px\]/);
  });
  it('nenhum controle (botão, campo, área de texto, seletor) acima de 22px — a régua do check:regua-compacta', () => {
    const altos = [...src.matchAll(/<(Button|Input|Textarea)\b[^>]*?h-\[(\d+)px\]/g)].filter((m) => Number(m[2]) > 22).map((m) => m[0].slice(0, 60));
    expect(altos).toEqual([]);
    expect(src).not.toMatch(/altura=\{(2[3-9]|[3-9]\d)\}/);
  });
});
