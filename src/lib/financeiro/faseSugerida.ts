/**
 * FASE-SUGERIDA-01 (Gabriel 01/12 08:30, mini-mock v1 + D1–D4 aprovados) — a FASE sugerida no NOVO lançamento de pecuária. A regra mora no
 * banco (`fn_fase_sugerida`: o último lançamento COM fase em 24 meses, pelo produto → fornecedor+subcentro → fornecedor); aqui só:
 *   · `lerFaseSugerida` — a resposta do banco, conferida (fase fora de cria/recria/engorda = nada);
 *   · `proximaFase` — o que o CAMPO passa a ter: o sugerido entra só no campo VAZIO ou no que a própria sugestão pôs (D3: grava ao Salvar);
 *     o que o operador (ou a nota) escolheu nunca é trocado;
 *   · `fraseDaFaseSugerida` — "igual ao último lançamento de <produto/fornecedor> (dd/mm/aaaa)".
 */
import { FASES } from '@/lib/agri/rateioLancamento';

export type BaseDaFase = 'produto' | 'fornecedor_subcentro' | 'fornecedor';
export interface FaseSugerida { fase: string; base: BaseDaFase; nome: string; subcentro: string | null; data: string }
/** o item da nota que a tela leu (o produto) */
export interface ItemParaFase { ncm: string | null; descricao: string }

const ehObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const txt = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);
const BASES: readonly BaseDaFase[] = ['produto', 'fornecedor_subcentro', 'fornecedor'];

export function lerFaseSugerida(r: unknown): FaseSugerida | null {
  if (!ehObj(r)) return null;
  const fase = txt(r.fase); const base = BASES.find((b) => b === r.base); const data = txt(r.data);
  if (!fase || !FASES.some((f) => f.valor === fase) || !base || !data) return null;
  return { fase, base, nome: txt(r.nome) ?? '—', subcentro: txt(r.subcentro), data: data.slice(0, 10) };
}

/** O campo depois da resposta: `aplicada` = a fase que a SUGESTÃO pôs (null = o que está no campo não é dela). */
export function proximaFase(atual: string, aplicada: string | null, sugerida: FaseSugerida | null): { fase: string; aplicada: string | null } {
  const doOperador = !!atual && atual !== aplicada;
  if (doOperador) return { fase: atual, aplicada: null };
  return sugerida ? { fase: sugerida.fase, aplicada: sugerida.fase } : { fase: '', aplicada: null };
}

const dataBR = (iso: string) => iso.slice(0, 10).split('-').reverse().join('/');

export function fraseDaFaseSugerida(s: FaseSugerida): string {
  const onde = s.base === 'fornecedor_subcentro' && s.subcentro ? `${s.nome} em ${s.subcentro}` : s.nome;
  return `igual ao último lançamento de ${onde} (${dataBR(s.data)})`;
}
