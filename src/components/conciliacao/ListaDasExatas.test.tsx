/** CONC-EXATA-LISTA-01 — o fluxo da lista (dado SINTÉTICO): conciliar 1 · marcar 3 e conciliar · "Não é esta". */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { ListaDasExatas } from './ListaDasExatas';
import type { LinhaDaExata } from '@/lib/conciliacao/listaDasExatas';

const linha = (i: number): LinhaDaExata => ({ extratoId: `e${i}`, data: '2026-11-03', historico: `PAGAMENTO DE BOLETO - FORNECEDOR ${i}`,
  valorExtrato: -100 * i, lancamentoId: `L${i}`, valor: 100 * i, competencia: '2026-10-02', vencimento: '2026-11-10', descricao: `Compra ${i}`,
  fornecedor: `Fornecedor Sintético Número ${i} Comércio de Ferramentas Ltda`, subcentro: 'Ferramentas e Equipamentos Pecuária', nf: null,
  status: 'programado', deltaDias: 1, porque: 'valor igual · CNPJ do fornecedor no banco · 1 dia de diferença' });
const quatro = [1, 2, 3, 4].map(linha);
const montar = (onConciliar = vi.fn(), onDescartar = vi.fn(), linhas = quatro) => {
  render(<ListaDasExatas linhas={linhas} gravando={false} erro={null} onConciliar={onConciliar} onDescartar={onDescartar} seloDoStatus={(s) => s} />);
  return { onConciliar, onDescartar };
};

describe('ListaDasExatas', () => {
  it('uma linha por par; datas dd/mm/aaaa; total da coluna do banco', () => {
    montar();
    expect(screen.getAllByTestId('exata-linha')).toHaveLength(4);
    expect(within(screen.getAllByTestId('exata-linha')[0]).getAllByText('03/11/2026')).toHaveLength(1);
    expect(within(screen.getByTestId('exatas-total')).getByText('-1.000,00')).toBeTruthy();
  });
  it('"Conciliar" da linha leva SÓ ela', () => {
    const { onConciliar } = montar();
    fireEvent.click(within(screen.getAllByTestId('exata-linha')[1]).getByTestId('exata-conciliar'));
    expect(onConciliar).toHaveBeenCalledWith([quatro[1]]);
  });
  it('marcar 3 e "Conciliar selecionadas (3) · R$" leva as 3', () => {
    const { onConciliar } = montar();
    const ls = screen.getAllByTestId('exata-linha');
    for (const i of [0, 2, 3]) fireEvent.click(within(ls[i]).getByTestId('exata-marcar'));
    const bt = screen.getByTestId('exatas-conciliar-selecionadas');
    expect(bt.textContent).toBe('Conciliar selecionadas (3) · -800,00');
    fireEvent.click(bt);
    expect(onConciliar).toHaveBeenCalledWith([quatro[0], quatro[2], quatro[3]]);
  });
  it('"Não é esta" avisa o dono com o movimento; sem marcada o botão em massa fica apagado', () => {
    const { onDescartar } = montar();
    fireEvent.click(within(screen.getAllByTestId('exata-linha')[2]).getByTestId('exata-nao-e-esta'));
    expect(onDescartar).toHaveBeenCalledWith('e3');
    expect(screen.getByTestId('exatas-conciliar-selecionadas').hasAttribute('disabled')).toBe(true);
  });
  it('linha que saiu (conciliou) deixa de contar como marcada', () => {
    const fn = vi.fn();
    const { rerender } = render(<ListaDasExatas linhas={quatro} gravando={false} erro={null} onConciliar={fn} onDescartar={fn} seloDoStatus={(s) => s} />);
    fireEvent.click(within(screen.getAllByTestId('exata-linha')[0]).getByTestId('exata-marcar'));
    rerender(<ListaDasExatas linhas={quatro.slice(1)} gravando={false} erro={null} onConciliar={fn} onDescartar={fn} seloDoStatus={(s) => s} />);
    expect(screen.getByTestId('exatas-conciliar-selecionadas').textContent).toBe('Conciliar selecionadas (0) · 0,00');
  });
});
