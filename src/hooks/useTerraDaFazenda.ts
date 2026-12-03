/** VALOR-TERRA-01 — lê o valor da terra da fazenda (`fn_terra_da_fazenda`: a série, a matrícula, a projeção e os 10 anos do gráfico). */
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { terraDoBanco, type TerraDaFazenda } from '@/lib/fazendas/valorDaTerra';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const semTipo = supabase as any;

export function useTerraDaFazenda(fazendaId: string | null | undefined): { terra: TerraDaFazenda | null; carregando: boolean; erro: string | null } {
  const [estado, setEstado] = useState<{ terra: TerraDaFazenda | null; carregando: boolean; erro: string | null }>({ terra: null, carregando: false, erro: null });
  useEffect(() => {
    if (!fazendaId) { setEstado({ terra: null, carregando: false, erro: null }); return; }
    let vivo = true;
    setEstado(e => ({ ...e, carregando: true }));
    (async () => {
      const { data, error } = await semTipo.rpc('fn_terra_da_fazenda', { p_fazenda_id: fazendaId });
      if (!vivo) return;
      if (error) { console.error('[valor da terra]', error); setEstado({ terra: null, carregando: false, erro: 'Não consegui ler o valor da terra.' }); return; }
      const t = terraDoBanco(data);
      setEstado({ terra: t, carregando: false, erro: t ? null : 'Não consegui ler o valor da terra.' });
    })();
    return () => { vivo = false; };
  }, [fazendaId]);
  return estado;
}
