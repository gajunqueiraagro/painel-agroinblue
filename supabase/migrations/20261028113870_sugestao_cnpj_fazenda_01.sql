-- SUGESTAO-CNPJ-FAZENDA-01 (Gabriel 04/12: D1–D4 sim; mock aprovado 15:42) — a FAZENDA DA NOTA entra antes do fornecedor sozinho.
-- (1) fn_conta_sugerida_historico ganha p_fazenda_id (default nulo: quem chama como hoje recebe o mesmo) e devolve `fazenda`
--     = as MESMAS contagens (irmãos, mesma janela: 12 m; vazia → 24) só nesta fazenda. A tela escolhe o degrau (fazenda claro → fornecedor).
-- (2) fn_itens_sugerir_conta: com a fazenda pela IE (v_faz), o degrau "fornecedor" faz o MESMO cálculo só nesta fazenda e, se claro
--     (≥ 3 e ≥ 80%), vale ("N× nesta fazenda"); senão o de hoje. O "mesmo produto" prefere o uso NESTA fazenda (o mais recente dela);
--     sem v_faz nada muda.
-- PATCH GUARDADO POR MD5 (corpo grande; nada redigitado): cada âncora casa o número de vezes esperado, senão aborta sem gravar.
do $patch$
declare
  d text; n int;
begin
  -- ── (1) fn_conta_sugerida_historico ─────────────────────────────────────────────────────────────────────────────────────────────
  d := pg_get_functiondef('public.fn_conta_sugerida_historico(uuid,uuid,integer)'::regprocedure);
  if md5(d) <> '46bb5a4c3c4abe0b672df37bfc3113c0' then
    raise exception 'fn_conta_sugerida_historico mudou (md5 %): refazer o patch', md5(d);
  end if;
  select count(*) into n from regexp_matches(d, 'p_meses integer DEFAULT 12\)', 'g'); if n <> 1 then raise exception 'H1 casou % vezes', n; end if;
  d := replace(d, 'p_meses integer DEFAULT 12)', 'p_meses integer DEFAULT 12, p_fazenda_id uuid DEFAULT NULL::uuid)');
  select count(*) into n from regexp_matches(d, 'v_irmaos uuid\[\]; v_forn jsonb;', 'g'); if n <> 1 then raise exception 'H2 casou % vezes', n; end if;
  d := replace(d, 'v_irmaos uuid[]; v_forn jsonb;', 'v_irmaos uuid[]; v_forn jsonb; v_faz jsonb;');
  select count(*) into n from regexp_matches(d, E'\n  with vivos as \\(', 'g'); if n <> 1 then raise exception 'H3 casou % vezes', n; end if;
  d := replace(d, E'\n  with vivos as (', E'\n'
    '  -- SUGESTAO-CNPJ-FAZENDA-01 (D1/D4): os MESMOS irmãos NESTA fazenda, na mesma janela; fazenda de outro cliente = nada\n'
    '  if p_fazenda_id is not null and cardinality(v_irmaos) > 0 then\n'
    '    select jsonb_build_object(''fazenda_id'', fz.id, ''nome'', fz.nome, ''contas'', coalesce((\n'
    '        select jsonb_agg(jsonb_build_object(''conta_id'', z.conta, ''n'', z.n, ''ultimo'', z.ultimo) order by z.n desc, z.ultimo desc)\n'
    '          from (select l.conta_bancaria_id conta, count(*) n, max(l.data_competencia) ultimo\n'
    '                  from public.financeiro_lancamentos_v2 l\n'
    '                 where l.cliente_id = p_cliente_id and l.cancelado is not true and l.tipo_operacao like ''2%''\n'
    '                   and l.conta_bancaria_id is not null and l.data_competencia >= v_desde and l.favorecido_id = any (v_irmaos)\n'
    '                   and l.fazenda_id = fz.id\n'
    '                 group by 1) z), ''[]''::jsonb))\n'
    '      into v_faz from public.fazendas fz where fz.id = p_fazenda_id and fz.cliente_id = p_cliente_id;\n'
    '  end if;\n\n'
    '  with vivos as (');
  select count(*) into n from regexp_matches(d, E'\n    ''fornecedor'', v_forn,', 'g'); if n <> 1 then raise exception 'H4 casou % vezes', n; end if;
  d := replace(d, E'\n    ''fornecedor'', v_forn,', E'\n    ''fornecedor'', v_forn,\n    ''fazenda'', v_faz,');
  drop function public.fn_conta_sugerida_historico(uuid, uuid, integer);
  execute d;
  revoke all on function public.fn_conta_sugerida_historico(uuid, uuid, integer, uuid) from public, anon;
  grant execute on function public.fn_conta_sugerida_historico(uuid, uuid, integer, uuid) to authenticated, service_role;

  -- ── (2) fn_itens_sugerir_conta ──────────────────────────────────────────────────────────────────────────────────────────────────
  d := pg_get_functiondef('public.fn_itens_sugerir_conta(uuid,text,text,date,jsonb,uuid,uuid)'::regprocedure);
  if md5(d) <> '62348f7b33fc08b7a053af4eb32a0a64' then
    raise exception 'fn_itens_sugerir_conta mudou (md5 %): refazer o patch', md5(d);
  end if;
  -- I1 a marca "veio da fazenda"
  select count(*) into n from regexp_matches(d, 'v_f_consistente boolean := false; v_forn_nome text;', 'g'); if n <> 1 then raise exception 'I1 casou % vezes', n; end if;
  d := replace(d, 'v_f_consistente boolean := false; v_forn_nome text;', 'v_f_consistente boolean := false; v_forn_nome text; v_f_faz boolean := false;'
    || ' v_z_plano uuid; v_z_data date; v_z_top int; v_z_total int;');
  -- I2 o degrau do fornecedor NESTA fazenda (o mesmo cálculo + l.fazenda_id = v_faz), antes do nome
  select count(*) into n from regexp_matches(d, E'\n    select f.nome into v_forn_nome from public.financeiro_fornecedores f where f.id = v_forn;', 'g');
  if n <> 1 then raise exception 'I2 casou % vezes', n; end if;
  d := replace(d, E'\n    select f.nome into v_forn_nome from public.financeiro_fornecedores f where f.id = v_forn;', E'\n'
    '    -- SUGESTAO-CNPJ-FAZENDA-01 (D1/D2): com a fazenda da nota, o MESMO cálculo só nesta fazenda vem primeiro quando é claro (≥ 3 e ≥ 80%)\n'
    '    if v_faz is not null then\n'
    '      with f as (\n'
    '        select l.plano_conta_id plano, l.data_competencia d,\n'
    '               row_number() over (order by l.data_competencia desc, l.created_at desc) rn\n'
    '          from public.financeiro_lancamentos_v2 l\n'
    '          join public.financeiro_plano_contas pc on pc.id = l.plano_conta_id and pc.ativo and pc.tipo_operacao = v_tipo\n'
    '                                                and (pc.cliente_id is null or pc.cliente_id = p_cliente_id)\n'
    '         where l.cliente_id = p_cliente_id and l.favorecido_id = v_forn and l.cancelado = false and l.tipo_operacao = v_tipo\n'
    '           and l.subcentro is not null and l.data_competencia is not null and l.fazenda_id = v_faz\n'
    '         order by l.data_competencia desc, l.created_at desc\n'
    '         limit 200),\n'
    '      u as (select max(d) ult from f),\n'
    '      c as (select f.plano, count(*) n, min(f.rn) primeira from f, u where f.d >= (u.ult - interval ''1 year'')::date group by f.plano)\n'
    '      select c.plano, u.ult, c.n, (select sum(c2.n) from c c2) into v_z_plano, v_z_data, v_z_top, v_z_total from c, u order by c.n desc, c.primeira limit 1;\n'
    '      if coalesce(v_z_total, 0) >= 3 and v_z_top::numeric / nullif(v_z_total, 0) >= 0.8 then\n'
    '        v_f_plano := v_z_plano; v_f_data := v_z_data; v_f_top := v_z_top; v_f_total := v_z_total; v_f_consistente := true; v_f_faz := true;\n'
    '        select pc.subcentro into v_f_sub from public.financeiro_plano_contas pc where pc.id = v_f_plano;\n'
    '      end if;\n'
    '    end if;\n'
    '    select f.nome into v_forn_nome from public.financeiro_fornecedores f where f.id = v_forn;');
  -- I3 o histórico por item leva a fazenda do lançamento
  select count(*) into n from regexp_matches(d, 'hn\.emissao, coalesce\(pp\.plano_conta_id, l\.plano_conta_id\) plano', 'g'); if n <> 1 then raise exception 'I3 casou % vezes', n; end if;
  d := replace(d, 'hn.emissao, coalesce(pp.plano_conta_id, l.plano_conta_id) plano', 'hn.emissao, coalesce(pp.plano_conta_id, l.plano_conta_id) plano, l.fazenda_id faz');
  -- I4 "mesmo produto" (código e descrição): os usos e o último NESTA fazenda
  select count(*) into n from regexp_matches(d, E'select it\\.n_item, h\\.plano, count\\(distinct h\\.nota_id\\) usos, max\\(h\\.emissao\\) ultima\n', 'g');
  if n <> 2 then raise exception 'I4 casou % vezes (esperado 2)', n; end if;
  d := replace(d, E'select it.n_item, h.plano, count(distinct h.nota_id) usos, max(h.emissao) ultima\n',
    E'select it.n_item, h.plano, count(distinct h.nota_id) usos, max(h.emissao) ultima,\n'
    '           count(distinct h.nota_id) filter (where h.faz = v_faz) usos_faz, max(h.emissao) filter (where h.faz = v_faz) ultima_faz\n');
  -- I5 a escolha do "mesmo produto": o mais recente NESTA fazenda primeiro (sem v_faz: como hoje)
  select count(*) into n from regexp_matches(d, 'count\(\*\) over \(partition by n_item\) contas\n      from a_cand order by n_item, ultima desc nulls last, usos desc, plano', 'g');
  if n <> 1 then raise exception 'I5 casou % vezes', n; end if;
  d := replace(d, E'count(*) over (partition by n_item) contas\n      from a_cand order by n_item, ultima desc nulls last, usos desc, plano',
    E'count(*) over (partition by n_item) contas, usos_faz\n      from a_cand order by n_item, ultima_faz desc nulls last, ultima desc nulls last, usos desc, plano');
  select count(*) into n from regexp_matches(d, 'a\.usos, a\.contas, a\.via, a\.ultima,', 'g'); if n <> 1 then raise exception 'I6 casou % vezes', n; end if;
  d := replace(d, 'a.usos, a.contas, a.via, a.ultima,', 'a.usos, a.contas, a.via, a.ultima, a.usos_faz,');
  -- I7 a origem curta
  select count(*) into n from regexp_matches(d, 'else ''DD/MM/YY'' end\)\n', 'g'); if n <> 1 then raise exception 'I7a casou % vezes', n; end if;
  d := replace(d, E'else ''DD/MM/YY'' end)\n', E'else ''DD/MM/YY'' end) || case when coalesce(r.usos_faz, 0) > 0 then '' · nesta fazenda'' else '''' end\n');
  select count(*) into n from regexp_matches(d, 'when ''fornecedor'' then case when v_f_consistente then ''fornecedor \(sempre nesta conta\)'' else ''último deste fornecedor'' end end,', 'g');
  if n <> 1 then raise exception 'I7b casou % vezes', n; end if;
  d := replace(d, 'when ''fornecedor'' then case when v_f_consistente then ''fornecedor (sempre nesta conta)'' else ''último deste fornecedor'' end end,',
    'when ''fornecedor'' then case when v_f_faz then v_f_top || ''× nesta fazenda'' when v_f_consistente then ''fornecedor (sempre nesta conta)'' else ''último deste fornecedor'' end end,');
  -- I8 o porquê (o CASE é simples — `case r.fonte when …`: a frase da fazenda vai num CASE dentro do 'fornecedor')
  select count(*) into n from regexp_matches(d, 'último lançamento \('' \|\| to_char\(v_f_data, ''DD/MM/YYYY''\) \|\| ''\)\.''', 'g'); if n <> 1 then raise exception 'I8a casou % vezes', n; end if;
  d := replace(d, 'último lançamento ('' || to_char(v_f_data, ''DD/MM/YYYY'') || '').''', 'último lançamento ('' || to_char(v_f_data, ''DD/MM/YYYY'') || '').'' end');
  select count(*) into n from regexp_matches(d, 'when ''fornecedor'' then ''Nenhum item conhecido: ', 'g'); if n <> 1 then raise exception 'I8b casou % vezes', n; end if;
  d := replace(d, 'when ''fornecedor'' then ''Nenhum item conhecido: ',
    'when ''fornecedor'' then case when v_f_faz then ''Este fornecedor nesta fazenda (pela IE da nota): '' || v_f_top || '' de '' || v_f_total
                            || '' lançamentos nesta conta nos 12 meses até o último ('' || to_char(v_f_data, ''DD/MM/YYYY'') || '').'' else ''Nenhum item conhecido: ');
  -- I9 a resposta diz se o degrau do fornecedor veio da fazenda
  select count(*) into n from regexp_matches(d, '''subcentro'', v_f_sub, ''ultimo'', v_f_data\)', 'g'); if n <> 1 then raise exception 'I9 casou % vezes', n; end if;
  d := replace(d, '''subcentro'', v_f_sub, ''ultimo'', v_f_data)', '''subcentro'', v_f_sub, ''ultimo'', v_f_data, ''na_fazenda'', v_f_faz, ''n'', v_f_top, ''total'', v_f_total)');
  execute d;
end $patch$;
