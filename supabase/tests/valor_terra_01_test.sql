-- VALOR-TERRA-01 (lote 119610). Roda como postgres; termina em RAISE 'OK…'; nada fica no banco.
-- Fixture no cliente Teste (43f32d07) com valores INVENTADOS. Usuário = um admin real (as claims da transação).
do $t$
declare
  T uuid := '43f32d07-dba8-4670-900c-bf645440c04a'; ADM uuid; L uuid; fz uuid; r jsonb; ok boolean; bem uuid; n int; ano int;
begin
  select user_id into ADM from cliente_membros where perfil = 'admin_agroinblue' and ativo order by user_id limit 1;
  select m.user_id into L from cliente_membros m where m.ativo and m.perfil <> 'admin_agroinblue' and m.cliente_id <> T
     and not exists (select 1 from cliente_membros a where a.user_id = m.user_id and (a.perfil = 'admin_agroinblue' or a.cliente_id = T)) order by m.user_id limit 1;
  if ADM is null or L is null then raise exception 'sem fixture'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', ADM, 'role', 'authenticated')::text, true);
  -- uma fazenda do cliente Teste SEM terra no patrimônio (a área da matrícula é a do teste; a transação desfaz)
  select f.id into fz from fazendas f where f.cliente_id = T and not coalesce(f.eh_administrativa, false) and _fn_terra_bem_da_fazenda(f.id) is null order by f.id limit 1;
  if fz is null then raise exception 'sem fazenda no Teste'; end if;
  insert into fazenda_cadastros (fazenda_id, cliente_id, area_total_ha) values (fz, T, 1000.00)
  on conflict (cliente_id, fazenda_id) do update set area_total_ha = 1000.00;
  ano := extract(year from _fn_patrimonio_hoje())::int;
  -- V0 (BUG 03/12, Pureza): o 'em uso desde' preenchido como TEXTO 'AAAA-MM' não pode derrubar a prévia nem o gravar
  perform set_config('app.em_uso_escritor', '1', true);   -- só a fixture (a trava do 'em uso desde' aceita o escritor marcado)
  update fazenda_cadastros set em_uso_desde = '2020-01' where fazenda_id = fz;
  perform set_config('app.em_uso_escritor', '', true);

  -- V1 sem acesso recusa (42501)
  perform set_config('request.jwt.claims', json_build_object('sub', L, 'role', 'authenticated')::text, true);
  ok := false; begin perform fn_terra_da_fazenda(fz); exception when sqlstate '42501' then ok := true; end;
  if not ok then raise exception 'V1 (sem acesso leu)'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', ADM, 'role', 'authenticated')::text, true);

  -- V2 fonte fora da lista e base faltando recusam; VTN do ITR vira terra nua sozinho
  ok := false; begin perform fn_terra_avaliacao_gravar(fz, '{"data":"2022-06-15","valor_ha":18000,"fonte_tipo":"chute","base":"terra_formada"}', true);
    exception when sqlstate 'P0001' then ok := position('Escolha a fonte' in sqlerrm) > 0; end;
  if not ok then raise exception 'V2a'; end if;
  ok := false; begin perform fn_terra_avaliacao_gravar(fz, '{"data":"2022-06-15","valor_ha":18000,"fonte_tipo":"laudo"}', true);
    exception when sqlstate 'P0001' then ok := position('terra nua' in sqlerrm) > 0; end;
  if not ok then raise exception 'V2b'; end if;
  r := fn_terra_avaliacao_gravar(fz, '{"data":"2022-06-15","valor_ha":9000,"fonte_tipo":"vtn_itr"}', true);
  if r->>'base' <> 'terra_nua' or (r->>'cria_terra')::boolean is not true then raise exception 'V2c %', r; end if;

  -- V3 a prévia da 1ª não grava nada
  r := fn_terra_avaliacao_gravar(fz, '{"data":"2022-06-15","valor_ha":18000,"fonte_tipo":"laudo","base":"terra_formada"}', true);
  if (r->>'valor_total')::numeric <> 18000000 or (r->>'area_ha')::numeric <> 1000 or _fn_terra_bem_da_fazenda(fz) is not null then raise exception 'V3 %', r; end if;

  -- V4 grava 3 avaliações: UM bem terra, a área da matrícula gravada, a fonte_tipo
  perform fn_terra_avaliacao_gravar(fz, '{"data":"2022-06-15","valor_ha":18000,"fonte_tipo":"laudo","base":"terra_formada","fonte":"Laudo Eng. Exemplo"}', false);
  update fazenda_cadastros set area_total_ha = 1056.20 where fazenda_id = fz;   -- a matrícula muda: a 1ª fica como foi (D1)
  perform fn_terra_avaliacao_gravar(fz, format('{"data":"%s-03-10","valor_ha":21500,"fonte_tipo":"pesquisa_regional","base":"terra_formada"}', ano - 2)::jsonb, false);
  perform fn_terra_avaliacao_gravar(fz, format('{"data":"%s-02-20","valor_ha":24000,"fonte_tipo":"estimativa_consultor","base":"terra_formada"}', ano)::jsonb, false);
  bem := _fn_terra_bem_da_fazenda(fz);
  if (select em_uso_desde from patrimonio_bens where id = bem) is distinct from '2020-01-01'::date then raise exception 'V0 (em uso desde da terra)'; end if;
  select count(*) into n from patrimonio_bens b join patrimonio_categorias c on c.id = b.categoria_id where b.fazenda_id = fz and c.codigo = 'terra';
  if bem is null or n <> 1 then raise exception 'V4a (% bens terra)', n; end if;
  if (select area_ha from patrimonio_avaliacoes where bem_id = bem and data = '2022-06-15') is distinct from 1000
     or (select area_ha from patrimonio_avaliacoes where bem_id = bem and valor_ha = 24000) is distinct from 1056.20
     or (select fonte_tipo from patrimonio_avaliacoes where bem_id = bem and valor_ha = 21500) <> 'pesquisa_regional'
     or (select fonte from patrimonio_avaliacoes where bem_id = bem and valor_ha = 21500) <> 'Pesquisa regional' then raise exception 'V4b'; end if;

  -- V5 sem % a projeção vem nula; com 6% a.a., os 10 anos: o vigente no fim de cada ano (D6) e a projeção sobre o vigente × a matrícula de hoje
  r := fn_terra_da_fazenda(fz);
  if jsonb_array_length(r->'anos') <> 10 or r->'anos'->5->>'valor_ha' is not null then raise exception 'V5a %', r; end if;
  ok := false; begin perform fn_terra_projecao_definir(fz, 150, true); exception when sqlstate 'P0001' then ok := true; end;
  if not ok then raise exception 'V5b (150%% passou)'; end if;
  perform fn_terra_projecao_definir(fz, 6, false);
  r := fn_terra_da_fazenda(fz);
  if (r->>'valorizacao_anual_pct')::numeric <> 6 or jsonb_array_length(r->'avaliacoes') <> 3 then raise exception 'V5c %', r; end if;
  -- anos: [ano-4 .. ano] histórico, [ano+1 .. ano+5] projeção
  -- (is distinct from: um ano nulo NÃO pode passar como igual)
  if (r->'anos'->0->>'ano')::int is distinct from ano - 4 or (r->'anos'->4->>'valor_ha')::numeric is distinct from 24000
     or (r->'anos'->3->>'valor_ha')::numeric is distinct from 21500 or (r->'anos'->2->>'valor_ha')::numeric is distinct from 21500
     or (r->'anos'->5->>'tipo') is distinct from 'projecao' or (r->'anos'->5->>'valor_ha')::numeric is distinct from 25440
     or (r->'anos'->5->>'valor_total')::numeric is distinct from round(25440 * 1056.20, 2) then raise exception 'V5d %', r->'anos'; end if;

  -- V6 cancelar (a função de hoje) tira da série; o card do cliente soma o vigente
  perform fn_patrimonio_avaliacao_cancelar((select id from patrimonio_avaliacoes where bem_id = bem and valor_ha = 24000), 'teste');
  r := fn_terra_da_fazenda(fz);
  if jsonb_array_length(r->'avaliacoes') <> 2 or (r->'anos'->4->>'valor_ha')::numeric is distinct from 21500 then raise exception 'V6a %', r; end if;
  r := fn_terra_do_cliente(T);
  if (r->>'avaliadas')::int < 1 or (r->>'valor_total')::numeric < 21500 * 1056.20 then raise exception 'V6b %', r; end if;

  -- V7 fechadas: anon não executa; a auxiliar não abre para authenticated
  if has_function_privilege('anon', 'public.fn_terra_avaliacao_gravar(uuid,jsonb,boolean)', 'execute')
     or has_function_privilege('anon', 'public.fn_terra_da_fazenda(uuid)', 'execute')
     or has_function_privilege('authenticated', 'public._fn_terra_bem_da_fazenda(uuid)', 'execute') then raise exception 'V7'; end if;

  raise exception 'OK valor da terra: V1 sem acesso · V2 fonte/base (VTN ⇒ nua) · V3 prévia · V4 um bem, área gravada, fonte_tipo · V5 10 anos (vigente + projeção) · V6 cancelar + card · V7 fechadas';
end $t$;
