/**
 * FASE-SUGERIDA-01 — pergunta ao banco a fase sugerida (`fn_fase_sugerida`) para o NOVO lançamento de pecuária. Uma ida por combinação
 * (cliente · fornecedor · subcentro · itens da nota). A pergunta que falha nunca derruba o formulário: fica sem sugestão ("Todas (rateia)",
 * o de sempre) e o erro vai ao console — sugestão não decide nada (P146 vale para a consulta que DECIDE).
 */
import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { lerFaseSugerida, type FaseSugerida, type ItemParaFase } from '@/lib/financeiro/faseSugerida';

export function useFaseSugerida(
  clienteId: string | null | undefined, favorecidoId: string | null | undefined, planoContaId: string | null | undefined,
  itens: readonly ItemParaFase[] | null | undefined, ligado: boolean,
): FaseSugerida | null {
  const itensDoProduto = useMemo(() => (itens ?? []).filter((i) => !!i.ncm && !!i.descricao.trim())
    .map((i) => ({ ncm: i.ncm, descricao: i.descricao })), [itens]);
  const chave = ligado && clienteId && (favorecidoId || itensDoProduto.length)
    ? `${clienteId}|${favorecidoId ?? ''}|${planoContaId ?? ''}|${itensDoProduto.map((i) => `${i.ncm}:${i.descricao}`).join(';')}` : '';
  const [resposta, setResposta] = useState<{ chave: string; s: FaseSugerida | null }>({ chave: '', s: null });
  useEffect(() => {
    if (!chave || !clienteId) return;
    let vivo = true;
    void (async () => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- idioma documentado: o `.rpc` do repo (a função é nova nos tipos)
        const { data, error } = await (supabase as any).rpc('fn_fase_sugerida', {
          p_cliente_id: clienteId, p_favorecido_id: favorecidoId || null, p_plano_conta_id: planoContaId || null, p_itens: itensDoProduto,
        });
        if (error) throw error;
        if (vivo) setResposta({ chave, s: lerFaseSugerida(data) });
      } catch (e) { console.error('[FASE-SUGERIDA-01] fn_fase_sugerida', e); }
    })();
    return () => { vivo = false; };
  }, [chave, clienteId, favorecidoId, planoContaId, itensDoProduto]);
  return chave && resposta.chave === chave ? resposta.s : null;
}
