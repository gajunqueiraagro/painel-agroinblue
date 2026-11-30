/** Chat 29/11 11:03 — a confirmação alinhada e a NOTA PARCELADA, com o caso REAL do NJ (NF 763.360 Alta Genetics 2.808,00 × parcela 351,00 1/8). */
import { describe, expect, it } from 'vitest';
import { linhasDaConfirmacao, notaDoParcelamento, type AlvoDaConfirmacao } from './confirmacaoDaCaixa';

const LIDO = { arquivo: 'NF 763360.pdf', valor: 2808, vencimento: '2026-12-28', documento: '00771945000107', nome: 'ALTA GENETICS DO BRASIL', numeroDoc: '763360' };
const PARCELA: AlvoDaConfirmacao = { id: '386a6183', descricao: 'Semen 2364 da cris kriz … 1/8', fornecedor: 'Alta Genetics', documento: '00771945000107', valor: 351,
  vencimento: '2026-12-28', pagamento: null, status: 'programado', conta: 'BB', fazenda: 'Faz. Pureza', documentos: ['NF 000.763.360 · 2 arquivos'],
  parcelamento: { k: 1, n: 8, soma: 2808, ids: ['386a6183', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8'] } };

describe('confirmação alinhada (11:03)', () => {
  it('C1 as linhas na ORDEM fixa, uma tabela: Documento · Emitente · Vencimento · Valor · Parcela · Fazenda · Status · Descrição', () => {
    expect(linhasDaConfirmacao(LIDO, null, [PARCELA]).map((l) => l.campo))
      .toEqual(['Documento / nº', 'Emitente / Fornecedor', 'Vencimento', 'Valor', 'Parcela', 'Fazenda', 'Status', 'Descrição']);
  });
  it('C2 nota parcelada: 2.808,00 = 8 × 351,00 → parcela ✓ e valor ✓ (nunca "difere 87,5%"); o nº e o CNPJ batem', () => {
    expect(notaDoParcelamento(LIDO, PARCELA)).toBe(true);
    const m = Object.fromEntries(linhasDaConfirmacao(LIDO, null, [PARCELA]).map((l) => [l.campo, l.sistema[0]]));
    expect(m['Valor']).toMatchObject({ texto: '351,00 (parcela)', marca: 'ok', titulo: 'NF total 2.808,00 = 8 × 351,00' });
    expect(m['Parcela']).toMatchObject({ texto: '1/8 · NF = 8 × 351,00', marca: 'ok' });
    expect(m['Documento / nº'].marca).toBe('ok');
    expect(m['Emitente / Fornecedor'].marca).toBe('ok');
    expect(m['Vencimento'].marca).toBe('ok');
  });
  it('C3 nem o total nem a parcela batem → o valor DIFERE (mutação: a nota de 3.000 não é do parcelamento)', () => {
    const outro = { ...LIDO, valor: 3000 };
    expect(notaDoParcelamento(outro, PARCELA)).toBe(false);
    const v = linhasDaConfirmacao(outro, null, [PARCELA]).find((l) => l.campo === 'Valor');
    expect(v?.sistema[0]).toMatchObject({ texto: '351,00', marca: 'difere' });
  });
  it('C4 sem parcelamento: sem a linha Parcela; o CNPJ não lido não marca "difere"', () => {
    const avista = { ...PARCELA, parcelamento: null, valor: 2808 };
    const ls = linhasDaConfirmacao({ ...LIDO, documento: null, nome: null }, null, [avista]);
    expect(ls.map((l) => l.campo)).not.toContain('Parcela');
    expect(ls.find((l) => l.campo === 'Emitente / Fornecedor')?.sistema[0]).toMatchObject({ marca: null, titulo: 'fornecedor não lido no documento' });
    expect(ls.find((l) => l.campo === 'Valor')?.sistema[0].marca).toBe('ok');
  });
});
