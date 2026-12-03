/**
 * CARTAO-FATURA-IMPORT-01 — a prévia da fatura (linhasDaFatura) sobre dados SINTÉTICOS: cada regra do pedido tem um caso.
 */
import { describe, expect, it } from 'vitest';
import type { FaturaLida, LinhaDaFatura } from './lerFaturaOurocard';
import { linhasDaFatura, parcelaDaDescricao, type LancamentoNoCartao } from './linhasDaFatura';

const CARTAO = 'cartao-a'; const OUTRO = 'cartao-b';
let ordem = 0;
const linha = (x: Partial<LinhaDaFatura>): LinhaDaFatura => ({ ordem: ++ordem, secao: 'Serviços', dataCompra: '2026-09-04', descricao: 'LOJA EXEMPLO',
  pais: 'BR', valorCent: 10000, parcela: null, exterior: null, tipo: 'compra', titular: null, finalCartao: '1234', ...x });
const fatura = (linhas: LinhaDaFatura[]): FaturaLida => ({ produto: 'OUROCARD VISA', finalCartao: '1234', titular: null, vencimento: '2026-10-16',
  fechamento: '2026-10-05', totalCent: null, saldoAnteriorCent: 0, linhas, somaConfere: true, avisos: [] });
const ex = (x: Partial<LancamentoNoCartao>): LancamentoNoCartao => ({ id: 'x', contaId: CARTAO, vencimento: '2026-10-16', competencia: '2026-09-04',
  valorCent: 10000, descricao: 'Compra', fornecedor: 'Loja Exemplo Ltda', parcela: null, status: 'programado', ...x });

describe('prévia da fatura do cartão', () => {
  it('pagamento = transferência; anuidade e desconto = par (nada a lançar)', () => {
    const p = linhasDaFatura(fatura([linha({ tipo: 'pagamento', valorCent: -50000 }), linha({ tipo: 'anuidade', valorCent: 1800 }),
      linha({ tipo: 'desconto_anuidade', valorCent: -1800 })]), CARTAO, [ex({ valorCent: -50000 })]);
    expect(p.linhas.map(l => l.decisao)).toEqual(['transferencia', 'anuidade_par', 'anuidade_par']);
    expect(p.totais.anuidade_par.cent).toBe(0);
  });

  it('compra já lançada no mesmo cartão: valor ao centavo + compra até 3 dias; um lançamento casa uma linha só', () => {
    const p = linhasDaFatura(fatura([linha({}), linha({})]), CARTAO, [ex({ id: 'a', competencia: '2026-09-07' })]);
    expect(p.linhas.map(l => [l.decisao, l.existente?.id ?? null])).toEqual([['ja_lancado', 'a'], ['lanca', null]]);
  });

  it('4 dias de distância não casa; 1 centavo casa como diferença; outro cartão é dito', () => {
    /* (o lançamento de OUTRA fatura: com o desta fatura, a 2ª passada casa — ver "a recorrência prevista") */
    expect(linhasDaFatura(fatura([linha({})]), CARTAO, [ex({ competencia: '2026-09-08', vencimento: '2026-11-16' })]).linhas[0].decisao).toBe('lanca');
    const c = linhasDaFatura(fatura([linha({})]), CARTAO, [ex({ valorCent: 10001 })]).linhas[0];
    expect([c.decisao, c.diferencas[0]]).toEqual(['ja_lancado_diferenca', 'valor 10001 (1 centavo)']);
    const o = linhasDaFatura(fatura([linha({})]), CARTAO, [ex({ contaId: OUTRO, vencimento: '2026-10-10' })]).linhas[0];
    expect([o.decisao, o.diferencas]).toEqual(['ja_lancado_diferenca', ['outra conta', 'vencimento 2026-10-10']]);
  });

  it('CARTAO-FATURA-GRAVAR: o que JÁ ESTÁ nesta fatura (mesmo cartão + vencimento + valor) casa em 2ª passada — a recorrência prevista do dia 1º não duplica', () => {
    /* a "Internet" do NJ: 4 cobranças iguais na fatura (compras em setembro) × 4 previstas da recorrência (competência 01/10, venc. desta fatura) */
    const prev = (id: string) => ex({ id, competencia: '2026-10-01', status: 'previsto', valorCent: 33900 });
    const p = linhasDaFatura(fatura([1, 2, 3, 4].map((d) => linha({ dataCompra: `2026-09-1${d}`, valorCent: 33900, descricao: 'PROVEDOR EXEMPLO' }))),
      CARTAO, [prev('r1'), prev('r2'), prev('r3'), prev('r4')]);
    expect(p.linhas.map((l) => [l.decisao, l.existente?.id])).toEqual([['ja_lancado', 'r1'], ['ja_lancado', 'r2'], ['ja_lancado', 'r3'], ['ja_lancado', 'r4']]);
    /* uma 5ª cobrança igual na fatura não tem par: lança */
    const cinco = linhasDaFatura(fatura([1, 2, 3, 4, 5].map((d) => linha({ dataCompra: `2026-09-1${d}`, valorCent: 33900 }))), CARTAO, [prev('r1'), prev('r2'), prev('r3'), prev('r4')]);
    expect(cinco.linhas.map((l) => l.decisao)).toEqual(['ja_lancado', 'ja_lancado', 'ja_lancado', 'ja_lancado', 'lanca']);
    /* em outro cartão, em outra fatura ou com outro valor: nada casa pela 2ª passada */
    expect(linhasDaFatura(fatura([linha({ valorCent: 33900 })]), CARTAO, [ex({ competencia: '2026-10-01', valorCent: 33900, contaId: OUTRO })]).linhas[0].decisao).toBe('lanca');
    expect(linhasDaFatura(fatura([linha({ valorCent: 33900 })]), CARTAO, [ex({ competencia: '2026-10-01', valorCent: 33900, vencimento: '2026-11-16' })]).linhas[0].decisao).toBe('lanca');
    expect(linhasDaFatura(fatura([linha({ valorCent: 33900 })]), CARTAO, [ex({ competencia: '2026-10-01', valorCent: 33901 })]).linhas[0].decisao).toBe('lanca');
    /* a passada pela data vem ANTES: a compra com par pela data não perde o par para a 2ª passada de outra linha */
    const ordem2 = linhasDaFatura(fatura([linha({ dataCompra: '2026-09-02', valorCent: 5000 }), linha({ dataCompra: '2026-09-20', valorCent: 5000 })]), CARTAO,
      [ex({ id: 'pela-data', competencia: '2026-09-20', valorCent: 5000 })]);
    expect(ordem2.linhas.map((l) => [l.decisao, l.existente?.id ?? null])).toEqual([['lanca', null], ['ja_lancado', 'pela-data']]);
  });

  it('o centavo exato vence o de 1 centavo de diferença, mesmo listado depois', () => {
    const p = linhasDaFatura(fatura([linha({})]), CARTAO, [ex({ id: 'quase', valorCent: 10001 }), ex({ id: 'exato' })]);
    expect([p.linhas[0].decisao, p.linhas[0].existente?.id]).toEqual(['ja_lancado', 'exato']);
  });

  it('o mesmo valor nos dois cartões: prefere o cartão da fatura', () => {
    const p = linhasDaFatura(fatura([linha({})]), CARTAO, [ex({ id: 'b', contaId: OUTRO }), ex({ id: 'a' })]);
    expect([p.linhas[0].decisao, p.linhas[0].existente?.id]).toEqual(['ja_lancado', 'a']);
  });

  it('CARTAO-FATURA-03 (08:44): a parcela SOLTA (série sem k/N, todas com a competência = a compra) casa com a DESTA fatura, não com a 1ª da série', () => {
    /* a série de 3 parcelas soltas do mesmo valor (venc. 16/09 · 16/10 · 16/11), todas com a competência = a data da compra */
    const serie = [ex({ id: 's09', vencimento: '2026-09-16', competencia: '2026-06-02', valorCent: 63200, descricao: 'Fio Eletroplastico' }),
      ex({ id: 's10', vencimento: '2026-10-16', competencia: '2026-06-02', valorCent: 63200, descricao: 'Fio Eletroplastico' }),
      ex({ id: 's11', vencimento: '2026-11-16', competencia: '2026-06-02', valorCent: 63200, descricao: 'Fio Eletroplastico' })];
    const p = linhasDaFatura(fatura([linha({ dataCompra: '2026-06-02', descricao: 'R M S JUNIOR PARC 05/05', valorCent: 63200, parcela: { k: 5, n: 5 } })]), CARTAO, serie);
    expect([p.linhas[0].decisao, p.linhas[0].existente?.id, p.linhas[0].diferencas]).toEqual(['parcela', 's10', []]);   // casa ✓ (antes: s09, "vencimento 16/09")
    /* sem a desta fatura no sistema (só 06/10): a mais PERTO é a diferença, dita */
    const q = linhasDaFatura(fatura([linha({ dataCompra: '2026-04-06', valorCent: 8900, parcela: { k: 6, n: 10 } })]), CARTAO,
      [ex({ id: 'a', vencimento: '2026-09-16', competencia: '2026-04-06', valorCent: 8900 }), ex({ id: 'b', vencimento: '2026-10-06', competencia: '2026-04-06', valorCent: 8900 })]);
    /* CARTAO-FATURA-04 (R2): o "sem k/N" é AVISO, a diferença é só o vencimento */
    expect([q.linhas[0].decisao, q.linhas[0].existente?.id, q.linhas[0].diferencas, q.linhas[0].avisos]).toEqual(['parcela_diferenca', 'b', ['vencimento 2026-10-06'], ['sem k/N no sistema']]);
  });
  it('PARC k/N casa com a parcela k/N (valor + k/N + estabelecimento), nunca pela data; a parcela não casa compra à vista', () => {
    const l = linha({ dataCompra: '2026-07-27', descricao: 'IMPORCAT A3 PARC 03/04', parcela: { k: 3, n: 4 }, valorCent: 69821 });
    const p = linhasDaFatura(fatura([l]), CARTAO, [ex({ id: 'k4', parcela: { k: 4, n: 4 }, valorCent: 69821, fornecedor: 'Imporcate Pecas', vencimento: '2026-11-16', competencia: '2026-07-27' }),
      ex({ id: 'k3', parcela: { k: 3, n: 4 }, valorCent: 69821, fornecedor: 'Imporcate Pecas', competencia: '2026-07-27' })]);
    expect([p.linhas[0].decisao, p.linhas[0].existente?.id]).toEqual(['parcela', 'k3']);
    const avista = linhasDaFatura(fatura([linha({})]), CARTAO, [ex({ parcela: { k: 1, n: 2 } })]);
    expect(avista.linhas[0].decisao).toBe('lanca');
  });

  it('parcela com outro k ou outro valor = diferença (nada se cria); parcela solta vale pelo k/N da descrição e pela data da compra', () => {
    const l = linha({ dataCompra: '2026-04-06', descricao: 'Propig *TROVA PARC 06/10', parcela: { k: 6, n: 10 }, valorCent: 8900 });
    const p = linhasDaFatura(fatura([l]), CARTAO, [ex({ parcela: { k: 7, n: 10 }, valorCent: 8900, fornecedor: 'Trovao Pecas', competencia: '2026-04-06' })]);
    /* CARTAO-FATURA-04 (R1/R2): neste cartão, nesta fatura, o mesmo valor = ✓; o 7/10 do sistema é AVISO (antes: "ajustar") */
    expect([p.linhas[0].decisao, p.linhas[0].diferencas, p.linhas[0].avisos]).toEqual(['parcela', [], ['no sistema 7/10']]);
    const v = linhasDaFatura(fatura([linha({ descricao: 'BELPREMIUM CO PARC 01/06', parcela: { k: 1, n: 6 }, valorCent: 70826 })]), CARTAO,
      [ex({ parcela: { k: 1, n: 6 }, valorCent: 44825, fornecedor: 'Belpremium Automoveis' })]);
    expect(v.linhas[0].diferencas).toEqual(['valor 44825']);
    const solta = linhasDaFatura(fatura([linha({ dataCompra: '2026-06-02', descricao: 'R M S JUNIOR PARC 05/05', parcela: { k: 5, n: 5 }, valorCent: 63200 })]), CARTAO,
      [ex({ descricao: 'Fio Eletroplastico 5/5', fornecedor: 'Casa da Cerca', valorCent: 63200, competencia: '2026-06-02' })]);
    /* CARTAO-FATURA-04 (R2): "parcela solta" com o mesmo valor e o mesmo venc. = ✓, só o aviso (o R M S JUNIOR do caso real) */
    expect([solta.linhas[0].decisao, solta.linhas[0].diferencas, solta.linhas[0].avisos]).toEqual(['parcela', [], ['parcela solta (sem elo com o parcelamento)']]);
    expect(parcelaDaDescricao('Materiais 09/09')).toEqual({ k: 9, n: 9 });
    expect(parcelaDaDescricao('NF 10.025')).toBeNull();
    expect(parcelaDaDescricao('Rolamento 5/2')).toBeNull();
    expect(parcelaDaDescricao('Pneu 1/1')).toBeNull();
  });

  it('parcela lançada solta sem k/N: casa pelo valor + o vencimento da fatura, ou pela data da compra; nunca por uma janela', () => {
    const l = linha({ dataCompra: '2026-06-25', descricao: 'STUDIUM SOUND PARC 04/04', parcela: { k: 4, n: 4 }, valorCent: 66000 });
    const pelaData = linhasDaFatura(fatura([l]), CARTAO, [ex({ contaId: OUTRO, descricao: 'Parcela 4 - hilux', fornecedor: 'Outro Nome', valorCent: 66000, competencia: '2026-06-25', vencimento: '2026-10-20' })]);
    expect([pelaData.linhas[0].decisao, pelaData.linhas[0].diferencas, pelaData.linhas[0].avisos]).toEqual(['parcela_diferenca', ['outra conta', 'vencimento 2026-10-20'], ['sem k/N no sistema']]);
    const peloVenc = linhasDaFatura(fatura([l]), CARTAO, [ex({ descricao: '-', fornecedor: null, valorCent: 66000, competencia: '2026-10-16' })]);
    /* CARTAO-FATURA-03 (Gabriel 30/11 08:44): neste cartão e nesta fatura com o mesmo valor = CASA (antes: "diferença" só por faltar o k/N) */
    expect([peloVenc.linhas[0].decisao, peloVenc.linhas[0].diferencas]).toEqual(['parcela', []]);
    const longe = linhasDaFatura(fatura([l]), CARTAO, [ex({ descricao: '-', fornecedor: null, valorCent: 66000, competencia: '2026-06-26', vencimento: '2026-10-17' })]);
    expect(longe.linhas[0].decisao).toBe('lanca');
    const outroValor = linhasDaFatura(fatura([l]), CARTAO, [ex({ descricao: '-', fornecedor: null, valorCent: 66001, competencia: '2026-10-16' })]);
    expect(outroValor.linhas[0].decisao).toBe('lanca');
  });

  it('os totais somam cada linha uma vez', () => {
    const p = linhasDaFatura(fatura([linha({ valorCent: 100 }), linha({ valorCent: 250, tipo: 'pagamento' })]), CARTAO, []);
    expect([p.totais.lanca, p.totais.transferencia]).toEqual([{ n: 1, cent: 100 }, { n: 1, cent: 250 }]);
  });
});
