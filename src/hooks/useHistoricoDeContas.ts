/**
 * NF-CARTAO-SUGERE-01 — o histórico para a CONTA SUGERIDA (`fn_conta_sugerida_historico`, 119350, só leitura): em que conta o cliente pagou
 * este fornecedor e cada atividade nos últimos 12 meses. Falhou (ou a função ainda não existe) = null: a sugestão segue só com o que a nota
 * e o cadastro dizem (bandeira, titular) — nunca inventa histórico. Leitura que termina depois de fechar não escreve.
 */
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { HistoricoDeContas } from '@/lib/financeiro/contaSugerida';

const ehObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const lista = (x: unknown): Record<string, unknown>[] => (Array.isArray(x) ? x.filter(ehObj) : []);

/** A resposta do banco → o histórico (pura; testada). Forma desconhecida = null. */
export function historicoDoBanco(r: unknown): HistoricoDeContas | null {
  if (!ehObj(r)) return null;
  return {
    fornecedor: lista(r.fornecedor).flatMap((f) => (typeof f.conta_id === 'string' && typeof f.n === 'number'
      ? [{ contaId: f.conta_id, n: f.n, ultimo: typeof f.ultimo === 'string' ? f.ultimo : '' }] : [])),
    atividade: lista(r.atividade).flatMap((a) => (typeof a.conta_id === 'string' && typeof a.n === 'number' && typeof a.escopo === 'string'
      ? [{ contaId: a.conta_id, escopo: a.escopo, n: a.n }] : [])),
    /* NF-CARTAO-SUGERE-02 (119550) — a janela e as últimas compras; ausentes no banco antigo = fora da resposta */
    ...(typeof r.meses === 'number' ? { meses: r.meses } : {}),
    ...(Array.isArray(r.ultimas) ? { ultimas: lista(r.ultimas).flatMap((u) => (typeof u.id === 'string' && typeof u.data === 'string'
      ? [{ id: u.id, data: u.data, contaId: typeof u.conta_id === 'string' ? u.conta_id : null, valor: Number(u.valor) || 0,
        status: typeof u.status === 'string' ? u.status : '', nf: typeof u.nf === 'string' ? u.nf : null, loja: typeof u.loja === 'string' ? u.loja : null }] : [])) } : {}),
    /* SUGESTAO-CNPJ-FAZENDA-01 (lote 113870) — o degrau da fazenda da nota; ausente (banco sem o lote ou sem fazenda) = fora da resposta (só o fornecedor) */
    ...(ehObj(r.fazenda) && typeof r.fazenda.nome === 'string' ? { fazenda: { nome: r.fazenda.nome,
      contas: lista(r.fazenda.contas).flatMap((f) => (typeof f.conta_id === 'string' && typeof f.n === 'number'
        ? [{ contaId: f.conta_id, n: f.n, ultimo: typeof f.ultimo === 'string' ? f.ultimo : '' }] : [])) } } : {}),
  };
}

/** A bandeira e o titular dos CARTÕES do cliente (fora da lista principal de contas: só o fluxo da nota precisa). Falhou = {} (a bandeira
 *  sai do nome; o titular fica "sem"). */
export type DadosDosCartoes = Record<string, { bandeira: string | null; titular_documento: string | null }>;
/** `undefined` = lendo */
export function useDadosDosCartoes(clienteId: string | null, ativo: boolean): DadosDosCartoes | undefined {
  const [d, setD] = useState<DadosDosCartoes | undefined>(undefined);
  useEffect(() => {
    if (!ativo || !clienteId) { setD({}); return; }
    let vivo = true;
    setD(undefined);
    void (supabase as any).from('financeiro_contas_bancarias').select('id, bandeira, titular_documento').eq('cliente_id', clienteId).eq('tipo_conta', 'cartao')
      .then(({ data, error }: { data: unknown; error: { message?: string } | null }) => {
        if (!vivo) return;
        if (error) { console.warn('[conta sugerida] cartões', error.message); setD({}); return; }
        const m: DadosDosCartoes = {};
        for (const r of lista(data)) if (typeof r.id === 'string') m[r.id] = { bandeira: typeof r.bandeira === 'string' ? r.bandeira : null,
          titular_documento: typeof r.titular_documento === 'string' ? r.titular_documento : null };
        setD(m);
      });
    return () => { vivo = false; };
  }, [clienteId, ativo]);
  return d;
}

/** `ativo` = só quando o lançamento nasce de uma nota (fora disso, nada é lido). `undefined` = lendo; `null` = sem histórico.
 *  NF-CARTAO-SUGERE-02 — `favorecidoId` é o fornecedor DO FORMULÁRIO (o escolhido/confirmado pelo operador): trocar relê. */
export function useHistoricoDeContas(clienteId: string | null, favorecidoId: string | null, ativo: boolean,
  /* SUGESTAO-CNPJ-FAZENDA-01 — a fazenda do formulário (a da IE da nota): o banco devolve também as contagens NESTA fazenda */
  fazendaId?: string | null): HistoricoDeContas | null | undefined {
  const [h, setH] = useState<HistoricoDeContas | null | undefined>(undefined);
  const fazenda = fazendaId && /^[0-9a-f-]{36}$/i.test(fazendaId) ? fazendaId : null;
  useEffect(() => {
    if (!ativo || !clienteId) { setH(null); return; }
    let vivo = true;
    setH(undefined);
    const base = { p_cliente_id: clienteId, p_favorecido_id: favorecidoId, p_meses: 12 };
    const pedir = (comFazenda: boolean) => (supabase as any).rpc('fn_conta_sugerida_historico', comFazenda ? { ...base, p_fazenda_id: fazenda } : base)
      .then(({ data, error }: { data: unknown; error: { message?: string } | null }) => {
        if (!vivo) return;
        /* banco sem o lote 113870 (sem p_fazenda_id): pede de novo como antes — os chips de sempre, nunca a linha vazia */
        if (error && comFazenda) { void pedir(false); return; }
        if (error) { console.warn('[conta sugerida] histórico indisponível', error.message); setH(null); return; }
        setH(historicoDoBanco(data));
      });
    void pedir(fazenda !== null);
    return () => { vivo = false; };
  }, [clienteId, favorecidoId, ativo, fazenda]);
  return h;
}
