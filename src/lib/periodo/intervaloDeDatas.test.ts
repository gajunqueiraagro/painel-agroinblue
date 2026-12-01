import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  ANOS_POR_PAGINA, anosDaGrade, anosDaPagina, atalhosDoPeriodo, inicioDaPaginaDeAnos, cliqueNaPeca, cliqueNoDia, fimDoMes, gradeDoMes, intervaloDoAno, intervaloDoMes, marcaDaPeca, nomePelasSafras,
  rotuloDaSafra, rotuloDasSafras, rotuloDoIntervalo, safraAnteriorA, safraQueContem,
  type SafraDoCadastro,
} from './intervaloDeDatas';
import { lerSafras } from '@/hooks/useSafrasDoCliente';

/* UI-PERIODO-01 — as regras do componente único de período (mock aprovado 04/11 09:33). */
const HOJE = '2026-11-04';
const safra = (id: string, codigo: string, atividade: SafraDoCadastro['atividade'], de: string, ate: string): SafraDoCadastro => ({ id, codigo, atividade, de, ate });
const SAFRAS: SafraDoCadastro[] = [
  safra('p27', '26/27-Pec', 'pecuaria', '2026-07-01', '2027-06-30'), safra('p26', '25/26-Pec', 'pecuaria', '2025-07-01', '2026-06-30'),
  safra('p25', '24/25-Pec', 'pecuaria', '2024-07-01', '2025-06-30'),
  /* uma safra de lavoura de setembro a agosto: a data vem do cadastro, nunca do código */
  safra('l27', '26/27-Lav', 'agricultura', '2026-09-01', '2027-08-31'), safra('l26', '25/26-Lav', 'agricultura', '2025-09-01', '2026-08-31'),
];

describe('datas e rótulos', () => {
  it('fim do mês certo (fevereiro bissexto, dezembro → virada de ano)', () => {
    expect(fimDoMes(2028, 1)).toBe('2028-02-29');
    expect(fimDoMes(2026, 1)).toBe('2026-02-28');
    expect(fimDoMes(2026, 11)).toBe('2026-12-31');
    expect(fimDoMes(2026, -1)).toBe('2025-12-31');
  });
  it('o gatilho: mês inteiro "out/2026", ano inteiro "2026", datas livres "01/09/2026 – 15/10/2026", o nome do atalho quando há', () => {
    expect(rotuloDoIntervalo({ de: '2026-10-01', ate: '2026-10-31' })).toBe('out/2026');
    expect(rotuloDoIntervalo({ de: '2026-01-01', ate: '2026-12-31' })).toBe('2026');
    expect(rotuloDoIntervalo({ de: '2026-09-01', ate: '2026-10-15' })).toBe('01/09/2026 – 15/10/2026');
    expect(rotuloDoIntervalo({ de: '2026-07-01', ate: '2027-06-30', nome: 'Safra 26/27 · jul/26–jun/27' })).toBe('Safra 26/27 · jul/26–jun/27');
    expect(rotuloDoIntervalo(null)).toBe('Escolher período');
  });
  it('a safra com as datas reais do cadastro, sem o sufixo da atividade', () => {
    expect(rotuloDaSafra(SAFRAS[0])).toBe('Safra 26/27 · jul/26–jun/27');
    expect(rotuloDaSafra(SAFRAS[3], true)).toBe('Safra 26/27 · set/26–ago/27 · Lavoura');
  });
});

describe('atalhos', () => {
  it('modo datas, uma atividade: a ordem do pedido (PERIODO-MESES-ANOS-01), com as datas certas; a "Última safra" saiu', () => {
    const a = atalhosDoPeriodo({ hoje: HOJE, modo: 'datas', safras: SAFRAS, atividades: ['pecuaria'] });
    /* FIN-FILTROS-LAYOUT-01 (Gabriel 01/12 09:44, mock aprovado 10:21): do passado ao futuro; sai o "12 meses", entra o "Próximo ano" */
    expect(a.map((x) => x.rotulo)).toEqual(['Mês passado', 'Este mês', 'Próximo mês', 'Ano passado', 'Este ano', 'Próximo ano', 'Safra']);
    const por = Object.fromEntries(a.map((x) => [x.id, [x.intervalo.de, x.intervalo.ate]]));
    expect(por['este-mes']).toEqual(['2026-11-01', '2026-11-30']);
    expect(por['proximo-mes']).toEqual(['2026-12-01', '2026-12-31']);
    expect(por['mes-passado']).toEqual(['2026-10-01', '2026-10-31']);
    expect(por['este-ano']).toEqual(['2026-01-01', '2026-12-31']);
    expect(por['ultimo-ano']).toEqual(['2025-01-01', '2025-12-31']);
    expect(por['esta-safra-pecuaria']).toEqual(['2026-07-01', '2027-06-30']);
    expect(por['ultima-safra-pecuaria']).toBeUndefined();
    expect(por['ultimos-12']).toBeUndefined();
    expect(por['proximo-ano']).toEqual(['2027-01-01', '2027-12-31']);
  });
  it('duas atividades: um par de atalhos de safra por atividade, cada um com as SUAS datas', () => {
    const a = atalhosDoPeriodo({ hoje: HOJE, modo: 'datas', safras: SAFRAS, atividades: ['pecuaria', 'agricultura'] });
    const lav = a.find((x) => x.id === 'esta-safra-agricultura');
    expect(lav?.rotulo).toBe('Safra · Lavoura');
    expect([lav?.intervalo.de, lav?.intervalo.ate]).toEqual(['2026-09-01', '2027-08-31']);
    expect(a.find((x) => x.id === 'esta-safra-pecuaria')?.intervalo.de).toBe('2026-07-01');
  });
  it('sem safra no cadastro, sem atalho de safra; modo mês só os de mês; modo ano só os de ano', () => {
    expect(atalhosDoPeriodo({ hoje: HOJE, modo: 'datas', safras: [], atividades: ['pecuaria'] }).some((x) => x.id.includes('safra'))).toBe(false);
    expect(atalhosDoPeriodo({ hoje: HOJE, modo: 'mes', safras: SAFRAS, atividades: ['pecuaria'] }).map((x) => x.id)).toEqual(['mes-passado', 'este-mes']);
    expect(atalhosDoPeriodo({ hoje: HOJE, modo: 'ano', safras: SAFRAS, atividades: ['pecuaria'] }).map((x) => x.id)).toEqual(['ultimo-ano', 'este-ano']);
  });
  it('mês passado em janeiro é dezembro do ano anterior; próximo mês em dezembro é janeiro do ano seguinte (só no modo datas)', () => {
    const a = atalhosDoPeriodo({ hoje: '2027-01-10', modo: 'mes', safras: [], atividades: [] });
    expect([a[0].intervalo.de, a[0].intervalo.ate]).toEqual(['2026-12-01', '2026-12-31']);
    const d = atalhosDoPeriodo({ hoje: '2026-12-15', modo: 'datas', safras: [], atividades: [] }).find((x) => x.id === 'proximo-mes');
    expect([d?.intervalo.de, d?.intervalo.ate]).toEqual(['2027-01-01', '2027-01-31']);
  });
  it('a safra que contém o dia e a anterior, pela atividade', () => {
    expect(safraQueContem(SAFRAS, 'agricultura', '2026-08-15')?.id).toBe('l26');
    expect(safraQueContem(SAFRAS, 'pecuaria', '2026-08-15')?.id).toBe('p27');
    expect(safraAnteriorA(SAFRAS, SAFRAS[0])?.id).toBe('p26');
    expect(safraAnteriorA(SAFRAS, SAFRAS[2])).toBeNull();
  });
});

describe('calendário e clique', () => {
  it('42 casas começando na segunda; o 1º de novembro/2026 (domingo) cai na 7ª casa', () => {
    const g = gradeDoMes(2026, 10);
    expect(g).toHaveLength(42);
    expect(g[0].data).toBe('2026-10-26');
    expect(g[6]).toEqual({ data: '2026-11-01', doMes: true, dia: 1 });
    expect(g.filter((c) => c.doMes)).toHaveLength(30);
  });
  it('1º clique = início; 2º = fim; o 2º ANTES do início troca as pontas (PERIODO-MESES-ANOS-01); um 3º clique recomeça', () => {
    let r = cliqueNoDia({ de: null, ate: null, nome: null }, '2026-09-10');
    expect([r.de, r.ate]).toEqual(['2026-09-10', null]);
    r = cliqueNoDia(r, '2026-10-05');
    expect(r).toEqual({ de: '2026-09-10', ate: '2026-10-05', nome: null });
    expect(cliqueNoDia(cliqueNoDia({ de: null, ate: null, nome: null }, '2026-09-10'), '2026-09-01')).toEqual({ de: '2026-09-01', ate: '2026-09-10', nome: null });
    expect([cliqueNoDia(r, '2026-12-01').de, cliqueNoDia(r, '2026-12-01').ate]).toEqual(['2026-12-01', null]);
  });
  it('a peça inteira (mês, ano, safra): o início no 1º dia da 1ª, o fim no último da 2ª — atravessando o ano, e fora da ordem também', () => {
    const vazio = { de: null, ate: null, nome: null };
    expect(cliqueNaPeca(cliqueNaPeca(vazio, intervaloDoMes(2025, 8)), intervaloDoMes(2026, 2))).toEqual({ de: '2025-09-01', ate: '2026-03-31', nome: null });
    expect(cliqueNaPeca(cliqueNaPeca(vazio, intervaloDoMes(2026, 2)), intervaloDoMes(2025, 8))).toEqual({ de: '2025-09-01', ate: '2026-03-31', nome: null });
    expect(cliqueNaPeca(cliqueNaPeca(vazio, intervaloDoAno(2026)), intervaloDoAno(2024))).toEqual({ de: '2024-01-01', ate: '2026-12-31', nome: null });
    expect(cliqueNaPeca(cliqueNaPeca(vazio, SAFRAS[2]), SAFRAS[0])).toEqual({ de: '2024-07-01', ate: '2027-06-30', nome: null });
    /* um clique só e o mesmo de novo: a peça inteira */
    expect(cliqueNaPeca(cliqueNaPeca(vazio, intervaloDoMes(2026, 4)), intervaloDoMes(2026, 4))).toEqual({ de: '2026-05-01', ate: '2026-05-31', nome: null });
  });
  it('a pintura da grade: as pontas e o que está inteiro entre elas', () => {
    const r = { de: '2025-09-01', ate: '2026-03-31', nome: null };
    expect(marcaDaPeca(r, intervaloDoMes(2025, 8))).toBe('ponta');
    expect(marcaDaPeca(r, intervaloDoMes(2026, 2))).toBe('ponta');
    expect(marcaDaPeca(r, intervaloDoMes(2026, 0))).toBe('entre');
    expect(marcaDaPeca(r, intervaloDoMes(2026, 3))).toBeNull();
    expect(marcaDaPeca(r, intervaloDoMes(2025, 7))).toBeNull();
    expect(marcaDaPeca({ ...r, todos: true }, intervaloDoMes(2026, 0))).toBeNull();
    expect(marcaDaPeca({ de: '2026-05-01', ate: null, nome: null, fimDoInicio: '2026-05-31' }, intervaloDoMes(2026, 4))).toBe('ponta');
  });
  it('a grade de anos vai do mais antigo com dado até o ano que vem; sem dado, os 5 anteriores', () => {
    expect(anosDaGrade(HOJE, 2020)).toEqual([2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027]);
    expect(anosDaGrade(HOJE, null)).toEqual([2022, 2023, 2024, 2025, 2026, 2027]);
  });
});

/* CALENDARIO-ANOS-LIVRES (Gabriel 30/11 07:39): a vista Anos anda de 12 em 12 sem limite; 2020 a 2035 se escolhe em duas páginas */
describe('CALENDARIO-ANOS-LIVRES — a página de 12 anos', () => {
  it('abre com o ano na 7ª casa (2026 → 2020–2031) e tem sempre 12 anos', () => {
    expect(inicioDaPaginaDeAnos(2026)).toBe(2020);
    expect(anosDaPagina(2020)).toEqual([2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031]);
    expect(ANOS_POR_PAGINA).toBe(12);
  });
  it('as páginas andam sem limite (nunca presas aos anos com dado): 2008–2019 para trás, 2032–2043 para frente', () => {
    expect(anosDaPagina(2020 - ANOS_POR_PAGINA)[0]).toBe(2008);
    expect(anosDaPagina(2020 + ANOS_POR_PAGINA)).toContain(2035);
  });
  it('2020 numa página e 2035 na seguinte: o rascunho guarda as duas pontas e o rodapé diz "2020 a 2035"', () => {
    const r1 = cliqueNaPeca({ de: null, ate: null, nome: null }, intervaloDoAno(2020));
    const r2 = cliqueNaPeca(r1, intervaloDoAno(2035));
    expect([r2.de, r2.ate]).toEqual(['2020-01-01', '2035-12-31']);
    expect(rotuloDoIntervalo({ de: r2.de ?? '', ate: r2.ate ?? '' })).toBe('2020 a 2035');
  });
});

describe('CALENDARIO-ANOS-LIVRES / "Todos" na caixa — o componente', () => {
  const src = readFileSync('src/components/ui/seletor-de-periodo.tsx', 'utf8');
  const vistaAnos = src.slice(src.indexOf('const vistaAnos'), src.indexOf('/* a safra: o 2º clique'));
  it('as setas da vista Anos estão SEMPRE livres (nenhuma vira null pela lista de anos com dado)', () => {
    expect(vistaAnos).toMatch(/setInicioDosAnos\(\(k\) => k - ANOS_POR_PAGINA\)/);
    expect(vistaAnos).toMatch(/setInicioDosAnos\(\(k\) => k \+ ANOS_POR_PAGINA\)/);
    expect(vistaAnos).not.toMatch(/: null/);
  });
  it('o chip do atalho na régua compacta (10 px, 22 de altura) e a fileira numa linha só (sem flex-wrap)', () => {
    expect(src).toMatch(/const CHIP = '[^']*h-\[22px\][^']*text-\[10px\]/);
    expect(src).not.toMatch(/'flex-wrap px-2 py-1\.5'/); /* a de altura variável saiu */  });
  it('o compacto (Financeiro): até 8 atalhos numa linha, 9+ em 2 linhas fixas; o de 481 px SEMPRE 2 linhas fixas (pela configuração, nunca pelo estado)', () => {
    expect(src).toMatch(/const ATALHOS_NUMA_LINHA = 8;/);
    expect(src).toMatch(/!compacto \? 'h-\[54px\] flex-wrap/);
    expect(src).toMatch(/> ATALHOS_NUMA_LINHA \? 'h-\[46px\] flex-wrap/);
    expect(src).toMatch(/: 'h-\[26px\] flex-nowrap items-center gap-\[2px\] px-1\.5'\)/);
    expect(src).toMatch(/const CHIP_C = '[^']*px-\[4px\]/);
  });
});

describe('PERIODO-MESES-ANOS-01 — os rótulos das faixas', () => {
  it('vários anos inteiros "2024 a 2026"; vários meses inteiros "set/2025 a mar/2026"; o resto, as datas', () => {
    expect(rotuloDoIntervalo({ de: '2024-01-01', ate: '2026-12-31' })).toBe('2024 a 2026');
    expect(rotuloDoIntervalo({ de: '2025-09-01', ate: '2026-03-31' })).toBe('set/2025 a mar/2026');
    expect(rotuloDoIntervalo({ de: '2025-09-01', ate: '2026-03-30' })).toBe('01/09/2025 – 30/03/2026');
    expect(rotuloDoIntervalo({ de: '2025-09-02', ate: '2026-03-31' })).toBe('02/09/2025 – 31/03/2026');
  });
  it('a faixa de safras pelo nome do cadastro; a safra solta, o nome de sempre; fora das safras, nada', () => {
    expect(rotuloDasSafras(SAFRAS[2], SAFRAS[0])).toBe('Safras 24/25 a 26/27 · jul/24–jun/27');
    expect(rotuloDasSafras(SAFRAS[1], SAFRAS[1])).toBe('Safra 25/26 · jul/25–jun/26');
    expect(nomePelasSafras({ de: '2025-07-01', ate: '2026-06-30' }, SAFRAS)).toBe('Safra 25/26 · jul/25–jun/26');
    expect(nomePelasSafras({ de: '2024-07-01', ate: '2027-06-30' }, SAFRAS)).toBe('Safras 24/25 a 26/27 · jul/24–jun/27');
    expect(nomePelasSafras({ de: '2025-07-01', ate: '2026-08-31' }, SAFRAS)).toBeNull();
    expect(nomePelasSafras({ de: '2026-07-01', ate: '2025-06-30' }, SAFRAS)).toBeNull();
  });
});

describe('a leitura das safras do cadastro', () => {
  it('entra só a safra com as duas datas e de uma atividade conhecida; a data é cortada no dia', () => {
    expect(lerSafras([
      { id: 'a', codigo: '26/27-Pec', escopo_negocio: 'pecuaria', data_inicio: '2026-07-01', data_fim: '2027-06-30' },
      { id: 'b', codigo: 'x', escopo_negocio: 'administrativo', data_inicio: '2026-01-01', data_fim: '2026-12-31' },
      { id: 'c', codigo: 'y', escopo_negocio: 'agricultura', data_inicio: null, data_fim: '2027-06-30' },
      { id: 'd', nome: '25/26 Lavoura', escopo_negocio: 'agricultura', data_inicio: '2025-09-01T00:00:00', data_fim: '2026-08-31' },
    ])).toEqual([
      { id: 'a', codigo: '26/27-Pec', atividade: 'pecuaria', de: '2026-07-01', ate: '2027-06-30' },
      { id: 'd', codigo: '25/26 Lavoura', atividade: 'agricultura', de: '2025-09-01', ate: '2026-08-31' },
    ]);
    expect(lerSafras(null)).toEqual([]);
  });
});
