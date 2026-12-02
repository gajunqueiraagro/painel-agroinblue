-- FIN-LISTA-CONTA-01 D2 (mock v1 aprovado na opção A, Gabriel 02/12 10:06) — o APELIDO curto da conta bancária, para a coluna "Conta" da
-- lista de Lançamentos (e o mesmo na CPR e na Conciliação): até 8 caracteres ("SIC LAV", "OURO 3146"), nunca obrigatório. Sem apelido, a
-- tela mostra a SIGLA AUTOMÁTICA (banco + o que distingue; cartão = banco + final) — nada é gravado por ela, nenhum backfill.
-- ⚠ O `codigo_conta` que existe NÃO serve: é "01", "02"… e se repete entre cartão e conta corrente.
-- ⚠ ESCRITOR ÚNICO: o cadastro grava SÓ pela `fn_conta_bancaria_salvar`, que recusa campo fora da lista (v_chaves). Patch guardado por md5
--   do corpo vivo (9e521fa94b5b483217fd40db5b312c61); cada âncora casa UMA vez. A função segue SECURITY INVOKER (a RLS do tenant vale) e a
--   ACL não muda (CREATE OR REPLACE não mexe nela).
SET LOCAL lock_timeout = '2s';

ALTER TABLE public.financeiro_contas_bancarias
  ADD COLUMN IF NOT EXISTS apelido text
  CONSTRAINT chk_conta_apelido_curto CHECK (apelido IS NULL OR (char_length(apelido) BETWEEN 1 AND 8 AND apelido = btrim(apelido)));
COMMENT ON COLUMN public.financeiro_contas_bancarias.apelido IS
  'FIN-LISTA-CONTA-01: apelido curto (até 8) da coluna Conta das listas; nulo = a sigla automática da tela';

DO $patch$
DECLARE
  d text;
  n int;
  a text; b text;
BEGIN
  SELECT pg_get_functiondef(p.oid) INTO d FROM pg_proc p
   WHERE p.proname = 'fn_conta_bancaria_salvar' AND p.pronamespace = 'public'::regnamespace;
  IF md5(d) <> '9e521fa94b5b483217fd40db5b312c61' THEN
    RAISE EXCEPTION 'FIN-LISTA-CONTA-01: o corpo vivo da fn_conta_bancaria_salvar mudou (md5 %); nada foi aplicado', md5(d);
  END IF;

  /* R1 — o campo entra na lista dos aceitos */
  a := E'''partida_vencimento'',''partida_total'',''fonte_fatura'',''inativa_desde''];';
  b := E'''partida_vencimento'',''partida_total'',''fonte_fatura'',''inativa_desde'',''apelido''];';
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  IF n <> 1 THEN RAISE EXCEPTION 'FIN-LISTA-CONTA-01: âncora R1 casou % vezes', n; END IF;
  d := replace(d, a, b);

  /* R2 — a recusa em frase (antes do CHECK da tabela, que daria o erro cru) */
  a := E'  IF d ? ''aliases'' AND jsonb_typeof(d->''aliases'') NOT IN (''array'', ''null'') THEN\n';
  b := E'  -- FIN-LISTA-CONTA-01: o apelido, até 8 caracteres (vazio = nulo = a sigla automática)\n  IF d ? ''apelido'' AND char_length(btrim(coalesce(d->>''apelido'', ''''))) > 8 THEN\n    RAISE EXCEPTION ''Apelido com até 8 caracteres (ex.: SIC LAV, OURO 3146).'' USING ERRCODE = ''22023'';\n  END IF;\n  IF d ? ''aliases'' AND jsonb_typeof(d->''aliases'') NOT IN (''array'', ''null'') THEN\n';
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  IF n <> 1 THEN RAISE EXCEPTION 'FIN-LISTA-CONTA-01: âncora R2 casou % vezes', n; END IF;
  d := replace(d, a, b);

  /* R3 — na criação, o apelido sem espaço nas pontas (o jsonb_populate_record já o trouxe; vazio já virou nulo) */
  a := E'    v_new.nome_exibicao := v_new.nome_conta;\n';
  b := E'    v_new.nome_exibicao := v_new.nome_conta;\n    v_new.apelido := nullif(btrim(v_new.apelido), '''');\n';
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  IF n <> 1 THEN RAISE EXCEPTION 'FIN-LISTA-CONTA-01: âncora R3 casou % vezes', n; END IF;
  d := replace(d, a, b);

  /* R4 — na edição, só quando veio (o "só o que mudou" de sempre) */
  a := E'    fonte_fatura = CASE WHEN d ? ''fonte_fatura'' THEN nullif(d->>''fonte_fatura'', '''') ELSE c.fonte_fatura END\n  WHERE c.id = p_conta_id\n';
  b := E'    apelido = CASE WHEN d ? ''apelido'' THEN nullif(btrim(d->>''apelido''), '''') ELSE c.apelido END,\n    fonte_fatura = CASE WHEN d ? ''fonte_fatura'' THEN nullif(d->>''fonte_fatura'', '''') ELSE c.fonte_fatura END\n  WHERE c.id = p_conta_id\n';
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  IF n <> 1 THEN RAISE EXCEPTION 'FIN-LISTA-CONTA-01: âncora R4 casou % vezes', n; END IF;
  d := replace(d, a, b);

  EXECUTE d;
END $patch$;
