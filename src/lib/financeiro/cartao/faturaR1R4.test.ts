/**
 * CARTAO-FATURA-04 (mock v2 aprovado 01/12 16:00) — R1–R4 sobre a FORMA do caso real (as 8 linhas com ação da fatura de 10/2026), com dado
 * SINTÉTICO: nomes, valores e ids inventados; a mesma geometria (k/N, vencimentos, cartões, status).
 */
import { describe, expect, it } from 'vitest';
import type { FaturaLida, LinhaDaFatura } from './lerFaturaOurocard';
import { linhasDaFatura, type LancamentoNoCartao } from './linhasDaFatura';
import { gruposDaFatura } from './gruposDaFatura';
import { contagemDosChips, situacaoDaLinha } from './situacaoDaFatura';

const CARTAO = 'cartao-a'; const OUTRO = 'cartao-b'; const V = '2026-10-16';
let ordem = 0;
const linha = (descricao: string, dataCompra: string, valorCent: number, k: number, n: number): LinhaDaFatura => ({ ordem: ++ordem, secao: 'Compras',
  dataCompra, descricao, pais: 'BR', valorCent, parcela: { k, n }, exterior: null, tipo: 'compra', titular: null, finalCartao: '1234' });
const ex = (x: Partial<LancamentoNoCartao> & { id: string }): LancamentoNoCartao => ({ contaId: CARTAO, vencimento: V, competencia: '2026-01-01',
  valorCent: 100, descricao: 'x', fornecedor: null, parcela: null, status: 'programado', ...x });
const fatura = (linhas: LinhaDaFatura[]): FaturaLida => ({ produto: 'CARTAO', finalCartao: '1234', titular: null, vencimento: V, fechamento: '2026-10-05',
  totalCent: null, saldoAnteriorCent: 0, linhas, somaConfere: true, avisos: [] });

/* a fatura: as 8 linhas (cada uma com a armadilha que a regra anterior caía) */
const L = [
  linha('LOJA CAPOTA PARC 06/10', '2026-04-06', 8900, 6, 10),     // 44: a 6/10 do sistema já foi paga em 16/09; a desta fatura é a 7/10 de venc. 06/10
  linha('PAGTO FOLHA PARC 06/06', '2026-08-22', 63333, 6, 6),     // 45: favorecido de outro nome ("Adiantamento 6/6"), mesmo valor, este cartão
  linha('MARKET PLACE PARC 05/10', '2026-05-04', 23999, 5, 10),   // 46: a 5/10 paga em 16/09; a 6/10 de venc. 16/10 com o mesmo valor
  linha('CERCAS SUL PARC 05/05', '2026-06-02', 63200, 5, 5),      // 47: solta "Fio 5/5" no venc. 16/10 (e a 4/5 paga em 16/09)
  linha('ASSINA SERV PARC 05/05', '2026-06-02', 58380, 5, 5),     // 48: "Manutenção 5/5" neste venc.; e um "Despesas 05/05" de OUTRO valor no outro cartão
  linha('OFICINA CENTRO PARC 04/06', '2026-06-16', 49758, 4, 6),  // 49: "Revisão 4/6" solta no venc.
  linha('MARKET OUTRO PARC 04/04', '2026-06-26', 39999, 4, 4),    // 51: "Administrativas 4/4" no venc. e outra sem k/N paga em 16/09
  linha('AUTOPECAS BEL PARC 01/06', '2026-09-22', 70826, 1, 6),   // 54: a 1/6 de 448,25 neste venc.; a 2/6 no OUTRO cartão
];
const S = [
  ex({ id: 'cap6', vencimento: '2026-09-16', competencia: '2026-04-06', valorCent: 8900, descricao: 'Capota Exemplo 6/10', parcela: { k: 6, n: 10 }, status: 'realizado' }),
  ex({ id: 'cap7', vencimento: '2026-10-06', competencia: '2026-04-06', valorCent: 8900, descricao: 'Capota Exemplo 7/10', parcela: { k: 7, n: 10 } }),
  ex({ id: 'cap8', vencimento: '2026-11-06', competencia: '2026-04-06', valorCent: 8900, descricao: 'Capota Exemplo 8/10', parcela: { k: 8, n: 10 } }),
  ex({ id: 'adi6', competencia: V, valorCent: 63333, descricao: 'Adiantamento cartão 6/6', status: 'realizado' }),
  ex({ id: 'adi0', vencimento: '2026-09-16', competencia: '2026-08-22', valorCent: 63333, descricao: 'Adiantamento cartão', status: 'realizado' }),
  ex({ id: 'bom5', vencimento: '2026-09-16', competencia: '2026-05-04', valorCent: 23999, descricao: 'Bomba Exemplo 5/10', parcela: { k: 5, n: 10 }, status: 'realizado' }),
  ex({ id: 'bom6', competencia: '2026-05-04', valorCent: 23999, descricao: 'Bomba Exemplo 6/10', parcela: { k: 6, n: 10 } }),
  ex({ id: 'bom7', vencimento: '2026-11-16', competencia: '2026-05-04', valorCent: 23999, descricao: 'Bomba Exemplo 7/10', parcela: { k: 7, n: 10 } }),
  ex({ id: 'fio4', vencimento: '2026-09-16', competencia: '2026-06-02', valorCent: 63200, descricao: 'Fio Exemplo 4/5', status: 'realizado' }),
  ex({ id: 'fio5', competencia: '2026-06-02', valorCent: 63200, descricao: 'Fio Exemplo 5/5' }),
  ex({ id: 'man0', vencimento: '2026-09-16', competencia: '2026-06-02', valorCent: 58380, descricao: 'Manutenção Exemplo', status: 'realizado' }),
  ex({ id: 'man5', competencia: V, valorCent: 58380, descricao: 'Manutenção Exemplo 5/5', status: 'realizado' }),
  ex({ id: 'des5', contaId: OUTRO, vencimento: '2026-08-20', competencia: '2026-06-20', valorCent: 143914, descricao: 'Despesas Exemplo 05/05', status: 'realizado' }),
  ex({ id: 'rev0', vencimento: '2026-09-16', competencia: '2026-09-16', valorCent: 49758, descricao: 'Revisão Exemplo', status: 'realizado' }),
  ex({ id: 'rev4', competencia: V, valorCent: 49758, descricao: 'Revisão Exemplo 4/6', status: 'realizado' }),
  ex({ id: 'rev5', vencimento: '2026-11-16', competencia: '2026-11-16', valorCent: 49758, descricao: 'Revisão Exemplo 5/6' }),
  ex({ id: 'adm4', competencia: V, valorCent: 39999, descricao: 'Administrativas 4/4', status: 'realizado' }),
  ex({ id: 'adm0', vencimento: '2026-09-16', competencia: '2026-06-26', valorCent: 39999, descricao: 'Administrativas', status: 'realizado' }),
  ex({ id: 'bel1', competencia: '2026-09-22', valorCent: 44825, descricao: 'NF 1 · OLEO EXEMPLO 1/6', fornecedor: 'Autopecas Bel', parcela: { k: 1, n: 6 } }),
  ex({ id: 'bel2', contaId: OUTRO, vencimento: '2026-11-16', competencia: '2026-09-22', valorCent: 44825, descricao: 'NF 1 · OLEO EXEMPLO 2/6', fornecedor: 'Autopecas Bel', parcela: { k: 2, n: 6 } }),
];
const P = () => linhasDaFatura(fatura(L), CARTAO, S);
const G = () => gruposDaFatura(P(), { contaDaFatura: CARTAO, nomeDaConta: (id) => id, sugestaoDe: () => null });

describe('CARTAO-FATURA-04 — R1–R4 na forma do caso real', () => {
  it('Q1 o ALVO de cada linha é o do mock aprovado (antes: 6 das 8 erradas)', () => {
    expect(P().linhas.map((x) => x.existente?.id ?? null)).toEqual(['cap7', 'adi6', 'bom6', 'fio5', 'man5', 'rev4', 'adm4', 'bel1']);
  });
  it('Q2 a situação: só 2 ajustes de verdade (o venc. da Capota e o valor da Bel); 0 mover, 0 lançar', () => {
    expect(G().linhas.map(situacaoDaLinha)).toEqual(['ajustar', 'ja_lancado', 'ja_lancado', 'ja_lancado', 'ja_lancado', 'ja_lancado', 'ja_lancado', 'ajustar']);
    expect(contagemDosChips(G().linhas)).toMatchObject({ ja_lancado: 6, ajustar: 2, mover: 0, lancar: 0 });
  });
  it('Q3 R1/R2: k/N diferente, parcela solta e favorecido de outro nome são AVISO, nunca diferença', () => {
    const p = P().linhas;
    expect(p[2]).toMatchObject({ decisao: 'parcela', diferencas: [], avisos: ['no sistema 6/10'] });
    expect(p[3]).toMatchObject({ decisao: 'parcela', diferencas: [] });
    expect(p[1].avisos).toContain('favorecido diferente — confira');
  });
  it('Q4 a parcela PAGA numa fatura anterior não é alvo: a Capota vai à 7/10 (só o vencimento difere)', () => {
    expect(P().linhas[0]).toMatchObject({ decisao: 'parcela_diferenca', diferencas: ['vencimento 2026-10-06'], avisos: ['no sistema 7/10'] });
  });
  it('Q5 R3: outro valor em outro cartão nunca é "mover"; a Bel é o VALOR neste cartão', () => {
    expect(P().linhas[7]).toMatchObject({ decisao: 'parcela_diferenca', diferencas: ['valor 44825'] });
    /* sem a 1/6 deste cartão, a 2/6 de OUTRO valor no outro cartão NÃO vira mover: a linha vai a lançar */
    const sem = linhasDaFatura(fatura([L[7]]), CARTAO, S.filter((e) => e.id !== 'bel1')).linhas[0];
    expect([sem.decisao, sem.existente]).toEqual(['lanca', null]);
  });
  it('Q6 nunca lançar em dobro: só a mesma parcela PAGA antes = "confira" (não "+ lançar")', () => {
    const so = linhasDaFatura(fatura([L[0]]), CARTAO, [S[0]]).linhas[0];
    expect([so.decisao, so.existente?.id, so.diferencas]).toEqual(['parcela_diferenca', 'cap6', ['já paga na fatura de venc. 2026-09-16 — confira']]);
  });
  it('Q7 R3: a MESMA parcela k/N de outro valor em OUTRO cartão não é mover (nem ajustar): sem par neste cartão, vai a lançar', () => {
    const l = linhasDaFatura(fatura([L[7]]), CARTAO, [ex({ id: 'b1o', contaId: OUTRO, competencia: '2026-09-22', valorCent: 44825, fornecedor: 'Autopecas Bel',
      descricao: 'NF 1 · OLEO 1/6', parcela: { k: 1, n: 6 } })]).linhas[0];
    expect([l.decisao, l.existente]).toEqual(['lanca', null]);
  });
  it('Q8 R4: antes de "+ lançar", o mesmo valor com k/N NESTE cartão em qualquer favorecido (outro venc.) = a parcela, "confira"', () => {
    const l = linhasDaFatura(fatura([L[1]]), CARTAO, [ex({ id: 'r4', vencimento: '2026-10-20', competencia: '2026-10-01', valorCent: 63333,
      descricao: 'Outro nome 6/6' })]).linhas[0];
    expect(l).toMatchObject({ decisao: 'parcela_diferenca', diferencas: ['vencimento 2026-10-20'] });
    expect(l.avisos).toContain('favorecido diferente — confira');
  });
  it('Q9 FATURA-05 (Sicredi 10/2026): a compra à vista não casa pela data com o lançamento deste cartão JÁ PAGO na fatura anterior — casa com o desta fatura', () => {
    const l = { ...linha('PROVEDOR INTERNET', '2026-09-12', 33900, 1, 1), parcela: null };
    const pago = ex({ id: 'pago-antes', vencimento: '2026-09-16', competencia: '2026-09-10', valorCent: 33900, descricao: 'Internet', status: 'realizado' });
    const desta = ex({ id: 'desta', vencimento: V, competencia: '2026-10-01', valorCent: 33900, descricao: 'Internet', status: 'previsto' });
    const r = linhasDaFatura(fatura([l]), CARTAO, [pago, desta]).linhas[0];
    expect([r.decisao, r.existente?.id]).toEqual(['ja_lancado', 'desta']);
    /* o pago em OUTRO cartão segue valendo pela data (é "mover") */
    const outro = linhasDaFatura(fatura([l]), CARTAO, [{ ...pago, contaId: OUTRO }]).linhas[0];
    expect(outro.existente?.id).toBe('pago-antes');
  });
});
