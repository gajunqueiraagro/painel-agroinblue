/**
 * SEGURANCA-02 · S2 — o ÚNICO lugar que mede a atividade e encerra a sessão (ligado uma vez no `AuthProvider`; nenhuma tela decide
 * sozinha). A regra é a de `regraDaSessao.ts`; aqui só o relógio, os eventos e a saída.
 * ⚠ ATIVIDADE EM QUALQUER ABA: a última atividade mora no `localStorage` (a mesma chave em todas as abas do sistema) — uma aba ativa
 *   mantém as outras vivas, e a saída numa aba derruba as outras pelo próprio Supabase (a sessão é a mesma).
 * ⚠ DURANTE O AVISO, mexer o mouse NÃO conta: só o "Continuar" volta a sessão (senão ir até "Sair agora" já a renovaria).
 * ⚠ REABRIR O NAVEGADOR depois de horas parado SAI: a atividade guardada é a de antes; só o login (signIn) a renova.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import {
  INATIVIDADE_FINANCEIRO_MS, estadoDaSessao, inatividadeDoUsuario, type MotivoDaSaida,
} from '@/lib/auth/regraDaSessao';

export const CHAVE_ULTIMA_ATIVIDADE = 'agro:sessao:ultima-atividade';
export const CHAVE_SAIDA = 'agro:sessao:saida';
/** de quanto em quanto tempo a atividade é gravada no localStorage (o mouse dispara centenas de eventos por segundo) */
const GRAVAR_A_CADA_MS = 5_000;
const EVENTOS_DE_ATIVIDADE = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'wheel', 'scroll'] as const;

function lerNumero(chave: string): number | null {
  try {
    const v = Number(localStorage.getItem(chave));
    return Number.isFinite(v) && v > 0 ? v : null;
  } catch { return null; }
}
function gravar(chave: string, valor: string) {
  try { localStorage.setItem(chave, valor); } catch { /* sem armazenamento: a aba segue sozinha */ }
}

/** O login acabou de acontecer: a atividade começa agora (chamado pelo `signIn`). */
export function marcarAtividadeAgora(agora = Date.now()) {
  gravar(CHAVE_ULTIMA_ATIVIDADE, String(agora));
}

/** A saída que o Entrar vai explicar (a faixa âmbar). Só LÊ (o inicializador do estado roda 2× no StrictMode); apagar é o
 *  `esquecerSaida`, num efeito. */
export function lerSaidaRecente(): { motivo: MotivoDaSaida; inatividadeMs: number } | null {
  try {
    const bruto = localStorage.getItem(CHAVE_SAIDA);
    if (!bruto) return null;
    const v: unknown = JSON.parse(bruto);
    if (typeof v !== 'object' || v === null || !('motivo' in v) || !('inatividadeMs' in v)) return null;
    const { motivo, inatividadeMs } = v;
    if ((motivo !== 'inatividade' && motivo !== 'teto') || typeof inatividadeMs !== 'number') return null;
    return { motivo, inatividadeMs };
  } catch { return null; }
}

export function esquecerSaida() {
  try { localStorage.removeItem(CHAVE_SAIDA); } catch { /* nada a apagar */ }
}

const perfisDe = (data: unknown): string[] => (Array.isArray(data)
  ? data.flatMap((r: unknown) => (typeof r === 'object' && r !== null && 'perfil' in r && typeof r.perfil === 'string' ? [r.perfil] : []))
  : []);

export interface SaidaPorInatividade {
  /** ms até a saída enquanto o aviso está aberto; null = sem aviso */
  avisoRestanteMs: number | null;
  continuar: () => void;
  sairAgora: () => void;
}

export function useSaidaPorInatividade(session: Session | null): SaidaPorInatividade {
  const userId = session?.user?.id ?? null;
  const loginEm = session?.user?.last_sign_in_at ? Date.parse(session.user.last_sign_in_at) : NaN;
  const inicio = Number.isFinite(loginEm) ? loginEm : null;
  const [inatividadeMs, setInatividadeMs] = useState(INATIVIDADE_FINANCEIRO_MS);
  const [avisoRestanteMs, setAvisoRestanteMs] = useState<number | null>(null);
  const ultimaRef = useRef(0);
  const gravadaRef = useRef(0);
  const avisoRef = useRef(false);
  const saindoRef = useRef(false);

  /* os perfis ativos da pessoa (em qualquer cliente) decidem os 30 min ou as 2 h */
  useEffect(() => {
    if (!userId) return;
    let vivo = true;
    (supabase as any).from('cliente_membros').select('perfil').eq('user_id', userId).eq('ativo', true)
      .then(({ data }: { data: unknown }) => { if (vivo) setInatividadeMs(inatividadeDoUsuario(perfisDe(data))); });
    return () => { vivo = false; };
  }, [userId]);

  const registrar = useCallback((agora: number) => {
    ultimaRef.current = agora;
    if (agora - gravadaRef.current >= GRAVAR_A_CADA_MS) {
      gravadaRef.current = agora;
      gravar(CHAVE_ULTIMA_ATIVIDADE, String(agora));
    }
  }, []);

  const sair = useCallback((motivo: MotivoDaSaida | null) => {
    if (saindoRef.current) return;
    saindoRef.current = true;
    avisoRef.current = false;
    setAvisoRestanteMs(null);
    if (motivo) gravar(CHAVE_SAIDA, JSON.stringify({ motivo, inatividadeMs }));
    void supabase.auth.signOut();
  }, [inatividadeMs]);

  useEffect(() => {
    if (!userId) return;
    saindoRef.current = false;
    const onAtividade = () => { if (!avisoRef.current) registrar(Date.now()); };
    for (const e of EVENTOS_DE_ATIVIDADE) window.addEventListener(e, onAtividade, { passive: true, capture: true });
    const tique = () => {
      const agora = Date.now();
      const ultima = Math.max(ultimaRef.current, lerNumero(CHAVE_ULTIMA_ATIVIDADE) ?? 0, inicio ?? 0);
      const e = estadoDaSessao({ agora, ultimaAtividade: ultima || agora, inicio, inatividadeMs });
      if (e.tipo === 'sair') { sair(e.motivo); return; }
      avisoRef.current = e.tipo === 'aviso';
      setAvisoRestanteMs(e.tipo === 'aviso' ? e.restanteMs : null);
    };
    tique();
    const id = window.setInterval(tique, 1_000);
    return () => {
      window.clearInterval(id);
      for (const e of EVENTOS_DE_ATIVIDADE) window.removeEventListener(e, onAtividade, { capture: true });
    };
  }, [userId, inicio, inatividadeMs, registrar, sair]);

  const continuar = useCallback(() => {
    avisoRef.current = false;
    gravadaRef.current = 0;
    registrar(Date.now());
    setAvisoRestanteMs(null);
  }, [registrar]);

  const sairAgora = useCallback(() => sair(null), [sair]);

  return { avisoRestanteMs, continuar, sairAgora };
}
