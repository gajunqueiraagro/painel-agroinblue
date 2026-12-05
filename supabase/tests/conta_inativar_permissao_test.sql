-- CONTA-INATIVAR-PERM-01 · lote 115760. Rode o bloco R0 ANTES do arquivo da migration (reproduz o "permission denied") e o bloco do teste
-- DEPOIS, na mesma transação; termina em RAISE 'OK-ENSAIO-115760' (nada fica). Cliente Teste 43f32d07, conta corrente 131b8501.
DO $repro$
DECLARE v_msg text;
BEGIN
  PERFORM set_config('request.jwt.claims', json_build_object('sub','7bd0b6ad-2527-4be1-af58-f2cc0c0edd8e','role','authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  BEGIN
    PERFORM public.fn_conta_bancaria_salvar('43f32d07-dba8-4670-900c-bf645440c04a', '131b8501-caf7-4964-b1b1-3f552ad2b75d', jsonb_build_object('ativa', false, 'inativa_desde', '2026-12-01'));
    RAISE EXCEPTION 'R0: o salvar NÃO deu erro antes do patch (não reproduziu)';
  EXCEPTION WHEN insufficient_privilege THEN GET STACKED DIAGNOSTICS v_msg = MESSAGE_TEXT; END;
  IF v_msg NOT LIKE 'permission denied for function _fn_conta_inativar_conferencia%' THEN RAISE EXCEPTION 'R0 outra mensagem: %', v_msg; END IF;
  RESET ROLE;
END $repro$;
-- (aqui o arquivo 20261028115760_conta_inativar_permissao.sql)
DO $teste$
DECLARE v_msg text; v_st text; r jsonb; v_ok text := '';
BEGIN
  PERFORM set_config('request.jwt.claims', json_build_object('sub','7bd0b6ad-2527-4be1-af58-f2cc0c0edd8e','role','authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  BEGIN
    PERFORM public.fn_conta_bancaria_salvar('43f32d07-dba8-4670-900c-bf645440c04a', '131b8501-caf7-4964-b1b1-3f552ad2b75d', jsonb_build_object('ativa', false, 'inativa_desde', '2026-12-01'));
    v_ok := 'gravou';
  EXCEPTION WHEN OTHERS THEN GET STACKED DIAGNOSTICS v_msg = MESSAGE_TEXT, v_st = RETURNED_SQLSTATE;
    IF v_st = '42501' THEN RAISE EXCEPTION 'P1 falhou: ainda sem permissão: %', v_msg; END IF;
    v_ok := v_st || ' ' || v_msg;
  END;
  r := public._fn_conta_inativar_conferencia('131b8501-caf7-4964-b1b1-3f552ad2b75d', '2026-12-01');
  IF NOT (r ? 'pode') THEN RAISE EXCEPTION 'P2 falhou: %', r; END IF;
  PERFORM set_config('request.jwt.claims', json_build_object('sub','00000000-0000-4000-8000-000000000001','role','authenticated')::text, true);
  BEGIN PERFORM public._fn_conta_inativar_conferencia('131b8501-caf7-4964-b1b1-3f552ad2b75d', '2026-12-01'); RAISE EXCEPTION 'P3 falhou';
  EXCEPTION WHEN insufficient_privilege THEN GET STACKED DIAGNOSTICS v_msg = MESSAGE_TEXT;
    IF v_msg <> 'Sem acesso a esta conta.' THEN RAISE EXCEPTION 'P3 frase: %', v_msg; END IF; END;
  RESET ROLE;
  IF has_function_privilege('anon', 'public._fn_conta_inativar_conferencia(uuid,date)', 'EXECUTE') THEN RAISE EXCEPTION 'P4 falhou'; END IF;
  RAISE EXCEPTION 'OK-ENSAIO-115760 R0 reproduzido · P1 (%) · P2 pode=% · P3 · P4', v_ok, r->>'pode';
END $teste$;
