/**
 * LCDPR-F3 · etapa 1 (plano 29/11, datas 30/11 18:35) — o GERADOR do .txt do LCDPR (leiaute 1.3, COD_VER 0013, ADE COPES 1/2020) e a VALIDAÇÃO
 * do que o PVA confere. Funções PURAS: os dados chegam prontos (a leitura do banco é a etapa 2, `fn_lcdpr_dados`); nada grava.
 * O inverso do leitor do Code 3 (`lerLcdpr.ts`, as MESMAS constantes): gerar → ler → igual é a prova.
 *   · campos por "|", sem "|" no início nem no fim; linha em CRLF; valor só com dígitos e 2 casas implícitas; data ddmmaaaa; mês mmaaaa.
 *   · texto: sem "|" nem quebra de linha (o separador e o fim de linha do leiaute), espaços seguidos viram um.
 * Decisões aprovadas (Chat 18:15, plano 29/11):
 *   D2 — 0010 por titular/ano (padrão 1 = livro caixa) · D3 — TIPO_DOC pelo anexo, sem documento = 6 · D4 — lançamento de imóvel com mais de um
 *   titular entra no .txt de cada um pela PARTE dele (`parteDoTitular`, centavo inteiro; o resto do arredondamento fica no último titular).
 */
import { CAMPOS_POR_REGISTRO, type TipoDocLcdpr, type TipoLancLcdpr } from './lerLcdpr';

export interface EnderecoLcdpr {
  logradouro: string | null; numero: string | null; complemento: string | null; bairro: string | null;
  uf: string | null; codMunIbge: string | null; cep: string | null;
}
export interface ContraparteLcdpr { tipo: 1 | 2 | 3 | 4 | 5 | 6; documento: string; nome: string; percentual: number }
export interface ImovelParaGerar {
  cod: string; cib: string | null; caepf: string | null; ie: string | null; nome: string; endereco: EnderecoLcdpr;
  /** TIPO_EXPLORACAO 1–6 (1 próprio · 2 arrendado · 3 parceria · 4 comodato · 5 condomínio · 6 outros) */
  tipoExploracao: 1 | 2 | 3 | 4 | 5 | 6;
  /** participação do titular (0–100, 2 casas) */
  participacao: number;
  contrapartes: ContraparteLcdpr[];
}
export interface ContaParaGerar { cod: string; banco: string; nomeBanco: string; agencia: string; numero: string }
export interface LancamentoParaGerar {
  data: string; codImovel: string; codConta: string; numDoc: string | null; tipoDoc: TipoDocLcdpr; hist: string; idPartic: string | null;
  tipoLanc: TipoLancLcdpr; entradaCent: number; saidaCent: number;
}
export interface DadosDoLcdpr {
  produtor: { cpf: string; nome: string; situacaoInicio: 0 | 1 | 2; situacaoEspecial: 0 | 1 | 2 | 3 | 4; dataSituacaoEspecial: string | null };
  periodo: { inicio: string; fim: string };
  /** D2: por titular/ano, padrão 1 */
  formaApuracao: 1 | 2;
  endereco: EnderecoLcdpr & { telefone: string | null; email: string | null };
  imoveis: ImovelParaGerar[];
  contas: ContaParaGerar[];
  lancamentos: LancamentoParaGerar[];
  contador: { nome: string; cpfCnpj: string; crc: string; email: string | null; fone: string | null } | null;
}

export const soDigitos = (s: string | null | undefined) => (s ?? '').replace(/\D/g, '');
/** texto do leiaute: sem o separador nem quebra de linha */
export const textoDoLeiaute = (s: string | null | undefined) => (s ?? '').replace(/[|\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
/** "aaaa-mm-dd" → "ddmmaaaa" */
export const dataDoLeiaute = (iso: string | null | undefined) => (iso ? `${iso.slice(8, 10)}${iso.slice(5, 7)}${iso.slice(0, 4)}` : '');
/** centavos → "125542" (sempre positivo; o sinal vai no NAT) */
export const valorDoLeiaute = (cent: number) => String(Math.abs(Math.round(cent)));
/** percentual 0–100 com 2 casas → "10000" */
export const percentualDoLeiaute = (p: number) => String(Math.round(p * 100));

/** D4 — a parte do titular de um valor (centavo inteiro). As partes de N titulares somam o total: o último leva o resto. */
export function partesDosTitulares(valorCent: number, participacoes: readonly number[]): number[] {
  const partes = participacoes.map((p) => Math.floor((valorCent * Math.round(p * 100)) / 10000));
  const resto = valorCent - partes.reduce((a, b) => a + b, 0);
  if (partes.length) partes[partes.length - 1] += resto;
  return partes;
}

const linha = (reg: string, campos: (string | number)[]) => {
  const l = [reg, ...campos.map(String)];
  if (l.length !== CAMPOS_POR_REGISTRO[reg]) throw new Error(`${reg}: ${l.length} campos (o leiaute tem ${CAMPOS_POR_REGISTRO[reg]})`);
  return l.join('|');
};

export interface LcdprGerado { texto: string; linhas: number; q100: number; saldoFinalCent: number }

/** O .txt. Q100 na ordem da data (estável: a ordem de chegada no mesmo dia), saldo acumulado desde o início do período; Q200 por mês com lançamento. */
export function gerarLcdpr(d: DadosDoLcdpr): LcdprGerado {
  const ls: string[] = [];
  const p = d.produtor; const e = d.endereco;
  ls.push(linha('0000', ['LCDPR', '0013', soDigitos(p.cpf), textoDoLeiaute(p.nome), p.situacaoInicio, p.situacaoEspecial,
    dataDoLeiaute(p.dataSituacaoEspecial), dataDoLeiaute(d.periodo.inicio), dataDoLeiaute(d.periodo.fim)]));
  ls.push(linha('0010', [d.formaApuracao]));
  ls.push(linha('0030', [textoDoLeiaute(e.logradouro), textoDoLeiaute(e.numero), textoDoLeiaute(e.complemento), textoDoLeiaute(e.bairro),
    textoDoLeiaute(e.uf), soDigitos(e.codMunIbge), soDigitos(e.cep), soDigitos(e.telefone), textoDoLeiaute(e.email)]));
  for (const i of d.imoveis) {
    const a = i.endereco;
    ls.push(linha('0040', [i.cod, 'BR', 'BRL', soDigitos(i.cib), soDigitos(i.caepf), soDigitos(i.ie), textoDoLeiaute(i.nome), textoDoLeiaute(a.logradouro),
      textoDoLeiaute(a.numero), textoDoLeiaute(a.complemento), textoDoLeiaute(a.bairro), textoDoLeiaute(a.uf), soDigitos(a.codMunIbge), soDigitos(a.cep),
      i.tipoExploracao, percentualDoLeiaute(i.participacao)]));
    for (const c of i.contrapartes) ls.push(linha('0045', [i.cod, c.tipo, soDigitos(c.documento), textoDoLeiaute(c.nome), percentualDoLeiaute(c.percentual)]));
  }
  for (const c of d.contas) ls.push(linha('0050', [c.cod, 'BR', soDigitos(c.banco).padStart(3, '0'), textoDoLeiaute(c.nomeBanco), soDigitos(c.agencia), soDigitos(c.numero)]));

  const ordem = d.lancamentos.map((l, k) => ({ l, k })).sort((a, b) => (a.l.data < b.l.data ? -1 : a.l.data > b.l.data ? 1 : a.k - b.k)).map((x) => x.l);
  let saldo = 0;
  const meses = new Map<string, { e: number; s: number; saldo: number }>();
  for (const l of ordem) {
    saldo += l.entradaCent - l.saidaCent;
    ls.push(linha('Q100', [dataDoLeiaute(l.data), l.codImovel, l.codConta, textoDoLeiaute(l.numDoc), l.tipoDoc, textoDoLeiaute(l.hist), soDigitos(l.idPartic),
      l.tipoLanc, valorDoLeiaute(l.entradaCent), valorDoLeiaute(l.saidaCent), valorDoLeiaute(saldo), saldo < 0 ? 'N' : 'P']));
    const m = `${l.data.slice(5, 7)}${l.data.slice(0, 4)}`;
    const t = meses.get(m) ?? { e: 0, s: 0, saldo: 0 };
    meses.set(m, { e: t.e + l.entradaCent, s: t.s + l.saidaCent, saldo });
  }
  for (const [m, t] of meses) ls.push(linha('Q200', [m, valorDoLeiaute(t.e), valorDoLeiaute(t.s), valorDoLeiaute(t.saldo), t.saldo < 0 ? 'N' : 'P']));
  const c = d.contador;
  ls.push(linha('9999', [textoDoLeiaute(c?.nome), soDigitos(c?.cpfCnpj), textoDoLeiaute(c?.crc), textoDoLeiaute(c?.email), soDigitos(c?.fone), ls.length + 1]));
  return { texto: ls.join('\r\n'), linhas: ls.length, q100: ordem.length, saldoFinalCent: saldo };
}

/* ── validação (o que o PVA recusa e dá para conferir antes) ─────────────────────────────────────────────────────────────────────────── */

export interface ErroLcdpr { registro: string; campo: string; chave: string | null; texto: string }

export function cpfValido(cpf: string): boolean {
  const d = soDigitos(cpf);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const dv = (n: number) => { let s = 0; for (let i = 0; i < n; i++) s += Number(d[i]) * (n + 1 - i); const r = (s * 10) % 11; return r === 10 ? 0 : r; };
  return dv(9) === Number(d[9]) && dv(10) === Number(d[10]);
}
export function cnpjValido(cnpj: string): boolean {
  const d = soDigitos(cnpj);
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false;
  const dv = (n: number) => { const pesos = n === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const s = pesos.reduce((a, w, i) => a + Number(d[i]) * w, 0); const r = s % 11; return r < 2 ? 0 : 11 - r; };
  return dv(12) === Number(d[12]) && dv(13) === Number(d[13]);
}
export const documentoValido = (s: string | null | undefined) => { const d = soDigitos(s); return d.length === 11 ? cpfValido(d) : d.length === 14 ? cnpjValido(d) : false; };

/** código IBGE da UF (os 2 primeiros dígitos do município) */
const UF_IBGE: Record<string, string> = { RO: '11', AC: '12', AM: '13', RR: '14', PA: '15', AP: '16', TO: '17', MA: '21', PI: '22', CE: '23', RN: '24',
  PB: '25', PE: '26', AL: '27', SE: '28', BA: '29', MG: '31', ES: '32', RJ: '33', SP: '35', PR: '41', SC: '42', RS: '43', MS: '50', MT: '51', GO: '52', DF: '53' };
/** IBGE do município: 7 dígitos e o prefixo da UF. (O DV do 7º dígito entra quando a tabela oficial estiver no banco — D1.) */
export const ibgeConfere = (cod: string | null | undefined, uf: string | null | undefined) => {
  const c = soDigitos(cod); return c.length === 7 && !!uf && UF_IBGE[uf.toUpperCase()] === c.slice(0, 2);
};
/** CIB/NIRF: 8 dígitos. ⚠ o dígito verificador NÃO é conferido ainda: o algoritmo entra só depois de provado contra CIBs reais (pendência declarada). */
export const cibConfere = (cib: string | null | undefined) => soDigitos(cib).length === 8;

export function validarLcdpr(d: DadosDoLcdpr): ErroLcdpr[] {
  const er: ErroLcdpr[] = [];
  const add = (registro: string, campo: string, chave: string | null, texto: string) => er.push({ registro, campo, chave, texto });
  if (!cpfValido(d.produtor.cpf)) add('0000', 'CPF', null, 'CPF do produtor inválido');
  if (!textoDoLeiaute(d.produtor.nome)) add('0000', 'NOME', null, 'nome do produtor vazio');
  if (!(d.periodo.inicio <= d.periodo.fim) || d.periodo.inicio.slice(0, 4) !== d.periodo.fim.slice(0, 4)) add('0000', 'DT_INI/DT_FIN', null, 'período fora de um mesmo ano');
  const e = d.endereco;
  if (!textoDoLeiaute(e.logradouro)) add('0030', 'ENDERECO', null, 'endereço do produtor vazio');
  if (!ibgeConfere(e.codMunIbge, e.uf)) add('0030', 'COD_MUN', null, 'código IBGE do município do produtor ausente ou de outra UF');
  if (soDigitos(e.cep).length !== 8) add('0030', 'CEP', null, 'CEP do produtor sem 8 dígitos');
  const imoveis = new Set<string>();
  for (const i of d.imoveis) {
    if (imoveis.has(i.cod)) add('0040', 'COD_IMOVEL', i.cod, 'código de imóvel repetido');
    imoveis.add(i.cod);
    if (!cibConfere(i.cib)) add('0040', 'CAD_ITR', i.cod, 'CIB/NIRF do imóvel ausente ou sem 8 dígitos');
    if (!ibgeConfere(i.endereco.codMunIbge, i.endereco.uf)) add('0040', 'COD_MUN', i.cod, 'código IBGE do município do imóvel ausente ou de outra UF');
    if (soDigitos(i.endereco.cep).length !== 8) add('0040', 'CEP', i.cod, 'CEP do imóvel sem 8 dígitos');
    if (!(i.participacao > 0 && i.participacao <= 100)) add('0040', 'PARTICIPACAO', i.cod, 'participação fora de 0–100%');
    const soma = Math.round((i.participacao + i.contrapartes.reduce((a, c) => a + c.percentual, 0)) * 100);
    const precisa = i.participacao < 100 || i.tipoExploracao !== 1;
    if (precisa && i.contrapartes.length === 0) add('0045', 'CONTRAPARTE', i.cod, 'imóvel com participação < 100% ou não próprio sem o terceiro (0045)');
    else if (i.contrapartes.length && soma !== 10000) add('0045', 'PERC_CONTRAPARTE', i.cod, `participação + terceiros somam ${(soma / 100).toFixed(2)}%, não 100%`);
    for (const c of i.contrapartes) if (!documentoValido(c.documento)) add('0045', 'ID_CONTRAPARTE', i.cod, `documento do terceiro ${textoDoLeiaute(c.nome)} inválido`);
  }
  const contas = new Set(d.contas.map((c) => c.cod));
  for (const [k, l] of d.lancamentos.entries()) {
    const chave = `${l.data}#${k + 1}`;
    if (l.data < d.periodo.inicio || l.data > d.periodo.fim) add('Q100', 'DATA', chave, 'lançamento fora do período');
    if (!imoveis.has(l.codImovel)) add('Q100', 'COD_IMOVEL', chave, `imóvel ${l.codImovel} não declarado no 0040`);
    if (l.codConta !== '000' && !contas.has(l.codConta)) add('Q100', 'COD_CONTA', chave, `conta ${l.codConta} não declarada no 0050`);
    if ((l.entradaCent > 0) === (l.saidaCent > 0)) add('Q100', 'VL_ENTRADA/VL_SAIDA', chave, 'tem de ter entrada OU saída');
    if (l.entradaCent < 0 || l.saidaCent < 0) add('Q100', 'VL_ENTRADA/VL_SAIDA', chave, 'valor negativo');
    if (!textoDoLeiaute(l.hist)) add('Q100', 'HIST', chave, 'histórico vazio');
    if (l.idPartic && !documentoValido(l.idPartic)) add('Q100', 'ID_PARTIC', chave, 'CPF/CNPJ do participante inválido');
  }
  if (!d.contador) add('9999', 'IDENT_NOM', null, 'sem o contador (o 9999 exige)');
  else {
    if (!documentoValido(d.contador.cpfCnpj)) add('9999', 'IDENT_CPF_CNPJ', null, 'CPF/CNPJ do contador inválido');
    if (!textoDoLeiaute(d.contador.crc)) add('9999', 'IND_CRC', null, 'CRC do contador vazio');
  }
  return er;
}
