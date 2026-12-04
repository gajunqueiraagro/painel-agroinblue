/**
 * OF-TERMO-01 — a chamada à borda `of-termo` (pública para o titular; as ações do admin vão com o JWT da sessão, o supabase-js põe sozinho).
 * A recusa vem com status ≠ 2xx: a frase está no corpo (`error.context`). Erro estranho nunca vai cru à tela.
 */
import { supabase } from '@/integrations/supabase/client';

export type RespostaDoTermo = { ok: boolean; frase: string; corpo: Record<string, unknown> };
export const FRASE_SEM_CONEXAO = 'Não consegui abrir agora. Confira a internet e tente de novo.';

export async function bordaDoTermo(corpo: Record<string, unknown>): Promise<RespostaDoTermo> {
  try {
    const { data, error } = await supabase.functions.invoke('of-termo', { body: corpo });
    if (error) {
      let frase = FRASE_SEM_CONEXAO;
      try { const ctx = Reflect.get(error, 'context'); if (ctx && typeof ctx.json === 'function') { const j = await ctx.json(); if (j && typeof j.frase === 'string') frase = j.frase; } } catch { /* sem corpo */ }
      return { ok: false, frase, corpo: {} };
    }
    const c: Record<string, unknown> = data && typeof data === 'object' ? data : {};
    return { ok: c.ok === true, frase: typeof c.frase === 'string' ? c.frase : '', corpo: c };
  } catch { return { ok: false, frase: FRASE_SEM_CONEXAO, corpo: {} }; }
}
