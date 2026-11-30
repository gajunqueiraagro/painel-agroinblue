/**
 * CONTADOR-CONTATOS-01 (Gabriel 29/11 11:55/12:04) — o ENVIO de um arquivo exportado: UM modal para toda tela (Exportar ▾ › Enviar ao
 * contador · Enviar para…). A ÁREA é uma propriedade da tela (uma linha em `AREA_DA_TELA`), não código novo por tela: o "Para" já vem com os
 * contatos do escritório daquela área. Nada sai sozinho: hoje (sem a saída de e-mail ligada — FASE 0) o caminho é MANUAL: "Abrir no meu
 * e-mail" (o programa de e-mail do usuário com Para/Assunto/Texto prontos; o arquivo é baixado para anexar) e "Marcar como enviada".
 * Remetente único quando ligar: envios@agroinblue.com.br, Responder-para = o consultor logado (D2).
 */
export type AreaDoContador = 'fiscal' | 'folha' | 'rebanho' | 'ir' | 'contabil' | 'geral';

/** O rótulo de cada área (a lista do Gabriel 11:57; a tabela editável pelo admin chega com o lote dos contatos). */
export const ROTULO_DA_AREA: Record<AreaDoContador, string> = {
  fiscal: 'Fiscal / Notas e GTA', folha: 'Folha de pagamento / eSocial', rebanho: 'Rebanho / declaração ao órgão',
  ir: 'IR / ITR / LCDPR', contabil: 'Contábil / balanço', geral: 'Geral',
};

/** A área de cada tela que exporta (uma linha por tela). */
export const AREA_DA_TELA: Record<string, AreaDoContador> = {
  'declaracao-orgao': 'rebanho',
  'notas-manifestacao': 'fiscal',
  folha: 'folha',
  lcdpr: 'ir',
  dre: 'contabil',
};

export interface ContatoDoEnvio { nome: string; email: string | null; areas: AreaDoContador[] }
export interface Destinatario { nome: string | null; email: string }

const EMAIL = /^[^@\s,;]+@[^@\s,;]+\.[^@\s,;]+$/;
export const emailValido = (e: string): boolean => EMAIL.test(e.trim());

/** Quem já vem no "Para": os contatos COM e-mail da área; sem nenhum, os da área "Geral". Nunca inventa. */
export function destinatariosDaArea(contatos: readonly ContatoDoEnvio[], area: AreaDoContador): Destinatario[] {
  const com = (a: AreaDoContador) => contatos.filter((c) => c.areas.includes(a) && c.email && emailValido(c.email))
    .map((c) => ({ nome: c.nome, email: (c.email ?? '').trim() }));
  const daArea = com(area);
  return daArea.length ? daArea : area === 'geral' ? [] : com('geral');
}

/** O link do programa de e-mail do usuário (mailto:). O anexo não vai no link (nenhum programa aceita): o arquivo é baixado à parte. */
export function linkDoEmail(para: readonly Destinatario[], assunto: string, texto: string): string {
  const enc = (s: string) => encodeURIComponent(s);
  const quem = para.map((d) => d.email.trim()).join(',');
  return `mailto:${quem}?subject=${enc(assunto)}&body=${enc(texto.replace(/\r?\n/g, '\r\n'))}`;
}

/** "Edvaldo" · "Edvaldo e Rafael" · "Edvaldo, Rafael e mais 1" (o nome; sem nome, o e-mail) */
export function quemRecebe(para: readonly Destinatario[]): string {
  const n = para.map((d) => d.nome?.trim() || d.email);
  if (n.length <= 1) return n[0] ?? '—';
  if (n.length === 2) return `${n[0]} e ${n[1]}`;
  return `${n[0]}, ${n[1]} e mais ${n.length - 2}`;
}
