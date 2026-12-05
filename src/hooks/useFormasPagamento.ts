/**
 * FORMA-PAGAMENTO-PADRAO-01 — o LEITOR ÚNICO do catálogo das formas de pagamento (`financeiro_formas_pagamento`, lote 114640).
 * O catálogo é global (o mesmo para todo cliente) e muda só por migration: lê-se UMA vez por sessão (a promessa fica guardada; uma falha não
 * fica guardada — a próxima montagem tenta de novo). Quem mostra ou escolhe forma usa este hook ou o `SeletorDeForma`; ninguém lê a tabela
 * direto e ninguém escreve lista de formas na tela.
 * ⚠ `(supabase as any)`: a tabela é nova e os tipos gerados ainda não a trazem (a única exceção do zero-cast); a linha é lida campo a campo.
 */
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { emOrdem, formaDaLinha, type FormaDoCatalogo } from '@/lib/financeiro/catalogoDeFormas';

let emVoo: Promise<FormaDoCatalogo[]> | null = null;

export function lerCatalogoDeFormas(): Promise<FormaDoCatalogo[]> {
  if (!emVoo) {
    emVoo = (async () => {
      const { data, error } = await (supabase as any)
        .from('financeiro_formas_pagamento')
        .select('codigo, nome, sigla, ordem, cor, ativo, tpag_nfe, grafias')
        .order('ordem');
      if (error) throw new Error(error.message ?? 'falha ao ler as formas de pagamento');
      const linhas: unknown[] = Array.isArray(data) ? data : [];
      return emOrdem(linhas.map(formaDaLinha).filter((f): f is FormaDoCatalogo => f !== null));
    })();
    emVoo.catch(() => { emVoo = null; });
  }
  return emVoo;
}

/** Só para os testes: esquece a leitura guardada. */
export function esquecerCatalogoDeFormas(): void { emVoo = null; }

export interface EstadoDasFormas {
  formas: FormaDoCatalogo[];
  carregando: boolean;
  /** "falhou" nunca vira lista vazia calada (P146): quem mostra diz que não conseguiu ler */
  erro: string | null;
}

export function useFormasPagamento(): EstadoDasFormas {
  const [estado, setEstado] = useState<EstadoDasFormas>({ formas: [], carregando: true, erro: null });
  useEffect(() => {
    let vivo = true;
    lerCatalogoDeFormas()
      .then((formas) => { if (vivo) setEstado({ formas, carregando: false, erro: null }); })
      .catch((e: unknown) => { if (vivo) setEstado({ formas: [], carregando: false, erro: e instanceof Error ? e.message : 'falha ao ler as formas' }); });
    return () => { vivo = false; };
  }, []);
  return estado;
}
