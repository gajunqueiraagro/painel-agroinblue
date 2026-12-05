/** CONC-SALDOS-LAYOUT-01 (3) — o modal dos lançamentos do mês (dado SINTÉTICO). */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { LancamentosDoMesDialog, type LinhaDoMes } from './LancamentosDoMesDialog';

const linhas: LinhaDoMes[] = [
  { chave: 'a', data: '2026-10-05', descricao: 'Compra de sal mineral', fornecedor: 'Fornecedor Sintético Ltda', subcentro: 'Sal Mineral',
    conta: 'Banco Exemplo', valor: -1234.5, semConta: false },
  { chave: 'b', data: '2026-10-07', descricao: 'Venda de bezerros', fornecedor: 'Comprador Sintético', subcentro: 'Venda de Gado',
    conta: null, valor: 5000, semConta: true },
];
const montar = (aoFiltrar = vi.fn(), aoEditar = vi.fn()) => {
  render(<LancamentosDoMesDialog aberto aoFechar={vi.fn()} titulo="Out/2026 · Todas as contas" filtro="todos" aoFiltrar={aoFiltrar}
    chips={[{ valor: 'todos', rotulo: 'Todos (2)' }, { valor: 'saidas', rotulo: 'Saídas (1)' }]} linhas={linhas}
    ordem={{ coluna: 'data', direcao: 'asc' }} aoOrdenar={vi.fn()} soma={{ ent: 5000, sai: 1234.5, trE: 0, trS: 0 }} aoEditar={aoEditar} />);
  return { aoFiltrar, aoEditar };
};

describe('LancamentosDoMesDialog', () => {
  it('colunas na ordem do Financeiro: Pgto. · Descrição · Fornecedor · Subcentro · Conta · Valor', () => {
    montar();
    const ths = Array.from(screen.getByTestId('lancamentos-do-mes').querySelectorAll('thead th')).map((t) => (t.textContent ?? '').replace(/[↑↓]/g, '').trim());
    expect(ths.slice(0, 6)).toEqual(['Pgto.', 'Descrição', 'Fornecedor', 'Subcentro', 'Conta', 'Valor']);
  });
  it('valor sem "R$" na linha; o total (com R$) no rodapé preso; data dd/mm/aaaa', () => {
    montar();
    const [l1] = screen.getAllByTestId('lancamento-do-mes');
    expect(l1.textContent).not.toContain('R$');
    expect(within(l1).getByText('-1.234,50')).toBeTruthy();
    expect(within(l1).getByText('05/10/2026')).toBeTruthy();
    expect(screen.getByTestId('lancamentos-do-mes-total').textContent).toContain('Total (2) · R$ 3.765,50');
  });
  it('sem conta aparece na coluna Conta; o filtro é o Segmentado e avisa o dono', () => {
    const { aoFiltrar } = montar();
    expect(within(screen.getAllByTestId('lancamento-do-mes')[1]).getByText('sem conta')).toBeTruthy();
    fireEvent.click(within(screen.getByTestId('lancamentos-do-mes-filtro')).getByText('Saídas (1)'));
    expect(aoFiltrar).toHaveBeenCalledWith('saidas');
  });
  it('o título fica fora do lugar do X (o cabeçalho reserva pr-10) e não há seta de voltar', () => {
    montar();
    const titulo = screen.getByText('Lançamentos · Out/2026 · Todas as contas');
    expect(titulo.parentElement?.className).toContain('pr-10');
    expect(screen.queryByLabelText(/voltar/i)).toBeNull();
  });
});
