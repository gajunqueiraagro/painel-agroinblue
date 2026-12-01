/**
 * CONC-CONFERENCIA-MES-01 — a NF de uma IRMÃ do parcelamento: na compra parcelada o nº da nota costuma viver só numa parcela (a 1/N); as
 * outras não o têm. Para os financiamentos do mês cujas linhas não trazem nº, uma ida ao banco (por id, `in`) acha o nº numa irmã viva.
 * A mesma regra do bd155255 ("em qualquer irmã"). Falhar = sem o nº da irmã (a célula fica "—"), nunca um número inventado.
 */
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export function useNfDasIrmas(clienteId: string | null | undefined, financiamentoIds: readonly string[]) {
  const chave = [...new Set(financiamentoIds)].sort();
  return useQuery({
    queryKey: ['nf-das-irmas', clienteId, chave.join(',')],
    enabled: !!clienteId && chave.length > 0,
    staleTime: 60_000,
    queryFn: async (): Promise<ReadonlyMap<string, { numero: string; tipo: string | null }>> => {
      const mapa = new Map<string, { numero: string; tipo: string | null }>();
      const { data, error } = await supabase.from('financeiro_lancamentos_v2')
        .select('financiamento_id, numero_documento, tipo_documento, data_competencia')
        .eq('cliente_id', clienteId ?? '').eq('cancelado', false).in('financiamento_id', chave).not('numero_documento', 'is', null)
        .order('data_competencia', { ascending: true });
      if (error) { console.error('[nf-das-irmas]', error.message); return mapa; }
      for (const l of data ?? []) {
        const f = l.financiamento_id; const n = (l.numero_documento ?? '').trim();
        if (f && n && !mapa.has(f)) mapa.set(f, { numero: n, tipo: l.tipo_documento ?? null });
      }
      return mapa;
    },
  });
}
