/**
 * CASAR-MODAL-REGUA-01 v3 (mock aprovado 02/12 15:48) — EXTRATO em cima, SISTEMA em 2 andares. Largura: de 1100px o 1º andar tem Comp. ·
 * Venc. · Pgto. · Descrição · NF · Valor · Status · Aplicar; abaixo (a regra do P101) saem Comp. e Pgto. (a competência vai ao title da
 * Descrição). O extrato usa a MESMA grade do 1º andar (data sobre Pgto., histórico sobre Descrição, valor sobre Valor). Sintético.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { TabelaDosLevados, nomeNoBancoDaLinha, atividadeInteira, type LinhaDoLevado } from '@/components/conciliacao/TabelaDosLevados';

const LEVADO: LinhaDoLevado = {
  lancamento_id: 'l1', data_vencimento: '2026-11-10', descricao: 'Sal mineral', fornecedor: 'Casa do Campo Sintética Ltda',
  numero_documento: '270', status_transacao: 'programado', valor_assinado: -1404, valorTexto: '1.404,00', competencia: '2026-10-02',
  fazendaCodigo: 'PUR', fazendaNome: 'Faz. Pureza', escopoNegocio: 'pecuaria', subcentro: 'Sal e Minerais Pecuária',
};
const largura = (px: number) => Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: px });
const EXT = { data: '2026-11-03', historico: 'PAGAMENTO DE BOLETO - CASA DO CAMPO SINTETICA', valor: -1404 };
const tabela = (l: LinhaDoLevado = LEVADO) => render(<TabelaDosLevados extrato={EXT} levados={[l]} onValor={() => {}} onRemover={() => {}} />);
const colunas = (el: Element | null) => [...(el?.querySelectorAll(':scope > td, :scope > th') ?? [])].reduce((t, c) => t + Number(c.getAttribute('colspan') ?? 1), 0);

afterEach(() => { cleanup(); largura(1024); });

describe('Casar v3 — os dois blocos', () => {
  it('a 1100px: o 1º andar com as 8 colunas; o extrato na MESMA grade (Data sob Pgto., Valor sob Valor); o 2º andar com Fornecedor · Nome no banco · Fazenda · Atividade · Plano', () => {
    largura(1100);
    tabela();
    expect(screen.getByTestId('bloco-extrato-rotulo').textContent).toBe('EXTRATOreal');
    expect(screen.getByTestId('bloco-sistema-rotulo').textContent).toBe('SISTEMA');
    const linha = screen.getByTestId('levado-linha');
    const ext = screen.getByTestId('levados-extrato');
    expect(colunas(linha)).toBe(8);
    expect(colunas(ext)).toBe(8);
    /* a data do banco na 3ª coluna (a do Pgto.), o valor na 6ª (a do Valor) */
    const posicao = (tr: Element, alvo: Element) => { let k = 0; for (const c of tr.children) { if (c === alvo) return k; k += Number(c.getAttribute('colspan') ?? 1); } return -1; };
    expect(posicao(ext, ext.children[2])).toBe(2);
    expect(ext.children[2].textContent).toBe('03/11/2026');
    expect(posicao(ext, screen.getByTestId('levados-extrato-valor'))).toBe(posicao(linha, screen.getByTestId('levado-linha-valor')));
    expect(screen.getByTestId('levado-linha-competencia').textContent).toBe('02/10/2026');
    expect(screen.getByTestId('levado-linha-fornecedor').textContent).toBe('Casa do Campo Sintética Ltda');
    expect(screen.getByTestId('levado-linha-fazenda').textContent).toBe('PUR');
    expect(screen.getByTestId('levado-linha-atividade').textContent).toBe('Pecuária');
    expect(screen.getByTestId('levado-linha-plano').textContent).toBe('Sal e Minerais Pecuária');
    expect(screen.getByTestId('levado-linha-status').textContent).toBe('Programado');
  });
  it('fornecedor e plano nunca cortam (quebram); o histórico do banco vem inteiro', () => {
    largura(1100);
    tabela();
    for (const id of ['levado-linha-fornecedor', 'levado-linha-plano', 'levados-extrato-historico']) {
      expect(screen.getByTestId(id).className).toContain('whitespace-normal');
      expect(screen.getByTestId(id).className).not.toContain('truncate');
    }
    expect(screen.getByTestId('levados-extrato-historico').textContent).toBe(EXT.historico);
  });
  it('abaixo de 1100px saem Comp. e Pgto.; a competência vai ao title da Descrição; o extrato segue a grade', () => {
    largura(1099);
    tabela();
    expect(screen.queryByTestId('levado-linha-competencia')).toBeNull();
    expect(screen.queryByTestId('levado-linha-pgto')).toBeNull();
    expect(colunas(screen.getByTestId('levado-linha'))).toBe(6);
    expect(colunas(screen.getByTestId('levados-extrato'))).toBe(6);
    expect(screen.getByTestId('levado-linha-descricao').getAttribute('title')).toBe('Sal mineral · Competência: 02/10/2026');
  });
  it('Nome no banco: ✓ confere quando o nome está no histórico; ≠ nome quando não; — sem fornecedor', () => {
    largura(1100);
    tabela();
    expect(screen.getByTestId('levado-linha-nome-banco').getAttribute('data-nome')).toBe('confere');
    expect(nomeNoBancoDaLinha('Outro Fornecedor Diferente', EXT.historico)).toBe('difere');
    expect(nomeNoBancoDaLinha(null, EXT.historico)).toBe('sem');
    expect(atividadeInteira('agricultura')).toBe('Agricultura');
  });
});
