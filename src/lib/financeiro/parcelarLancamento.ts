/**
 * "PARCELAR ESTE LANÇAMENTO" — P74 B (NOTA-CARTAO-PARCELADO-01, Gabriel 23/10/2026: "todo lançamento pode virar parcelado depois de
 * criado"). O lançamento à vista (1/1) vira a 1/N — o MESMO id, com a trilha — e nascem as outras N−1, pela MESMA RPC do "Atualizar e
 * parcelar" da nota (`fn_parcelamento_a_partir_do_lancamento`, que desde a 112350 leva a classificação DIVIDIDA às N na mesma transação).
 * Depois, os documentos do lançamento (os dele e os ligados a ele) ficam ligados às N (`fin_documento_vincular`, idempotente).
 * ⚠ PARCELAR-PAGO-02 (Chat 04/12 08:37; o caso Hilux): PAGO (realizado ou conciliado) PARCELA — a 1/N É o pagamento e segue paga (status,
 *   data de pagamento, conta e valor); a 1ª parcela fica no valor pago e o resto se reparte nas demais. A volta (P74b,
 *   `fn_parcelamento_voltar_a_vista`) devolve tudo. O Parcelar parte do lançamento GRAVADO: status mudado na aba Geral e não salvo trava.
 */
import { supabase } from '@/integrations/supabase/client';
import { montarPayloadParcelamento, type ParcelaDoPayload, type PayloadParcelamento } from '@/lib/financiamentos/montarPayloadParcelamento';
import { lancamentosDoParcelamento } from '@/lib/financeiro/documentosPendentes';
import { notificarLancamentosMudaram } from '@/hooks/useFinanceiroV2';
import { brCentavos } from '@/lib/financiamentos/parcelasLivres';

const dataBR = (iso: string | null | undefined) => (iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '—');

/** O que o lançamento é HOJE, GRAVADO (status, pagamento, conciliação e valor) — e o status do formulário, para a trava do não salvo. */
export interface SituacaoDoParcelar {
  status: string | null | undefined; dataPagamento: string | null | undefined; conciliadoEm: string | null | undefined;
  /** o valor GRAVADO (o pago, quando pago), em centavos */
  valorCent?: number | null;
  /** o status do FORMULÁRIO (aba Geral) */
  statusDaTela?: string | null;
}

/**
 * Por que este lançamento não pode ser parcelado agora (a frase do botão apagado), ou nulo.
 * ⚠ PARCELAR-PAGO-02 (04/12): realizado e conciliado PARCELAM (a 1/N segue paga). A única trava é o status mudado na aba Geral e não salvo:
 *   o Parcelar parte do GRAVADO (a RPC nunca muda o status da 1/N; o rebaixo da 115680 saiu na 119690).
 */
export function travaDoParcelar(l: SituacaoDoParcelar): string | null {
  if (l.statusDaTela && l.status && l.statusDaTela !== l.status) {
    return 'O status mudou na aba Geral e não foi salvo: salve antes de parcelar (o Parcelar parte do lançamento gravado).';
  }
  return null;
}

/** O valor GRAVADO do lançamento em centavos (o pago, quando pago) — nunca o do campo Valor, que é o total a parcelar. */
export function centavosDoGravado(valor: unknown): number {
  const v = typeof valor === 'number' ? valor : typeof valor === 'string' ? Number(valor) : NaN;
  return Number.isFinite(v) ? Math.round(Math.abs(v) * 100) : 0;
}

export interface PagamentoDoParcelar { em: string | null; valorCent: number; conciliado: boolean }

/** O pagamento que a 1/N leva (realizado ou conciliado, GRAVADO), ou nulo quando o lançamento está em aberto. A mesma regra do "pago" da RPC. */
export function pagamentoDoParcelar(l: SituacaoDoParcelar): PagamentoDoParcelar | null {
  if (l.status !== 'realizado' && l.status !== 'conciliado') return null;
  const conciliado = l.status === 'conciliado' || !!l.conciliadoEm;
  return { em: l.dataPagamento ?? (l.conciliadoEm ? l.conciliadoEm.slice(0, 10) : null), valorCent: Math.max(0, Math.round(l.valorCent ?? 0)), conciliado };
}

/**
 * "Igual todo mês" com a 1ª PAGA: os vencimentos do plano, a 1ª no valor pago e o resto (total − pago) igual nas demais, o centavo que não
 * divide na última (a mesma regra do parcelado). Resto que não dá um centavo por parcela = vazio (o motivo diz o que fazer).
 */
export function gradeComAPrimeiraPaga(plano: readonly { vencimento: string; valorCent: number }[], totalCent: number, pagoCent: number): { vencimento: string; valorCent: number }[] {
  const n = plano.length;
  const resto = totalCent - pagoCent;
  if (n < 2 || pagoCent <= 0 || resto < n - 1) return [];
  const cada = Math.floor(resto / (n - 1));
  return plano.map((p, i) => ({ vencimento: p.vencimento, valorCent: i === 0 ? pagoCent : i === n - 1 ? resto - cada * (n - 2) : cada }));
}

/**
 * PARCELAR-PAGO-02 (o print 1168 de 04/12: a 1/4 paga em 12/08 vencia 10/09) — pago: a 1ª parcela É o pagamento e fica no VENCIMENTO DO
 * LANÇAMENTO; o "vencimento" do campo (a 1ª fatura sugerida) vale para a 2ª, e as seguintes andam um mês cada. Sem vencimento = o plano. PURO.
 */
export function planoComAPrimeiraNoVencimento(plano: readonly { vencimento: string; valorCent: number }[], vencimento: string | null): { vencimento: string; valorCent: number }[] {
  if (!vencimento || plano.length < 2) return plano.map((p) => ({ ...p }));
  return plano.map((p, i) => ({ vencimento: i === 0 ? vencimento : plano[i - 1].vencimento, valorCent: p.valorCent }));
}

/** O que impede gravar a grade de um lançamento pago (a 1ª tem de ser o valor pago; o Valor tem de passar do pago), ou nulo. */
export function motivoDaPrimeiraPaga(grade: readonly { valorCent: number }[], totalCent: number, pago: PagamentoDoParcelar): string | null {
  const quando = `${pago.conciliado ? 'o pagamento conciliado' : 'o pagamento'} de ${dataBR(pago.em)} (R$ ${brCentavos(pago.valorCent)})`;
  if (totalCent - pago.valorCent < Math.max(1, grade.length - 1)) {
    return `A 1ª parcela é ${quando} e segue realizada: ponha no Valor o total da compra para repartir o resto nas demais.`;
  }
  if (grade.length && grade[0].valorCent !== pago.valorCent) return `A 1ª parcela é ${quando}: fica com R$ ${brCentavos(pago.valorCent)} (o valor pago não muda).`;
  return null;
}

export interface LancamentoParaParcelar {
  id: string; valorCent: number; descricao: string; dataCompetencia: string; fazendaId: string; planoContaId: string | null;
  safraId: string | null; cultura: string | null; fase: string | null; favorecidoId: string | null; formaPagamento: string | null;
  contaId: string | null; escopo: string | null;
}

/** O payload da RPC — a lista explícita das N (a RPC pede a lista; a 1 é este lançamento). */
export function payloadDoParcelar(clienteId: string, l: LancamentoParaParcelar, parcelas: readonly { vencimento: string; valorCent: number }[]): PayloadParcelamento {
  const lista: ParcelaDoPayload[] = parcelas.map((x, i) => ({ numero: i + 1, data_vencimento: x.vencimento, valor: x.valorCent / 100 }));
  const payload = montarPayloadParcelamento(clienteId, {
    fazendaId: l.fazendaId, descricao: l.descricao, valorTotal: l.valorCent / 100, totalParcelas: lista.length,
    dataPrimeiraParcela: lista[0]?.data_vencimento ?? '', parcelas: lista, dataCompetencia: l.dataCompetencia, intervaloMeses: 1,
    favorecidoId: l.favorecidoId, formaPagamento: l.formaPagamento, contaBancariaId: l.contaId, tipoFinanciamento: l.escopo,
    numeroContrato: null, observacao: null,
  }, { plano_conta_id: l.planoContaId, safra_id: l.safraId, cultura: l.cultura, fase: l.fase });
  /* PARCELAR-PAGO-02 — o status do formulário NÃO viaja mais (a 119690 ignora `status_da_tela`: a 1/N paga segue paga) */
  return payload;
}

/** A frase da confirmação (vista 3 do mock). */
export const fraseDaConfirmacao = (n: number) =>
  `Os documentos e a classificação do lançamento vão para as ${n}. Saída do caixa: uma por vencimento, nas datas acima.`;

export interface GravadoresDoParcelar {
  parcelar: (lancamentoId: string, payload: PayloadParcelamento) => Promise<string | null>;
  parcelas: (financiamentoId: string) => Promise<{ numero: number; lancamentoId: string }[]>;
  documentos: (clienteId: string, lancamentoId: string) => Promise<string[]>;
  vincular: (clienteId: string, documentoId: string, lancamentos: readonly string[]) => Promise<void>;
}

async function parcelarNoBanco(lancamentoId: string, payload: PayloadParcelamento): Promise<string | null> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- idioma documentado: o `.rpc` do repo
  const { data, error } = await (supabase as any).rpc('fn_parcelamento_a_partir_do_lancamento', { p_lancamento: lancamentoId, p_payload: payload, p_simular: false });
  if (error) throw error;
  const id: unknown = data && typeof data === 'object' ? Reflect.get(data, 'financiamento_id') : null;
  return typeof id === 'string' ? id : null;
}

/** Os documentos vivos do lançamento: os dele e os de outro lançamento ligados a ele. */
async function documentosNoBanco(clienteId: string, lancamentoId: string): Promise<string[]> {
  const [proprios, ligados] = await Promise.all([
    supabase.from('financeiro_lancamento_documentos').select('id').eq('cliente_id', clienteId).eq('lancamento_id', lancamentoId).eq('cancelado', false),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- a tabela de vínculos ainda não está no tipo gerado
    (supabase as any).from('financeiro_documento_vinculos').select('documento_id').eq('cliente_id', clienteId).eq('lancamento_id', lancamentoId),
  ]);
  if (proprios.error) throw proprios.error;
  if (ligados.error) throw ligados.error;
  const ids = (proprios.data ?? []).map((d) => d.id);
  for (const r of ligados.data ?? []) { const id: unknown = Reflect.get(r, 'documento_id'); if (typeof id === 'string') ids.push(id); }
  return [...new Set(ids)];
}

async function vincularNoBanco(clienteId: string, documentoId: string, lancamentos: readonly string[]): Promise<void> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- idioma documentado: o `.rpc` do repo
  const { error } = await (supabase as any).rpc('fin_documento_vincular', { p_documento: documentoId, p_cliente: clienteId, p_lancamentos: [...lancamentos] });
  if (error) throw error;
}

export const GRAVADORES_DO_PARCELAR: GravadoresDoParcelar = {
  parcelar: parcelarNoBanco, parcelas: lancamentosDoParcelamento, documentos: documentosNoBanco, vincular: vincularNoBanco,
};

const erroDe = (e: unknown, padrao: string) => (e && typeof e === 'object' && 'message' in e && typeof e.message === 'string' && e.message ? e.message : padrao);

export type ResultadoDoParcelar = { ok: true; parcelas: number; erroDosDocumentos: string | null } | { ok: false; erro: string };

/** Parcela (a RPC, uma transação) e liga os documentos às N. Documento que não liga não desfaz as parcelas: a frase diz o que faltou. */
export async function parcelarEsteLancamento(
  clienteId: string, l: LancamentoParaParcelar, parcelas: readonly { vencimento: string; valorCent: number }[], g: GravadoresDoParcelar = GRAVADORES_DO_PARCELAR,
): Promise<ResultadoDoParcelar> {
  const n = parcelas.length;
  let financiamentoId: string | null;
  try {
    financiamentoId = await g.parcelar(l.id, payloadDoParcelar(clienteId, l, parcelas));
  } catch (x) {
    return { ok: false, erro: erroDe(x, 'O lançamento não foi parcelado.') };
  }
  notificarLancamentosMudaram(clienteId);
  try {
    const gravadas = financiamentoId ? await g.parcelas(financiamentoId) : [];
    const docs = await g.documentos(clienteId, l.id);
    const ids = gravadas.map((x) => x.lancamentoId);
    for (const d of docs) await g.vincular(clienteId, d, ids);
    return { ok: true, parcelas: n, erroDosDocumentos: null };
  } catch (x) {
    return { ok: true, parcelas: n, erroDosDocumentos: `O lançamento foi parcelado em ${n}, mas os documentos não foram ligados às novas parcelas: ${erroDe(x, 'falha')}` };
  }
}
