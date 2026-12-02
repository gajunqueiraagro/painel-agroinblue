/**
 * FIN-LISTA-CONTA-01 (mock v1 aprovado na opção A, Gabriel 02/12 10:06) — o APELIDO CURTO da conta na coluna "Conta" das listas
 * (Lançamentos, CPR, Conciliação): até 8 caracteres; o nome inteiro vai no `title`. PURO.
 *  - Com `apelido` no cadastro (lote 115690), ele.
 *  - Sem ele, a SIGLA AUTOMÁTICA: banco curto + o que distingue ("SIC LAV", "SIC PES", "ITAÚ BBA", "CX VIR"); "Banco do Brasil" = "BB CC";
 *    cartão = banco + o final de 4 dígitos ("SIC 3114", "BB 3146" — do número da conta, ou do "final 3114" do nome).
 * ⚠ O `codigo_conta` NÃO serve (é "01", "02"… repetido entre cartão e conta corrente).
 */
export const MAX_APELIDO = 8;

const BANCOS: readonly [RegExp, string][] = [
  [/sicredi/i, 'SIC'], [/banco do brasil|ourocard|\bbb\b/i, 'BB'], [/ita[uú]/i, 'ITAÚ'], [/bradesco/i, 'BRAD'], [/santander/i, 'SANT'],
  [/caixa econ[oô]mica|\bcef\b/i, 'CEF'], [/caixa/i, 'CX'], [/permuta/i, 'PERM'], [/nubank/i, 'NU'], [/inter\b/i, 'INTER'],
];
const PALAVRAS_DO_BANCO = /sicredi|banco do brasil|ourocard|\bbb\b|ita[uú]|bradesco|santander|caixa econ[oô]mica|\bcef\b|caixa|permuta|nubank|cart[aã]o|invest-?|\bcc-?\d*\b|[·|\-–]/gi;

export interface ContaParaApelido {
  nome: string;
  tipo?: string | null;
  banco?: string | null;
  numero?: string | null;
  apelido?: string | null;
}

function bancoCurto(c: ContaParaApelido): string {
  const texto = `${c.banco ?? ''} ${c.nome}`;
  const achado = BANCOS.find(([r]) => r.test(texto));
  if (achado) return achado[1];
  const primeira = c.nome.trim().split(/\s+/)[0] ?? '';
  return primeira.slice(0, 4).toUpperCase();
}

/** A sigla automática (sem apelido no cadastro). */
export function siglaDaConta(c: ContaParaApelido): string {
  const b = bancoCurto(c);
  if (c.tipo === 'cartao') {
    const doNome = /final\s*(\d{4})/i.exec(c.nome)?.[1] ?? /(\d{4})\s*$/.exec(c.nome)?.[1] ?? null;
    const doNumero = (c.numero ?? '').replace(/\D/g, '');
    const final = doNome ?? (doNumero.length >= 4 ? doNumero.slice(-4) : null);
    return (final ? `${b} ${final}` : `${b} CART`).slice(0, MAX_APELIDO);
  }
  if (/^\s*banco do brasil\s*$/i.test(c.nome)) return 'BB CC';
  const resto = c.nome.replace(PALAVRAS_DO_BANCO, ' ').trim().split(/\s+/).filter(Boolean)[0] ?? '';
  /* investimento: "INV" + o que distingue ("INV PES", "INV AGR"); sem o que distinguir, "INV" + o banco */
  const prefixo = c.tipo === 'inv' ? 'INV' : b;
  const sigla = resto ? `${prefixo} ${resto.slice(0, 3).toUpperCase()}` : (c.tipo === 'inv' ? `INV ${b}` : b);
  return sigla.slice(0, MAX_APELIDO).trim();
}

/** O que a coluna mostra: o apelido do cadastro, ou a sigla automática. */
export function apelidoDaConta(c: ContaParaApelido): string {
  const a = (c.apelido ?? '').trim();
  return a ? a.slice(0, MAX_APELIDO) : siglaDaConta(c);
}
