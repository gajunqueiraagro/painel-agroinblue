/**
 * OPENFINANCE-P3b + OF-TRAZER-DO-BANCO-01 — o "Trazer do banco" no Importar banco, ponta a ponta na tela: a fonte do banco (fixture
 * sintética) entra na MESMA prévia do arquivo (hook real), que vai ao modal do "Trazer do banco", e o "Gravar N novas" grava pela MESMA
 * porta (`fn_extrato_importar_arquivo`) com o nome do lote "Open Finance · dd/mm/aaaa" e o tipo OPEN_FINANCE. O banco é falso.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const banco = vi.hoisted(() => ({ chamadas: [] as Array<{ fn: string; args: Record<string, unknown> }> }));
vi.mock('@/integrations/supabase/client', () => {
  const vazio = () => {
    const b: Record<string, unknown> = {};
    for (const m of ['select', 'eq', 'gte', 'lte', 'is', 'not', 'order', 'in', 'or', 'range', 'limit', 'neq', 'filter', 'match']) b[m] = () => b;
    b.maybeSingle = () => Promise.resolve({ data: null, error: null });
    b.single = () => Promise.resolve({ data: null, error: null });
    b.then = (ok: (x: { data: unknown[]; error: null; count: number }) => unknown) => Promise.resolve({ data: [], error: null, count: 0 }).then(ok);
    return b;
  };
  return {
    supabase: {
      from: () => vazio(),
      rpc: (fn: string, args: Record<string, unknown>) => {
        banco.chamadas.push({ fn, args });
        return Promise.resolve(fn === 'fn_extrato_importar_arquivo'
          ? { data: { ok: true, importacao_id: 'imp-1', inseridos: 2, pulados: [], ids: [] }, error: null }
          : { data: [], error: null });
      },
    },
  };
});
vi.mock('@/contexts/ClienteContext', () => ({ useCliente: () => ({ clienteAtual: { id: 'cliente-teste' }, isAdmin: true }) }));
vi.mock('@/v2/pages/V2ImportLancamentosExcel', () => ({ V2ImportLancamentosExcel: () => null }));
vi.mock('@/v2/pages/CusteioTxtImportTab', () => ({ default: () => null }));
vi.mock('@/hooks/useFinanceiroV2', () => ({ notificarLancamentosMudaram: vi.fn() }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));

/* o botão real fala com a borda; aqui ele entrega direto a fonte que a borda montaria (a regra da borda está no pluggyExtrato.test e o
   modal no trazerDoBanco.test). OF-TRAZER-DO-BANCO-01: a prévia do BANCO não aparece inline — vai ao modal do "Trazer do banco" (`previa`),
   que grava pelo `aoGravar` (a mesma porta). */
const recebido = vi.hoisted(() => ({ previa: null as null | { movimentos: unknown[]; novosParaSalvar: number } }));
/* OF-PLUGGY-SAIR-01: a conta ligada é da TecnoSpeed (a Pluggy saiu da tela); o "Trazer do banco" dela recebe a MESMA prévia e grava pela MESMA porta */
vi.mock('./TrazerDoBanco', () => ({ useContaLigadaAoBanco: () => ({ ligada: true, itemId: null, provedor: 'tecnospeed', permitidaId: 'perm-1' }) }));
vi.mock('./TrazerDaTecnoSpeed', async () => {
  const { fonteDaBusca, lerBuscaDoBanco, nomeDaBusca, fraseDoCorte } = await import('@/lib/openfinance/extratoDoBanco');
  const tx = (id: string, date: string, amount: number) =>
    ({ id, accountId: 'acc', description: `PIX ${id}`, amount, date, status: 'POSTED', type: amount < 0 ? 'DEBIT' : 'CREDIT', providerId: `p-${id}`, currencyCode: 'BRL' });
  const b = lerBuscaDoBanco({
    acao: 'buscar', de: '2026-11-13', ate: '2026-11-16', hoje: '2026-11-16', corte: '2026-11-13', ultimoDia: '2026-11-13',
    conta: { id: 'acc', type: 'BANK', subtype: 'CHECKING_ACCOUNT', balance: 500, currencyCode: 'BRL', saldoEm: null },
    transacoes: [tx('a', '2026-11-14T15:00:00Z', -10), tx('b', '2026-11-15T15:00:00Z', 20)], saldoGravado: true,
  });
  return {
    TrazerDaTecnoSpeed: ({ aoFonte, aoGravar, previa }: { aoFonte: (f: unknown, n: string, c: string) => Promise<string | null>; aoGravar: () => Promise<boolean>;
      previa: { movimentos: unknown[]; novosParaSalvar: number } | null }) => {
      recebido.previa = previa;
      return (
        <>
          <button type="button" data-testid="openfinance-trazer-do-banco" onClick={() => {
            if (!b) return; const f = fonteDaBusca(b); if (f.ok) void aoFonte(f.fonte, nomeDaBusca(b.hoje), fraseDoCorte(b));
          }}>Trazer do banco</button>
          {previa && <button type="button" data-testid="trazer-gravar" onClick={() => { void aoGravar(); }}>Gravar {previa.novosParaSalvar} novas</button>}
        </>
      );
    },
  };
});
vi.mock('@/components/financeiro-v2/OpenFinanceDoAdmin', () => ({ OpenFinanceDoAdmin: () => null }));

import { ImportarBancoInline } from './ImportarBancoInline';

beforeEach(() => { banco.chamadas = []; recebido.previa = null; Element.prototype.scrollIntoView = () => {}; });

describe('Importar banco › Trazer do banco', () => {
  it('a MESMA prévia vai ao MODAL (não inline); grava pela mesma porta com o nome do lote e o tipo OPEN_FINANCE', async () => {
    render(<ImportarBancoInline contas={[{ id: 'itau', label: 'Itaú Personalite', tipo_conta: 'cc' }]} contaId="itau" onContaChange={() => {}} />);
    fireEvent.click(screen.getByTestId('openfinance-trazer-do-banco'));
    fireEvent.click(await screen.findByTestId('trazer-gravar'));
    expect(recebido.previa?.novosParaSalvar).toBe(2);
    expect(recebido.previa?.movimentos).toHaveLength(2);
    /* a prévia inline do arquivo NÃO abre para a fonte do banco (nada de "Importar N" na aba) */
    expect(screen.queryByRole('button', { name: /^Importar 2/ })).toBeNull();
    /* a linha do Importar banco fica (é ela que hospeda o modal) */
    expect(screen.getByTestId('linha-importar-banco')).toBeTruthy();
    await waitFor(() => expect(banco.chamadas.some((c) => c.fn === 'fn_extrato_importar_arquivo')).toBe(true));
    const args = banco.chamadas.find((c) => c.fn === 'fn_extrato_importar_arquivo')?.args ?? {};
    expect(args).toMatchObject({ p_conta_bancaria_id: 'itau', p_nome_arquivo: 'Open Finance · 16/11/2026', p_tipo_arquivo: 'OPEN_FINANCE', p_saldo_declarado: 500 });
    expect(Array.isArray(args.p_movimentos) ? args.p_movimentos.length : 0).toBe(2);
    /* gravou: a prévia do banco some (o modal fecha) e o resultado fica na linha */
    await waitFor(() => expect(recebido.previa).toBeNull());
  });
});
