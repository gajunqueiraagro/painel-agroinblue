/**
 * VISAO-GERAL-3-BLOCOS-01 · P1 (Chat 03/12 11:15) — o LEITOR do "Próximos 30 dias": a MESMA fonte da CPR e da lista de Lançamentos
 * (`fn_fin_v2_lista_pagina`), só o que ainda vai acontecer (Previsto · Programado · Agendado). Nada é somado na tela: os totais vêm da RPC.
 *
 * VG-AJUSTES-02 item 3 (mock v3 aprovado, Gabriel 04/12 10:07; D1–D4):
 *   - D2: a janela INCLUI HOJE — de hoje até hoje + 29 (30 dias corridos). Antes começava amanhã e as contas de hoje não caíam em lugar nenhum
 *     (NJ 04/12: 5 contas, R$ 67.100,70);
 *   - os VENCIDOS (vencimento antes de hoje) pelo CASO do banco (`fn_vencidos_proposta`, lote 117700, a mesma fonte do "Resolver vencidos" da
 *     CPR): "em aberto" = sem pista + saldo do contrato (o Semecat, dívida real); "já pagos, falta a baixa" = pago no extrato · cartão · pago
 *     direto pelo financiamento (o Coimma/BRDE) · duplicado — nunca listados como dívida (Chat 10:05 item 2);
 *   - D1: o Saldo projetado é a regra da CPR (`cprRecorte`: o caixa de hoje − os vencidos a pagar + os vencidos a receber − a pagar + a
 *     receber da janela), com o caixa de hoje de `useCaixaDoCliente` (o MESMO card da CPR). `DESCONTA_JA_PAGOS` é o D5 (pendente).
 */
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { lerVencidos, type CasoVencido, type VencidoProposto } from '@/lib/financeiro/vencidos';

const STATUS_QUE_VAI_ACONTECER = ['previsto', 'programado', 'agendado'] as const;
/** os casos do banco que DIZEM que o vencido já foi pago (falta só a baixa) — nunca aparecem como dívida no bloco */
export const CASOS_JA_PAGOS: readonly CasoVencido[] = ['extrato', 'cartao', 'pago_direto', 'duplicado'];
/** D5 (pendente do Gabriel, relatório valores-20261204-1009): false = a regra da CPR ao pé da letra (D1: todo vencido em aberto conta no
 *  saldo, inclusive os já pagos sem baixa); true = o saldo desconta os já pagos. A linha cinza diz qual vale. */
export const DESCONTA_JA_PAGOS = false;
export const QUANTOS = { vencidos: 3, aPagar: 5, aReceber: 3 } as const;

export interface ContaDoPeriodo { n: number; valor: number }
export interface LinhaP30 {
  id: string; vencimento: string; fornecedor: string | null; descricao: string | null; conta: string | null; valor: number;
  entrada: boolean; selo: string | null;
}
export interface DadosProximos30 {
  janela: { de: string; ate: string };
  caixaHoje: number | null;
  conciliadoAte: string | null;
  aPagar: ContaDoPeriodo;
  aReceber: ContaDoPeriodo;
  vencidoPagar: ContaDoPeriodo;
  jaPagos: ContaDoPeriodo & { porCaso: Partial<Record<CasoVencido, number>> };
  vencidoReceber: ContaDoPeriodo;
  maioresVencidos: LinhaP30[];
  maioresAPagar: LinhaP30[];
  maioresAReceber: LinhaP30[];
  saldoProjetado: number | null;
}

const ehObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v
  : typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)) ? Number(v) : 0);
const txt = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v : null);

const somaDias = (iso: string, n: number) => {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** D2: de HOJE até hoje + 29 (= 30 dias corridos, hoje incluído), em 'aaaa-mm-dd'. PURA. */
export function janelaDos30Dias(hoje: string): { de: string; ate: string } {
  return { de: hoje, ate: somaDias(hoje, 29) };
}
/** a véspera de hoje: o último dia dos vencidos. PURA. */
export const vesperaDe = (hoje: string): string => somaDias(hoje, -1);

/** O p_filtros de uma ida (janela ou vencidos). PURA. */
export function filtrosDos30Dias(hoje: string, tipo: '1-Entradas' | '2-Saídas', fazendaId: string | null, recorte: 'janela' | 'vencidos' = 'janela'): Record<string, unknown> {
  const { de, ate } = recorte === 'janela' ? janelaDos30Dias(hoje) : { de: '2000-01-01', ate: vesperaDe(hoje) };
  return { dimensao: 'vencimento', modo_sem_caixa: 'ocultar', de, ate, tipo_operacao: tipo, status: [...STATUS_QUE_VAI_ACONTECER],
    ...(fazendaId ? { fazenda_id: fazendaId } : {}) };
}
/** a ordem da RPC que traz o MAIOR valor primeiro: o valor é com sinal — a saída mais negativa vem no 'asc' (medido no NJ 04/12). PURA. */
export const ordemDoMaior = (tipo: '1-Entradas' | '2-Saídas') => ({ campo: 'valor', dir: tipo === '2-Saídas' ? 'asc' : 'desc' });

/** o selo da origem de um a receber (o mock: "OC", "recorrência"). PURA. */
/** o selo é CURTO (cabe inteiro ao lado do nome, nunca corta); a frase inteira vai no title (régua 04/12: "pede 163px, tem 112") */
export const SELO_EXPLICADO: Readonly<Record<string, string>> = {
  contrato: 'saldo do contrato · recurso próprio (dívida real, não é pago direto pelo financiamento)',
  OC: 'operação comercial',
  'recorrência': 'lançamento da recorrência',
};

export function seloDaOrigem(origem: string | null): string | null {
  if (origem === 'operacao_comercial') return 'OC';
  if (origem === 'recorrencia') return 'recorrência';
  return null;
}

/** Uma resposta da `fn_fin_v2_lista_pagina` → total + as linhas; resposta torta = nulo (nunca zeros inventados). PURA. */
export function lerIda(r: unknown, tipo: '1-Entradas' | '2-Saídas', nomes: { fornecedor: (id: string | null) => string | null; conta: (id: string | null) => string | null }):
  { total: ContaDoPeriodo; linhas: LinhaP30[] } | null {
  if (!ehObj(r) || !ehObj(r.totais)) return null;
  const entrada = tipo === '1-Entradas';
  const linhas = (Array.isArray(r.linhas) ? r.linhas : []).filter(ehObj).map((l): LinhaP30 | null => {
    const id = txt(l.id); const venc = txt(l.data_vencimento);
    if (!id || !venc) return null;
    return { id, vencimento: venc.slice(0, 10), fornecedor: nomes.fornecedor(txt(l.favorecido_id)), descricao: txt(l.descricao),
      conta: nomes.conta(txt(l.conta_bancaria_id)), valor: Math.abs(num(l.valor)), entrada, selo: entrada ? seloDaOrigem(txt(l.origem_lancamento)) : null };
  }).filter((l): l is LinhaP30 => !!l);
  return { total: { n: num(r.total_linhas), valor: Math.abs(num(entrada ? r.totais.entradas : r.totais.saidas)) }, linhas };
}

/** Os vencidos a pagar pelo caso do banco: os em aberto (com os maiores) e os já pagos, por caso. `ids` = o recorte da fazenda (nulo = Global). PURA. */
export function separarVencidos(lista: readonly VencidoProposto[], ids: ReadonlySet<string> | null, quantos: number = QUANTOS.vencidos) {
  const saidas = lista.filter((v) => !v.entrada && (!ids || ids.has(v.id)));
  const jaPagos = saidas.filter((v) => CASOS_JA_PAGOS.includes(v.caso));
  const abertos = saidas.filter((v) => !CASOS_JA_PAGOS.includes(v.caso));
  const soma = (l: readonly VencidoProposto[]) => Math.round(l.reduce((s, v) => s + v.valor, 0) * 100) / 100;
  const porCaso: Partial<Record<CasoVencido, number>> = {};
  for (const v of jaPagos) porCaso[v.caso] = (porCaso[v.caso] ?? 0) + 1;
  const maiores = [...abertos].sort((a, b) => b.valor - a.valor || (a.vencimento ?? '').localeCompare(b.vencimento ?? '')).slice(0, quantos)
    .map((v): LinhaP30 => ({ id: v.id, vencimento: (v.vencimento ?? '').slice(0, 10), fornecedor: v.fornecedor, descricao: v.descricao, conta: v.conta,
      valor: v.valor, entrada: false, selo: v.caso === 'saldo_contrato' ? 'contrato' : null }));
  return { abertos: { n: abertos.length, valor: soma(abertos) }, jaPagos: { n: jaPagos.length, valor: soma(jaPagos), porCaso }, maiores };
}

/** D1 — a regra da CPR: caixa de hoje − vencidos a pagar + vencidos a receber − a pagar + a receber (a janela inclui hoje). Sem caixa = nulo. PURA. */
export function saldoProjetado(d: Pick<DadosProximos30, 'caixaHoje' | 'aPagar' | 'aReceber' | 'vencidoPagar' | 'jaPagos' | 'vencidoReceber'>,
  descontaJaPagos: boolean = DESCONTA_JA_PAGOS): number | null {
  if (d.caixaHoje == null) return null;
  const vencidos = d.vencidoPagar.valor + (descontaJaPagos ? 0 : d.jaPagos.valor);
  return Math.round((d.caixaHoje - vencidos + d.vencidoReceber.valor - d.aPagar.valor + d.aReceber.valor) * 100) / 100;
}

/** os maiores a receber: vencidos e da janela juntos, o maior primeiro. PURA. */
export const maioresAReceber = (venc: readonly LinhaP30[], janela: readonly LinhaP30[], quantos: number = QUANTOS.aReceber): LinhaP30[] =>
  [...venc, ...janela].sort((a, b) => b.valor - a.valor || a.vencimento.localeCompare(b.vencimento)).slice(0, quantos);

/** os ids dos vencidos a pagar da fazenda (para recortar a proposta do banco, que é do cliente inteiro) — páginas de 500 */
async function idsDosVencidosDaFazenda(clienteId: string, fazendaId: string, hoje: string): Promise<Set<string> | null> {
  const ids = new Set<string>();
  for (let pagina = 0; pagina < 20; pagina += 1) {
    const { data, error } = await (supabase as any).rpc('fn_fin_v2_lista_pagina',
      { p_cliente: clienteId, p_filtros: filtrosDos30Dias(hoje, '2-Saídas', fazendaId, 'vencidos'), p_ordem: { so_linhas: true }, p_pagina: pagina, p_por_pagina: 500 });
    if (error || !ehObj(data)) return null;
    const linhas = Array.isArray(data.linhas) ? data.linhas : [];
    for (const l of linhas) { const id = ehObj(l) ? txt(l.id) : null; if (id) ids.add(id); }
    if (linhas.length < 500) return ids;
  }
  return ids;
}

/** O hook: a janela (saídas e entradas, com as maiores linhas), os vencidos (o caso do banco + os a receber) e os nomes das linhas mostradas.
 *  O caixa de hoje chega de fora (o `useCaixaDoCliente` da tela): é o MESMO número do card da CPR. */
export function useProximos30(clienteId: string | null, fazendaId: string | null, hoje: string, caixa: { total: number; conciliadoAte: string | null } | null) {
  return useQuery({
    queryKey: ['vg-proximos-30', clienteId, fazendaId, hoje, caixa?.total ?? null],
    enabled: !!clienteId,
    staleTime: 60_000,
    queryFn: async (): Promise<DadosProximos30 | null> => {
      if (!clienteId) return null;
      const ida = (tipo: '1-Entradas' | '2-Saídas', recorte: 'janela' | 'vencidos', quantos: number) => (supabase as any).rpc('fn_fin_v2_lista_pagina',
        { p_cliente: clienteId, p_filtros: filtrosDos30Dias(hoje, tipo, fazendaId, recorte), p_ordem: ordemDoMaior(tipo), p_pagina: 0, p_por_pagina: quantos });
      const [s, e, er, vp, idsFaz] = await Promise.all([
        ida('2-Saídas', 'janela', QUANTOS.aPagar), ida('1-Entradas', 'janela', QUANTOS.aReceber), ida('1-Entradas', 'vencidos', QUANTOS.aReceber),
        (supabase as any).rpc('fn_vencidos_proposta', { p_cliente: clienteId, p_ids: null }),
        fazendaId ? idsDosVencidosDaFazenda(clienteId, fazendaId, hoje) : Promise.resolve(null),
      ]);
      if (s.error || e.error || er.error || vp.error || (fazendaId && !idsFaz)) {
        console.error('[vg-proximos-30]', s.error ?? e.error ?? er.error ?? vp.error ?? 'ids da fazenda');
        return null;
      }
      /* os nomes só das linhas mostradas (fornecedor e conta) — uma ida cada */
      const linhasCruas = [s.data, e.data, er.data].flatMap((r) => (ehObj(r) && Array.isArray(r.linhas) ? r.linhas.filter(ehObj) : []));
      const idsForn = [...new Set(linhasCruas.map((l) => txt(l.favorecido_id)).filter((x): x is string => !!x))];
      const idsConta = [...new Set(linhasCruas.map((l) => txt(l.conta_bancaria_id)).filter((x): x is string => !!x))];
      const [fs, cs] = await Promise.all([
        idsForn.length ? supabase.from('financeiro_fornecedores').select('id, nome').in('id', idsForn) : Promise.resolve({ data: [], error: null }),
        idsConta.length ? supabase.from('financeiro_contas_bancarias').select('id, nome_conta, nome_exibicao').in('id', idsConta) : Promise.resolve({ data: [], error: null }),
      ]);
      const forn = new Map<string, string | null>();
      for (const f of fs.data ?? []) forn.set(f.id, f.nome);
      const conta = new Map<string, string | null>();
      for (const c of cs.data ?? []) conta.set(c.id, c.nome_exibicao || c.nome_conta);
      const nomes = { fornecedor: (id: string | null) => (id ? forn.get(id) ?? null : null), conta: (id: string | null) => (id ? conta.get(id) ?? null : null) };
      const ps = lerIda(s.data, '2-Saídas', nomes); const pe = lerIda(e.data, '1-Entradas', nomes); const pv = lerIda(er.data, '1-Entradas', nomes);
      if (!ps || !pe || !pv) return null;
      const venc = separarVencidos(lerVencidos(vp.data), idsFaz);
      const d: Omit<DadosProximos30, 'saldoProjetado'> = {
        janela: janelaDos30Dias(hoje),
        /* o caixa é do CLIENTE inteiro (a CPR não tem caixa por fazenda): numa fazenda só, o saldo fica "—" com o porquê */
        caixaHoje: fazendaId ? null : caixa?.total ?? null, conciliadoAte: caixa?.conciliadoAte ?? null,
        aPagar: ps.total, aReceber: pe.total, vencidoPagar: venc.abertos, jaPagos: venc.jaPagos, vencidoReceber: pv.total,
        maioresVencidos: venc.maiores, maioresAPagar: ps.linhas, maioresAReceber: maioresAReceber(pv.linhas, pe.linhas),
      };
      return { ...d, saldoProjetado: saldoProjetado(d) };
    },
  });
}
