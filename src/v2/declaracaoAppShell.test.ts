/**
 * REBANHO-ORGAO-01 F3 (Gabriel 28/11 12:31: "a tela ainda rola") — a Declaração ao órgão é APP-SHELL: a altura vem do pai, a página não
 * cresce (fora da lista, o `h-full` da tela não tem referência e quem rola é a página inteira — a bancada não pega, ela monta a tela com
 * altura fixa). Teste de fonte, como os da lista.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

describe('a Declaração ao órgão não rola a página', () => {
  it('está em SECOES_APP_SHELL (V2Index)', () => {
    const fonte = readFileSync(resolve(__dirname, 'V2Index.tsx'), 'utf8');
    const lista = /const SECOES_APP_SHELL = new Set\(\[([\s\S]*?)\]\);/.exec(fonte)?.[1] ?? '';
    expect(lista.length).toBeGreaterThan(0);                 // a busca sabe achar a lista
    expect(lista).toMatch(/'conciliacao'/);                  // auto-teste: acha uma que se sabe estar lá
    expect(lista).toMatch(/'declaracao-orgao'/);
  });
});
