/**
 * UI-TABELA-ROLA-01 — a tabela que rola dentro do quadro. jsdom não faz layout: aqui se prova a ESTRUTURA que garante a regra (o quadro sem
 * padding é quem rola; cabeçalho e rodapé presos e opacos; larguras fixas; texto com o inteiro no title). O layout se mede no
 * `check:ui-cortes` (linha acima do cabeçalho, rodapé que não fica preso).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { render, screen, within } from '@testing-library/react';
import { TabelaRolaInterna, FUNDO_DO_CABECALHO, FUNDO_DO_RODAPE, type ColunaRolaInterna } from './tabela-rola-interna';
import { rodapeDoArquivo } from '@/components/conciliacao/PainelDaConta';

type L = { id: string; data: string; texto: string; valor: number };
const COLS: ColunaRolaInterna<L>[] = [
  { chave: 'data', titulo: 'Data', largura: 76, tipo: 'data', valor: (l) => l.data },
  { chave: 'texto', titulo: 'Histórico', tipo: 'texto', valor: (l) => l.texto, dica: (l) => l.texto },
  { chave: 'valor', titulo: 'Valor', largura: 104, tipo: 'numero', valor: (l) => String(l.valor) },
];
const LINHAS: L[] = [{ id: 'a', data: '05/11/2026', texto: 'RECEBIMENTO PIX DE UM NOME MUITO LONGO', valor: 10 }, { id: 'b', data: '06/11/2026', texto: 'TARIFA', valor: -2 }];

describe('TabelaRolaInterna', () => {
  it('o quadro rola SEM padding; cabeçalho preso no topo e opaco em cada th; colunas de largura fixa', () => {
    render(<TabelaRolaInterna testid="t" colunas={COLS} linhas={LINHAS} chaveDaLinha={(l) => l.id} />);
    const quadro = screen.getByTestId('t-quadro');
    expect(quadro.className).toMatch(/overflow-auto/);
    expect(quadro.className).toMatch(/min-h-0/);
    expect(quadro.className).not.toMatch(/(^|\s)(p|py|pt|pb)-/);
    const tabela = screen.getByTestId('t');
    expect(tabela.className).toContain('table-fixed');
    expect(tabela.className).toContain('border-separate');
    expect([...tabela.querySelectorAll('col')].map((c) => c.style.width)).toEqual(['76px', '', '104px']);
    const thead = tabela.querySelector('thead')!;
    expect(thead.className).toMatch(/sticky top-0 z-\[2\]/);
    for (const th of thead.querySelectorAll('th')) expect(th.className).toContain(FUNDO_DO_CABECALHO);
    expect(tabela.querySelector('tfoot')).toBeNull();
  });

  it('texto corta com "…" e o inteiro no title; número à direita e sem quebra; data sem quebra', () => {
    render(<TabelaRolaInterna testid="t" colunas={COLS} linhas={LINHAS} chaveDaLinha={(l) => l.id} />);
    const [data, texto, valor] = [...screen.getByTestId('t').querySelectorAll('tbody tr')[0].children];
    expect(texto.className).toContain('truncate');
    expect(texto.getAttribute('title')).toBe('RECEBIMENTO PIX DE UM NOME MUITO LONGO');
    expect(valor.className).toMatch(/text-right/);
    expect(valor.className).toMatch(/whitespace-nowrap/);
    expect(data.className).toMatch(/whitespace-nowrap/);
    expect(data.getAttribute('title')).toBeNull();
  });

  it('o rodapé: preso no pé, CINZA dos totais (D1) com texto escuro, opaco, negrito — mesmo com o cabeçalho escuro', () => {
    render(<TabelaRolaInterna testid="t" colunas={COLS} linhas={LINHAS} chaveDaLinha={(l) => l.id} fundo="#162931"
      rodape={{ rotulo: 'Total do arquivo', valores: { valor: '8,00' } }} />);
    const tfoot = screen.getByTestId('t-rodape');
    expect(tfoot.tagName).toBe('TFOOT');
    expect(tfoot.className).toMatch(/sticky bottom-0 z-\[2\]/);
    const rot = screen.getByTestId('t-rodape-rotulo');
    expect(rot.getAttribute('colspan')).toBe('2');
    expect(rot.textContent).toBe('Total do arquivo');
    const val = screen.getByTestId('t-rodape-valor');
    expect(val.textContent).toBe('8,00');
    expect(FUNDO_DO_RODAPE).toBe('#e9edf3');
    expect(tfoot.querySelector('tr')!.className).toContain('text-foreground');
    expect(tfoot.querySelector('tr')!.className).not.toContain('text-primary-foreground');
    for (const td of tfoot.querySelectorAll('td')) {
      expect(td.className).toContain('font-semibold');
      expect(td.getAttribute('style')).toMatch(/background: (#e9edf3|rgb\(233, 237, 243\))/);
    }
    // o cabeçalho segue com o fundo dele
    for (const th of screen.getByTestId('t').querySelectorAll('th')) expect(th.getAttribute('style')).toMatch(/background: (#162931|rgb\(22, 41, 49\))/);
  });

  it('o rótulo ocupa SÓ as colunas antes do 1º valor (Entradas · Saídas: o total de cada uma sob a sua coluna)', () => {
    const C4: ColunaRolaInterna<L>[] = [COLS[0], COLS[1], { ...COLS[2], chave: 'entradas', titulo: 'Entradas' }, { ...COLS[2], chave: 'saidas', titulo: 'Saídas' }];
    render(<TabelaRolaInterna testid="t" colunas={C4} linhas={LINHAS} chaveDaLinha={(l) => l.id} rodape={{ rotulo: 'Total', valores: { entradas: '10,00', saidas: '-2,00' } }} />);
    expect(screen.getByTestId('t-rodape-rotulo').getAttribute('colspan')).toBe('2');
    expect([screen.getByTestId('t-rodape-entradas').textContent, screen.getByTestId('t-rodape-saidas').textContent]).toEqual(['10,00', '-2,00']);
  });

  it('sem linhas: a frase do vazio DENTRO do quadro (a altura não muda)', () => {
    render(<TabelaRolaInterna testid="t" colunas={COLS} linhas={[]} chaveDaLinha={(l) => l.id} vazio="Nada aqui." />);
    expect(within(screen.getByTestId('t-quadro')).getByText('Nada aqui.')).toBeTruthy();
  });
});

describe('o pé do Ver o arquivo (rodapeDoArquivo)', () => {
  const MOVS = [{ id: '1', data: '2026-11-05', descricao: 'A', valor: 0.1 }, { id: '2', data: '2026-11-06', descricao: 'B', valor: 0.2 }, { id: '3', data: '2026-11-07', descricao: 'C', valor: -1000 }];
  it('com o saldo do banco: "Saldo final em dd/mm/aaaa" e o saldo (não a soma)', () => {
    const r = rodapeDoArquivo({ saldoFinal: 12345.67, saldoData: '2026-11-25' }, MOVS);
    expect(r.rotulo).toBe('Saldo final em 25/11/2026');
    expect(r.valores.valor).toBe('12.345,67');
  });
  it('saldo sem data: "Saldo final"', () => {
    expect(rodapeDoArquivo({ saldoFinal: -5, saldoData: null }, MOVS).rotulo).toBe('Saldo final');
  });
  it('sem saldo: "Total do arquivo" = a soma ao centavo — nunca um saldo inventado', () => {
    const r = rodapeDoArquivo({ saldoFinal: null, saldoData: null }, MOVS);
    expect(r.rotulo).toBe('Total do arquivo');
    expect(r.valores.valor).toBe('-999,70');
  });
});

describe('trava na fonte', () => {
  it('o Ver o arquivo usa a TabelaRolaInterna e o quadro dele não tem mais o padding', () => {
    const src = readFileSync('src/components/conciliacao/PainelDaConta.tsx', 'utf8');
    const ver = src.slice(src.indexOf('function VerArquivo'), src.indexOf('function DesfazerComprovante'));
    expect(ver).toContain('<TabelaRolaInterna testid="painel-ver-movimentos"');
    expect(ver).not.toMatch(/overflow-y-auto px-4 py-2/);
    expect(ver).not.toContain('<thead');
  });
});
