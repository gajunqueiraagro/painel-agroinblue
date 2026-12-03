-- VENC-ESTIMADO-FATURA-01 lote A (caso real Sendas NF 93.126, NJ; Gabriel 03/12 07:14 "sim às 3"): o vencimento ESTIMADO do cartão
-- (NOTA-SEM-DUPLICATA-ESTIMADO-01, lote 113710) vira CERTO quando a fatura confirma.
--   D1 · o cartão estimado nasce PROGRAMADO: o gatilho do 113710 (estimado programado → previsto) não vale para conta do tipo cartão
--        (a compra já foi passada; só a data é estimada);
--   D2 · valor NOVO 'fatura' em vencimento_origem: o gravador da fatura (fn_fatura_cartao_gravar) o grava em todo gesto quando o vencimento
--        do lançamento é o desta fatura. Como a origem muda junto, o gatilho _fn_trg_vencimento_confirmado_a_mao não a torna 'manual';
--        o "Desfazer gravação" já devolve a origem antiga (o retrato guarda vencimento_origem);
--   D3 · os lançamentos com 'cartao' de hoje ficam como estão (nada em lote).
-- Patch do gravador guardado pelo md5 da definição viva; a âncora é o bloco do portador/estimado do lote 119510.
SET LOCAL lock_timeout = '2s';

ALTER TABLE public.financeiro_lancamentos_v2 DROP CONSTRAINT IF EXISTS fin_lanc_v2_vencimento_origem_chk;
ALTER TABLE public.financeiro_lancamentos_v2 ADD CONSTRAINT fin_lanc_v2_vencimento_origem_chk
  CHECK (vencimento_origem IS NULL OR vencimento_origem = ANY (ARRAY['nota', 'boleto', 'manual', 'sugerido', 'contrato', 'cartao', 'estimado', 'fatura'])) NOT VALID;
ALTER TABLE public.financeiro_lancamentos_v2 VALIDATE CONSTRAINT fin_lanc_v2_vencimento_origem_chk;

CREATE OR REPLACE FUNCTION public._fn_trg_estimado_nasce_previsto()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'public'
AS $function$
BEGIN
  IF NEW.status_transacao = 'programado' AND (NEW.vencimento_origem = 'estimado' OR NEW.conta_origem = 'estimado')
     -- D1 (03/12): no CARTÃO a compra já foi passada — só a data é estimada (a da fatura); nasce programado
     AND NOT EXISTS (SELECT 1 FROM public.financeiro_contas_bancarias cb
                      WHERE cb.id = NEW.conta_bancaria_id AND cb.cliente_id = NEW.cliente_id AND cb.tipo_conta = 'cartao') THEN
    NEW.status_transacao := 'previsto';
  END IF;
  RETURN NEW;
END
$function$;

DO $do$
DECLARE d text; n text;
  FUNCTION_GRAVAR constant text := 'f31ffe09f50c100c4f50c10095bb37a2';
BEGIN
  d := pg_get_functiondef('public.fn_fatura_cartao_gravar(uuid, uuid, jsonb, jsonb, boolean)'::regprocedure);
  IF md5(d) <> FUNCTION_GRAVAR THEN RAISE EXCEPTION 'o gravador mudou desde a leitura (md5 %): nada aplicado', md5(d); END IF;
  n := replace(d, $a$conta_origem = CASE WHEN conta_origem = 'estimado' THEN 'documento' ELSE conta_origem END
         WHERE id = v_lid AND cliente_id = p_cliente AND conta_bancaria_id = p_conta;$a$,
                  $b$conta_origem = CASE WHEN conta_origem = 'estimado' THEN 'documento' ELSE conta_origem END,
               -- VENC-ESTIMADO-FATURA-01 D2: o vencimento que a fatura confirma é CERTO
               vencimento_origem = CASE WHEN data_vencimento = v_venc THEN 'fatura' ELSE vencimento_origem END
         WHERE id = v_lid AND cliente_id = p_cliente AND conta_bancaria_id = p_conta;$b$);
  IF n = d OR position($x$THEN 'fatura' ELSE vencimento_origem END$x$ in n) = 0 THEN
    RAISE EXCEPTION 'gravador: a âncora não casou (nada aplicado)';
  END IF;
  EXECUTE n;
END $do$;
