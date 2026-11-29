/**
 * UI-ESPACO-01 (mock aprovado 28/11 09:37; E2 = no banco, vale em qualquer computador) — a barra lateral recolhida é escolha DO USUÁRIO:
 * `profiles.barra_lateral_recolhida` (lote 119020), lida uma vez ao entrar e gravada no gesto (a própria linha, pela política de hoje).
 * ⚠ Sem a linha do perfil, ou com a leitura falhando, a barra abre ABERTA (o padrão) e nada quebra; a gravação que falha não desfaz o
 *   gesto na tela (a pessoa vê a barra como pediu) — só não fica guardada, e o console diz.
 */
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

/** a leitura do banco → recolhida? (qualquer coisa que não seja `true` = aberta) */
export const lerRecolhida = (linha: unknown): boolean =>
  typeof linha === 'object' && linha !== null && Reflect.get(linha, 'barra_lateral_recolhida') === true;

export function useBarraLateralRecolhida(): { recolhida: boolean; alternar: () => void } {
  const { user } = useAuth();
  const uid = user?.id ?? null;
  const [recolhida, setRecolhida] = useState(false);

  useEffect(() => {
    if (!uid) return;
    let vivo = true;
    void (async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- idioma documentado: a coluna do lote 119020 não está no types.ts
      const { data, error } = await (supabase as any).from('profiles').select('barra_lateral_recolhida').eq('user_id', uid).maybeSingle();
      if (!vivo) return;
      if (error) { console.error('[barra lateral] ler a preferência', error); return; }
      setRecolhida(lerRecolhida(data));
    })();
    return () => { vivo = false; };
  }, [uid]);

  /* a gravação fica FORA do atualizador de estado (no modo estrito o atualizador roda duas vezes) */
  const alternar = useCallback(() => {
    const nova = !recolhida;
    setRecolhida(nova);
    if (!uid) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- idioma documentado: a coluna do lote 119020 não está no types.ts
    void (supabase as any).from('profiles').update({ barra_lateral_recolhida: nova }).eq('user_id', uid)
      .then(({ error }: { error: unknown }) => { if (error) console.error('[barra lateral] gravar a preferência', error); });
  }, [recolhida, uid]);

  return { recolhida, alternar };
}
