/**
 * FIN-PRONTO-PAGAR-03 · G1 (Gabriel 01/12 17:28: "o Resumo lê a MESMA regra do banco") — o ponto "pronto para pagar" de UM lançamento gravado,
 * pela mesma função da CPR (`fn_pronto_para_pagar_estado`, que usa `_fn_pronto_final`/`_fn_pronto_cor`, a da lista). Nenhuma regra aqui:
 * o código e a cor vêm do banco; a frase é a da lib única (`dicaDoPronto`). Sem id (lançamento novo), sem ponto; falhou a leitura, sem ponto
 * (nunca um verde inventado). `releitura` muda quando o diálogo grava algo (documento, forma) e o ponto é lido de novo.
 */
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { hojeLocal } from '@/lib/datas/hojeLocal';
import { dicaDoPronto, lerCorPronto, partesDoPronto, type CorPronto } from '@/lib/financeiro/prontoParaPagar';

export interface ProntoDoLancamento { cor: CorPronto; dica: string }

/** A linha da `fn_pronto_para_pagar_estado` → o ponto (código desconhecido ou sem cor = nulo). */
export function prontoDaResposta(linha: unknown, vencimento: string | null, hoje: string): ProntoDoLancamento | null {
  if (typeof linha !== 'object' || linha === null) return null;
  const codigo = Reflect.get(linha, 'pronto_pagar');
  const cor = lerCorPronto(Reflect.get(linha, 'pronto_cor'));
  if (typeof codigo !== 'string' || !partesDoPronto(codigo) || !cor) return null;
  return { cor, dica: dicaDoPronto(codigo, cor, vencimento, hoje) };
}

export function useProntoDoLancamento(lancamentoId: string | null, vencimento: string | null, releitura: unknown): ProntoDoLancamento | null {
  const [pronto, setPronto] = useState<ProntoDoLancamento | null>(null);
  useEffect(() => {
    let vivo = true;
    setPronto(null);
    if (!lancamentoId) return;
    void (supabase as any).rpc('fn_pronto_para_pagar_estado', { p_ids: [lancamentoId] })
      .then(({ data, error }: { data: unknown; error: unknown }) => {
        if (!vivo) return;
        if (error) { console.error('[pronto do lançamento]', error); return; }
        setPronto(prontoDaResposta(Array.isArray(data) ? data[0] : null, vencimento, hojeLocal()));
      });
    return () => { vivo = false; };
  }, [lancamentoId, vencimento, releitura]);
  return pronto;
}
