/**
 * UI-ESPACO-01 (mock aprovado 28/11 09:37; botão no TOPO, correção 09:43) — dados SINTÉTICOS:
 *   B1 aberta: 144px, o logo e o botão "Recolher" no topo, os nomes no menu
 *   B2 recolhida: 44px, só os ícones (o nome no `title`), sem o logo, o botão "Abrir"; os seletores viram UM ícone que reabre
 *   B3 recolhida: passar o mouse no grupo abre o submenu (o painel do grupo); aberta, o mouse não abre nada
 *   B4 a preferência lida do banco: só `true` recolhe
 *   B5 a tabela da casa com `flexiveis`: o `col` das flexíveis sem largura, a tabela com a régua inteira de mínimo; sem, nada muda
 */
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';

vi.mock('@/contexts/ClienteContext', () => ({
  useCliente: () => ({ isAdmin: true, clienteAtual: { id: 'c1', nome: 'Cliente', perfil: 'admin_agroinblue' } }),
}));
vi.mock('@/components/AlterarSenhaDialog', () => ({ AlterarSenhaDialog: () => null }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: vi.fn(), rpc: vi.fn() } }));
vi.mock('@/hooks/useBpoAtivo', () => ({ useBpoAtivo: () => false }));

import { V2Sidebar, LARGURA_DA_LATERAL, LARGURA_RECOLHIDA } from '@/v2/components/V2Sidebar';
import { lerRecolhida } from '@/hooks/useBarraLateralRecolhida';
import { TabelaDaLista, somaDaRegua } from '@/components/financeiro-v2/TabelaDaLista';

const monta = (recolhida: boolean, extra: Partial<Parameters<typeof V2Sidebar>[0]> = {}) => {
  const alternar = vi.fn(); const drawer = vi.fn();
  render(<V2Sidebar activeSection="home" onNavigate={vi.fn()} onDrawerToggle={drawer} recolhida={recolhida} onAlternarRecolhida={alternar}
    clienteSelector={<span>seletor do cliente</span>} {...extra} />);
  return { alternar, drawer };
};

describe('UI-ESPACO-01 — a barra lateral recolhível', () => {
  it('B1 aberta: 144px, o botão "Recolher" no TOPO (na linha do logo) e os nomes no menu', () => {
    const { alternar } = monta(false);
    const barra = screen.getByTestId('barra-lateral');
    expect(barra.style.width).toBe(`${LARGURA_DA_LATERAL}px`);
    expect(barra.dataset.recolhida).toBe('nao');
    const botao = screen.getByTestId('recolher-barra');
    expect(botao.getAttribute('aria-label')).toBe('Recolher a barra');
    /* no topo: o botão mora na 1ª linha da barra (a do logo), antes dos seletores e do menu */
    expect(barra.firstElementChild?.contains(botao)).toBe(true);
    expect(screen.getByText('Visão geral')).toBeTruthy();
    expect(screen.getByText('seletor do cliente')).toBeTruthy();
    fireEvent.click(botao);
    expect(alternar).toHaveBeenCalledTimes(1);
  });
  it('B2 recolhida: 44px, só os ícones (o nome no title), o botão "Abrir"; os seletores viram um ícone que reabre a barra', () => {
    const { alternar } = monta(true);
    const barra = screen.getByTestId('barra-lateral');
    expect([barra.style.width, barra.dataset.recolhida]).toEqual([`${LARGURA_RECOLHIDA}px`, 'sim']);
    expect(screen.getByTestId('recolher-barra').getAttribute('aria-label')).toBe('Abrir a barra');
    expect(screen.queryByText('Visão geral')).toBeNull();
    expect(within(screen.getByRole('navigation')).getByTitle('Visão geral')).toBeTruthy();
    expect(screen.queryByText('seletor do cliente')).toBeNull();
    fireEvent.click(screen.getByTestId('seletores-recolhidos'));
    expect(alternar).toHaveBeenCalledTimes(1);
  });
  it('B3 recolhida: o mouse no grupo abre o submenu; aberta, o mouse não abre nada', () => {
    const { drawer } = monta(true);
    fireEvent.mouseEnter(screen.getByTestId('grupo-lateral-financeiro'));
    expect(drawer).toHaveBeenCalledWith('financeiro');
    drawer.mockClear();
    document.body.innerHTML = '';
    const aberta = monta(false);
    fireEvent.mouseEnter(screen.getByTestId('grupo-lateral-financeiro'));
    expect(aberta.drawer).not.toHaveBeenCalled();
  });
  it('B4 a preferência do banco: só `true` recolhe (sem a linha, nulo ou torto = aberta)', () => {
    expect(lerRecolhida({ barra_lateral_recolhida: true })).toBe(true);
    expect(lerRecolhida({ barra_lateral_recolhida: false })).toBe(false);
    expect(lerRecolhida({ barra_lateral_recolhida: 'true' })).toBe(false);
    expect(lerRecolhida(null)).toBe(false);
  });
});

describe('UI-ESPACO-01 — a sobra para as colunas de texto (E4)', () => {
  const REGUA = [28, 46, 103, 99, 60];
  it('B5 com `flexiveis`: as flexíveis sem largura, a tabela com a régua inteira de mínimo; sem, nada muda', () => {
    const { container, rerender } = render(<TabelaDaLista larguras={REGUA} cabecalho={<th>x</th>} flexiveis={[2, 3]}><tr><td>a</td></tr></TabelaDaLista>);
    const tabela = container.querySelector('table');
    expect(tabela?.style.minWidth).toBe(`${somaDaRegua(REGUA)}px`);
    expect([...container.querySelectorAll('col')].map((c) => c.style.width)).toEqual(['28px', '46px', '', '', '60px']);
    rerender(<TabelaDaLista larguras={REGUA} cabecalho={<th>x</th>}><tr><td>a</td></tr></TabelaDaLista>);
    expect(container.querySelector('table')?.style.minWidth).toBe('');
    expect([...container.querySelectorAll('col')].map((c) => c.style.width)).toEqual(['28px', '46px', '103px', '99px', '60px']);
  });
});
