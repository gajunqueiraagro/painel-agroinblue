/**
 * IMPORTAR-ABATE-LOTES-01 D1(a) (Gabriel 28/11) — UM lote da OC por lote do frigorífico, as faixas DENTRO: o lote soma cab, kg e bruto,
 * R$/@ = bruto ÷ @ (derivado), o SENAR/incentivo do acerto inteiro no lote; as faixas vão no lote e no documento ACERTO (componente
 * `faixa`, informativo); a categoria vem do texto da faixa ("Mista" quando diferem); a linha TOTAL e o "Como nasce o a receber".
 * ⚠ Dado INVENTADO (ordens de compra 900/901, valores redondos); nenhum documento de cliente entra.
 */
import { describe, it, expect } from 'vitest';
import {
  categoriaDasFaixas, categoriaDoTexto, montarPacoteDoAbate, partesDoReceber, totalDosLotes, type AcertoDaEntrada, type EntradaDoPacote,
} from './pacoteDoAbate';
import type { DetalhesDoAcerto, FaixaDoAcerto } from './detalhesMinerva';

const faixa = (ordemCompra: string, descricao: string, cab: number, kg: number, precoArroba: number, total: number): FaixaDoAcerto =>
  ({ ordemCompra, lote: '1', descricao, cab, kg, precoArroba, total });
const detalhes = (faixas: FaixaDoAcerto[], senar: number, incentivo: number): DetalhesDoAcerto => ({
  faixas, classificacao: [], desclassificacao: [], composicaoDoPreco: null, funruralPelaFolha: true,
  despesas: [{ tipo: 'senar', descricao: 'SENAR (0,2%)', valor: senar }],
  creditos: incentivo > 0 ? [{ descricao: 'INCENTIVO EXEMPLO', valor: incentivo }] : [],
});
/* acerto da OC 901: 2 faixas (10 vacas 46.666,67 + 12 novilhas 58.000,00 = 104.666,67); SENAR 209,33; incentivo 900,00 */
const B: AcertoDaEntrada = {
  acerto: { ordemCompra: '901', dataAbate: '2026-11-25', vencimento: '2026-11-30', cab: 22, pesoKg: 5500, bruto: 104666.67, liquido: 105357.34 },
  nf: { numero: '111', chaveAcesso: 'chave-b', bruto: 104666.67 }, romaneio: null,
  detalhes: detalhes([faixa('901', 'Vaca Gorda', 10, 2500, 280, 46666.67), faixa('901', 'Novilha Normal', 12, 3000, 290, 58000)], 209.33, 900),
};
/* acerto da OC 900: 1 faixa (20 bois 120.000,00); SENAR 240,00; incentivo 1.000,00 */
const A: AcertoDaEntrada = {
  acerto: { ordemCompra: '900', dataAbate: '2026-11-25', vencimento: '2026-11-30', cab: 20, pesoKg: 6000, bruto: 120000, liquido: 120760 },
  nf: { numero: '112', chaveAcesso: 'chave-a', bruto: 120000 }, romaneio: null,
  detalhes: detalhes([faixa('900', 'Boi Inteiro', 20, 6000, 300, 120000)], 240, 1000),
};
const nfDoc = (numero: string, bruto: number) => ({ especie: 'nf_principal', numero, componentes: [{ tipo: 'valor_bruto', valor: bruto }] });
const DOIS: EntradaDoPacote = {
  ...B, maisAcertos: [A],
  documentos: [nfDoc('111', 104666.67), { especie: 'acerto' }, nfDoc('112', 120000), { especie: 'acerto' }, { especie: 'npr' }],
  acertoDoDocumento: [0, 0, 1, 1, null],
  fazendaId: 'faz-1', contraparteId: 'frig-1', categoria: 'novilhas', pesoVivoMedioKg: 480,
};
/* o caso de UM acerto com 2 faixas (17 + 1 cab, as duas fêmeas), SENAR e incentivo: o "lote 7" inventado */
const UM: EntradaDoPacote = {
  acerto: { ordemCompra: '950', dataAbate: '2026-11-25', vencimento: '2026-11-30', cab: 18, pesoKg: 5400, bruto: 162000, liquido: 163676 },
  nf: { numero: '120', chaveAcesso: 'chave-u', bruto: 162000 }, romaneio: null,
  detalhes: detalhes([faixa('950', 'Vaca Gorda', 1, 300, 300, 6000), faixa('950', 'Novilha Normal', 17, 5100, 458.823529, 156000)], 324, 2000),
  documentos: [nfDoc('120', 162000), { especie: 'acerto', componentes: [{ tipo: 'valor_bruto', natureza: 'acrescimo', valor: 162000, ordem: 1 }] }],
  fazendaId: 'faz-1', contraparteId: 'frig-1', categoria: 'novilhas', pesoVivoMedioKg: 600,
};

/** a conferência do banco (117537): por NF, líquido + retenções − incentivo do lote DELA = o bruto da NF */
function ladoDaNf(lotes: { ordem: number; valor_liquido: number; senar: number; funrural: number; incentivo?: number }[], d: Record<string, unknown>) {
  const doLote = lotes.filter(l => typeof d.lote_ordem !== 'number' || l.ordem === d.lote_ordem);
  return Math.round(doLote.reduce((a, l) => a + (l.valor_liquido + l.senar + l.funrural - (l.incentivo ?? 0)) * 100, 0)) / 100;
}

describe('D1(a): um lote por lote do frigorífico, as faixas dentro', () => {
  it('vários acertos: 2 lotes (não 3); o de 2 faixas soma cab/kg/bruto, R$/@ derivado, SENAR e incentivo inteiros', () => {
    const m = montarPacoteDoAbate(DOIS);
    expect(m.recusa).toBeNull();
    expect(m.lotes.map(l => [l.ordem, l.cab, l.peso_carcaca_kg, l.preco_arroba, l.bruto ?? null, l.senar, l.incentivo, l.valor_liquido])).toEqual([
      [1, 22, 5500, 285.454555, 104666.67, 209.33, 900, 105357.34], [2, 20, 6000, 300, null, 240, 1000, 120760]]);
    expect(m.lotes[0].faixas?.map(f => [f.descricao, f.cab, f.categoria])).toEqual([['Novilha Normal', 12, 'novilhas'], ['Vaca Gorda', 10, 'vacas']]);
    expect(m.lotes[1].faixas).toBeUndefined();
    expect(m.lotes.map(l => l.observacao)).toEqual([
      'Ordem de compra 901 · faixas do acerto: Novilha Normal 12 cab · @ 290,00 · Vaca Gorda 10 cab · @ 280,00',
      'Ordem de compra 900 · faixa do acerto: Boi Inteiro']);
  });
  it('a NF e o acerto de cada acerto ligam ao lote dele (lote_ordem); só o acerto de 2 faixas ganha as faixas como informativo', () => {
    const docs = montarPacoteDoAbate(DOIS).pacote?.documentos ?? [];
    expect(docs.map(d => [d.especie, d.lote_ordem ?? null])).toEqual([['nf_principal', 1], ['acerto', 1], ['nf_principal', 2], ['acerto', 2], ['npr', null]]);
    expect(docs[1].componentes).toEqual([
      { tipo: 'faixa', natureza: 'informativo', valor: 58000, ordem: 1, descricao: 'Faixa 1 do acerto: Novilha Normal · 12 cab · 3.000,00 kg · @ 290,00 = R$ 58.000,00' },
      { tipo: 'faixa', natureza: 'informativo', valor: 46666.67, ordem: 2, descricao: 'Faixa 2 do acerto: Vaca Gorda · 10 cab · 2.500,00 kg · @ 280,00 = R$ 46.666,67' }]);
    expect(docs[3].componentes).toBeUndefined();
  });
  it('a conferência do banco fecha em cada NF e o recebimento é a soma dos líquidos', () => {
    const p = montarPacoteDoAbate(DOIS).pacote;
    if (!p) throw new Error('sem pacote');
    expect(p.documentos.filter(d => d.especie === 'nf_principal').map(d => ladoDaNf(p.lotes, d))).toEqual([104666.67, 120000]);
    expect(p.recebimento.valor).toBe(226117.34);
  });
  it('o total impresso que não é a soma das faixas segue recusado', () => {
    const m = montarPacoteDoAbate({ ...DOIS, acerto: { ...B.acerto, bruto: 104666.7 } });
    expect(m.pacote).toBeNull();
    expect(m.recusa).toBe('O total impresso no acerto do lote 1 (ordem de compra 901) (R$ 104.666,70) não é a soma das faixas (R$ 104.666,67): com vários acertos, a diferença do acerto ainda não entra.');
  });
  it('um acerto só com 2 faixas: 1 lote; a categoria é pedida para 1 lote (não 2)', () => {
    const m = montarPacoteDoAbate(UM);
    expect(m.lotes.map(l => [l.cab, l.peso_carcaca_kg, l.bruto, l.valor_liquido])).toEqual([[18, 5400, 162000, 163676]]);
    expect(montarPacoteDoAbate({ ...UM, categoria: null, categoriasPorLote: { 1: 'vacas' } }).duvidas).toEqual([]);
  });
});

describe('a categoria do documento', () => {
  it('o texto da faixa diz a categoria (sem acento, sem caixa); nada ou duas = nula', () => {
    expect(['Novilha Normal', 'VACA GORDA', 'Boi Inteiro', 'Touro', 'garrote', 'Trat. Frio', 'Boi e vaca'].map(categoriaDoTexto))
      .toEqual(['novilhas', 'vacas', 'bois', 'touros', 'garrotes', null, null]);
  });
  it('as faixas: todas iguais = a delas; diferentes = mista; alguma sem = nula (dúvida aberta, nunca um padrão)', () => {
    expect(categoriaDasFaixas([{ categoria: 'novilhas' }, { categoria: 'novilhas' }])).toBe('novilhas');
    expect(categoriaDasFaixas([{ categoria: 'novilhas' }, { categoria: 'vacas' }])).toBe('mista');
    expect(categoriaDasFaixas([{ categoria: 'novilhas' }, { categoria: null }])).toBeNull();
    expect(categoriaDasFaixas([])).toBeNull();
  });
});

describe('a prévia: TOTAL e "Como nasce o a receber"', () => {
  it('TOTAL: cab e kg somados, vivo médio ponderado pela cabeça, Rend. = (carcaça ÷ cab) ÷ vivo, R$/@ = bruto ÷ @', () => {
    const lotes = montarPacoteDoAbate(DOIS).lotes;
    const t = totalDosLotes(lotes, o => (o === 1 ? 500 : 450));
    expect([t.cab, t.kg, t.bruto, t.senar, t.incentivo, t.liquido]).toEqual([42, 11500, 224666.67, 449.33, 1900, 226117.34]);
    expect(t.vivoMedio).toBeCloseTo((22 * 500 + 20 * 450) / 42, 6);
    expect(t.rendimentoPct).toBeCloseTo((11500 / 42) / ((22 * 500 + 20 * 450) / 42) * 100, 6);
    expect(t.precoArroba).toBeCloseTo(224666.67 / (11500 / 15), 6);
    expect(totalDosLotes(lotes, o => (o === 1 ? 500 : null)).vivoMedio).toBeNull();
  });
  it('a receber: a venda pelo sexo da faixa (o lote de 1 faixa, pelo do lote), o incentivo em Outras Receitas Pecuária, SENAR negativo; soma = recebimento', () => {
    const p = montarPacoteDoAbate({ ...DOIS, categoriasPorLote: { 2: 'bois' } }).pacote;
    if (!p) throw new Error('sem pacote');
    const partes = partesDoReceber(p);
    expect(partes).toEqual([
      { parte: 'venda', conta: 'Abates de Fêmeas', valor: 104666.67 }, { parte: 'venda', conta: 'Abates de Machos', valor: 120000 },
      { parte: 'incentivo', conta: 'Outras Receitas Pecuária', valor: 1900 },
      { parte: 'senar', conta: 'Impostos e Despesas de Abates e Vendas', valor: -449.33 }]);
    expect(Math.round(partes.reduce((a, x) => a + x.valor * 100, 0)) / 100).toBe(p.recebimento.valor);
  });
  it('sem a categoria da faixa vale a do lote; a do lote escolhida (vacas) manda sobre a do pacote', () => {
    const p = montarPacoteDoAbate({ ...DOIS, maisAcertos: [{ ...A, detalhes: detalhes([faixa('900', 'Trat. Frio', 20, 6000, 300, 120000)], 240, 1000) }],
      categoriasPorLote: { 2: 'vacas' } }).pacote;
    if (!p) throw new Error('sem pacote');
    expect(partesDoReceber(p).filter(x => x.parte === 'venda')).toEqual([{ parte: 'venda', conta: 'Abates de Fêmeas', valor: 224666.67 }]);
  });
});

describe('a escolha por faixa e a categoria do documento por lote', () => {
  it('os documentos dizem: lote 1 mista (novilha + vaca), lote 2 bois; sem texto, nula', () => {
    expect(montarPacoteDoAbate(DOIS).categoriasDoDocumento).toEqual(['mista', 'bois']);
    expect(montarPacoteDoAbate({ ...UM, detalhes: detalhes([faixa('950', 'Trat. Frio', 18, 5400, 300, 162000)], 324, 2000) }).categoriasDoDocumento).toEqual([null]);
  });
  it('a escolha "lote:faixa" troca a categoria daquela faixa (e a venda vai à conta do sexo dela); valor fora da lista não vale', () => {
    const m = montarPacoteDoAbate({ ...DOIS, categoriasPorFaixa: { '1:2': 'bois', '1:1': 'xyz' } });
    expect(m.lotes[0].faixas?.map(f => f.categoria)).toEqual(['novilhas', 'bois']);
  });
  it('lote MISTO de sexo (12 novilhas + 10 bois): a venda se divide pela CABEÇA, como o banco grava (ensaio 118960: 57.090,91 + 47.575,76)', () => {
    const misto = { ...B, detalhes: detalhes([faixa('901', 'Boi Inteiro', 10, 2500, 280, 46666.67), faixa('901', 'Novilha Normal', 12, 3000, 290, 58000)], 209.33, 900) };
    const p = montarPacoteDoAbate({ ...DOIS, ...misto, maisAcertos: [] }).pacote;
    if (!p) throw new Error('sem pacote');
    expect(partesDoReceber(p).filter(x => x.parte === 'venda')).toEqual([
      { parte: 'venda', conta: 'Abates de Fêmeas', valor: 57090.91 }, { parte: 'venda', conta: 'Abates de Machos', valor: 47575.76 }]);
  });
});

