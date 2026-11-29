/** CAIXA-VINCULAR-01 (Gabriel 29/11 09:04: nada liga sem ver o alvo) — para os testes da Caixa: um leitor de alvo falso (o lançamento
 *  sintético de cada id) e o clique no "Confirmar" da confirmação lado a lado (espera ela ler o alvo). */
import { expect } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import type { lerAlvos } from '@/lib/financeiro/boleto/vincularApi';

export const alvosFalsos: typeof lerAlvos = async (_cliente, ids) => ({
  ok: true,
  valor: ids.map((id) => ({ id, descricao: 'Lançamento de teste', fornecedor: 'Fornecedor de teste', documento: null, valor: 100,
    vencimento: '2026-12-01', pagamento: null, status: 'previsto', conta: null, fazenda: null, documentos: [] })),
});

export async function confirmarNaCaixa(): Promise<void> {
  const b = await screen.findByTestId('confirmar', {}, { timeout: 4000 });
  await waitFor(() => expect(b.hasAttribute('disabled')).toBe(false), { timeout: 4000 });
  fireEvent.click(b);
}
