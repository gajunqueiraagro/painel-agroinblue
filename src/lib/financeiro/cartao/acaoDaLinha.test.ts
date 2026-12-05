/** CARTAO-FATURA-06 (mock v4 aprovado 02/12 09:31) — a ação da linha em frase (o quê · de → para), na forma do caso real do Sicredi (SINTÉTICO) */
import { describe, expect, it } from 'vitest';
import type { LinhaDoGrupo } from './gruposDaFatura';
import type { LancamentoNoCartao } from './linhasDaFatura';
import { acaoDaLinha, contagemDasAcoes, pagoNoVencimento, totalDoPortador } from './situacaoDaFatura';

const C = 'cartao-a'; const CC = 'cc-a'; const OUTRO = 'cartao-b'; const V = '2031-10-10';
const nome = (id: string) => ({ [C]: 'Cartão Exemplo', [CC]: 'Conta Exemplo C/C', [OUTRO]: 'Cartão Outro' }[id] ?? id);
const ex = (x: Partial<LancamentoNoCartao>): LancamentoNoCartao => ({ id: 'e', contaId: C, vencimento: V, competencia: '2031-09-01', valorCent: 10000, descricao: 'x',
  fornecedor: null, parcela: null, status: 'realizado', ...x });
let o = 0;
const ln = (e: LancamentoNoCartao | null, gesto: LinhaDoGrupo['gesto'] = 'nada', valorCent = 10000, extra: Partial<LinhaDoGrupo['linha']> = {}): LinhaDoGrupo => ({
  grupo: 'ja_lancado', gesto, existente: e, sugestao: null, contaSugerida: '—', oQueFaz: '',
  linha: { ordem: ++o, secao: '', dataCompra: '2031-09-04', descricao: 'LOJA', pais: null, valorCent, parcela: null, exterior: null, tipo: 'compra', titular: null, finalCartao: '1234', ...extra } });

describe('CARTAO-FATURA-06 — a ação da linha', () => {
  it('A1 na conta corrente e programado: "Trocar conta → este cartão · pagar 10/10"; a frase inteira diz de → para', () => {
    const a = acaoDaLinha(ln(ex({ contaId: CC, status: 'programado' }), 'mover'), C, V, nome);
    expect(a).toEqual({ acao: 'conta', curta: 'Trocar conta → este cartão · pagar 10/10',
      inteira: 'Trocar conta: Conta Exemplo C/C → Cartão Exemplo · marcar pago em 10/10/2031' });
  });
  it('A2 noutro CARTÃO com outro venc.: "Trocar cartão"; o venc. entra na frase inteira', () => {
    const a = acaoDaLinha(ln(ex({ contaId: OUTRO, vencimento: '2031-10-16' }), 'mover'), C, V, nome);
    expect([a.acao, a.curta, a.inteira]).toEqual(['cartao', 'Trocar cartão → este cartão', 'Trocar cartão: Cartão Outro → Cartão Exemplo · vencimento 16/10/2031 → 10/10/2031']);
  });
  it('A3 neste cartão: venc. diferente · valor diferente · só falta pagar · já certo', () => {
    expect(acaoDaLinha(ln(ex({ vencimento: '2031-09-09' }), 'ajustar'), C, V, nome).curta).toBe('Mudar venc. → 10/10');
    expect(acaoDaLinha(ln(ex({ valorCent: 9000 }), 'ajustar'), C, V, nome).curta).toBe('Mudar valor → 100,00');
    expect(acaoDaLinha(ln(ex({ status: 'previsto' })), C, V, nome)).toMatchObject({ acao: 'pago', curta: 'Marcar pago 10/10' });
    expect(acaoDaLinha(ln(ex({})), C, V, nome)).toMatchObject({ acao: 'nada', curta: 'Nada: já está certo' });
  });
  it('A4 sem lançamento = "Lançar neste cartão"; o pagamento da fatura anterior = nada', () => {
    expect(acaoDaLinha(ln(null, 'lancar'), C, V, nome).acao).toBe('lancar');
    expect(acaoDaLinha(ln(null, 'transferencia', -100000, { tipo: 'pagamento' }), C, V, nome).curta).toBe('Nada: pagamento da fatura anterior');
  });
  it('A5 a contagem dos chips, o pago neste vencimento (a conta da Conciliação) e o total do portador', () => {
    const ls = [ln(ex({ contaId: CC, status: 'programado' }), 'mover'), ln(ex({ status: 'previsto' })), ln(null, 'lancar', 5000, { finalCartao: '5678' })];
    expect(contagemDasAcoes(ls.map((x) => acaoDaLinha(x, C, V, nome)))).toMatchObject({ todas: 3, conta: 1, pago: 1, lancar: 1 });
    expect(pagoNoVencimento([ex({ valorCent: 33900 }), ex({ status: 'previsto', valorCent: 1 }), ex({ vencimento: '2031-09-10', valorCent: 2 }), ex({ contaId: CC, valorCent: 3 })], C, V)).toBe(33900);
    expect([totalDoPortador(ls, '1234'), totalDoPortador(ls, '5678')]).toEqual([20000, 5000]);
  });
});

import { loteDaFatura } from './situacaoDaFatura';
import { itensDoLote } from './gravarDaFatura';
describe('CARTAO-FATURA-06 — o lote do Aplicar (antes × depois)', () => {
  it('L1 (lote 119510) trocar conta e PAGAR = um mover com "pagar"; trocar cartão com venc. = um mover; só pagar = o gesto "pagar"; cada item com o final', () => {
    const a = ln(ex({ id: 'cc', contaId: CC, status: 'programado', atualizadoEm: 't' }), 'mover');
    const b = ln(ex({ id: 'ou', contaId: OUTRO, vencimento: '2031-10-16', atualizadoEm: 't' }), 'mover');
    const c = ln(ex({ id: 'pv', status: 'previsto', atualizadoEm: 't' }));
    const l = loteDaFatura([a, b, c], C, V, nome);
    expect(l.vao.map((x) => [x.lancamentoId, x.campo, x.hoje, x.fica])).toEqual([
      ['cc', 'conta', 'Conta Exemplo C/C', 'Cartão Exemplo'], ['ou', 'conta', 'Cartão Outro', 'Cartão Exemplo'], ['ou', 'vencimento', '16/10/2031', '10/10/2031']]);
    expect(l.soPagar).toEqual([a.linha.ordem, c.linha.ordem]);
    expect(itensDoLote(l, [a, b, c]).itens.map((i) => [i.lancamento_id, i.gesto, i.pagar ?? false, i.final])).toEqual([
      ['cc', 'mover', true, '1234'], ['ou', 'mover', false, '1234'], ['pv', 'pagar', false, '1234']]);
  });
  it('L2 a diferença de valor acima de 10% não entra (confira)', () => {
    const l = loteDaFatura([ln(ex({ valorCent: 5000, atualizadoEm: 't' }), 'ajustar')], C, V, nome);
    expect([l.vao.length, l.confira.length]).toEqual([0, 1]);
  });
});

import { duplicataProvavel } from './situacaoDaFatura';
describe('LANC-DUPLICATA-01 — o provavelmente o mesmo em outra conta', () => {
  it('D1 mesma NF e mesmo valor em outra conta = duplicata; usado por outra linha, conciliado ou outro valor = não', () => {
    const noCartao = ex({ id: 'k', nf: '435182', descricao: 'verificar NF', competencia: '2031-09-23' });
    const naCC = ex({ id: 'cc', contaId: CC, nf: '000.435.182', descricao: 'Cardan da bomba', competencia: '2031-09-23', status: 'programado' });
    const x = ln(noCartao);
    expect(duplicataProvavel(x, [noCartao, naCC], new Set())?.id).toBe('cc');
    expect(duplicataProvavel(x, [noCartao, naCC], new Set(['cc']))).toBeNull();
    expect(duplicataProvavel(x, [noCartao, { ...naCC, status: 'conciliado' }], new Set())).toBeNull();
    expect(duplicataProvavel(x, [noCartao, { ...naCC, valorCent: 10001 }], new Set())).toBeNull();
    /* outra conta, mesmo valor, sem nada em comum e longe = não */
    expect(duplicataProvavel(x, [noCartao, { ...naCC, nf: null, descricao: 'outra coisa', competencia: '2031-05-01' }], new Set())).toBeNull();
  });
});
