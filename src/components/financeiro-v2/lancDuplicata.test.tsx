/**
 * LANC-DUPLICATA-01 (mock v1 + D1–D5, Gabriel 02/12 10:06). Dado SINTÉTICO.
 *   D1 a leitura do par e a frase do mock; quem fica (o com documento)
 *   D2 o Juntar: a prévia do banco (simular) desenha antes → depois; o Juntar grava com o motivo; a recusa fica no diálogo
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

const rpc = vi.fn();
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: (...a: unknown[]) => rpc(...a) } }));

import { fraseDoPar, lerPares, quemFica } from '@/lib/financeiro/duplicata';
import { JuntarLancamentosDialog } from './JuntarLancamentosDialog';

const PAR = { par_id: 's1', descricao: 'Verificar NF', valor: -805.69, conta_id: 'cartao', status: 'realizado', vencimento: '2026-10-10',
  numero_documento: null, tem_documento: false, conciliado: false, fornecedor: 'Shark Tratores' };
const NOMES = new Map([['cartao', 'Cartão Sicredi 3114'], ['cc', 'C/C Sicredi Lavoura']]);
const nome = (id: string) => NOMES.get(id);

describe('LANC-DUPLICATA-01', () => {
  beforeEach(() => { rpc.mockReset(); });
  it('D1 a leitura, a frase e quem fica', () => {
    const [p] = lerPares([PAR, { par_id: null }]);
    expect(lerPares([PAR, { par_id: null }]).length).toBe(1);
    expect(fraseDoPar(p, nome).replace(/\u00a0/g, ' ')).toBe('Já existe: Verificar NF · R$ 805,69 · Cartão Sicredi 3114 · realizado · 10/10/2026 · sem documento');
    expect(quemFica('f1', true, p)).toEqual({ fica: 'f1', sai: 's1' });
    expect(quemFica('f1', false, { ...p, temDocumento: true })).toEqual({ fica: 's1', sai: 'f1' });
    expect(quemFica('f1', false, p)).toEqual({ fica: 'f1', sai: 's1' });
  });
  it('D2 o Juntar: prévia, grava com o motivo; a recusa fica', async () => {
    rpc.mockImplementation((_n: string, a: { p_simular: boolean }) => Promise.resolve(a.p_simular
      ? { data: { antes: { conta_id: 'cc', status: 'programado', vencimento: '2026-10-10', valor: 805.69 }, depois: { conta_id: 'cartao', status: 'realizado', vencimento: '2026-10-10', valor: 805.69 }, vinculos: 0, sai_motivo: 'juntado com Cardan' }, error: null }
      : { data: { juncao_id: 'j1' }, error: null }));
    const aoJuntou = vi.fn();
    const fica = { id: 'f1', descricao: 'Cardan', fornecedor: 'Shark', valor: 805.69, documento: 'NF 000.435.182', contaId: 'cc', status: 'programado', vencimento: '2026-10-10' };
    const sai = { id: 's1', descricao: 'Verificar NF', fornecedor: 'Shark', valor: 805.69, documento: null, contaId: 'cartao', status: 'realizado', vencimento: '2026-10-10' };
    render(<JuntarLancamentosDialog fica={fica} sai={sai} nomeDaConta={nome} aoFechar={() => {}} aoJuntou={aoJuntou} />);
    await waitFor(() => expect(screen.getByTestId('juntar-conta').textContent).toContain('Cartão Sicredi 3114'));
    expect(screen.getByTestId('juntar-situacao').textContent).toContain('Realizado');
    /* a REGRA DE CORTE (gate do trem 1, 15:51): toda célula que corta ("truncate") tem o texto INTEIRO no title */
    const cortaveis = [...screen.getByTestId('juntar-par').querySelectorAll('td.truncate')];
    expect(cortaveis.length).toBeGreaterThan(10);
    for (const td of cortaveis) expect(td.getAttribute('title')).toBe(td.textContent);
    fireEvent.click(screen.getByTestId('juntar-confirmar'));
    await waitFor(() => expect(rpc).toHaveBeenLastCalledWith('fn_lancamentos_juntar', { p_fica: 'f1', p_sai: 's1', p_motivo: 'mesma compra lançada pela NF e pela fatura/extrato', p_simular: false }));
    await waitFor(() => expect(aoJuntou).toHaveBeenCalledWith('j1'));
  });
  it('D3 a recusa do banco fica no diálogo e trava o Juntar', async () => {
    rpc.mockResolvedValue({ data: null, error: { code: 'P0001', message: 'Fica o que tem o documento: inverta (o outro tem a NF).' } });
    const l = { id: 'a', descricao: 'x', fornecedor: 'y', valor: 1, documento: null, contaId: 'cc', status: 'programado', vencimento: '2026-10-10' };
    render(<JuntarLancamentosDialog fica={l} sai={{ ...l, id: 'b' }} nomeDaConta={nome} aoFechar={() => {}} aoJuntou={() => {}} />);
    expect((await screen.findByTestId('juntar-recusa')).textContent).toContain('Fica o que tem o documento');
    expect(screen.getByTestId('juntar-confirmar')).toBeDisabled();
  });
});
