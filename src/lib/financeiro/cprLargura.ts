/**
 * CPR-LARGURA-01 (Gabriel 03/11 19:50) — A LISTA DA CONTAS A PAGAR E RECEBER CABE NA TELA, sem barra horizontal, de 1.280px para cima.
 *
 * Regra de 21/10: coluna curta pelo maior texto; a sobra é da Descrição, do Fornecedor e do Subcentro (dividem em partes iguais, uma
 * linha, "…" e o inteiro no `title`). Datas, NF e Status justos; A receber, A pagar e Saldo na largura do MAIOR VALOR do período.
 *
 * ⚠ AS LARGURAS FORAM MEDIDAS na bancada (Chromium, a fonte da casa), não arbitradas:
 *   - data dd/mm/aa a 9,5px: 43,9 → 46 · "NF 000.000.000" a 9,5px: 75,9 → 76 · a pílula "Programado" a 9px com px-0.5: 56,3 → 58;
 *   - valor da FAIXA (11px negrito, o mais largo dos três lugares): "▼ R$ 9,99" 55,8 · cada algarismo 7,35 · cada ponto de milhar 3,3 ·
 *     o "−" do saldo 7,4 (ex.: "▼ −R$ 999.999,99" = 103,3; "▼ −R$ 99.999.999,99" = 121,3).
 * ⚠ O VALOR VAI EM DEGRAUS, nunca algarismo a algarismo: até R$ 999.999,99 · até R$ 99.999.999,99 · acima, pelo número. O maior valor
 *   sai do período (as linhas, a série do saldo e os totais). As pílulas de status filtram NA CONSULTA: a tela guarda o teto, que só
 *   CRESCE enquanto cliente, período e conta são os mesmos — desligar uma pílula nunca estreita a régua (NADA SE DESLOCA).
 */

/*
 * CPR-LAYOUT-03 (mock aprovado 15/11 11:25) — A RÉGUA DO MOCK: Comp. · Venc. · Descrição (a sobra) · Fornecedor (até 200) · Subcentro
 * (até 170) · NF · Status · UMA coluna Valor (118, + verde / − vermelho) · Saldo (118). Saem as colunas Pgto. e a dos selos (o selo do
 * vínculo vai na frente da descrição, como no mock; a data do pagamento vai no `title` da linha paga).
 *   - datas a 10,5px ("16/11/26" ~46px) → 48 · NF a 10px só o número (até "999.999.999" ~62px) → 72 · a pílula do status a 10,5px
 *     ("Programado" ~62px + 2px) → 70;
 *   - o VALOR a 12px (a linha) e 12px negrito (dia e fim do período): "+99.999.999,99" ≈ 103px → a coluna tem 118 (o mock); acima de
 *     8 algarismos ela cresce pelo número, em degraus como antes (NADA SE DESLOCA: o teto só cresce no mesmo cliente/período/conta).
 */
/*
 * CPR-LAYOUT-04 (Gabriel 24/11 07:28, print NJ dezembro) — a linha a 11px (datas 10px cinza; cabeçalho 10,5; faixas 12 negrito) e 22px de
 * altura; a coluna Venc. SAI (a data já está na faixa do dia) — `venc: 0`, o campo fica para quem lê a régua inteira; Comp. a 10px
 * ("16/11/26" ~42px) → 46; entra o BANCO (a conta de saída, pelo apelido curto: "Sic. Pes.", ~70px, o nome inteiro no `title`). A sobra
 * vai para Descrição e Fornecedor. O valor segue medido a 12px negrito (a faixa do dia e o fim do período, o lugar mais largo).
 */
export interface Regua {
  comp: number; venc: number; banco: number; safra: number; faz: number;
  nf: number; status: number; valor: number; saldo: number;
  /** CPR-REGUA-01 — a Forma (o ponto 8 + a sigla "Bol"/"Pix"/"TED" a 10px; a mesma célula da lista de Lançamentos), antes do Status */
  forma: number;
  /** BPO-FUNCIONAR-01 (aditivo; Code 6 07:13) — SÓ com a aprovação ligada: a caixa de seleção (antes de Comp.), a Aprovação e o
   *  Lançado por (entre Status e Valor: as faixas alinham pelo Valor/Saldo à direita). Ausentes = a CPR de sempre, byte a byte. */
  sel?: number; aprov?: number; lancado?: number;
}

/** as larguras fixas das colunas da aprovação (o chip "Aprovado · regra" e "Amanda · 20/11" medidos a 12px) */
/* HOTFIX CPR-REGUA (Gabriel 02/12 14:21, a tela dele: 1168 com a barra lateral ABERTA) — a lista rolava para o lado com a aprovação (pedia
   1.146, tinha 990). Selos CURTOS: a Aprovação em 56 ("Aguard.", "Sem doc.", "Aprov.", "Regra", "Recus."; o inteiro no title) e o Lançado
   por em 56 (o nome com "…" + a data dd/mm, que nunca corta). */
export const DA_APROVACAO_CPR: Readonly<Required<Pick<Regua, 'sel' | 'aprov' | 'lancado'>>> = { sel: 20, aprov: 56, lancado: 56 };

/** As colunas fixas que não dependem do valor. */
/* HOTFIX CPR-REGUA (02/12) — Banco 56 (o apelido tem até 8: FIN-LISTA-CONTA-01) e NF 62 ("999.999.999" a 10px ~57) */
/* CPR-REGUA-03 (02/12 17:55): data a 9px ("16/11/26" medido 42) → Comp. 44; (9) o apelido automático ("Sicredi Lav", "Visa ••3146") a 9px ~50 → Banco 60;
   (6) a NF em 000.000.000 a 9px (~50) → 58; (7) o Status estreito: a pílula "Programado" a 9,5px (medida 59) → 62 (era 70) */
/* CPR-REGUA-04 (2) (Gabriel 06:14) — a data começa ~8px depois do texto da linha do dia: Comp. leva o recuo DENTRO da coluna (44 + 8);
   (3) o selo do Status a 9px com 4px de cada lado: "Programado" ~56 + 8 → 66 */
export const RECUO_DA_DATA_CPR = 8;
/* UI-CLEAN-01 (6, Gabriel 15:42) — Comp. e Venc. VOLTAM como colunas (R1: competência antes do vencimento): Comp. "12/26" (MM/AA, 9px ~24px)
   e Venc. "04/12/26" (DD/MM/AA ~36px) → 32 + recuo e 44; a sobra sai das de texto (Descrição/Fornecedor levam "…" + title). */
const FIXAS: Readonly<Pick<Regua, 'comp' | 'venc' | 'banco' | 'nf' | 'status' | 'forma'>> = { comp: 32 + RECUO_DA_DATA_CPR, venc: 44, banco: 60, nf: 58, status: 66, forma: 40 };
/** O ampliado é a MESMA régua + Safra e Faz. (P152, Gabriel 28/10 15:34, D2). */
const DO_AMPLIADO: Readonly<Pick<Regua, 'safra' | 'faz'>> = { safra: 56, faz: 26 };
/** A coluna Valor e a Saldo do mock (118px) — o piso. */
export const VALOR_DO_MOCK_CPR = 118;
/** Fornecedor e Subcentro: até o tamanho do mock; abaixo disso dividem a sobra com a Descrição (que leva o dobro). */
/* CPR-REGUA-03 (5): Fornecedor e Subcentro MAIS LARGOS (200 → 240, 170 → 210) */
export const FORNECEDOR_MAXIMO_CPR = 240;
export const SUBCENTRO_MAXIMO_CPR = 210;
/** Descrição, Fornecedor e Subcentro: cada um nunca abaixo disto (a lista só rola na horizontal abaixo disso). */
/* HOTFIX CPR-REGUA (02/12): 95 → 75 — a 1168 com a barra aberta e a aprovação, Descrição/Fornecedor/Subcentro cedem ("…" + title) */
export const TEXTO_MINIMO_CPR = 75;
/** CPR-REGUA-03 (1): o recuo até a data — px-1.5 da linha (12) + o filete de 3px (era px-3: 27). */
const MOLDURA = 15;
const VAO = 4;

/** Os algarismos da parte inteira de |v| ("0,00" tem 1). */
const algarismos = (v: number): number => String(Math.trunc(Math.abs(Math.round(v * 100) / 100))).length;
/** O degrau: até 6 algarismos (999.999,99) · até 8 (99.999.999,99) · acima, o próprio número. */
export const degrauDosAlgarismos = (n: number): number => (n <= 6 ? 6 : n <= 8 ? 8 : n);

/** A largura do valor a 12px negrito, com o sinal ("+" ou "−") e sem "R$": 7,7 por algarismo, 3,4 por ponto/vírgula, 8 de folga. */
export function larguraDoValorCpr(algs: number): number {
  const pontos = Math.floor((algs - 1) / 3);
  return Math.ceil(7.7 * (algs + 2) + 3.4 * (pontos + 1) + 7.7 + 8);
}

/** A coluna Valor e a Saldo para o maior valor do período: 118 (o mock) ou mais, se o número pedir. */
export function larguraDosValoresCpr(maiorValor: number): Pick<Regua, 'valor' | 'saldo'> {
  const w = Math.max(VALOR_DO_MOCK_CPR, larguraDoValorCpr(degrauDosAlgarismos(algarismos(maiorValor))));
  return { valor: w, saldo: w };
}

/** A régua do modo, para o maior valor do período. */
export function reguaDaCpr(ampliado: boolean, maiorValor: number, aprovacao = false): Regua {
  const base: Regua = { ...FIXAS, safra: ampliado ? DO_AMPLIADO.safra : 0, faz: ampliado ? DO_AMPLIADO.faz : 0, ...larguraDosValoresCpr(maiorValor) };
  return aprovacao ? { ...base, ...DA_APROVACAO_CPR } : base;
}

/** As colunas fixas, na ordem do cabeçalho (sem as de texto). */
export function colunasFixasCpr(r: Regua): number[] {
  return [r.sel ?? 0, r.comp, r.venc, r.banco, r.safra, r.faz, r.nf, r.forma, r.status, r.aprov ?? 0, r.lancado ?? 0, r.valor, r.saldo].filter((x) => x > 0);
}

/** A largura mínima da lista: a moldura, as colunas da régua, as três de texto no mínimo e 4px por vão. Abaixo dela a lista rola. */
export function larguraMinimaCpr(r: Regua): number {
  const colunas = colunasFixasCpr(r);
  return MOLDURA + colunas.reduce((a, b) => a + b, 0) + 3 * TEXTO_MINIMO_CPR + VAO * (colunas.length + 3 - 1);
}

/**
 * O MAIOR |valor| que a lista pode desenhar no período: varre os números de tudo o que a tela soma (as linhas, a série do saldo, o
 * rodapé). Varre o objeto inteiro de propósito: um total novo na série entra sem ninguém lembrar de pôr aqui.
 */
export function maiorValorCpr(...fontes: readonly unknown[]): number {
  let maior = 0;
  const vistos = new Set<object>();
  const varrer = (x: unknown): void => {
    if (typeof x === 'number') { if (Number.isFinite(x) && Math.abs(x) > maior) maior = Math.abs(x); return; }
    if (x === null || typeof x !== 'object' || vistos.has(x)) return;
    vistos.add(x);
    if (Array.isArray(x)) { for (const y of x) varrer(y); return; }
    if (x instanceof Set || x instanceof Map) return;
    for (const y of Object.values(x)) varrer(y);
  };
  for (const f of fontes) varrer(f);
  return maior;
}
