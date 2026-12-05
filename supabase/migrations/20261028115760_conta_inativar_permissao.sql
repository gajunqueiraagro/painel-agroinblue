-- CONTA-INATIVAR-PERM-01 (Chat 05/12 07:13, Gabriel 07:11, cliente NJ): inativar conta no Salvar dava "permission denied for function
-- _fn_conta_inativar_conferencia". A causa: o escritor único fn_conta_bancaria_salvar é SECURITY INVOKER (roda como o usuário) e chama a
-- conferência, que é SECURITY DEFINER SEM EXECUTE para authenticated (a prévia funcionava porque passa por fn_conta_inativar_previa, DEFINER).
-- O conserto: a conferência passa a conferir o TENANT da conta (42501 com frase; nunca lê conta de outro cliente) e então ganha EXECUTE para
-- authenticated. Patch guardado pelo md5 do corpo vivo (cd753fd3d3b7add8b002cbae946ff4c1); a regra da conferência NÃO muda.
-- ⚠ Nenhum dado de cliente tocado.
SET LOCAL lock_timeout = '2s';

DO $patch$
DECLARE
  d text; n int; a text; b text;
BEGIN
  d := pg_get_functiondef('public._fn_conta_inativar_conferencia(uuid,date)'::regprocedure);
  IF md5(d) <> 'cd753fd3d3b7add8b002cbae946ff4c1' THEN
    RAISE EXCEPTION 'CONTA-INATIVAR-PERM-01: o corpo vivo de _fn_conta_inativar_conferencia mudou (md5 %); nada foi aplicado', md5(d);
  END IF;
  a := E'  select cliente_id into v_cli from public.financeiro_contas_bancarias where id = p_conta;\n';
  b := a
    || E'  -- CONTA-INATIVAR-PERM-01: chamada pelo Salvar (como o usuário) — só a conta de um cliente dele\n'
    || E'  if v_cli is null or not coalesce(public.tenant_ok(v_cli), false) then\n'
    || E'    raise exception ''Sem acesso a esta conta.'' using errcode = ''42501'';\n'
    || E'  end if;\n';
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  IF n <> 1 THEN RAISE EXCEPTION 'CONTA-INATIVAR-PERM-01: âncora casou % vezes', n; END IF;
  EXECUTE replace(d, a, b);
END $patch$;

REVOKE ALL ON FUNCTION public._fn_conta_inativar_conferencia(uuid, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public._fn_conta_inativar_conferencia(uuid, date) TO authenticated;
