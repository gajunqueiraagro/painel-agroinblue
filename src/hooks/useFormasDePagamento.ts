/**
 * FORMA-PAGAMENTO-PADRAO-01 (lote 114640) — o LEITOR ÚNICO do catálogo das formas de pagamento (`financeiro_formas_pagamento`: nome gravado,
 * sigla, ordem). Quem escolhe forma (a recorrência primeiro; o lançamento e o contrato depois) lê daqui — nunca uma lista escrita na tela.
 * O banco recusa o que estiver fora do catálogo (gatilho), então a tela só oferece o que ele aceita. Cache de módulo: uma leitura por sessão.
 */
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface FormaDePagamento { codigo: string; nome: string; sigla: string; ordem: number }
let cache: Promise<FormaDePagamento[]> | null = null;

export function lerFormasDePagamento(): Promise<FormaDePagamento[]> {
  if (!cache) {
    cache = (async () => {
      let data: unknown = null; let error: unknown = null;
      try { ({ data, error } = await (supabase as any).from('financeiro_formas_pagamento').select('codigo, nome, sigla, ordem').eq('ativo', true).order('ordem')); }
      catch (e) { error = e; }
      if (error || !Array.isArray(data)) { cache = null; return []; }
      return data.filter((f: { nome?: unknown }) => typeof f.nome === 'string').map((f: FormaDePagamento) => ({ codigo: f.codigo, nome: f.nome, sigla: f.sigla, ordem: Number(f.ordem) }));
    })();
  }
  return cache;
}

export function useFormasDePagamento(): FormaDePagamento[] | null {
  const [formas, setFormas] = useState<FormaDePagamento[] | null>(null);
  useEffect(() => { let vivo = true; void lerFormasDePagamento().then((f) => { if (vivo) setFormas(f); }); return () => { vivo = false; }; }, []);
  return formas;
}
