/** CADASTROS-PADRAO-01 — os municípios de UMA UF, da tabela oficial do IBGE (`municipios_ibge`, catálogo global: leitura livre para quem
 *  está logado). Lê só quando há UF; o catálogo não muda no dia (fica guardado). Erro de leitura = lista vazia + `erro` (o campo diz). */
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { MunicipioIbge } from '@/lib/validadores/municipio';

export function useMunicipiosDaUf(uf: string) {
  const u = uf.trim().toUpperCase();
  const q = useQuery({
    queryKey: ['municipios-ibge', u], enabled: u.length === 2, staleTime: Infinity, gcTime: Infinity,
    queryFn: async (): Promise<MunicipioIbge[]> => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- idioma documentado
      const { data, error } = await (supabase as any).from('municipios_ibge').select('cod_ibge, nome, uf').eq('uf', u).order('nome');
      if (error) throw error;
      return Array.isArray(data) ? data.filter((m: MunicipioIbge) => typeof m?.nome === 'string') : [];
    },
  });
  return { municipios: q.data ?? [], carregando: q.isLoading && u.length === 2, erro: q.isError };
}
