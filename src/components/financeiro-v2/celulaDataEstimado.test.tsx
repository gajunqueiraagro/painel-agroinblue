/**
 * VENC-ESTIMADO-FATURA-01 fatia 2 — a lista mostra que o vencimento é ESTIMADO (pela fatura do cartão): ponto âmbar no canto da célula
 * Venc. (sem ocupar largura) e o porquê no title. Dados SINTÉTICOS.
 *   L1 'estimado' → o ponto + o title · L2 comum → nada · L3 vencido E estimado → as duas frases · L4 a data continua inteira e no meio
 */
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CelulaData, TITULO_VENC_ESTIMADO_DA_LISTA } from './TabelaDaLista';

const celula = (p: { estimado?: boolean; vencido?: boolean }) => {
  render(<table><tbody><tr><CelulaData iso="2026-12-16" coluna="venc" {...p} /></tr></tbody></table>);
  return screen.getByRole('cell');
};

describe('CelulaData — vencimento estimado', () => {
  it('L1 estimado: o ponto âmbar e o porquê no title', () => {
    const td = celula({ estimado: true });
    expect(screen.getByTestId('venc-estimado').className).toContain('bg-amber-500');
    expect(td.getAttribute('title')).toBe(TITULO_VENC_ESTIMADO_DA_LISTA);
  });
  it('L2 comum: sem ponto e sem title', () => {
    const td = celula({});
    expect(screen.queryByTestId('venc-estimado')).toBeNull();
    expect(td.getAttribute('title')).toBeNull();
  });
  it('L3 vencido e estimado: as duas frases', () => {
    expect(celula({ estimado: true, vencido: true }).getAttribute('title')).toBe(`Vencido e não pago · ${TITULO_VENC_ESTIMADO_DA_LISTA}`);
  });
  it('L4 a data continua inteira (dd/mm/aaaa) e o ponto é absoluto (não empurra a data)', () => {
    const td = celula({ estimado: true });
    expect(td.textContent).toBe('16/12/2026');
    expect(screen.getByTestId('venc-estimado').className).toContain('absolute');
  });
});
