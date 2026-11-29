/**
 * UI-ATUALIZANDO-01 fatia 1 (Gabriel 29/11 08:35) — o "Carregando…" em TEXTO sai da área que carrega: no lugar, o MESMO véu e a MESMA peça
 * da marca (`VeuDoCarregando`, camada por cima: não ocupa lugar, nada se desloca) e, num valor de card/barra, a peça pequena
 * (`CarregandoMini`: carregando NÃO é "—", que é dado ausente). jsdom não mede layout: aqui se prova a ESTRUTURA (camada absoluta, o
 * atraso, a leitura de tela) e a trava na fonte das 4 telas da fatia (Lançamentos, Conciliação, DRE, Fechamento).
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { render, screen, act } from '@testing-library/react';
import { VeuDoCarregando, CarregandoMini, FRASE_CARREGANDO } from './Atualizando';
import { ResumoDaListaV2 } from '@/components/financeiro-v2/ResumoDaListaV2';
import { arquivoDoCarregando } from '@/lib/marca/marca';

afterEach(() => { vi.useRealTimers(); });

describe('VeuDoCarregando — a peça sobre a ÁREA', () => {
  it('camada por cima (absoluta, não ocupa lugar), véu 50% + blur 1,5px, role=status + aria-busy, a peça com "Carregando…"', () => {
    render(<div className="relative" data-testid="pai"><VeuDoCarregando ativo atrasoMs={0} className="bottom-[23px]" /></div>);
    const veu = screen.getByTestId('veu-carregando');
    expect(veu.className).toContain('absolute inset-0');
    expect(veu.className).toContain('bottom-[23px]');
    expect(veu.className).toContain('bg-background/50');
    expect(veu.className).toContain('backdrop-blur-[1.5px]');
    expect(veu.getAttribute('role')).toBe('status');
    expect(veu.getAttribute('aria-busy')).toBe('true');
    expect(FRASE_CARREGANDO).toBe('Carregando…');
    const frase = screen.getByText(FRASE_CARREGANDO);
    expect(screen.getByTestId('peca-do-carregando').contains(frase)).toBe(true);
    expect(frase.className).toContain('text-[12px]');
    expect(frase.className).toContain('font-semibold');
  });

  it('preparo da noite 29/11: o véu NUNCA vira scrollport nem muda altura — sem overflow/altura própria; em Lançamentos ele é IRMÃO do scrollport (que segue o mesmo)', () => {
    render(<div className="relative"><VeuDoCarregando ativo atrasoMs={0} /></div>);
    const veu = screen.getByTestId('veu-carregando');
    expect(veu.className).not.toMatch(/(^|\s)(overflow-|h-|min-h-|max-h-)/);
    const tela = readFileSync('src/pages/FinanceiroV2Tab.tsx', 'utf8');
    const iVeu = tela.indexOf('testid="veu-lancamentos"');
    const iRolagem = tela.indexOf('<div ref={scrollContainerRef} className="min-h-0 flex-1 bg-card overflow-auto relative');
    expect(iVeu).toBeGreaterThan(0);
    expect(iRolagem).toBeGreaterThan(iVeu);
    // o véu fecha na MESMA linha (auto-fechado): não embrulha a tabela
    expect(tela.slice(iVeu, tela.indexOf('\n', iVeu))).toMatch(/\/>\s*$/);
    // a cena mede SÓ o que a frente desenha (a tabela inteira tem os achados conhecidos da FIN-V2-SEM-CORTE-01)
    const cortes = readFileSync('scripts/check-ui-cortes.mjs', 'utf8');
    const cena = cortes.slice(cortes.indexOf("nome: 'carregando-lancamentos'"), cortes.indexOf("nome: 'carregando-lancamentos-resumo'"));
    expect(cena).toContain(`regiao: '[data-testid="veu-lancamentos"]'`);
  });
  it('a releitura rápida não pisca: só aparece depois do atraso (150 ms); desligada = nada', () => {
    vi.useFakeTimers();
    const { rerender } = render(<VeuDoCarregando ativo />);
    expect(screen.queryByTestId('veu-carregando')).toBeNull();
    act(() => { vi.advanceTimersByTime(149); });
    expect(screen.queryByTestId('veu-carregando')).toBeNull();
    act(() => { vi.advanceTimersByTime(1); });
    expect(screen.getByTestId('veu-carregando')).toBeTruthy();
    rerender(<VeuDoCarregando ativo={false} />);
    expect(screen.queryByTestId('veu-carregando')).toBeNull();
  });
});

describe('CarregandoMini — a peça pequena no lugar de um valor que ainda vem', () => {
  it('14px, o desenho animado da marca (claro/escuro), a frase só para o leitor de tela', () => {
    render(<><CarregandoMini /><CarregandoMini fundo="escuro" testid="mini-escuro" /></>);
    const mini = screen.getByTestId('carregando-mini');
    expect(mini.getAttribute('role')).toBe('status');
    const img = mini.querySelector('img');
    expect(img?.getAttribute('src')).toBe(arquivoDoCarregando('claro'));
    expect(img?.style.width).toBe('14px');
    expect(mini.querySelector('.sr-only')?.textContent).toBe(FRASE_CARREGANDO);
    expect(screen.getByTestId('mini-escuro').querySelector('img')?.getAttribute('src')).toBe(arquivoDoCarregando('escuro'));
  });
});

describe('os cards Caixa · A pagar de Lançamentos', () => {
  it('lendo a 1ª página: a peça pequena no lugar do "—"; sem resposta e sem leitura: "—" (o ausente)', () => {
    const { rerender } = render(<ResumoDaListaV2 totais={null} pronto={null} bpoAtivo peloExtrato={null} carregando />);
    for (const id of ['resumo-entradas', 'resumo-saidas', 'resumo-transferencias', 'resumo-resultado', 'resumo-prontos', 'resumo-faltando']) {
      const valor = screen.getByTestId(`${id}-valor`);
      expect(valor.querySelector('[data-testid="carregando-mini"]')).not.toBeNull();
      expect(valor.textContent).not.toContain('—');
    }
    rerender(<ResumoDaListaV2 totais={null} pronto={null} bpoAtivo peloExtrato={null} />);
    expect(screen.getByTestId('resumo-entradas-valor').textContent).toBe('—');
    expect(screen.queryAllByTestId('carregando-mini')).toHaveLength(0);
  });
});

describe('trava na fonte — as 4 telas da fatia não têm mais "Carregando…" em texto na área que carrega', () => {
  /* tira os comentários (a história dos "Carregando..." fica neles) e procura o literal em JSX ou string */
  const semComentarios = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  const literal = /(>|['"`])\s*Carregando(\.\.\.|…)/;
  const TELAS: Array<[string, string | null]> = [
    ['src/pages/FinanceiroV2Tab.tsx', 'veu-lancamentos'],
    ['src/components/financeiro-v2/ResumoDaListaV2.tsx', null],
    ['src/components/financeiro-v2/SecaoSemCaixa.tsx', 'sem-caixa-carregando'],
    ['src/pages/ConciliacaoBancariaTab.tsx', 'veu-conciliacao'],
    ['src/pages/AgriDreLavouraTab.tsx', 'veu-dre'],
    ['src/pages/FechamentoTab.tsx', 'veu-fechamento'],
  ];
  it.each(TELAS)('%s', (arquivo, veu) => {
    const src = semComentarios(readFileSync(arquivo, 'utf8'));
    expect(src).not.toMatch(literal);
    if (veu) expect(src).toContain(`testid="${veu}"`);
  });
  it('o buscador acha o caso conhecido (auto-teste)', () => {
    expect(`<div className="x">Carregando...</div>`).toMatch(literal);
    expect(`{erro ?? 'Carregando…'}`).toMatch(literal);
    expect(semComentarios(`/* "Carregando..." */ const a = 1;`)).not.toMatch(literal);
  });
});
