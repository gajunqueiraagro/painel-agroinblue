/** Chat 30/11 07:37 — o caso REAL do NJ: a NF 763.364 Alta Genetics (1.652,00 = 5 × 330,40) e as 5 parcelas da compra; a NF só no
 *  documento da 1/5. O nº da NF da COMPRA confere (#) e a nota inteira se compara com a SOMA das parcelas — nunca "valor difere". */
import { describe, expect, it } from 'vitest';
import { avaliar, motivosDoCandidato, notaDaCompraInteira, ordenarCandidatos, type LancamentoParaVincular, type LidoParaVincular } from './vincularDaCaixa';

const NF: LidoParaVincular = { valor: 1652, vencimento: '2026-12-28', documento: '00771945000107', nome: 'ALTA GENETICS DO BRASIL LTDA', numeroDoc: '763364' };
const VENC = ['2026-12-28', '2027-01-27', '2027-02-26', '2027-03-28', '2027-04-27'];
const COMPRA: LancamentoParaVincular[] = VENC.map((v, i) => ({ id: `p${i + 1}`, descricao: `Semen grafite ${i + 1}/5`, fornecedor: 'Alta Genetics', documento: '00771945000107',
  valor: 330.4, vencimento: v, pagamento: null, status: 'programado', conta: 'BB', competencia: '2026-11-28', financiamentoId: 'cd2e', nf: '763.364',
  parcela: { k: i + 1, n: 5, soma: 1652 } }));
const OUTRO: LancamentoParaVincular = { id: 'o', descricao: 'Semen outro', fornecedor: 'Alta Genetics', documento: '00771945000107', valor: 351, vencimento: '2026-12-28',
  pagamento: null, status: 'programado', conta: 'BB', nf: '763.360', parcela: { k: 1, n: 8, soma: 2808 } };

describe('vincular — a NF da compra e a nota inteira (NF 763.364)', () => {
  it('C1 as 5 parcelas da compra vão para Mais prováveis (o nº confere), a 1/5 (venc 28/12) primeiro; a compra de outra NF não', () => {
    const o = ordenarCandidatos(NF, [OUTRO, ...COMPRA], null, '2026-11-30');
    expect(o.maisProvaveis.map((c) => c.id)).toEqual(['p1', 'p2', 'p3', 'p4', 'p5']);
    expect(o.outros.map((c) => c.id)).toContain('o');
  });
  it('C2 a nota inteira = 5 × 330,40: valor exato (Δ 0) e o ícone da parcela verde; sem a compra, o Δ seria −1.321,60', () => {
    const c = avaliar(NF, COMPRA[0]);
    expect(c.difValor).toBe(0);
    expect(c.porque).toContain('NF = 5 × 330,40');
    expect(motivosDoCandidato(c, NF).find((m) => m.chave === 'parcela')).toMatchObject({ tom: 'bate', frase: 'parcela 1/5 · NF = 5 × 330,40' });
    expect(avaliar(NF, { ...COMPRA[0], parcela: null }).difValor).toBe(-1321.6);
    expect(notaDaCompraInteira({ valor: 1652 }, { parcela: { k: 1, n: 5, soma: 1651.99 } })).toBe(true);
    expect(notaDaCompraInteira({ valor: 330.4 }, COMPRA[0])).toBe(false);
  });
});
