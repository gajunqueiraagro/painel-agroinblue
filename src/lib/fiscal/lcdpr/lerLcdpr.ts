/**
 * LIVRO-CAIXA-ONDA2 · I1 — o LEITOR do arquivo LCDPR (.txt) feito por outro sistema (ex.: Farm Plus), para conferir com o nosso livro.
 * Função pura: não grava nada. Leiaute 1.3 da Receita (COD_VER 0013; Manual ADE COPES 1/2020):
 *   campos separados por "|", sem "|" no início; linha em CRLF; valor só com dígitos e 2 casas implícitas (1.255,42 → 125542);
 *   data ddmmaaaa; mês do Q200 mmaaaa; CPF/CNPJ só dígitos.
 * Linha fora do formato NUNCA some: vai para os avisos com o número da linha e o texto.
 */
import { decodificarPeloCharsetDeclarado } from '@/lib/financeiro/parser/decodificarExtrato';

export type TipoDocLcdpr = 1 | 2 | 3 | 4 | 5 | 6;
export type TipoLancLcdpr = 1 | 2 | 3;

export interface CabecalhoLcdpr { versao: string; cpf: string; nome: string; dtIni: string | null; dtFin: string | null }
export interface ImovelLcdpr { cod: string; cafir: string; nome: string; participacao: number | null }
export interface ContaLcdpr { cod: string; banco: string; nomeBanco: string; agencia: string; numero: string }
export interface LinhaQ100 {
  linha: number; data: string; codImovel: string; codConta: string; numDoc: string; tipoDoc: TipoDocLcdpr | null; hist: string;
  idPartic: string; tipoLanc: TipoLancLcdpr | null; entradaCent: number; saidaCent: number; saldoCent: number;
}
export interface LinhaQ200 { linha: number; mes: string; entradaCent: number; saidaCent: number; saldoCent: number }
export interface AvisoLcdpr { linha: number | null; texto: string; trecho?: string }

export interface LcdprLido {
  cabecalho: CabecalhoLcdpr | null; imoveis: ImovelLcdpr[]; contas: ContaLcdpr[]; q100: LinhaQ100[]; q200: LinhaQ200[];
  qtdLinhasDeclarada: number | null; qtdLinhas: number; avisos: AvisoLcdpr[];
}

/** Quantos campos cada registro tem no leiaute 1.3. */
export const CAMPOS_POR_REGISTRO: Record<string, number> = {
  '0000': 10, '0010': 2, '0030': 10, '0040': 17, '0045': 6, '0050': 7, Q100: 13, Q200: 6, '9999': 7,
};

const soDigitos = (s: string) => s.replace(/\D/g, '');

/** "ddmmaaaa" → "aaaa-mm-dd", conferida (31/02 é erro → null). */
export function dataDoLcdpr(s: string): string | null {
  if (!/^\d{8}$/.test(s)) return null;
  const d = Number(s.slice(0, 2)); const m = Number(s.slice(2, 4)); const a = Number(s.slice(4));
  const dt = new Date(Date.UTC(a, m - 1, d));
  if (dt.getUTCFullYear() !== a || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return `${s.slice(4)}-${s.slice(2, 4)}-${s.slice(0, 2)}`;
}

/**
 * Valor do leiaute → centavos inteiros. "125542" → 125542; vazio → 0. Exportador fora do leiaute ("1.255,42") converte e AVISA.
 * Texto que não é número → null (a linha vai para os avisos).
 */
export function centavosDoLcdpr(s: string): { cent: number; foraDoLeiaute: boolean } | null {
  const t = s.trim();
  if (t === '') return { cent: 0, foraDoLeiaute: false };
  if (/^\d+$/.test(t)) return { cent: Number(t), foraDoLeiaute: false };
  if (/^\d{1,3}(\.\d{3})*,\d{1,2}$/.test(t) || /^\d+,\d{1,2}$/.test(t)) {
    const [i, f] = t.replace(/\./g, '').split(',');
    return { cent: Number(i) * 100 + Number(f.padEnd(2, '0')), foraDoLeiaute: true };
  }
  return null;
}

const tipoDoc = (s: string): TipoDocLcdpr | null => {
  const n = Number(s); return n === 1 || n === 2 || n === 3 || n === 4 || n === 5 || n === 6 ? n : null;
};
const tipoLanc = (s: string): TipoLancLcdpr | null => {
  const n = Number(s); return n === 1 || n === 2 || n === 3 ? n : null;
};

/** Lê o texto já decodificado. */
export function lerLcdpr(texto: string): LcdprLido {
  const out: LcdprLido = { cabecalho: null, imoveis: [], contas: [], q100: [], q200: [], qtdLinhasDeclarada: null, qtdLinhas: 0, avisos: [] };
  const linhas = texto.replace(/^﻿/, '').split(/\r?\n/);
  let valoresForaDoLeiaute = 0;
  const cent = (s: string, n: number, campo: string): number | null => {
    const v = centavosDoLcdpr(s);
    if (v == null) { out.avisos.push({ linha: n, texto: `${campo} não é um valor`, trecho: s }); return null; }
    if (v.foraDoLeiaute) valoresForaDoLeiaute++;
    return v.cent;
  };

  linhas.forEach((bruta, i) => {
    const n = i + 1;
    if (bruta.trim() === '') return;
    out.qtdLinhas++;
    let p = bruta.split('|').map(c => c.trim());
    const reg = p[0];
    const esperado = CAMPOS_POR_REGISTRO[reg];
    if (esperado == null) { out.avisos.push({ linha: n, texto: `registro desconhecido "${reg}"`, trecho: bruta }); return; }
    if (p.length === esperado + 1 && p[esperado] === '') p = p.slice(0, esperado); // "|" sobrando no fim
    if (p.length !== esperado) { out.avisos.push({ linha: n, texto: `${reg} com ${p.length} campos (o leiaute tem ${esperado})`, trecho: bruta }); return; }

    if (reg === '0000') {
      out.cabecalho = { versao: p[2], cpf: soDigitos(p[3]), nome: p[4], dtIni: dataDoLcdpr(p[8]), dtFin: dataDoLcdpr(p[9]) };
      if (p[2] !== '0013') out.avisos.push({ linha: n, texto: `versão do leiaute ${p[2]} (o leitor conhece a 0013)` });
    } else if (reg === '0040') {
      const part = centavosDoLcdpr(p[16]);
      out.imoveis.push({ cod: p[1], cafir: soDigitos(p[4]), nome: p[7], participacao: part == null ? null : part.cent / 100 });
    } else if (reg === '0050') {
      out.contas.push({ cod: p[1], banco: p[3], nomeBanco: p[4], agencia: soDigitos(p[5]), numero: soDigitos(p[6]) });
    } else if (reg === 'Q100') {
      const data = dataDoLcdpr(p[1]);
      const e = cent(p[9], n, 'VL_ENTRADA'); const s = cent(p[10], n, 'VL_SAIDA'); const sl = cent(p[11], n, 'SLD_FIN');
      if (data == null) { out.avisos.push({ linha: n, texto: 'Q100 com data inválida', trecho: bruta }); return; }
      if (e == null || s == null || sl == null) return;
      if ((e > 0) === (s > 0)) out.avisos.push({ linha: n, texto: e > 0 ? 'Q100 com entrada E saída' : 'Q100 sem entrada nem saída', trecho: bruta });
      out.q100.push({
        linha: n, data, codImovel: p[2], codConta: p[3], numDoc: p[4], tipoDoc: tipoDoc(p[5]), hist: p[6], idPartic: soDigitos(p[7]),
        tipoLanc: tipoLanc(p[8]), entradaCent: e, saidaCent: s, saldoCent: p[12] === 'N' ? -sl : sl,
      });
    } else if (reg === 'Q200') {
      const e = cent(p[2], n, 'VL_ENTRADA'); const s = cent(p[3], n, 'VL_SAIDA'); const sl = cent(p[4], n, 'SLD_FIN');
      if (!/^\d{6}$/.test(p[1]) || e == null || s == null || sl == null) { out.avisos.push({ linha: n, texto: 'Q200 fora do formato', trecho: bruta }); return; }
      out.q200.push({ linha: n, mes: `${p[1].slice(2)}-${p[1].slice(0, 2)}`, entradaCent: e, saidaCent: s, saldoCent: p[5] === 'N' ? -sl : sl });
    } else if (reg === '9999') {
      out.qtdLinhasDeclarada = /^\d+$/.test(p[6]) ? Number(p[6]) : null;
    }
  });

  if (valoresForaDoLeiaute > 0) out.avisos.push({ linha: null, texto: `${valoresForaDoLeiaute} valores com vírgula/ponto (fora do leiaute): convertidos` });
  conferir(out);
  return out;
}

/** Lê os bytes pelo mesmo decodificador dos extratos (UTF-8 se válido, senão cp1252/ISO-8859-1). */
export const lerLcdprDosBytes = (bytes: ArrayBuffer) => lerLcdpr(decodificarPeloCharsetDeclarado(bytes));

/** Conferências internas do arquivo — só avisos: o saldo de cada Q100, o Q200 × a soma do Q100 do mês e o total de linhas. */
function conferir(l: LcdprLido): void {
  if (l.cabecalho == null) l.avisos.push({ linha: null, texto: 'arquivo sem o registro 0000 (produtor)' });
  let saldo = 0; let saldoErrado = 0; let primeira: number | null = null;
  for (const q of l.q100) {
    saldo += q.entradaCent - q.saidaCent;
    if (saldo !== q.saldoCent) { saldoErrado++; if (primeira == null) primeira = q.linha; }
  }
  if (saldoErrado > 0) l.avisos.push({ linha: primeira, texto: `saldo do Q100 não confere em ${saldoErrado} linhas (recalculado da 1ª linha do ano)` });
  for (const m of l.q200) {
    const doMes = l.q100.filter(q => q.data.slice(0, 7) === m.mes);
    const e = doMes.reduce((a, q) => a + q.entradaCent, 0); const s = doMes.reduce((a, q) => a + q.saidaCent, 0);
    if (e !== m.entradaCent || s !== m.saidaCent) l.avisos.push({ linha: m.linha, texto: `Q200 de ${m.mes} não bate com a soma do Q100 do mês` });
  }
  if (l.qtdLinhasDeclarada != null && l.qtdLinhasDeclarada !== l.qtdLinhas) {
    l.avisos.push({ linha: null, texto: `9999 declara ${l.qtdLinhasDeclarada} linhas; o arquivo tem ${l.qtdLinhas}` });
  }
}
