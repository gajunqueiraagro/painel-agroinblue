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
const COLUNAS = 'id, descricao, valor, data_vencimento, data_pagamento, data_competencia, financiamento_id, status_transacao, conta_bancaria_id, numero_documento, favorecido_id, '
  + 'favorecido:financeiro_fornecedores!fk_flv2_favorecido_tenant(nome, cpf_cnpj), '
  /* STATUS-COR-UNICA-01 (Chat 01/12 08:38/08:40): a fazenda (o CÓDIGO da lista de Lançamentos) e a marca de conciliado (o selo do Financeiro) */
  + 'fazenda_id, conciliado_em, fazenda:fazendas!financeiro_lancamentos_v2_fazenda_id_fkey(codigo, nome)';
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
  const fz = x && typeof x === 'object' ? Reflect.get(x, 'fazenda') : null;
  const conta = txt(x, 'conta_bancaria_id');
  return {
    id, descricao: txt(x, 'descricao'), fornecedor: txt(f, 'nome'), documento: txt(f, 'cpf_cnpj'), valor,
    vencimento: txt(x, 'data_vencimento'), pagamento: txt(x, 'data_pagamento'), status: txt(x, 'status_transacao') ?? '', numeroDocumento: txt(x, 'numero_documento'), fornecedorId: txt(x, 'favorecido_id'),
    competencia: txt(x, 'data_competencia'), financiamentoId: txt(x, 'financiamento_id'), nf: null, parcela: null,
    conta: conta ? contas.get(conta) || null : null,
    fazendaCodigo: txt(fz, 'codigo'), fazendaNome: txt(fz, 'nome'), conciliado: !!txt(x, 'conciliado_em'),
  };
}

const base = (clienteId: string) => db().from('financeiro_lancamentos_v2').select(COLUNAS)
  .eq('cliente_id', clienteId).eq('tipo_operacao', '2-Saídas').or('cancelado.is.null,cancelado.eq.false');

/** o modal: as saídas vivas no período e na faixa de valor (o texto, o fornecedor e a situação a tela filtra) */
export async function lancamentosParaVincular(clienteId: string, f: { de: string | null; ate: string | null; valorDe: number | null; valorAte: number | null; contaId: string | null;
  /** Chat 10:27: a situação vai ao BANCO (antes a tela filtrava os 300 mais antigos — abria em pagos de 2020) */
  situacao?: 'todos' | 'a_pagar' | 'pago';
  /** Chat 10:30 (Berrante): o texto digitado procura NO BANCO (descrição, nº do documento e nome do fornecedor), no cliente inteiro */
  termo?: string | null;
  /** o nº do documento do arquivo ("19954"): o lançamento com esse nº vem SEMPRE (fora do período/valor), para os "Mais prováveis" */
  numeroDoc?: string | null }):
  Promise<Consulta<LancamentoParaVincular[]>> {
  try {
    let q = base(clienteId);
    if (f.de) q = q.gte('data_vencimento', f.de);
    if (f.ate) q = q.lte('data_vencimento', f.ate);
    if (f.valorDe != null) q = q.gte('valor', f.valorDe);
    if (f.valorAte != null) q = q.lte('valor', f.valorAte);
    if (f.contaId) q = q.eq('conta_bancaria_id', f.contaId);
    if (f.situacao === 'a_pagar') q = q.in('status_transacao', ['previsto', 'programado', 'agendado']);
    if (f.situacao === 'pago') q = q.in('status_transacao', ['realizado', 'conciliado']);
    const termo = (f.termo ?? '').replace(/[%,()*]/g, ' ').trim();
    if (termo.length >= 2) {
      /* o fornecedor pelo nome (sem acento no ilike do banco é o unaccent da coluna de busca; aqui o ilike simples basta para "berran") */
      const fo = await db().from('financeiro_fornecedores').select('id').eq('cliente_id', clienteId).ilike('nome', `%${termo}%`).limit(200);
      const ids = (Array.isArray(fo.data) ? fo.data : []).map((x: unknown) => txt(x, 'id')).filter((x: string | null): x is string => !!x);
      const ors = [`descricao.ilike.%${termo}%`, `numero_documento.ilike.%${termo}%`];
      if (ids.length) ors.push(`favorecido_id.in.(${ids.join(',')})`);
      q = q.or(ors.join(','));
    }
    /* os mais recentes primeiro (o corte de 300 nunca deixa só o passado distante); a tela reordena pela proximidade */
    const [r, contas] = await Promise.all([q.order('data_vencimento', { ascending: false }).limit(LIMITE), nomesDasContas(clienteId)]);
    if (r.error) return { ok: false, motivo: motivoDoErro(r.error) };
    const achados = (Array.isArray(r.data) ? r.data : []).map((x: unknown) => paraLancamento(x, contas)).filter((x: LancamentoParaVincular | null): x is LancamentoParaVincular => !!x);
    const porNumero = await porNumeroDoDocumento(clienteId, f.numeroDoc ?? null, contas);
    return { ok: true, valor: await comACompra(clienteId, [...porNumero.filter((p) => !achados.some((a: LancamentoParaVincular) => a.id === p.id)), ...achados]) };
  } catch (e) { return { ok: false, motivo: motivoDoErro(e) }; }
}

const semZeros = (s: string | null | undefined) => (s ?? '').replace(/\D/g, '').replace(/^0+/, '');
/** os lançamentos com o MESMO nº de documento ("19954" acha "000.019.954" e "19954"), vivos, do cliente inteiro — no nº do lançamento E nos
 *  documentos anexados (Chat 30/11 07:37: a NF 763.364 está só no documento da 1/5) e as IRMÃS da compra deles (as N parcelas) */
async function porNumeroDoDocumento(clienteId: string, numero: string | null, contas: Map<string, string>): Promise<LancamentoParaVincular[]> {
  const d = semZeros(numero);
  if (d.length < 3) return [];
  const comPontos = d.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const [r, docs] = await Promise.all([
    base(clienteId).or(`numero_documento.ilike.%${d},numero_documento.ilike.%${comPontos}`).limit(20),
    db().from('financeiro_lancamento_documentos').select('lancamento_id, numero').eq('cliente_id', clienteId).eq('cancelado', false)
      .or(`numero.ilike.%${d},numero.ilike.%${comPontos}`).limit(20),
  ]);
  const ids = [...new Set((Array.isArray(docs.data) ? docs.data : []).filter((x: unknown) => semZeros(txt(x, 'numero')) === d)
    .map((x: unknown) => txt(x, 'lancamento_id')).filter((x: string | null): x is string => !!x))];
  const pelosDocs = ids.length ? await base(clienteId).in('id', ids).limit(20) : { data: [] };
  const fins = [...new Set((Array.isArray(pelosDocs.data) ? pelosDocs.data : []).map((x: unknown) => txt(x, 'financiamento_id')).filter((x: string | null): x is string => !!x))];
  const irmas = fins.length ? await base(clienteId).in('financiamento_id', fins).limit(72) : { data: [] };
  const vistos = new Set<string>();
  return [...(Array.isArray(r.data) ? r.data : []), ...(Array.isArray(pelosDocs.data) ? pelosDocs.data : []), ...(Array.isArray(irmas.data) ? irmas.data : [])]
    .map((x: unknown) => paraLancamento(x, contas))
    .filter((x: LancamentoParaVincular | null): x is LancamentoParaVincular => {
      if (!x || vistos.has(x.id)) return false;
      const ok = semZeros(x.numeroDocumento) === d || ids.includes(x.id) || (!!x.financiamentoId && fins.includes(x.financiamentoId));
      if (ok) vistos.add(x.id);
      return ok;
    });
}

/** Chat 30/11 07:37 — cada lançamento com a NF DA COMPRA (o nº do lançamento, ou o de QUALQUER irmã, ou o de um documento NF anexado a elas) e a
 *  parcela k/N (pelo vencimento) com a soma das N. Falhou a leitura extra = os lançamentos como vieram (sem NF/parcela), nunca vazio. */
export async function comACompra(clienteId: string, ls: LancamentoParaVincular[]): Promise<LancamentoParaVincular[]> {
  const fins = [...new Set(ls.map((l) => l.financiamentoId).filter((x): x is string => !!x))];
  try {
    const irmas = fins.length ? await db().from('financeiro_lancamentos_v2').select('id, financiamento_id, numero_documento, valor, data_vencimento')
      .eq('cliente_id', clienteId).in('financiamento_id', fins).or('cancelado.is.null,cancelado.eq.false') : { data: [] };
    const lista = (Array.isArray(irmas.data) ? irmas.data : []).map((x: unknown) => ({ id: txt(x, 'id') ?? '', fin: txt(x, 'financiamento_id') ?? '',
      nf: semZeros(txt(x, 'numero_documento')), valor: Math.abs(Number(Reflect.get(Object(x), 'valor')) || 0), venc: txt(x, 'data_vencimento') ?? '' }));
    const todosIds = [...new Set([...lista.map((x) => x.id), ...ls.map((l) => l.id)])].filter(Boolean);
    const docs = todosIds.length ? await db().from('financeiro_lancamento_documentos').select('lancamento_id, numero').eq('cliente_id', clienteId)
      .eq('especie', 'nf').eq('cancelado', false).in('lancamento_id', todosIds) : { data: [] };
    const nfDoDoc = new Map<string, string>();
    for (const x of Array.isArray(docs.data) ? docs.data : []) { const id = txt(x, 'lancamento_id'); const n = semZeros(txt(x, 'numero')); if (id && n && !nfDoDoc.has(id)) nfDoDoc.set(id, n); }
    const nfDaCompra = new Map<string, string>();
    for (const x of lista) { const n = x.nf || nfDoDoc.get(x.id) || ''; if (n && !nfDaCompra.has(x.fin)) nfDaCompra.set(x.fin, n); }
    const comPontos = (n: string) => n.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return ls.map((l) => {
      const proprio = semZeros(l.numeroDocumento) || nfDoDoc.get(l.id) || '';
      const daCompra = l.financiamentoId ? nfDaCompra.get(l.financiamentoId) ?? '' : '';
      const ps = l.financiamentoId ? lista.filter((x) => x.fin === l.financiamentoId).sort((a, b) => a.venc.localeCompare(b.venc) || a.id.localeCompare(b.id)) : [];
      const k = ps.findIndex((x) => x.id === l.id) + 1;
      return { ...l, nf: proprio || daCompra ? comPontos(proprio || daCompra) : null,
        parcela: ps.length >= 2 && k > 0 ? { k, n: ps.length, soma: Math.round(ps.reduce((s, x) => s + x.valor, 0) * 100) / 100 } : null };
    });
  } catch (e) { console.error('[vincular] a compra', e); return ls; }
}

/** as linhas da Caixa: UMA leitura com a janela de cada linha (±10 dias, valor ±10%) */
export async function lancamentosPerto(clienteId: string, lidos: readonly LidoParaVincular[]): Promise<Consulta<LancamentoParaVincular[]>> {
  const janelas = lidos.filter((l) => l.valor != null && l.valor > 0 && l.vencimento && /^\d{4}-\d{2}-\d{2}/.test(l.vencimento)).map((l) => {
    const v = l.valor ?? 0;
    const venc = (l.vencimento ?? '').slice(0, 10);
    return `and(data_vencimento.gte.${somaDias(venc, -JANELA_DIAS)},data_vencimento.lte.${somaDias(venc, JANELA_DIAS)},`
      + `valor.gte.${(v * (1 - FOLGA_DE_VALOR)).toFixed(2)},valor.lte.${(v * (1 + FOLGA_DE_VALOR)).toFixed(2)})`;
  });
  const numeros = [...new Set(lidos.map((l) => l.numeroDoc).filter((n): n is string => !!n))].slice(0, 20);
  /* energia (Gabriel 01/12, Elektro): a UC/instalação da fatura na DESCRIÇÃO do lançamento — como impressa e só os dígitos */
  const ucs = [...new Set(lidos.flatMap((l) => l.uc ?? []).flatMap((u) => [u, u.replace(/\D/g, '')]).filter((u) => u.replace(/\D/g, '').length >= 6))].slice(0, 20);
  if (!janelas.length && !numeros.length && !ucs.length) return { ok: true, valor: [] };
  try {
    const contas = await nomesDasContas(clienteId);
    const r = janelas.length ? await base(clienteId).or([...new Set(janelas)].slice(0, 60).join(',')).limit(LIMITE) : { data: [], error: null };
    if (r.error) return { ok: false, motivo: motivoDoErro(r.error) };
    const achados = (Array.isArray(r.data) ? r.data : []).map((x: unknown) => paraLancamento(x, contas)).filter((x: LancamentoParaVincular | null): x is LancamentoParaVincular => !!x);
    /* Chat 10:30: o lançamento com o MESMO nº de documento do arquivo (o boleto escaneado não tem valor nem vencimento lidos) */
    for (const n of numeros) for (const p of await porNumeroDoDocumento(clienteId, n, contas)) if (!achados.some((a: LancamentoParaVincular) => a.id === p.id)) achados.push(p);
    if (ucs.length) {
      const u = await base(clienteId).or(ucs.map((x) => `descricao.ilike.%${x.replace(/[%,()]/g, '')}%`).join(',')).limit(LIMITE);
      if (u.error) return { ok: false, motivo: motivoDoErro(u.error) };
      for (const x of Array.isArray(u.data) ? u.data : []) {
        const p = paraLancamento(x, contas);
        if (p && !achados.some((a: LancamentoParaVincular) => a.id === p.id)) achados.push(p);
      }
    }
    return { ok: true, valor: await comACompra(clienteId, achados) };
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
export interface AlvoDoVinculo extends LancamentoParaVincular {
  fazenda: string | null; documentos: string[];
  /** Chat 11:03 (2): a parcela de um parcelamento (o mesmo `financiamento_id`): k/N, a soma das N e as N (a NF manda em TODAS) */
  parcelamento?: { k: number; n: number; soma: number; ids: string[] } | null;
}
export async function lerAlvos(clienteId: string, ids: readonly string[]): Promise<Consulta<AlvoDoVinculo[]>> {
  const unicos = [...new Set(ids.filter(Boolean))];
  if (!unicos.length) return { ok: true, valor: [] };
  try {
    const [r, contas, docs] = await Promise.all([
      db().from('financeiro_lancamentos_v2').select(`${COLUNAS}, fazenda_id, financiamento_id`).eq('cliente_id', clienteId).in('id', unicos),
      nomesDasContas(clienteId),
      db().from('financeiro_lancamento_documentos').select('lancamento_id, especie, numero').eq('cliente_id', clienteId).in('lancamento_id', unicos).eq('cancelado', false),
    ]);
    if (r.error) return { ok: false, motivo: motivoDoErro(r.error) };
    const linhas = Array.isArray(r.data) ? r.data : [];
    const fazIds = [...new Set(linhas.map((x: unknown) => txt(x, 'fazenda_id')).filter((x: string | null): x is string => !!x))];
    const faz = fazIds.length ? await db().from('fazendas').select('id, nome').in('id', fazIds) : { data: [] };
    const nomeFaz = new Map<string, string>((Array.isArray(faz.data) ? faz.data : []).map((f: unknown) => [txt(f, 'id') ?? '', txt(f, 'nome') ?? '']));
    /* Chat 11:03 (4): o XML e o PDF da MESMA nota são UM documento com 2 arquivos ("NF 000.763.360 · 2 arquivos"), nunca dois */
    const arquivosPor = new Map<string, Map<string, number>>();
    for (const d of Array.isArray(docs.data) ? docs.data : []) {
      const id = txt(d, 'lancamento_id');
      if (!id) continue;
      const rotulo = [txt(d, 'especie') === 'nf' ? 'NF' : txt(d, 'especie') ?? 'doc', txt(d, 'numero')].filter(Boolean).join(' ');
      const m = arquivosPor.get(id) ?? new Map<string, number>();
      m.set(rotulo, (m.get(rotulo) ?? 0) + 1);
      arquivosPor.set(id, m);
    }
    const docsPor = new Map<string, string[]>([...arquivosPor].map(([id, m]) => [id, rotulosDosDocumentos(m)]));
    /* as irmãs do parcelamento (as vivas, pelo vencimento) */
    const fins = [...new Set(linhas.map((x: unknown) => txt(x, 'financiamento_id')).filter((x: string | null): x is string => !!x))];
    const irmas = fins.length ? await db().from('financeiro_lancamentos_v2').select('id, financiamento_id, valor, data_vencimento')
      .eq('cliente_id', clienteId).in('financiamento_id', fins).eq('cancelado', false) : { data: [] };
    const porFin = new Map<string, { id: string; valor: number; venc: string }[]>();
    for (const x of Array.isArray(irmas.data) ? irmas.data : []) {
      const f = txt(x, 'financiamento_id'); const id = txt(x, 'id');
      if (!f || !id) continue;
      porFin.set(f, [...(porFin.get(f) ?? []), { id, valor: Math.abs(Number(Reflect.get(x, 'valor')) || 0), venc: txt(x, 'data_vencimento') ?? '' }]);
    }
    const parcelamentoDe = (id: string, fin: string | null): AlvoDoVinculo['parcelamento'] => {
      const ps = fin ? [...(porFin.get(fin) ?? [])].sort((a, b) => a.venc.localeCompare(b.venc) || a.id.localeCompare(b.id)) : [];
      if (ps.length < 2) return null;
      return { k: ps.findIndex((p) => p.id === id) + 1, n: ps.length, soma: Math.round(ps.reduce((s, p) => s + p.valor, 0) * 100) / 100, ids: ps.map((p) => p.id) };
    };
    const alvos = linhas.map((x: unknown): AlvoDoVinculo | null => {
      const l = paraLancamento(x, contas);
      if (!l) return null;
      const f = txt(x, 'fazenda_id');
      return { ...l, fazenda: f ? nomeFaz.get(f) || null : null, documentos: docsPor.get(l.id) ?? [], parcelamento: parcelamentoDe(l.id, txt(x, 'financiamento_id')) };
    }).filter((x: AlvoDoVinculo | null): x is AlvoDoVinculo => !!x);
    return { ok: true, valor: unicos.map((id) => alvos.find((a: AlvoDoVinculo) => a.id === id)).filter((a): a is AlvoDoVinculo => !!a) };
  } catch (e) { return { ok: false, motivo: motivoDoErro(e) }; }
}

/** CAIXA-VINCULAR-01 · O DOCUMENTO MANDA (113680): o lançamento fica com o valor, o vencimento, a forma e o código do documento
 *  (aceitarValor = o operador viu a diferença na confirmação lado a lado). */
export async function aplicarDocumento(lancamentoId: string, d: { valor: number | null; vencimento: string | null; origemVencimento: 'nota' | 'boleto'; forma: string | null; dados: string | null },
  aceitarValor: boolean, simular: boolean): Promise<Consulta<{ ok: boolean; jaEstava: boolean; frase: string | null }>> {
  try {
    const r = await db().rpc('fn_lancamento_documento_manda', { p_lancamento: lancamentoId, p_valor: d.valor, p_vencimento: d.vencimento,
      p_origem_vencimento: d.origemVencimento, p_forma: d.forma, p_dados: d.dados, p_aceitar_valor: aceitarValor, p_motivo: 'documento vinculado na Caixa', p_simular: simular });
    if (r.error) return { ok: false, motivo: motivoDoErro(r.error) };
    const o = r.data && typeof r.data === 'object' ? r.data : {};
    const recusa = Reflect.get(o, 'recusa');
    return { ok: true, valor: { ok: Reflect.get(o, 'ok') === true, jaEstava: Reflect.get(o, 'ja_estava') === true, frase: txt(recusa, 'frase') } };
  } catch (e) { return { ok: false, motivo: motivoDoErro(e) }; }
}
export async function desfazerDocumento(lancamentoId: string): Promise<Consulta<true>> {
  try {
    const r = await db().rpc('fn_lancamento_documento_manda_desfazer', { p_lancamento: lancamentoId, p_simular: false });
    if (r.error) return { ok: false, motivo: motivoDoErro(r.error) };
    return { ok: true, valor: true };
  } catch (e) { return { ok: false, motivo: motivoDoErro(e) }; }
}
/** o fornecedor SEM CPF/CNPJ ganha o do documento (o vazio preenche; P31) — pela RPC de sempre do cadastro, com trilha e desfazer */
export async function preencherCnpjDoFornecedor(fornecedorId: string, cnpj: string, referencia: string): Promise<Consulta<true>> {
  try {
    const r = await db().rpc('fn_fornecedor_atualizar_campos', { p_fornecedor: fornecedorId, p_campos: { cpf_cnpj: cnpj }, p_origem: 'caixa', p_referencia: referencia, p_simular: false });
    if (r.error) return { ok: false, motivo: motivoDoErro(r.error) };
    return { ok: true, valor: true };
  } catch (e) { return { ok: false, motivo: motivoDoErro(e) }; }
}

/** um rótulo por documento; o mesmo documento em mais de um arquivo (XML + PDF) diz quantos (o tipo sem nº repete: são documentos diferentes) */
export function rotulosDosDocumentos(m: ReadonlyMap<string, number>): string[] {
  return [...m].flatMap(([rotulo, n]) => (/\d/.test(rotulo) ? [n > 1 ? `${rotulo} · ${n} arquivos` : rotulo] : Array.from({ length: n }, () => rotulo)));
}
