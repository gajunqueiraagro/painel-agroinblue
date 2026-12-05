/**
 * SUGESTAO-CNPJ-FAZENDA-01 — o hook pede o histórico COM a fazenda do formulário (p_fazenda_id) e lê `fazenda`; num banco ainda sem o
 * lote 113870 (a assinatura de 3 argumentos) o pedido com a fazenda falha e ele pede de novo SEM ela: os chips de sempre, nunca vazio.
 * Banco FALSO, dado SINTÉTICO.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { vi } from 'vitest';

let semLote = false;
const pedidos: Record<string, unknown>[] = [];
const RESPOSTA = { desde: '2025-12-04', meses: 12, irmaos: 1, fornecedor: [{ conta_id: 'c-bb', n: 45, ultimo: '2026-12-01' }],
  fazenda: { fazenda_id: '00000000-0000-0000-0000-0000000000f1', nome: 'Faz. Sintética', contas: [{ conta_id: 'c-sl', n: 27, ultimo: '2026-12-03' }] } };
async function rpc(_fn: string, args: Record<string, unknown>) {
  pedidos.push(args);
  if (semLote && 'p_fazenda_id' in args) return { data: null, error: { code: 'PGRST202', message: 'function not found' } };
  return { data: 'p_fazenda_id' in args ? RESPOSTA : { ...RESPOSTA, fazenda: undefined }, error: null };
}
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: (f: string, a: Record<string, unknown>) => rpc(f, a), from: () => ({}) } }));

import { useHistoricoDeContas } from './useHistoricoDeContas';
const FAZ = '00000000-0000-0000-0000-0000000000f1';

describe('useHistoricoDeContas com a fazenda', () => {
  beforeEach(() => { semLote = false; pedidos.length = 0; });
  it('manda p_fazenda_id e devolve as contagens desta fazenda', async () => {
    const { result } = renderHook(() => useHistoricoDeContas('cli', 'forn', true, FAZ));
    await waitFor(() => expect(result.current).toBeTruthy());
    expect(pedidos).toEqual([{ p_cliente_id: 'cli', p_favorecido_id: 'forn', p_meses: 12, p_fazenda_id: FAZ }]);
    expect(result.current?.fazenda).toEqual({ nome: 'Faz. Sintética', contas: [{ contaId: 'c-sl', n: 27, ultimo: '2026-12-03' }] });
  });
  it('banco sem o lote: pede de novo SEM a fazenda e mostra o fornecedor (nunca vazio)', async () => {
    semLote = true;
    const { result } = renderHook(() => useHistoricoDeContas('cli', 'forn', true, FAZ));
    await waitFor(() => expect(result.current).toBeTruthy());
    expect(pedidos.map((p) => 'p_fazenda_id' in p)).toEqual([true, false]);
    expect(result.current?.fornecedor[0]).toEqual({ contaId: 'c-bb', n: 45, ultimo: '2026-12-01' });
  });
  it('fazenda que não é id (Global / vazio) não vai ao banco', async () => {
    const { result } = renderHook(() => useHistoricoDeContas('cli', 'forn', true, '__global__'));
    await waitFor(() => expect(result.current).toBeTruthy());
    expect('p_fazenda_id' in pedidos[0]).toBe(false);
  });
});
