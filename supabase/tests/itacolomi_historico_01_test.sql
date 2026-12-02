-- ITACOLOMI-HISTORICO-01 · F1+F2+F3 — prova do banco da porta do histórico importado (fn_importar_historico / fn_desfazer_historico).
-- Numa transação que TERMINA EM RAISE (nada fica): 'HIST01 OK … | mutacoes mortas N/N' ou 'HIST01 FALHOU: …'.
-- Dado SINTÉTICO no cliente Teste (43f32d07, fazenda CAN, conta 131b8501); as chamadas rodam como `authenticated` com as claims de um
-- usuário real (adm = admin AgroinBlue; ux = gestor só da NJ, sem acesso ao Teste).
--   H1 prévia: tudo roda e nada fica (lançamento, lote, apelido, fornecedor); totais, fornecedores novos e a conferência do saldo do arquivo
--   H2 pendências bloqueiam (D2), MESMO com p_simular = false: fazenda sem par, subcentro sem par, direção trocada; id repetido no arquivo;
--      H2c a recusa de um gatilho de sempre (conta de pecuária na fazenda de cana) vira pendência com o nº da linha e nada fica
--   H3 gravar: 4 lançamentos REALIZADOS na conta (saída na conta de origem, entrada na de destino), vencimento = pagamento, valor ao centavo,
--      as 2 linhas idênticas ENTRAM (ids diferentes), fornecedor casado pelo nome normalizado (1 cadastro para as 2), apelido do cliente
--   H4 reimportar o mesmo arquivo: nada novo, nenhum lote vazio
--   H5 desfazer: o conciliado FICA; a prévia não muda nada; o real cancela os outros e o lote; os ids voltam a ficar livres
--   H6 segurança: sem acesso ao cliente = 42501; anon sem EXECUTE
set local statement_timeout = '120s';
set local lock_timeout = '2s';

create function pg_temp.hist01() returns text language plpgsql as $f$
declare
  c_cli  constant uuid := '43f32d07-dba8-4670-900c-bf645440c04a';
  c_cta  constant uuid := '131b8501-caf7-4964-b1b1-3f552ad2b75d';
  c_sai  constant uuid := '011661f1-c5a4-44b2-a05e-1e61d21b731e';   -- 2-Saídas · Benefícios e Premiações Agricultura (plano padrão)
  c_pec  constant uuid := '3f4c35c3-177f-48f1-8b09-d3ff7e32853e';   -- 2-Saídas · Salários e Encargos Pecuária: a fazenda CAN não tem pecuária
  c_ent  constant uuid := 'ceb4b6d7-ffb4-433f-adc2-60fdcb52ba8c';   -- 1-Entradas · Venda de Outras Culturas (plano padrão)
  adm    constant uuid := '7bd0b6ad-2527-4be1-af58-f2cc0c0edd8e';
  ux     constant uuid := '9200e0d0-095f-4ab8-a31a-3052a0faaf56';
  l1 jsonb := '{"id_externo":"T-1:4","data_pagamento":"2026-02-05","valor":1000,"classe":"2","descricao":"SALARIO SINTETICO","fornecedor":"Fornecedor Sintético","fazenda":"can","subcentro":"10.1.1.3-Salários e Encargos"}';
  l2 jsonb := '{"id_externo":"T-1:5","data_pagamento":"2026-02-05","valor":1000,"classe":"2","descricao":"SALARIO SINTETICO","fornecedor":"FORNECEDOR SINTETICO","fazenda":"CAN","subcentro":"10.1.1.3-Salários e Encargos"}';
  l3 jsonb := '{"id_externo":"T-1:6","data_pagamento":"2026-02-20","data_competencia":"2026-02-18","valor":5000.10,"classe":"1","descricao":"Abate sintetico","fornecedor":"Frigorífico Sintético","fazenda":"CAN","subcentro":"1.1.1-Machos","numero_documento":"77"}';
  l4 jsonb := '{"id_externo":"T-1:7","data_pagamento":"2026-03-02","valor":1234.567,"classe":"2","descricao":"Salario marco","fazenda":"CAN","subcentro":"10.1.1.3-Salários e Encargos"}';
  dep  jsonb;
  arq  jsonb := '{"nome":"T-sintetico.xlsx","hash":"h-sintetico","saldo_inicial":100,"saldos":[{"ano_mes":"2026-02","saldo_final":3100.10},{"ano_mes":"2026-03","saldo_final":1865.52}]}';
  linhas jsonb;
  r jsonb; f text[] := '{}'; n int; lote uuid; x record; st text;
  cnt_l text := 'select count(*) from financeiro_lancamentos_v2 where cliente_id = $1 and origem_lancamento = ''historico_importado'' and cancelado is not true';
begin
  dep := jsonb_build_array(jsonb_build_object('texto', '10.1.1.3-Salários e Encargos', 'plano_conta_id', c_sai),
                           jsonb_build_object('texto', '1.1.1-Machos', 'plano_conta_id', c_ent));
  linhas := jsonb_build_array(l1, l2, l3, l4);
  perform set_config('request.jwt.claims', json_build_object('sub', adm, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  -- H1 prévia
  r := fn_importar_historico(c_cli, c_cta, arq, dep, linhas, true);
  IF NOT (r->>'ok')::boolean OR NOT (r->>'simulado')::boolean OR r->>'lote_id' IS NOT NULL THEN f := f || ('H1 ok/simulado/lote ' || r::text); END IF;
  IF (r#>>'{resumo,prontas}')::int <> 4 OR (r#>>'{resumo,entradas}')::numeric <> 5000.10 OR (r#>>'{resumo,saidas}')::numeric <> 3234.57
     OR (r#>>'{resumo,fornecedores_novos}')::int <> 2 THEN f := f || ('H1 resumo ' || (r->'resumo')::text); END IF;
  IF (r#>>'{meses,0,confere}')::boolean IS NOT TRUE OR (r#>>'{meses,1,confere}')::boolean IS NOT FALSE
     OR (r#>>'{meses,1,saldo}')::numeric <> 1865.53 OR (r#>>'{meses,0,linhas}')::int <> 3 THEN f := f || ('H1 meses ' || (r->'meses')::text); END IF;
  execute cnt_l into n using c_cli; IF n <> 0 THEN f := f || format('H1 prévia gravou %s lançamentos', n); END IF;
  SELECT count(*) INTO n FROM financeiro_importacoes_v2 WHERE cliente_id = c_cli AND tipo_arquivo = 'HISTORICO_PADRAO_ANTIGO';
  IF n <> 0 THEN f := f || format('H1 prévia gravou %s lotes', n); END IF;
  SELECT count(*) INTO n FROM financeiro_subcentro_aliases WHERE cliente_id = c_cli AND origem = 'importacao' AND observacao LIKE 'DE-PARA do histórico importado%';
  IF n <> 0 THEN f := f || format('H1 prévia gravou %s apelidos', n); END IF;
  SELECT count(*) INTO n FROM financeiro_fornecedores WHERE cliente_id = c_cli AND nome_normalizado IN ('FORNECEDOR SINTETICO', 'FRIGORIFICO SINTETICO');
  IF n <> 0 THEN f := f || format('H1 prévia gravou %s fornecedores', n); END IF;

  -- H2 pendências bloqueiam, mesmo com p_simular = false
  r := fn_importar_historico(c_cli, c_cta, arq, dep, linhas || jsonb_build_array(
         l1 || '{"id_externo":"T-1:8","fazenda":"ZZZ"}', l1 || '{"id_externo":"T-1:9","subcentro":"99.9-Sem par"}',
         l1 || '{"id_externo":"T-1:10","classe":"1"}'), false);
  IF (r->>'ok')::boolean OR r->>'lote_id' IS NOT NULL OR jsonb_array_length(r->'pendencias') <> 3 THEN f := f || ('H2 bloqueio ' || r::text); END IF;
  IF r#>>'{pendencias,0,motivo}' NOT LIKE 'fazenda "ZZZ"%' OR r#>>'{pendencias,1,motivo}' NOT LIKE '%sem par no DE-PARA'
     OR r#>>'{pendencias,2,motivo}' NOT LIKE '%é de 2-Saídas, a linha é de entrada' THEN f := f || ('H2 motivos ' || (r->'pendencias')::text); END IF;
  IF NOT (r#>'{resumo,sem_par_depara}') ? '99.9-Sem par' THEN f := f || 'H2 sem_par_depara'::text; END IF;
  execute cnt_l into n using c_cli; IF n <> 0 THEN f := f || format('H2 com pendência gravou %s', n); END IF;
  r := fn_importar_historico(c_cli, c_cta, arq, dep, jsonb_build_array(l1, l1), true);
  IF jsonb_array_length(r->'pendencias') <> 2 OR r#>>'{pendencias,0,motivo}' <> 'identificação repetida no arquivo' THEN f := f || ('H2 id repetido ' || r::text); END IF;
  -- H2c a recusa de um gatilho de sempre (regra fazenda × conta) vira pendência da linha, e nada fica
  r := fn_importar_historico(c_cli, c_cta, arq, jsonb_build_array(jsonb_build_object('texto', '10.1.1.3-Salários e Encargos', 'plano_conta_id', c_pec),
         jsonb_build_object('texto', '1.1.1-Machos', 'plano_conta_id', c_ent)), linhas, false);
  IF (r->>'ok')::boolean OR r->>'lote_id' IS NOT NULL OR jsonb_array_length(r->'pendencias') <> 3
     OR r#>>'{pendencias,0,motivo}' NOT LIKE 'recusada: Conta de pecuária%' THEN f := f || ('H2c gatilho ' || r::text); END IF;
  execute cnt_l into n using c_cli; IF n <> 0 THEN f := f || format('H2c gravou %s', n); END IF;
  SELECT count(*) INTO n FROM financeiro_fornecedores WHERE cliente_id = c_cli AND nome_normalizado IN ('FORNECEDOR SINTETICO', 'FRIGORIFICO SINTETICO');
  IF n <> 0 THEN f := f || format('H2c deixou %s fornecedores', n); END IF;

  -- H3 gravar
  r := fn_importar_historico(c_cli, c_cta, arq, dep, linhas, false);
  lote := (r->>'lote_id')::uuid;
  IF NOT (r->>'ok')::boolean OR lote IS NULL OR (r->>'simulado')::boolean THEN f := f || ('H3 gravar ' || r::text); END IF;
  IF lote IS NULL THEN execute 'reset role'; RETURN 'FALHOU: ' || array_to_string(f, ' · '); END IF;   -- sem lote, H4–H5 não têm o que provar
  execute cnt_l into n using c_cli; IF n <> 4 THEN f := f || format('H3 %s lançamentos (4)', n); END IF;
  FOR x IN SELECT * FROM financeiro_lancamentos_v2 WHERE lote_importacao_id = lote ORDER BY id_externo LOOP
    IF x.status_transacao <> 'realizado' OR x.cenario <> 'realizado' OR x.conciliado_em IS NOT NULL OR x.data_vencimento <> x.data_pagamento
       OR x.origem_lancamento <> 'historico_importado' THEN f := f || ('H3 estado ' || x.id_externo); END IF;
    IF (x.tipo_operacao LIKE '2-%' AND (x.conta_bancaria_id IS DISTINCT FROM c_cta OR x.conta_destino_id IS NOT NULL OR x.plano_conta_id <> c_sai))
       OR (x.tipo_operacao LIKE '1-%' AND (x.conta_destino_id IS DISTINCT FROM c_cta OR x.conta_bancaria_id IS NOT NULL OR x.plano_conta_id <> c_ent))
      THEN f := f || ('H3 conta/plano ' || x.id_externo); END IF;
  END LOOP;
  SELECT count(DISTINCT favorecido_id) INTO n FROM financeiro_lancamentos_v2 WHERE lote_importacao_id = lote AND id_externo IN ('T-1:4', 'T-1:5');
  IF n <> 1 THEN f := f || format('H3 as 2 idênticas em %s fornecedores', n); END IF;
  IF (SELECT valor FROM financeiro_lancamentos_v2 WHERE lote_importacao_id = lote AND id_externo = 'T-1:7') <> 1234.57
     OR (SELECT favorecido_id FROM financeiro_lancamentos_v2 WHERE lote_importacao_id = lote AND id_externo = 'T-1:7') IS NOT NULL
     OR (SELECT data_competencia FROM financeiro_lancamentos_v2 WHERE lote_importacao_id = lote AND id_externo = 'T-1:6') <> '2026-02-18'
    THEN f := f || 'H3 valor/competência/sem fornecedor'::text; END IF;
  SELECT count(*) INTO n FROM financeiro_fornecedores WHERE cliente_id = c_cli AND nome_normalizado IN ('FORNECEDOR SINTETICO', 'FRIGORIFICO SINTETICO');
  IF n <> 2 THEN f := f || format('H3 %s fornecedores (2)', n); END IF;
  SELECT count(*) INTO n FROM financeiro_subcentro_aliases WHERE cliente_id = c_cli AND origem = 'importacao' AND observacao LIKE 'DE-PARA do histórico importado%';
  IF n <> 2 THEN f := f || format('H3 %s apelidos (2)', n); END IF;

  -- H4 reimportar: nada novo, nenhum lote vazio
  r := fn_importar_historico(c_cli, c_cta, arq, dep, linhas, false);
  IF NOT (r->>'ok')::boolean OR r->>'lote_id' IS NOT NULL OR (r#>>'{resumo,ja_importadas}')::int <> 4 OR (r#>>'{resumo,prontas}')::int <> 0
    THEN f := f || ('H4 reimportar ' || r::text); END IF;
  SELECT count(*) INTO n FROM financeiro_importacoes_v2 WHERE cliente_id = c_cli AND tipo_arquivo = 'HISTORICO_PADRAO_ANTIGO';
  IF n <> 1 THEN f := f || format('H4 %s lotes (1)', n); END IF;

  -- H5 desfazer: o conciliado fica
  UPDATE financeiro_lancamentos_v2 SET conciliado_em = now() WHERE lote_importacao_id = lote AND id_externo = 'T-1:6';
  r := fn_desfazer_historico(lote, 'teste sintético', true);
  IF (r->>'saem')::int <> 3 OR (r->>'ficam')::int <> 1 OR r#>>'{ficam_quais,0,motivo}' <> 'conciliado' THEN f := f || ('H5 prévia ' || r::text); END IF;
  execute cnt_l into n using c_cli; IF n <> 4 THEN f := f || format('H5 prévia mudou: %s vivos', n); END IF;
  r := fn_desfazer_historico(lote, 'teste sintético', false);
  execute cnt_l into n using c_cli; IF n <> 1 OR (r->>'saem')::int <> 3 THEN f := f || format('H5 real: %s vivos', n); END IF;
  IF (SELECT status FROM financeiro_importacoes_v2 WHERE id = lote) <> 'cancelada' THEN f := f || 'H5 lote não cancelado'::text; END IF;
  r := fn_importar_historico(c_cli, c_cta, arq, dep, linhas, true);
  IF (r#>>'{resumo,ja_importadas}')::int <> 1 OR (r#>>'{resumo,prontas}')::int <> 3 THEN f := f || ('H5 ids livres ' || (r->'resumo')::text); END IF;
  BEGIN
    r := fn_desfazer_historico(lote, 'de novo', true);
    f := f || 'H5 desfez duas vezes'::text;
  EXCEPTION WHEN others THEN IF SQLSTATE <> '22023' THEN f := f || ('H5 2ª vez ' || SQLSTATE); END IF; END;

  -- H6 segurança
  perform set_config('request.jwt.claims', json_build_object('sub', ux, 'role', 'authenticated')::text, true);
  BEGIN
    r := fn_importar_historico(c_cli, c_cta, arq, dep, linhas, true);
    f := f || 'H6 sem acesso passou'::text;
  EXCEPTION WHEN others THEN IF SQLSTATE <> '42501' THEN f := f || ('H6 sem acesso ' || SQLSTATE); END IF; END;
  execute 'reset role';
  IF has_function_privilege('anon', 'public.fn_importar_historico(uuid,uuid,jsonb,jsonb,jsonb,boolean)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.fn_desfazer_historico(uuid,text,boolean)', 'EXECUTE') THEN f := f || 'H6 anon executa'::text; END IF;

  RETURN CASE WHEN cardinality(f) = 0 THEN 'OK H1–H6' ELSE 'FALHOU: ' || array_to_string(f, ' · ') END;
end $f$;

-- cada MUTAÇÃO num bloco que se desfaz: o hist01 tem de FALHAR com ela
create function pg_temp.hist01_mut() returns text language plpgsql as $f$
declare
  m record; d text; r text; vivas text[] := '{}'; total int := 0;
begin
  FOR m IN SELECT * FROM (VALUES
      ('prévia grava', 'public.fn_importar_historico(uuid,uuid,jsonb,jsonb,jsonb,boolean)'::regprocedure,
       'IF p_simular OR jsonb_array_length(v_pend) > 0 THEN RAISE', 'IF jsonb_array_length(v_pend) > 0 THEN RAISE'),
      ('reimporta o já importado', 'public.fn_importar_historico(uuid,uuid,jsonb,jsonb,jsonb,boolean)'::regprocedure,
       'AND l.id_externo = h.id_externo AND l.cancelado IS NOT TRUE)', 'AND l.id_externo = h.id_externo AND false)'),
      ('fazenda sem par passa', 'public.fn_importar_historico(uuid,uuid,jsonb,jsonb,jsonb,boolean)'::regprocedure,
       'WHEN h.faz_id IS NULL THEN', 'WHEN false THEN'),
      ('direção trocada passa', 'public.fn_importar_historico(uuid,uuid,jsonb,jsonb,jsonb,boolean)'::regprocedure,
       'WHEN left(h.plano_tipo, 1) <> h.classe THEN', 'WHEN false THEN'),
      ('desfazer leva o conciliado', 'public.fn_desfazer_historico(uuid,text,boolean)'::regprocedure,
       'AND l.conciliado_em IS NULL', 'AND true'),
      ('id externo pelo conteúdo', 'public.fn_importar_historico(uuid,uuid,jsonb,jsonb,jsonb,boolean)'::regprocedure,
       'SELECT x.ord::int, nullif(btrim(x.l->>''id_externo''), ''''),', 'SELECT x.ord::int, md5(concat(x.l->>''data_pagamento'', x.l->>''valor'')),')
    ) AS t(nome, fn, de, para) LOOP
    total := total + 1;
    d := pg_get_functiondef(m.fn);
    IF position(m.de in d) = 0 THEN vivas := vivas || ('ÂNCORA ' || m.nome); CONTINUE; END IF;
    BEGIN
      EXECUTE replace(d, m.de, m.para);
      r := pg_temp.hist01();
      RAISE EXCEPTION USING ERRCODE = 'P0099', MESSAGE = r;
    EXCEPTION WHEN SQLSTATE 'P0099' THEN
      IF SQLERRM NOT LIKE 'FALHOU%' THEN vivas := vivas || m.nome; END IF;
    END;
  END LOOP;
  RETURN format('mutacoes mortas %s/%s', total - cardinality(vivas), total)
         || CASE WHEN cardinality(vivas) > 0 THEN ' — VIVAS: ' || array_to_string(vivas, ', ') ELSE '' END;
end $f$;

do $$ begin raise exception 'HIST01 % | %', pg_temp.hist01(), pg_temp.hist01_mut(); end $$;
