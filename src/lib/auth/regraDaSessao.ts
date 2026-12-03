/**
 * SEGURANCA-02 · S2 — a SESSÃO QUE EXPIRA (mock v1 aprovado pelo Gabriel, Chat 01/12 09:10). PURO: decide, pelo relógio, se a sessão
 * segue, avisa ou sai. Quem mede a atividade e chama a saída é o `useSaidaPorInatividade` (ligado UMA vez no `AuthProvider`).
 *   D1 · inatividade: 30 min para quem vê financeiro (admin, proprietário, gestor, financeiro, operador); 2 h para campo e leitura.
 *        Sem perfil conhecido = 30 min (o mais curto: a dúvida não abre o financeiro por mais tempo).
 *   D2 · aviso 2 min antes ("Continuar" / "Sair agora").
 *   D3 · teto de 12 h desde o LOGIN, mesmo com uso (o painel do Supabase tem o próprio time-box; o Gabriel o liga).
 */
export const MINUTO = 60_000;
export const INATIVIDADE_FINANCEIRO_MS = 30 * MINUTO;
export const INATIVIDADE_CAMPO_MS = 120 * MINUTO;
export const AVISO_ANTES_MS = 2 * MINUTO;
export const TETO_DA_SESSAO_MS = 12 * 60 * MINUTO;

/** Os perfis que só têm campo/leitura. Qualquer OUTRO perfil (inclusive um novo, como o operador) fica com os 30 min. */
const PERFIS_SEM_FINANCEIRO: ReadonlySet<string> = new Set(['campo', 'leitura']);

/** O tempo de inatividade da pessoa: 2 h só se TODOS os perfis ativos dela forem de campo/leitura. */
export function inatividadeDoUsuario(perfis: readonly string[]): number {
  if (perfis.length === 0) return INATIVIDADE_FINANCEIRO_MS;
  return perfis.every((p) => PERFIS_SEM_FINANCEIRO.has(p)) ? INATIVIDADE_CAMPO_MS : INATIVIDADE_FINANCEIRO_MS;
}

export type EstadoDaSessao =
  | { tipo: 'ativa' }
  | { tipo: 'aviso'; restanteMs: number }
  | { tipo: 'sair'; motivo: MotivoDaSaida };
export type MotivoDaSaida = 'inatividade' | 'teto';

export interface RelogioDaSessao {
  agora: number;
  /** a última atividade em QUALQUER aba (ms) */
  ultimaAtividade: number;
  /** o login (ms); sem ele, o teto não conta */
  inicio: number | null;
  inatividadeMs: number;
}

export function estadoDaSessao({ agora, ultimaAtividade, inicio, inatividadeMs }: RelogioDaSessao): EstadoDaSessao {
  if (inicio !== null && agora - inicio >= TETO_DA_SESSAO_MS) return { tipo: 'sair', motivo: 'teto' };
  const parado = agora - ultimaAtividade;
  if (parado >= inatividadeMs) return { tipo: 'sair', motivo: 'inatividade' };
  if (parado >= inatividadeMs - AVISO_ANTES_MS) return { tipo: 'aviso', restanteMs: inatividadeMs - parado };
  return { tipo: 'ativa' };
}

/** "1:59" — o contador do aviso (arredonda para cima: nunca mostra 0:00 antes da saída). */
export function contadorDoAviso(restanteMs: number): string {
  const s = Math.max(0, Math.ceil(restanteMs / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** A faixa âmbar do Entrar depois da saída (B do mock). */
export function fraseDaSaida(motivo: MotivoDaSaida, inatividadeMs: number): string {
  if (motivo === 'teto') return 'Sessão encerrada: passou de 12 horas desde a entrada. Entre de novo.';
  const min = Math.round(inatividadeMs / MINUTO);
  return `Sessão encerrada por inatividade (${min >= 60 ? `${min / 60} h` : `${min} min`}).`;
}
