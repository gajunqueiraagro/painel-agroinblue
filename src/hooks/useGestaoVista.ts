/**
 * GESTAO-VISTA-01 — a leitura da Gestão à vista: a `fn_gestao_vista` (lote 119030), um pedido por (escopo, período). Falhar NUNCA vira
 * lista vazia (P146): a tela diz a frase e "Tentar de novo".
 */
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { lerItensGestao, type ItemGestao } from '@/lib/gestao/gestaoVista';

export const FRASE_GESTAO_NAO_LEU = 'Não consegui ler os prazos agora. Tente de novo.';

/** `clienteId` nulo = todos os clientes (só o consultor/admin; o banco recusa os outros). */
export function useGestaoVista(clienteId: string | null, de: string, ate: string, ligado = true) {
  return useQuery({
    queryKey: ['gestao-vista', clienteId ?? 'todos', de, ate],
    enabled: ligado,
    staleTime: 60_000,
    queryFn: async (): Promise<ItemGestao[]> => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- idioma documentado: a RPC do lote 119030 não está no types.ts
      const { data, error } = await (supabase as any).rpc('fn_gestao_vista', { p_cliente: clienteId, p_de: de, p_ate: ate });
      if (error) { console.error('[gestao-vista] ler', error); throw new Error(FRASE_GESTAO_NAO_LEU); }
      return lerItensGestao(data);
    },
  });
}
