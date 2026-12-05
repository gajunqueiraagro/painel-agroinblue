/** LANC-ACOES-MASSA-01 fatia 1 — a prévia do lote: lê o banco ao abrir (simular), desenha quem muda/fica de fora, e só grava no "Aplicar"
 *  (com o motivo, quando pedido). Banco FALSO, dado SINTÉTICO. */
import { describe, it, expect, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { PreviaDoLoteDialog } from './PreviaDoLoteDialog';
import type { RespostaDoLote } from '@/lib/financeiro/acoesEmMassa';

const SEL = [{ id: 'a', data_competencia: '2026-12-01', data_vencimento: '2026-12-04', descricao: 'Diesel sintético', valor: -9583 },
  { id: 'b', data_competencia: '2026-11-01', data_vencimento: '2026-11-30', descricao: 'Sal sintético', valor: -6240 }];
const PREVIA: RespostaDoLote = { simulado: true, mudam: ['a'], recusas: [{ id: 'b', codigo: 'ja_realizado', frase: 'Já realizado.' }], gesto: null };

describe('PreviaDoLoteDialog', () => {
  it('abre com a prévia do banco (simular) e grava SÓ no Aplicar, com o motivo', async () => {
    const executar = vi.fn(async (simular: boolean) => (simular ? PREVIA : { ...PREVIA, simulado: false, gesto: 'g' }));
    const onFeito = vi.fn();
    render(<PreviaDoLoteDialog titulo="Excluir · prévia" rotuloDoBotao="Excluir" pedeMotivo selecionados={SEL} executar={executar} onFeito={onFeito} onClose={vi.fn()} />);
    await act(async () => { await Promise.resolve(); });
    expect(executar).toHaveBeenCalledWith(true, '', false);
    expect(screen.getByTestId('previa-lote-resumo').textContent).toContain('1 mudam');
    expect([...document.querySelectorAll('tr[data-situacao]')].map((t) => t.getAttribute('data-situacao'))).toEqual(['muda', 'fora']);
    /* Chat 16:58: o motivo CURTO na coluna e a frase inteira do banco no title */
    const fora = screen.getByText('fica de fora: já realizado');
    expect(fora.getAttribute('title')).toBe('fica de fora: Já realizado.');
    const aplicar = screen.getByTestId('previa-lote-aplicar');
    expect(aplicar.hasAttribute('disabled')).toBe(true);           // sem motivo não grava
    fireEvent.change(screen.getByTestId('previa-lote-motivo'), { target: { value: 'duplicados do extrato' } });
    expect(aplicar.textContent).toBe('Excluir (1)');
    await act(async () => { fireEvent.click(aplicar); await Promise.resolve(); });
    expect(executar).toHaveBeenLastCalledWith(false, 'duplicados do extrato', false);
    expect(onFeito).toHaveBeenCalledWith(expect.objectContaining({ gesto: 'g' }));
  });
  it('pago/conciliado entre os que mudam: só grava com "Entendi" marcado (a porta decidida exige)', async () => {
    const executar = vi.fn(async () => ({ ...PREVIA, precisaEntendi: true, pagos: ['a'] }));
    render(<PreviaDoLoteDialog titulo="t" rotuloDoBotao="Excluir" pedeMotivo selecionados={SEL} executar={executar} onFeito={vi.fn()} onClose={vi.fn()} />);
    await act(async () => { await Promise.resolve(); });
    fireEvent.change(screen.getByTestId('previa-lote-motivo'), { target: { value: 'm' } });
    expect(screen.getByTestId('previa-lote-aplicar').hasAttribute('disabled')).toBe(true);
    fireEvent.click(screen.getByTestId('previa-lote-entendi').querySelector('input') as HTMLInputElement);
    expect(screen.getByTestId('previa-lote-aplicar').hasAttribute('disabled')).toBe(false);
  });
  it('a prévia que falha diz a frase e não oferece gravar', async () => {
    const executar = vi.fn(async () => { throw new Error('x'); });
    render(<PreviaDoLoteDialog titulo="t" rotuloDoBotao="Marcar realizado" selecionados={SEL} executar={executar} onFeito={vi.fn()} onClose={vi.fn()} />);
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });
    expect(screen.getByTestId('previa-lote-resumo').textContent).toContain('Não consegui ler a prévia');
    expect(screen.getByTestId('previa-lote-aplicar').hasAttribute('disabled')).toBe(true);
  });
});
