/**
 * CAIXA-VINCULAR-01 — as LEITURAS do "Vincular a um lançamento…" (só leem; a RLS do cliente vale). Falhou = `ok: false` (P146: nunca
 * vira "nenhum lançamento"). A regra de quem é provável mora em `vincularDaCaixa.ts`.
 *   · `lancamentosParaVincular`: as SAÍDAS vivas (a pagar e pagas) num período e numa faixa de valor (o modal);
 *   · `lancamentosPerto`: UMA leitura para todas as linhas da Caixa — cada linha com valor e vencimento pede a sua janela (±10 dias,
 *     valor ±10%); o resultado volta junto e a tela separa por linha;
 *   · `documentoDoArquivo` + `cancelarDocumento`: o Desfazer do 'vinculado' tira o anexo (com motivo; nada se apaga).
 */
import { supabase } from '@/integrations/supabase/client';
import { motivoDoErro, type Consulta } from '@/lib/financeiro/nfeConsultas';
import { FOLGA_DE_VALOR, JANELA_DIAS, type LancamentoParaVincular, type LidoParaVincular } from './vincularDaCaixa';

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- tabelas fora dos tipos gerados (e o join nomeado)
const db = () => supabase as any;
const LIMITE = 300;
const COLUNAS = 'id, descricao, valor, data_vencimento, data_pagamento, status_transacao, conta_bancaria_id, '
  + 'favorecido:financeiro_fornecedores!fk_flv2_favorecido_tenant(nome, cpf_cnpj)';
const DIA = 86_400_000;
const somaDias = (iso: string, n: number) => new Date(Date.parse(`${iso.slice(0, 10)}T12:00:00Z`) + n * DIA).toISOString().slice(0, 10);
const txt = (o: unknown, k: string): string | null => {
  const v = o && typeof o === 'object' ? Reflect.get(o, k) : null;
  return typeof v === 'string' && v.trim() ? v : null;
};

async function nomesDasContas(clienteId: string): Promise<Map<string, string>> {
  const r = await db().from('financeiro_contas_bancarias').select('id, nome_exibicao, nome_conta').eq('cliente_id', clienteId);
  const m = new Map<string, string>();
  for (const c of Array.isArray(r.data) ? r.data : []) {
    const id = txt(c, 'id');
    if (id) m.set(id, txt(c, 'nome_exibicao') ?? txt(c, 'nome_conta') ?? '');
  }
  return m;
}

function paraLancamento(x: unknown, contas: Map<string, string>): LancamentoParaVincular | null {
  const id = txt(x, 'id');
  const valor = Number(x && typeof x === 'object' ? Reflect.get(x, 'valor') : NaN);
  if (!id || !Number.isFinite(valor)) return null;
  const f = x && typeof x === 'object' ? Reflect.get(x, 'favorecido') : null;
  const conta = txt(x, 'conta_bancaria_id');
  return {
    id, descricao: txt(x, 'descricao'), fornecedor: txt(f, 'nome'), documento: txt(f, 'cpf_cnpj'), valor,
    vencimento: txt(x, 'data_vencimento'), pagamento: txt(x, 'data_pagamento'), status: txt(x, 'status_transacao') ?? '',
    conta: conta ? contas.get(conta) || null : null,
  };
}

const base = (clienteId: string) => db().from('financeiro_lancamentos_v2').select(COLUNAS)
  .eq('cliente_id', clienteId).eq('tipo_operacao', '2-Saídas').or('cancelado.is.null,cancelado.eq.false');

/** o modal: as saídas vivas no período e na faixa de valor (o texto, o fornecedor e a situação a tela filtra) */
export async function lancamentosParaVincular(clienteId: string, f: { de: string | null; ate: string | null; valorDe: number | null; valorAte: number | null; contaId: string | null }):
  Promise<Consulta<LancamentoParaVincular[]>> {
  try {
    let q = base(clienteId);
    if (f.de) q = q.gte('data_vencimento', f.de);
    if (f.ate) q = q.lte('data_vencimento', f.ate);
    if (f.valorDe != null) q = q.gte('valor', f.valorDe);
    if (f.valorAte != null) q = q.lte('valor', f.valorAte);
    if (f.contaId) q = q.eq('conta_bancaria_id', f.contaId);
    const [r, contas] = await Promise.all([q.order('data_vencimento', { ascending: true }).limit(LIMITE), nomesDasContas(clienteId)]);
    if (r.error) return { ok: false, motivo: motivoDoErro(r.error) };
    return { ok: true, valor: (Array.isArray(r.data) ? r.data : []).map((x: unknown) => paraLancamento(x, contas)).filter((x: LancamentoParaVincular | null): x is LancamentoParaVincular => !!x) };
  } catch (e) { return { ok: false, motivo: motivoDoErro(e) }; }
}

/** as linhas da Caixa: UMA leitura com a janela de cada linha (±10 dias, valor ±10%) */
export async function lancamentosPerto(clienteId: string, lidos: readonly LidoParaVincular[]): Promise<Consulta<LancamentoParaVincular[]>> {
  const janelas = lidos.filter((l) => l.valor != null && l.valor > 0 && l.vencimento && /^\d{4}-\d{2}-\d{2}/.test(l.vencimento)).map((l) => {
    const v = l.valor ?? 0;
    const venc = (l.vencimento ?? '').slice(0, 10);
    return `and(data_vencimento.gte.${somaDias(venc, -JANELA_DIAS)},data_vencimento.lte.${somaDias(venc, JANELA_DIAS)},`
      + `valor.gte.${(v * (1 - FOLGA_DE_VALOR)).toFixed(2)},valor.lte.${(v * (1 + FOLGA_DE_VALOR)).toFixed(2)})`;
  });
  if (!janelas.length) return { ok: true, valor: [] };
  try {
    const [r, contas] = await Promise.all([base(clienteId).or([...new Set(janelas)].slice(0, 60).join(',')).limit(LIMITE), nomesDasContas(clienteId)]);
    if (r.error) return { ok: false, motivo: motivoDoErro(r.error) };
    return { ok: true, valor: (Array.isArray(r.data) ? r.data : []).map((x: unknown) => paraLancamento(x, contas)).filter((x: LancamentoParaVincular | null): x is LancamentoParaVincular => !!x) };
  } catch (e) { return { ok: false, motivo: motivoDoErro(e) }; }
}

/** o documento que o Vincular anexou (o mesmo arquivo da Caixa, vivo, naquele lançamento) */
export async function documentoDoArquivo(clienteId: string, lancamentoId: string, url: string): Promise<Consulta<string | null>> {
  try {
    const r = await db().from('financeiro_lancamento_documentos').select('id').eq('cliente_id', clienteId).eq('lancamento_id', lancamentoId)
      .eq('url', url).eq('cancelado', false).limit(1);
    if (r.error) return { ok: false, motivo: motivoDoErro(r.error) };
    const d = Array.isArray(r.data) ? r.data[0] : null;
    return { ok: true, valor: txt(d, 'id') };
  } catch (e) { return { ok: false, motivo: motivoDoErro(e) }; }
}

export async function cancelarDocumento(clienteId: string, documentoId: string, motivo: string): Promise<Consulta<true>> {
  try {
    const r = await db().rpc('fin_documento_cancelar', { p_documento_id: documentoId, p_cliente_id: clienteId, p_motivo: motivo });
    if (r.error) return { ok: false, motivo: motivoDoErro(r.error) };
    return { ok: true, valor: true };
  } catch (e) { return { ok: false, motivo: motivoDoErro(e) }; }
}

/** CAIXA-VINCULAR-01 (Gabriel 09:04: "e se for errado?") — o ALVO inteiro de um botão de ligar: o lançamento como está hoje, a fazenda e
 *  os documentos que ele já tem (nº/tipo). Só lê. */
export interface AlvoDoVinculo extends LancamentoParaVincular { fazenda: string | null; documentos: string[] }
export async function lerAlvos(clienteId: string, ids: readonly string[]): Promise<Consulta<AlvoDoVinculo[]>> {
  const unicos = [...new Set(ids.filter(Boolean))];
  if (!unicos.length) return { ok: true, valor: [] };
  try {
    const [r, contas, docs] = await Promise.all([
      db().from('financeiro_lancamentos_v2').select(`${COLUNAS}, fazenda_id`).eq('cliente_id', clienteId).in('id', unicos),
      nomesDasContas(clienteId),
      db().from('financeiro_lancamento_documentos').select('lancamento_id, especie, numero').eq('cliente_id', clienteId).in('lancamento_id', unicos).eq('cancelado', false),
    ]);
    if (r.error) return { ok: false, motivo: motivoDoErro(r.error) };
    const linhas = Array.isArray(r.data) ? r.data : [];
    const fazIds = [...new Set(linhas.map((x: unknown) => txt(x, 'fazenda_id')).filter((x: string | null): x is string => !!x))];
    const faz = fazIds.length ? await db().from('fazendas').select('id, nome').in('id', fazIds) : { data: [] };
    const nomeFaz = new Map<string, string>((Array.isArray(faz.data) ? faz.data : []).map((f: unknown) => [txt(f, 'id') ?? '', txt(f, 'nome') ?? '']));
    const docsPor = new Map<string, string[]>();
    for (const d of Array.isArray(docs.data) ? docs.data : []) {
      const id = txt(d, 'lancamento_id');
      if (!id) continue;
      const rotulo = [txt(d, 'especie') === 'nf' ? 'NF' : txt(d, 'especie') ?? 'doc', txt(d, 'numero')].filter(Boolean).join(' ');
      docsPor.set(id, [...(docsPor.get(id) ?? []), rotulo]);
    }
    const alvos = linhas.map((x: unknown): AlvoDoVinculo | null => {
      const l = paraLancamento(x, contas);
      if (!l) return null;
      const f = txt(x, 'fazenda_id');
      return { ...l, fazenda: f ? nomeFaz.get(f) || null : null, documentos: docsPor.get(l.id) ?? [] };
    }).filter((x: AlvoDoVinculo | null): x is AlvoDoVinculo => !!x);
    return { ok: true, valor: unicos.map((id) => alvos.find((a: AlvoDoVinculo) => a.id === id)).filter((a): a is AlvoDoVinculo => !!a) };
  } catch (e) { return { ok: false, motivo: motivoDoErro(e) }; }
}
