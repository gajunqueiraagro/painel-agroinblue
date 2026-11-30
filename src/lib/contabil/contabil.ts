/**
 * CONTADOR-CONTATOS-01 (Gabriel 29/11 12:04, lote 119320) — o ESCRITÓRIO de contabilidade do cliente (`fiscal_contador`, um por cliente; CNPJ
 * opcional — D1) e os CONTATOS por ÁREA (`contabil_contatos`; áreas em `contabil_areas`, a lista do admin). PURO: as linhas do banco → os
 * tipos da tela, e o que o modal de envio precisa (`contatosDoEnvio`). Escrita só pelas RPCs (`contabilApi.ts`).
 */
import type { AreaDoContador, ContatoDoEnvio } from '@/lib/envio/envioDeArquivo';

export interface Escritorio { nome: string; documento: string | null; crc: string | null; email: string | null; fone: string | null; cidade: string | null; uf: string | null }
export interface ContatoContabil { id: string; nome: string; email: string | null; fone: string | null; areas: string[]; ativo: boolean }
export interface AreaContabil { codigo: string; rotulo: string; ordem: number; ativo: boolean }
export interface DadosContabil { escritorio: Escritorio | null; contatos: ContatoContabil[]; areas: AreaContabil[] }

const ehObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const txt = (x: unknown): string | null => (typeof x === 'string' && x.trim() ? x : null);

export function escritorioDoBanco(r: unknown): Escritorio | null {
  if (!ehObj(r) || typeof r.nome !== 'string') return null;
  return { nome: r.nome, documento: txt(r.documento), crc: txt(r.crc), email: txt(r.email), fone: txt(r.fone), cidade: txt(r.cidade), uf: txt(r.uf) };
}
export function contatosDoBanco(rs: unknown): ContatoContabil[] {
  if (!Array.isArray(rs)) return [];
  return rs.flatMap((r) => (ehObj(r) && typeof r.id === 'string' && typeof r.nome === 'string'
    ? [{ id: r.id, nome: r.nome, email: txt(r.email), fone: txt(r.fone), areas: Array.isArray(r.areas) ? r.areas.filter((a): a is string => typeof a === 'string') : [],
      ativo: r.ativo !== false }] : []))
    .sort((a, b) => Number(b.ativo) - Number(a.ativo) || a.nome.localeCompare(b.nome, 'pt-BR'));
}
export function areasDoBanco(rs: unknown): AreaContabil[] {
  if (!Array.isArray(rs)) return [];
  return rs.flatMap((r) => (ehObj(r) && typeof r.codigo === 'string' && typeof r.rotulo === 'string'
    ? [{ codigo: r.codigo, rotulo: r.rotulo, ordem: typeof r.ordem === 'number' ? r.ordem : 99, ativo: r.ativo !== false }] : []))
    .sort((a, b) => a.ordem - b.ordem);
}

const AREAS_DO_ENVIO: readonly AreaDoContador[] = ['fiscal', 'folha', 'rebanho', 'ir', 'contabil', 'geral'];
const ehAreaDoEnvio = (a: string): a is AreaDoContador => AREAS_DO_ENVIO.some((x) => x === a);
/** Os contatos ATIVOS no formato do modal de envio (área que o envio não conhece fica de fora; nunca inventa). */
export const contatosDoEnvio = (cs: readonly ContatoContabil[]): ContatoDoEnvio[] =>
  cs.filter((c) => c.ativo).map((c) => ({ nome: c.nome, email: c.email, areas: c.areas.filter(ehAreaDoEnvio) }));

/** "(67) 99999-0000" — o telefone gravado só com dígitos, para ler */
export function foneParaLer(f: string | null): string {
  if (!f) return '—';
  const d = f.replace(/\D/g, '');
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return d;
}
