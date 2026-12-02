-- PARCELAR-PAGO-HOTFIX (Chat 02/12 09:14, URGENTE; Gabriel 09:11 — NJ, Shark Tratores 1.064,25 no Cartão Sicredi Lavoura: o "Parcelar este
-- lançamento" recusava "já está pago" mesmo depois de ele trocar Realizado → Programado na aba Geral). Duas causas na
-- `fn_parcelamento_a_partir_do_lancamento`:
--   (1) "pago" era `status in (realizado, conciliado) OR data_pagamento is not null` — o cartão programado (data da fatura) caía como pago;
--   (2) ela lia só o estado SALVO; o status trocado no formulário não chegava.
-- CONSERTO (só a regra do "pago" e as frases; o resto do corpo é o mesmo, byte a byte):
--   • pago = STATUS realizado/conciliado; a data de pagamento sozinha não é pagamento;
--   • a tela manda `status_da_tela` no payload: realizado NÃO conciliado que a tela pôs em previsto/programado volta a aberto NESTA transação
--     (status da tela, data de pagamento sai — o mesmo que o Salvar faria) e a 1/N recebe valor e vencimento da lista;
--   • conciliado nunca se rebaixa aqui (é do banco); a recusa diz o que fazer: "desconcilie primeiro" / "mude o status para Programado".
-- ⚠ PATCH GUARDADO POR MD5: o corpo vivo tem de ser o conferido (md5 bbb6d948b9679465a633c8ce36179d5e); cada âncora casa UMA vez. A ACL
--   (REVOKE de PUBLIC/anon; EXECUTE para authenticated e service_role) fica a mesma — CREATE OR REPLACE não mexe nela.
DO $patch$
DECLARE
  d text;
  n int;
  a text; b text;
BEGIN
  SELECT pg_get_functiondef(p.oid) INTO d FROM pg_proc p
   WHERE p.proname = 'fn_parcelamento_a_partir_do_lancamento' AND p.pronamespace = 'public'::regnamespace;
  IF md5(d) <> 'bbb6d948b9679465a633c8ce36179d5e' THEN
    RAISE EXCEPTION 'PARCELAR-PAGO-HOTFIX: o corpo vivo mudou (md5 %); nada foi aplicado', md5(d);
  END IF;

  /* R1 — as variáveis novas */
  a := E'  v_pago        boolean;\n';
  b := E'  v_pago        boolean;\n  v_status_tela text := nullif(p_payload->>''status_da_tela'', '''');\n  v_rebaixa     boolean;\n';
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  IF n <> 1 THEN RAISE EXCEPTION 'PARCELAR-PAGO-HOTFIX: âncora R1 casou % vezes', n; END IF;
  d := replace(d, a, b);

  /* R2 — a regra do "pago" e as frases */
  a := E'  v_pago := l.status_transacao in (''realizado'', ''conciliado'') or l.data_pagamento is not null;\n  if v_pago and l.valor <> v_val1 then\n    raise exception using errcode = ''P0001'',\n      message = format(''O lançamento já está pago com R$ %s e a parcela 1 seria R$ %s (diferença R$ %s): o valor pago não muda. Reparta o resto da nota nas demais parcelas. Nada foi gravado.'',\n';
  b := E'  /* PARCELAR-PAGO-HOTFIX (02/12): pago = o STATUS (nunca a mera data de pagamento: o cartão programado tem a data da fatura); o status é o\n     da TELA quando ela o manda — realizado não conciliado que a tela pôs em previsto/programado volta a aberto nesta transação */\n  v_rebaixa := l.status_transacao = ''realizado'' and l.conciliado_em is null and coalesce(v_status_tela, '''') in (''previsto'', ''programado'');\n  v_pago := l.status_transacao in (''realizado'', ''conciliado'') and not v_rebaixa;\n  if v_pago and l.valor <> v_val1 and (l.status_transacao = ''conciliado'' or l.conciliado_em is not null) then\n    raise exception using errcode = ''P0001'',\n      message = format(''O lançamento está conciliado com o extrato de %s (R$ %s) e a parcela 1 seria R$ %s: o valor conciliado não muda. Desconcilie primeiro (Conciliação › desfazer o vínculo) ou reparta o resto da nota nas demais parcelas. Nada foi gravado.'',\n        coalesce(to_char(coalesce(l.data_pagamento, (l.conciliado_em at time zone ''America/Sao_Paulo'')::date), ''DD/MM/YYYY''), ''—''),\n        translate(to_char(l.valor, ''FM999,999,999,990.00''), br, ''.,''), translate(to_char(v_val1, ''FM999,999,999,990.00''), br, ''.,'')),\n      hint = jsonb_build_object(''valor_lancamento'', l.valor, ''valor_parcela1'', v_val1, ''diferenca'', l.valor - v_val1, ''conciliado'', true)::text;\n  end if;\n  if v_pago and l.valor <> v_val1 then\n    raise exception using errcode = ''P0001'',\n      message = format(''O lançamento está realizado (pago em %s) com R$ %s e a parcela 1 seria R$ %s (diferença R$ %s): mude o status para Programado na aba Geral (o Parcelar usa o status da tela) ou reparta o resto da nota nas demais parcelas. Nada foi gravado.'',\n        coalesce(to_char(l.data_pagamento, ''DD/MM/YYYY''), ''—''),\n';
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  IF n <> 1 THEN RAISE EXCEPTION 'PARCELAR-PAGO-HOTFIX: âncora R2 casou % vezes', n; END IF;
  d := replace(d, a, b);

  /* R3 — a 1/N: o status da tela e a data de pagamento que sai, só no rebaixo */
  a := E'       set valor = case when v_pago then valor else v_val1 end,\n';
  b := E'       set status_transacao = case when v_rebaixa then v_status_tela else status_transacao end,\n           data_pagamento = case when v_rebaixa then null else data_pagamento end,\n           valor = case when v_pago then valor else v_val1 end,\n';
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  IF n <> 1 THEN RAISE EXCEPTION 'PARCELAR-PAGO-HOTFIX: âncora R3 casou % vezes', n; END IF;
  d := replace(d, a, b);

  /* R4 — o retorno diz se rebaixou */
  a := E'      ''pago'', v_pago, ''simulado'', p_simular);\n';
  b := E'      ''pago'', v_pago, ''rebaixado'', v_rebaixa, ''simulado'', p_simular);\n';
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  IF n <> 1 THEN RAISE EXCEPTION 'PARCELAR-PAGO-HOTFIX: âncora R4 casou % vezes', n; END IF;
  d := replace(d, a, b);

  EXECUTE d;
END $patch$;
