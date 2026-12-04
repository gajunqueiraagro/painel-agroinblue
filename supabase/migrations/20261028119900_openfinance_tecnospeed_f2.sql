-- OF-TECNOSPEED-F2 (Gabriel 03/12 17:25 "D1–D4 sim"; meta: produção nesta semana, piloto Santa Rita) — o BANCO do provedor TecnoSpeed.
-- Nada de segredo aqui: a chave OPERATIONAL de cada pagador mora SÓ no cofre da AWS (agro-of-saida/pagador/<chave_interna>, D3); o banco
-- guarda só QUE ela existe (quando, em que ambiente, por quem).
--   1. openfinance_pagadores — o pagador da TecnoSpeed (1 por cliente × ambiente vivo). `chave_interna` = o nome do segredo no cofre e o
--      `pagador` do pedido assinado à Lambda (o mesmo formato do PAGADOR_OK da Lambda).
--   2. openfinance_contas_permitidas ganha `provedor` (padrão 'pluggy': as linhas de hoje não mudam), `ambiente`, `pagador_id`, o estado
--      do Open Finance da conta (`status_of`/`status_em`) e o momento do link (o link em si NÃO se guarda: é de uso único). Na TecnoSpeed,
--      item_id = a chave_interna do pagador e account_id = o accountHash (o cartão: account_id = '<accountHash>#cc<final4>', tipo CREDIT);
--      assim as leituras de hoje por (item_id, account_id) — inclusive `_fn_openfinance_saldo_registrar` — servem aos dois provedores.
--   3. openfinance_protocolos — cada protocolo de extrato (o `uniqueId`); é também o CONTADOR do limite: 4 com sucesso por dia (00h de
--      Brasília) E 6 h desde o último com sucesso, por conta e por tipo (BANK / CREDIT_CARD contam separados).
--   4. Funções INTERNAS (service_role; quem chama é a borda, que confere o admin antes): pagador_gravar, operational_marcar,
--      tecnospeed_conta_gravar (também o estado da conta), protocolo_reservar (a prévia do limite), protocolo_registrar, protocolo_atualizar.
-- Sem dado de cliente. Trilha em openfinance_eventos (origem 'agroinblue').
set lock_timeout = '2s';

do $$
begin
  if to_regclass('public.openfinance_pagadores') is not null or to_regclass('public.openfinance_protocolos') is not null then
    raise exception 'OF-TECNOSPEED-F2: as tabelas já existem: refazer.';
  end if;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'openfinance_contas_permitidas' and column_name = 'provedor') then
    raise exception 'OF-TECNOSPEED-F2: a coluna provedor já existe: refazer.';
  end if;
end $$;

-- ─── 1. o pagador ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
create table public.openfinance_pagadores (
  id                        uuid primary key default gen_random_uuid(),
  cliente_id                uuid not null references public.clientes(id),
  provedor                  text not null default 'tecnospeed' check (provedor = 'tecnospeed'),
  ambiente                  text not null check (ambiente in ('producao', 'homologacao')),
  chave_interna             text not null check (chave_interna ~ '^[A-Za-z0-9_-]{1,64}$'),
  nome                      text not null check (length(nome) between 1 and 120),
  documento_tipo            text not null check (documento_tipo in ('cpf', 'cnpj')),
  documento_final4          text check (documento_final4 ~ '^[0-9]{4}$'),   -- só para a tela reconhecer; o documento inteiro nunca
  payer_cadastrado_em       timestamptz,                                   -- o POST /api/v1/payer deu certo
  operational_cadastrada_em timestamptz,                                   -- a chave do pagador está no cofre (a Lambda testou e gravou)
  operational_por           uuid,
  operational_trocas        int not null default 0 check (operational_trocas >= 0),
  ativo                     boolean not null default true,
  criado_por                uuid not null,
  criado_em                 timestamptz not null default now(),
  desligado_por             uuid,
  desligado_em              timestamptz,
  motivo                    text check (length(motivo) <= 200),
  check (ativo = (desligado_em is null)),
  check ((operational_cadastrada_em is null) = (operational_por is null))
);
-- o nome do segredo no cofre é único para sempre (mesmo desligado: o cofre guarda as versões)
create unique index ux_openfinance_pagadores_chave on public.openfinance_pagadores (chave_interna);
create unique index ux_openfinance_pagadores_vivo on public.openfinance_pagadores (cliente_id, provedor, ambiente) where ativo;

alter table public.openfinance_pagadores enable row level security;
create policy openfinance_pagadores_select on public.openfinance_pagadores for select to authenticated using (public.tenant_ok(cliente_id));
revoke all on public.openfinance_pagadores from public, anon, authenticated;
grant select on public.openfinance_pagadores to authenticated;
grant all on public.openfinance_pagadores to service_role;

-- ─── 2. a conta permitida serve aos dois provedores ───────────────────────────────────────────────────────────────────────────────
alter table public.openfinance_contas_permitidas
  add column provedor   text not null default 'pluggy' check (provedor in ('pluggy', 'tecnospeed')),
  add column ambiente   text check (ambiente in ('producao', 'homologacao')),
  add column pagador_id uuid references public.openfinance_pagadores(id),
  add column status_of  text check (length(status_of) <= 40),
  add column status_em  timestamptz,
  add column link_gerado_em timestamptz,
  add constraint ck_openfinance_contas_permitidas_provedor
    check ((provedor = 'pluggy' and pagador_id is null and ambiente is null) or (provedor = 'tecnospeed' and pagador_id is not null and ambiente is not null));
create index ix_openfinance_contas_permitidas_pagador on public.openfinance_contas_permitidas (pagador_id) where ativo and pagador_id is not null;

-- ─── 3. o protocolo de extrato (e o contador) ────────────────────────────────────────────────────────────────────────────────────
create table public.openfinance_protocolos (
  id                 uuid primary key default gen_random_uuid(),
  cliente_id         uuid not null references public.clientes(id),
  conta_permitida_id uuid not null references public.openfinance_contas_permitidas(id),
  tipo               text not null check (tipo in ('BANK', 'CREDIT_CARD')),
  cartao_final4      text check (cartao_final4 ~ '^[0-9]{4}$'),
  unique_id          text not null check (unique_id ~ '^[A-Za-z0-9_-]{1,128}$'),
  data_inicio        date,
  data_fim           date,
  hoje               boolean not null default false,
  status             text not null default 'PENDENTE' check (length(status) between 1 and 40),
  sucesso            boolean,                    -- nulo = ainda não terminou; true = conta no limite
  motivo             text check (length(motivo) <= 300),
  n_transacoes       int check (n_transacoes >= 0),
  n_repetidas        int check (n_repetidas >= 0),
  criado_por         uuid not null,
  criado_em          timestamptz not null default now(),
  terminado_em       timestamptz,
  check ((tipo = 'CREDIT_CARD') = (cartao_final4 is not null)),
  check (hoje or (data_inicio is not null and data_fim is not null and data_inicio <= data_fim)),
  check ((sucesso is null) = (terminado_em is null))
);
create unique index ux_openfinance_protocolos_unique_id on public.openfinance_protocolos (unique_id);
create index ix_openfinance_protocolos_conta on public.openfinance_protocolos (conta_permitida_id, tipo, criado_em desc);

alter table public.openfinance_protocolos enable row level security;
create policy openfinance_protocolos_select on public.openfinance_protocolos for select to authenticated using (public.tenant_ok(cliente_id));
revoke all on public.openfinance_protocolos from public, anon, authenticated;
grant select on public.openfinance_protocolos to authenticated;
grant all on public.openfinance_protocolos to service_role;

-- ─── 4. as funções internas ──────────────────────────────────────────────────────────────────────────────────────────────────────
-- 4.1 o pagador: cadastra (depois do POST /api/v1/payer com a MANAGEMENT); já existe vivo = devolve o existente, nada muda
create function public._fn_openfinance_pagador_gravar(p_cliente uuid, p_ambiente text, p_chave text, p_nome text, p_documento_tipo text,
  p_documento_final4 text, p_autor uuid, p_simular boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v openfinance_pagadores;
begin
  if p_cliente is null or p_autor is null or coalesce(p_ambiente, '') not in ('producao', 'homologacao')
     or coalesce(p_chave, '') !~ '^[A-Za-z0-9_-]{1,64}$' or coalesce(p_nome, '') = '' or coalesce(p_documento_tipo, '') not in ('cpf', 'cnpj') then
    raise exception 'OPENFINANCE: pedido inválido.' using errcode = '22023';
  end if;
  select * into v from openfinance_pagadores where ativo and cliente_id = p_cliente and ambiente = p_ambiente;
  if v.id is not null then
    return jsonb_build_object('ok', true, 'novo', false, 'id', v.id, 'chave_interna', v.chave_interna, 'simulado', p_simular);
  end if;
  if exists (select 1 from openfinance_pagadores where chave_interna = p_chave) then
    raise exception 'OPENFINANCE: esta chave interna já foi usada por outro pagador.' using errcode = '23505';
  end if;
  if p_simular then
    return jsonb_build_object('ok', true, 'novo', true, 'simulado', true, 'chave_interna', p_chave);
  end if;
  insert into openfinance_pagadores (cliente_id, ambiente, chave_interna, nome, documento_tipo, documento_final4, payer_cadastrado_em, criado_por)
  values (p_cliente, p_ambiente, p_chave, left(p_nome, 120), p_documento_tipo,
          case when p_documento_final4 ~ '^[0-9]{4}$' then p_documento_final4 end, now(), p_autor)
  returning * into v;
  insert into openfinance_eventos (origem, evento, item_id, client_user_id, cliente_id, autor, resultado)
  values ('agroinblue', 'agroinblue/pagador_cadastrado', p_chave, p_cliente::text, p_cliente, p_autor, format('tecnospeed · %s', p_ambiente));
  return jsonb_build_object('ok', true, 'novo', true, 'simulado', false, 'id', v.id, 'chave_interna', v.chave_interna);
end $$;
revoke all on function public._fn_openfinance_pagador_gravar(uuid, text, text, text, text, text, uuid, boolean) from public, anon, authenticated;
grant execute on function public._fn_openfinance_pagador_gravar(uuid, text, text, text, text, text, uuid, boolean) to service_role;

-- 4.2 a chave do pagador foi gravada no cofre (a Lambda testou no /oauth/token e só então gravou): só o registro, nunca o valor
create function public._fn_openfinance_operational_marcar(p_pagador uuid, p_autor uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v openfinance_pagadores; v_troca boolean;
begin
  if p_pagador is null or p_autor is null then raise exception 'OPENFINANCE: pedido inválido.' using errcode = '22023'; end if;
  select * into v from openfinance_pagadores where id = p_pagador and ativo for update;
  if v.id is null then raise exception 'OPENFINANCE: pagador inexistente ou desligado.' using errcode = '22023'; end if;
  v_troca := v.operational_cadastrada_em is not null;
  update openfinance_pagadores set operational_cadastrada_em = now(), operational_por = p_autor,
         operational_trocas = operational_trocas + case when v_troca then 1 else 0 end
   where id = p_pagador returning * into v;
  insert into openfinance_eventos (origem, evento, item_id, client_user_id, cliente_id, autor, resultado)
  values ('agroinblue', case when v_troca then 'agroinblue/chave_trocada' else 'agroinblue/chave_cadastrada' end,
          v.chave_interna, v.cliente_id::text, v.cliente_id, p_autor, format('tecnospeed · %s', v.ambiente));
  return jsonb_build_object('ok', true, 'troca', v_troca, 'cadastrada_em', v.operational_cadastrada_em, 'ambiente', v.ambiente);
end $$;
revoke all on function public._fn_openfinance_operational_marcar(uuid, uuid) from public, anon, authenticated;
grant execute on function public._fn_openfinance_operational_marcar(uuid, uuid) to service_role;

-- 4.3 a conta (ou o cartão) da TecnoSpeed: depois do POST /api/v1/account (devolve o accountHash); p_final4 do cartão = linha CREDIT
create function public._fn_openfinance_tecnospeed_conta_gravar(p_pagador uuid, p_account_hash text, p_tipo text, p_final4 text, p_rotulo text,
  p_conta_bancaria uuid, p_status text, p_link boolean, p_autor uuid, p_simular boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  g openfinance_pagadores; v openfinance_contas_permitidas; v_account text; v_dono uuid;
begin
  if p_pagador is null or p_autor is null or coalesce(p_account_hash, '') !~ '^[A-Za-z0-9_-]{1,100}$' or coalesce(p_tipo, '') not in ('BANK', 'CREDIT')
     or coalesce(p_rotulo, '') = '' or (p_tipo = 'CREDIT' and coalesce(p_final4, '') !~ '^[0-9]{4}$') then
    raise exception 'OPENFINANCE: pedido inválido.' using errcode = '22023';
  end if;
  select * into g from openfinance_pagadores where id = p_pagador and ativo;
  if g.id is null then raise exception 'OPENFINANCE: pagador inexistente ou desligado.' using errcode = '22023'; end if;
  if p_conta_bancaria is not null then
    select cliente_id into v_dono from financeiro_contas_bancarias where id = p_conta_bancaria;
    if v_dono is distinct from g.cliente_id then raise exception 'OPENFINANCE: a conta do sistema não é deste cliente.' using errcode = '42501'; end if;
  end if;
  v_account := case when p_tipo = 'CREDIT' then p_account_hash || '#cc' || p_final4 else p_account_hash end;
  select * into v from openfinance_contas_permitidas where ativo and account_id = v_account;
  if v.id is not null and (v.provedor <> 'tecnospeed' or v.pagador_id <> p_pagador) then
    raise exception 'OPENFINANCE: esta conta do banco já está ligada a outro pagador.' using errcode = '23505';
  end if;
  if p_simular then
    return jsonb_build_object('ok', true, 'simulado', true, 'novo', v.id is null, 'account_id', v_account);
  end if;
  if v.id is null then
    insert into openfinance_contas_permitidas (cliente_id, item_id, account_id, tipo, final4, rotulo, conta_bancaria_id, criado_por,
                                               provedor, ambiente, pagador_id, status_of, status_em, link_gerado_em)
    values (g.cliente_id, g.chave_interna, v_account, p_tipo, case when p_final4 ~ '^[0-9]{4}$' then p_final4 end, left(p_rotulo, 80),
            p_conta_bancaria, p_autor, 'tecnospeed', g.ambiente, g.id, left(nullif(p_status, ''), 40),
            case when nullif(p_status, '') is not null then now() end, case when p_link then now() end)
    returning * into v;
    insert into openfinance_eventos (origem, evento, item_id, account_id, client_user_id, cliente_id, autor, resultado)
    values ('agroinblue', 'agroinblue/conta_tecnospeed', g.chave_interna, v_account, g.cliente_id::text, g.cliente_id, p_autor,
            format('%s · %s', p_tipo, coalesce(p_status, 'sem estado')));
  else
    update openfinance_contas_permitidas set
      status_of = coalesce(left(nullif(p_status, ''), 40), status_of),
      status_em = case when nullif(p_status, '') is not null then now() else status_em end,
      link_gerado_em = case when p_link then now() else link_gerado_em end
     where id = v.id returning * into v;
  end if;
  return jsonb_build_object('ok', true, 'simulado', false, 'id', v.id, 'account_id', v_account);
end $$;
revoke all on function public._fn_openfinance_tecnospeed_conta_gravar(uuid, text, text, text, text, uuid, text, boolean, uuid, boolean) from public, anon, authenticated;
grant execute on function public._fn_openfinance_tecnospeed_conta_gravar(uuid, text, text, text, text, uuid, text, boolean, uuid, boolean) to service_role;

-- 4.4 o LIMITE (a prévia, nada grava): 4 com sucesso no dia de Brasília E 6 h desde o último com sucesso, por conta e tipo; um em
--     andamento (criado há menos de 30 min, sem fim) também segura — dois cliques não gastam dois créditos
create function public._fn_openfinance_protocolo_reservar(p_conta uuid, p_tipo text, p_agora timestamptz default now())
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v openfinance_contas_permitidas; v_hoje date; n int; v_ultimo timestamptz; v_andando timestamptz; v_proxima timestamptz;
begin
  if p_conta is null or coalesce(p_tipo, '') not in ('BANK', 'CREDIT_CARD') then raise exception 'OPENFINANCE: pedido inválido.' using errcode = '22023'; end if;
  select * into v from openfinance_contas_permitidas where id = p_conta and ativo and provedor = 'tecnospeed';
  if v.id is null then raise exception 'OPENFINANCE: conta do banco não permitida.' using errcode = '42501'; end if;
  v_hoje := (p_agora at time zone 'America/Sao_Paulo')::date;
  select count(*) into n from openfinance_protocolos
   where conta_permitida_id = p_conta and tipo = p_tipo and sucesso and (criado_em at time zone 'America/Sao_Paulo')::date = v_hoje;
  select max(criado_em) into v_ultimo from openfinance_protocolos where conta_permitida_id = p_conta and tipo = p_tipo and sucesso;
  select max(criado_em) into v_andando from openfinance_protocolos
   where conta_permitida_id = p_conta and tipo = p_tipo and sucesso is null and criado_em > p_agora - interval '30 minutes';
  if v_andando is not null then
    return jsonb_build_object('ok', false, 'motivo', 'em_andamento', 'desde', v_andando, 'feitos_hoje', n);
  end if;
  if n >= 4 then
    v_proxima := ((v_hoje + 1)::timestamp at time zone 'America/Sao_Paulo');
    return jsonb_build_object('ok', false, 'motivo', 'limite_do_dia', 'proxima_em', v_proxima, 'feitos_hoje', n);
  end if;
  if v_ultimo is not null and v_ultimo > p_agora - interval '6 hours' then
    v_proxima := v_ultimo + interval '6 hours';
    return jsonb_build_object('ok', false, 'motivo', 'intervalo_6h', 'proxima_em', v_proxima, 'feitos_hoje', n);
  end if;
  return jsonb_build_object('ok', true, 'feitos_hoje', n, 'restam_hoje', 4 - n);
end $$;
revoke all on function public._fn_openfinance_protocolo_reservar(uuid, text, timestamptz) from public, anon, authenticated;
grant execute on function public._fn_openfinance_protocolo_reservar(uuid, text, timestamptz) to service_role;

-- 4.5 o protocolo criado (o POST deu o uniqueId): grava; a reserva é conferida DE NOVO aqui (a borda pode ter corrido)
create function public._fn_openfinance_protocolo_registrar(p_conta uuid, p_tipo text, p_final4 text, p_unique_id text, p_inicio date, p_fim date,
  p_hoje boolean, p_autor uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v openfinance_contas_permitidas; r jsonb; p openfinance_protocolos;
begin
  if p_autor is null or coalesce(p_unique_id, '') !~ '^[A-Za-z0-9_-]{1,128}$' then raise exception 'OPENFINANCE: pedido inválido.' using errcode = '22023'; end if;
  select * into v from openfinance_contas_permitidas where id = p_conta and ativo and provedor = 'tecnospeed' for update;
  if v.id is null then raise exception 'OPENFINANCE: conta do banco não permitida.' using errcode = '42501'; end if;
  select * into p from openfinance_protocolos where unique_id = p_unique_id;
  if p.id is not null then
    if p.conta_permitida_id <> p_conta then raise exception 'OPENFINANCE: protocolo de outra conta.' using errcode = '23505'; end if;
    return jsonb_build_object('ok', true, 'novo', false, 'id', p.id);
  end if;
  r := _fn_openfinance_protocolo_reservar(p_conta, p_tipo);
  if not (r->>'ok')::boolean then
    -- o provedor já criou (o uniqueId existe lá): grava mesmo assim, com o aviso — nunca perder o protocolo que gastou crédito
    r := r || jsonb_build_object('aviso', 'registrado fora da reserva');
  end if;
  insert into openfinance_protocolos (cliente_id, conta_permitida_id, tipo, cartao_final4, unique_id, data_inicio, data_fim, hoje, criado_por)
  values (v.cliente_id, p_conta, p_tipo, case when p_tipo = 'CREDIT_CARD' then p_final4 end, p_unique_id, p_inicio, p_fim, coalesce(p_hoje, false), p_autor)
  returning * into p;
  return jsonb_build_object('ok', true, 'novo', true, 'id', p.id, 'reserva', r);
end $$;
revoke all on function public._fn_openfinance_protocolo_registrar(uuid, text, text, text, date, date, boolean, uuid) from public, anon, authenticated;
grant execute on function public._fn_openfinance_protocolo_registrar(uuid, text, text, text, date, date, boolean, uuid) to service_role;

-- 4.6 o resultado do protocolo (o GET): status do provedor, sucesso, contagens; terminado não volta atrás
create function public._fn_openfinance_protocolo_atualizar(p_unique_id text, p_status text, p_sucesso boolean, p_motivo text,
  p_n_transacoes int, p_n_repetidas int)
returns jsonb language plpgsql security definer set search_path = public as $$
declare p openfinance_protocolos;
begin
  if coalesce(p_unique_id, '') = '' or coalesce(p_status, '') = '' then raise exception 'OPENFINANCE: pedido inválido.' using errcode = '22023'; end if;
  select * into p from openfinance_protocolos where unique_id = p_unique_id for update;
  if p.id is null then raise exception 'OPENFINANCE: protocolo desconhecido.' using errcode = '22023'; end if;
  if p.sucesso is not null then
    return jsonb_build_object('ok', true, 'mudou', false, 'sucesso', p.sucesso, 'status', p.status);
  end if;
  update openfinance_protocolos set status = left(p_status, 40), sucesso = p_sucesso, motivo = left(p_motivo, 300),
         n_transacoes = coalesce(p_n_transacoes, n_transacoes), n_repetidas = coalesce(p_n_repetidas, n_repetidas),
         terminado_em = case when p_sucesso is not null then now() end
   where id = p.id returning * into p;
  return jsonb_build_object('ok', true, 'mudou', true, 'sucesso', p.sucesso, 'status', p.status);
end $$;
revoke all on function public._fn_openfinance_protocolo_atualizar(text, text, boolean, text, int, int) from public, anon, authenticated;
grant execute on function public._fn_openfinance_protocolo_atualizar(text, text, boolean, text, int, int) to service_role;
