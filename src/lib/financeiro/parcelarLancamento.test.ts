/**
 * PARCELAR-PAGO-02 (Chat 04/12 08:37) — as regras puras do Parcelar de um lançamento PAGO. Dado SINTÉTICO.
 *   R1 a trava: só o status mudado e não salvo (realizado e conciliado parcelam) · R2 o pagamento que a 1/N leva (status, nunca a mera data)
 *   R3 a grade "igual todo mês" com a 1ª paga (o resto igual, o centavo na última; resto pequeno = vazio) · R4 o motivo da 1ª paga
 */
import { describe, it, expect, vi } from 'vitest';

vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: vi.fn(), rpc: vi.fn() } }));

import { centavosDoGravado, gradeComAPrimeiraPaga, motivoDaPrimeiraPaga, pagamentoDoParcelar, travaDoParcelar } from './parcelarLancamento';

describe('PARCELAR-PAGO-02 — regras puras', () => {
  it('R1 a trava: realizado/conciliado livres; status do formulário ≠ gravado trava', () => {
    expect(travaDoParcelar({ status: 'realizado', dataPagamento: '2026-07-16', conciliadoEm: null })).toBeNull();
    expect(travaDoParcelar({ status: 'conciliado', dataPagamento: '2026-07-16', conciliadoEm: '2026-07-20T10:00:00Z', statusDaTela: 'conciliado' })).toBeNull();
    expect(travaDoParcelar({ status: 'realizado', dataPagamento: '2026-07-16', conciliadoEm: null, statusDaTela: 'programado' })).toMatch(/^O status mudou na aba Geral e não foi salvo/);
  });
  it('R2 o pagamento: realizado e conciliado (a data do extrato quando falta a de pagamento); programado com data = em aberto', () => {
    expect(pagamentoDoParcelar({ status: 'realizado', dataPagamento: '2026-07-16', conciliadoEm: null, valorCent: 49763 })).toEqual({ em: '2026-07-16', valorCent: 49763, conciliado: false });
    expect(pagamentoDoParcelar({ status: 'conciliado', dataPagamento: null, conciliadoEm: '2026-07-20T10:00:00Z', valorCent: 100 })).toEqual({ em: '2026-07-20', valorCent: 100, conciliado: true });
    expect(pagamentoDoParcelar({ status: 'programado', dataPagamento: '2026-09-10', conciliadoEm: null, valorCent: 100 })).toBeNull();
    expect(centavosDoGravado('-497.63')).toBe(49763);
    expect(centavosDoGravado(null)).toBe(0);
  });
  it('R3 a grade com a 1ª paga: o resto igual, o centavo que sobra na última; resto menor que 1 centavo por parcela = vazio', () => {
    const plano = ['2026-07-16', '2026-08-16', '2026-09-16'].map((vencimento) => ({ vencimento, valorCent: 0 }));
    expect(gradeComAPrimeiraPaga(plano, 100001, 50000).map((x) => x.valorCent)).toEqual([50000, 25000, 25001]);
    expect(gradeComAPrimeiraPaga(plano, 100001, 50000).map((x) => x.vencimento)).toEqual(['2026-07-16', '2026-08-16', '2026-09-16']);
    expect(gradeComAPrimeiraPaga(plano, 50001, 50000)).toEqual([]);
    expect(gradeComAPrimeiraPaga(plano, 50002, 50000).map((x) => x.valorCent)).toEqual([50000, 1, 1]);
  });
  it('R4 o motivo: Valor sem o resto · 1ª diferente do pago (conciliado diz "conciliado") · certo = nulo', () => {
    const pago = { em: '2026-07-16', valorCent: 49763, conciliado: false };
    expect(motivoDaPrimeiraPaga([{ valorCent: 49763 }, { valorCent: 0 }], 49763, pago))
      .toBe('A 1ª parcela é o pagamento de 16/07/2026 (R$ 497,63) e segue realizada: ponha no Valor o total da compra para repartir o resto nas demais.');
    expect(motivoDaPrimeiraPaga([{ valorCent: 50000 }, { valorCent: 49526 }], 99526, { ...pago, conciliado: true }))
      .toBe('A 1ª parcela é o pagamento conciliado de 16/07/2026 (R$ 497,63): fica com R$ 497,63 (o valor pago não muda).');
    expect(motivoDaPrimeiraPaga([{ valorCent: 49763 }, { valorCent: 49763 }], 99526, pago)).toBeNull();
  });
});
