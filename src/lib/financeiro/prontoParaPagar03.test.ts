/**
 * FIN-PRONTO-PAGAR-03 (Gabriel 01/12 17:28; lote 117660) — os códigos novos na lib única e na V3; o ponto do Resumo pela resposta do banco.
 *   P1 G3 'falta_nota_ou_recibo': "falta nota ou recibo", botão "Anexar NF ou recibo", aceita "Sem NF…", é documento (o clipe âmbar)
 *   P2 G2 'pronto_guia': verde, "pronto para pagar", o pagamento "guia anexada"
 *   P3 a V3 conhece os dois (nunca "—")
 *   P4 o ponto do Resumo (G1): a linha da `fn_pronto_para_pagar_estado` → cor + dica; código desconhecido ou sem cor = sem ponto
 */
import { describe, expect, it } from 'vitest';
import { acoesDoPronto, dicaDoPronto, ehPronto, faltaDocumento, fraseDoPronto, itensDoPronto, oQueFalta, partesDoPronto } from './prontoParaPagar';
import { textoDoPronto } from './aprovacaoV3';
import { prontoDaResposta } from '@/hooks/useProntoDoLancamento';

describe('FIN-PRONTO-PAGAR-03', () => {
  it('P1 G3: falta nota ou recibo', () => {
    expect(partesDoPronto('falta_chave+falta_nota_ou_recibo')).toEqual(['falta_chave', 'falta_nota_ou_recibo']);
    expect(oQueFalta('falta_nota_ou_recibo')).toBe('falta NF ou recibo');  /* PAGAR-O-QUE-FALTA-01 D1: "NF" (era "nota") */
    expect(oQueFalta('falta_chave+falta_nota_ou_recibo')).toBe('falta NF ou recibo e chave Pix');  /* D1: a chave Pix é "coisa" */
    expect(faltaDocumento('falta_nota_ou_recibo')).toBe(true);
    expect(acoesDoPronto('falta_nota_ou_recibo').map(a => a.rotulo)).toEqual(['Anexar NF ou recibo', 'Sem NF…']);
  });
  it('P2 G2: a guia anexada é o meio', () => {
    expect(partesDoPronto('pronto_guia')).toEqual(['pronto_guia']);
    expect(ehPronto('pronto_guia')).toBe(true);
    expect(dicaDoPronto('pronto_guia', 'verde', '2026-12-18', '2026-12-01')).toBe('pronto para pagar');
    expect(fraseDoPronto('pronto_guia', 'Pix')).toContain('guia anexada');
    expect(itensDoPronto('pronto_guia', null)[0]).toEqual({ ok: true, rotulo: 'Pagamento', detalhe: 'guia anexada' });
  });
  it('P3 a V3 conhece os dois', () => {
    expect(textoDoPronto('falta_nota_ou_recibo')).toBe('falta NF ou recibo');
    expect(textoDoPronto('falta_boleto+falta_nota_ou_recibo')).toBe('falta NF ou recibo · falta boleto');
    expect(textoDoPronto('pronto_guia')).toBe('pronto ✓');
  });
  it('P4 o ponto do Resumo pela resposta do banco', () => {
    expect(prontoDaResposta({ pronto_pagar: 'pronto_guia', pronto_cor: 'verde' }, '2026-12-18', '2026-12-01')).toEqual({ cor: 'verde', dica: 'pronto para pagar' });
    expect(prontoDaResposta({ pronto_pagar: 'falta_nota_ou_recibo', pronto_cor: 'vermelho' }, '2026-12-02', '2026-12-01'))
      .toEqual({ cor: 'vermelho', dica: 'vence amanhã · falta NF ou recibo' });
    expect(prontoDaResposta({ pronto_pagar: 'codigo_novo', pronto_cor: 'verde' }, null, '2026-12-01')).toBeNull();
    expect(prontoDaResposta({ pronto_pagar: 'pronto_boleto', pronto_cor: null }, null, '2026-12-01')).toBeNull();
    expect(prontoDaResposta(null, null, '2026-12-01')).toBeNull();
  });
});
