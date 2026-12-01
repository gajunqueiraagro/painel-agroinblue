/**
 * CADASTRO-PASTOS-LAYOUT (Gabriel 01/12 13:38) — o botão que cria pasto diz o que cria ("Novo pasto", não só "Novo") e fica no grupo da
 * direita que não encolhe (o "+ Novo" cortado na borda foi o "não tem como incluir novo pasto"). Lê a FONTE da barra do PastosTab, que é a
 * mesma nos dois pais (V2Fazendas pelo portal; CadastrosTab no topo).
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const fonte = fs.readFileSync(path.resolve(__dirname, 'PastosTab.tsx'), 'utf8');

describe('CADASTRO-PASTOS-LAYOUT — a barra dos pastos', () => {
  it('o "+ Novo" chama-se "Novo pasto"', () => {
    const botao = fonte.slice(fonte.indexOf('data-testid="pastos-novo"'), fonte.indexOf('</Button>', fonte.indexOf('data-testid="pastos-novo"')));
    expect(botao).toMatch(/\/>Novo pasto\s*$/);
  });
  it('a barra ocupa a linha (w-full); título, ações e "+ Novo pasto" nunca encolhem (flex-none); sem lugar, as ações descem (flex-wrap)', () => {
    const inicio = fonte.indexOf('const barra = (');
    const trecho = fonte.slice(inicio, fonte.indexOf('<div className="flex rounded border overflow-hidden">', inicio));
    expect(trecho).toContain('className="flex w-full min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-1"');
    expect(trecho).toMatch(/className="flex flex-none items-center gap-2">\s*<h2 className="text-xs font-bold">Pastos<\/h2>/);
    expect(trecho).toMatch(/className="flex flex-none items-center gap-2">\s*$/);
    expect(fonte).toMatch(/className="h-7 flex-none text-xs".*data-testid="pastos-novo"/);
  });
});
