/** JOÃO-RODRIGO (Chat 30/11 09:20) — o aviso de remessa de entrega futura. */
import { describe, expect, it } from 'vitest';
import { ehRemessaDeEntregaFutura, fraseDaRemessa } from './remessaEntregaFutura';

describe('JOÃO-RODRIGO (Chat 30/11 09:20) — o simples faturamento nunca é "remessa"', () => {
  it('R-F1 CFOP 5922/6922 com "ENTREGA FUTURA" na natureza: sem o aviso de remessa; a 5116 segue com ele', () => {
    expect(ehRemessaDeEntregaFutura({ naturezaOperacao: 'SIMPLES FATURAMENTO DECORRENTE DE VENDA PARA ENTREGA FUTURA', cfops: ['5922'] })).toBe(false);
    expect(fraseDaRemessa({ naturezaOperacao: 'VENDA P/ ENTREGA FUTURA', cfops: ['6922'], informacoesComplementares: null })).toBeNull();
    expect(ehRemessaDeEntregaFutura({ naturezaOperacao: 'SIMPLES FATURAMENTO ENTREGA FUTURA', cfops: [] })).toBe(false);
    expect(ehRemessaDeEntregaFutura({ naturezaOperacao: 'REMESSA DE ENTREGA FUTURA', cfops: ['5116'] })).toBe(true);
  });
});
