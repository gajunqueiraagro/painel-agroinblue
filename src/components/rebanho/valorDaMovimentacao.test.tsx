/**
 * CONSUMO-VALOR-KG-ARROBA-01 — o componente único do valor da movimentação (mock aprovado 30/11 16:31). Dado real da Santa Rita: Vacas
 * out/2026 a R$ 12,00/kg; 1 vaca de 480 kg = 16,00 @; o 06/11 (350 kg) sem preço de nov, com a sugestão do valor do rebanho de out.
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { ValorDaMovimentacao } from './ValorDaMovimentacao';

const linha = (forma: string) => document.querySelector(`[data-forma="${forma}"]`)?.textContent ?? '';

describe('ValorDaMovimentacao — as 4 formas e o total', () => {
  it('com preço de estoque: o padrão entra por kg e as outras formas e o total aparecem (R$ 12,00/kg → R$ 360,00/@ → R$ 5.760,00)', () => {
    const onTotal = vi.fn();
    render(<ValorDaMovimentacao qtd={1} pesoKgCab={480} onTotal={onTotal} padraoKg={12} fontePadrao="Vacas, 10/2026" />);
    expect(linha('kg')).toContain('12,00');
    expect(linha('arroba')).toContain('360,00');
    expect(linha('arroba')).toContain('16,00 @ = 480 kg ÷ 30');
    expect(linha('cab')).toContain('5.760,00');
    expect(screen.getByTestId('valor-mov-total').textContent).toContain('5.760,00');
    expect(onTotal).toHaveBeenLastCalledWith(5760);
  });

  it('trocar a base para "por @" converte o número (12 R$/kg → 360 R$/@) e mantém o total', () => {
    const onTotal = vi.fn();
    render(<ValorDaMovimentacao qtd={1} pesoKgCab={480} onTotal={onTotal} padraoKg={12} />);
    fireEvent.click(screen.getByRole('button', { name: 'por @' }));
    expect(linha('arroba')).toContain('(digitado)');
    expect(onTotal).toHaveBeenLastCalledWith(5760);
  });

  it('SEM preço: o aviso, a SUGESTÃO com a fonte — e nada entra sem "Usar" (total "—", sobe null)', () => {
    const onTotal = vi.fn();
    render(<ValorDaMovimentacao qtd={1} pesoKgCab={350} onTotal={onTotal} padraoKg={null}
      avisoSemPadrao="Sem preço de estoque para Vacas em 11/2026. Informe o valor."
      sugestao={{ precoKg: 12, fonte: { tipo: 'valor_rebanho', anoMes: '2026-10' } }} />);
    expect(screen.getByTestId('valor-mov-aviso').textContent).toContain('11/2026');
    const sug = screen.getByTestId('valor-mov-sugestao');
    expect(sug.textContent).toContain('4.200,00');
    expect(sug.textContent).toContain('valor do rebanho de out/2026');
    expect(screen.getByTestId('valor-mov-total').textContent).toBe('—');
    expect(onTotal).toHaveBeenLastCalledWith(null);
    fireEvent.click(within(sug).getByRole('button', { name: 'Usar' }));
    expect(screen.getByTestId('valor-mov-total').textContent).toContain('4.200,00');
    expect(onTotal).toHaveBeenLastCalledWith(4200);
  });

  it('edição: abre na base "total" com o valor gravado, e o padrão não passa por cima', () => {
    const onTotal = vi.fn();
    render(<ValorDaMovimentacao qtd={1} pesoKgCab={350} onTotal={onTotal} totalInicial={4025} padraoKg={12} />);
    expect(screen.getByTestId('valor-mov-total').textContent).toContain('4.025,00');
    expect(linha('kg')).toContain('11,50');
    expect(onTotal).toHaveBeenLastCalledWith(4025);
  });
});
