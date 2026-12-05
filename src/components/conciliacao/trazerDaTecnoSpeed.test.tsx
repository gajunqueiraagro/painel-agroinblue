/**
 * OF-TECNOSPEED-F5c — o modal "Trazer do banco" da TecnoSpeed (borda e banco falsos; dados SINTÉTICOS).
 *   M1 Buscar agora → buscar (o período desde o último dia) → resultado pronto → a fonte vai à prévia de sempre (aoFonte), e só depois o Gravar
 *   M2 busca recusada pelo limite: a frase da próxima hora fica escrita e nada vai à prévia · M3 "Ver a última busca" não pede busca nova
 */
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

const banco = vi.hoisted(() => ({ invocacoes: [] as Array<Record<string, unknown>>, buscar: null as Record<string, unknown> | null,
  protocolos: [] as unknown[], extrato: [] as unknown[] }));
vi.mock('@/integrations/supabase/client', () => {
  const consulta = (t: string) => {
    const q: Record<string, unknown> = {};
    for (const m of ['select', 'eq', 'is', 'order', 'limit']) q[m] = () => q;
    q.then = (ok: (v: unknown) => unknown) => Promise.resolve({ data: t === 'openfinance_protocolos' ? banco.protocolos : banco.extrato, error: null }).then(ok);
    return q;
  };
  return { supabase: { from: consulta, functions: { invoke: async (_n: string, o: { body: Record<string, unknown> }) => {
    banco.invocacoes.push(o.body);
    if (o.body.acao === 'buscar') return { data: banco.buscar, error: null };
    if (o.body.acao === 'resultado') return { data: { ok: true, pronto: true, status: 'SUCCESS', resposta: {
      statement: { status: 'SUCCESS', transaction: { credit: [{ transactionId: 'tx-1', date: '2026-11-20', amount: '100.00', description: 'PIX SINTETICO' }], debit: [] } } } }, error: null };
    return { data: { ok: false }, error: null };
  } } } };
});

import { TrazerDaTecnoSpeed } from './TrazerDaTecnoSpeed';
import type { FonteDoExtrato } from '@/lib/financeiro/parser/fonteDoExtrato';

const props = () => ({ contaId: 'k1', contaNome: 'Itaú Sintético', permitidaId: 'perm-1', desabilitado: false, previa: null, gravando: false,
  erroDaGravacao: null, aoFonte: vi.fn(async (_f: FonteDoExtrato, _n: string, _c: string): Promise<string | null> => null), aoGravar: vi.fn(async () => true), aoCancelar: vi.fn() });

describe('OF-TECNOSPEED-F5c — o modal Trazer do banco (TecnoSpeed)', () => {
  beforeEach(() => { banco.invocacoes = []; banco.protocolos = []; banco.extrato = [{ data_movimento: '2026-11-15' }]; banco.buscar = { ok: true, unique_id: 'uq-1' }; });

  it('M1 buscar → resultado pronto → a fonte vai à prévia de sempre', async () => {
    const p = props();
    render(<TrazerDaTecnoSpeed {...p} />);
    fireEvent.click(screen.getByTestId('trazer-tecnospeed'));
    await waitFor(() => expect(screen.getByTestId('trazer-tecnospeed-frase').textContent).toContain('15/11/2026'));
    fireEvent.click(screen.getByTestId('trazer-tecnospeed-buscar'));
    await waitFor(() => expect(p.aoFonte).toHaveBeenCalledTimes(1));
    expect(banco.invocacoes[0]).toMatchObject({ acao: 'buscar', permitida_id: 'perm-1', de: '2026-11-15' });
    expect(banco.invocacoes[1]).toEqual({ acao: 'resultado', unique_id: 'uq-1' });
    const chamada = p.aoFonte.mock.calls[0];
    expect(chamada?.[1]).toBe('TecnoSpeed · protocolo uq-1');
    expect(chamada?.[0].movimentos).toEqual([expect.objectContaining({ data: '2026-11-20', valor: 100 })]);
    expect(p.aoGravar).not.toHaveBeenCalled();
  });

  it('M2 recusada pelo limite: a frase fica e nada vai à prévia', async () => {
    banco.buscar = { ok: false, motivo: 'intervalo_6h', proxima_em: new Date(Date.now() + 3 * 3600e3).toISOString(), frase: 'O banco só permite uma busca a cada 6 horas por conta. Próxima busca possível: amanhã.' };
    const p = props();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<TrazerDaTecnoSpeed {...p} />);
    fireEvent.click(screen.getByTestId('trazer-tecnospeed'));
    await waitFor(() => expect(screen.getByTestId('trazer-tecnospeed-buscar')).toBeTruthy());
    fireEvent.click(screen.getByTestId('trazer-tecnospeed-buscar'));
    await waitFor(() => expect(banco.invocacoes).toHaveLength(1));
    expect(p.aoFonte).not.toHaveBeenCalled();
    expect(banco.invocacoes.some((i) => i.acao === 'resultado')).toBe(false);
    /* régua 07:22: a frase curta e inteira (a hora) e o "Buscar agora" DESABILITADO enquanto bloqueado */
    await waitFor(() => expect(screen.getByTestId('trazer-tecnospeed-frase').textContent).toMatch(/^Próxima busca: \d{2}\/\d{2} \d{2}:\d{2}$/));
    expect(screen.getByTestId('trazer-tecnospeed-buscar')).toHaveProperty('disabled', true);
  });

  it('M3 "Ver a última busca" relê o protocolo com sucesso e NÃO pede busca nova', async () => {
    banco.protocolos = [{ unique_id: 'uq-velho', criado_em: '2026-12-04T15:00:00Z', sucesso: true }];
    const p = props();
    render(<TrazerDaTecnoSpeed {...p} />);
    fireEvent.click(screen.getByTestId('trazer-tecnospeed'));
    await waitFor(() => expect(screen.getByTestId('trazer-tecnospeed-ultima')).toHaveProperty('disabled', false));
    fireEvent.click(screen.getByTestId('trazer-tecnospeed-ultima'));
    await waitFor(() => expect(p.aoFonte).toHaveBeenCalledTimes(1));
    expect(banco.invocacoes.map((i) => i.acao)).toEqual(['resultado']);
    expect(banco.invocacoes[0].unique_id).toBe('uq-velho');
  });
});
