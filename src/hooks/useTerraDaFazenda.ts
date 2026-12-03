/** VALOR-TERRA-01 — lê o valor da terra da fazenda (`fn_terra_da_fazenda`) e grava pelas RPCs do lote 119610, SEMPRE com a prévia antes
 *  (`p_simular`): `fn_terra_avaliacao_gravar` (a 1ª cria a terra no patrimônio) e `fn_terra_projecao_definir`. Depois de gravar, relê. */
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { terraDoBanco, type TerraDaFazenda } from '@/lib/fazendas/valorDaTerra';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const semTipo = supabase as any;

export interface NovaAvaliacao { data: string; valorHa: number; fonteTipo: string; base: 'terra_nua' | 'terra_formada' | null; fonte: string; observacao: string }
/** a resposta da prévia/gravação (o banco diz; a tela só mostra) */
export interface RespostaDaTerra { ok: boolean; erro: string | null; valorHa: number | null; areaHa: number | null; valorTotal: number | null; criaTerra: boolean; base: string | null }

const num = (x: unknown): number | null => { const n = typeof x === 'number' ? x : typeof x === 'string' && x.trim() !== '' ? Number(x) : NaN; return Number.isFinite(n) ? n : null; };
/** a frase do banco (P0001) vai inteira; sem acesso diz isso; o resto diz O QUE falhou e o CÓDIGO (nunca a frase genérica — BUG 03/12 15:34:
 *  o 22007 da Pureza virava 'Não consegui gravar'); o texto técnico inteiro fica no console */
export const fraseDoErro = (e: { code?: string; message?: string } | null, acao: 'prévia' | 'gravação' = 'gravação'): string =>
  e?.code === 'P0001' && e.message ? e.message
    : e?.code === '42501' ? 'Sem acesso a esta fazenda.'
    : `O banco recusou a ${acao} (código ${e?.code ?? 'sem código'}). Nada foi gravado — avise o suporte com este código.`;

export function useTerraDaFazenda(fazendaId: string | null | undefined) {
  const [estado, setEstado] = useState<{ terra: TerraDaFazenda | null; carregando: boolean; erro: string | null }>({ terra: null, carregando: false, erro: null });
  const [versao, setVersao] = useState(0);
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
  }, [fazendaId, versao]);

  const avaliar = useCallback(async (a: NovaAvaliacao, simular: boolean): Promise<RespostaDaTerra> => {
    const { data, error } = await semTipo.rpc('fn_terra_avaliacao_gravar', { p_fazenda: fazendaId, p_simular: simular, p_avaliacao: {
      data: a.data, valor_ha: a.valorHa, fonte_tipo: a.fonteTipo, base: a.base, fonte: a.fonte, observacao: a.observacao } });
    if (error) { console.error('[valor da terra] gravar', error); return { ok: false, erro: fraseDoErro(error, simular ? 'prévia' : 'gravação'), valorHa: null, areaHa: null, valorTotal: null, criaTerra: false, base: null }; }
    if (!simular) setVersao(v => v + 1);
    const r = data ?? {};
    return { ok: true, erro: null, valorHa: num(r.valor_ha), areaHa: num(r.area_ha), valorTotal: num(r.valor_total), criaTerra: r.cria_terra === true,
      base: typeof r.base === 'string' ? r.base : null };
  }, [fazendaId]);

  const definirPct = useCallback(async (pct: number | null, simular: boolean): Promise<{ ok: boolean; erro: string | null; antes: number | null }> => {
    const { data, error } = await semTipo.rpc('fn_terra_projecao_definir', { p_fazenda: fazendaId, p_pct: pct, p_simular: simular });
    if (error) { console.error('[valor da terra] %', error); return { ok: false, erro: fraseDoErro(error, simular ? 'prévia' : 'gravação'), antes: null }; }
    if (!simular) setVersao(v => v + 1);
    return { ok: true, erro: null, antes: num(data?.antes) };
  }, [fazendaId]);

  return { ...estado, avaliar, definirPct };
}
