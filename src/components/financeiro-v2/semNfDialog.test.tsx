/**
 * FIN-PRONTO-PAGAR-02 D2c — o diálogo "Sem NF" (dados SINTÉTICOS):
 *   S1 motivo curto: a frase embaixo do campo, NADA vai ao banco (UX-OBRIGATORIOS-01: nunca toast)
 *   S2 motivo bom: a RPC `fn_lancamento_sem_nf` grava (p_simular false, o motivo aparado) e a lista relê SÓ a linha (P73)
 *   S3 a recusa do banco aparece ESCRITA no diálogo (sem o prefixo "Sem NF: "); erro qualquer = a frase da casa; nada avisa a lista
 *   S4 desfazer: p_marcar false, sem motivo
 */
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

const espia = vi.hoisted(() => ({ rpc: vi.fn(), notificar: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: espia.rpc, from: vi.fn() } }));
vi.mock('@/hooks/useFinanceiroV2', () => ({ notificarLancamentosMudaram: espia.notificar }));

import { SemNfDialog, fraseDoErroSemNf, problemaDoMotivo } from '@/components/financeiro-v2/SemNfDialog';

beforeEach(() => { espia.rpc.mockReset(); espia.notificar.mockReset(); });
const monta = (marcar = true, onFechar = vi.fn()) => {
  render(<SemNfDialog aberto onFechar={onFechar} clienteId="cli" lancamentoId="l1" descricao="Consulta veterinária" marcar={marcar} motivoAtual="comércio" />);
  return onFechar;
};

describe('FIN-PRONTO-PAGAR-02 — o diálogo "Sem NF"', () => {
  it('S1 motivo curto: a frase embaixo do campo e nada vai ao banco', () => {
    monta();
    fireEvent.change(screen.getByTestId('sem-nf-motivo'), { target: { value: ' x ' } });
    fireEvent.click(screen.getByTestId('sem-nf-confirmar'));
    expect(screen.getByTestId('sem-nf-problema').textContent).toBe('Escreva o motivo (ao menos 3 letras).');
    expect(espia.rpc).not.toHaveBeenCalled();
    expect(problemaDoMotivo('a'.repeat(201))).toBe('No máximo 200 letras.');
    expect(problemaDoMotivo(' comércio ')).toBeNull();
  });
  it('S2 motivo bom: grava pela RPC e a lista relê só a linha', async () => {
    espia.rpc.mockResolvedValue({ data: { ok: true, mudou: true }, error: null });
    const fechar = monta();
    fireEvent.change(screen.getByTestId('sem-nf-motivo'), { target: { value: '  compra no comércio  ' } });
    fireEvent.click(screen.getByTestId('sem-nf-confirmar'));
    await waitFor(() => expect(fechar).toHaveBeenCalled());
    expect(espia.rpc).toHaveBeenCalledWith('fn_lancamento_sem_nf', { p_lancamento: 'l1', p_marcar: true, p_motivo: 'compra no comércio', p_simular: false });
    expect(espia.notificar).toHaveBeenCalledWith('cli', null, ['l1']);
  });
  it('S3 a recusa do banco fica escrita; erro qualquer = a frase da casa; a lista não é avisada', async () => {
    espia.rpc.mockResolvedValue({ data: null, error: { message: 'Sem NF: só vale para saída.' } });
    const fechar = monta();
    fireEvent.change(screen.getByTestId('sem-nf-motivo'), { target: { value: 'comércio' } });
    fireEvent.click(screen.getByTestId('sem-nf-confirmar'));
    await waitFor(() => expect(screen.getByTestId('sem-nf-erro').textContent).toBe('só vale para saída.'));
    expect(fechar).not.toHaveBeenCalled();
    expect(espia.notificar).not.toHaveBeenCalled();
    expect(fraseDoErroSemNf({ message: 'timeout' })).toBe('Não consegui gravar agora. Nada foi gravado; tente de novo.');
  });
  it('S4 desfazer: p_marcar false e sem motivo', async () => {
    espia.rpc.mockResolvedValue({ data: { ok: true, mudou: true }, error: null });
    const fechar = monta(false);
    expect(screen.queryByTestId('sem-nf-motivo')).toBeNull();
    fireEvent.click(screen.getByTestId('sem-nf-confirmar'));
    await waitFor(() => expect(fechar).toHaveBeenCalled());
    expect(espia.rpc).toHaveBeenCalledWith('fn_lancamento_sem_nf', { p_lancamento: 'l1', p_marcar: false, p_motivo: null, p_simular: false });
  });
});
