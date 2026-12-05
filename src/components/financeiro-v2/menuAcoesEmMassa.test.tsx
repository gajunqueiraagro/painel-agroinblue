/** LANC-ACOES-MASSA-01 fatia 1 — o menu "Ações ▾" (mock v2): escuro, título de grupo em cinza MAIS escuro, desligados com o porquê. SINTÉTICO. */
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MenuAcoesEmMassa, TITULO_DE_GRUPO } from './MenuAcoesEmMassa';

const abrir = () => { const t = screen.getByTestId('lote-acoes'); fireEvent.pointerDown(t, { button: 0, ctrlKey: false, pointerType: 'mouse' }); fireEvent.keyDown(t, { key: 'Enter' }); };

describe('MenuAcoesEmMassa', () => {
  it('os 5 grupos com o título em cinza mais escuro (zinc-800 sobre o zinc-600 do menu); Trocar fornecedor chama a ação', () => {
    const onAcao = vi.fn();
    render(<MenuAcoesEmMassa onAcao={onAcao} />);
    abrir();
    const grupos = screen.getAllByTestId('lote-acoes-grupo');
    expect(grupos.map((g) => g.textContent)).toEqual(['Classificar', 'Datas', 'Pagamento', 'Cadastro e ligar', 'Exportar · excluir']);
    expect(grupos[0].className).toContain('bg-zinc-800');
    expect(TITULO_DE_GRUPO).not.toMatch(/navy|primary|1a2742/);
    expect(screen.getByTestId('lote-acoes-menu').className).toContain('bg-zinc-600');
    fireEvent.click(screen.getByTestId('lote-acao-fornecedor'));
    expect(onAcao).toHaveBeenCalledWith('fornecedor');
  });
  it('fora desta fatia = desligado com o porquê no title; "todos do filtro" desliga as da página', () => {
    render(<MenuAcoesEmMassa onAcao={vi.fn()} desligarTodas={(k) => (k !== 'fornecedor' ? 'só da página' : null)} />);
    abrir();
    expect(screen.getByTestId('lote-acao-vencimento').getAttribute('aria-disabled')).toBe('true');
    expect(screen.getByTestId('lote-acao-vencimento').getAttribute('title')).toContain('fatia 2');
    expect(screen.getByTestId('lote-acao-excluir').getAttribute('title')).toBe('só da página');
    expect(screen.getByTestId('lote-acao-fornecedor').getAttribute('aria-disabled')).toBeNull();
  });
});
