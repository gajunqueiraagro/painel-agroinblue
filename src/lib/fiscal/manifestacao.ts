/**
 * NOTAS-MANIFESTACAO-90D-01 (mock aprovado pelo Gabriel 28/11 08:57; lote 113690) — as notas com Ciência que pedem a manifestação
 * conclusiva, o prazo (autorização + 90 dias, `_fn_fiscal_prazo_manifestacao`) e a decisão REGISTRADA no sistema. NADA vai à Receita:
 * o sistema só envia a Ciência 210210; Confirmação/Desconhecimento/Não realizada são feitas fora, por quem responde.
 * Lê e grava SÓ pelas RPCs (`fn_fiscal_a_manifestar`, `fn_fiscal_decisao_registrar`/`_desfazer`, `fn_fiscal_manifestacao_responsavel_gravar`).
 */
import { supabase } from '@/integrations/supabase/client';
import type { Consulta } from '@/lib/financeiro/nfeConsultas';

export type Decisao = 'confirmada' | 'desconhecida' | 'nao_realizada';
export type QuemResponde = 'contador' | 'cliente' | 'consultor';
export type SituacaoDaManifestacao = 'sem_decisao' | 'decidida_no_sistema' | 'feita_na_receita';
export interface NotaAManifestar {
  chave: string; titularId: string | null; numero: string; emitente: string | null; valor: number | null; emissao: string | null;
  prazo: string | null; faltam: number | null; decisao: Decisao | null; decisaoEm: string | null; observacao: string | null; situacao: SituacaoDaManifestacao;
}

export const ROTULO_DA_DECISAO: Record<Decisao, string> = { confirmada: 'Confirmada', desconhecida: 'Desconhecida', nao_realizada: 'Não realizada' };
export const ROTULO_DE_QUEM: Record<QuemResponde, string> = { contador: 'Contador', cliente: 'Cliente', consultor: 'Consultor' };
export const DIAS_DO_AVISO = 15;

/** "A manifestar" = as que ainda pedem algo NO PRAZO (sem decisão, ou decidida aqui e falta na Receita); "Fora do prazo" = venceu sem Receita */
export const pedeManifestacao = (n: NotaAManifestar) => n.situacao !== 'feita_na_receita' && (n.faltam == null || n.faltam >= 0);
export const foraDoPrazo = (n: NotaAManifestar) => n.situacao !== 'feita_na_receita' && n.faltam != null && n.faltam < 0;

/** o chip do card: âmbar "N a manifestar"; vermelho "N vencem em 15 dias" (quando há) — nenhum = sem chip */
export function chipDaManifestacao(lista: readonly NotaAManifestar[]): { texto: string; urgente: boolean; n: number } | null {
  const pede = lista.filter(pedeManifestacao);
  if (!pede.length) return null;
  const vencem = pede.filter((n) => n.faltam != null && n.faltam <= DIAS_DO_AVISO).length;
  return vencem > 0 ? { texto: `${vencem} vence${vencem > 1 ? 'm' : ''} em ${DIAS_DO_AVISO} dias`, urgente: true, n: pede.length }
    : { texto: `${pede.length} a manifestar`, urgente: false, n: pede.length };
}

/** a frase da situação (a coluna Situação; curta) */
export function fraseDaSituacao(n: NotaAManifestar): string {
  if (n.situacao === 'feita_na_receita') return 'feita na Receita';
  if (n.situacao === 'decidida_no_sistema') return `${(n.decisao ? ROTULO_DA_DECISAO[n.decisao] : 'decidida').toLowerCase()} no sistema · falta na Receita`;
  return 'sem decisão';
}

/* ═══ banco ═══ */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- o cliente tipado não conhece as RPCs novas
const db = () => (supabase as any);
const txt = (o: unknown, k: string): string | null => { const v = o && typeof o === 'object' ? Reflect.get(o, k) : null; return typeof v === 'string' && v !== '' ? v : null; };
const num = (o: unknown, k: string): number | null => { const v = o && typeof o === 'object' ? Reflect.get(o, k) : null; const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN; return Number.isFinite(n) ? n : null; };
const DECISOES: readonly Decisao[] = ['confirmada', 'desconhecida', 'nao_realizada'];
const SITUACOES: readonly SituacaoDaManifestacao[] = ['sem_decisao', 'decidida_no_sistema', 'feita_na_receita'];
const QUENS: readonly QuemResponde[] = ['contador', 'cliente', 'consultor'];
const motivo = (e: unknown) => txt(e, 'message') ?? 'falha ao falar com o banco';

export function notaDaLinha(x: unknown): NotaAManifestar | null {
  const chave = txt(x, 'chave');
  if (!chave) return null;
  const cent = num(x, 'valor_cent');
  return {
    chave, titularId: txt(x, 'titular_id'), numero: txt(x, 'numero') ?? '', emitente: txt(x, 'emitente_nome'), valor: cent == null ? null : cent / 100,
    emissao: txt(x, 'emissao'), prazo: txt(x, 'prazo'), faltam: num(x, 'faltam'),
    decisao: DECISOES.find((d) => d === txt(x, 'decisao')) ?? null, decisaoEm: txt(x, 'decisao_em'), observacao: txt(x, 'observacao'),
    situacao: SITUACOES.find((s) => s === txt(x, 'situacao')) ?? 'sem_decisao',
  };
}

export interface ManifestacaoApi {
  ler: (clienteId: string) => Promise<Consulta<{ notas: NotaAManifestar[]; quem: QuemResponde | null }>>;
  registrar: (clienteId: string, chave: string, decisao: Decisao, observacao: string | null) => Promise<string | null>;
  desfazer: (clienteId: string, chave: string, motivo: string) => Promise<string | null>;
  gravarQuem: (clienteId: string, quem: QuemResponde) => Promise<string | null>;
}

export const manifestacaoDoBanco: ManifestacaoApi = {
  async ler(clienteId) {
    try {
      const [r, q] = await Promise.all([
        db().rpc('fn_fiscal_a_manifestar', { p_cliente: clienteId }),
        db().from('fiscal_manifestacao_responsavel').select('quem').eq('cliente_id', clienteId).maybeSingle(),
      ]);
      if (r.error) return { ok: false, motivo: motivo(r.error) };
      const notas = (Array.isArray(r.data) ? r.data : []).map(notaDaLinha).filter((n: NotaAManifestar | null): n is NotaAManifestar => !!n);
      return { ok: true, valor: { notas, quem: QUENS.find((x) => x === txt(q.data, 'quem')) ?? null } };
    } catch (e) { return { ok: false, motivo: motivo(e) }; }
  },
  async registrar(clienteId, chave, decisao, observacao) {
    const r = await db().rpc('fn_fiscal_decisao_registrar', { p_cliente: clienteId, p_chave: chave, p_decisao: decisao, p_observacao: observacao, p_simular: false });
    return r.error ? motivo(r.error) : null;
  },
  async desfazer(clienteId, chave, m) {
    const r = await db().rpc('fn_fiscal_decisao_desfazer', { p_cliente: clienteId, p_chave: chave, p_motivo: m, p_simular: false });
    return r.error ? motivo(r.error) : null;
  },
  async gravarQuem(clienteId, quem) {
    const r = await db().rpc('fn_fiscal_manifestacao_responsavel_gravar', { p_cliente: clienteId, p_quem: quem, p_simular: false });
    return r.error ? motivo(r.error) : null;
  },
};
