/**
 * UI-CLEAN-01 + UI-TABELA-ROLA-01 P1 (Gabriel 04/12 15:42) — os consertos NO COMPONENTE (valem para todas as telas), lidos da fonte:
 *  (2) o "g" cortado: texto com `truncate` (overflow hidden) e `leading-none` corta a perna de g/p/q/j/y — a barra do caminho (todas as telas),
 *      o título do modal da Visão geral e o subtítulo do CabecalhoDaTela têm a caixa da letra inteira;
 *  (9) o cabeçalho/rodapé das tabelas num token próprio (`--tabela-cabecalho` #144471, o meio-termo), os botões seguem no --primary;
 *  P1  a seção fora do app-shell também tem ALTURA (md:h-full): a tela que rola por dentro não faz a página crescer.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ler = (f: string) => readFileSync(resolve(__dirname, '../..', f), 'utf8');
/** as classes (className="…" ou cn('…')) que têm ao mesmo tempo um corte (truncate / overflow-hidden) e leading-none */
const cortaPerna = (fonte: string) => (fonte.match(/(?:className="[^"]*"|cn\('[^']*')/g) ?? [])
  .filter((c) => /\b(truncate|overflow-hidden)\b/.test(c) && /\bleading-none\b/.test(c));

describe('UI-CLEAN-01 — consertos no componente', () => {
  it('(2) nenhum texto com corte + leading-none na barra do caminho, no modal da Visão geral nem no CabecalhoDaTela', () => {
    for (const f of ['v2/components/BarraSecao.tsx', 'v2/pages/visaoGeral/ModalDaVisaoGeral.tsx', 'components/ui/cabecalho-da-tela.tsx']) {
      expect(cortaPerna(ler(f)), f).toEqual([]);
    }
    /* a busca sabe achar (auto-teste): a classe de antes da barra seria pega */
    expect(cortaPerna('<p className="min-w-0 truncate text-[10px] leading-none text-white">')).toHaveLength(1);
  });
  it('(9) o azul próprio das tabelas: o token, a cor do tailwind e os cabeçalhos/rodapés que o usam', () => {
    expect(ler('index.css')).toContain('--tabela-cabecalho: 209 70% 26%;');
    expect(ler('index.css')).toMatch(/\.financeiro-table-head th \{\n  background: hsl\(var\(--tabela-cabecalho\)\);/);
    expect(readFileSync(resolve(__dirname, '../../..', 'tailwind.config.ts'), 'utf8')).toContain('"tabela-cab": "hsl(var(--tabela-cabecalho))"');
    expect(ler('components/ui/tabela-rola-interna.tsx')).toContain("export const FUNDO_DO_CABECALHO = 'bg-tabela-cab';");
    expect(ler('components/ui/regua-tabela.tsx')).toContain("export const RODAPE_REGUA = 'shrink-0 border-t bg-tabela-cab");
  });
  it('P1 a seção fora do app-shell tem altura (md:h-full) e segue rolando (overflow-auto no <section>)', () => {
    const v2 = ler('v2/V2Index.tsx');
    expect(v2).toContain(': "w-full min-w-0 pb-16 md:pb-0 md:h-full"');
    expect(v2).toContain(': "flex-1 min-h-0 min-w-0 overflow-auto"');
  });
  it('o rodapé da tabela da casa (TableFooter) fica preso no fundo', () => {
    expect(ler('components/ui/table.tsx')).toContain('<tfoot ref={ref} className={cn("sticky bottom-0 z-10 border-t');
  });
});
