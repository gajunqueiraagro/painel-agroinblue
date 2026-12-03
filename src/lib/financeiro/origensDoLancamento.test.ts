/**
 * VENC-ESTIMADO-FATURA-01 — o que o NOVO lançamento marca como 'estimado' (D1–D3 do Gabriel 03/12 07:14). Dados SINTÉTICOS.
 *   O1 a fatura que o sistema pôs + a conta sugerida → as duas 'estimado' · O2 o operador digitou o vencimento / trocou a conta → nada
 *   O3 o Editar nunca marca · O4 sem sugestão de conta → só o vencimento
 */
import { describe, it, expect } from 'vitest';
import { origensDoNovo, ROTULO_VENC_ESTIMADO, TITULO_VENC_ESTIMADO } from './origensDoLancamento';

describe('origensDoNovo', () => {
  it('O1 a fatura posta pelo sistema e a conta sugerida → vencimento e conta "estimado"', () => {
    expect(origensDoNovo({ isEdit: false, vencimentoPelaFatura: true, contaSugeridaId: 'bb-visa', contaId: 'bb-visa' }))
      .toEqual({ vencimento_origem: 'estimado', conta_origem: 'estimado' });
  });
  it('O2 o operador digitou o vencimento e trocou a conta → nenhuma chave (o gatilho decide)', () => {
    expect(origensDoNovo({ isEdit: false, vencimentoPelaFatura: false, contaSugeridaId: 'bb-visa', contaId: 'sicredi' })).toEqual({});
  });
  it('O3 o Editar nunca marca', () => {
    expect(origensDoNovo({ isEdit: true, vencimentoPelaFatura: true, contaSugeridaId: 'bb-visa', contaId: 'bb-visa' })).toEqual({});
  });
  it('O4 sem sugestão de conta → só o vencimento', () => {
    expect(origensDoNovo({ isEdit: false, vencimentoPelaFatura: true, contaSugeridaId: null, contaId: 'elo' })).toEqual({ vencimento_origem: 'estimado' });
  });
  it('o rótulo diz que é estimado (a fatura vai no title: o rótulo inteiro não cabia)', () => {
    expect(ROTULO_VENC_ESTIMADO).toBe('Venc. * · estimado ⓘ'); expect(TITULO_VENC_ESTIMADO).toMatch(/^Estimado pela fatura do cartão/);
  });
});
