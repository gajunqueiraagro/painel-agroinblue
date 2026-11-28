/**
 * REBANHO-ORGAO-01 F3 (Gabriel 28/11, Vera): a DATA DA ÚLTIMA DECLARAÇÃO — o "desde" da conta (nascimentos, mortes e movimentos a partir
 * dela). O Extrato do Produtor NÃO é obrigatório. A data vem, nesta ordem:
 *   1. a que o usuário informou (digitada, ou lida do Comprovante da Declaração Semestral que ele soltou) — guardada em
 *      `editados.ultima_declaracao` da declaração (a RPC de sempre grava com trilha antes/depois);
 *   2. a etapa anterior marcada como declarada no sistema;
 *   3. a do Extrato do Produtor, se soltaram;
 *   4. nenhuma → a tela pede ("informe a data").
 * Nada se estima: sem data, a tabela não monta.
 */

export interface UltimaInformada { data: string; fonte: string; /** o PDF do Comprovante da Declaração, quando veio dele */ arquivo?: string; lidoEm?: string }
export type FonteDoDesde = 'informada' | 'sistema' | 'extrato';

const ehObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const dataValida = (iso: string): boolean => {
  if (!ISO.test(iso)) return false;
  const d = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso;
};

/** A data informada guardada numa declaração (`editados.ultima_declaracao`), ou null. */
export function ultimaInformadaDe(editados: unknown): UltimaInformada | null {
  if (!ehObj(editados) || !ehObj(editados.ultima_declaracao)) return null;
  const u = editados.ultima_declaracao;
  const data = typeof u.data === 'string' ? u.data : '';
  if (!dataValida(data)) return null;
  return { data, fonte: typeof u.fonte === 'string' && u.fonte.trim() ? u.fonte : 'informada',
    ...(typeof u.arquivo === 'string' && u.arquivo ? { arquivo: u.arquivo } : {}), ...(typeof u.lido_em === 'string' && u.lido_em ? { lidoEm: u.lido_em } : {}) };
}

/** As declarações da etapa → a data informada mais recente (todas as fazendas do cliente na mesma campanha). */
export function ultimaInformadaDaEtapa(editadosDeCada: readonly unknown[]): UltimaInformada | null {
  return editadosDeCada.map(ultimaInformadaDe).filter((x): x is UltimaInformada => x !== null)
    .sort((a, b) => b.data.localeCompare(a.data))[0] ?? null;
}

/** Os `editados` com a data (ou sem ela): o resto do objeto fica como está. */
export function editadosComUltima(editados: unknown, ultima: UltimaInformada | null): Record<string, unknown> {
  const base: Record<string, unknown> = ehObj(editados) ? { ...editados } : {};
  delete base.ultima_declaracao;
  return ultima ? { ...base, ultima_declaracao: { data: ultima.data, fonte: ultima.fonte,
    ...(ultima.arquivo ? { arquivo: ultima.arquivo } : {}), ...(ultima.lidoEm ? { lido_em: ultima.lidoEm } : {}) } } : base;
}

/** O "desde", na ordem da regra; `null` = pedir a data. */
export function desdeComInformada(informada: UltimaInformada | null, doSistemaOuExtrato: { data: string | null; fonte: 'sistema' | 'extrato' | null }):
  { data: string | null; fonte: FonteDoDesde | null; detalhe: string | null } {
  if (informada) return { data: informada.data, fonte: 'informada', detalhe: informada.fonte };
  if (doSistemaOuExtrato.data && doSistemaOuExtrato.fonte) {
    return { data: doSistemaOuExtrato.data, fonte: doSistemaOuExtrato.fonte,
      detalhe: doSistemaOuExtrato.fonte === 'sistema' ? 'a etapa anterior marcada como declarada' : 'o Extrato do Produtor' };
  }
  return { data: null, fonte: null, detalhe: null };
}

/* ═══ o Comprovante da Declaração Semestral de Rebanhos (IAGRO/e-Saniagro) ═══ */
export interface ComprovanteDaDeclaracao { numero: string; data: string }

/** Lê do comprovante só o que serve ao "desde": o número e a DATA DO REGISTRO. Não é esse documento = null (nunca adivinha). */
export function lerComprovanteDaDeclaracao(linhas: readonly string[]): ComprovanteDaDeclaracao | null {
  if (!linhas.some((l) => /Comprovante da Declara[cç][aã]o Semestral de Rebanhos/i.test(l))) return null;
  for (const l of linhas) {
    const m = /Declara[cç][aã]o:\s*\|\s*(\d{4,})\b.*Data do Registro:\s*\|\s*(\d{2})\/(\d{2})\/(\d{4})/i.exec(l);
    if (!m) continue;
    const data = `${m[4]}-${m[3]}-${m[2]}`;
    return dataValida(data) ? { numero: m[1], data } : null;
  }
  return null;
}
