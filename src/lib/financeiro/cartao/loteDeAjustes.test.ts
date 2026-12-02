/** CARTAO-FATURA-04 — o "Aplicar os N ajustes": só o que é seguro; acima de 10% e o "confira" ficam de fora (dado SINTÉTICO) */
import { describe, expect, it } from 'vitest';
import type { LinhaDoGrupo } from './gruposDaFatura';
import type { LancamentoNoCartao } from './linhasDaFatura';
import { loteDeAjustes } from './situacaoDaFatura';

const C = 'cartao-a'; const V = '2026-10-16';
const ex = (x: Partial<LancamentoNoCartao>): LancamentoNoCartao => ({ id: 'e', contaId: C, vencimento: V, competencia: null, valorCent: 10000, descricao: 'x',
  fornecedor: null, parcela: null, status: 'programado', ...x });
let o = 0;
const aj = (valorFatura: number, e: LancamentoNoCartao, oQueFaz = 'parcela 1/6 · ajustar?'): LinhaDoGrupo => ({ grupo: 'diferenca', gesto: 'ajustar',
  linha: { ordem: ++o, secao: 'Compras', dataCompra: '2026-09-01', descricao: 'LOJA', pais: 'BR', valorCent: valorFatura, parcela: { k: 1, n: 6 }, exterior: null,
    tipo: 'compra', titular: null, finalCartao: null }, existente: e, sugestao: null, contaSugerida: '—', oQueFaz });

describe('CARTAO-FATURA-04 — o lote de ajustes', () => {
  it('L1 o venc. (só ele) entra; o valor com Δ ≤ 10% entra; o de 58% (a Bel do caso real) vai como confira', () => {
    const l = loteDeAjustes([aj(8900, ex({ id: 'cap', valorCent: 8900, vencimento: '2026-10-06' })), aj(11000, ex({ id: 'dez', valorCent: 10000 })),
      aj(70826, ex({ id: 'bel', valorCent: 44825 }))], C, V);
    expect(l.vao.map((a) => [a.lancamentoId, a.campo, a.hoje, a.fica])).toEqual([['cap', 'vencimento', '06/10/2026', '16/10/2026'], ['dez', 'valor', '100,00', '110,00']]);
    expect(l.confira).toEqual([{ ordem: 3, porque: 'diferença de 260,01 (37% do valor) — acima de 10%, confira' }]);
  });
  it('L2 10% exato entra; 10% + 1 centavo não', () => {
    expect(loteDeAjustes([aj(10000, ex({ valorCent: 9000 }))], C, V).vao).toHaveLength(1);
    expect(loteDeAjustes([aj(10000, ex({ valorCent: 8999 }))], C, V).vao).toHaveLength(0);
  });
  it('L3 outra conta, "já paga" e favorecido diferente nunca entram no lote', () => {
    const l = loteDeAjustes([aj(100, ex({ contaId: 'outro', valorCent: 100, vencimento: '2026-10-06' })),
      aj(100, ex({ valorCent: 100, vencimento: '2026-09-16' }), 'parcela 1/6 · já paga na fatura de venc. 2026-09-16 — confira · ajustar?'),
      aj(100, ex({ valorCent: 100, vencimento: '2026-10-20' }))], C, V, (x) => (x.existente?.vencimento === '2026-10-20' ? ['favorecido diferente — confira'] : []));
    expect(l.vao).toEqual([]);
    expect(l.confira.map((c) => c.porque)).toEqual(['está em outra conta', 'já paga na fatura de venc. 2026-09-16 — confira', 'favorecido diferente — confira']);
  });
});
