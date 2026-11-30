/**
 * MOBILE-01 · 1ª entrega — as leituras do bolso do dono. Cada uma é a MESMA fonte de uma tela do computador:
 *   semana e vencimentos = `fn_fin_v2_lista_pagina` (Lançamentos Financeiros; o banco filtra, conta e soma);
 *   resumo do mês        = `fn_vg_tela` (Visão Geral financeira; grupo, parte no lado e "x média" vêm prontos).
 * Falhar NUNCA vira zero nem lista vazia (P146): a tela diz a frase e "Tentar de novo".
 */
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { lerPaginaV2 } from '@/lib/financeiro/listaPaginaV2';
import type { TelaVG } from '@/lib/financeiro/visaoGeral';
import { STATUS_EM_ABERTO, SAIDAS, ENTRADAS, pedidoPorVencimento, semanaDasPaginas, somarDias } from '@/lib/bolso/bolso';

export const FRASE_BOLSO_NAO_LEU = 'Não consegui ler agora. Tente de novo.';

async function pagina(clienteId: string, pedido: ReturnType<typeof pedidoPorVencimento>): Promise<unknown> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- idioma documentado (a RPC não está no types.ts)
  const { data, error } = await (supabase as any).rpc('fn_fin_v2_lista_pagina', { p_cliente: clienteId, ...pedido });
  if (error) { console.error('[bolso] lista', error); throw new Error(FRASE_BOLSO_NAO_LEU); }
  return data;
}

/** O Início: a pagar e a receber de hoje a hoje+6, e os vencidos a pagar (o mais antigo primeiro). */
export function useSemanaDoBolso(clienteId: string | null, hoje: string) {
  return useQuery({
    queryKey: ['bolso-semana', clienteId, hoje],
    enabled: !!clienteId,
    staleTime: 60_000,
    queryFn: async () => {
      if (!clienteId) return null;
      const fim = somarDias(hoje, 6);
      const [p, r, v] = await Promise.all([
        pagina(clienteId, pedidoPorVencimento(hoje, fim, SAIDAS, 1)),
        pagina(clienteId, pedidoPorVencimento(hoje, fim, ENTRADAS, 1)),
        pagina(clienteId, pedidoPorVencimento('2000-01-01', somarDias(hoje, -1), SAIDAS, 1)),
      ]);
      const semana = semanaDasPaginas(p, r, v);
      if (!semana) { console.error('[bolso] resposta da lista fora do formato'); throw new Error(FRASE_BOLSO_NAO_LEU); }
      return semana;
    },
  });
}

/** Os Vencimentos: os em aberto dos próximos 14 dias (os dois lados), até 200 — o rodapé diz quantos ficaram de fora. */
export const DIAS_DOS_VENCIMENTOS = 14;
export function useVencimentosDoBolso(clienteId: string | null, hoje: string) {
  return useQuery({
    queryKey: ['bolso-vencimentos', clienteId, hoje],
    enabled: !!clienteId,
    staleTime: 60_000,
    queryFn: async () => {
      if (!clienteId) return null;
      const lida = lerPaginaV2(await pagina(clienteId, pedidoPorVencimento(hoje, somarDias(hoje, DIAS_DOS_VENCIMENTOS - 1), null, 200)));
      if (!lida) { console.error('[bolso] resposta da lista fora do formato'); throw new Error(FRASE_BOLSO_NAO_LEU); }
      return lida;
    },
  });
}

/** O Resumo do mês: a tela da Visão Geral financeira dos últimos 12 meses (o "x média" precisa deles) até o mês de hoje. */
export function useResumoDoBolso(clienteId: string | null, hoje: string) {
  return useQuery({
    queryKey: ['bolso-resumo', clienteId, hoje],
    enabled: !!clienteId,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<TelaVG | null> => {
      if (!clienteId) return null;
      const ano = Number(hoje.slice(0, 4)); const mes = Number(hoje.slice(5, 7));
      const inicio = new Date(ano, mes - 12, 1);
      const de = `${inicio.getFullYear()}-${String(inicio.getMonth() + 1).padStart(2, '0')}-01`;
      const fimDoMes = new Date(ano, mes, 0);
      const ate = `${ano}-${String(mes).padStart(2, '0')}-${String(fimDoMes.getDate()).padStart(2, '0')}`;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- idioma documentado
      const { data, error } = await (supabase as any).rpc('fn_vg_tela', {
        p_cliente: clienteId, p_de: de, p_ate: ate, p_contas: null, p_fazendas: null, p_atividade: null, p_hoje: hoje,
        p_status: [...STATUS_EM_ABERTO], p_incluir_vencidos: true,
      });
      if (error) { console.error('[bolso] resumo', error); throw new Error(FRASE_BOLSO_NAO_LEU); }
      const tela: TelaVG | null = data ?? null;
      return tela;
    },
  });
}
