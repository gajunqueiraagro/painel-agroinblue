/**
 * OF 13:23 (2) — o estado da conta TecnoSpeed se ATUALIZA SOZINHO ao abrir a tela (Contas bancárias, Bancos conectados › TecnoSpeed): as
 * pendentes com consulta velha (> 5 min) vão à borda (`estado`, um por vez, no máximo 5), que grava o estado novo; depois a tela relê.
 * Só uma vez por abertura (a mesma lista não dispara de novo). A consulta do estado não gasta busca de extrato. Falhou = a tela segue com o que
 * tem (o "consultado às" mostra de quando é).
 */
import { useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { pendentesParaConsultar, type ContaPermitida } from '@/lib/openfinance/openfinanceNaLinha';

export function useEstadoTecnoSpeedAoAbrir(permitidas: readonly ContaPermitida[] | null, depois: () => void, ligado = true) {
  const feitas = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!ligado || !permitidas) return;
    const ids = pendentesParaConsultar(permitidas, Date.now()).filter(id => !feitas.current.has(id));
    if (ids.length === 0) return;
    ids.forEach(id => feitas.current.add(id));
    let vivo = true;
    void (async () => {
      let mudou = false;
      for (const id of ids) {
        try { const r = await supabase.functions.invoke('openfinance-tecnospeed', { body: { acao: 'estado', permitida_id: id } }); if (!r.error) mudou = true; } catch { /* segue */ }
        if (!vivo) return;
      }
      if (mudou && vivo) depois();
    })();
    return () => { vivo = false; };
  }, [permitidas, depois, ligado]);
}
