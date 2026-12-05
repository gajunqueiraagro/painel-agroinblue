/**
 * LANC-CONTA-COLUNA-01 (Gabriel 17:00, print Santa Rita; mock aprovado 05/12, D1–D3) — A CONTA DO LANÇAMENTO, uma regra só:
 *   saída = a conta de SAÍDA (conta_bancaria_id) · entrada = a conta de ENTRADA (conta_destino_id; sem ela, a de saída — a mesma regra da
 *   coluna gerada `conta_efetiva_id` do banco) · transferência = as DUAS, "origem → destino".
 * A coluna da lista lia só a conta de saída: a ENTRADA (que guarda a conta no destino) saía "—" e a transferência mostrava só a origem.
 * A regra dos ids é a ÚNICA do repo (`contasExibidasDoLancamento`, a mesma do exportar); aqui só o TEXTO da coluna. O filtro e a ordem do banco
 * seguem a mesma regra (`conta_efetiva_id` + o destino na transferência).
 */

import { contasExibidasDoLancamento } from '@/lib/financeiro/contaPayload';

export interface LinhaComConta {
  tipo_operacao?: string | null;
  conta_bancaria_id?: string | null;
  conta_destino_id?: string | null;
}
export interface ContaConhecida { nome: string; apelido: string }

const ehTransferencia = (t: string | null | undefined) => !!t && t.startsWith('3');
const ehEntrada = (t: string | null | undefined) => !!t && t.startsWith('1');

/** os ids da conta do lançamento — pela REGRA ÚNICA que já existe (`contasExibidasDoLancamento`, a do exportar): [a conta] ou
 *  [origem, destino] na transferência; nenhuma = [] */
export function idsDaConta(l: LinhaComConta): string[] {
  const c = contasExibidasDoLancamento(l.tipo_operacao, l.conta_bancaria_id || null, l.conta_destino_id || null);
  return (c.forma === 'par' ? [c.origemId, c.destinoId] : [c.contaId]).filter((x): x is string => !!x);
}

/** a conta EFETIVA (a do `conta_efetiva_id` do banco e da mesma regra): entrada → destino (senão origem); o resto → origem */
export function contaEfetiva(l: LinhaComConta): string | null {
  return ehEntrada(l.tipo_operacao) ? (l.conta_destino_id || l.conta_bancaria_id || null) : (l.conta_bancaria_id || null);
}

/** o que a coluna mostra: o apelido (≤ 8) ou "A → B" na transferência; o title com os nomes inteiros; sem conta = "—" */
export function textoDaConta(l: LinhaComConta, contas: ReadonlyMap<string, ContaConhecida>): { texto: string; titulo: string; transferencia: boolean } {
  const ids = idsDaConta(l);
  const transferencia = ehTransferencia(l.tipo_operacao);
  if (ids.length === 0) return { texto: '—', titulo: 'sem conta: escolha a conta no lançamento', transferencia };
  const nome = (id: string) => contas.get(id)?.nome ?? 'conta inativa';
  const apelido = (id: string) => contas.get(id)?.apelido ?? '?';
  if (transferencia) {
    const [o, d] = [l.conta_bancaria_id || null, l.conta_destino_id || null];
    return {
      texto: `${o ? apelido(o) : '—'} → ${d ? apelido(d) : '—'}`,
      titulo: `${o ? nome(o) : 'sem origem'} → ${d ? nome(d) : 'sem destino'} (transferência: origem → destino)`,
      transferencia,
    };
  }
  return { texto: apelido(ids[0]), titulo: `${nome(ids[0])} · conta de ${ehEntrada(l.tipo_operacao) ? 'entrada' : 'saída'}`, transferencia };
}
