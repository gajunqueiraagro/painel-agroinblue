-- FAZENDA-FISCAL-GERENCIAL-01 · L2 (lote 114670) — o Livro Caixa e o LCDPR põem o lançamento no imóvel da fazenda FISCAL.
-- Roda como postgres, com os claims de um admin (tenant_ok); fixture sintético no cliente Teste (43f32d07); termina em RAISE 'OK…'.
-- Cenário: lançamento pago em 2026, sem classificação (lado 'confirmar'), na fazenda GERENCIAL A (do produtor A); a nota dele diz
-- fazenda FISCAL B (do produtor B). Esperado: o lançamento sai do LCDPR/Livro de A e entra no de B. Sem nota decidida, fica em A.
DO $teste$
DECLARE
  v_cli uuid := '43f32d07-dba8-4670-900c-bf645440c04a';
  v_uid uuid; v_fa uuid; v_fb uuid; v_ta uuid; v_tb uuid; v_l uuid := gen_random_uuid();
  v_chave text := '50261200000000000000550010000000011000000010';
  em_a boolean; em_b boolean; lv_a uuid; lv_b uuid;
BEGIN
  SET LOCAL statement_timeout = '50s';
  SELECT user_id INTO v_uid FROM public.cliente_membros WHERE perfil = 'admin_agroinblue' AND ativo LIMIT 1;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_uid, 'role', 'authenticated')::text, true);

  INSERT INTO public.fazendas (cliente_id, nome, codigo, owner_id) VALUES (v_cli, 'L2 Teste A', 'L2TA', v_uid) RETURNING id INTO v_fa;
  INSERT INTO public.fazendas (cliente_id, nome, codigo, owner_id) VALUES (v_cli, 'L2 Teste B', 'L2TB', v_uid) RETURNING id INTO v_fb;
  INSERT INTO public.fiscal_titulares (cliente_id, nome, documento) VALUES (v_cli, 'Produtor L2 A', '11144477735') RETURNING id INTO v_ta;
  INSERT INTO public.fiscal_titulares (cliente_id, nome, documento) VALUES (v_cli, 'Produtor L2 B', '52998224725') RETURNING id INTO v_tb;
  INSERT INTO public.fiscal_fazenda_titulares (cliente_id, fazenda_id, titular_id, participacao, vigencia_inicio)
  VALUES (v_cli, v_fa, v_ta, 100, '2026-01-01'), (v_cli, v_fb, v_tb, 100, '2026-01-01');
  INSERT INTO public.financeiro_lancamentos_v2 (id, cliente_id, fazenda_id, valor, tipo_operacao, status_transacao, descricao,
                                                data_competencia, data_vencimento, data_pagamento)
  VALUES (v_l, v_cli, v_fa, 1234.56, '2-Saídas', 'realizado', 'L2 teste sintetico', '2026-06-10', '2026-06-10', '2026-06-10');
  INSERT INTO public.financeiro_lancamento_documentos (cliente_id, lancamento_id, nome, especie, chave_acesso, numero)
  VALUES (v_cli, v_l, 'nota-l2.xml', 'nf', v_chave, '1');

  -- (1) sem nota decidida: fica na GERENCIAL (A)
  SELECT EXISTS (SELECT 1 FROM jsonb_array_elements(public.fn_lcdpr_dados(v_ta, 2026)->'pendencias'->'confirmar') e WHERE (e->>'lancamentoId')::uuid = v_l) INTO em_a;
  SELECT EXISTS (SELECT 1 FROM jsonb_array_elements(public.fn_lcdpr_dados(v_tb, 2026)->'pendencias'->'confirmar') e WHERE (e->>'lancamentoId')::uuid = v_l) INTO em_b;
  IF NOT em_a OR em_b THEN RAISE EXCEPTION 'FALHOU (1) sem nota: em A=% em B=% (esperado A)', em_a, em_b; END IF;

  -- (2) a nota diz fazenda FISCAL B (pela porta do L1)
  -- (o gatilho do L1 decide a fazenda no INSERT pela IE; a escolha à mão entra pela porta, como a tela faz)
  INSERT INTO public.nota_fiscal (cliente_id, origem, totais, soma_cent, nota_cent, chave_acesso)
  VALUES (v_cli, 'xml', '{}'::jsonb, 123456, 123456, v_chave);
  PERFORM set_config('agro.fazenda_fiscal_porta', 'on', true);
  UPDATE public.nota_fiscal SET fazenda_fiscal_id = v_fb, fazenda_fiscal_origem = 'manual' WHERE cliente_id = v_cli AND chave_acesso = v_chave;
  PERFORM set_config('agro.fazenda_fiscal_porta', '', true);

  SELECT EXISTS (SELECT 1 FROM jsonb_array_elements(public.fn_lcdpr_dados(v_ta, 2026)->'pendencias'->'confirmar') e WHERE (e->>'lancamentoId')::uuid = v_l) INTO em_a;
  SELECT EXISTS (SELECT 1 FROM jsonb_array_elements(public.fn_lcdpr_dados(v_tb, 2026)->'pendencias'->'confirmar') e WHERE (e->>'lancamentoId')::uuid = v_l) INTO em_b;
  IF em_a OR NOT em_b THEN RAISE EXCEPTION 'FALHOU (2) LCDPR com nota B: em A=% em B=% (esperado B)', em_a, em_b; END IF;

  SELECT x.imovel_fiscal_id INTO lv_a FROM public.fn_fiscal_livro_caixa_linhas(v_cli, v_ta, '2026-01-01', '2026-12-31') x WHERE x.lancamento_id = v_l;
  SELECT x.imovel_fiscal_id INTO lv_b FROM public.fn_fiscal_livro_caixa_linhas(v_cli, v_tb, '2026-01-01', '2026-12-31') x WHERE x.lancamento_id = v_l;
  IF lv_a IS NOT NULL OR lv_b IS DISTINCT FROM v_fb THEN RAISE EXCEPTION 'FALHOU (3) Livro com nota B: A=% B=% (esperado só B)', lv_a, lv_b; END IF;
  IF (SELECT x.fazenda_gestao_id FROM public.fn_fiscal_livro_caixa_linhas(v_cli, v_tb, '2026-01-01', '2026-12-31') x WHERE x.lancamento_id = v_l) IS DISTINCT FROM v_fa THEN
    RAISE EXCEPTION 'FALHOU (4) a gerencial do livro mudou (esperado A)';
  END IF;

  RAISE EXCEPTION 'OK fazenda_fiscal_l2: sem nota fica na gerencial; com nota vai ao imóvel da fiscal (LCDPR e Livro); gerencial intacta';
END $teste$;
