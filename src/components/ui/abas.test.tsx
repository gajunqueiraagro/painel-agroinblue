/* ABAS-PADRAO-01 (opção A) — as abas da casa: navegação acessível, contador, e a largura que não muda ao escolher */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Abas, deslocamentoParaVer } from './abas';

import type { OpcaoDeAba } from './abas';
type Aba = 'a' | 'b' | 'c';
const OP: OpcaoDeAba<Aba>[] = [{ valor: 'a', rotulo: 'Cronograma', contador: 15 }, { valor: 'b', rotulo: 'Liberações', contador: 0 }, { valor: 'c', rotulo: 'Histórico' }];
const A: Aba = 'a';

describe('Abas da casa (ABAS-PADRAO-01, opção A)', () => {
  it('é uma lista de abas: role tablist/tab, a escolhida com aria-selected e no Tab do teclado', () => {
    render(<Abas<Aba> valor={A} onEscolher={() => {}} opcoes={OP} rotuloDaLista="Abas do contrato" />);
    expect(screen.getByRole('tablist', { name: 'Abas do contrato' })).toBeTruthy();
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((t) => t.getAttribute('aria-selected'))).toEqual(['true', 'false', 'false']);
    expect(tabs.map((t) => t.tabIndex)).toEqual([0, -1, -1]);
  });
  it('clicar escolhe a outra; clicar na aberta não chama', () => {
    const f = vi.fn();
    render(<Abas<Aba> valor={A} onEscolher={f} opcoes={OP} />);
    fireEvent.click(screen.getByTestId('abas-a')); expect(f).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('abas-b')); expect(f).toHaveBeenCalledWith('b');
  });
  it('setas e Home/End andam pelas abas (com volta)', () => {
    const f = vi.fn();
    render(<Abas<Aba> valor={A} onEscolher={f} opcoes={OP} />);
    const lista = screen.getByRole('tablist');
    fireEvent.keyDown(lista, { key: 'ArrowRight' }); fireEvent.keyDown(lista, { key: 'ArrowLeft' }); fireEvent.keyDown(lista, { key: 'End' });
    expect(f.mock.calls.map((c) => c[0])).toEqual(['b', 'c', 'c']);
  });
  it('contador em selo: 15 e 0 aparecem; sem contador, nada', () => {
    render(<Abas<Aba> valor={A} onEscolher={() => {}} opcoes={OP} />);
    expect(screen.getByTestId('abas-a-contador').textContent).toBe('15');
    expect(screen.getByTestId('abas-b-contador').textContent).toBe('0');
    expect(screen.queryByTestId('abas-c-contador')).toBeNull();
  });
  it('NADA SE DESLOCA: toda aba leva a cópia invisível do rótulo em negrito (a largura é a da escolhida)', () => {
    render(<Abas<Aba> valor={A} onEscolher={() => {}} opcoes={OP} />);
    for (const t of screen.getAllByRole('tab')) {
      const sombra = t.querySelector('span[aria-hidden]');
      expect(sombra?.className).toMatch(/\binvisible\b.*\bfont-semibold\b|\bfont-semibold\b.*\binvisible\b/);
    }
  });
  it('a opção A: 26 px, a ativa branca com o filete navy, a inativa cinza-azulada', () => {
    render(<Abas<Aba> valor={A} onEscolher={() => {}} opcoes={OP} />);
    expect(screen.getByRole('tablist').style.height).toBe('26px');
    expect(screen.getByTestId('abas-a').className).toMatch(/bg-white/);
    expect(screen.getByTestId('abas-a').className).toMatch(/inset_0_2px_0_#1e3a5f/);
    expect(screen.getByTestId('abas-b').className).toMatch(/bg-\[#e8edf3\]/);
  });
  it('VG-AREA-FONTE-UNICA-01 — abrir NUNCA rola a página (nada de scrollIntoView); só a fileira rola, o bastante para a aba aparecer', () => {
    const espiao = vi.fn();
    const antes = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = espiao;
    try { render(<Abas<Aba> valor={'c'} onEscolher={() => {}} opcoes={OP} />); } finally { Element.prototype.scrollIntoView = antes; }
    expect(espiao).not.toHaveBeenCalled();
    expect(deslocamentoParaVer({ left: 100, right: 300 }, { left: 150, right: 250 })).toBe(0);
    expect(deslocamentoParaVer({ left: 100, right: 300 }, { left: 280, right: 360 })).toBe(60);
    expect(deslocamentoParaVer({ left: 100, right: 300 }, { left: 60, right: 140 })).toBe(-40);
    expect(deslocamentoParaVer({ left: 100, right: 300 }, { left: 250, right: 600 })).toBe(150);
  });
});
