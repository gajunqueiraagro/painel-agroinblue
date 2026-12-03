/** CONC-IDA-VOLTA-01 · A — a conta/mês do "Conciliar…" e a "Próxima pendente" (dado SINTÉTICO). */
import { describe, it, expect } from 'vitest';
import { alvoDoLancamento, motivoSemConciliar, pendentesDaContaMes, vizinhoPendente, type LancamentoDaLista } from './idaEVolta';

const l = (id: string, o: Partial<LancamentoDaLista> = {}): LancamentoDaLista => ({ id, tipo_operacao: '2-Saídas', conta_bancaria_id: 'bb',
  conta_destino_id: null, data_pagamento: null, data_vencimento: '2026-11-05', cancelado: false, ...o });

describe('alvoDoLancamento', () => {
  it('saída = conta de origem; entrada = conta de destino; o mês do pagamento, sem ele o do vencimento', () => {
    expect(alvoDoLancamento(l('a', { data_pagamento: '2026-12-02' }))).toEqual({ contaId: 'bb', ano: '2026', mes: '12', dia: '2026-12-02' });
    expect(alvoDoLancamento(l('b', { tipo_operacao: '1-Entradas', conta_bancaria_id: 'bb', conta_destino_id: 'itau' }))?.contaId).toBe('itau');
    expect(alvoDoLancamento(l('c', { conta_bancaria_id: null }))).toBeNull();
  });
  it('o motivo do item apagado', () => {
    expect(motivoSemConciliar(l('a', { cancelado: true }))).toBe('Lançamento cancelado');
    expect(motivoSemConciliar(l('b', { conta_bancaria_id: null }))).toBe('Lançamento sem conta bancária');
    expect(motivoSemConciliar(l('c'))).toBeNull();
  });
});

describe('pendentes e vizinhos', () => {
  const lista = [l('1'), l('2'), l('3', { conta_bancaria_id: 'itau' }), l('4', { data_vencimento: '2026-12-01' }), l('5'), l('6', { cancelado: true })];
  const alvo = alvoDoLancamento(lista[0])!;
  it('só a mesma conta e mês, sem conciliados nem cancelados, na ordem da lista', () => {
    expect(pendentesDaContaMes(lista, alvo, new Set(['2']))).toEqual(['1', '5']);
  });
  it('próxima/anterior; o que acabou de conciliar anda a partir de onde estava', () => {
    const p = pendentesDaContaMes(lista, alvo, new Set());
    const ordem = lista.map((x) => x.id);
    expect(vizinhoPendente(p, '1', 1, ordem)).toBe('2');
    expect(vizinhoPendente(p, '1', -1, ordem)).toBeNull();
    expect(vizinhoPendente(['1', '5'], '2', 1, ordem)).toBe('5');
    expect(vizinhoPendente(['1', '5'], '2', -1, ordem)).toBe('1');
  });
});

describe('indiceDaProximaSemPar (B3)', () => {
  it('a primeira abaixo da referência; passou da última, volta à primeira; sem linhas, nulo', async () => {
    const { indiceDaProximaSemPar } = await import('./idaEVolta');
    expect(indiceDaProximaSemPar([100, 300, 500], 120)).toBe(1);
    expect(indiceDaProximaSemPar([100, 300, 500], 300)).toBe(2);
    expect(indiceDaProximaSemPar([100, 300, 500], 600)).toBe(0);
    expect(indiceDaProximaSemPar([], 0)).toBeNull();
  });
});
