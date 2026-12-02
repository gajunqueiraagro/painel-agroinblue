/**
 * PARCELA-LEVAR-ALTERACAO-01 (Chat 01/12 08:15; mock parcela-levar-alteracao-01.html, D1–D6 COM A RECOMENDAÇÃO — o Gabriel ainda decide)
 * — o que, na edição de UMA parcela de compra parcelada pelo modal do Financeiro, pode ir às outras parcelas e ao contrato pela
 * `fn_parcelamento_propagar` (a MESMA do "Editar compra parcelada"; quem decide o alcance é o banco).
 *  - D5: valor, vencimento, conta e forma NUNCA vão (são da parcela);
 *  - D4: a descrição vai SEM o "k/N" do fim (o banco remonta "… 2/4" em cada uma);
 *  - D6: com a classificação DIVIDIDA, a classificação não vai (a divisão se mexe só pelo cadastro, P72).
 * Só o que MUDOU em relação ao que abriu; vazio = o Salvar de sempre, sem diálogo.
 */
import type { CamposAPropagar } from '@/lib/financiamentos/propagarContrato';

export interface CamposDaParcela {
  descricao: string | null; plano_conta_id: string | null; safra_id: string | null;
  cultura: string | null; fase: string | null; fazenda_id: string | null;
}

/** "Calcário dolomítico 2/4" → "Calcário dolomítico" (só o "k/N" do FIM; o resto fica) */
export const semFracaoDaParcela = (d: string | null | undefined): string => (d ?? '').replace(/\s+\d{1,3}\/\d{1,3}\s*$/, '').trim();

const vazio = (v: string | null | undefined) => (v == null || v.trim() === '' ? null : v);

export function camposDaParcelaParaLevar(antes: CamposDaParcela, depois: CamposDaParcela, classificacaoDividida: boolean): CamposAPropagar {
  const c: CamposAPropagar = {};
  const desc = semFracaoDaParcela(depois.descricao);
  if (desc !== semFracaoDaParcela(antes.descricao) && desc !== '') c.descricao = desc;
  if (!classificacaoDividida && vazio(depois.plano_conta_id) !== vazio(antes.plano_conta_id) && vazio(depois.plano_conta_id)) {
    c.plano_conta_id = depois.plano_conta_id;
  }
  for (const k of ['safra_id', 'cultura', 'fase', 'fazenda_id'] as const) {
    if (vazio(depois[k]) !== vazio(antes[k])) c[k] = vazio(depois[k]);
  }
  return c;
}
