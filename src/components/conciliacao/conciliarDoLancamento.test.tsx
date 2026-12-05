/** CONC-IDA-VOLTA-01 · A — o painel por cima: a Conferência travada na conta/mês e no dia; "Próxima pendente" e o fechar. */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ConciliarDoLancamento } from './ConciliarDoLancamento';

const espelho = vi.fn();
vi.mock('@/components/financeiro-v2/EspelhoConciliacaoTab', () => ({
  EspelhoConciliacaoTab: (p: Record<string, unknown>) => { espelho(p); return <div data-testid="espelho" />; },
}));

describe('ConciliarDoLancamento', () => {
  it('a Conferência da conta e mês do lançamento, já no dia dele; o título diz conta · mês · para quem', () => {
    render(<ConciliarDoLancamento aberto aoFechar={vi.fn()} clienteId="cli" contaId="bb" nomeConta="Banco Exemplo" ano="2026" mes="11" dia="2026-11-05"
      descricao="Energia sede" valor={-612.4} posicao={2} totalPendentes={12} aoAnterior={vi.fn()} aoProximo={vi.fn()} />);
    expect(espelho).toHaveBeenCalledWith(expect.objectContaining({ clienteId: 'cli', contaId: 'bb', ano: '2026', mes: '11', aba: 'conferencia', diaFoco: '2026-11-05' }));
    expect(screen.getByText(/Conciliar · Banco Exemplo · .*nov.*\/26 — para: Energia sede -612,40/i)).toBeTruthy();
    expect(screen.getByTestId('conciliar-posicao').textContent).toBe('2 de 12 sem conciliar nesta conta/mês');
  });
  it('próxima/anterior chamam o dono; nas pontas ficam apagados; fechar volta', () => {
    const prox = vi.fn(); const fechar = vi.fn();
    render(<ConciliarDoLancamento aberto aoFechar={fechar} clienteId="cli" contaId="bb" nomeConta="B" ano="2026" mes="11" dia="2026-11-05"
      descricao="X" valor={-1} posicao={1} totalPendentes={3} aoAnterior={null} aoProximo={prox} />);
    expect(screen.getByTestId('conciliar-pendente-anterior').hasAttribute('disabled')).toBe(true);
    fireEvent.click(screen.getByTestId('conciliar-proxima-pendente'));
    expect(prox).toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('conciliar-fechar'));
    expect(fechar).toHaveBeenCalled();
  });
});
