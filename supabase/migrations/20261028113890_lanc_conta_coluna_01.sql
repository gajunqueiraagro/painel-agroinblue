-- LANC-CONTA-COLUNA-01 (Gabriel 04/12 17:00; mock aprovado 05/12, D1–D3) — o filtro "Conta" e a ordem por Conta da lista de Lançamentos pela
-- CONTA DO LANÇAMENTO, a mesma regra da coluna (contasExibidasDoLancamento / a coluna gerada conta_efetiva_id):
--   (D2) o filtro de conta (conta_bancaria_id da tela, agora rotulado "Conta") casa a conta EFETIVA (a entrada pelo destino) e, na
--        transferência, também a ponta de destino. Antes casava só conta_bancaria_id: a ENTRADA (conta no destino) nunca aparecia.
--        O filtro "Conta destino" e o par origem+destino da transferência ficam como estão.
--   a ORDEM por "conta" usa a conta efetiva (a entrada pelo destino) — antes ordenava a entrada como "sem conta".
-- PATCH GUARDADO POR MD5 (corpo de 40 KB; nada redigitado): cada âncora casa o número de vezes esperado, senão aborta sem gravar.
do $patch$
declare
  d text; n int;
  e constant text := '(case when g.tipo_operacao like ''1-%'' then coalesce(g.conta_destino_id, g.conta_bancaria_id) else g.conta_bancaria_id end)';
begin
  d := pg_get_functiondef('public.fn_fin_v2_lista_pagina'::regproc);
  if md5(d) <> '1295a0a7887ed1547386f34322d3f89f' then
    raise exception 'fn_fin_v2_lista_pagina mudou (md5 %): refazer o patch', md5(d);
  end if;
  -- F1 o filtro de conta pela conta do lançamento (+ o destino na transferência)
  select count(*) into n from regexp_matches(d, 'else \(v_corigs is null or l\.conta_bancaria_id = any \(v_corigs\)\) and \(v_cdests is null or l\.conta_destino_id = any \(v_cdests\)\)', 'g');
  if n <> 1 then raise exception 'F1 casou % vezes', n; end if;
  d := replace(d, 'else (v_corigs is null or l.conta_bancaria_id = any (v_corigs)) and (v_cdests is null or l.conta_destino_id = any (v_cdests))',
    'else (v_corigs is null or l.conta_efetiva_id = any (v_corigs) or (l.tipo_operacao = ''3-Transferências'' and l.conta_destino_id = any (v_corigs)))'
    || ' and (v_cdests is null or l.conta_destino_id = any (v_cdests))');
  -- F2 o filtro de conta (origem) deixou de ser direcional: ele é a conta DO LANÇAMENTO (a entrada pelo destino), não "só saídas e transferências"
  --    (a mesma mudança na tela: o filtro em memória do FinanceiroV2Tab). O direcional do filtro "Conta destino" fica.
  select count(*) into n from regexp_matches(d, E'\n       and \\(not \\(v_corigs is not null and v_cdests is null\\)\n            or \\(case when l\\.sinal similar to ''-\\?\\[0-9\\]\\+'' then l\\.sinal::int else 0 end\\) < 0 or btrim\\(coalesce\\(l\\.tipo_operacao, ''''\\)\\) = any \\(c_transf\\)\\)', 'g');
  if n <> 1 then raise exception 'F2 casou % vezes', n; end if;
  d := replace(d, E'\n       and (not (v_corigs is not null and v_cdests is null)\n            or (case when l.sinal similar to ''-?[0-9]+'' then l.sinal::int else 0 end) < 0 or btrim(coalesce(l.tipo_operacao, '''')) = any (c_transf))',
    E'\n       -- LANC-CONTA-COLUNA-01 (D2): o filtro de conta é a conta DO LANÇAMENTO (sem o "só saídas e transferências")');
  -- O1 a ordem por "conta" (o nome/apelido) pela conta efetiva — as 2 ocorrências (asc e desc)
  select count(*) into n from regexp_matches(d, 'when ''conta'' then case when v_contas_ordem is null then coalesce\(\(select coalesce\(nullif\(btrim\(cb\.apelido\), ''''\), cb\.nome_exibicao, cb\.nome_conta\) from public\.financeiro_contas_bancarias cb where cb\.id = g\.conta_bancaria_id\), ''''\) end', 'g');
  if n <> 2 then raise exception 'O1 casou % vezes (esperado 2)', n; end if;
  d := replace(d, 'when ''conta'' then case when v_contas_ordem is null then coalesce((select coalesce(nullif(btrim(cb.apelido), ''''), cb.nome_exibicao, cb.nome_conta) from public.financeiro_contas_bancarias cb where cb.id = g.conta_bancaria_id), '''') end',
    'when ''conta'' then case when v_contas_ordem is null then coalesce((select coalesce(nullif(btrim(cb.apelido), ''''), cb.nome_exibicao, cb.nome_conta) from public.financeiro_contas_bancarias cb where cb.id = ' || e || '), '''') end');
  -- O2 a ordem por "conta" na ordem das contas do cliente — as 2 ocorrências
  select count(*) into n from regexp_matches(d, 'when ''conta'' then coalesce\(array_position\(v_contas_ordem, g\.conta_bancaria_id\), 2147483647\)', 'g');
  if n <> 2 then raise exception 'O2 casou % vezes (esperado 2)', n; end if;
  d := replace(d, 'when ''conta'' then coalesce(array_position(v_contas_ordem, g.conta_bancaria_id), 2147483647)',
    'when ''conta'' then coalesce(array_position(v_contas_ordem, ' || e || '), 2147483647)');
  execute d;
end $patch$;
