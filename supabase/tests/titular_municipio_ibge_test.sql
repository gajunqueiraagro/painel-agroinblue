-- CADASTROS-PADRAO-01 · lote 115740 (gatilho do município IBGE do produtor): rode DEPOIS do arquivo da migration, na mesma transação.
-- Termina em RAISE 'OK-ENSAIO-115740' (nada fica no banco). Cliente Teste 43f32d07; como authenticated com as claims de um admin.
DO $teste$
DECLARE
  cli uuid := '43f32d07-dba8-4670-900c-bf645440c04a';
  r jsonb; v_id uuid; t record; n_cli int;
BEGIN
  SELECT count(*) INTO n_cli FROM public.fiscal_titulares WHERE cod_municipio_ibge IS NOT NULL;
  PERFORM set_config('request.jwt.claims', json_build_object('sub','7bd0b6ad-2527-4be1-af58-f2cc0c0edd8e','role','authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  -- M1 cria pelo Gravar de sempre com nome sem acento e UF minúscula: o código liga, o nome fica como digitado
  r := public.fn_fiscal_titular_gravar(cli, NULL, jsonb_build_object('nome','ENSAIO MUNICIPIO IBGE','documento','11144477735','papel','terceiro',
         'municipio','presidente prudente','uf','sp'), false);
  v_id := (r->>'titular_id')::uuid;
  SELECT municipio, uf, cod_municipio_ibge INTO t FROM public.fiscal_titulares WHERE id = v_id;
  IF t.cod_municipio_ibge IS DISTINCT FROM '3541406' OR t.municipio <> 'presidente prudente' THEN RAISE EXCEPTION 'M1 falhou: % % %', t.municipio, t.uf, t.cod_municipio_ibge; END IF;
  -- M2 troca o município e a UF: o código acompanha
  PERFORM public.fn_fiscal_titular_gravar(cli, v_id, jsonb_build_object('municipio','Campo Grande','uf','MS'), false);
  SELECT municipio, uf, cod_municipio_ibge INTO t FROM public.fiscal_titulares WHERE id = v_id;
  IF t.cod_municipio_ibge IS DISTINCT FROM '5002704' THEN RAISE EXCEPTION 'M2 falhou: %', t.cod_municipio_ibge; END IF;
  -- M3 nome que não está na tabela: código NULO (nunca chute)
  PERFORM public.fn_fiscal_titular_gravar(cli, v_id, jsonb_build_object('municipio','Cidade Que Nao Existe'), false);
  SELECT cod_municipio_ibge INTO t FROM public.fiscal_titulares WHERE id = v_id;
  IF t.cod_municipio_ibge IS NOT NULL THEN RAISE EXCEPTION 'M3 falhou: %', t.cod_municipio_ibge; END IF;
  -- M4 nome de outra UF (Campo Grande existe em MS e não em SP... e em PB/RN?) — Campo Grande com UF SP: nulo
  PERFORM public.fn_fiscal_titular_gravar(cli, v_id, jsonb_build_object('municipio','Campo Grande','uf','SP'), false);
  SELECT cod_municipio_ibge INTO t FROM public.fiscal_titulares WHERE id = v_id;
  IF t.cod_municipio_ibge IS NOT NULL THEN RAISE EXCEPTION 'M4 falhou: %', t.cod_municipio_ibge; END IF;
  -- M5 mudar outro campo (bairro) não mexe no código
  PERFORM public.fn_fiscal_titular_gravar(cli, v_id, jsonb_build_object('municipio','Uberaba','uf','MG'), false);
  PERFORM public.fn_fiscal_titular_gravar(cli, v_id, jsonb_build_object('bairro','Centro'), false);
  SELECT cod_municipio_ibge INTO t FROM public.fiscal_titulares WHERE id = v_id;
  IF t.cod_municipio_ibge IS DISTINCT FROM '3170107' THEN RAISE EXCEPTION 'M5 falhou: %', t.cod_municipio_ibge; END IF;
  -- M6 o código escolhido direto (a função do LCDPR) traz o nome e a UF oficiais (Uberlândia, MG)
  PERFORM public.fn_fiscal_titular_endereco_gravar(v_id, 's/n', 'Centro', '3170206', false);
  SELECT municipio, uf, cod_municipio_ibge INTO t FROM public.fiscal_titulares WHERE id = v_id;
  IF t.municipio <> 'Uberlândia' OR t.uf <> 'MG' OR t.cod_municipio_ibge <> '3170206' THEN RAISE EXCEPTION 'M6 falhou: % % %', t.municipio, t.uf, t.cod_municipio_ibge; END IF;
  -- M7 limpar o município limpa o código
  PERFORM public.fn_fiscal_titular_gravar(cli, v_id, jsonb_build_object('municipio',''), false);
  SELECT municipio, cod_municipio_ibge INTO t FROM public.fiscal_titulares WHERE id = v_id;
  IF t.municipio IS NOT NULL OR t.cod_municipio_ibge IS NOT NULL THEN RAISE EXCEPTION 'M7 falhou: % %', t.municipio, t.cod_municipio_ibge; END IF;
  RESET ROLE;
  -- M8 nada de cliente mudou de código fora do ensaio
  IF (SELECT count(*) FROM public.fiscal_titulares WHERE cod_municipio_ibge IS NOT NULL AND id <> v_id) <> n_cli THEN RAISE EXCEPTION 'M8 falhou'; END IF;
  RAISE EXCEPTION 'OK-ENSAIO-115740 M1-M8 · com código antes: %', n_cli;
END $teste$;
