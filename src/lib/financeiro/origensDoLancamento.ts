/**
 * VENC-ESTIMADO-FATURA-01 (caso real Sendas NF 93.126, NJ; D1–D3 do Gabriel 03/12 07:14; lote 119570) — o que o NOVO lançamento grava
 * em `vencimento_origem` e `conta_origem` quando foi o SISTEMA que preencheu (NOTA-SEM-DUPLICATA-ESTIMADO-01: o que o sistema preenche
 * para salvar nunca parece certeza). PURA.
 *   · vencimento = a fatura do cartão que o modal pôs sozinho (o operador não digitou) → 'estimado'. Nasce PROGRAMADO (D1: o gatilho do
 *     113710 não rebaixa conta cartão) e vira 'fatura' quando a fatura confirma (o gravador da fatura);
 *   · conta = a sugerida pelo histórico e ainda a mesma → 'estimado'. Vira 'documento' quando a fatura confirma (lote 119510).
 *   · fora disso a chave NÃO vai no payload: o gatilho de sempre decide ('cartao' / 'sugerido' / 'contrato').
 * Só no NOVO: o Editar nunca reescreve a origem.
 */
export type OrigemEstimada = 'estimado';

export interface OrigensDoNovo { vencimento_origem?: OrigemEstimada; conta_origem?: OrigemEstimada }

export function origensDoNovo(p: { isEdit: boolean; vencimentoPelaFatura: boolean; contaSugeridaId: string | null; contaId: string | null }): OrigensDoNovo {
  if (p.isEdit) return {};
  const o: OrigensDoNovo = {};
  if (p.vencimentoPelaFatura) o.vencimento_origem = 'estimado';
  if (p.contaSugeridaId && p.contaId && p.contaSugeridaId === p.contaId) o.conta_origem = 'estimado';
  return o;
}

/** o rótulo do vencimento que o sistema estimou pela fatura (o porquê fica no title/ⓘ) */
export const ROTULO_VENC_ESTIMADO = 'Venc. * · estimado ⓘ';
/** o "pela fatura" vai no title (o rótulo inteiro pedia 159 px numa coluna de 115 a 1168, medido na bancada) */
export const TITULO_VENC_ESTIMADO = 'Estimado pela fatura do cartão — vira certo quando a fatura for lida. ';
