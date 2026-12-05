/**
 * CONC-IDA-VOLTA-01 · A (Financeiro → Conciliação; mock aprovado 02/12, D1–D3 recomendadas) — a regra PURA do "Conciliar…" do lançamento:
 * de qual CONTA e de qual MÊS é o extrato a abrir, e quais são as PENDENTES da mesma conta/mês na ordem da lista de baixo ("Próxima
 * pendente"). A conta é a que o dinheiro toca: na saída a conta de origem; na entrada a de destino (sem ela, a de origem). O mês é o do
 * pagamento; sem pagamento, o do vencimento. Pendente = não cancelado e SEM vínculo vivo de extrato (a marca `conciliado` da lista).
 */
export interface LancamentoDaLista {
  id: string;
  tipo_operacao: string | null;
  conta_bancaria_id: string | null;
  conta_destino_id: string | null;
  data_pagamento: string | null;
  data_vencimento: string | null;
  cancelado?: boolean | null;
}

export interface AlvoDoExtrato {
  contaId: string;
  ano: string;
  /** '01'..'12' */
  mes: string;
  /** o dia a focar na Conferência (dd do pagamento ou do vencimento), ISO */
  dia: string;
}

/** O extrato a abrir para o lançamento; sem conta ou sem data, nenhum (o "Conciliar…" fica apagado com o motivo). */
export function alvoDoLancamento(l: LancamentoDaLista): AlvoDoExtrato | null {
  const entra = (l.tipo_operacao ?? '').startsWith('1-');
  const contaId = entra ? (l.conta_destino_id ?? l.conta_bancaria_id) : (l.conta_bancaria_id ?? l.conta_destino_id);
  const dia = l.data_pagamento ?? l.data_vencimento;
  if (!contaId || !dia) return null;
  return { contaId, ano: dia.slice(0, 4), mes: dia.slice(5, 7), dia };
}

/** Por que o "Conciliar…" não abre (o `title` do item apagado); nulo = abre. */
export function motivoSemConciliar(l: LancamentoDaLista): string | null {
  if (l.cancelado) return 'Lançamento cancelado';
  const entra = (l.tipo_operacao ?? '').startsWith('1-');
  if (!(entra ? (l.conta_destino_id ?? l.conta_bancaria_id) : (l.conta_bancaria_id ?? l.conta_destino_id))) return 'Lançamento sem conta bancária';
  if (!(l.data_pagamento ?? l.data_vencimento)) return 'Lançamento sem data';
  return null;
}

/** As pendentes da MESMA conta e mês do alvo, na ordem da lista (o alvo incluído, se pendente). */
export function pendentesDaContaMes(lista: readonly LancamentoDaLista[], alvo: AlvoDoExtrato, conciliados: { has(id: string): boolean }): string[] {
  return lista
    .filter((l) => !l.cancelado && !conciliados.has(l.id))
    .filter((l) => { const a = alvoDoLancamento(l); return !!a && a.contaId === alvo.contaId && a.ano === alvo.ano && a.mes === alvo.mes; })
    .map((l) => l.id);
}

/** O vizinho na lista de pendentes (anterior/próximo); nas pontas, nulo. Se o atual já saiu da lista (conciliou), anda a partir de onde ele estava. */
export function vizinhoPendente(pendentes: readonly string[], atual: string, direcao: 1 | -1, ordemDaLista: readonly string[]): string | null {
  const i = pendentes.indexOf(atual);
  if (i >= 0) return pendentes[i + direcao] ?? null;
  const pos = ordemDaLista.indexOf(atual);
  if (pos < 0) return null;
  const depois = pendentes.filter((id) => ordemDaLista.indexOf(id) > pos);
  const antes = pendentes.filter((id) => ordemDaLista.indexOf(id) < pos);
  return direcao === 1 ? depois[0] ?? null : antes[antes.length - 1] ?? null;
}

/**
 * CONC-IDA-VOLTA-01 · B3 — qual linha sem par é a "próxima": a primeira cujo topo está ABAIXO da faixa de referência (o que está à vista
 * e um pouco mais, para não repetir a linha que acabou de ser destacada); passou da última, volta à primeira. Recebe os topos na ordem da
 * tela (px, relativos à janela). Sem linhas, nulo.
 */
export function indiceDaProximaSemPar(topos: readonly number[], referencia: number): number | null {
  if (!topos.length) return null;
  const i = topos.findIndex((t) => t > referencia + 4);
  return i >= 0 ? i : 0;
}
