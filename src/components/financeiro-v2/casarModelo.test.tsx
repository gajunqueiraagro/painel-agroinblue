/**
 * P153 — o "Criar igual" da Conferência: o `CasarComBancoModal` aberto VAZIO com o modelo abre o Criar de hoje sozinho, com o modelo
 * (o lançamento novo entra nos levados e o Conciliar é o de sempre). Sem modelo, o Criar só abre pelo botão.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, render, waitFor } from '@testing-library/react';

const M = vi.hoisted(() => ({ criar: [] as { modelo?: unknown; semVinculo?: boolean; aoCriado?: (id: string | null) => Promise<void> | void }[] }));
vi.mock('sonner', () => ({ toast: { error: () => {}, success: () => {} } }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: () => Promise.resolve({ data: null, error: null }) } }));
vi.mock('@/components/conciliacao/CriarLancamentoDaLinha', () => ({
  CriarLancamentoDaLinha: (p: { modelo?: unknown; semVinculo?: boolean; aoCriado?: (id: string | null) => Promise<void> | void }) => { M.criar.push(p); return null; },
}));
vi.mock('@/components/financeiro-v2/EspelhoConciliacaoTab', () => ({ MOTIVO_CASAR_LABEL: {} }));

import { CasarComBancoModal } from './CasarComBancoModal';

const EXTRATO = { extrato_id: 'e1', data: '2026-10-05', historico: 'PAGAMENTO DE BOLETO - ZEBRALUX SINT', valor: -1382 };
const MODELO = { favorecido_id: 'f1', subcentro: 'Nutrição', fazenda_id: 'fz1', descricao: 'Ração de engorda' };

beforeEach(() => { M.criar = []; });

describe('CasarComBancoModal com o modelo do histórico', () => {
  /* PARCELAR-NO-CASAR (Gabriel 30/11 08:10, a BRK em 2×): com NADA levado o que falta é a linha inteira — o Criar é o da linha de sempre (cria E
     casa, com o Parcelar), não o "pela diferença" (sem vínculo, sem Parcelar); criado, o Casar fecha conciliado */
  it('abre o Criar sozinho, com o modelo; nada levado = o Criar da LINHA (com vínculo e Parcelar) e, criado, fecha conciliado', async () => {
    const onClose = vi.fn(); const onConciliado = vi.fn();
    render(<CasarComBancoModal open onClose={onClose} extrato={EXTRATO} iniciais={[]} contaBancariaId="bb" onConciliado={onConciliado} modelo={MODELO} />);
    await waitFor(() => expect(M.criar.length).toBeGreaterThan(0));
    const criar = M.criar[M.criar.length - 1];
    expect(criar).toMatchObject({ modelo: MODELO, semVinculo: false });
    await act(async () => { await criar.aoCriado?.(null); });   /* o Criar da linha não devolve o id (já casou) */
    expect(onClose).toHaveBeenCalled();
    expect(onConciliado).toHaveBeenCalled();
  });
  it('sem modelo, o Criar não abre sozinho', async () => {
    render(<CasarComBancoModal open onClose={() => {}} extrato={EXTRATO} iniciais={[]} contaBancariaId="bb" onConciliado={() => {}} />);
    await new Promise((r) => setTimeout(r, 50));
    expect(M.criar).toHaveLength(0);
  });
});
