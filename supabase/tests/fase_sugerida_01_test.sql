-- FASE-SUGERIDA-01 117600 — ensaio (rodado no proto 01/12, canal de escrita, nada ficou: "OK 117600: T1 produto · T2 fornecedor+subcentro (cria)
-- · T3 fornecedor · T4 sem histórico null · T5 outro cliente 42501 · print Coamo/casca: fornecedor → engorda (27/03/2026) · pior 378 ms").
-- Aplicar o arquivo da migration e depois, na MESMA transação, o bloco abaixo; termina em RAISE 'OK…'
-- (nada fica). Lê dado real do NJ como `authenticated` (a função só lê): as 3 bases, o "sem histórico", o outro cliente (42501), o caso do
-- print do Gabriel (Coamo · casca de soja) e o tempo.
do $$
declare
  c uuid; fav uuid; plano uuid; outro_plano uuid; fav_sem uuid; coamo uuid; it jsonb; r jsonb; t0 timestamptz; ms numeric := 0; m numeric;
  ok boolean := false; casca jsonb; rc jsonb; r2 jsonb; resumo text := '';
begin
  select id into c from clientes where nome = 'NJ Pecuária';
  -- um item de nota de um lançamento COM fase (base 'produto')
  select jsonb_build_array(jsonb_build_object('ncm', i.ncm, 'descricao', upper(i.descricao))) into it
    from financeiro_lancamentos_v2 l
    join financeiro_lancamento_documentos d on d.lancamento_id = l.id and d.chave_acesso is not null and d.cancelado is not true
    join nota_fiscal n on n.cliente_id = l.cliente_id and n.chave_acesso = d.chave_acesso
    join nota_fiscal_itens i on i.nota_id = n.id
   where l.cliente_id = c and l.cancelado is not true and nullif(l.fase, '') is not null and l.data_competencia >= current_date - interval '24 months'
     and i.ncm is not null
   order by l.data_competencia desc limit 1;
  -- fornecedor + subcentro COM fase (base 'fornecedor_subcentro'); um subcentro do MESMO fornecedor sem fase (base 'fornecedor')
  select l.favorecido_id, l.plano_conta_id into fav, plano from financeiro_lancamentos_v2 l
   where l.cliente_id = c and l.cancelado is not true and nullif(l.fase, '') is not null and l.favorecido_id is not null
     and l.data_competencia >= current_date - interval '24 months' order by l.data_competencia desc limit 1;
  select p.id into outro_plano from financeiro_plano_contas p
   where p.id <> plano and not exists (select 1 from financeiro_lancamentos_v2 x where x.cliente_id = c and x.favorecido_id = fav
     and x.plano_conta_id = p.id and nullif(x.fase, '') is not null) limit 1;
  -- um fornecedor com lançamentos e NENHUM com fase
  select l.favorecido_id into fav_sem from financeiro_lancamentos_v2 l where l.cliente_id = c and l.favorecido_id is not null and l.cancelado is not true
   group by 1 having count(*) filter (where nullif(l.fase, '') is not null) = 0 order by count(*) desc limit 1;
  select f.id into coamo from financeiro_fornecedores f join financeiro_lancamentos_v2 l on l.favorecido_id = f.id and l.cliente_id = c
   where f.nome ilike '%coamo%' group by 1 order by count(*) desc limit 1;
  select jsonb_build_array(jsonb_build_object('ncm', i.ncm, 'descricao', i.descricao)) into casca from nota_fiscal_itens i
   where i.cliente_id = c and i.descricao ilike '%casca%soja%' limit 1;

  perform set_config('request.jwt.claims', '{"sub":"7bd0b6ad-2527-4be1-af58-f2cc0c0edd8e","role":"authenticated"}', true);
  execute 'set local role authenticated';

  t0 := clock_timestamp(); r := fn_fase_sugerida(c, null, null, it); m := extract(epoch from clock_timestamp() - t0) * 1000; ms := greatest(ms, m);
  if it is null then resumo := resumo || 'T1 sem item com fase no NJ · ';
  elsif r->>'base' is distinct from 'produto' or r->>'fase' is null then raise exception 'FALHOU T1 produto: %', r; end if;
  -- o produto vence o fornecedor (mesmo com fornecedor/subcentro informados)
  if it is not null then
    r := fn_fase_sugerida(c, fav, plano, it);
    if r->>'base' is distinct from 'produto' then raise exception 'FALHOU T1b o produto devia vencer: %', r; end if;
  end if;
  t0 := clock_timestamp(); r := fn_fase_sugerida(c, fav, plano, '[]'); m := extract(epoch from clock_timestamp() - t0) * 1000; ms := greatest(ms, m);
  if r->>'base' is distinct from 'fornecedor_subcentro' or r->>'fase' is null then raise exception 'FALHOU T2 fornecedor+subcentro: %', r; end if;
  r2 := r;
  r := fn_fase_sugerida(c, fav, outro_plano, '[]');
  if r->>'base' is distinct from 'fornecedor' then raise exception 'FALHOU T3 fornecedor: %', r; end if;
  r := fn_fase_sugerida(c, fav_sem, plano, '[{"ncm":"00000000","descricao":"ITEM QUE NAO EXISTE"}]');
  if r is not null then raise exception 'FALHOU T4 sem histórico devia ser null: %', r; end if;
  if fn_fase_sugerida(c, null, null, null) is not null then raise exception 'FALHOU T4b nada informado'; end if;
  -- o caso do print (Coamo · casca de soja)
  t0 := clock_timestamp(); rc := fn_fase_sugerida(c, coamo, null, coalesce(casca, '[]')); m := extract(epoch from clock_timestamp() - t0) * 1000; ms := greatest(ms, m);

  perform set_config('request.jwt.claims', '{"sub":"9e07dfb1-27f1-4fd7-8f0e-605e4ed56e70","role":"authenticated"}', true);
  begin perform fn_fase_sugerida(c, fav, plano, '[]'); exception when sqlstate '42501' then ok := true; end;
  if not ok then raise exception 'FALHOU T5: outro cliente leu'; end if;

  raise exception 'OK 117600: % · T1 produto · T2 fornecedor+subcentro (%) · T3 fornecedor · T4 sem histórico null · T5 outro cliente 42501 · print Coamo/casca: % · pior % ms (nada fica)',
    resumo, r2->>'fase', coalesce(rc::text, 'null = Todas (rateia)'), round(ms);
end $$;
