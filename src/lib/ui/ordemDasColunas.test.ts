/**
 * UI-ORDEM-COLUNAS-01 (Gabriel 29/11 10:25) — a ordem fixa das colunas de lançamentos: Comp. · Venc. · Pgto. · Descrição · Fornecedor ·
 * (Conta/Fazenda/Plano) · NF · Valor · Status. O dono da tradução rótulo → coluna (`scripts/ui-cortes/ordemDasColunas.mjs`) e a
 * varredura do código (`scripts/check-ordem-colunas.mjs`), com os casos que o Gabriel apontou. Rótulos sintéticos.
 */
import { describe, it, expect } from 'vitest';
import { colunaDoRotulo, quebraDaOrdem } from '../../../scripts/ui-cortes/ordemDasColunas.mjs';
import { quebrasDoArquivo } from '../../../scripts/check-ordem-colunas.mjs';

describe('UI-ORDEM-COLUNAS-01 — a ordem das colunas de lançamentos', () => {
  it('a tradução: sem acento, sem maiúscula, com abreviação', () => {
    expect(['Comp.', 'Competência', 'Venc.', 'Vencimento', 'Pago em', 'Pgto.', 'Descrição', 'Histórico', 'Fornecedor', 'Favorecido', 'Conta', 'NF', 'Valor', 'Situação']
      .map(colunaDoRotulo)).toEqual(['comp', 'comp', 'venc', 'venc', 'pgto', 'pgto', 'desc', 'desc', 'forn', 'forn', 'meio', 'nf', 'valor', 'status']);
    expect(colunaDoRotulo('Δ valor')).toBeNull();
    expect(colunaDoRotulo('Por quê')).toBeNull();
  });
  it('o caso do Vincular a um lançamento (Gabriel 29/11 10:25): Fornecedor antes de Descrição reprova', () => {
    expect(quebraDaOrdem(['Fornecedor', 'Descrição', 'Venc.', 'Pago em', 'Valor', 'Δ valor', 'Situação', 'Conta', 'Por quê']))
      .toMatchObject({ antes: 'Fornecedor', depois: 'Descrição' });
  });
  it('a ordem da regra passa — com Δ, Por quê e ações no fim (colunas que a regra não conhece não contam)', () => {
    expect(quebraDaOrdem(['Comp.', 'Venc.', 'Pgto.', 'Descrição', 'Fornecedor', 'Conta', 'NF', 'Valor', 'Status', 'Δ', 'Por quê', ''])).toBeNull();
    expect(quebraDaOrdem(['Venc.', 'Pgto.', 'Descrição', 'Fornecedor', 'Conta', 'Valor', 'Situação', 'Δ', 'Por quê'])).toBeNull();
  });
  it('NF nunca na frente do Valor; Status nunca antes do Valor; data sempre primeiro', () => {
    expect(quebraDaOrdem(['Venc.', 'Descrição', 'Valor', 'NF'])).toMatchObject({ antes: 'Valor', depois: 'NF' });
    expect(quebraDaOrdem(['Data', 'Descrição', 'Situação', 'Valor'])).toMatchObject({ antes: 'Status', depois: 'Valor' });
    expect(quebraDaOrdem(['Descrição', 'Data', 'Valor'])).toMatchObject({ antes: 'Descrição', depois: 'Data' });
  });
  it('tabela que NÃO é de lançamentos não entra (pastos, contas, sem data)', () => {
    expect(quebraDaOrdem(['Pasto', 'Área ha', 'Valor', 'Grupo'])).toBeNull();
    expect(quebraDaOrdem(['Valor', 'Fornecedor', 'Descrição'])).toBeNull();
  });
  it('a varredura do código: <th> no thead, lista de rótulos e `rotulo:`; a exceção declarada não entra', () => {
    expect(quebrasDoArquivo('<thead><tr><th>Fornecedor</th><th>Descrição</th><th>Venc.</th><th>Valor</th></tr></thead>')).toHaveLength(1);
    expect(quebrasDoArquivo("const C = ['Valor', 'Data', 'Descrição', 'Fornecedor'];")).toHaveLength(1);
    expect(quebrasDoArquivo("x = [{ rotulo: 'Fornecedor' }, { rotulo: 'Descrição' }, { rotulo: 'Venc.' }, { rotulo: 'Valor' }]")).toHaveLength(1);
    expect(quebrasDoArquivo('<div data-ordem-excecao="extrato"><thead><tr><th>Valor</th><th>Data</th><th>Histórico</th></tr></thead></div>')).toEqual([]);
  });
});
