/**
 * CPR-LARGURA-01 (Gabriel 03/11 19:50) — a lista da Contas a Pagar e Receber cabe na tela: a régua das colunas, o valor em degraus e o
 * contrato da tela (Descrição, Fornecedor e Subcentro dividem a sobra), lido da FONTE como nos testes irmãos (`cprColunas.p152.test.tsx`).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  degrauDosAlgarismos, larguraDoValorCpr, larguraDosValoresCpr, larguraMinimaCpr, maiorValorCpr, reguaDaCpr, FORNECEDOR_MAXIMO_CPR, SUBCENTRO_MAXIMO_CPR, RECUO_DA_DATA_CPR,
} from '@/lib/financeiro/cprLargura';

/** A lista a 1.280px de janela (barra lateral e margens fora), medida na bancada: 1.094px. */
const LISTA_A_1280 = 1094;

describe('CPR-LAYOUT-03 — UMA coluna Valor e a Saldo, 118px (o mock), crescendo só acima de 8 algarismos', () => {
  it('a largura a 12px negrito cobre "+99.999.999,99" (~103px) dentro dos 118 do mock', () => {
    expect(larguraDoValorCpr(8)).toBeLessThanOrEqual(118);
    expect(larguraDoValorCpr(8)).toBeGreaterThanOrEqual(103);
    /* cresce com o número: 9 e 10 algarismos */
    expect(larguraDoValorCpr(9)).toBeGreaterThan(larguraDoValorCpr(8));
    expect(larguraDoValorCpr(10)).toBeGreaterThan(larguraDoValorCpr(9));
  });

  it('em degraus: até 999.999,99 · até 99.999.999,99 · acima, o próprio número; o piso é 118', () => {
    expect([1, 5, 6, 7, 8, 9, 10].map(degrauDosAlgarismos)).toEqual([6, 6, 6, 8, 8, 9, 10]);
    expect(larguraDosValoresCpr(0)).toEqual({ valor: 118, saldo: 118 });
    expect(larguraDosValoresCpr(113386.53)).toEqual({ valor: 118, saldo: 118 });
    expect(larguraDosValoresCpr(-99999999.99)).toEqual({ valor: 118, saldo: 118 });
    expect(larguraDosValoresCpr(999999999.99)).toEqual({ valor: Math.max(118, larguraDoValorCpr(9)), saldo: Math.max(118, larguraDoValorCpr(9)) });
    /* só um número de 11 algarismos passa dos 118 */
    const w = larguraDoValorCpr(11);
    expect(w).toBeGreaterThan(118);
    expect(larguraDosValoresCpr(99999999999.99)).toEqual({ valor: w, saldo: w });
  });
});

describe('a lista cabe a 1.280px', () => {
  it('normal e ampliado, até 99.999.999,99, com Descrição, Fornecedor e Subcentro no mínimo', () => {
    for (const ampliado of [false, true]) for (const v of [0, 113386.53, 99999999.99]) {
      expect(larguraMinimaCpr(reguaDaCpr(ampliado, v)), `${ampliado ? 'ampliado' : 'normal'} ${v}`).toBeLessThanOrEqual(LISTA_A_1280);
    }
    /* CPR-LAYOUT-04 — a conta: 27 de moldura + as colunas (Comp. 46 + Banco 70 + NF 72 + Status 70 + 118 + 118; Venc. saiu) + 3 × 95 +
       4px por vão. CPR-REGUA-01: + a Forma (40) e o vão dela (7 colunas + as 3 de texto = 9 vãos) */
    /* HOTFIX CPR-REGUA (02/12): Banco 56, NF 62, texto mínimo 75 */
    /* CPR-REGUA-03: moldura 15 (px-1.5), Comp. 44, Banco 60, NF 58, Status 62 */
    /* CPR-REGUA-04: Comp. 44 + 8 de recuo da data, Status 66 (o selo a 9 com 4px de lado) */
    /* UI-CLEAN-01 (6, Gabriel 15:42): Comp. VOLTA a MM/AA (32 + 8 de recuo) e Venc. VOLTA (DD/MM/AA, 44) — R1: competência antes do vencimento */
    expect(larguraMinimaCpr(reguaDaCpr(false, 0))).toBe(15 + (40 + 44 + 60 + 58 + 40 + 66 + 118 + 118) + 3 * 75 + 4 * 10);
    expect(reguaDaCpr(false, 0)).toMatchObject({ comp: 40, venc: 44, banco: 60 });
  });
  /* HOTFIX CPR-REGUA (Gabriel 02/12 14:21, a tela dele: 1168 com a barra lateral ABERTA — a lista tem 990px; com a aprovação pedia 1.146) */
  it('a 1168 com a barra aberta (990px de lista): cabe COM a aprovação, até 99.999.999,99', () => {
    for (const v of [0, 113386.53, 99999999.99]) expect(larguraMinimaCpr(reguaDaCpr(false, v, true)), `aprovação ${v}`).toBeLessThanOrEqual(990);
    expect(reguaDaCpr(false, 0, true)).toMatchObject({ sel: 20, aprov: 56, lancado: 56 });
  });
});

describe('o maior valor do período', () => {
  it('varre linhas, série e rodapé (aninhados), em módulo', () => {
    const serie = { inicial: { saldo: 5000 }, dias: [{ pagar: { valor: 10, contas: 1 }, saldo: -113386.53 }], fim: null };
    expect(maiorValorCpr([{ valor: 435.75 }, { valor: 990 }], serie, { totalPagar: 2000 })).toBe(113386.53);
    expect(maiorValorCpr()).toBe(0);
  });
});

describe('a tela (lida da fonte)', () => {
  const tela = readFileSync(resolve(__dirname, '../../components/financeiro-v2/ContasPagarReceberTab.tsx'), 'utf8');
  const cab = tela.slice(tela.indexOf('data-testid="cpr-cabecalho"'), tela.indexOf('{/* CAIXA INICIAL'));
  const linha = tela.slice(tela.indexOf('            key={chaveDaLinhaCpr(l)}'), tela.indexOf('{/* CPR-AJUSTES-20-10 — a ÚLTIMA linha do dia'));

  it('CPR-LAYOUT-03 (ponto 8): a Descrição fica com a sobra (o dobro), Fornecedor e Subcentro param no tamanho (CPR-REGUA-03: 240 / 210)', () => {
    expect(tela).toContain("const ESTICA_DESCRICAO: CSSProperties = { flex: '2 1 0', minWidth: 0 };");
    expect(tela).toContain("const ESTICA_FORNECEDOR: CSSProperties = { flex: '1 1 0', minWidth: 0, maxWidth: FORNECEDOR_MAXIMO_CPR };");
    expect(tela).toContain("const ESTICA_SUBCENTRO: CSSProperties = { flex: '1 1 0', minWidth: 0, maxWidth: SUBCENTRO_MAXIMO_CPR };");
    expect(cab).toContain("cabecalhoOrdenavel('fornecedor', ESTICA_FORNECEDOR)");
    expect(cab).toContain("cabecalhoOrdenavel('subcentro', ESTICA_SUBCENTRO)");
    expect(linha).toContain('<span style={ESTICA_FORNECEDOR} className="truncate text-foreground" title={fornecedor}');
    /* CPR-REGUA-03 (6): o Subcentro a 9px (secundário) */
    expect(linha).toContain("<span style={ESTICA_SUBCENTRO} className={cn(FONTE_SECUNDARIA, 'truncate text-foreground')} title={l.subcentro || '—'}");
  });

  it('a régua vem do maior valor do período (recorte e série) e a largura mínima é a dela; o teto só cresce no mesmo cliente/período/conta', () => {
    expect(tela).toContain('const r0 = reguaDaCpr(ampliado, maiorValor, aprovacao.ligado);');
    expect(tela).toContain('const agora = maiorValorCpr(recorte, serie);');
    /* as pílulas filtram na consulta: desligar uma nunca estreita a régua */
    expect(tela).toContain('const valor = tetoDoValor.current.chave === chave ? Math.max(tetoDoValor.current.valor, agora) : agora;');
    expect(tela).toContain("const chave = `${clienteId ?? ''}|${periodo.de}|${periodo.ate}|${contaSel ?? ''}`;");
    expect(tela).toContain('style={{ minWidth: larguraMinimaCpr(regua) }}');
    expect(tela).not.toContain('LARGURA_MINIMA_NORMAL');
  });
});

describe('CPR-REGUA-03 (Gabriel 02/12 17:55) — a régua da homologação', () => {
  it('Fornecedor e Subcentro mais largos; recuo menor; Status estreito; ainda cabe a 1168 com a barra aberta COM a aprovação', () => {
    expect(FORNECEDOR_MAXIMO_CPR).toBe(240);
    expect(SUBCENTRO_MAXIMO_CPR).toBe(210);
    const r = reguaDaCpr(false, 0, true);
    expect(r.status).toBe(66);
    expect(larguraMinimaCpr(r)).toBeLessThanOrEqual(990);
    /* o recuo: a lista sem aprovação no mínimo = 15 de moldura (px-1.5 + o filete) */
    expect(larguraMinimaCpr(reguaDaCpr(false, 0)) - (40 + 44 + 60 + 58 + 40 + 66 + 118 + 118) - 3 * 75 - 4 * 10).toBe(15);
  });
});

describe('CPR-REGUA-04 (Gabriel 03/12 06:03 / 06:14) — o recuo da data e os selos', () => {
  const tela = readFileSync(resolve(__dirname, '../../components/financeiro-v2/ContasPagarReceberTab.tsx'), 'utf8');
  it('(2) a data começa 8px depois do texto da linha do dia: o recuo mora DENTRO da Comp. (célula e cabeçalho)', () => {
    expect(RECUO_DA_DATA_CPR).toBe(8);
    expect(reguaDaCpr(false, 0).comp).toBe(32 + RECUO_DA_DATA_CPR); /* UI-CLEAN-01: Comp. em MM/AA */
    expect(tela).toContain('<span style={{ ...larg(regua.comp), paddingLeft: RECUO_DA_DATA_CPR }}');
    expect(tela).toContain("{cabecalhoOrdenavel('comp', { ...larg(regua.comp), paddingLeft: RECUO_DA_DATA_CPR })}");
  });
  it('(2) a coluna da caixa de seleção só em "Para aprovar" (fora dela os 20px empurravam a data)', () => {
    expect(tela).toContain("const r = etapaAtiva && etapa === 'aprovar' ? r0 : { ...r0, sel: undefined };");
  });
  it('(3) Status e Aprov.: o selo a 9px, 16px de altura, 4px de lado', () => {
    expect(tela).toContain("const SELO_CPR = 'inline-block h-4 whitespace-nowrap px-1 text-[9px] leading-[16px]';");
    expect(tela).toContain("return <span className={cn(SELO_CPR, 'rounded-full font-semibold', COR_DO_CHIP[c.tom])}");
    expect(tela).toMatch(/SELO_CPR,\n\s+STATUS_FILTRO_COR\[status\]/);
  });
});
