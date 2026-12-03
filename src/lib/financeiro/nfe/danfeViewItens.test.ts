/**
 * LEITOR-DANFE-VIEW-ITENS-01 (Gabriel 03/12 10:57, NF 53.463 Jere/Vera, no ar f27f6b54: valor lido, 0 itens e a descrição vazia) — o
 * "DANFE View" escreve o cabeçalho da tabela dos itens em DUAS linhas a 7,1pt uma da outra ("VALOR" / "UNIT", "VALOR" / "TOTAL",
 * "B.CÁLC" / "ICMS"). Com o teto de 7pt a 2a linha saía, a coluna do total não existia e a nota vinha sem itens. SINTÉTICO: o DANFE
 * sintético da casa com o cabeçalho partido como o do DANFE View (o PDF do cliente nunca entra no repo).
 */
import { describe, expect, it } from 'vitest';
import { notaDoDanfe, type ItemDoDanfe } from './danfe';
import { PAGINAS_DANFE_SINTETICO } from './__fixtures__/danfeSintetico';
import { descricaoCurtaDoItem } from './proporLancamento';

const Y_CAB = 249.37;
/** o cabeçalho sobe para a 1a linha (255,0) e "V.UNIT." / "V.TOTAL" viram "VALOR" + "UNIT"/"TOTAL" na 2a linha, 7,1pt abaixo */
function comoDanfeView(paginas: ItemDoDanfe[][]): ItemDoDanfe[][] {
  const L1 = 255.0; const L2 = L1 - 7.1;
  return paginas.map((p) => p.flatMap((it): ItemDoDanfe[] => {
    if (Math.abs(it.y - Y_CAB) > 0.01) return [it];
    if (it.str === 'V.UNIT.' || it.str === 'V.TOTAL') {
      const baixo = it.str === 'V.UNIT.' ? 'UNIT' : 'TOTAL';
      return [{ ...it, str: 'VALOR', y: L1 }, { ...it, str: baixo, y: L2 }];
    }
    return [{ ...it, y: L1 }];
  }));
}

describe('LEITOR-DANFE-VIEW-ITENS-01 — o cabeçalho dos itens em duas linhas (DANFE View)', () => {
  const antes = notaDoDanfe(PAGINAS_DANFE_SINTETICO);
  const view = notaDoDanfe(comoDanfeView(PAGINAS_DANFE_SINTETICO));
  it('V1 os itens saem IGUAIS aos do layout de uma linha (descrição, quantidade, unitário, total e as colunas fiscais)', () => {
    expect(antes.ok && view.ok).toBe(true);
    if (antes.ok !== true || view.ok !== true) return;
    expect(antes.nota.itens.length).toBeGreaterThan(0);
    expect(view.nota.itens.map((i) => [i.descricao, i.quantidade, i.unitarioCent, i.valorCent, i.fiscal?.ncm, i.fiscal?.cfop, i.fiscal?.cst]))
      .toEqual(antes.nota.itens.map((i) => [i.descricao, i.quantidade, i.unitarioCent, i.valorCent, i.fiscal?.ncm, i.fiscal?.cfop, i.fiscal?.cst]));
  });
  it('V2 a descrição do lançamento nasce do item ("<1o item> · N itens"), nunca vazia', () => {
    if (view.ok !== true) throw new Error('não leu');
    const d = descricaoCurtaDoItem(view.nota);
    expect(d).not.toBe('');
    expect(d).toBe(descricaoCurtaDoItem(antes.ok ? antes.nota : view.nota));
  });
});
