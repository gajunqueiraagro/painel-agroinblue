import { describe, it, expect } from 'vitest';
import { fraseDaCompra, linhasComAPrevia, rotuloDoValor, statusNoCartao, valorEmTodas } from '@/lib/financiamentos/valorDaParcela';
import { fraseDoRedistribuir, mudarQuantidade, porNaUltimaCabe, redistribuirIgual, type ParcelaLivre } from '@/lib/financiamentos/parcelasLivres';
import { lerSituacaoDoContrato } from '@/lib/financiamentos/situacaoDoContrato';
import { linhasDoContrato } from '@/lib/financeiro/parcelasNoPagamento';

/* SINTÉTICO, no formato do caso Belpremium (6 × 708,26 = 4.249,56; a 1 paga) — a resposta da fn_financiamento_situacao */
const parc = (numero: number, situacao: string) => ({
  id: `p${numero}`, numero, data_vencimento: `2026-${String(numero + 9).padStart(2, '0')}-16`.replace('2026-13', '2027-01').replace('2026-14', '2027-02').replace('2026-15', '2027-03'),
  valor_principal: 708.26, valor_juros: 0, valor_total: 708.26, situacao, pago_em: situacao === 'paga' ? '2026-10-16' : null,
  valor_pago: situacao === 'paga' ? 708.26 : 0, lancamento_id: `l${numero}`, lancamento_juros_id: null, fonte: 'lancamento', diverge: false,
});
const SIT = lerSituacaoDoContrato({
  parcelas: [parc(1, 'paga'), parc(2, 'vencida'), parc(3, 'pendente'), parc(4, 'pendente'), parc(5, 'pendente'), parc(6, 'pendente')],
  cartoes: { valor_contrato: 4249.56, pago: 708.26, a_vencer: 2833.04, vencido: 708.26, adiado: 0, adiado_qtde: 0, pagas: 1, parcelas: 6,
    juros_previstos: 0, soma_principal: 4249.56, soma_total: 4249.56, divergentes: 0 },
});
if (!SIT) throw new Error('a situação sintética não leu');

describe('PARCELA-LEVAR-ALTERACAO-01 (Chat 02/12 08:16) — o valor da parcela', () => {
  it('(1) o rótulo diz que é a parcela, e a compra aparece', () => {
    expect(rotuloDoValor({ numero: 1, total: 6 })).toBe('Valor da parcela 1/6 *');
    expect(rotuloDoValor(null)).toBe('Valor (R$) *');
    expect(fraseDaCompra(424956, 6)).toBe('compra: R$ 4.249,56 em 6×');
  });
  it('(3) todas as NÃO pagas com o valor do modal; a paga fica; o vencimento só nesta', () => {
    const t = valorEmTodas(SIT, 'l2', 260.01, '2026-11-20');
    expect(t?.lista.map((x) => x.valor)).toEqual([708.26, 260.01, 260.01, 260.01, 260.01, 260.01]);
    expect(t?.lista[1].data_vencimento).toBe('2026-11-20');
    expect(t?.lista[2].data_vencimento).toBe('2026-12-16');
    expect(t?.totalDepoisCent).toBe(70826 + 5 * 26001);
    expect(t?.outrasMudam).toBe(4);
    expect(valorEmTodas(SIT, 'l1', 260.01, null)).toBeNull();   // a paga não abre a opção
  });
  it('(2) a prévia na tabela: só a linha que muda vem marcada, com o valor novo', () => {
    const lista = SIT.parcelas.map((p) => ({ id: p.id, data_vencimento: p.dataVencimento, valor: p.id === 'p3' ? 1560.06 : p.valorTotal }));
    const l = linhasComAPrevia(SIT, linhasDoContrato(SIT), lista);
    expect(l.filter((x) => x.muda).map((x) => [x.numero, x.valorCent])).toEqual([[3, 156006]]);
  });
  it('(4) no cartão a parcela não vence: "na fatura de dd/mm" / "paga na fatura"; fora do cartão, o de sempre', () => {
    expect(statusNoCartao({ situacao: 'vencida', vencimento: '2026-10-16' }, true)?.rotulo).toBe('na fatura de 16/10');
    expect(statusNoCartao({ situacao: 'pendente', vencimento: '2026-11-16' }, true)?.rotulo).toBe('na fatura de 16/11');
    expect(statusNoCartao({ situacao: 'paga', vencimento: '2026-10-16' }, true)?.rotulo).toBe('paga na fatura');
    expect(statusNoCartao({ situacao: 'vencida', vencimento: '2026-10-16' }, false)).toBeNull();
  });
});

const livre = (i: number, valorCent: number, paga = false): ParcelaLivre => ({
  chave: `k${i}`, vencimento: `2026-${String(i + 9).padStart(2, '0')}-16`, valorCent, origem: 'gravada', era: { vencimento: '', valorCent }, ...(paga ? { paga: { em: null } } : {}),
});
const GRADE = [1, 2, 3, 4, 5, 6].map((i) => livre(i, 70826));

describe('PARCELA-LEVAR-ALTERACAO-01 (Chat 02/12 08:18) — Editar compra parcelada: redistribuir', () => {
  it('total 1.560,06 em 6: 6 × 260,01 (o centavo na última quando há)', () => {
    expect(redistribuirIgual(GRADE, 156006)?.map((p) => p.valorCent)).toEqual([26001, 26001, 26001, 26001, 26001, 26001]);
    expect(fraseDoRedistribuir(GRADE, 156006)).toBe('Redistribuir igual: 6 × 260,01');
    expect(redistribuirIgual(GRADE, 100000)?.map((p) => p.valorCent)).toEqual([16666, 16666, 16666, 16666, 16666, 16670]);
  });
  it('a paga fica; as abertas dividem o que falta; vencimentos ficam', () => {
    const g = [livre(1, 70826, true), ...GRADE.slice(1)];
    const r = redistribuirIgual(g, 70826 + 5 * 26001);
    expect(r?.map((p) => p.valorCent)).toEqual([70826, 26001, 26001, 26001, 26001, 26001]);
    expect(r?.map((p) => p.vencimento)).toEqual(g.map((p) => p.vencimento));
    expect(redistribuirIgual(g, 70000)).toBeNull();   // menos que a paga: nada a dividir
  });
  it('"Pôr na última" só para centavos (≤ R$ 1,00), nunca a diferença grande', () => {
    expect(porNaUltimaCabe(1)).toBe(true);
    expect(porNaUltimaCabe(-100)).toBe(true);
    expect(porNaUltimaCabe(101)).toBe(false);
    expect(porNaUltimaCabe(-268950)).toBe(false);
    expect(porNaUltimaCabe(0)).toBe(false);
  });
  it('o Nº de parcelas da lista: acrescenta sem vencimento ou tira do fim as não pagas, e redistribui', () => {
    let n = 0;
    const mais = mudarQuantidade(GRADE, 8, 156006, () => `nova${(n += 1)}`);
    expect(mais?.length).toBe(8);
    expect(mais?.slice(6).map((p) => p.vencimento)).toEqual(['', '']);
    expect(mais?.reduce((s, p) => s + p.valorCent, 0)).toBe(156006);
    const menos = mudarQuantidade(GRADE, 3, 156006);
    expect(menos?.map((p) => p.chave)).toEqual(['k1', 'k2', 'k3']);
    expect(menos?.map((p) => p.valorCent)).toEqual([52002, 52002, 52002]);
    expect(mudarQuantidade([livre(1, 70826, true), livre(2, 70826, true)], 1, 141652)).toBeNull();   // menos que as pagas
    expect(mudarQuantidade(GRADE, 0, 156006)).toBeNull();
  });
});
