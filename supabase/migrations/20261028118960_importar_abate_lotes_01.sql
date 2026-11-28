-- IMPORTAR-ABATE-LOTES-01 (Gabriel 28/11: mock D1 a aprovado; D4 a' aceita) — o banco do importar do abate:
--  (D1 a) UM lote da OC por lote do frigorífico, as faixas DENTRO: o lote misto (faixas de categorias diferentes) baixa no rebanho POR FAIXA
--         (uma saída por faixa, marcada "Faixa do acerto: …"), e a entrega de cada uma dessas saídas vai à conta do SEXO DELA (Abates de
--         Fêmeas / Machos). Só as saídas marcadas: as OCs de hoje não mudam (1 saída de abate com categoria ≠ a do lote ficou como está).
--  (D4 a') o a receber = UM recebimento com caixa (o líquido do acerto, casa com o extrato) + as partes SEM CAIXA da conta corrente: a entrega
--         (Abates), o SENAR e o Funrural (deduções, como hoje) e o INCENTIVO do acerto (PROAPE etc.) numa parte NOVA em "Outras Receitas
--         Pecuária" (233f6353…, a conta do lote 118970 do Code 4). A entrega desconta o incentivo; entrega + incentivo − retenções = o líquido.
--         Só OC NOVA: o campo `zoo_operacao_abate.incentivo_valor` (a parte do bônus precoce que é incentivo do acerto) só o importar grava;
--         sem ele (todas as OCs de hoje), nada muda.
-- Cada função muda por substituições conferidas (cada âncora casa 1 vez) sobre o corpo VIVO, guardado pelo md5 do corpo de hoje.
-- Depende do lote 118970 (a conta). Nenhuma linha de cliente muda.

-- 0. a conta do incentivo tem de existir (lote 118970)
DO $c$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.financeiro_plano_contas WHERE id = '233f6353-f382-4b02-88ed-1e7e211627ed' AND ativo AND tipo_operacao = '1-Entradas') THEN
    RAISE EXCEPTION '118960: a conta Outras Receitas Pecuária (233f6353…, lote 118970) não existe ou está inativa; aplique o 118970 antes';
  END IF;
END $c$;

-- 1. o campo (nulo = como hoje)
ALTER TABLE public.zoo_operacao_abate ADD COLUMN IF NOT EXISTS incentivo_valor numeric(14,2);
ALTER TABLE public.zoo_operacao_abate DROP CONSTRAINT IF EXISTS zoo_operacao_abate_incentivo_valor_check;
ALTER TABLE public.zoo_operacao_abate ADD CONSTRAINT zoo_operacao_abate_incentivo_valor_check CHECK (incentivo_valor IS NULL OR incentivo_valor >= 0);
COMMENT ON COLUMN public.zoo_operacao_abate.incentivo_valor IS
  'IMPORTAR-ABATE-LOTES-01 D4 a'': a parte do bônus precoce (R$) que é o INCENTIVO do acerto (PROAPE etc.); vai à conta Outras Receitas Pecuária como parte sem caixa. Só o importar grava; nulo = o bônus inteiro fica na entrega (como antes).';

-- 1b. o componente do catálogo (a parte da OC tem FK em (natureza, componente)): "Incentivo do acerto", acréscimo, sistêmico
INSERT INTO public.zoo_componentes_financeiros (nome, ativo, codigo, natureza, categoria, sistemico, ordem_exibicao)
SELECT 'Incentivo do acerto', true, 'incentivo', 'acrescimo', 'bonificacao', true, 73
 WHERE NOT EXISTS (SELECT 1 FROM public.zoo_componentes_financeiros WHERE codigo = 'incentivo' AND natureza = 'acrescimo');

-- o aplicador das substituições (só nesta sessão)
CREATE FUNCTION pg_temp._patch(p_fn regprocedure, p_md5 text, a text[], b text[]) RETURNS void LANGUAGE plpgsql AS $f$
DECLARE v text := pg_get_functiondef(p_fn); i int;
BEGIN
  IF md5(v) <> p_md5 THEN RAISE EXCEPTION '118960: o corpo de % mudou (md5 %); nada aplicado', p_fn, md5(v); END IF;
  FOR i IN 1 .. array_length(a, 1) LOOP
    IF (length(v) - length(replace(v, a[i], ''))) / length(a[i]) <> 1 THEN
      RAISE EXCEPTION '118960: em %, a âncora % não casa exatamente 1 vez; nada aplicado', p_fn, i; END IF;
    v := replace(v, a[i], b[i]);
  END LOOP;
  EXECUTE v;
END $f$;

-- 2. oc_salvar_abate grava o incentivo_valor; quem não o manda (a tela do abate) não o apaga
SELECT pg_temp._patch('public.oc_salvar_abate(uuid,uuid,integer,text,jsonb)'::regprocedure, 'bb6a693b1fa9c442b7dc5bd5584e812e',
  ARRAY[
    E'valor_base_override, valor_liquido, created_by, updated_by)',
    E'(v_item->>''valor_base_override'')::numeric, (v_item->>''valor_liquido'')::numeric, v_actor, v_actor)',
    E'valor_base_override = EXCLUDED.valor_base_override, valor_liquido = EXCLUDED.valor_liquido,'],
  ARRAY[
    E'valor_base_override, valor_liquido, incentivo_valor, created_by, updated_by)',
    E'(v_item->>''valor_base_override'')::numeric, (v_item->>''valor_liquido'')::numeric, (v_item->>''incentivo_valor'')::numeric, v_actor, v_actor)',
    E'valor_base_override = EXCLUDED.valor_base_override, valor_liquido = EXCLUDED.valor_liquido,\n'
    || E'      -- IMPORTAR-ABATE-LOTES-01 (118960): só o importar manda o incentivo; o Salvar da tela (sem a chave) mantém o gravado\n'
    || E'      incentivo_valor = CASE WHEN v_item ? ''incentivo_valor'' THEN EXCLUDED.incentivo_valor ELSE zoo_operacao_abate.incentivo_valor END,']);

-- 3. o bruto da entrega desconta o incentivo (o menor entre o incentivo gravado e o bônus precoce em R$); o incentivo sai à parte
SELECT pg_temp._patch('public._oc_cc_valor_entrega_do_lote(uuid)'::regprocedure, '34795a6c1af1fcc64f6285117a23e922',
  ARRAY[
    E'SELECT a.valor_liquido, a.funrural_valor, a.funrural_fonte, a.senar_valor, a.senar_fonte INTO v_ab',
    E'RETURN jsonb_build_object(''bruto'', v_ab.valor_liquido + coalesce(v_ab.funrural_valor, 0) + coalesce(v_ab.senar_valor, 0),',
    E'''senar'', coalesce(v_ab.senar_valor, 0), ''qtd'', v_l.qtd_negociada);'],
  ARRAY[
    E'SELECT a.valor_liquido, a.funrural_valor, a.funrural_fonte, a.senar_valor, a.senar_fonte,\n'
    || E'           -- IMPORTAR-ABATE-LOTES-01 (118960): o incentivo do acerto (dentro do bônus precoce em R$) vai à sua conta\n'
    || E'           CASE WHEN coalesce(a.bonus_precoce_fonte, ''reais'') = ''reais'' THEN least(coalesce(a.incentivo_valor, 0), coalesce(a.bonus_precoce_valor, 0)) ELSE 0 END AS incentivo\n'
    || E'      INTO v_ab',
    E'RETURN jsonb_build_object(''bruto'', v_ab.valor_liquido + coalesce(v_ab.funrural_valor, 0) + coalesce(v_ab.senar_valor, 0) - v_ab.incentivo,',
    E'''senar'', coalesce(v_ab.senar_valor, 0), ''incentivo'', v_ab.incentivo, ''qtd'', v_l.qtd_negociada);']);

-- 4. o escritor do INCENTIVO: o MESMO da dedução (o corpo vivo, copiado), com a conta 233f6353…, natureza 'acrescimo', sinal +, só 'incentivo'.
--    A chave segue 'deducao:<saída>:incentivo' (a conta corrente já a mostra junto das retenções, com o sinal da natureza — item 6).
DO $w$
DECLARE v text := pg_get_functiondef('public._oc_cc_deducao_sincronizar(uuid,uuid,uuid,text,numeric,date,uuid,text,uuid)'::regprocedure);
  a text[]; b text[]; i int;
BEGIN
  IF md5(v) <> 'aea2dbf7b9b91cc16e47325935d622fe' THEN RAISE EXCEPTION '118960: o corpo de _oc_cc_deducao_sincronizar mudou (md5 %)', md5(v); END IF;
  a := ARRAY[
    E'FUNCTION public._oc_cc_deducao_sincronizar(',
    E'IF p_componente IS NULL OR p_componente NOT IN (''funrural'', ''senar'') THEN\n    RAISE EXCEPTION ''Deducao do abate: componente % nao previsto'', p_componente USING ERRCODE = ''P0001''; END IF;',
    E'v_motivo constant text := ''deducao do abate deixou de existir (OC-CC-ABATE-01)'';',
    E'v_desc := CASE p_componente WHEN ''senar'' THEN ''SENAR retido · '' ELSE ''Funrural retido · '' END || p_descricao_entrega;',
    E'WHERE pc.cliente_id IS NULL AND pc.ativo AND pc.tipo_operacao = ''2-Saídas''\n       AND pc.subcentro = ''Impostos e Despesas de Abates e Vendas'';',
    E'RAISE EXCEPTION ''Conta da deducao do abate (Impostos e Despesas de Abates e Vendas) ausente do plano'' USING ERRCODE = ''P0001''; END IF;',
    E'v_op.cliente_id, coalesce(p_fazenda_id, v_op.fazenda_id), p_valor, ''-1'', v_pc.tipo_operacao,',
    E'''operacao_comercial'', ''oc:deducao:'' || p_componente,',
    E'AND pt.natureza = ''deducao''',
    E'p_operacao_id, ''explicacao'', ''deducao'', p_componente, v_seq, v_seq, p_valor, p_data,'];
  b := ARRAY[
    E'FUNCTION public._oc_cc_incentivo_sincronizar(',
    E'IF p_componente IS DISTINCT FROM ''incentivo'' THEN\n    RAISE EXCEPTION ''Incentivo do abate: componente % nao previsto'', p_componente USING ERRCODE = ''P0001''; END IF;',
    E'v_motivo constant text := ''incentivo do acerto deixou de existir (IMPORTAR-ABATE-LOTES-01)'';',
    E'v_desc := ''Incentivo do acerto · '' || p_descricao_entrega;',
    E'WHERE pc.id = ''233f6353-f382-4b02-88ed-1e7e211627ed'' AND pc.ativo AND pc.tipo_operacao = ''1-Entradas'';',
    E'RAISE EXCEPTION ''Conta do incentivo do abate (Outras Receitas Pecuária) ausente do plano'' USING ERRCODE = ''P0001''; END IF;',
    E'v_op.cliente_id, coalesce(p_fazenda_id, v_op.fazenda_id), p_valor, ''1'', v_pc.tipo_operacao,',
    E'''operacao_comercial'', ''oc:acrescimo:'' || p_componente,',
    E'AND pt.natureza = ''acrescimo''',
    E'p_operacao_id, ''explicacao'', ''acrescimo'', p_componente, v_seq, v_seq, p_valor, p_data,'];
  FOR i IN 1 .. array_length(a, 1) LOOP
    IF (length(v) - length(replace(v, a[i], ''))) / length(a[i]) <> 1 THEN
      RAISE EXCEPTION '118960: no escritor, a âncora % não casa exatamente 1 vez', i; END IF;
    v := replace(v, a[i], b[i]);
  END LOOP;
  v := replace(v, '''tipo'', ''deducao''', '''tipo'', ''acrescimo''');
  EXECUTE v;
END $w$;
REVOKE ALL ON FUNCTION public._oc_cc_incentivo_sincronizar(uuid,uuid,uuid,text,numeric,date,uuid,text,uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public._oc_cc_incentivo_sincronizar(uuid,uuid,uuid,text,numeric,date,uuid,text,uuid) TO service_role;

-- 5. a sincronização das entregas: o incentivo do lote com os MESMOS pesos das retenções; a saída POR FAIXA vai à conta da categoria dela
SELECT pg_temp._patch('public.oc_sincronizar_entregas(uuid,integer,boolean)'::regprocedure, '9a4c2051b9b67c5c2cfcd5d241691916',
  ARRAY[
    E'    v_d := public._oc_cc_deducao_sincronizar(p_operacao_id, r.entrega_movimentacao_id, NULL, ''senar'', 0, NULL, NULL, NULL, v_actor);\n    IF v_d IS NOT NULL THEN v_canceladas := v_canceladas || (v_d - ''acao''); END IF;\n  END LOOP;',
    E'l.fazenda_id, lo.categoria_negociada AS categoria, lo.ordem, lo.qtd_negociada,',
    E'coalesce((ve.v->>''senar'')::numeric, 0) AS senar_lote,',
    E'ELSE round(s.senar_lote * s.cab / nullif(s.qtd_negociada, 0), 2) END AS ded_senar\n',
    E'public._oc_sigla_categoria(r.categoria)),\n               v_actor);\n      IF v_d->>''acao'' = ''criada'' THEN v_criadas := v_criadas || (v_d - ''acao'');\n      ELSIF v_d->>''acao'' = ''atualizada'' THEN v_atualizadas := v_atualizadas || (v_d - ''acao'');\n      ELSIF v_d->>''acao'' = ''cancelada'' THEN v_canceladas := v_canceladas || (v_d - ''acao'');\n      END IF;\n    END IF;\n  END LOOP;'],
  ARRAY[
    E'    v_d := public._oc_cc_deducao_sincronizar(p_operacao_id, r.entrega_movimentacao_id, NULL, ''senar'', 0, NULL, NULL, NULL, v_actor);\n    IF v_d IS NOT NULL THEN v_canceladas := v_canceladas || (v_d - ''acao''); END IF;\n'
    || E'    -- IMPORTAR-ABATE-LOTES-01 (118960): e o incentivo\n'
    || E'    v_d := public._oc_cc_incentivo_sincronizar(p_operacao_id, r.entrega_movimentacao_id, NULL, ''incentivo'', 0, NULL, NULL, NULL, v_actor);\n    IF v_d IS NOT NULL THEN v_canceladas := v_canceladas || (v_d - ''acao''); END IF;\n  END LOOP;',
    E'l.fazenda_id,\n'
    || E'              -- IMPORTAR-ABATE-LOTES-01 (118960): a saída POR FAIXA (lote misto) vai à conta da categoria DELA; as outras, a do lote (como antes)\n'
    || E'              CASE WHEN l.observacao LIKE ''Faixa do acerto:%'' THEN coalesce(l.categoria, lo.categoria_negociada) ELSE lo.categoria_negociada END AS categoria,\n'
    || E'              lo.ordem, lo.qtd_negociada,',
    E'coalesce((ve.v->>''senar'')::numeric, 0) AS senar_lote, coalesce((ve.v->>''incentivo'')::numeric, 0) AS incentivo_lote,',
    E'ELSE round(s.senar_lote * s.cab / nullif(s.qtd_negociada, 0), 2) END AS ded_senar,\n'
    || E'         -- IMPORTAR-ABATE-LOTES-01 (118960): o incentivo do lote, com os MESMOS pesos e o mesmo resíduo\n'
    || E'         CASE WHEN coalesce(s.incentivo_lote, 0) <= 0 THEN 0\n'
    || E'              WHEN s.cab_lote = s.qtd_negociada\n'
    || E'              THEN CASE WHEN s.rk_kg = 1\n'
    || E'                        THEN s.incentivo_lote - coalesce((SELECT sum(round(s2.incentivo_lote * s2.kg / s2.kg_lote, 2))\n'
    || E'                                                            FROM s s2 WHERE s2.lote_id = s.lote_id AND s2.rk_kg > 1), 0)\n'
    || E'                        ELSE round(s.incentivo_lote * s.kg / nullif(s.kg_lote, 0), 2) END\n'
    || E'              ELSE round(s.incentivo_lote * s.cab / nullif(s.qtd_negociada, 0), 2) END AS acr_incentivo\n',
    E'public._oc_sigla_categoria(r.categoria)),\n               v_actor);\n      IF v_d->>''acao'' = ''criada'' THEN v_criadas := v_criadas || (v_d - ''acao'');\n      ELSIF v_d->>''acao'' = ''atualizada'' THEN v_atualizadas := v_atualizadas || (v_d - ''acao'');\n      ELSIF v_d->>''acao'' = ''cancelada'' THEN v_canceladas := v_canceladas || (v_d - ''acao'');\n      END IF;\n'
    || E'      -- IMPORTAR-ABATE-LOTES-01 (118960): o incentivo do acerto é a parte sem caixa de Outras Receitas Pecuária, filha da entrega\n'
    || E'      v_d := public._oc_cc_incentivo_sincronizar(p_operacao_id, r.movimentacao_id, r.lote_id, ''incentivo'', coalesce(r.acr_incentivo, 0), r.data,\n'
    || E'               coalesce(r.fazenda_id, v_op.fazenda_id),\n'
    || E'               format(''%s %s %s'', public._oc_cc_verbo(v_op.tipo_operacao), lpad(r.cab::text, greatest(3, length(r.cab::text)), ''0''), public._oc_sigla_categoria(r.categoria)),\n'
    || E'               v_actor);\n'
    || E'      IF v_d->>''acao'' = ''criada'' THEN v_criadas := v_criadas || (v_d - ''acao'');\n      ELSIF v_d->>''acao'' = ''atualizada'' THEN v_atualizadas := v_atualizadas || (v_d - ''acao'');\n      ELSIF v_d->>''acao'' = ''cancelada'' THEN v_canceladas := v_canceladas || (v_d - ''acao'');\n      END IF;\n    END IF;\n  END LOOP;']);

-- 6. a conta corrente: a parte do incentivo (natureza 'acrescimo') AUMENTA o que falta receber (como a entrega); não entra no "deduzido"
SELECT pg_temp._patch('public.oc_conta_corrente(uuid)'::regprocedure, '3230fb86fd544ab22639c4558beb8ded',
  ARRAY[
    E'v.f_desc, v.f_plano, NULL, round(v.f_valor, 2), NULL, ''sem_caixa'', true, round(v.f_valor, 2), 0, 0, NULL',
    E'coalesce(sum(mov_entrega) FILTER (WHERE tipo = ''deducao''), 0) AS deduzido,'],
  ARRAY[
    E'-- IMPORTAR-ABATE-LOTES-01 (118960): o incentivo (natureza acrescimo) entra com o sinal da entrega\n'
    || E'           v.f_desc, v.f_plano, NULL, round(v.f_valor, 2) * CASE WHEN v.natureza = ''acrescimo'' THEN -1 ELSE 1 END, NULL, ''sem_caixa'', true,\n'
    || E'           round(v.f_valor, 2) * CASE WHEN v.natureza = ''acrescimo'' THEN -1 ELSE 1 END, 0, 0, NULL',
    E'coalesce(sum(mov_entrega) FILTER (WHERE tipo = ''deducao'' AND subtipo IS DISTINCT FROM ''incentivo''), 0) AS deduzido,']);

-- 7. o importar: o incentivo do acerto vai também em `incentivo_valor`; o lote de faixas de categorias diferentes baixa POR FAIXA
SELECT pg_temp._patch('public.oc_importar_abate(uuid,jsonb,boolean)'::regprocedure, '836f3d5962daa666f1d5dd19ccd2a471',
  ARRAY[
    E'v_lote uuid; v_lado numeric;',
    E'THEN jsonb_build_object(''bonus_precoce_valor'', (l->>''incentivo'')::numeric, ''bonus_precoce_fonte'', ''reais'') ELSE ''{}''::jsonb END);',
    E'      r := public.oc_registrar_movimentacao(v_op, p_cliente_id, v_lote, v_data, coalesce(nullif(btrim(l->>''categoria''), ''''), v_cat), (l->>''cab'')::int, coalesce(nullif(l->>''peso_vivo_kg'', '''')::numeric, v_pv), NULL, NULL);  -- 117535: a categoria do lote\n'],
  ARRAY[
    E'v_lote uuid; v_lado numeric; v_fx jsonb; v_catl text;',
    E'THEN jsonb_build_object(''bonus_precoce_valor'', (l->>''incentivo'')::numeric, ''bonus_precoce_fonte'', ''reais'',\n'
    || E'                                            ''incentivo_valor'', (l->>''incentivo'')::numeric) ELSE ''{}''::jsonb END);  -- 118960 (D4 a'')',
    E'      v_catl := coalesce(nullif(btrim(l->>''categoria''), ''''), v_cat);\n'
    || E'      -- 118960 (D1 a): o lote com faixas de categorias diferentes baixa POR FAIXA (a categoria do documento; sem ela, a do lote)\n'
    || E'      IF jsonb_typeof(l->''faixas'') = ''array'' AND jsonb_array_length(l->''faixas'') > 1\n'
    || E'         AND EXISTS (SELECT 1 FROM jsonb_array_elements(l->''faixas'') f WHERE coalesce(nullif(btrim(f->>''categoria''), ''''), v_catl) <> v_catl) THEN\n'
    || E'        IF (SELECT sum((f->>''cab'')::int) FROM jsonb_array_elements(l->''faixas'') f) IS DISTINCT FROM (l->>''cab'')::int THEN\n'
    || E'          RAISE EXCEPTION ''Importar o abate: as faixas do lote % não somam as cabeças dele'', l->>''ordem'' USING ERRCODE = ''P0001''; END IF;\n'
    || E'        IF EXISTS (SELECT 1 FROM jsonb_array_elements(l->''faixas'') f WHERE coalesce(nullif(btrim(f->>''categoria''), ''''), v_catl)\n'
    || E'                     NOT IN (''mamotes_m'', ''desmama_m'', ''garrotes'', ''bois'', ''touros'', ''mamotes_f'', ''desmama_f'', ''novilhas'', ''vacas'')) THEN\n'
    || E'          RAISE EXCEPTION ''Importar o abate: categoria de faixa desconhecida no lote %'', l->>''ordem'' USING ERRCODE = ''P0001''; END IF;\n'
    || E'        FOR v_fx IN SELECT f FROM jsonb_array_elements(l->''faixas'') f LOOP\n'
    || E'          r := public.oc_registrar_movimentacao(v_op, p_cliente_id, v_lote, v_data, coalesce(nullif(btrim(v_fx->>''categoria''), ''''), v_catl), (v_fx->>''cab'')::int,\n'
    || E'                 coalesce(nullif(l->>''peso_vivo_kg'', '''')::numeric, v_pv), NULL, left(''Faixa do acerto: '' || coalesce(v_fx->>''descricao'', ''—''), 200));\n'
    || E'        END LOOP;\n'
    || E'      ELSE\n'
    || E'      r := public.oc_registrar_movimentacao(v_op, p_cliente_id, v_lote, v_data, coalesce(nullif(btrim(l->>''categoria''), ''''), v_cat), (l->>''cab'')::int, coalesce(nullif(l->>''peso_vivo_kg'', '''')::numeric, v_pv), NULL, NULL);  -- 117535: a categoria do lote\n'
    || E'      END IF;\n']);
