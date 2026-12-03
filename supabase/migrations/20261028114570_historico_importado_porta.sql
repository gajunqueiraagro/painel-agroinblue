-- ITACOLOMI-HISTORICO-01 · F1+F2+F3 (Gabriel 01/12 09:28 "sim a tudo"; Chat 10:05: D1 uma conta "‹Banco› Virtual" igual ao molde da
-- RRCC/Raul · D2 subcentro antigo sem par BLOQUEIA o gravar · D3 PORTA NOVA mínima: prévia + sem duplicar + desfazer por lote · D4 rebanho à parte).
-- O histórico de um ex-cliente (planilha "Padrão AGROinBLUE antigo") entra como REALIZADO na conta virtual, origem 'historico_importado',
-- um lote por arquivo, NUNCA conciliado. FASE 0: ~/Downloads/relatorios/visao-20261201-0927-ITACOLOMI-HISTORICO-01-FASE0-ARQUIVOS.md.
--
-- F1 · `financeiro_lancamentos_v2.id_externo` + índice ÚNICO entre os VIVOS do cliente. O id vem da tela = arquivo + nº da linha:
--      no arquivo real há 14 linhas idênticas que o próprio arquivo soma no saldo (são reais) — um hash dos campos perderia 14 lançamentos.
--      Reimportar o mesmo arquivo pula o que já está vivo; o lote desfeito libera os ids (o índice não vê o cancelado).
-- F2 · `fn_importar_historico(cliente, conta, arquivo, depara, linhas, simular)` — a PORTA ÚNICA. `p_simular` = a prévia: tudo roda,
--      linha a linha (cada recusa dos gatilhos de sempre vira uma pendência com o nº da linha, não um erro só), e é desfeito (PESIM).
--      Com qualquer pendência NADA é gravado, nem com p_simular = false (D2). Devolve os totais por mês e a conferência do saldo
--      contra os saldos do próprio arquivo (o saldo DECLARADO não é gravado aqui: fica para a F2b, com a regra da tabela de saldos).
--      O DE-PARA confirmado na tela vira apelido (`financeiro_subcentro_aliases`, origem 'importacao' — a do check `origem_valida` —, a observação diz o lote): global quando pedido
--      (só o admin grava global: `tenant_ok(null)`), senão do cliente.
-- F3 · `fn_desfazer_historico(lote, motivo, simular)` — cancela (suave, com motivo) os vivos do lote; o que foi conciliado ou tem
--      vínculo com o extrato FICA, e a prévia diz quantos saem e quantos ficam. Fornecedores criados pelo lote ficam (cadastro).
-- ⚠ NENHUMA REGRA NOVA NO LANÇAMENTO: a gravação é o INSERT de sempre — classificação pelo plano, safra pela competência, ano_mes,
--   regra de fazenda da conta, conta inativa, LCDPR entregue, leitura que não grava: tudo pelos gatilhos que já existem.
-- ⚠ FUNÇÕES NOVAS NASCEM FECHADAS: INVOKER (a RLS confere o tenant em cada INSERT/UPDATE), sem PUBLIC/anon; só authenticated.

-- ───────────────────────────── F1 ─────────────────────────────
ALTER TABLE public.financeiro_lancamentos_v2 ADD COLUMN IF NOT EXISTS id_externo text;
COMMENT ON COLUMN public.financeiro_lancamentos_v2.id_externo IS
  'ITACOLOMI-HISTORICO-01: identidade da linha de origem num arquivo importado (arquivo + nº da linha). Única entre os vivos do cliente.';
CREATE UNIQUE INDEX IF NOT EXISTS uniq_lanc_id_externo_vivo
  ON public.financeiro_lancamentos_v2 (cliente_id, id_externo)
  WHERE id_externo IS NOT NULL AND cancelado IS NOT TRUE;

-- ───────────────────────────── F2 ─────────────────────────────
CREATE OR REPLACE FUNCTION public.fn_importar_historico(
  p_cliente uuid, p_conta uuid, p_arquivo jsonb, p_depara jsonb, p_linhas jsonb, p_simular boolean DEFAULT true)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE
  c_formato  constant text := 'HISTORICO_PADRAO_ANTIGO';
  c_origem   constant text := 'importacao';   -- o check `origem_valida` da tabela de apelidos; a observação diz o lote
  v_conta    record;
  v_global   boolean := coalesce((p_arquivo->>'depara_global')::boolean, false);
  v_ini      numeric := round(coalesce((p_arquivo->>'saldo_inicial')::numeric, 0), 2);
  v_lote     uuid;
  v_pend     jsonb := '[]'::jsonb;
  v_meses    jsonb;
  v_resumo   jsonb;
  v_ret      jsonb;
  v_n        int;
  v_prontas  int;
  r          record;
BEGIN
  IF p_cliente IS NULL OR p_conta IS NULL OR p_linhas IS NULL OR jsonb_typeof(p_linhas) <> 'array' OR jsonb_array_length(p_linhas) = 0 THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Informe o cliente, a conta e as linhas do arquivo. Nada foi gravado.';
  END IF;
  IF coalesce(btrim(p_arquivo->>'nome'), '') = '' THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Informe o nome do arquivo (é o nome do lote). Nada foi gravado.';
  END IF;
  SELECT c.id, coalesce(nullif(btrim(c.nome_exibicao), ''), c.nome_conta) AS nome INTO v_conta
    FROM public.financeiro_contas_bancarias c WHERE c.id = p_conta AND c.cliente_id = p_cliente;
  IF v_conta.id IS NULL THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'A conta não é deste cliente (ou você não tem acesso a ele). Nada foi gravado.';
  END IF;

  /* as linhas do arquivo, como a tela leu (valor ao centavo: o arquivo antigo soma frações de centavo de fórmulas) */
  CREATE TEMP TABLE IF NOT EXISTS pg_temp.hist_linhas (
    ord int, id_externo text, pg date, comp date, valor numeric, classe text, descricao text, forn text, forn_norm text,
    faz_cod text, faz_id uuid, sub text, plano_id uuid, plano_tipo text, ndoc text, obs text, ja boolean, motivo text) ON COMMIT DROP;
  TRUNCATE pg_temp.hist_linhas;
  INSERT INTO pg_temp.hist_linhas (ord, id_externo, pg, comp, valor, classe, descricao, forn, faz_cod, sub, ndoc, obs)
  SELECT x.ord::int, nullif(btrim(x.l->>'id_externo'), ''),
         (x.l->>'data_pagamento')::date, coalesce((x.l->>'data_competencia')::date, (x.l->>'data_pagamento')::date),
         round((x.l->>'valor')::numeric, 2), btrim(x.l->>'classe'), nullif(btrim(x.l->>'descricao'), ''),
         nullif(btrim(x.l->>'fornecedor'), ''), upper(nullif(btrim(x.l->>'fazenda'), '')), nullif(btrim(x.l->>'subcentro'), ''),
         nullif(btrim(x.l->>'numero_documento'), ''), nullif(btrim(x.l->>'observacao'), '')
    FROM jsonb_array_elements(p_linhas) WITH ORDINALITY AS x(l, ord);

  UPDATE pg_temp.hist_linhas SET forn_norm = upper(btrim(regexp_replace(
    regexp_replace(public.unaccent(forn), '[^A-Za-z0-9 ]', ' ', 'g'), '\s+', ' ', 'g'))) WHERE forn IS NOT NULL;
  UPDATE pg_temp.hist_linhas h SET faz_id = f.id
    FROM public.fazendas f WHERE f.cliente_id = p_cliente AND upper(btrim(f.codigo_importacao)) = h.faz_cod;
  /* o subcentro antigo → o plano: 1º o DE-PARA confirmado agora na tela; depois o apelido do cliente; depois o global */
  UPDATE pg_temp.hist_linhas h SET plano_id = coalesce(
      (SELECT (d->>'plano_conta_id')::uuid FROM jsonb_array_elements(coalesce(p_depara, '[]'::jsonb)) d
        WHERE lower(btrim(d->>'texto')) = lower(h.sub) LIMIT 1),
      (SELECT a.plano_conta_id FROM public.financeiro_subcentro_aliases a
        WHERE a.ativo AND a.origem = c_origem AND a.cliente_id = p_cliente AND lower(btrim(a.alias_text)) = lower(h.sub) LIMIT 1),
      (SELECT a.plano_conta_id FROM public.financeiro_subcentro_aliases a
        WHERE a.ativo AND a.origem = c_origem AND a.cliente_id IS NULL AND lower(btrim(a.alias_text)) = lower(h.sub) LIMIT 1))
   WHERE h.sub IS NOT NULL;
  UPDATE pg_temp.hist_linhas h SET plano_tipo = p.tipo_operacao
    FROM public.financeiro_plano_contas p
   WHERE p.id = h.plano_id AND p.ativo AND (p.cliente_id IS NULL OR p.cliente_id = p_cliente);
  UPDATE pg_temp.hist_linhas h SET ja = EXISTS (SELECT 1 FROM public.financeiro_lancamentos_v2 l
    WHERE l.cliente_id = p_cliente AND l.id_externo = h.id_externo AND l.cancelado IS NOT TRUE)
   WHERE h.ord IS NOT NULL;   -- pg_safeupdate: todo UPDATE com WHERE, inclusive na temporária

  /* as pendências da leitura (D2: qualquer uma bloqueia o gravar) — a primeira de cada linha */
  UPDATE pg_temp.hist_linhas h SET motivo = CASE
      WHEN h.id_externo IS NULL THEN 'linha sem identificação (arquivo + nº da linha)'
      WHEN (SELECT count(*) FROM pg_temp.hist_linhas o WHERE o.id_externo = h.id_externo) > 1 THEN 'identificação repetida no arquivo'
      WHEN h.pg IS NULL THEN 'sem data de pagamento'
      WHEN h.valor IS NULL OR h.valor <= 0 THEN 'valor vazio, zero ou negativo (o sinal vem da classe)'
      WHEN h.classe NOT IN ('1', '2') THEN 'classe não é 1-Entradas nem 2-Saídas'
      WHEN h.faz_id IS NULL THEN format('fazenda "%s" não casou com o código de nenhuma fazenda', coalesce(h.faz_cod, '—'))
      WHEN h.sub IS NULL THEN 'sem subcentro'
      WHEN h.plano_id IS NULL THEN format('subcentro "%s" sem par no DE-PARA', h.sub)
      WHEN h.plano_tipo IS NULL THEN format('o par do subcentro "%s" não é uma conta ativa do plano', h.sub)
      WHEN left(h.plano_tipo, 1) <> h.classe THEN format('o par do subcentro "%s" é de %s, a linha é de %s', h.sub, h.plano_tipo,
                                                        CASE h.classe WHEN '1' THEN 'entrada' ELSE 'saída' END)
    END
   WHERE NOT coalesce(h.ja, false);
  SELECT coalesce(jsonb_agg(jsonb_build_object('ordem', ord, 'id_externo', id_externo, 'motivo', motivo) ORDER BY ord), '[]'::jsonb)
    INTO v_pend FROM pg_temp.hist_linhas WHERE motivo IS NOT NULL;
  SELECT count(*) INTO v_prontas FROM pg_temp.hist_linhas WHERE NOT coalesce(ja, false) AND motivo IS NULL;

  BEGIN
    /* nada pendente e algo novo: grava (tudo já importado = nada a gravar, nem lote vazio) */
    IF jsonb_array_length(v_pend) = 0 AND v_prontas > 0 THEN
      INSERT INTO public.financeiro_importacoes_v2 (cliente_id, nome_arquivo, data_importacao, status, total_linhas, total_validas,
        total_com_erro, created_by, hash_arquivo, conta_bancaria_id, tipo_arquivo)
      SELECT p_cliente, btrim(p_arquivo->>'nome'), now(), 'processada', count(*), count(*) FILTER (WHERE NOT ja), 0, auth.uid(),
             nullif(btrim(p_arquivo->>'hash'), ''), p_conta, c_formato
        FROM pg_temp.hist_linhas
      RETURNING id INTO v_lote;

      /* o DE-PARA confirmado vira apelido (não sobrescreve um apelido que já existe) */
      INSERT INTO public.financeiro_subcentro_aliases (cliente_id, alias_text, plano_conta_id, origem, observacao, created_by)
      SELECT CASE WHEN v_global THEN NULL ELSE p_cliente END, btrim(d->>'texto'), (d->>'plano_conta_id')::uuid, c_origem,
             'DE-PARA do histórico importado · lote ' || v_lote, auth.uid()
        FROM jsonb_array_elements(coalesce(p_depara, '[]'::jsonb)) d
       WHERE coalesce(btrim(d->>'texto'), '') <> '' AND d->>'plano_conta_id' IS NOT NULL
      ON CONFLICT DO NOTHING;

      /* fornecedor: casa pelo nome normalizado (o mesmo do gatilho do cadastro) entre os ATIVOS do cliente; sem par = novo */
      INSERT INTO public.financeiro_fornecedores (cliente_id, nome)
      SELECT p_cliente, min(h.forn) FROM pg_temp.hist_linhas h
       WHERE NOT h.ja AND h.forn_norm IS NOT NULL AND h.forn_norm <> ''
         AND NOT EXISTS (SELECT 1 FROM public.financeiro_fornecedores f
                          WHERE f.cliente_id = p_cliente AND coalesce(f.ativo, true) AND f.nome_normalizado = h.forn_norm)
       GROUP BY h.forn_norm;
      GET DIAGNOSTICS v_n = ROW_COUNT;

      FOR r IN SELECT h.*, (SELECT f.id FROM public.financeiro_fornecedores f WHERE f.cliente_id = p_cliente AND coalesce(f.ativo, true)
                             AND f.nome_normalizado = h.forn_norm ORDER BY f.created_at LIMIT 1) AS fav
                 FROM pg_temp.hist_linhas h WHERE NOT h.ja ORDER BY h.ord LOOP
        BEGIN
          INSERT INTO public.financeiro_lancamentos_v2 (cliente_id, fazenda_id, data_pagamento, data_competencia, data_vencimento, valor,
            tipo_operacao, sinal, descricao, status_transacao, cenario, conta_bancaria_id, conta_destino_id, plano_conta_id, favorecido_id,
            origem_lancamento, lote_importacao_id, id_externo, numero_documento, observacao, created_by)
          VALUES (p_cliente, r.faz_id, r.pg, r.comp, r.pg, r.valor, r.plano_tipo, CASE r.classe WHEN '1' THEN '1' ELSE '-1' END,
            coalesce(r.descricao, r.sub), 'realizado', 'realizado',
            CASE WHEN r.classe = '2' THEN p_conta END, CASE WHEN r.classe = '1' THEN p_conta END,
            r.plano_id, r.fav, 'historico_importado', v_lote, r.id_externo, r.ndoc, r.obs, auth.uid());
        EXCEPTION WHEN unique_violation THEN
          v_pend := v_pend || jsonb_build_object('ordem', r.ord, 'id_externo', r.id_externo, 'motivo', 'já importada (outro lote vivo)');
        WHEN others THEN
          v_pend := v_pend || jsonb_build_object('ordem', r.ord, 'id_externo', r.id_externo, 'motivo', 'recusada: ' || sqlerrm);
        END;
      END LOOP;
    END IF;

    /* totais por mês (o que entraria) e a conferência contra os saldos do próprio arquivo */
    WITH m AS (
      SELECT to_char(h.pg, 'YYYY-MM') AS ano_mes, count(*) AS linhas,
             coalesce(sum(h.valor) FILTER (WHERE h.classe = '1'), 0) AS entradas, coalesce(sum(h.valor) FILTER (WHERE h.classe = '2'), 0) AS saidas
        FROM pg_temp.hist_linhas h WHERE NOT coalesce(h.ja, false) AND h.motivo IS NULL AND h.pg IS NOT NULL GROUP BY 1),
    a AS (
      SELECT m.*, v_ini + sum(m.entradas - m.saidas) OVER (ORDER BY m.ano_mes) AS saldo,
             (SELECT round((s->>'saldo_final')::numeric, 2) FROM jsonb_array_elements(coalesce(p_arquivo->'saldos', '[]'::jsonb)) s
               WHERE s->>'ano_mes' = m.ano_mes LIMIT 1) AS do_arquivo
        FROM m)
    SELECT coalesce(jsonb_agg(jsonb_build_object('ano_mes', ano_mes, 'linhas', linhas, 'entradas', entradas, 'saidas', saidas,
             'saldo', saldo, 'do_arquivo', do_arquivo, 'confere', CASE WHEN do_arquivo IS NULL THEN NULL ELSE saldo = do_arquivo END)
             ORDER BY ano_mes), '[]'::jsonb)
      INTO v_meses FROM a;

    SELECT jsonb_build_object('linhas', count(*), 'prontas', count(*) FILTER (WHERE NOT coalesce(ja, false) AND motivo IS NULL),
             'ja_importadas', count(*) FILTER (WHERE ja), 'entradas', coalesce(sum(valor) FILTER (WHERE classe = '1' AND NOT coalesce(ja, false) AND motivo IS NULL), 0),
             'saidas', coalesce(sum(valor) FILTER (WHERE classe = '2' AND NOT coalesce(ja, false) AND motivo IS NULL), 0),
             'sem_par_depara', (SELECT coalesce(jsonb_agg(DISTINCT s.sub), '[]'::jsonb) FROM pg_temp.hist_linhas s WHERE s.sub IS NOT NULL AND s.plano_id IS NULL),
             'fornecedores_novos', (SELECT count(DISTINCT n.forn_norm) FROM pg_temp.hist_linhas n
                                     WHERE NOT coalesce(n.ja, false) AND n.forn_norm IS NOT NULL AND n.forn_norm <> ''
                                       AND NOT EXISTS (SELECT 1 FROM public.financeiro_fornecedores f WHERE f.cliente_id = p_cliente
                                                        AND coalesce(f.ativo, true) AND f.nome_normalizado = n.forn_norm)))
      INTO v_resumo FROM pg_temp.hist_linhas;
    IF v_lote IS NOT NULL THEN v_resumo := v_resumo || jsonb_build_object('fornecedores_novos', v_n); END IF;

    v_ret := jsonb_build_object('ok', jsonb_array_length(v_pend) = 0, 'simulado', p_simular OR jsonb_array_length(v_pend) > 0,
      'lote_id', CASE WHEN p_simular OR jsonb_array_length(v_pend) > 0 THEN NULL ELSE v_lote END, 'conta', v_conta.nome,
      'resumo', v_resumo, 'meses', v_meses, 'pendencias', v_pend);
    /* prévia, ou alguma pendência (inclusive recusa de gatilho no meio): desfaz tudo e devolve o que seria */
    IF p_simular OR jsonb_array_length(v_pend) > 0 THEN RAISE EXCEPTION USING ERRCODE = 'PESIM', MESSAGE = v_ret::text; END IF;
  EXCEPTION WHEN sqlstate 'PESIM' THEN
    v_ret := sqlerrm::jsonb;
  END;
  RETURN v_ret;
END
$function$;

REVOKE ALL ON FUNCTION public.fn_importar_historico(uuid, uuid, jsonb, jsonb, jsonb, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_importar_historico(uuid, uuid, jsonb, jsonb, jsonb, boolean) TO authenticated, service_role;

-- ───────────────────────────── F3 ─────────────────────────────
CREATE OR REPLACE FUNCTION public.fn_desfazer_historico(p_lote uuid, p_motivo text, p_simular boolean DEFAULT true)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE
  v_l    record;
  v_sai  int;
  v_fica jsonb;
  v_ret  jsonb;
BEGIN
  IF coalesce(btrim(p_motivo), '') = '' THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Diga o motivo de desfazer o lote. Nada foi gravado.';
  END IF;
  SELECT i.id, i.cliente_id, i.nome_arquivo, i.cancelada_em INTO v_l
    FROM public.financeiro_importacoes_v2 i WHERE i.id = p_lote AND i.tipo_arquivo = 'HISTORICO_PADRAO_ANTIGO';
  IF v_l.id IS NULL THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Este não é um lote de histórico importado (ou você não tem acesso a ele). Nada foi gravado.';
  END IF;
  IF v_l.cancelada_em IS NOT NULL THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Este lote já foi desfeito. Nada foi gravado.';
  END IF;

  /* FICA: o conciliado e o que tem vínculo vivo com o extrato (desfazer o lote nunca desfaz conciliação) */
  SELECT coalesce(jsonb_agg(jsonb_build_object('lancamento_id', l.id, 'id_externo', l.id_externo,
           'motivo', CASE WHEN l.conciliado_em IS NOT NULL THEN 'conciliado' ELSE 'ligado a uma linha do extrato' END)), '[]'::jsonb)
    INTO v_fica
    FROM public.financeiro_lancamentos_v2 l
   WHERE l.lote_importacao_id = p_lote AND l.cancelado IS NOT TRUE
     AND (l.conciliado_em IS NOT NULL OR EXISTS (SELECT 1 FROM public.conciliacao_bancaria_itens c
                                                  WHERE c.lancamento_id = l.id AND c.desfeito_em IS NULL));
  BEGIN
    UPDATE public.financeiro_lancamentos_v2 l
       SET cancelado = true, cancelado_em = now(), cancelado_por = auth.uid(),
           cancelado_motivo = 'Desfazer lote do histórico importado: ' || btrim(p_motivo)
     WHERE l.lote_importacao_id = p_lote AND l.cancelado IS NOT TRUE
       AND l.conciliado_em IS NULL
       AND NOT EXISTS (SELECT 1 FROM public.conciliacao_bancaria_itens c WHERE c.lancamento_id = l.id AND c.desfeito_em IS NULL);
    GET DIAGNOSTICS v_sai = ROW_COUNT;
    UPDATE public.financeiro_importacoes_v2
       SET status = 'cancelada', cancelada_em = now(), cancelado_em = now(), cancelado_por = auth.uid(), cancelado_motivo = btrim(p_motivo)
     WHERE id = p_lote;
    v_ret := jsonb_build_object('ok', true, 'simulado', p_simular, 'lote_id', p_lote, 'arquivo', v_l.nome_arquivo,
      'saem', v_sai, 'ficam', jsonb_array_length(v_fica), 'ficam_quais', v_fica);
    IF p_simular THEN RAISE EXCEPTION USING ERRCODE = 'PESIM', MESSAGE = v_ret::text; END IF;
  EXCEPTION WHEN sqlstate 'PESIM' THEN
    v_ret := sqlerrm::jsonb;
  END;
  RETURN v_ret;
END
$function$;

REVOKE ALL ON FUNCTION public.fn_desfazer_historico(uuid, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_desfazer_historico(uuid, text, boolean) TO authenticated, service_role;
