/**
 * OF-TECNOSPEED-F5c — o "Trazer do banco" da TecnoSpeed (regra pura; dados SINTÉTICOS no formato da fixture do Code 2).
 *   R1 o período: desde o último dia importado (relê o dia) ou 90 dias sem extrato · R2 o corpo pronto vira a MESMA fonte do OFX (sinal,
 *   repetidas fora, os 2 dias de folga entram no período) · R3 a frase da última busca
 */
import { describe, expect, it } from 'vitest';
import { estadoDoProtocolo } from '../../../supabase/functions/_shared/of/tecnospeed';
import { bloqueioPelaUltima, fonteDaTecnoSpeed, fraseDaProximaBusca, fraseDaUltimaBusca, fraseDoRecebido, periodoDaBusca, SELO_DA_SITUACAO } from './trazerDaTecnoSpeed';

export const RESPOSTA_SINTETICA = {
  statement: {
    status: 'SUCCESS', uniqueId: 'uq-sint-1',
    transaction: {
      credit: [{ transactionId: 'tx-c1', date: '2026-11-03', amount: '1500.00', description: 'PIX RECEBIDO', name: 'Comprador Sintetico' }],
      debit: [{ transactionId: 'tx-d1', date: '2026-11-04', amount: '250.40', description: 'BOLETO PAGO' }, { transactionId: 'tx-d0', date: '2026-10-30', amount: '5.00', description: 'TARIFA' }],
    },
    transactionDuplicated: [{ transactionId: 'tx-old', date: '2026-11-01', amount: '99.90', transactionType: 'debit', description: 'JA VISTA' }],
  },
};

describe('OF-TECNOSPEED-F5c — trazer do banco pela TecnoSpeed', () => {
  it('R1 o período: desde o último dia importado, ou 90 dias sem extrato', () => {
    expect(periodoDaBusca('2026-11-01', '2026-12-04')).toEqual({ de: '2026-11-01', ate: '2026-12-04', corte: '2026-11-01' });
    expect(periodoDaBusca(null, '2026-12-04')).toEqual({ de: '2026-09-05', ate: '2026-12-04', corte: null });
  });

  it('R2 o corpo pronto vira a fonte de sempre: sinal pelo lado, repetidas fora, os 2 dias de folga entram', () => {
    expect(estadoDoProtocolo(RESPOSTA_SINTETICA)).toMatchObject({ pronto: true, sucesso: true });
    const f = fonteDaTecnoSpeed(RESPOSTA_SINTETICA, { permitidaId: 'perm-1', de: '2026-11-01', ate: '2026-12-04', hoje: '2026-12-04', corte: '2026-11-01' });
    expect(f.repetidas).toBe(1);
    expect(f.resultado.ok).toBe(true);
    if (!f.resultado.ok) return;
    const movs = f.resultado.fonte.movimentos.map((m) => [m.data, m.valor]);
    expect(movs).toEqual(expect.arrayContaining([['2026-11-03', 1500], ['2026-11-04', -250.4], ['2026-10-30', -5]]));
    expect(movs).toHaveLength(3);
  });

  it('R3 a frase da última busca (hora de Brasília)', () => {
    expect(fraseDaUltimaBusca(null)).toBeNull();
    expect(fraseDaUltimaBusca({ criado_em: '2026-12-04T15:00:00Z', sucesso: true })).toBe('Última busca com sucesso: 04/12/2026 12:00');
    expect(fraseDaUltimaBusca({ criado_em: '2026-12-04T15:00:00Z', sucesso: null })).toContain('em andamento');
  });
  it('R4 (régua 07:22) a frase do bloqueio é curta e inteira; a última com sucesso há < 6 h bloqueia até ela + 6 h', () => {
    expect(fraseDaProximaBusca('2026-12-04T16:42:00Z')).toBe('Próxima busca: 04/12 13:42');
    expect(fraseDaProximaBusca(null)).toBeNull();
    expect(fraseDaProximaBusca('lixo')).toBeNull();
    const agora = Date.parse('2026-12-04T15:00:00Z');
    expect(bloqueioPelaUltima({ criado_em: '2026-12-04T12:00:00Z', sucesso: true }, agora)).toBe('2026-12-04T18:00:00.000Z');
    expect(bloqueioPelaUltima({ criado_em: '2026-12-04T08:00:00Z', sucesso: true }, agora)).toBeNull();     // passou de 6 h
    expect(bloqueioPelaUltima({ criado_em: '2026-12-04T12:00:00Z', sucesso: false }, agora)).toBeNull();    // falhou: não conta
    expect(bloqueioPelaUltima(null, agora)).toBeNull();
  });

  it('R5 (régua 07:22) "O banco mandou N movimentos" sem "(s)"; o selo da situação é curto', () => {
    expect(fraseDoRecebido(40, 0)).toBe('O banco mandou 40 movimentos. Confira e grave.');
    expect(fraseDoRecebido(1, 0)).toBe('O banco mandou 1 movimento. Confira e grave.');
    expect(fraseDoRecebido(40, 2)).toBe('O banco mandou 40 movimentos; 2 repetidos ficaram fora.');
    expect(Object.values(SELO_DA_SITUACAO).every((t) => t.length <= 13)).toBe(true);
  });
});
