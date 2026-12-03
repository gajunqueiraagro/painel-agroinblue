/**
 * FIN-LISTA-CONTA-01 (mock v1 aprovado na opção A, Gabriel 02/12 10:06) — o APELIDO CURTO da conta na coluna "Conta" das listas
 * (Lançamentos, CPR, Conciliação): até 8 caracteres; o nome inteiro vai no `title`. PURO.
 *  - Com `apelido` no cadastro (lote 115690), ele.
 *  - Sem ele, a SIGLA AUTOMÁTICA: banco curto + o que distingue ("SIC LAV", "SIC PES", "ITAÚ BBA", "CX VIR"); "Banco do Brasil" = "BB CC";
 *    cartão = banco + o final de 4 dígitos ("SIC 3114", "BB 3146" — do número da conta, ou do "final 3114" do nome).
 * ⚠ O `codigo_conta` NÃO serve (é "01", "02"… repetido entre cartão e conta corrente).
 */
export const MAX_APELIDO = 8;

/* CPR-REGUA-03 (9) (Gabriel 02/12 17:55: "CART CAR" para o Cartão Elo do Agnaldo não diz nada) — a sigla automática deixa de ser SIGLA
   INVENTADA: é o BANCO/BANDEIRA pelo nome curto de todo dia + o que distingue ("Sicredi Lav", "BB CC", "Bradesco Tit") e, no cartão, a
   bandeira ou o banco + os 4 últimos ("Visa ••3146", "Elo ••1234"; sem número, "Cartão Elo"). Sem banco reconhecido, o próprio nome
   (a célula corta com "…" e o inteiro no title). O apelido DIGITADO no cadastro segue com até 8 e vence sempre. */
const BANCOS: readonly [RegExp, string][] = [
  [/sicredi/i, 'Sicredi'], [/banco do brasil|b\.\s?brasil|ourocard|\bbb\b/i, 'BB'], [/ita[uú]/i, 'Itaú'], [/bradesco/i, 'Bradesco'],
  [/santander/i, 'Santander'], [/caixa econ[oô]mica|\bcef\b/i, 'CEF'], [/\bbtg\b/i, 'BTG'], [/nubank/i, 'Nubank'], [/\binter\b/i, 'Inter'],
  [/permuta/i, 'Permuta'], [/caixa/i, 'Caixa'], [/dinheiro/i, 'Dinheiro'],
];
const BANDEIRAS: readonly [RegExp, string][] = [[/\belo\b/i, 'Elo'], [/visa/i, 'Visa'], [/master/i, 'Master'], [/amex|american express/i, 'Amex'], [/hiper/i, 'Hiper']];
/* o que NÃO distingue: o banco, as palavras de tipo, o código "cc-004 |", o sufixo da atividade do nome técnico e a pontuação */
const SEM_DISTINCAO = /sicredi|banco do brasil|b\.\s?brasil|ourocard|\bbb\b|ita[uú]|bradesco|santander|caixa econ[oô]mica|\bcef\b|\bbtg\b|nubank|\binter\b|permuta|\bcaixa\b|dinheiro|cart[aã]o|\bbanco\b|\bconta\b|invest\.?-?|\binv\b|\b(cc|inv)-?\d+\b|[·|\-–]/gi;

export interface ContaParaApelido {
  nome: string;
  tipo?: string | null;
  banco?: string | null;
  numero?: string | null;
  apelido?: string | null;
}

const achar = (lista: readonly [RegExp, string][], texto: string): string | null => lista.find(([r]) => r.test(texto))?.[1] ?? null;
/** "lavoura" → "Lav"; siglas já em caixa alta ("PJ", "CDB", "BBA", "LCA") ficam como estão. */
const pedaco = (p: string): string => (/^[A-Z0-9]{2,4}$/.test(p) ? p : p.charAt(0).toUpperCase() + p.slice(1, 3).toLowerCase());

/** A sigla automática (sem apelido no cadastro). */
export function siglaDaConta(c: ContaParaApelido): string {
  const nome = c.nome.trim();
  const texto = `${c.banco ?? ''} ${nome}`;
  const banco = achar(BANCOS, texto);
  if (c.tipo === 'cartao') {
    const marca = achar(BANDEIRAS, texto) ?? banco;
    const doNome = /final\s*(\d{4})/i.exec(nome)?.[1] ?? /(\d{4})\s*$/.exec(nome)?.[1] ?? null;
    const doNumero = (c.numero ?? '').replace(/\D/g, '');
    const final = doNome ?? (doNumero.length >= 4 ? doNumero.slice(-4) : null);
    if (!marca) return nome;
    return final ? `${marca} ••${final}` : `Cartão ${marca}`;
  }
  if (/^\s*banco do brasil\s*$/i.test(nome)) return 'BB CC';
  const resto = nome.replace(SEM_DISTINCAO, ' ').trim().split(/\s+/).filter(Boolean)
    .filter((p) => !/^(pecu[aá]ria|agricultura|lavoura)$/i.test(p) || !/\|/.test(nome));
  const dist = resto[0] ? pedaco(resto[0]) : '';
  if (c.tipo === 'inv') return `Inv ${dist || banco || nome}`.trim();
  if (!banco) return nome;
  return dist && dist.toLowerCase() !== banco.toLowerCase().slice(0, 3) ? `${banco} ${dist}` : banco;
}

/** O que a coluna mostra: o apelido do cadastro, ou a sigla automática. */
export function apelidoDaConta(c: ContaParaApelido): string {
  const a = (c.apelido ?? '').trim();
  return a ? a.slice(0, MAX_APELIDO) : siglaDaConta(c);
}
