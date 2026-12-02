/**
 * MAPA-APAGAR-POLIGONO-01 (mock v1) — o diálogo dos caminhos do Apagar de um polígono LIGADO a pasto. Dado SINTÉTICO.
 *   A1 sem histórico: abre em "reclassificar"; motivo obrigatório; grava o caminho + tipo + motivo
 *   A2 com histórico: reclassificar e inativar DESLIGADOS com a frase do banco; abre em "só o polígono"
 *   A3 "fica com" só aparece com outro polígono sem pasto e devolve a escolha à barra
 *   A4 a recusa do banco fica no diálogo
 */
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ApagarPoligonoLigadoDialog } from './ApagarPoligonoLigadoDialog';

const base = { nome: 'RESERVA', pastoNome: 'RESERVA', pastoAreaHa: 152.68, aoFechar: () => {} };

describe('ApagarPoligonoLigadoDialog', () => {
  it('A1 sem histórico: reclassificar por padrão, motivo obrigatório, grava o escolhido', async () => {
    const gravar = vi.fn(async () => null);
    render(<ApagarPoligonoLigadoDialog {...base} candidatos={[]} prever={async () => ({ podeInativar: true, frase: null })} gravar={gravar} ficaCom={() => {}} />);
    const botao = await screen.findByTestId('apagar-ligado-confirmar');
    expect(botao.textContent).toBe('Reclassificar e inativar');
    expect(botao).toBeDisabled();
    fireEvent.change(screen.getByTestId('apagar-ligado-motivo'), { target: { value: 'errada' } });
    expect(botao).not.toBeDisabled();
    fireEvent.click(botao);
    await waitFor(() => expect(gravar).toHaveBeenCalledWith('reclassificar', 'reserva_legal', 'errada'));
    fireEvent.click(screen.getByTestId('apagar-ligado-inativar'));
    expect(screen.getByTestId('apagar-ligado-confirmar').textContent).toBe('Apagar e inativar');
    expect(screen.queryByTestId('apagar-ligado-fica_com')).toBeNull();
  });
  it('A2 com histórico: inativar desligado com a frase; abre em "só o polígono"', async () => {
    const frase = 'Não dá: o pasto Sucuri I tem 3 movimentações — encerre por mês (vigência) em vez de inativar.';
    const gravar = vi.fn(async () => null);
    render(<ApagarPoligonoLigadoDialog {...base} nome="Sucuri I" pastoNome="Sucuri I" candidatos={[]} prever={async () => ({ podeInativar: false, frase })}
      gravar={gravar} ficaCom={() => {}} />);
    expect((await screen.findByTestId('apagar-ligado-confirmar')).textContent).toBe('Apagar');
    expect(screen.getByTestId('apagar-ligado-reclassificar')).toBeDisabled();
    expect(screen.getByTestId('apagar-ligado-inativar')).toBeDisabled();
    expect(screen.getAllByText(frase).length).toBe(2);
    fireEvent.change(screen.getByTestId('apagar-ligado-motivo'), { target: { value: 'refazer' } });
    fireEvent.click(screen.getByTestId('apagar-ligado-confirmar'));
    await waitFor(() => expect(gravar).toHaveBeenCalledWith('so_poligono', null, 'refazer'));
  });
  it('A3 "fica com" com outro polígono sem pasto devolve a escolha', async () => {
    const ficaCom = vi.fn();
    render(<ApagarPoligonoLigadoDialog {...base} candidatos={[{ value: 'g2', label: 'Sucuri I-B' }]} prever={async () => ({ podeInativar: true, frase: null })}
      gravar={async () => null} ficaCom={ficaCom} />);
    fireEvent.click(await screen.findByTestId('apagar-ligado-fica_com'));
    expect(screen.getByTestId('apagar-ligado-confirmar').textContent).toBe('Ver prévia');
    fireEvent.change(screen.getByTestId('apagar-ligado-motivo'), { target: { value: 'troca' } });
    expect(screen.getByTestId('apagar-ligado-confirmar')).toBeDisabled(); // falta escolher quem fica
  });
  it('A4 a recusa do banco fica no diálogo', async () => {
    render(<ApagarPoligonoLigadoDialog {...base} candidatos={[]} prever={async () => ({ podeInativar: true, frase: null })}
      gravar={async () => 'O polígono "RESERVA" mudou desde que a tela leu. Recarregue o mapa.'} ficaCom={() => {}} />);
    fireEvent.change(await screen.findByTestId('apagar-ligado-motivo'), { target: { value: 'errada' } });
    fireEvent.click(screen.getByTestId('apagar-ligado-confirmar'));
    expect((await screen.findByTestId('apagar-ligado-erro')).textContent).toContain('mudou desde que a tela leu');
  });
});
