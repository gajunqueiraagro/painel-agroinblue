/**
 * VENCIDOS-RESOLVER-01 (Gabriel 11:39: mock v1 aprovado) — a leitura da proposta de cada vencido. A REGRA é do banco (`fn_vencidos_proposta`, lote 117700);
 * aqui só se LÊ a linha, se ORDENA (caso, depois o maior valor primeiro: "o (d) do maior para o menor") e se escreve o selo e a frase da ação.
 */
export type CasoVencido = 'extrato' | 'duplicado' | 'cartao' | 'pago_direto' | 'saldo_contrato' | 'sem_pista';
export const CASOS_VENCIDO: readonly CasoVencido[] = ['extrato', 'duplicado', 'cartao', 'pago_direto', 'saldo_contrato', 'sem_pista'];

export interface VencidoProposto {
  id: string; caso: CasoVencido; entrada: boolean; vencimento: string | null; competencia: string | null; descricao: string | null; fornecedor: string | null;
  contaId: string | null; conta: string | null; valor: number; status: string | null; mesVizinhoPago: boolean; vizinho: string | null;
  parLancamentoId: string | null; parExtratoId: string | null; parContaId: string | null; parData: string | null; nomeDifere: boolean;
  financiamentoId: string | null; prova: string | null;
}

const txt = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v : null);
const num = (v: unknown): number => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' && !Number.isNaN(Number(v)) ? Number(v) : 0);
const ehCaso = (v: unknown): v is CasoVencido => CASOS_VENCIDO.some((c) => c === v);

/** Uma linha da `fn_vencidos_proposta` → o vencido; linha torta (sem id ou caso desconhecido) = fora. */
export function lerVencido(l: unknown): VencidoProposto | null {
  if (typeof l !== 'object' || l === null) return null;
  const g = (k: string) => Reflect.get(l, k);
  const id = txt(g('lancamento_id')); const caso = g('caso');
  if (!id || !ehCaso(caso)) return null;
  return {
    id, caso, entrada: g('tipo_operacao') === '1-Entradas', vencimento: txt(g('vencimento')), competencia: txt(g('competencia')),
    descricao: txt(g('descricao')), fornecedor: txt(g('fornecedor')), contaId: txt(g('conta_id')), conta: txt(g('conta')), valor: Math.abs(num(g('valor'))),
    status: txt(g('status')), mesVizinhoPago: g('mes_vizinho_pago') === true, vizinho: txt(g('vizinho')), parLancamentoId: txt(g('par_lancamento_id')),
    parExtratoId: txt(g('par_extrato_id')), parContaId: txt(g('par_conta_id')), parData: txt(g('par_data')), nomeDifere: g('nome_difere') === true,
    financiamentoId: txt(g('financiamento_id')), prova: txt(g('prova')),
  };
}
export const lerVencidos = (d: unknown): VencidoProposto[] => (Array.isArray(d) ? d : []).map(lerVencido).filter((v): v is VencidoProposto => !!v);

/** A ordem da lista: o caso (a ordem do mock), depois o MAIOR valor primeiro; empate pelo vencimento mais antigo. */
export function ordenarVencidos(l: readonly VencidoProposto[]): VencidoProposto[] {
  return [...l].sort((a, b) => CASOS_VENCIDO.indexOf(a.caso) - CASOS_VENCIDO.indexOf(b.caso) || b.valor - a.valor
    || (a.vencimento ?? '').localeCompare(b.vencimento ?? '') || a.id.localeCompare(b.id));
}

export const SELO_DO_CASO: Record<CasoVencido, { rotulo: string; classe: string; grupo: string }> = {
  extrato: { rotulo: 'Pago no extrato', classe: 'bg-[#e3f2ea] text-[#1e6b45]', grupo: 'Pago no extrato, sem casar — o banco já pagou; falta ligar o lançamento ao movimento' },
  duplicado: { rotulo: 'Duplicado', classe: 'bg-[#fde8e8] text-[#9b1c1c]', grupo: 'Duplicado — o mesmo já está pago em outra conta' },
  cartao: { rotulo: 'Cartão', classe: 'bg-[#ede9fe] text-[#5b21b6]', grupo: 'Cartão — a proposta vem da fatura (paga / está na fatura)' },
  pago_direto: { rotulo: 'Pago direto', classe: 'bg-[#e0ecff] text-[#1e40af]', grupo: 'Liberação do financiamento · pago direto ao fornecedor' },
  /* Gabriel 12:02 (Semecat): dívida REAL em aberto — o selo diz isso e a ação NUNCA sugere baixa */
  saldo_contrato: { rotulo: 'Saldo contrato', classe: 'bg-[#fff1d6] text-[#8a5a00]', grupo: 'Saldo do contrato · recurso próprio · em aberto — dívida real, nunca baixa sugerida' },
  sem_pista: { rotulo: 'Sem pista', classe: 'bg-[#eef0f3] text-[#4b5563]', grupo: 'Sem pista — vencido de verdade, do maior para o menor' },
};

const ddmm = (iso: string | null) => (iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : '—');

/** A frase da ação (a coluna Ação). `fraseDoCartao` = a frase pronta da função do cartão (Code 5), quando houver. */
export function acaoDoVencido(v: VencidoProposto, nomeDaConta: (id: string) => string | null | undefined, fraseDoCartao?: string | null): string {
  switch (v.caso) {
    case 'extrato': return `Casar com o extrato de ${ddmm(v.parData)} · ${(v.parContaId && nomeDaConta(v.parContaId)) || v.conta || 'conta'}`;
    case 'duplicado': return 'Juntar: fica o já pago';
    case 'cartao': return fraseDoCartao ?? 'Abrir · a proposta da fatura ainda não chegou';
    case 'pago_direto': return 'Abrir · o banco pagou direto (contrato)';
    case 'saldo_contrato': return 'Em aberto · abrir o lançamento';
    default: return 'Abrir · pagar, reprogramar ou cancelar';
  }
}

/** O que entra no "Resolver selecionadas": só o que tem gesto pronto sem decisão (casar o extrato, juntar o duplicado); "Sem pista" NUNCA. */
export const resolveEmLote = (v: VencidoProposto): boolean => v.caso === 'extrato' ? !!v.parExtratoId : v.caso === 'duplicado' ? !!v.parLancamentoId : false;
