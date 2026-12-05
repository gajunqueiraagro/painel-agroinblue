-- FOLHA-OBS-CONFIRMADO-01 (118680) — a Observação diz de onde veio o valor. Roda como postgres DEPOIS da migration; termina em RAISE 'OK…'.
-- Fixture SINTÉTICA no cliente Teste (43f32d07): nomes e valores INVENTADOS (outros a cada rodada). Usuário = um admin real (as claims).
-- O1 casar COM a página: a estimativa da F8 vira "confirmado pelo recibo do contador (Recibo OBS SINT.pdf, pág. 4)" · O2 o criado COM a
--    página: "criado pelo recibo do contador (Recibo OBS SINT.pdf, pág. 6)" · O3 Observação escrita à mão fica · O4 desfazer: a estimativa volta.
-- Mutações (voltam conferidas por md5): MO1 o aplicar sem o update da Observação → O1 · MO2 o desfazer sem voltar a Observação → O4.

create or replace function pg_temp.checa_obs(p_run int) returns text[] language plpgsql as $c$
declare
  f text[] := '{}'; T constant uuid := '43f32d07-dba8-4670-900c-bf645440c04a'; ADM uuid; pc uuid; faz uuid; cb uuid;
  nomes text[] := array['Arquimedes Belchior','Bartolomeu Cosmo','Custodio Dionisio','Diogenes Epifanio','Elpidio Fulgencio','Felicio Galdino',
                        'Gervasio Heitor','Honorato Ivo','Irineu Jacinto'];
  na text := nomes[p_run * 3 + 1]; nb text := nomes[p_run * 3 + 2]; nc text := nomes[p_run * 3 + 3];
  fa uuid; fb uuid; fc uuid; la uuid; lc uuid; r jsonb; doc jsonb; itens jsonb; v text;
  EST constant text := 'estimado: 50% do salário (3,000.00) × 12/12 avos — confirmar pelo recibo do contador (F8, 18/11/2026)';
  MD5 text := md5('recibo-obs-' || p_run || '-' || clock_timestamp()::text);
begin
  select user_id into ADM from cliente_membros where perfil = 'admin_agroinblue' and ativo order by user_id limit 1;
  select id into pc from financeiro_plano_contas where subcentro ilike 'Salários e Encargos Agricultura%' and (cliente_id = T or cliente_id is null) and coalesce(ativo, true) order by cliente_id nulls last limit 1;
  select id into faz from fazendas where cliente_id = T limit 1;
  select id into cb from financeiro_contas_bancarias where cliente_id = T order by id limit 1;
  if ADM is null or pc is null or faz is null or cb is null then return f || 'FIXTURE'::text; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', ADM, 'role', 'authenticated')::text, true);
  insert into folha_funcionarios (cliente_id, nome) values (T, na) returning id into fa;
  insert into folha_funcionarios (cliente_id, nome) values (T, nb) returning id into fb;
  insert into folha_funcionarios (cliente_id, nome) values (T, nc) returning id into fc;
  -- A: o "1ª Parcela" estimado pela F8; C: Observação escrita à mão; B: só o salário (o 13º dele nasce desse molde)
  insert into financeiro_lancamentos_v2 (cliente_id, fazenda_id, conta_bancaria_id, plano_conta_id, descricao, valor, sinal, tipo_operacao, status_transacao,
         data_competencia, data_vencimento, cenario, origem_lancamento, funcionario_id, observacao)
  values (T, faz, cb, pc, '13º Salário 1ª Parcela 2026', 1500, -1, '2-Saídas', 'previsto', '2026-11-01', '2026-11-28', 'realizado', 'manual', fa, EST) returning id into la;
  insert into financeiro_lancamentos_v2 (cliente_id, fazenda_id, conta_bancaria_id, plano_conta_id, descricao, valor, sinal, tipo_operacao, status_transacao,
         data_competencia, data_vencimento, cenario, origem_lancamento, funcionario_id, forma_pagamento)
  values (T, faz, cb, pc, 'Salário Outubro SINT', 1800, -1, '2-Saídas', 'previsto', '2026-10-01', '2026-11-06', 'realizado', 'manual', fb, 'PIX');
  insert into financeiro_lancamentos_v2 (cliente_id, fazenda_id, conta_bancaria_id, plano_conta_id, descricao, valor, sinal, tipo_operacao, status_transacao,
         data_competencia, data_vencimento, cenario, origem_lancamento, funcionario_id, observacao)
  values (T, faz, cb, pc, '13º Salário 1ª Parcela 2026', 700, -1, '2-Saídas', 'previsto', '2026-11-01', '2026-11-28', 'realizado', 'manual', fc, 'combinado com o contador') returning id into lc;

  doc := jsonb_build_object('md5', MD5, 'nome', 'Recibo OBS SINT.pdf', 'tipo', '13_1', 'competencia', '2026-11', 'total', 3010.00);
  itens := jsonb_build_array(
    jsonb_build_object('nome', upper(na), 'paginas', '[4]'::jsonb, 'valor', 1510.00, 'arquivo', jsonb_build_object('nome', 'p4.pdf', 'tamanho', '1000', 'md5', md5(MD5 || 'a'))),
    jsonb_build_object('nome', upper(nb), 'paginas', '[6]'::jsonb, 'valor', 800.00, 'criar', true, 'arquivo', jsonb_build_object('nome', 'p6.pdf', 'tamanho', '1000', 'md5', md5(MD5 || 'b'))),
    jsonb_build_object('nome', upper(nc), 'paginas', '[7]'::jsonb, 'valor', 700.00, 'arquivo', jsonb_build_object('nome', 'p7.pdf', 'tamanho', '1000', 'md5', md5(MD5 || 'c'))));
  execute 'set local role authenticated';
  begin r := fn_folha_recibos_aplicar(T, null, doc, itens, false);
  exception when others then execute 'reset role'; return f || ('APLICAR: ' || sqlerrm); end;
  if (select observacao from financeiro_lancamentos_v2 where id = la) is distinct from 'confirmado pelo recibo do contador (Recibo OBS SINT.pdf, pág. 4)' then
    f := f || ('O1 ' || coalesce((select observacao from financeiro_lancamentos_v2 where id = la), 'nula')); end if;
  select l.observacao into v from financeiro_lancamentos_v2 l where l.funcionario_id = fb and l.descricao like '13º%' and not coalesce(l.cancelado, false);
  if v is distinct from 'criado pelo recibo do contador (Recibo OBS SINT.pdf, pág. 6)' then f := f || ('O2 ' || coalesce(v, 'nula')); end if;
  if (select observacao from financeiro_lancamentos_v2 where id = lc) is distinct from 'combinado com o contador' then f := f || 'O3 a escrita à mão mudou'::text; end if;
  begin perform fn_folha_recibos_desfazer(T, MD5, 'teste', false);
  exception when others then f := f || ('O4 desfazer: ' || sqlerrm); end;
  if (select observacao from financeiro_lancamentos_v2 where id = la) is distinct from EST then
    f := f || ('O4 ' || coalesce((select observacao from financeiro_lancamentos_v2 where id = la), 'nula')); end if;
  execute 'reset role';
  return f;
end $c$;

do $t$
declare f text[]; v_ok text := ''; m record; v_def text; v_md5 text; k int := 0;
begin
  f := pg_temp.checa_obs(0);
  if cardinality(f) > 0 then raise exception 'FALHAS: %', f; end if;
  v_ok := 'O1–O4 ok; ';
  for m in select * from (values
      ('MO1', 'public.fn_folha_recibos_aplicar(uuid,uuid,jsonb,jsonb,boolean)', 'where id = v_lanc and (observacao ~*', 'where false and (observacao ~*', 'O1'),
      ('MO2', 'public.fn_folha_recibos_desfazer(uuid,text,text,boolean)', 'observacao = case when r.tem_obs then r.obs_antes else observacao end, ', '', 'O4')
    ) x(nome, fn, de, para, cai)
  loop
    k := k + 1;
    v_def := pg_get_functiondef(m.fn::regprocedure); v_md5 := md5(v_def);
    if position(m.de in v_def) = 0 then raise exception '% âncora não achada', m.nome; end if;
    execute replace(v_def, m.de, m.para);
    f := pg_temp.checa_obs(k);
    if not exists (select 1 from unnest(f) e where e like m.cai || ' %') then raise exception '% não derrubou o %: %', m.nome, m.cai, f; end if;
    execute v_def;
    if md5(pg_get_functiondef(m.fn::regprocedure)) <> v_md5 then raise exception '% a função não voltou (md5)', m.nome; end if;
    v_ok := v_ok || m.nome || '→' || m.cai || ' ';
  end loop;
  raise exception 'OK FOLHA-OBS-CONFIRMADO-01: % (funções de volta)', v_ok;
end $t$;
