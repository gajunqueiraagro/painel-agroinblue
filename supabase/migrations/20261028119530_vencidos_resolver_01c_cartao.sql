-- VENCIDOS-RESOLVER-01 perna (c) CARTÃO (Chat 02/12 11:24; contrato na FILA 11:23) — SÓ LEITURA. Para cada compra de cartão
-- programada/prevista com vencimento passado, a proposta do "resolver vencidos" (a lista é do Code 4):
--   · o pagamento da fatura daquele vencimento = a transferência (3-Transferências) REALIZADA/CONCILIADA para o cartão a ±5 dias do
--     vencimento (a mais perto);
--   · na_fatura: 'sim' = uma gravação viva da fatura deste cartão/vencimento mexeu nesta compra (fatura_cartao_gravacao_itens);
--                'nao' = a fatura deste cartão/vencimento foi gravada e a compra não estava nela; 'nao_lida' = nenhuma gravação;
--   · proposta: 'realizar' = fatura paga e a compra não está fora dela; 'conferir' = o resto. A frase vem pronta.
-- A baixa NÃO é daqui: o "realizar" grava pelo gesto PAGAR do gravador da fatura (lote 119510) ou pelo gravador de hoje.
SET LOCAL lock_timeout = '2s';

CREATE OR REPLACE FUNCTION public.fn_vencido_cartao_proposta(p_cliente uuid, p_ids uuid[] DEFAULT NULL)
RETURNS TABLE (lancamento_id uuid, cartao_id uuid, vencimento date, valor numeric, proposta text,
               pagamento_id uuid, pagamento_data date, pagamento_valor numeric, gravacao_id uuid, na_fatura text, frase text)
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
SET plan_cache_mode TO 'force_custom_plan'
AS $f$
DECLARE v_hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
  IF p_cliente IS NULL OR NOT coalesce(public.tenant_ok(p_cliente), false) THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Você não tem acesso a este cliente.';
  END IF;
  RETURN QUERY
  WITH v AS (
    SELECT l.id, l.conta_bancaria_id AS cartao, l.data_vencimento AS venc, l.valor AS vl
      FROM public.financeiro_lancamentos_v2 l
      JOIN public.financeiro_contas_bancarias b ON b.id = l.conta_bancaria_id AND b.tipo_conta = 'cartao'
     WHERE l.cliente_id = p_cliente AND l.cancelado IS NOT TRUE AND l.tipo_operacao LIKE '2-%'
       AND l.status_transacao IN ('programado', 'previsto') AND l.data_vencimento < v_hoje
       AND (p_ids IS NULL OR l.id = ANY (p_ids))
  ), m AS (
    SELECT v.*, pg.id AS pg_id, pg.data_pagamento AS pg_data, pg.valor AS pg_valor, gr.id AS gr_id,
           CASE WHEN EXISTS (SELECT 1 FROM public.fatura_cartao_gravacao_itens i
                               JOIN public.fatura_cartao_gravacoes g ON g.id = i.gravacao_id AND g.desfeita_em IS NULL
                              WHERE i.lancamento_id = v.id AND i.desfeito_em IS NULL AND g.conta_bancaria_id = v.cartao
                                AND g.vencimento = v.venc) THEN 'sim'
                WHEN gr.id IS NOT NULL THEN 'nao'
                ELSE 'nao_lida' END AS nf
      FROM v
      LEFT JOIN LATERAL (
        SELECT t.id, t.data_pagamento, t.valor FROM public.financeiro_lancamentos_v2 t
         WHERE t.cliente_id = p_cliente AND t.conta_destino_id = v.cartao AND t.tipo_operacao LIKE '3-%'
           AND t.cancelado IS NOT TRUE AND t.status_transacao IN ('realizado', 'conciliado')
           AND t.data_pagamento BETWEEN v.venc - 5 AND v.venc + 5
         ORDER BY abs(t.data_pagamento - v.venc), t.data_pagamento LIMIT 1) pg ON true
      LEFT JOIN LATERAL (
        SELECT g.id FROM public.fatura_cartao_gravacoes g
         WHERE g.cliente_id = p_cliente AND g.conta_bancaria_id = v.cartao AND g.vencimento = v.venc AND g.desfeita_em IS NULL
         ORDER BY g.feita_em DESC LIMIT 1) gr ON true
  )
  SELECT m.id, m.cartao, m.venc, m.vl,
         CASE WHEN m.pg_id IS NOT NULL AND m.nf <> 'nao' THEN 'realizar' ELSE 'conferir' END,
         m.pg_id, m.pg_data, m.pg_valor, m.gr_id, m.nf,
         CASE
           WHEN m.nf = 'nao' THEN 'Não está na fatura de ' || to_char(m.venc, 'MM/YYYY') || ' — conferir'
           WHEN m.pg_id IS NOT NULL AND m.nf = 'sim' THEN 'Realizar com o pagamento da fatura de ' || to_char(m.pg_data, 'DD/MM/YYYY')
           WHEN m.pg_id IS NOT NULL THEN 'Realizar com o pagamento da fatura de ' || to_char(m.pg_data, 'DD/MM/YYYY') || ' (fatura não lida no sistema)'
           ELSE 'Fatura de ' || to_char(m.venc, 'MM/YYYY') || ' sem pagamento registrado — conferir'
         END
    FROM m ORDER BY m.venc, m.id;
END $f$;
REVOKE ALL ON FUNCTION public.fn_vencido_cartao_proposta(uuid, uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_vencido_cartao_proposta(uuid, uuid[]) TO authenticated;
COMMENT ON FUNCTION public.fn_vencido_cartao_proposta(uuid, uuid[]) IS
  'VENCIDOS-RESOLVER-01 (c): proposta para a compra de cartão vencida (realizar com o pagamento da fatura / conferir), só leitura.';
