/* FIN-EXPORT-PDF-02 v2 — as regras puras do PDF dos lançamentos (o desenho se confere no PDF gerado pela bancada) */
import { describe, it, expect } from 'vitest';
import { comSinal, contagemDasFaltas, dataCurta, porMes, saidasPorSubcentro, type LinhaDoPdf } from '@/lib/financeiro/pdfLancamentos';

const l = (o: Partial<LinhaDoPdf>): LinhaDoPdf => ({ comp: '2026-11-01', venc: '2026-11-20', pgto: null, descricao: 'x', fornecedor: '', subcentro: 'S',
  conta: '', contaNome: '', faz: '', valor: -10, doc: '', forma: 'Bol', cor: null, falta: null, status: 'programado', ...o });

describe('FIN-EXPORT-PDF-02 v2 — o PDF dos lançamentos', () => {
  it('o sinal é ASCII (o "−" não existe na Helvetica do jsPDF) e a data dd/mm/aa', () => {
    expect(comSinal(-1234.5)).toBe('-1.234,50');
    expect(comSinal(10)).toBe('+10,00');
    expect(dataCurta('2026-11-20')).toBe('20/11/26');
    expect(dataCurta(null)).toBe('—');
  });
  it('o que falta, contado por tipo, no singular e no plural', () => {
    expect(contagemDasFaltas([l({ falta: 'falta_boleto' })])).toBe('falta 1 boleto');
    expect(contagemDasFaltas([l({ falta: 'falta_holerite' }), l({ falta: 'falta_holerite' }), l({ falta: 'falta_boleto' })])).toBe('faltam 2 holerites · 1 boleto');
    expect(contagemDasFaltas([l({})])).toBe('nada faltando');
  });
  it('entradas × saídas por mês da data escolhida; as saídas por subcentro, as 8 maiores + "outros"', () => {
    const ls = [l({ venc: '2026-09-01', valor: -5 }), l({ venc: '2026-11-02', valor: 7 }), l({ venc: '2026-11-03', valor: -3 })];
    expect(porMes(ls, 'venc')).toEqual([{ mes: 'set/2026', ent: 0, sai: 5 }, { mes: 'nov/2026', ent: 7, sai: 3 }]);
    const muitos = Array.from({ length: 10 }, (_, i) => l({ subcentro: `S${i}`, valor: -(i + 1) }));
    const s = saidasPorSubcentro(muitos);
    expect(s).toHaveLength(9);
    expect(s[0]).toEqual({ nome: 'S9', valor: 10 });
    expect(s[8]).toEqual({ nome: 'outros (2)', valor: 3 });
  });
});

import { corDoValor, prontoEFaltando } from '@/lib/financeiro/pdfLancamentos';
describe('FIN-EXPORT-PDF-02 v3 (Chat 03/12 12:00)', () => {
  it('a REGRA DE COR: negativo vermelho, positivo/zero verde (linhas, subtotais e total usam a mesma)', () => {
    expect(corDoValor(-0.01)).toEqual([192, 38, 38]);
    expect(corDoValor(10)).toEqual([22, 128, 61]);
  });
  it('Pronto × Faltando em R$ e quantidade (só saídas): pronto = ponto verde sem falta; faltando = com falta, por tipo', () => {
    const r = prontoEFaltando([l({ valor: -100, cor: 'verde' }), l({ valor: -50, cor: 'vermelho', falta: 'falta_boleto' }),
      l({ valor: -30, cor: 'ambar', falta: 'falta_boleto' }), l({ valor: -20, cor: 'vermelho', falta: 'falta_forma' }), l({ valor: 40, cor: 'verde' })]);
    expect(r.pronto).toEqual({ valor: 100, n: 1 });
    expect(r.faltando).toEqual({ valor: 100, n: 3, porTipo: 'boleto 2 · forma 1' });
  });
});
