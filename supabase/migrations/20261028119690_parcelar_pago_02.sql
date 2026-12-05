-- PARCELAR-PAGO-02 (Chat 04/12 08:37 b, prioridade 1; o caso Hilux do NJ: o "Parcelar este lançamento" num lançamento REALIZADO tirou o
-- status e a data de pagamento da 1/N — a 115680 rebaixava para Programado quando a tela mandava `status_da_tela`).
-- REGRA: parcelar um lançamento pago (realizado ou conciliado) NUNCA apaga o pagamento — a 1/N é esse pagamento e segue paga, com a data,
-- a conta e o valor; "Voltar para à vista" devolve tudo como era.
--   fn_parcelamento_a_partir_do_lancamento:
--     A1 o rebaixo SAI (`v_rebaixa` fica falso: `status_da_tela` é ignorado; status e pagamento da 1/N nunca mudam aqui);
--     A2 pago com a parcela 1 diferente do valor pago = recusa com a frase "o valor pago não muda" (o conciliado mantém a frase dele: D1 do
--        08:41 — o conciliado também parcela, com a 1ª = o valor conciliado);
--     A3 `avista_original` passa a guardar status_transacao, data_pagamento, conta_bancaria_id e conciliado_em.
--   fn_parcelamento_voltar_a_vista:
--     V1 a 1/N que JÁ ERA PAGA no à vista (o `avista_original` diz realizado/conciliado e é o mesmo lançamento) não recusa a volta; outra
--        parcela paga continua recusando;
--     V2 a volta de um à vista pago devolve status, data de pagamento, conta e o VALOR ORIGINAL (a soma das N só vale para o à vista em aberto:
--        o pago nunca muda de valor); o retorno diz `pago_devolvido`.
-- ⚠ PATCH GUARDADO POR MD5 (corpos vivos conferidos em 04/12: a_partir 9b908c8397bc57a3814c5117a0245c2b, voltar 16ab74fc393d8bc234a15e2c81d79ea2);
--   cada âncora casa UMA vez. A ACL fica a mesma (CREATE OR REPLACE não mexe nela).
DO $patch$
DECLARE
  d text;
  n int;
  a text; b text;
BEGIN
  /* ───────────── fn_parcelamento_a_partir_do_lancamento ───────────── */
  SELECT pg_get_functiondef(p.oid) INTO d FROM pg_proc p
   WHERE p.proname = 'fn_parcelamento_a_partir_do_lancamento' AND p.pronamespace = 'public'::regnamespace;
  IF md5(d) <> '9b908c8397bc57a3814c5117a0245c2b' THEN
    RAISE EXCEPTION 'PARCELAR-PAGO-02: o corpo vivo de fn_parcelamento_a_partir_do_lancamento mudou (md5 %); nada foi aplicado', md5(d);
  END IF;

  /* A1 — o rebaixo sai */
  a := E'  v_rebaixa := l.status_transacao = ''realizado'' and l.conciliado_em is null and coalesce(v_status_tela, '''') in (''previsto'', ''programado'');\n';
  b := E'  /* PARCELAR-PAGO-02 (04/12): o rebaixo SAIU — parcelar nunca tira o pagamento; a 1/N paga segue paga (status_da_tela é ignorado) */\n  v_rebaixa := false;\n';
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  IF n <> 1 THEN RAISE EXCEPTION 'PARCELAR-PAGO-02: âncora A1 casou % vezes', n; END IF;
  d := replace(d, a, b);

  /* A2 — a frase do pago */
  a := E'      message = format(''O lançamento está realizado (pago em %s) com R$ %s e a parcela 1 seria R$ %s (diferença R$ %s): mude o status para Programado na aba Geral (o Parcelar usa o status da tela) ou reparta o resto da nota nas demais parcelas. Nada foi gravado.'',\n';
  b := E'      message = format(''O lançamento está pago (em %s) com R$ %s e a parcela 1 seria R$ %s (diferença R$ %s): o valor pago não muda — a 1ª parcela é esse pagamento e segue realizada. Ponha a parcela 1 com o valor pago e reparta o resto da nota nas demais. Nada foi gravado.'',\n';
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  IF n <> 1 THEN RAISE EXCEPTION 'PARCELAR-PAGO-02: âncora A2 casou % vezes', n; END IF;
  d := replace(d, a, b);

  /* A3 — o à vista guarda o pagamento */
  a := E'''data_competencia'', l.data_competencia, ''descricao'', l.descricao)\n';
  b := E'''data_competencia'', l.data_competencia, ''descricao'', l.descricao,\n                                                /* PARCELAR-PAGO-02 — o pagamento, para a volta */\n                                                ''status_transacao'', l.status_transacao, ''data_pagamento'', l.data_pagamento,\n                                                ''conta_bancaria_id'', l.conta_bancaria_id, ''conciliado_em'', l.conciliado_em)\n';
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  IF n <> 1 THEN RAISE EXCEPTION 'PARCELAR-PAGO-02: âncora A3 casou % vezes', n; END IF;
  d := replace(d, a, b);

  EXECUTE d;

  /* ───────────── fn_parcelamento_voltar_a_vista ───────────── */
  SELECT pg_get_functiondef(p.oid) INTO d FROM pg_proc p
   WHERE p.proname = 'fn_parcelamento_voltar_a_vista' AND p.pronamespace = 'public'::regnamespace;
  IF md5(d) <> '16ab74fc393d8bc234a15e2c81d79ea2' THEN
    RAISE EXCEPTION 'PARCELAR-PAGO-02: o corpo vivo de fn_parcelamento_voltar_a_vista mudou (md5 %); nada foi aplicado', md5(d);
  END IF;

  /* V0 — a variável */
  a := E'  v_desc   text;\n';
  b := E'  v_desc   text;\n  v_era_pago boolean;\n';
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  IF n <> 1 THEN RAISE EXCEPTION 'PARCELAR-PAGO-02: âncora V0 casou % vezes', n; END IF;
  d := replace(d, a, b);

  /* V1 — a 1/N que já era paga no à vista não recusa */
  a := E'     and (public._fn_parcela_de_parcelamento_paga(q.status, q.lancamento_id) or l.data_pagamento is not null or l.conciliado_em is not null)\n   order by q.numero_parcela limit 1;\n';
  b := E'     and (public._fn_parcela_de_parcelamento_paga(q.status, q.lancamento_id) or l.data_pagamento is not null or l.conciliado_em is not null)\n     /* PARCELAR-PAGO-02 — a 1/N que JÁ ERA PAGA no à vista (o mesmo lançamento) volta com o pagamento: não é parcela paga depois */\n     and not (q.lancamento_id::text is not distinct from f.avista_original->>''lancamento_id''\n              and coalesce(f.avista_original->>''status_transacao'', '''') in (''realizado'', ''conciliado''))\n   order by q.numero_parcela limit 1;\n';
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  IF n <> 1 THEN RAISE EXCEPTION 'PARCELAR-PAGO-02: âncora V1 casou % vezes', n; END IF;
  d := replace(d, a, b);

  /* V2a — era pago? (só com o original do MESMO lançamento) */
  a := E'  begin\n    perform set_config(''app.parcelamento_escritor'', ''on'', true);\n';
  b := E'  v_era_pago := coalesce(v_orig->>''status_transacao'', '''') in (''realizado'', ''conciliado'');\n\n  begin\n    perform set_config(''app.parcelamento_escritor'', ''on'', true);\n';
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  IF n <> 1 THEN RAISE EXCEPTION 'PARCELAR-PAGO-02: âncora V2a casou % vezes', n; END IF;
  d := replace(d, a, b);

  /* V2b — a volta devolve o pagamento e o valor original */
  a := E'       set valor = v_soma, data_vencimento = v_venc, data_competencia = v_comp, descricao = v_desc, financiamento_id = null, origem_tipo = null\n';
  b := E'       set valor = case when v_era_pago then (v_orig->>''valor'')::numeric else v_soma end,\n           data_vencimento = v_venc, data_competencia = v_comp, descricao = v_desc, financiamento_id = null, origem_tipo = null,\n           /* PARCELAR-PAGO-02 — o à vista pago volta pago: status, data de pagamento e conta como eram */\n           status_transacao = case when v_era_pago then v_orig->>''status_transacao'' else status_transacao end,\n           data_pagamento = case when v_era_pago then (v_orig->>''data_pagamento'')::date else data_pagamento end,\n           conta_bancaria_id = case when v_era_pago then (v_orig->>''conta_bancaria_id'')::uuid else conta_bancaria_id end\n';
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  IF n <> 1 THEN RAISE EXCEPTION 'PARCELAR-PAGO-02: âncora V2b casou % vezes', n; END IF;
  d := replace(d, a, b);

  /* V2c — o retorno: o valor que fica e se o pagamento voltou */
  a := E'''valor'', v_soma, ''vencimento'', v_venc,';
  b := E'''valor'', case when v_era_pago then (v_orig->>''valor'')::numeric else v_soma end, ''pago_devolvido'', v_era_pago, ''vencimento'', v_venc,';
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  IF n <> 1 THEN RAISE EXCEPTION 'PARCELAR-PAGO-02: âncora V2c casou % vezes', n; END IF;
  d := replace(d, a, b);

  EXECUTE d;
END $patch$;
