/**
 * CONC-IDA-VOLTA-01 · B4 — "⇄ Ver no Financeiro": a MESMA lista de Lançamentos por cima, na conta e no mês da Conferência, pelo drill
 * (que não lê nem grava a memória de filtros do cliente). A lista é um dublê que guarda o drill recebido.
 */
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

interface Recebido { drill: unknown }
const LISTA = vi.hoisted((): Recebido => ({ drill: null }));
vi.mock('@/pages/FinanceiroV2Tab', () => ({
  FinanceiroV2Tab: (p: { drillFilters?: unknown }) => { LISTA.drill = p.drillFilters ?? null; return <div data-testid="lista-dublê" />; },
}));
import { VerNoFinanceiro, filtrosDaConferencia } from './VerNoFinanceiro';

describe('VerNoFinanceiro', () => {
  it('V1 os filtros: o ano, o mês com 2 dígitos, a conta e todas as fazendas', () => {
    expect(filtrosDaConferencia('conta-1', '2026', '9')).toEqual({ anos: ['2026'], meses: ['09'], contaOrigem: 'conta-1', fazendaId: '__all__' });
  });

  it('V2 aberto: a lista recebe o drill da conta/mês; o título diz conta e mês; Fechar chama aoFechar', () => {
    const aoFechar = vi.fn();
    render(<VerNoFinanceiro aberto aoFechar={aoFechar} contaId="conta-1" nomeConta="Banco Sintético" ano="2026" mes="11" />);
    expect(screen.getByTestId('lista-dublê')).toBeTruthy();
    expect(LISTA.drill).toEqual({ anos: ['2026'], meses: ['11'], contaOrigem: 'conta-1', fazendaId: '__all__' });
    expect(screen.getByText(/Lançamentos · Banco Sintético · /)).toBeTruthy();
    fireEvent.click(screen.getByTestId('ver-no-financeiro-fechar'));
    expect(aoFechar).toHaveBeenCalledTimes(1);
  });

  it('V3 fechado: a lista nem monta', () => {
    LISTA.drill = null;
    render(<VerNoFinanceiro aberto={false} aoFechar={() => {}} contaId="c" nomeConta="X" ano="2026" mes="11" />);
    expect(screen.queryByTestId('lista-dublê')).toBeNull();
    expect(LISTA.drill).toBeNull();
  });
});
