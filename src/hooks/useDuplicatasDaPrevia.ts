/**
 * LANC-DUPLICATA-01 — os candidatos a "a mesma compra" do lançamento que está no formulário (gravado ou não), pela regra do banco
 * (`fn_lancamento_duplicatas_previa`). Lê com uma pausa de 400 ms depois da última mudança; a resposta atrasada não escreve; falhou = nenhum
 * (o aviso é ajuda, nunca bloqueia o Salvar).
 */
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { lerPar, lerPares, type ParDuplicata } from '@/lib/financeiro/duplicata';

export interface PerguntaDuplicata {
  clienteId: string | null; excluir: string | null; tipo: string; favorecidoId: string | null; valor: number; data: string;
  contaId: string | null; numeroDocumento: string | null; temDocumento: boolean; ativo: boolean;
}

export function useDuplicatasDaPrevia(p: PerguntaDuplicata): ParDuplicata[] {
  const [pares, setPares] = useState<ParDuplicata[]>([]);
  const { clienteId, excluir, tipo, favorecidoId, valor, data, contaId, numeroDocumento, temDocumento, ativo } = p;
  useEffect(() => {
    let vivo = true;
    setPares([]);
    if (!ativo || !clienteId || !(valor > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(data) || tipo.startsWith('3') || (!favorecidoId && !numeroDocumento)) return;
    const t = setTimeout(() => {
      void (supabase as any).rpc('fn_lancamento_duplicatas_previa', {
        p_cliente: clienteId, p_excluir: excluir, p_tipo: tipo, p_favorecido: favorecidoId, p_valor: valor, p_data: data,
        p_conta: contaId, p_numero_documento: numeroDocumento, p_tem_documento: temDocumento,
      }).then(({ data: d, error }: { data: unknown; error: unknown }) => {
        if (!vivo) return;
        if (error) { console.error('[duplicata] prévia', error); return; }
        setPares(lerPares(d));
      });
    }, 400);
    return () => { vivo = false; clearTimeout(t); };
  }, [ativo, clienteId, excluir, tipo, favorecidoId, valor, data, contaId, numeroDocumento, temDocumento]);
  return pares;
}

/** LANC-DUPLICATA-01 (mock item 3) — os pares dos lançamentos da PÁGINA da lista (só os visíveis: no máximo 500 por pedido); falhou = nenhum. */
export function useDuplicatasDaPagina(clienteId: string | null, ids: readonly string[]): ReadonlyMap<string, ParDuplicata> {
  const [mapa, setMapa] = useState<ReadonlyMap<string, ParDuplicata>>(new Map());
  const chave = ids.slice(0, 500).join(',');
  useEffect(() => {
    let vivo = true;
    if (!clienteId || !chave) { setMapa(new Map()); return; }
    void (supabase as any).rpc('fn_lancamento_duplicatas', { p_cliente: clienteId, p_ids: chave.split(',') })
      .then(({ data, error }: { data: unknown; error: unknown }) => {
        if (!vivo) return;
        if (error) { console.error('[duplicata] página', error); setMapa(new Map()); return; }
        const m = new Map<string, ParDuplicata>();
        for (const linha of Array.isArray(data) ? data : []) {
          const id = typeof linha === 'object' && linha !== null ? Reflect.get(linha, 'lancamento_id') : null;
          const par = lerPar(linha);
          if (typeof id === 'string' && par && !m.has(id)) m.set(id, par);
        }
        setMapa(m);
      });
    return () => { vivo = false; };
  }, [clienteId, chave]);
  return mapa;
}
