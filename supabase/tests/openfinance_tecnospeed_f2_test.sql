-- OF-TECNOSPEED-F2 · teste (roda como postgres; termina em RAISE 'OK…'; nada fica no banco). Fixture sintético no cliente Teste.
do $$
declare
  A uuid := '43f32d07-dba8-4670-900c-bf645440c04a';         -- cliente Teste
  B uuid; CB uuid;
  U uuid := gen_random_uuid();
  G uuid; G2 uuid; CTA uuid; CART uuid;
  T0 timestamptz := '2026-12-03 15:00:00-03';
  r jsonb; n int; ok boolean;
begin
  select cliente_id, id into B, CB from financeiro_contas_bancarias where cliente_id <> A order by id limit 1;

  -- T0 as linhas da Pluggy de hoje ficam 'pluggy', sem pagador nem ambiente
  if exists (select 1 from openfinance_contas_permitidas where provedor <> 'pluggy' or pagador_id is not null or ambiente is not null) then raise exception 'T0'; end if;

  -- T1 pagador: prévia não grava
  r := _fn_openfinance_pagador_gravar(A, 'homologacao', 'teste-f2-homolog', 'Teste Sintético', 'cnpj', '0001', U, true);
  if not (r->>'simulado')::boolean or exists (select 1 from openfinance_pagadores where chave_interna = 'teste-f2-homolog') then raise exception 'T1 %', r; end if;
  -- T2 grava + trilha; documento só o final
  r := _fn_openfinance_pagador_gravar(A, 'homologacao', 'teste-f2-homolog', 'Teste Sintético', 'cnpj', '0001', U, false);
  G := (r->>'id')::uuid;
  if not (r->>'novo')::boolean or (select payer_cadastrado_em from openfinance_pagadores where id = G) is null
     or not exists (select 1 from openfinance_eventos where evento = 'agroinblue/pagador_cadastrado' and item_id = 'teste-f2-homolog' and autor = U) then raise exception 'T2 %', r; end if;
  -- T3 o mesmo cliente × ambiente vivo = o existente, nada novo
  r := _fn_openfinance_pagador_gravar(A, 'homologacao', 'outra-chave', 'Outro', 'cpf', null, U, false);
  if (r->>'novo')::boolean or (r->>'id')::uuid <> G then raise exception 'T3 %', r; end if;
  -- T4 a chave interna é única para sempre (outro cliente) · chave torta recusada
  ok := false; begin perform _fn_openfinance_pagador_gravar(B, 'homologacao', 'teste-f2-homolog', 'X', 'cpf', null, U, false); exception when sqlstate '23505' then ok := true; end;
  if not ok then raise exception 'T4a'; end if;
  ok := false; begin perform _fn_openfinance_pagador_gravar(B, 'producao', 'chave torta!', 'X', 'cpf', null, U, false); exception when sqlstate '22023' then ok := true; end;
  if not ok then raise exception 'T4b'; end if;
  -- T4c produção é OUTRO pagador do mesmo cliente
  r := _fn_openfinance_pagador_gravar(A, 'producao', 'teste-f2-prod', 'Teste Sintético', 'cnpj', '0001', U, false);
  G2 := (r->>'id')::uuid;
  if G2 = G or not (r->>'novo')::boolean then raise exception 'T4c %', r; end if;

  -- T5 a chave do pagador: cadastrada, depois trocada (contador + trilha distinta); o banco nunca tem o valor (não há coluna)
  r := _fn_openfinance_operational_marcar(G, U);
  if (r->>'troca')::boolean or (select operational_cadastrada_em from openfinance_pagadores where id = G) is null then raise exception 'T5a %', r; end if;
  r := _fn_openfinance_operational_marcar(G, U);
  if not (r->>'troca')::boolean or (select operational_trocas from openfinance_pagadores where id = G) <> 1
     or not exists (select 1 from openfinance_eventos where evento = 'agroinblue/chave_trocada' and item_id = 'teste-f2-homolog') then raise exception 'T5b %', r; end if;
  if exists (select 1 from information_schema.columns where table_name = 'openfinance_pagadores' and column_name ~ 'secret|segredo|client_id') then raise exception 'T5c'; end if;

  -- T6 a conta da TecnoSpeed: conta do sistema de outro cliente recusada; prévia não grava; grava; cartão vira linha CREDIT '#cc'
  ok := false; begin perform _fn_openfinance_tecnospeed_conta_gravar(G, 'hashF2a', 'BANK', null, 'Itaú · cc', CB, 'PENDENTE', true, U, false); exception when sqlstate '42501' then ok := true; end;
  if not ok then raise exception 'T6a'; end if;
  r := _fn_openfinance_tecnospeed_conta_gravar(G, 'hashF2a', 'BANK', null, 'Itaú · cc', null, 'PENDENTE', true, U, true);
  if not (r->>'simulado')::boolean or exists (select 1 from openfinance_contas_permitidas where account_id = 'hashF2a') then raise exception 'T6b %', r; end if;
  r := _fn_openfinance_tecnospeed_conta_gravar(G, 'hashF2a', 'BANK', null, 'Itaú · cc', null, 'PENDENTE', true, U, false);
  CTA := (r->>'id')::uuid;
  if (select provedor || '|' || ambiente || '|' || item_id || '|' || status_of from openfinance_contas_permitidas where id = CTA)
     <> 'tecnospeed|homologacao|teste-f2-homolog|PENDENTE' or (select link_gerado_em from openfinance_contas_permitidas where id = CTA) is null then raise exception 'T6c'; end if;
  r := _fn_openfinance_tecnospeed_conta_gravar(G, 'hashF2a', 'CREDIT', '1234', 'Itaú · cartão 1234', null, null, false, U, false);
  CART := (r->>'id')::uuid;
  if (select account_id || '|' || tipo || '|' || final4 from openfinance_contas_permitidas where id = CART) <> 'hashF2a#cc1234|CREDIT|1234' then raise exception 'T6d'; end if;
  -- T6e o status muda na mesma linha (sem linha nova); o mesmo hash noutro pagador = recusa
  r := _fn_openfinance_tecnospeed_conta_gravar(G, 'hashF2a', 'BANK', null, 'Itaú · cc', null, 'ACTIVE', false, U, false);
  select count(*) into n from openfinance_contas_permitidas where account_id = 'hashF2a';
  if n <> 1 or (r->>'id')::uuid <> CTA or (select status_of from openfinance_contas_permitidas where id = CTA) <> 'ACTIVE' then raise exception 'T6e % %', r, n; end if;
  ok := false; begin perform _fn_openfinance_tecnospeed_conta_gravar(G2, 'hashF2a', 'BANK', null, 'x', null, null, false, U, false); exception when sqlstate '23505' then ok := true; end;
  if not ok then raise exception 'T6f'; end if;
  -- T7 a regra do provedor na tabela: tecnospeed sem pagador não entra
  ok := false; begin
    insert into openfinance_contas_permitidas (cliente_id, item_id, account_id, tipo, rotulo, criado_por, provedor) values (A, 'x', 'hashF2z', 'BANK', 'x', U, 'tecnospeed');
  exception when check_violation then ok := true; end;
  if not ok then raise exception 'T7'; end if;
  -- T7b o saldo de hoje serve à TecnoSpeed pelas mesmas chaves (item = chave do pagador, account = hash): sem conta do sistema = recusa clara
  ok := false; begin perform _fn_openfinance_saldo_registrar('teste-f2-homolog', 'hashF2a', 100, now(), U); exception when sqlstate '22023' then ok := true; end;
  if not ok then raise exception 'T7b'; end if;

  -- T8 o LIMITE: livre → registra → em andamento segura → sucesso → 6 h → 4 no dia; BANK e CREDIT_CARD contam separados
  r := _fn_openfinance_protocolo_reservar(CTA, 'BANK', T0);
  if not (r->>'ok')::boolean or (r->>'restam_hoje')::int <> 4 then raise exception 'T8a %', r; end if;
  r := _fn_openfinance_protocolo_registrar(CTA, 'BANK', null, 'uid-f2-1', '2026-11-29', '2026-12-03', false, U);
  update openfinance_protocolos set criado_em = T0 - interval '5 minutes' where unique_id = 'uid-f2-1';
  r := _fn_openfinance_protocolo_reservar(CTA, 'BANK', T0);
  if (r->>'motivo') <> 'em_andamento' then raise exception 'T8b %', r; end if;
  r := _fn_openfinance_protocolo_reservar(CTA, 'CREDIT_CARD', T0);
  if not (r->>'ok')::boolean then raise exception 'T8c (o cartão conta à parte) %', r; end if;
  r := _fn_openfinance_protocolo_atualizar('uid-f2-1', 'SUCCESS', true, null, 12, 3);
  r := _fn_openfinance_protocolo_reservar(CTA, 'BANK', T0);
  if (r->>'motivo') <> 'intervalo_6h' or (r->>'proxima_em')::timestamptz <> T0 - interval '5 minutes' + interval '6 hours' then raise exception 'T8d %', r; end if;
  r := _fn_openfinance_protocolo_reservar(CTA, 'BANK', T0 + interval '6 hours');
  if not (r->>'ok')::boolean or (r->>'restam_hoje')::int <> 3 then raise exception 'T8e %', r; end if;
  -- falhou no provedor = não conta
  perform _fn_openfinance_protocolo_registrar(CTA, 'BANK', null, 'uid-f2-x', null, null, true, U);
  perform _fn_openfinance_protocolo_atualizar('uid-f2-x', 'ERROR', false, 'banco fora', null, null);
  update openfinance_protocolos set criado_em = T0 - interval '1 minute' where unique_id = 'uid-f2-x';
  r := _fn_openfinance_protocolo_reservar(CTA, 'BANK', T0 + interval '6 hours');
  if not (r->>'ok')::boolean or (r->>'restam_hoje')::int <> 3 then raise exception 'T8f %', r; end if;
  -- 4 com sucesso no dia de Brasília = só amanhã 00h
  insert into openfinance_protocolos (cliente_id, conta_permitida_id, tipo, unique_id, hoje, status, sucesso, criado_por, criado_em, terminado_em)
  select A, CTA, 'BANK', 'uid-f2-d' || k, true, 'SUCCESS', true, U, T0 - interval '14 hours' + k * interval '1 minute', T0
    from generate_series(1, 3) k;   -- 01:00–01:03 de Brasília do mesmo dia
  r := _fn_openfinance_protocolo_reservar(CTA, 'BANK', T0 + interval '6 hours');
  if (r->>'motivo') <> 'limite_do_dia' or (r->>'proxima_em')::timestamptz <> '2026-12-04 00:00:00-03' then raise exception 'T8g %', r; end if;
  -- T8h o protocolo da véspera não conta no dia (o dia vira 00h de Brasília)
  r := _fn_openfinance_protocolo_reservar(CTA, 'BANK', '2026-12-04 08:00:00-03');
  if not (r->>'ok')::boolean then raise exception 'T8h %', r; end if;

  -- T9 terminado não volta atrás; uniqueId repetido = o mesmo; uniqueId de outra conta = recusa
  r := _fn_openfinance_protocolo_atualizar('uid-f2-1', 'PENDENTE', null, null, null, null);
  if (r->>'mudou')::boolean or not (r->>'sucesso')::boolean then raise exception 'T9a %', r; end if;
  r := _fn_openfinance_protocolo_registrar(CTA, 'BANK', null, 'uid-f2-1', null, null, true, U);
  if (r->>'novo')::boolean then raise exception 'T9b %', r; end if;
  ok := false; begin perform _fn_openfinance_protocolo_registrar(CART, 'CREDIT_CARD', '1234', 'uid-f2-1', null, null, true, U); exception when sqlstate '23505' then ok := true; end;
  if not ok then raise exception 'T9c'; end if;
  -- T9d cartão sem final = recusa da tabela
  ok := false; begin perform _fn_openfinance_protocolo_registrar(CART, 'CREDIT_CARD', null, 'uid-f2-c', null, null, true, U); exception when check_violation then ok := true; end;
  if not ok then raise exception 'T9d'; end if;

  -- T10 tudo FECHADO para o usuário: nenhuma função interna para authenticated/anon; as tabelas só leitura com tenant
  if has_function_privilege('authenticated', 'public._fn_openfinance_pagador_gravar(uuid, text, text, text, text, text, uuid, boolean)', 'execute')
     or has_function_privilege('anon', 'public._fn_openfinance_protocolo_reservar(uuid, text, timestamptz)', 'execute')
     or has_function_privilege('authenticated', 'public._fn_openfinance_operational_marcar(uuid, uuid)', 'execute')
     or has_function_privilege('authenticated', 'public._fn_openfinance_tecnospeed_conta_gravar(uuid, text, text, text, text, uuid, text, boolean, uuid, boolean)', 'execute')
     or has_function_privilege('authenticated', 'public._fn_openfinance_protocolo_registrar(uuid, text, text, text, date, date, boolean, uuid)', 'execute')
     or has_function_privilege('authenticated', 'public._fn_openfinance_protocolo_atualizar(text, text, boolean, text, int, int)', 'execute')
     or has_table_privilege('authenticated', 'public.openfinance_pagadores', 'insert')
     or has_table_privilege('authenticated', 'public.openfinance_protocolos', 'update')
     or has_table_privilege('anon', 'public.openfinance_pagadores', 'select') then raise exception 'T10'; end if;
  if not (select relrowsecurity from pg_class where oid = 'public.openfinance_pagadores'::regclass)
     or not (select relrowsecurity from pg_class where oid = 'public.openfinance_protocolos'::regclass) then raise exception 'T10b'; end if;

  if not has_function_privilege('service_role', 'public._fn_openfinance_protocolo_registrar(uuid, text, text, text, date, date, boolean, uuid)', 'execute') then raise exception 'T10c'; end if;
  raise exception 'OK OF-TECNOSPEED-F2: T0–T10 verdes (nada fica no banco)';
end $$;
