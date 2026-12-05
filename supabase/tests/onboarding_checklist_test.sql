-- ONBOARDING-CHECKLIST-01 · lote 115750: rode DEPOIS do arquivo da migration, na mesma transação. Termina em RAISE 'OK-ENSAIO-115750'
-- (nada fica no banco). Cliente Teste 43f32d07; como authenticated com as claims de um admin (e de um usuário sem acesso, para o 42501).
DO $teste$
DECLARE
  cli uuid := '43f32d07-dba8-4670-900c-bf645440c04a';
  l jsonb; r jsonb; v_tit uuid; v_faz uuid; n_esp int; v_msg text; n_audit int;
  sit text; fon text;
BEGIN
  IF (SELECT count(*) FROM public.onboarding_itens) <> 45 OR (SELECT count(*) FROM public.onboarding_itens WHERE regra = 'cadastro') <> 16 THEN
    RAISE EXCEPTION 'C1 falhou: catálogo % itens, % pelo cadastro', (SELECT count(*) FROM public.onboarding_itens), (SELECT count(*) FROM public.onboarding_itens WHERE regra = 'cadastro');
  END IF;
  PERFORM set_config('request.jwt.claims', json_build_object('sub','7bd0b6ad-2527-4be1-af58-f2cc0c0edd8e','role','authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  -- C2 um produtor novo com e-mail pessoal e celular: a lista cresce sozinha e 'tit_contatos' vem recebido pelo cadastro
  r := public.fn_fiscal_titular_gravar(cli, NULL, jsonb_build_object('nome','ENSAIO CHECKLIST','documento','11144477735','papel','produtor',
         'email_pessoal','ensaio@exemplo.com.br','celular','(18) 99999-0000'), false);
  v_tit := (r->>'titular_id')::uuid;
  l := public.fn_onboarding_checklist(cli);
  SELECT x->>'situacao', x->>'fonte' INTO sit, fon FROM jsonb_array_elements(l) x WHERE x->>'codigo' = 'tit_contatos' AND x->>'alvo_id' = v_tit::text;
  IF sit IS DISTINCT FROM 'recebido' OR fon IS DISTINCT FROM 'cadastro' THEN RAISE EXCEPTION 'C2 falhou: % %', sit, fon; END IF;
  -- C3 o tamanho da lista = itens do cliente + por titular (PF/PJ) + por fazenda ativa
  SELECT (SELECT count(*) FROM public.onboarding_itens WHERE escopo = 'cliente')
       + (SELECT count(*) FROM public.onboarding_itens i JOIN public.fiscal_titulares t ON t.cliente_id = cli AND t.ativo AND t.papel = 'produtor'
            AND (i.escopo = 'titular' OR (i.escopo = 'titular_pf' AND t.tipo = 'PF') OR (i.escopo = 'titular_pj' AND t.tipo = 'PJ')))
       + (SELECT count(*) FROM public.onboarding_itens i CROSS JOIN public.fazendas f WHERE i.escopo = 'fazenda' AND f.cliente_id = cli
            AND f.status_operacional = 'ativa' AND NOT coalesce(f.eh_administrativa, false))
    INTO n_esp;
  IF jsonb_array_length(l) <> n_esp OR n_esp < 13 THEN RAISE EXCEPTION 'C3 falhou: % na lista, % esperados', jsonb_array_length(l), n_esp; END IF;
  -- C4 a prévia não grava; "não se aplica" sem motivo é recusado com a frase
  r := public.fn_onboarding_marcar(cli, 'tit_procuracoes', v_tit, 'nao_se_aplica', 'ninguém assina pelo titular', true);
  IF (r->>'gravado')::boolean OR EXISTS (SELECT 1 FROM public.onboarding_estado WHERE cliente_id = cli AND alvo_id = v_tit) THEN RAISE EXCEPTION 'C4 falhou: a prévia gravou'; END IF;
  BEGIN PERFORM public.fn_onboarding_marcar(cli, 'tit_procuracoes', v_tit, 'nao_se_aplica', '  ', false); RAISE EXCEPTION 'C4b falhou';
  EXCEPTION WHEN sqlstate '22023' THEN GET STACKED DIAGNOSTICS v_msg = MESSAGE_TEXT;
    IF v_msg <> 'Não se aplica pede o motivo (uma frase).' THEN RAISE EXCEPTION 'C4b frase: %', v_msg; END IF; END;
  -- C5 grava "não se aplica" e "recebido à mão"; a lista reflete; limpar volta ao pendente
  PERFORM public.fn_onboarding_marcar(cli, 'tit_procuracoes', v_tit, 'nao_se_aplica', 'ninguém assina pelo titular', false);
  PERFORM public.fn_onboarding_marcar(cli, 'fin_seguros', NULL, 'recebido', NULL, false);
  l := public.fn_onboarding_checklist(cli);
  SELECT x->>'situacao' INTO sit FROM jsonb_array_elements(l) x WHERE x->>'codigo' = 'tit_procuracoes' AND x->>'alvo_id' = v_tit::text;
  IF sit IS DISTINCT FROM 'nao_se_aplica' THEN RAISE EXCEPTION 'C5a falhou: %', sit; END IF;
  SELECT x->>'situacao', x->>'fonte' INTO sit, fon FROM jsonb_array_elements(l) x WHERE x->>'codigo' = 'fin_seguros';
  IF sit IS DISTINCT FROM 'recebido' OR fon IS DISTINCT FROM 'manual' THEN RAISE EXCEPTION 'C5b falhou: % %', sit, fon; END IF;
  PERFORM public.fn_onboarding_marcar(cli, 'tit_procuracoes', v_tit, NULL, NULL, false);
  l := public.fn_onboarding_checklist(cli);
  SELECT x->>'situacao' INTO sit FROM jsonb_array_elements(l) x WHERE x->>'codigo' = 'tit_procuracoes' AND x->>'alvo_id' = v_tit::text;
  IF sit IS DISTINCT FROM 'pendente' THEN RAISE EXCEPTION 'C5c falhou: %', sit; END IF;
  -- C6 alvo errado: item de titular com o id de uma fazenda; item do cliente com alvo
  SELECT id INTO v_faz FROM public.fazendas WHERE cliente_id = cli LIMIT 1;
  BEGIN PERFORM public.fn_onboarding_marcar(cli, 'tit_documento', v_faz, 'recebido', NULL, false); RAISE EXCEPTION 'C6a falhou';
  EXCEPTION WHEN sqlstate '22023' THEN NULL; END;
  BEGIN PERFORM public.fn_onboarding_marcar(cli, 'fin_seguros', v_tit, 'recebido', NULL, false); RAISE EXCEPTION 'C6b falhou';
  EXCEPTION WHEN sqlstate '22023' THEN NULL; END;
  -- C7 a trilha: 3 gravações = 3 linhas no audit_log (lida como postgres: a trilha não é do usuário)
  RESET ROLE;
  SELECT count(*) INTO n_audit FROM public.audit_log WHERE cliente_id = cli AND tabela_origem = 'onboarding_estado';
  IF n_audit <> 3 THEN RAISE EXCEPTION 'C7 falhou: % linhas na trilha', n_audit; END IF;
  -- C8 quem não é do cliente: 42501 (nunca lista vazia), na leitura e na escrita
  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claims', json_build_object('sub','00000000-0000-4000-8000-000000000001','role','authenticated')::text, true);
  BEGIN PERFORM public.fn_onboarding_checklist(cli); RAISE EXCEPTION 'C8a falhou';
  EXCEPTION WHEN sqlstate '42501' THEN NULL; END;
  BEGIN PERFORM public.fn_onboarding_marcar(cli, 'fin_seguros', NULL, 'recebido', NULL, false); RAISE EXCEPTION 'C8b falhou';
  EXCEPTION WHEN sqlstate '42501' THEN NULL; END;
  -- C9 anon não lê o catálogo nem chama as funções
  RESET ROLE;
  IF has_table_privilege('anon', 'public.onboarding_itens', 'SELECT') OR has_function_privilege('anon', 'public.fn_onboarding_checklist(uuid)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.fn_onboarding_marcar(uuid, text, uuid, text, text, boolean)', 'EXECUTE') THEN RAISE EXCEPTION 'C9 falhou'; END IF;
  RAISE EXCEPTION 'OK-ENSAIO-115750 C1-C9 · lista do Teste: % itens', n_esp;
END $teste$;
