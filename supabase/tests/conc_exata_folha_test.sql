-- CONC-EXATA-FOLHA · lote 114620 — a exata da FOLHA no motor (fn_candidatos_conciliacao), dados INVENTADOS no cliente Teste (43f32d07).
-- Roda DEPOIS da migration 20261028114620 e termina em RAISE 'OK…'/'FALHOU…': nada fica no banco. O motor roda como `authenticated` com as
-- claims de um admin (a RLS de verdade). O caso do print (Chat 02/12 09:58): extrato 03/11 −2.045,43 com o nome da funcionária.
--   F1  o líquido do holerite do funcionário, valor exato, vencimento 05/12 (Δ32), o nome no banco: EXATA
--   F2  o previsto de 518,00 do mesmo funcionário (Δ2, "valor ≠"): NÃO é exata e NÃO vem pré-marcado
--   F3  o mesmo funcionário, valor exato, Δ50: NÃO (a janela da folha é 45)
--   F4  NÃO é folha (sem funcionario_id), mesmo nome e valor, Δ32: NÃO (os outros seguem em 15 dias)
--   F5  folha, valor exato, Δ32, mas o nome NÃO está no texto do banco: NÃO
--   F6  folha com o realizado do mês (Δ0) E o previsto do mês seguinte (Δ32), mesmo valor: só o MAIS PERTO é exata

create or replace function pg_temp._t_folha_dados() returns void language plpgsql as $f$
declare
  cli uuid := '43f32d07-dba8-4670-900c-bf645440c04a';
  faz uuid := (select id from public.fazendas where cliente_id = '43f32d07-dba8-4670-900c-bf645440c04a' order by id limit 1);
  ca  uuid;
begin
  select id into ca from public.financeiro_contas_bancarias where cliente_id = cli and id::text like '131b8501%';
  if ca is null then raise exception 'teste: a conta 131b8501 do cliente Teste sumiu'; end if;
  create temp table t_ids (k text primary key, id uuid not null) on commit drop;
  grant select on t_ids to authenticated;
  insert into t_ids select k, gen_random_uuid() from unnest(array['fa','fb','fc','fd','ff','ua','ub','uc','ud','uf']) k;
  /* o fornecedor (favorecido) e o funcionário de cada caso */
  insert into public.financeiro_fornecedores (id, cliente_id, nome)
  select t.id, cli, v.nome from t_ids t join (values
    ('fa','Funcionariateste Alfa Souza'), ('fb','Funcionarioteste Beta Lima'), ('fc','Funcionarioteste Gama Reis'),
    ('fd','Nfolhateste Delta Prado'), ('ff','Funcionarioteste Zeta Costa')) v(k, nome) on v.k = t.k;
  insert into public.folha_funcionarios (id, cliente_id, nome, favorecido_id)
  select t.id, cli, v.nome, (select id from t_ids where k = v.f) from t_ids t join (values
    ('ua','Funcionariateste Alfa Souza','fa'), ('ub','Funcionarioteste Beta Lima','fb'), ('uc','Funcionarioteste Gama Reis','fc'),
    ('uf','Funcionarioteste Zeta Costa','ff')) v(k, nome, f) on v.k = t.k;
  insert into t_ids select k, gen_random_uuid() from unnest(array['e1','e3','e4','e5','e6']) k;
  insert into public.extrato_bancario_v2 (id, cliente_id, conta_bancaria_id, data_movimento, valor, tipo_movimento, hash_movimento, descricao, documento)
  select t.id, cli, ca, v.d::date, v.v, 'debito', 'conc-exata-114620-' || v.k, v.des, 'DOC-SINT-114620-' || v.k from t_ids t join (values
    ('e1','2026-11-03',-2045.43,'PIX ENVIADO FUNCIONARIATESTE ALFA SOUZ'),
    ('e3','2026-11-03',-1777.10,'PIX ENVIADO FUNCIONARIOTESTE GAMA REIS'),
    ('e4','2026-11-03',-1555.20,'PIX ENVIADO NFOLHATESTE DELTA PRADO'),
    ('e5','2026-11-03',-1333.30,'PIX ENVIADO PESSOA SINTETICA QUALQUER'),
    ('e6','2026-11-03',-1999.90,'PIX ENVIADO FUNCIONARIOTESTE ZETA COSTA')) v(k, d, v, des) on v.k = t.k;
  insert into t_ids select k, gen_random_uuid() from unnest(array['l1','l2','l3','l4','l5','l6a','l6b']) k;
  insert into public.financeiro_lancamentos_v2 (id, cliente_id, fazenda_id, conta_bancaria_id, tipo_operacao, valor, descricao, favorecido_id,
      funcionario_id, data_competencia, data_vencimento, data_pagamento, status_transacao, sinal)
  select t.id, cli, faz, ca, '2-Saídas', v.v, v.des, (select id from t_ids where k = v.f), (select id from t_ids where k = v.u),
         v.comp::date, v.venc::date, v.pg::date, v.st, '-1'
    from t_ids t join (values
    ('l1','fa','ua',2045.43,'Folha sintetica holerite','2026-11-01','2026-12-05',null,'programado'),
    ('l2','fa','ua',518.00,'Folha sintetica previsto','2026-10-01','2026-11-05',null,'previsto'),
    ('l3','fc','uc',1777.10,'Folha sintetica longe','2026-12-01','2026-12-23',null,'programado'),
    ('l4','fd',null,1555.20,'Nao folha sintetica','2026-11-01','2026-12-05',null,'programado'),
    ('l5','fb','ub',1333.30,'Folha sintetica sem nome','2026-11-01','2026-12-05',null,'programado'),
    ('l6a','ff','uf',1999.90,'Folha sintetica do mes','2026-10-01','2026-11-03','2026-11-03','realizado'),
    ('l6b','ff','uf',1999.90,'Folha sintetica seguinte','2026-11-01','2026-12-05',null,'previsto')
    ) v(k, f, u, v, des, comp, venc, pg, st) on v.k = t.k;
end
$f$;

create or replace function pg_temp._t_folha_casos() returns text language plpgsql as $f$
declare
  cli uuid := '43f32d07-dba8-4670-900c-bf645440c04a';
  adm constant uuid := '7bd0b6ad-2527-4be1-af58-f2cc0c0edd8e';
  f text[] := '{}';
  ex jsonb; pm jsonb;
begin
  create temp table if not exists t_res (e text, l text, exata boolean, pre boolean) on commit drop;
  grant select, insert, delete on t_res to authenticated;
  delete from t_res where true;
  perform set_config('request.jwt.claims', json_build_object('sub', adm, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  insert into t_res
  select x.k, coalesce(l.k, '?'), c.exata, c.pre_marcado
    from t_ids x
    cross join lateral public.fn_candidatos_conciliacao(cli, x.id, 10, true) c
    left join t_ids l on l.id = c.id
   where x.k like 'e%';
  execute 'reset role';
  select jsonb_object_agg(e || '/' || l, exata), jsonb_object_agg(e || '/' || l, pre) into ex, pm from t_res where l <> '?';
  ex := coalesce(ex, '{}'::jsonb); pm := coalesce(pm, '{}'::jsonb);
  if (ex->>'e1/l1')::boolean is distinct from true then f := array_append(f, 'F1: o holerite a Δ32 com o nome não é exata'); end if;
  if (ex->>'e1/l2')::boolean is true then f := array_append(f, 'F2: o previsto de valor ≠ virou exata'); end if;
  if (pm->>'e1/l2')::boolean is true then f := array_append(f, 'F2: o previsto de valor ≠ veio pré-marcado'); end if;
  if (ex->>'e3/l3')::boolean is true then f := array_append(f, 'F3: Δ50 virou exata'); end if;
  if (ex->>'e4/l4')::boolean is true then f := array_append(f, 'F4: o que não é folha virou exata a Δ32'); end if;
  if (ex->>'e5/l5')::boolean is true then f := array_append(f, 'F5: sem o nome no banco virou exata'); end if;
  if (ex->>'e6/l6a')::boolean is distinct from true then f := array_append(f, 'F6: o realizado do mês (Δ0) não é exata'); end if;
  if (ex->>'e6/l6b')::boolean is true then f := array_append(f, 'F6: o previsto do mês seguinte também virou exata'); end if;
  return array_to_string(f, ' · ');
end
$f$;

do $$
declare r text;
begin
  perform pg_temp._t_folha_dados();
  r := pg_temp._t_folha_casos();
  if r <> '' then raise exception 'FALHOU CONC-EXATA-FOLHA 114620: %', r; end if;
  raise exception 'OK CONC-EXATA-FOLHA 114620: F1–F6 (8 conferências)';
end $$;
