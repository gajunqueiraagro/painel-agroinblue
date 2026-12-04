/**
 * OPENFINANCE-TECNOSPEED F4-b — `transacoesDaTecnoSpeed`: o JSON cru do protocolo → o `TransacaoOpenFinance` de hoje → a MESMA fonte da
 * prévia (`fonteDoOpenFinance`). Fixture SINTÉTICA no formato da doc lida em 27/11 (statement.status, transaction.credit[]/debit[],
 * transactionDuplicated); o JSON de exemplo oficial entra como caso assim que colado na FILA.
 */
import { describe, expect, it } from 'vitest';
import { dataDaTecnoSpeed, transacoesDaTecnoSpeed, valorDaTecnoSpeed, type OpcoesTecnoSpeed } from './openFinanceTecnoSpeed';
import { fonteDoOpenFinance } from './openFinance';

const PERMITIDA = 'perm-sintetica-0001';
const BANK: OpcoesTecnoSpeed = { contaPermitidaId: PERMITIDA, tipo: 'BANK' };

const RESPOSTA_DOC = {
  statement: {
    status: 'SUCCESS',
    uniqueId: 'uq-sintetico-1',
    transaction: {
      credit: [
        { transactionId: 'tx-c1', date: '2026-11-03', amount: '1500.00', description: 'PIX RECEBIDO', name: 'Comprador Sintetico', referenceNumber: '111' },
      ],
      debit: [
        { transactionId: 'tx-d1', date: '2026-11-04', amount: '250.40', description: 'BOLETO PAGO', postingDate: '2026-11-05' },
        { transactionId: 'tx-d2', date: '2026-11-04T23:30:00-03:00', amount: '10,00', description: 'TARIFA' },
      ],
    },
    transactionDuplicated: [
      { transactionId: 'tx-old', date: '2026-11-01', amount: '99.90', transactionType: 'debit', description: 'JA VISTA' },
    ],
  },
};

describe('transacoesDaTecnoSpeed', () => {
  it('T1 converte credit/debit: id = providerId = transactionId, sinal pelo lado, valor em módulo, conta permitida', () => {
    const r = transacoesDaTecnoSpeed(RESPOSTA_DOC, BANK);
    expect(r.transacoes.map((t) => [t.id, t.providerId, t.type, t.amount, t.accountId])).toEqual([
      ['tx-c1', 'tx-c1', 'CREDIT', 1500, PERMITIDA],
      ['tx-d1', 'tx-d1', 'DEBIT', 250.4, PERMITIDA],
      ['tx-d2', 'tx-d2', 'DEBIT', 10, PERMITIDA],
    ]);
    expect(r.transacoes.every((t) => t.status === 'POSTED')).toBe(true);
    expect(r.descartadas).toEqual([]);
  });

  it('T2 transactionDuplicated NÃO entra em transacoes: conta em repetidas e sai à parte', () => {
    const r = transacoesDaTecnoSpeed(RESPOSTA_DOC, BANK);
    expect(r.transacoes.some((t) => t.id === 'tx-old')).toBe(false);
    expect(r.repetidas).toBe(1);
    expect(r.transacoesRepetidas.map((t) => [t.id, t.type, t.amount])).toEqual([['tx-old', 'DEBIT', 99.9]]);
    expect(transacoesDaTecnoSpeed({ transactions: [], transactionDuplicated: 7 }, BANK).repetidas).toBe(7);
  });

  it('T3 data = a da TRANSAÇÃO; lançamento diferente só conta (nunca troca calado)', () => {
    const r = transacoesDaTecnoSpeed(RESPOSTA_DOC, BANK);
    expect(r.transacoes.find((t) => t.id === 'tx-d1')?.date).toBe('2026-11-04');
    expect(r.comOutraDataDeLancamento).toBe(1);
  });

  it('T4 descrição + contraparte (sem repetir quando já está no texto)', () => {
    const r = transacoesDaTecnoSpeed({ transactions: [
      { transactionId: 'a', date: '2026-11-03', amount: 1, transactionType: 'credit', description: 'PIX RECEBIDO', name: 'Fulano Sintetico' },
      { transactionId: 'b', date: '2026-11-03', amount: 1, transactionType: 'credit', description: 'PIX FULANO SINTETICO', name: 'Fulano Sintetico' },
      { transactionId: 'c', date: '2026-11-03', amount: 1, transactionType: 'credit', name: 'Só Nome' },
    ] }, BANK);
    expect(r.transacoes.map((t) => t.description)).toEqual(['PIX RECEBIDO · Fulano Sintetico', 'PIX FULANO SINTETICO', 'Só Nome']);
  });

  it('T5 dedupe: sem transactionId não entra; o mesmo id em duas páginas entra uma vez', () => {
    const pag1 = { transactions: [{ transactionId: 'p1', date: '2026-11-03', amount: '5', transactionType: 'DEBIT' }] };
    const pag2 = { transactions: [
      { transactionId: 'p1', date: '2026-11-03', amount: '5', transactionType: 'DEBIT' },
      { date: '2026-11-03', amount: '7', transactionType: 'DEBIT' },
    ] };
    const r = transacoesDaTecnoSpeed([pag1, pag2], BANK);
    expect(r.transacoes.map((t) => t.id)).toEqual(['p1']);
    expect(r.descartadas).toEqual([
      { motivo: 'repetida_na_resposta', transactionId: 'p1' },
      { motivo: 'sem_transactionId', transactionId: null },
    ]);
  });

  it('T6 cartão: só o final pedido; linha sem cardNumber vale; debit = compra (sai)', () => {
    const r = transacoesDaTecnoSpeed({ transactions: [
      { transactionId: 'k1', date: '2026-11-03', amount: '80.00', transactionType: 'debit', cardNumber: '************1234' },
      { transactionId: 'k2', date: '2026-11-03', amount: '30.00', transactionType: 'debit', cardNumber: '9999' },
      { transactionId: 'k3', date: '2026-11-03', amount: '20.00', transactionType: 'credit' },
    ] }, { contaPermitidaId: PERMITIDA, tipo: 'CREDIT_CARD', cartaoFinal4: '1234' });
    expect(r.transacoes.map((t) => [t.id, t.type])).toEqual([['k1', 'DEBIT'], ['k3', 'CREDIT']]);
    expect(r.descartadas).toEqual([{ motivo: 'outro_cartao', transactionId: 'k2' }]);
  });

  it('T7 valor/data ilegíveis e lado contraditório = descartadas com motivo; status pendente segue como veio', () => {
    const r = transacoesDaTecnoSpeed({ transaction: { debit: [
      { transactionId: 'x1', date: '2026-11-03', amount: 'abc' },
      { transactionId: 'x2', date: '03-11-2026', amount: '1' },
      { transactionId: 'x3', date: '2026-11-03', amount: '1', transactionType: 'credit' },
      { transactionId: 'x4', date: '2026-11-03', amount: '1', status: 'pending' },
    ] } }, BANK);
    expect(r.descartadas.map((d) => [d.motivo, d.transactionId])).toEqual([['valor', 'x1'], ['data', 'x2'], ['lado_contraditorio', 'x3']]);
    expect(r.transacoes.map((t) => [t.id, t.status])).toEqual([['x4', 'PENDING']]);
  });

  it('T8 sem lado nenhum: o sinal do próprio valor (type nulo)', () => {
    const r = transacoesDaTecnoSpeed({ transactions: [{ transactionId: 's1', date: '2026-11-03', amount: '-12.50' }] }, BANK);
    expect(r.transacoes[0]).toMatchObject({ amount: -12.5, type: null });
  });

  it('T9 de ponta a ponta: a fonte da prévia sai igual à de um OFX (data no dia de Brasília, documento = transactionId)', () => {
    const r = transacoesDaTecnoSpeed(RESPOSTA_DOC, BANK);
    const f = fonteDoOpenFinance({ id: PERMITIDA, type: 'BANK' }, r.transacoes, { de: '2026-11-01', ate: '2026-11-30', buscadoEm: '2026-12-03' });
    expect(f.ok).toBe(true);
    if (!f.ok) return;
    expect(f.fonte.formato).toBe('OPEN_FINANCE');
    expect(f.fonte.movimentos).toEqual([
      { data: '2026-11-03', valor: 1500, tipo: 'credito', descricao: 'PIX RECEBIDO · Comprador Sintetico', documento: 'tx-c1' },
      { data: '2026-11-04', valor: -250.4, tipo: 'debito', descricao: 'BOLETO PAGO', documento: 'tx-d1' },
      { data: '2026-11-04', valor: -10, tipo: 'debito', descricao: 'TARIFA', documento: 'tx-d2' },
    ]);
  });

  it('T10 formatos de valor e data', () => {
    expect([valorDaTecnoSpeed('1.234,56'), valorDaTecnoSpeed('1234.56'), valorDaTecnoSpeed('R$ 10,5'), valorDaTecnoSpeed('1.2.3'), valorDaTecnoSpeed(null)])
      .toEqual([1234.56, 1234.56, 10.5, null, null]);
    expect([dataDaTecnoSpeed('05/11/2026'), dataDaTecnoSpeed('2026-11-05'), dataDaTecnoSpeed('2026-13-99x')]).toEqual(['2026-11-05', '2026-11-05', null]);
  });
});
