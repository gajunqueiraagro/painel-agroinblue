/**
 * OF-TECNOSPEED-F4 — o extrato TecnoSpeed na borda (provedor e banco FALSOS; dados SINTÉTICOS).
 *   E1 buscar: a RESERVA do banco vem ANTES da saída; recusada = nada sai e a frase diz a próxima hora · E2 o POST do protocolo com 2 dias de
 *   folga, a chave interna e o tipo; o uniqueId é gravado · E3 cartão = CREDIT_CARD + cardNumber (4) sobre o hash da conta · E4 resultado:
 *   não pronto = nada gravado; pronto = atualiza o protocolo (contagens) e o corpo vai à TELA · E5 erro do banco = sucesso false, sem corpo ·
 *   E6 saldo → a função de saldo de sempre (item = chave, account = hash) · E7 cartões listados só pelos 4 dígitos; ligar = linha CREDIT
 */
import { describe, expect, it } from 'vitest';
import { buscarExtrato, cartoesDaConta, chaveInternaDoPagador, comFolga, estadoDoProtocolo, ligarCartao, resultadoDoExtrato, saldoDaConta,
  type ContaDoExtrato, type PecasExtrato, type PagadorDoBanco } from '../../../supabase/functions/_shared/of/tecnospeed';

const CLI = '43f32d07-dba8-4670-900c-bf645440c04a';
const CC = '99999999-8888-7777-6666-555555555555';
const CART = '99999999-8888-7777-6666-444444444444';
const SIS = '11111111-2222-3333-4444-555555555555';
const PAG: PagadorDoBanco = { id: 'pag-1', chave_interna: chaveInternaDoPagador(CLI, 'producao'), ambiente: 'producao', operational_cadastrada_em: '2026-12-04T10:00:00Z' };
const CONTAS: Record<string, ContaDoExtrato> = {
  [CC]: { id: CC, cliente_id: CLI, account_id: 'hashSint1', tipo: 'BANK', final4: '0001', pagador_id: 'pag-1', provedor: 'tecnospeed', item_id: PAG.chave_interna },
  [CART]: { id: CART, cliente_id: CLI, account_id: 'hashSint1#cc4321', tipo: 'CREDIT', final4: '4321', pagador_id: 'pag-1', provedor: 'tecnospeed', item_id: PAG.chave_interna },
};

function pecas(o: { reserva?: Record<string, unknown>; resposta?: { status: number; corpo: string } } = {}) {
  const saidas: Array<{ metodo: string; caminho: string; corpo?: string; pagador?: string }> = [];
  const rpcs: Array<{ nome: string; args: Record<string, unknown> }> = [];
  const p: PecasExtrato = {
    autorDoToken: async () => 'u-admin', ehAdmin: async () => true, ambiente: 'producao',
    saida: async (x) => { saidas.push(x); return o.resposta ?? { status: 200, corpo: '{"uniqueId":"uid-sint-1"}' }; },
    rpc: async (nome, args) => {
      rpcs.push({ nome, args });
      if (nome === '_fn_openfinance_protocolo_reservar') return { data: o.reserva ?? { ok: true, restam_hoje: 4 }, error: null };
      return { data: { ok: true, id: 'novo-id' }, error: null };
    },
    pagadorVivo: async () => PAG,
    contaPermitida: async () => null,
    contaDoExtrato: async (id) => CONTAS[id] ?? null,
    protocolo: async () => ({ conta_permitida_id: CC, sucesso: null, tipo: 'BANK' }),
  };
  return { p, saidas, rpcs };
}

describe('OF-TECNOSPEED-F4 — o extrato na borda', () => {
  it('E1 a reserva vem ANTES da saída; recusada = nada sai, e a frase diz a próxima hora (Brasília)', async () => {
    const a = pecas({ reserva: { ok: false, motivo: 'intervalo_6h', proxima_em: '2026-12-04T21:00:00Z' } });
    const r = await buscarExtrato({ token: 't', permitidaId: CC, de: '2026-11-01', ate: '2026-12-04' }, a.p);
    expect(r.status).toBe(429);
    expect(r.corpo.frase).toContain('04/12/2026, 18:00');
    expect(a.saidas).toHaveLength(0);
    const b = pecas({ reserva: { ok: false, motivo: 'limite_do_dia', proxima_em: '2026-12-05T03:00:00Z' } });
    expect((await buscarExtrato({ token: 't', permitidaId: CC, de: '2026-11-01', ate: '2026-12-04' }, b.p)).corpo.frase).toContain('4 buscas de hoje');
    expect(b.saidas).toHaveLength(0);
  });

  it('E2 o protocolo: 2 dias de folga, a chave interna, BANK; o uniqueId é gravado com o período pedido ao banco', async () => {
    expect(comFolga('2026-12-01')).toBe('2026-11-29');
    const a = pecas();
    const r = await buscarExtrato({ token: 't', permitidaId: CC, de: '2026-11-01', ate: '2026-12-04' }, a.p);
    expect(r.corpo).toMatchObject({ ok: true, unique_id: 'uid-sint-1', tipo: 'BANK', de: '2026-10-30' });
    expect(a.saidas[0]).toMatchObject({ metodo: 'POST', caminho: '/api/v1/statement/openfinance', pagador: PAG.chave_interna });
    expect(JSON.parse(a.saidas[0].corpo ?? '{}')).toEqual({ accountHash: 'hashSint1', statementType: 'BANK', dateStart: '2026-10-30', dateEnd: '2026-12-04' });
    expect(a.rpcs.map((x) => x.nome)).toEqual(['_fn_openfinance_protocolo_reservar', '_fn_openfinance_protocolo_registrar']);
    expect(a.rpcs[1].args).toMatchObject({ p_unique_id: 'uid-sint-1', p_inicio: '2026-10-30', p_fim: '2026-12-04', p_hoje: false });
    const semUid = pecas({ resposta: { status: 200, corpo: '{"ok":true}' } });
    expect((await buscarExtrato({ token: 't', permitidaId: CC, de: '2026-11-01', ate: '2026-12-04' }, semUid.p)).corpo.ok).toBe(false);
    expect(semUid.rpcs.map((x) => x.nome)).toEqual(['_fn_openfinance_protocolo_reservar']);
  });

  it('E3 cartão = CREDIT_CARD + cardNumber sobre o hash da conta (sem o #cc)', async () => {
    const a = pecas();
    await buscarExtrato({ token: 't', permitidaId: CART, hoje: true, de: null, ate: null }, a.p);
    expect(JSON.parse(a.saidas[0].corpo ?? '{}')).toEqual({ accountHash: 'hashSint1', statementType: 'CREDIT_CARD', cardNumber: '4321', today: true });
    expect(a.rpcs[0].args).toMatchObject({ p_tipo: 'CREDIT_CARD' });
  });

  it('E4 resultado: não pronto = nada gravado; pronto = atualiza o protocolo e o CORPO vai à tela', async () => {
    expect(estadoDoProtocolo({ statement: { status: 'processing' } })).toEqual({ status: 'PROCESSING', pronto: false, sucesso: null });
    const a = pecas({ resposta: { status: 200, corpo: '{"statement":{"status":"PROCESSING"}}' } });
    const r0 = await resultadoDoExtrato({ token: 't', uniqueId: 'uid-sint-1' }, a.p);
    expect(r0.corpo).toMatchObject({ ok: true, pronto: false });
    expect(a.rpcs).toHaveLength(0);
    const corpo = { statement: { status: 'SUCCESS' }, transaction: { credit: [{ transactionId: 't1' }], debit: [{ transactionId: 't2' }, { transactionId: 't3' }] },
      transactionDuplicated: [{ transactionId: 't0' }] };
    const b = pecas({ resposta: { status: 200, corpo: JSON.stringify(corpo) } });
    const r = await resultadoDoExtrato({ token: 't', uniqueId: 'uid-sint-1' }, b.p);
    expect(r.corpo).toMatchObject({ ok: true, pronto: true, resposta: corpo, permitida_id: CC, tipo: 'BANK' });
    expect(b.saidas[0]).toMatchObject({ metodo: 'GET', caminho: '/api/v1/statement/openfinance/uid-sint-1', pagador: PAG.chave_interna });
    expect(b.rpcs[0].args).toMatchObject({ p_unique_id: 'uid-sint-1', p_status: 'SUCCESS', p_sucesso: true, p_n_transacoes: 3, p_n_repetidas: 1 });
  });

  it('E5 erro do banco: o protocolo fecha com sucesso false e nada vai à prévia', async () => {
    const a = pecas({ resposta: { status: 200, corpo: '{"statement":{"status":"ERROR"}}' } });
    const r = await resultadoDoExtrato({ token: 't', uniqueId: 'uid-sint-1' }, a.p);
    expect(r.corpo.ok).toBe(false);
    expect(r.corpo.resposta).toBeUndefined();
    expect(a.rpcs[0].args).toMatchObject({ p_sucesso: false });
  });

  it('E6 saldo → _fn_openfinance_saldo_registrar com item = chave do pagador e account = hash; cartão não tem saldo', async () => {
    const a = pecas({ resposta: { status: 200, corpo: '{"balance":"1234.56","balanceDate":"2026-12-04T12:00:00Z"}' } });
    const r = await saldoDaConta({ token: 't', permitidaId: CC }, a.p);
    expect(r.corpo).toMatchObject({ ok: true, saldo: 1234.56 });
    expect(a.rpcs[0]).toMatchObject({ nome: '_fn_openfinance_saldo_registrar', args: { p_item: PAG.chave_interna, p_account: 'hashSint1', p_saldo: 1234.56 } });
    expect((await saldoDaConta({ token: 't', permitidaId: CART }, pecas().p)).status).toBe(400);
    const b = pecas({ resposta: { status: 404, corpo: '' } });
    expect((await saldoDaConta({ token: 't', permitidaId: CC }, b.p)).corpo.frase).toContain('documentação');
    expect(b.rpcs).toHaveLength(0);
  });

  it('E7 cartões: só os 4 dígitos voltam (sem repetir); ligar = linha CREDIT com o cartão do sistema', async () => {
    const a = pecas({ resposta: { status: 200, corpo: '{"cards":[{"cardNumber":"************4321","holder":"NOME SINTETICO"},{"cardNumber":"4321"},{"lastDigits":"9876"}]}' } });
    const r = await cartoesDaConta({ token: 't', permitidaId: CC }, a.p);
    expect(r.corpo.cartoes).toEqual(['4321', '9876']);
    expect(JSON.stringify(r)).not.toContain('NOME SINTETICO');
    const b = pecas();
    const l = await ligarCartao({ token: 't', permitidaId: CC, final4: '4321', contaBancariaId: SIS, rotulo: 'Itaú · cartão 4321' }, b.p);
    expect(l.corpo.ok).toBe(true);
    expect(b.rpcs[0].args).toMatchObject({ p_account_hash: 'hashSint1', p_tipo: 'CREDIT', p_final4: '4321', p_conta_bancaria: SIS });
    expect((await ligarCartao({ token: 't', permitidaId: CC, final4: '43', contaBancariaId: SIS, rotulo: 'x' }, pecas().p)).status).toBe(400);
  });
});
