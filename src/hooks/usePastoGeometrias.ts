import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import { useFazenda } from '@/contexts/FazendaContext';
import { pastosMudaramPorFora } from '@/hooks/usePastos';
import { toast } from 'sonner';
import { fraseDo42501 } from '@/lib/mapa/fraseDaPermissao';

/**
 * MAPA-IMPORT-01a — os polígonos do mapa da fazenda (`fazenda_geometrias`): um por pasto (tipo 'pasto') e as áreas da fazenda
 * (reserva, APP, benfeitoria...). Gravar o mapa inteiro é SÓ pela `fn_mapa_fazenda_substituir` (apaga e grava numa transação; erro
 * desfaz tudo). A área em ha não é gravada: sai do polígono na leitura.
 */
export type TipoGeometria =
  | 'pasto' | 'area_sem_uso' | 'reserva_legal' | 'app' | 'benfeitoria' | 'estrada' | 'area_total' | 'outra';

export interface FazendaGeometria {
  id: string;
  fazenda_id: string;
  cliente_id: string;
  pasto_id: string | null;
  tipo: string;
  nome_original: string;
  geojson: GeoJSON.Geometry;
  cor: string | null;
  created_at: string;
  updated_at: string;
}

/** MAPA-IMPORT-01b: `pasto_novo` cria o pasto (nome = `nome_original`, área inicial = `area_ha`) na mesma transação e grava o polígono
 *  ligado a ele. */
export interface PoligonoParaGravar {
  tipo: TipoGeometria | 'pasto_novo';
  pasto_id: string | null;
  nome_original: string;
  geojson: GeoJSON.Geometry;
  cor?: string | null;
  area_ha?: number;
  /** MAPA-IMPORT-KMZ-01 etapa 2 (lote 117610) — só no talhão novo: o `tipo_uso` (`agricultura`/`eucalipto`); sem ele o banco grava 'recria'. */
  tipo_uso?: 'agricultura' | 'eucalipto';
}

function ehGeometria(j: Json): j is Json & GeoJSON.Geometry {
  return typeof j === 'object' && j !== null && !Array.isArray(j) && typeof j.type === 'string';
}

/** A frase da recusa do banco (o texto cru vai ao console). */
function fraseDoErro(erro: { code?: string; message?: string } | null | undefined, padrao: string): string {
  if (erro?.code === '23505' && erro.message?.startsWith('Já existe um pasto')) return 'Já existe um pasto com este nome nesta fazenda.';
  if (erro?.code === '23505') return 'Este pasto já tem um polígono. Desvincule o outro antes.';
  if (erro?.code === '23514') return 'O polígono não pode ser ligado a um pasto de outra fazenda.';
  if (erro?.code === '42501') return fraseDo42501(erro.message);
  return padrao;
}

export function usePastoGeometrias() {
  const { fazendaAtual } = useFazenda();
  const [geometrias, setGeometrias] = useState<FazendaGeometria[]>([]);
  const [loading, setLoading] = useState(true);

  const fazendaId = fazendaAtual?.id === '__global__' ? undefined : fazendaAtual?.id;
  const clienteId = fazendaAtual?.cliente_id;

  const loadGeometrias = useCallback(async () => {
    if (!fazendaId) { setGeometrias([]); setLoading(false); return; }
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('fazenda_geometrias')
        .select('*')
        .eq('fazenda_id', fazendaId)
        .order('nome_original');
      if (error) { toast.error('Erro ao carregar geometrias'); console.error(error); return; }
      const lidas: FazendaGeometria[] = [];
      for (const d of data ?? []) {
        if (ehGeometria(d.geojson)) lidas.push({ ...d, geojson: d.geojson });
        else console.error('fazenda_geometrias: geojson sem tipo', d.id);
      }
      setGeometrias(lidas);
    } catch (e) {
      toast.error('Erro ao carregar geometrias');
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [fazendaId]);

  useEffect(() => { loadGeometrias(); }, [loadGeometrias]);

  /** Troca o mapa da fazenda inteiro (lista vazia = remove o mapa). Com `aoRecusar` a recusa vai para quem chamou (o modal a escreve
   *  no rodapé, sem toast por cima do Salvar); sem ela, toast. */
  const substituirMapa = useCallback(async (
    poligonos: PoligonoParaGravar[], sucesso: string, aoRecusar?: (frase: string) => void,
  ) => {
    const recusar = (frase: string) => { if (aoRecusar) aoRecusar(frase); else toast.error(frase); };
    if (!fazendaId) return false;
    try {
      const { error } = await supabase.rpc('fn_mapa_fazenda_substituir', {
        p_fazenda_id: fazendaId,
        p_poligonos: poligonos.map((p): Json => ({
          tipo: p.tipo,
          pasto_id: p.pasto_id,
          nome_original: p.nome_original,
          // a interface do GeoJSON não cabe no tipo Json do client; a cópia JSON é o próprio dado que vai no corpo (sem `as`).
          geojson: JSON.parse(JSON.stringify(p.geojson)),
          cor: p.cor ?? null,
          area_ha: p.area_ha ?? null,
          /* MAPA-IMPORT-KMZ-01 etapa 2 (lote 117610): o talhão novo leva o tipo de uso; o banco só aceita agricultura/eucalipto */
          ...(p.tipo_uso ? { tipo_uso: p.tipo_uso } : {}),
        })),
      });
      if (error) { recusar(fraseDoErro(error, 'Erro ao salvar o mapa. Nada foi alterado.')); console.error(error); return false; }
      if (clienteId && poligonos.some(p => p.tipo === 'pasto_novo')) pastosMudaramPorFora(clienteId);
      toast.success(sucesso);
      return true;
    } catch (e) {
      recusar('Erro ao salvar o mapa. Nada foi alterado.');
      console.error(e);
      return false;
    } finally {
      await loadGeometrias();
    }
  }, [fazendaId, clienteId, loadGeometrias]);

  const salvarGeometrias = useCallback(
    (poligonos: PoligonoParaGravar[], opcoes?: { aoRecusar?: (frase: string) => void }) =>
      substituirMapa(poligonos, `${poligonos.length} polígonos salvos`, opcoes?.aoRecusar),
    [substituirMapa],
  );

  const removerGeometrias = useCallback(() => substituirMapa([], 'Mapa removido com sucesso'), [substituirMapa]);

  // --- Single geometry CRUD ---

  const atualizarGeometria = useCallback(async (
    id: string,
    updates: { nome_original?: string; pasto_id?: string | null; tipo?: TipoGeometria; cor?: string | null }
  ) => {
    const { error } = await supabase
      .from('fazenda_geometrias')
      .update(updates)
      .eq('id', id);
    if (error) { toast.error(fraseDoErro(error, 'Erro ao atualizar polígono')); console.error(error); return false; }
    await loadGeometrias();
    return true;
  }, [loadGeometrias]);

  const excluirGeometrias = useCallback(async (ids: string[]) => {
    if (ids.length === 0) return false;
    const { error } = await supabase
      .from('fazenda_geometrias')
      .delete()
      .in('id', ids);
    if (error) { toast.error('Erro ao excluir polígonos'); console.error(error); return false; }
    toast.success(`${ids.length} polígono(s) excluído(s)`);
    await loadGeometrias();
    return true;
  }, [loadGeometrias]);

  /** Vincular = tipo 'pasto' com o pasto; desvincular = tipo 'outra' sem pasto (o banco exige os dois juntos). */
  const vincularPasto = useCallback(async (geoId: string, pastoId: string | null) => {
    return atualizarGeometria(geoId, pastoId ? { tipo: 'pasto', pasto_id: pastoId } : { tipo: 'outra', pasto_id: null });
  }, [atualizarGeometria]);

  return {
    geometrias, loading, loadGeometrias, salvarGeometrias, removerGeometrias,
    atualizarGeometria, excluirGeometrias, vincularPasto,
  };
}
