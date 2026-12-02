/** CONC-EXATA-PROGRESSO-01 — o componente único Etapas: estados por linha, barra na atual, não prende (✕, véu e a ação fecham). */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Etapas } from './Etapas';
import { etapasDasExatas } from '@/lib/marca/etapas';

const buscando = etapasDasExatas({ movimentos: 225, lancamentos: 412, feitos: 73, total: 160, exatas: 24, buscando: true, buscou: true });

describe('Etapas', () => {
  it('uma linha por etapa com o estado; a barra só sob a atual, na fração real', () => {
    render(<Etapas titulo="Buscando as exatas · Banco do Brasil · nov/2026" etapas={buscando} aoFechar={() => {}} />);
    expect(screen.getByTestId('etapas-comparar').getAttribute('data-estado')).toBe('atual');
    expect(screen.getByTestId('etapas-pronto').getAttribute('data-estado')).toBe('futuro');
    const barras = screen.getAllByTestId('etapas-barra');
    expect(barras).toHaveLength(1);
    const cheio = barras[0].firstElementChild;
    expect(cheio instanceof HTMLElement ? cheio.style.width : null).toBe('46%');
    expect(screen.getByText('24 achadas até agora')).toBeTruthy();
  });
  it('não prende: ✕, clique no véu e a ação fecham', () => {
    const fechar = vi.fn();
    render(<Etapas titulo="t" etapas={buscando} aoFechar={fechar} acoes={<button type="button" onClick={fechar}>Continuar trabalhando</button>} />);
    fireEvent.click(screen.getByTestId('etapas-fechar'));
    fireEvent.mouseDown(screen.getByTestId('etapas-veu'));
    fireEvent.click(screen.getByText('Continuar trabalhando'));
    expect(fechar).toHaveBeenCalledTimes(3);
  });
  it('clique DENTRO do painel não fecha', () => {
    const fechar = vi.fn();
    render(<Etapas titulo="t" etapas={buscando} aoFechar={fechar} />);
    fireEvent.mouseDown(screen.getByTestId('etapas'));
    expect(fechar).not.toHaveBeenCalled();
  });
});
