/**
 * VISAO-GERAL-3-BLOCOS-01 · P1 (Chat 03/12 11:15) — o LEITOR do "Próximos 30 dias": a MESMA fonte da CPR e da lista de Lançamentos
 * (`fn_fin_v2_lista_pagina`), com o recorte por VENCIMENTO de amanhã até +30 dias, só o que ainda vai acontecer (Previsto · Programado ·
 * Agendado). Duas idas: as SAÍDAS (o total, a contagem e o "pronto para pagar" do banco: prontos × faltando) e as ENTRADAS (total e contagem).
 * Nada é somado na tela. O "Saldo projetado" pede o saldo de HOJE (o da CPR): fica "—" com o ponto de ligação até a Visão geral ler esse saldo.
 */
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { DadosProximos30 } from './ProximosTrintaDias';

const STATUS_QUE_VAI_ACONTECER = ['previsto', 'programado', 'agendado'] as const;

const ehObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

/** amanhã e amanhã + 29 (= 30 dias corridos), em 'aaaa-mm-dd'. PURA. */
export function janelaDos30Dias(hoje: string): { de: string; ate: string } {
  const mais = (n: number) => {
    const d = new Date(`${hoje}T12:00:00`);
    d.setDate(d.getDate() + n);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  return { de: mais(1), ate: mais(30) };
}

/** O p_filtros das duas idas. PURA. */
export function filtrosDos30Dias(hoje: string, tipo: '1-Entradas' | '2-Saídas', fazendaId: string | null): Record<string, unknown> {
  const { de, ate } = janelaDos30Dias(hoje);
  return { dimensao: 'vencimento', modo_sem_caixa: 'ocultar', de, ate, tipo_operacao: tipo, status: [...STATUS_QUE_VAI_ACONTECER],
    ...(fazendaId ? { fazenda_id: fazendaId } : {}) };
}

/** Lê as duas respostas da RPC sem cast; peça torta = nulo inteiro (nunca zeros inventados). PURA. */
export function lerProximos30(saidas: unknown, entradas: unknown): DadosProximos30 | null {
  if (!ehObj(saidas) || !ehObj(entradas) || !ehObj(saidas.totais) || !ehObj(entradas.totais)) return null;
  const pp = ehObj(saidas.pronto_pagar) ? saidas.pronto_pagar : null;
  return {
    aPagar: { n: num(saidas.total_linhas), valor: num(saidas.totais.saidas) },
    prontos: { n: num(pp?.prontos), valor: num(pp?.prontos_valor) },
    faltando: { n: num(pp?.faltando), valor: num(pp?.faltando_valor) },
    aReceber: { n: num(entradas.total_linhas), valor: num(entradas.totais.entradas) },
    saldoProjetado: null,
  };
}

/** O hook: duas idas à RPC (página de 1 linha: só os totais e o pronto para pagar interessam). */
export function useProximos30(clienteId: string | null, fazendaId: string | null, hoje: string) {
  return useQuery({
    queryKey: ['vg-proximos-30', clienteId, fazendaId, hoje],
    enabled: !!clienteId,
    staleTime: 60_000,
    queryFn: async (): Promise<DadosProximos30 | null> => {
      const ida = (tipo: '1-Entradas' | '2-Saídas') => (supabase as any).rpc('fn_fin_v2_lista_pagina',
        { p_cliente: clienteId, p_filtros: filtrosDos30Dias(hoje, tipo, fazendaId), p_ordem: {}, p_pagina: 0, p_por_pagina: 1 });
      const [s, e] = await Promise.all([ida('2-Saídas'), ida('1-Entradas')]);
      if (s.error || e.error) { console.error('[vg-proximos-30]', s.error ?? e.error); return null; }
      return lerProximos30(s.data, e.data);
    },
  });
}
