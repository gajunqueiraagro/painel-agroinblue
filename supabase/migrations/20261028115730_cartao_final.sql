-- CONTAS-CADASTRO-02 (FASE 0 aprovada, Chat 15:48: "as D's seguem a recomendação"; D10 = o que o Open Finance precisa antes de 15/12) —
-- o FINAL do cartão de crédito: os 4 últimos dígitos, NUNCA o número inteiro. Hoje o cartão se distingue só pelo nome/apelido; o Open
-- Finance traz o final na transação do cartão e o checklist de entrada pede "lista de cartões com o final".
-- ⚠ ESCRITOR ÚNICO: o cadastro grava SÓ pela `fn_conta_bancaria_salvar`, que recusa campo fora da lista (v_chaves). Patch guardado por md5
--   do corpo vivo (b4389a422b2382cf99432d621f1456e9); cada âncora casa UMA vez. A função segue SECURITY INVOKER (a RLS do tenant vale) e a
--   ACL não muda (CREATE OR REPLACE não mexe nela).
-- ⚠ Sem backfill: nenhum dado de cliente é tocado (a coluna nasce nula; o final entra pela tela).
SET LOCAL lock_timeout = '2s';

ALTER TABLE public.financeiro_contas_bancarias
  ADD COLUMN IF NOT EXISTS cartao_final text
  CONSTRAINT chk_cartao_final_4_digitos CHECK (cartao_final IS NULL OR cartao_final ~ '^[0-9]{4}$'),
  ADD CONSTRAINT chk_cartao_final_so_cartao CHECK (cartao_final IS NULL OR tipo_conta = 'cartao');
COMMENT ON COLUMN public.financeiro_contas_bancarias.cartao_final IS
  'CONTAS-CADASTRO-02: os 4 últimos dígitos do cartão de crédito (nunca o número inteiro); só em tipo_conta = cartao';

DO $patch$
DECLARE
  d text;
  n int;
  a text; b text;
BEGIN
  SELECT pg_get_functiondef(p.oid) INTO d FROM pg_proc p
   WHERE p.proname = 'fn_conta_bancaria_salvar' AND p.pronamespace = 'public'::regnamespace;
  IF md5(d) <> 'b4389a422b2382cf99432d621f1456e9' THEN
    RAISE EXCEPTION 'CONTAS-CADASTRO-02: o corpo vivo da fn_conta_bancaria_salvar mudou (md5 %); nada foi aplicado', md5(d);
  END IF;

  /* R1 — o campo entra na lista dos aceitos */
  a := E'''partida_vencimento'',''partida_total'',''fonte_fatura'',''inativa_desde'',''apelido''];';
  b := E'''partida_vencimento'',''partida_total'',''fonte_fatura'',''inativa_desde'',''apelido'',''cartao_final''];';
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  IF n <> 1 THEN RAISE EXCEPTION 'CONTAS-CADASTRO-02: âncora R1 casou % vezes', n; END IF;
  d := replace(d, a, b);

  /* R2 — o final é só de cartão (a mesma recusa dos outros campos do cartão) */
  a := E'''plano_conta_encargos_id'',''partida_vencimento'',''partida_total'',''fonte_fatura'')';
  b := E'''plano_conta_encargos_id'',''partida_vencimento'',''partida_total'',''fonte_fatura'',''cartao_final'')';
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  IF n <> 1 THEN RAISE EXCEPTION 'CONTAS-CADASTRO-02: âncora R2 casou % vezes', n; END IF;
  d := replace(d, a, b);
  a := E'''Limite, bandeira, pagamento da fatura, fatura de partida e fonte da fatura são só de cartão.''';
  b := E'''Final, limite, bandeira, pagamento da fatura, fatura de partida e fonte da fatura são só de cartão.''';
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  IF n <> 1 THEN RAISE EXCEPTION 'CONTAS-CADASTRO-02: âncora R2b casou % vezes', n; END IF;
  d := replace(d, a, b);

  /* R3 — o formato: 4 dígitos (vazio = nulo); a frase diz por quê */
  a := E'  IF d ? ''fim_de_semana'' AND nullif(d->>''fim_de_semana'', '''') IS NOT NULL AND (d->>''fim_de_semana'') NOT IN';
  b := E'  -- CONTAS-CADASTRO-02: o FINAL do cartão, os 4 últimos dígitos (nunca o número inteiro)\n'
    || E'  IF d ? ''cartao_final'' AND nullif(btrim(d->>''cartao_final''), '''') IS NOT NULL AND btrim(d->>''cartao_final'') !~ ''\\A[0-9]{4}\\Z'' THEN\n'
    || E'    RAISE EXCEPTION ''Final do cartão: os 4 últimos dígitos (nunca o número inteiro).'' USING ERRCODE = ''22023'';\n'
    || E'  END IF;\n'
    || a;
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  IF n <> 1 THEN RAISE EXCEPTION 'CONTAS-CADASTRO-02: âncora R3 casou % vezes', n; END IF;
  d := replace(d, a, b);

  /* R4 — na criação, sem espaço nas pontas (o jsonb_populate_record já o trouxe; vazio já virou nulo) */
  a := E'    v_new.apelido := nullif(btrim(v_new.apelido), '''');\n';
  b := E'    v_new.apelido := nullif(btrim(v_new.apelido), '''');\n    v_new.cartao_final := nullif(btrim(v_new.cartao_final), '''');\n';
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  IF n <> 1 THEN RAISE EXCEPTION 'CONTAS-CADASTRO-02: âncora R4 casou % vezes', n; END IF;
  d := replace(d, a, b);

  /* R5 — na edição, só quando veio (o "só o que mudou" de sempre) */
  a := E'    apelido = CASE WHEN d ? ''apelido'' THEN nullif(btrim(d->>''apelido''), '''') ELSE c.apelido END,\n';
  b := E'    apelido = CASE WHEN d ? ''apelido'' THEN nullif(btrim(d->>''apelido''), '''') ELSE c.apelido END,\n    cartao_final = CASE WHEN d ? ''cartao_final'' THEN nullif(btrim(d->>''cartao_final''), '''') ELSE c.cartao_final END,\n';
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  IF n <> 1 THEN RAISE EXCEPTION 'CONTAS-CADASTRO-02: âncora R5 casou % vezes', n; END IF;
  d := replace(d, a, b);

  EXECUTE d;
END $patch$;
