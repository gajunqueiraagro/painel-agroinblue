/**
 * lerFolha — linhas INVENTADAS na forma dos layouts (nomes, códigos, CEI e valores fictícios). ⚠ Holerite real nunca entra aqui.
 */
import { describe, it, expect } from 'vitest';
import { lerFolha, pareceFolha, valorDoRecibo, FRASE_NAO_E_FOLHA, fraseViasDiferentes } from './lerFolha';

/* uma via do layout 'nj' */
const viaNj = (cei: string, codigo: string, nome: string, liquido: string, tipo = '13o. | Adiantamento', mes = 'Novembro') => [
  'EMPREGADOR FICTICIO',
  `CEI: | ${cei} | CC: | GERAL | ${tipo}`,
  `Mensalista | ${mes} | de | 2026`,
  'Código | Nome do Funcionário | CBO | Departamento | Filial',
  `${codigo} | ${nome} | 621005 | 1 | 1`,
  'Código | Descrição | Referência | Vencimentos | Descontos',
  `13 | 13 SALARIO ADIANTADO | 50,00 | ${liquido}`,
  'Total de Vencimentos | Total de Descontos',
  `Valor Líquido | ${liquido}`,
];
/* uma via do layout 'sci' */
const viaSci = (codigo: string, nome: string, liquido: string, referencia = 'Adiantamento 13o.Salário Novembro/2026') => [
  '0001 - EMPREGADORA FICTICIA | RECIBO DE PAGAMENTO DE SALÁRIO',
  `CEI: 111.222.333-44 | ${referencia}`,
  'Código | Nome do funcionário | C.C:',
  `${codigo} | ${nome} | CBO : 6210-05 | 1 GERAL`,
  'CÓDIGO | DESCRIÇÕES | REFERÊNCIAS | PROVENTOS | DESCONTOS',
  `0001 | Adiantamento 13° Salário | 6,00 | ${liquido}`,
  `SALÁRIO LÍQUIDO | R$ | ${liquido}`,
];

describe('lerFolha — layout NJ', () => {
  it('2 vias por página contam UMA vez; as páginas de cada pessoa; 2 CEI no mesmo arquivo; tipo e competência; total', () => {
    const r = lerFolha([
      [...viaNj('111111111111', '7', 'FULANO DE TAL', '1.234,56'), ...viaNj('111111111111', '7', 'FULANO DE TAL', '1.234,56')],
      [...viaNj('222222222222', '7', 'BELTRANO SILVA', '800,00'), ...viaNj('222222222222', '7', 'BELTRANO SILVA', '800,00')],
    ]);
    expect(r).toEqual({
      ok: true,
      folha: {
        layout: 'nj', tipo: '13_1', competencia: '2026-11', empregadores: ['111111111111', '222222222222'], total: 2034.56,
        pessoas: [
          { codigo: '7', nome: 'FULANO DE TAL', cei: '111111111111', paginas: [1], valor: 1234.56 },
          { codigo: '7', nome: 'BELTRANO SILVA', cei: '222222222222', paginas: [2], valor: 800 },
        ],
      },
    });
  });
  it('as duas vias com líquidos diferentes: não fecha (nunca escolhe uma)', () => {
    const r = lerFolha([[...viaNj('111111111111', '7', 'FULANO', '100,00'), ...viaNj('111111111111', '7', 'FULANO', '100,01')]]);
    expect(r).toEqual({ ok: false, motivo: 'nao_fecha', frase: fraseViasDiferentes('7') });
  });
});

describe('lerFolha — layout SCI', () => {
  it('13º 1ª parcela: CEI no formato de CPF vira dígitos; a competência pelo "Novembro/2026"', () => {
    const r = lerFolha([[...viaSci('1', 'CICLANO SOUZA', '730,00'), ...viaSci('1', 'CICLANO SOUZA', '730,00')], viaSci('2', 'OUTRO NOME', '1.750,00')]);
    expect('folha' in r && r.folha).toMatchObject({ layout: 'sci', tipo: '13_1', competencia: '2026-11', empregadores: ['11122233344'], total: 2480 });
    expect('folha' in r && r.folha.pessoas.map((p) => [p.codigo, p.paginas])).toEqual([['1', [1]], ['2', [2]]]);
  });
  it('o recibo do mês ("Referente ao mês de Outubro/2026") é mensal 2026-10', () => {
    const r = lerFolha([viaSci('1', 'CICLANO', '2.000,00', 'Referente ao mês de Outubro/2026')]);
    expect('folha' in r && [r.folha.tipo, r.folha.competencia]).toEqual(['mensal', '2026-10']);
  });
});

describe('lerFolha — nunca chuta', () => {
  it('o que não é recibo (guia, previsão de férias, boleto) é "nao_sei"', () => {
    expect(lerFolha([['GUIA DO FGTS DIGITAL', 'Competência 10/2026', 'Valor a recolher | 999,99']])).toEqual({ ok: false, motivo: 'nao_sei', frase: FRASE_NAO_E_FOLHA });
    expect(lerFolha([])).toEqual({ ok: false, motivo: 'nao_sei', frase: FRASE_NAO_E_FOLHA });
  });
  it('cabeçalho sem tipo conhecido, ou dois tipos/competências no mesmo arquivo, é "nao_sei"', () => {
    expect(lerFolha([viaNj('111111111111', '7', 'FULANO', '100,00', '13o. | Gratificação')]).ok).toBe(false);
    expect(lerFolha([viaNj('111111111111', '7', 'FULANO', '100,00'), viaNj('111111111111', '8', 'OUTRO', '100,00', '13o. | Adiantamento', 'Dezembro')]).ok).toBe(false);
  });
  it('valorDoRecibo: o formato brasileiro com 2 casas, mais nada', () => {
    expect(valorDoRecibo('1.234,56')).toBe(1234.56);
    expect(valorDoRecibo('730,00')).toBe(730);
    expect(valorDoRecibo('1234,5')).toBeNull();
    expect(valorDoRecibo('R$ 10,00')).toBeNull();
  });
});

describe('pareceFolha — CAIXA-FOLHA-AVISO-01 (o aviso enquanto a Caixa não lê a folha)', () => {
  it('o recibo que o lerFolha reconhece parece folha (o 13º no layout SCI)', () => {
    expect(pareceFolha([[...viaSci('12', 'FULANA FICTICIA', '730,00'), ...viaSci('12', 'FULANA FICTICIA', '730,00')]])).toBe(true);
  });
  it('as vias que não fecham também parecem folha (é folha; só não fecha)', () => {
    expect(pareceFolha([[...viaNj('111111111111', '7', 'FULANO DE TAL', '1.234,56'), ...viaNj('111111111111', '7', 'FULANO DE TAL', '1.200,00')]])).toBe(true);
  });
  it('layout que o lerFolha não conhece, com rótulo de holerite (sem acento, em células), parece folha', () => {
    expect(pareceFolha([['EMPREGADOR DOMESTICO FICTICIO', 'DEMONSTRATIVO DE PAGAMENTO | Competência 11/2026']])).toBe(true);
    expect(pareceFolha([['EMPREGADOR DOMESTICO FICTICIO', 'Valor | Liquido | 500,00']])).toBe(true);
    expect(pareceFolha([['Holerite de novembro']])).toBe(true);
  });
  it('boleto, nota e PDF qualquer NÃO parecem folha', () => {
    expect(pareceFolha([['Beneficiário | FORNECEDOR FICTICIO', 'Vencimento | 10/12/2026', 'Valor do Documento | 1.234,56']])).toBe(false);
    expect(pareceFolha([['DANFE', 'NOTA FISCAL ELETRÔNICA', 'VALOR TOTAL DA NOTA | 964,67']])).toBe(false);
    expect(pareceFolha([])).toBe(false);
  });
});

/* FOLHA-MES-CLARA-01 (Chat 01/12 10:50) — o recibo MENSAL do NJ ("CC: | GERAL | Folha | Mensal") e os ITENS de cada holerite.
   Linhas INVENTADAS na forma do layout (as rubricas não dizem a coluna: o lado sai dos totais impressos). */
const viaMensalNj = (cei: string, codigo: string, nome: string, rubricas: string[], totais: [string, string], liquido: string) => [
  'EMPREGADOR FICTICIO',
  `CEI: | ${cei} | CC: | GERAL | Folha | Mensal`,
  'Mensalista | Novembro | de | 2026',
  'Código | Nome do Funcionário | CBO | Departamento | Filial',
  `${codigo} | ${nome} | 621005 | 1 | 1`,
  'TRABALHADOR RURAL | Admissão: | 03/02/2020',
  'Código | Descrição | Referência | Vencimentos | Descontos',
  ...rubricas,
  'Assinatura do Funcionário',
  'Declaro ter recebido a importância líquida discriminada neste recibo.',
  'Total de Vencimentos | Total de Descontos',
  `${totais[0]} | ${totais[1]}`,
  'Data',
  `Valor Líquido | ${liquido}`,
  ' | ____/____/_______',
  'Salário Base | Sal. Contr. INSS | Base Cálc. FGTS | F.G.T.S do Mês | Base Cálc. IRRF | Faixa IRRF',
  '2.000,00 | 2.150,00 | 2.150,00 | 172,00 | 1.988,75 | 0,00',
];

describe('lerFolha — o recibo MENSAL do NJ e os itens (FOLHA-MES-CLARA-01)', () => {
  const rub = ['1 | HORAS | NORMAIS | 220,00 | 2.000,00', '50 | HORAS EXTRAS 50% | 6,00 | 150,00', '903 | I.N.S.S. | 7,50 | 161,25'];
  it('reconhece "Folha | Mensal": tipo mensal, a competência, as 2 vias contam uma vez; os itens com o lado pelos totais e o rodapé', () => {
    const via = viaMensalNj('333333333333', '12', 'CICRANO FICTICIO', rub, ['2.150,00', '161,25'], '1.988,75');
    const r = lerFolha([[...via, ...via]]);
    expect(r.ok).toBe(true);
    if (r.ok !== true) return;
    expect(r.folha).toMatchObject({ layout: 'nj', tipo: 'mensal', competencia: '2026-11', total: 1988.75 });
    expect(r.folha.pessoas).toHaveLength(1);
    expect(r.folha.pessoas[0]).toMatchObject({ codigo: '12', valor: 1988.75, paginas: [1] });
    expect(r.folha.pessoas[0].itens).toEqual({
      rubricas: [
        { codigo: '1', descricao: 'HORAS NORMAIS', referencia: 220, valor: 2000, lado: 'vencimento' },
        { codigo: '50', descricao: 'HORAS EXTRAS 50%', referencia: 6, valor: 150, lado: 'vencimento' },
        { codigo: '903', descricao: 'I.N.S.S.', referencia: 7.5, valor: 161.25, lado: 'desconto' },
      ],
      vencimentos: 2150, descontos: 161.25, salarioBase: 2000, fgtsDoMes: 172, baseIrrf: 1988.75, cargo: 'TRABALHADOR RURAL', admissao: '2020-02-03',
    });
  });
  it('nunca chuta o lado: totais que não fecham com o líquido, ou duas partições possíveis = sem itens (o líquido segue valendo)', () => {
    const naoFecha = lerFolha([viaMensalNj('333333333333', '12', 'CICRANO FICTICIO', rub, ['2.150,00', '161,25'], '1.900,00')]);
    expect(naoFecha.ok === true && naoFecha.folha.pessoas[0].itens).toBe(undefined);
    const ambigua = lerFolha([viaMensalNj('333333333333', '12', 'CICRANO FICTICIO',
      ['1 | HORAS NORMAIS | 220,00 | 100,00', '2 | ADICIONAL | 1,00 | 100,00', '903 | I.N.S.S. | 7,50 | 100,00'], ['200,00', '100,00'], '100,00')]);
    expect(ambigua.ok === true && ambigua.folha.pessoas[0].valor).toBe(100);
    expect(ambigua.ok === true && ambigua.folha.pessoas[0].itens).toBe(undefined);
  });
  it('o mensal e o 13º no mesmo arquivo = não sei (um arquivo, um tipo)', () => {
    const r = lerFolha([viaMensalNj('333333333333', '12', 'CICRANO FICTICIO', rub, ['2.150,00', '161,25'], '1.988,75'), viaNj('333333333333', '13', 'OUTRO FICTICIO', '500,00')]);
    expect(r).toEqual({ ok: false, motivo: 'nao_sei', frase: FRASE_NAO_E_FOLHA });
  });
});

/* o MESMO layout impresso pela Santa Rita (Chat 01/12 12:50): "CAEPF:" no lugar de "CEI:", "Folha Mensal" e "Novembro de 2026" numa célula,
   horas extras com referência em horas ("9:30") e "Valor Líquido | <valor> | ____/____/_______". Linhas INVENTADAS. */
describe('lerFolha — a variante CAEPF do layout (Santa Rita)', () => {
  const via = [
    'EMPREGADORA FICTICIA FZ EXEMPLO',
    'CAEPF: | 111.222.333/001-44 | CC: | RURAL | Folha Mensal',
    'Mensalista | Novembro de 2026',
    'Código | Nome do Funcionário | CBO | Departamento | Filial',
    '7 | FULANO FICTICIO | 622020 | 1 | 1',
    'TRATORISTA | Admissão: | 10/05/2021',
    'Código | Descrição | Referência | Vencimentos | Descontos',
    '8781 | DIAS NORMAIS | 30,00 | 2.400,00',
    '150 | HORAS EXTRAS 50% | 9:30 | 155,45',
    '903 | I.N.S.S. | 7,50 | 191,66',
    'Assinatura do Funcionário',
    'Total de Vencimentos | Total de Descontos',
    '2.555,45 | 191,66',
    'Valor Líquido | 2.363,79 | ____/____/_______',
  ];
  it('lê como o mesmo layout: mensal de nov/2026, o CAEPF em dígitos, o líquido e os itens (9:30 = 9,5 h)', () => {
    const r = lerFolha([[...via, ...via]]);
    expect(r.ok).toBe(true);
    if (r.ok !== true) return;
    expect(r.folha).toMatchObject({ layout: 'nj', tipo: 'mensal', competencia: '2026-11', empregadores: ['11122233300144'], total: 2363.79 });
    expect(r.folha.pessoas[0].itens?.rubricas.map((x) => [x.descricao, x.referencia, x.lado])).toEqual([
      ['DIAS NORMAIS', 30, 'vencimento'], ['HORAS EXTRAS 50%', 9.5, 'vencimento'], ['I.N.S.S.', 7.5, 'desconto']]);
  });
});
