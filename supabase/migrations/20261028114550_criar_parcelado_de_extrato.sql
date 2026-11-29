-- PARCELAR-DO-EXTRATO-01 (Gabriel 28/11 09:53, Chat 09:57: "sempre! tudo igual e padrão!") — o "Criar" pela linha do extrato (Conciliação)
-- ganha o parcelar do Novo lançamento: UM lançamento PAGO pela linha do banco (a parcela 1, o valor do movimento) + as parcelas seguintes
-- a pagar, NUMA transação. Caso: proposta BRK 1754936 — 2.798,00 = 1.678,80 pago em 26/11 (Pix, a linha) + 1.119,20 em 28/12.
--
-- ⚠ NENHUMA REGRA NOVA: junta dois gravadores que já existem, na MESMA transação:
--   1. `fn_criar_lancamento_de_extrato`  — cria o lançamento E o vínculo com a linha (o de sempre do Criar; travas e tenant dele);
--   2. `fn_parcelamento_a_partir_do_lancamento` — o "Parcelar este lançamento" (P74): o cadastro do parcelamento, a parcela 1 = o
--      lançamento (pago: o valor NÃO muda — a recusa é dela), as outras a pagar; a soma tem de fechar o total.
--   Qualquer recusa de um dos dois desfaz tudo (nem lançamento, nem vínculo, nem parcelas).
-- ⚠ O lançamento-base vem do extrato: cliente, fazenda, classificação, favorecido, forma, conta e competência do parcelamento são os DELE
--   (lidos depois de criado) — a tela não manda duas versões do mesmo dado.
-- ⚠ `p_simular` = a prévia: tudo roda e é desfeito (PESIM); devolve o que gravaria.
-- ⚠ FUNÇÃO NOVA NASCE FECHADA: INVOKER (os dois gravadores conferem o tenant), sem PUBLIC/anon; só `authenticated`.

CREATE OR REPLACE FUNCTION public.fn_criar_parcelado_de_extrato(
  p_extrato_id uuid, p_fazenda_id uuid, p_subcentro text, p_descricao text, p_observacao text, p_favorecido_id uuid,
  p_numero_documento text, p_data_competencia date, p_safra_id uuid, p_tipo_documento text, p_forma_pagamento text,
  p_dados_pagamento jsonb, p_data_vencimento date, p_tipo_operacao text, p_outra_conta uuid,
  p_valor_total numeric, p_parcelas jsonb, p_simular boolean DEFAULT true)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE
  v_criado  jsonb;
  v_lanc    uuid;
  l         public.financeiro_lancamentos_v2%rowtype;
  v_parc    jsonb;
  v_ret     jsonb;
BEGIN
  IF p_parcelas IS NULL OR jsonb_typeof(p_parcelas) <> 'array' OR jsonb_array_length(p_parcelas) < 2 THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Informe as parcelas (duas ou mais). Nada foi gravado.';
  END IF;
  BEGIN
    v_criado := public.fn_criar_lancamento_de_extrato(p_extrato_id, p_fazenda_id, p_subcentro, p_descricao, p_observacao, p_favorecido_id,
      p_numero_documento, p_data_competencia, p_safra_id, p_tipo_documento, p_forma_pagamento, p_dados_pagamento, p_data_vencimento,
      p_tipo_operacao, p_outra_conta);
    v_lanc := (v_criado->>'lancamento_id')::uuid;
    SELECT * INTO l FROM public.financeiro_lancamentos_v2 WHERE id = v_lanc;

    v_parc := public.fn_parcelamento_a_partir_do_lancamento(v_lanc, jsonb_build_object(
      'cliente_id', l.cliente_id, 'fazenda_id', l.fazenda_id, 'descricao', coalesce(p_descricao, l.descricao), 'valor_total', p_valor_total,
      'data_competencia', l.data_competencia, 'tipo_operacao', l.tipo_operacao, 'plano_conta_id', l.plano_conta_id,
      'safra_id', l.safra_id, 'cultura', l.cultura, 'fase', l.fase, 'favorecido_id', l.favorecido_id, 'forma_pagamento', l.forma_pagamento,
      'conta_bancaria_id', l.conta_bancaria_id, 'tipo_financiamento', 'compra_parcelada', 'parcelas', p_parcelas), false);

    v_ret := jsonb_build_object('ok', true, 'lancamento_id', v_lanc, 'cbi_id', v_criado->'cbi_id', 'extrato_id', p_extrato_id,
      'novo_status_extrato', v_criado->'novo_status_extrato', 'financiamento_id', v_parc->'financiamento_id',
      'parcelas', v_parc->'parcelas', 'novas', v_parc->'novas', 'simulado', p_simular);
    IF p_simular THEN RAISE EXCEPTION USING ERRCODE = 'PESIM', MESSAGE = v_ret::text; END IF;
  EXCEPTION WHEN sqlstate 'PESIM' THEN
    v_ret := sqlerrm::jsonb || jsonb_build_object('lancamento_id', null, 'financiamento_id', null, 'cbi_id', null);
  END;
  RETURN v_ret;
END
$function$;

REVOKE ALL ON FUNCTION public.fn_criar_parcelado_de_extrato(uuid, uuid, text, text, text, uuid, text, date, uuid, text, text, jsonb, date, text, uuid, numeric, jsonb, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_criar_parcelado_de_extrato(uuid, uuid, text, text, text, uuid, text, date, uuid, text, text, jsonb, date, text, uuid, numeric, jsonb, boolean) TO authenticated, service_role;
