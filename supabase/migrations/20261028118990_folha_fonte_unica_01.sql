-- FOLHA-FONTE-UNICA-01 (Gabriel 28/11 06:31): UM dono dos documentos da folha — os documentos anexados aos LANÇAMENTOS do mês
-- (`financeiro_lancamento_documentos`, o que a Caixa anexa). A Folha do mês (`fn_folha_mes`) passa a LER dali, além do que já lia:
--  * Recibo ✓ da pessoa = o lançamento dela tem recibo da Folha (folha_documentos, com o valor, como hoje) OU documento vivo do lançamento
--    (recibo / holerite / comprovante). Sem valor lido = "a conferir" (nunca "confere" inventado).
--  * Guia INSS ✓ / FGTS ✓ = a guia da Folha (folha_guias, como hoje) OU documento vivo num lançamento de INSS / FGTS da competência.
--  * Espelho ✓ = o MESMO arquivo anexado a 2+ lançamentos da folha do mês (a folha analítica cobre várias pessoas). Antes: fixo "não chegou".
-- O resto da função fica BYTE A BYTE: o corpo novo nasce do corpo vivo por substituições conferidas (cada âncora casa 1 vez) e guardado
-- pelo md5 do corpo de hoje. Só leitura: nenhuma linha muda.
DO $patch$
DECLARE
  v_def text := pg_get_functiondef('public.fn_folha_mes(uuid,text,text)'::regprocedure);
  v_novo text;
  a text[]; b text[]; i int;
BEGIN
  IF md5(v_def) <> 'e4ca7ead3ca7716a31b91f43815376ac' THEN
    RAISE EXCEPTION 'FOLHA-FONTE-UNICA-01: o corpo de fn_folha_mes mudou desde o ensaio (md5 %); nada aplicado', md5(v_def);
  END IF;
  a := ARRAY[
    -- 1. o documento do lançamento, depois do recibo da Folha
    E'     order by d.lancamento_id, d.criado_em, d.id),\n',
    -- 2. a contagem do recibo por pessoa
    E'count(r.id) n_rec, count(r.id) filter (where r.recibo is null) n_rec_sem_valor,',
    -- 3. a lista dos recibos (o do lançamento abre no bucket da Caixa)
    E'coalesce(jsonb_agg(jsonb_build_object(''id'', r.id, ''nome'', r.nome, ''bucket'', ''folha-documentos'', ''storage_path'', r.storage_path,\n                     ''lancamento_id'', r.lancamento_id) order by r.nome) filter (where r.id is not null), ''[]''::jsonb) recibos\n      from l left join rd r on r.lancamento_id = l.id group by l.fid),',
    -- 4. a faixa: recibos
    E'                  from rd r),\n',
    -- 5. a faixa: espelho
    E'''espelho'', jsonb_build_object(''chegou'', false),',
    -- 6. a faixa: guia INSS
    E'jsonb_build_object(''chegou'', false)),\n      ''guia_fgts''',
    -- 7. a faixa: guia FGTS
    E'jsonb_build_object(''chegou'', false))),\n    -- o calend'
  ];
  b := ARRAY[
    E'     order by d.lancamento_id, d.criado_em, d.id),\n'
    || E'  -- FOLHA-FONTE-UNICA-01: o documento do LANÇAMENTO (o dono único; o que a Caixa anexa) também é o recibo da pessoa\n'
    || E'  fd as materialized (\n'
    || E'    select distinct on (d.lancamento_id) d.id, d.lancamento_id, d.nome, d.url storage_path\n'
    || E'      from financeiro_lancamento_documentos d\n'
    || E'     where d.cliente_id = p_cliente and not coalesce(d.cancelado, false) and d.especie in (''recibo'', ''holerite'', ''comprovante'')\n'
    || E'       and d.lancamento_id in (select id from l)\n'
    || E'     order by d.lancamento_id, d.uploaded_em, d.id),\n'
    || E'  -- e os documentos dos encargos da competência (a guia do INSS / do FGTS anexada ao lançamento dela)\n'
    || E'  enc as materialized (\n'
    || E'    select case when x.descricao ~* ''^\\s*inss'' then ''inss'' else ''fgts'' end qual, x.id lancamento_id, x.valor, x.data_vencimento\n'
    || E'      from financeiro_lancamentos_v2 x\n'
    || E'     where x.cliente_id = p_cliente and not coalesce(x.cancelado, false) and x.data_competencia >= v_ini and x.data_competencia < v_fim\n'
    || E'       and (x.descricao ~* ''^\\s*inss'' or x.descricao ~* ''^\\s*fgts'')\n'
    || E'       and exists (select 1 from financeiro_lancamento_documentos d where d.lancamento_id = x.id and not coalesce(d.cancelado, false))),\n',
    E'count(coalesce(r.id, fd.id)) n_rec, count(coalesce(r.id, fd.id)) filter (where r.recibo is null) n_rec_sem_valor,',
    E'coalesce(jsonb_agg(jsonb_build_object(''id'', coalesce(r.id, fd.id), ''nome'', coalesce(r.nome, fd.nome),\n'
    || E'                     ''bucket'', case when r.id is not null then ''folha-documentos'' else ''fin-documentos'' end, ''storage_path'', coalesce(r.storage_path, fd.storage_path),\n'
    || E'                     ''lancamento_id'', l.id) order by coalesce(r.nome, fd.nome)) filter (where coalesce(r.id, fd.id) is not null), ''[]''::jsonb) recibos\n'
    || E'      from l left join rd r on r.lancamento_id = l.id left join fd on fd.lancamento_id = l.id group by l.fid),',
    E'                  from (select rd.doc_nome, rd.doc_md5 from rd\n'
    || E'                        union all select null, null from fd where fd.lancamento_id not in (select rd.lancamento_id from rd)) r),\n',
    E'''espelho'', jsonb_build_object(''chegou'', exists (\n'
    || E'        select 1 from financeiro_lancamento_documentos d\n'
    || E'         where d.cliente_id = p_cliente and not coalesce(d.cancelado, false) and d.lancamento_id in (select id from l) and d.url is not null\n'
    || E'         group by d.url having count(distinct d.lancamento_id) >= 2)),',
    E'coalesce((select jsonb_build_object(''chegou'', true, ''pelo_lancamento'', true, ''lancamento_id'', e.lancamento_id, ''valor'', e.valor,\n'
    || E'                             ''vencimento'', e.data_vencimento) from enc e where e.qual = ''inss'' order by e.data_vencimento limit 1),\n'
    || E'                 jsonb_build_object(''chegou'', false))),\n      ''guia_fgts''',
    E'coalesce((select jsonb_build_object(''chegou'', true, ''pelo_lancamento'', true, ''lancamento_id'', e.lancamento_id, ''valor'', e.valor,\n'
    || E'                             ''vencimento'', e.data_vencimento) from enc e where e.qual = ''fgts'' order by e.data_vencimento limit 1),\n'
    || E'                 jsonb_build_object(''chegou'', false)))),\n    -- o calend'
  ];
  v_novo := v_def;
  FOR i IN 1 .. array_length(a, 1) LOOP
    IF (length(v_novo) - length(replace(v_novo, a[i], ''))) / length(a[i]) <> 1 THEN
      RAISE EXCEPTION 'FOLHA-FONTE-UNICA-01: a âncora % não casa exatamente 1 vez; nada aplicado', i;
    END IF;
    v_novo := replace(v_novo, a[i], b[i]);
  END LOOP;
  EXECUTE v_novo;
END $patch$;
