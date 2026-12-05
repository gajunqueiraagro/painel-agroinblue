/**
 * LIVRO CAIXA F1 — a coluna "LC" da lista de Lançamentos (mock livro-caixa-selo-lista-v2; L1 = (a), logo depois do Valor, Gabriel 25/11).
 * O lado vem PRONTO na linha da `fn_fin_v2_lista_pagina` (`livro`); aqui se prova o selo, o filtro que vai ao banco, a exportação e a
 * ligação na tela (a `FinanceiroV2Tab` não se monta em teste: a ligação é lida da FONTE, como em `colunasDaListaV2.test.tsx`).
 */
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { livroParaExportar, seloDaLinha } from '@/lib/financeiro/livroCaixa';
import { filtrosDaPaginaV2, type FiltrosDaTelaV2 } from '@/lib/financeiro/listaPaginaV2';
import { CelulaDoLivro } from '@/components/financeiro-v2/MarcaDoLivroCaixa';

const tela = readFileSync(resolve(__dirname, '../../pages/FinanceiroV2Tab.tsx'), 'utf8');
const exportar = readFileSync(resolve(__dirname, './FinanceiroV2ExportMenu.tsx'), 'utf8');

describe('seloDaLinha — o `livro` da linha vira o selo da coluna LC', () => {
  it('✓ entra · ○ fora · ? confirmar · ± partes em lados diferentes; o porquê no title', () => {
    expect(seloDaLinha({ lado: 'entra', origem: 'regra', motivo: 'custeio da atividade' }))
      .toEqual({ lado: 'entra', simbolo: '✓', excecao: false, titulo: 'Entra · custeio da atividade' });
    expect(seloDaLinha({ lado: 'fora', origem: 'regra', motivo: 'transferência' })?.simbolo).toBe('○');
    expect(seloDaLinha({ lado: 'confirmar', origem: 'sem_classificacao', motivo: '' }))
      .toEqual({ lado: 'confirmar', simbolo: '?', excecao: false, titulo: 'Confirmar com o contador' });
    const m = seloDaLinha({ lado: 'misto', origem: 'misto', motivo: 'a · b' });
    expect(m?.simbolo).toBe('±');
    expect(m?.titulo).toBe('Partes em lados diferentes (cada conta tem a sua regra)');
  });
  it('a exceção leva o ◆ e diz que é exceção; sem marca ou peça torta = nada', () => {
    expect(seloDaLinha({ lado: 'entra', origem: 'excecao', motivo: 'venda da safra' }))
      .toMatchObject({ excecao: true, titulo: 'Entra · exceção: venda da safra' });
    expect(seloDaLinha(null)).toBeNull();
    expect(seloDaLinha({ lado: 'xyz' })).toBeNull();
    expect(seloDaLinha(['entra'])).toBeNull();
  });
  it('a célula: o símbolo, o ◆ e o title; sem marca, vazia (sem texto)', () => {
    const { container, rerender } = render(<table><tbody><tr><CelulaDoLivro livro={{ lado: 'entra', origem: 'excecao', motivo: 'm' }} /></tr></tbody></table>);
    const td = screen.getByTestId('celula-livro-caixa');
    expect(td.textContent).toBe('✓◆');
    expect(td.getAttribute('title')).toBe('Entra · exceção: m');
    expect(td.getAttribute('data-lado')).toBe('entra');
    rerender(<table><tbody><tr><CelulaDoLivro livro={null} /></tr></tbody></table>);
    expect(container.querySelector('[data-testid="celula-livro-caixa"]')?.textContent).toBe('');
  });
});

describe('o filtro "Livro caixa" vai ao BANCO', () => {
  const base: FiltrosDaTelaV2 = {
    fazendaId: '__all__', anos: ['2026'], meses: [], dimensao: 'financeira', tipoOperacao: '__all__', status: [], contaOrigem: '__all__',
    contaDestino: '__all__', macro: '__all__', grupo: '__all__', centro: '__all__', subcentro: '__all__', safra: '__all__', cultura: '__all__',
    atividade: '__all__', produto: '', documento: '', fornecedor: '__all__', modoSemCaixa: 'ocultar',
  };
  it('Todos (ou ausente) não vai; Entra/Fora/Pendente vão como `livro`', () => {
    expect(filtrosDaPaginaV2(base)).not.toHaveProperty('livro');
    expect(filtrosDaPaginaV2({ ...base, livro: 'todos' })).not.toHaveProperty('livro');
    expect(filtrosDaPaginaV2({ ...base, livro: 'pendente' }).livro).toBe('pendente');
    expect(filtrosDaPaginaV2({ ...base, livro: 'fora' }).livro).toBe('fora');
  });
});

describe('Exportar: a coluna "Livro caixa"', () => {
  it('o texto da coluna; sem marca, vazio (nunca "-")', () => {
    expect(livroParaExportar({ lado: 'entra', origem: 'regra', motivo: '' })).toBe('Entra');
    expect(livroParaExportar({ lado: 'confirmar', origem: 'regra', motivo: '' })).toBe('Confirmar');
    expect(livroParaExportar({ lado: 'misto', origem: 'misto', motivo: '' })).toBe('Partes em lados diferentes');
    expect(livroParaExportar(null)).toBe('');
  });
  it('a coluna logo depois do Valor, só com produtor (e a largura dela no mesmo lugar)', () => {
    expect(exportar).toContain("'Valor': Math.abs(r.valor),\n    ...(livroCaixa ? { 'Livro caixa': r.livro } : {}),");
    expect(exportar).toContain('// Descrição · Fornecedor · Valor\n          ...(livroCaixa ? [{ wch: 26 }] : []),');
    expect(tela.match(/livroCaixa=\{comLivro\}/g)).toHaveLength(2);
  });
});

describe('a tela: a coluna LC logo depois do Valor, só com produtor rural', () => {
  it('o cabeçalho LC vem logo depois do Valor, e a célula logo depois da do Valor', () => {
    expect(tela).toMatch(/>Valor<SortIndicator field="valor" \/><\/ThDaLista>\n {18}\{comLivro && \(\n {20}<ThDaLista recuo="px-0"[^\n]*data-testid="th-livro-caixa" ordenar=\{\(\) => toggleSort\('lc'\)\}>LC<SortIndicator field="lc" \/><\/ThDaLista>/);
    expect(tela).toMatch(/<\/CelulaValor>\n[^\n]*LIVRO CAIXA F1[^\n]*\n {24}\{comLivro && <CelulaDoLivro livro=\{Reflect\.get\(l, 'livro'\)\} \/>\}/);
  });
  it('22px depois do Valor; Produto −8, Fornecedor −7, Classificação −7 (a soma não muda); as contagens de coluna +1', () => {
    expect(tela).toMatch(/ {16}94,\n[^\n]*\n {16}\.\.\.\(comLivro \? \[22\] : \[\]\),/);
    /* FIN-LISTA-CONTA-01: e com a coluna Conta, −19/−19/−18 */
    expect(tela).toContain('(modoIntensivo ? (contasAmpliado ? 108 : 170) : 103) - (comLivro ? 8 : 0) - (comConta ? 19 : 0),');
    expect(tela).toContain('(modoIntensivo ? (contasAmpliado ? 86 : 147) : 99) - (comLivro ? 7 : 0) - (comConta ? 19 : 0),');
    expect(tela).toContain('(modoIntensivo ? (contasAmpliado ? 92 : 153) : 96) - (comLivro ? 7 : 0) - (comConta ? 18 : 0),');
    /* FIN-LISTA-CONTA-01: +1 coluna (Conta) fora do Ampliado com as contas */
    expect(tela).toContain('colunas={(modoIntensivo && contasAmpliado ? 17 : 16) + (comLivro ? 1 : 0)}');
    expect(tela).toContain('colSpan={(modoIntensivo && contasAmpliado ? 18 : 17) + (comLivro ? 1 : 0)}');
    expect(tela).toMatch(/const chaveDaLista[\s\S]*?paginaDaLista, comLivro,\n {2}\];/);
  });
  it('o seletor só com produtor; o filtro sem produtor é "todos"; o Limpar e a troca de cliente voltam a Todos (P94)', () => {
    expect(tela).toContain('{comLivro && (\n            <span className="inline-flex shrink-0 items-center gap-1.5" data-testid="filtro-livro-caixa">');
    expect(tela).toContain("livro: comLivro ? livroFiltro : 'todos',");
    expect(tela).toMatch(/const voltarAoPadrao = \(\) => \{[\s\S]*?setLivroFiltro\('todos'\);[\s\S]*?\n {2}\};/);
    expect(tela).toContain('void temProdutorRural(cli).then((sim) => { if (vivo) setComLivro(sim); });');
  });
});
