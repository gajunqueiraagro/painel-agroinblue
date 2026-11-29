-- CONTADOR-CONTATOS-01 119320 — ensaio: a migration + as provas numa transação só, como `authenticated` (claims de usuário real) no cliente
-- Teste (43f32d07); termina em RAISE 'OK…' (nada fica). Dados FICTÍCIOS.
set local statement_timeout = '25s';
-- CONTADOR-CONTATOS-01 (Gabriel 29/11 12:04, aprovado com D1/D2/D3): o ESCRITÓRIO de contabilidade do cliente é o `fiscal_contador` que já
-- existe (FISCAL F-B; um por cliente, versionado; 0 linhas e sem tela até hoje) — nada de 2º cadastro. Este lote:
--   (1) D1: o CNPJ/CPF do escritório fica OPCIONAL (o LCDPR avisa quando faltar); ganha cidade e UF;
--   (2) as ÁREAS (`contabil_areas`: lista fixa, editável só pelo admin) — Fiscal/Notas e GTA · Folha/eSocial · Rebanho/declaração ao órgão ·
--       IR/ITR/LCDPR · Contábil/balanço · Geral; quem usa: Declaração (rebanho), Notas 90D (fiscal), Folha (folha), LCDPR (ir);
--   (3) os CONTATOS do escritório (`contabil_contatos`, presos ao cliente): nome, e-mail, telefone/WhatsApp, áreas (várias); inativar nunca apaga.
-- Escrita só pelas RPCs (prévia por p_simular; trilha no audit_log, como o contador); leitura por tenant. Funções nascem fechadas.
set lock_timeout = '2s';

do $$
begin
  if to_regclass('public.contabil_contatos') is not null or to_regclass('public.contabil_areas') is not null then
    raise exception 'CONTADOR-CONTATOS 119320: as tabelas já existem: refazer.';
  end if;
  if md5(pg_get_functiondef('public.fn_fiscal_contador_gravar'::regproc)) <> 'a4688485cbbac1547d224d513f4728c2' then
    raise exception 'CONTADOR-CONTATOS 119320: fn_fiscal_contador_gravar mudou: refazer.';
  end if;
end $$;

-- (1) o escritório: documento opcional (o CHECK de validade segue valendo quando há documento), cidade e UF
alter table public.fiscal_contador alter column documento drop not null;
-- o CHECK de hoje é `_fn_cpf_cnpj_valido(documento)`, que dá FALSE (não nulo) para documento nulo: troca pelo "vazio ou válido" (ensaio 29/11)
alter table public.fiscal_contador drop constraint fiscal_contador_documento_check;
alter table public.fiscal_contador add constraint fiscal_contador_documento_check check (documento is null or public._fn_cpf_cnpj_valido(documento));
alter table public.fiscal_contador add column cidade text check (cidade is null or btrim(cidade) <> ''),
                                   add column uf text check (uf is null or uf ~ '^[A-Z]{2}$');

create or replace function public.fn_fiscal_contador_gravar(p_cliente_id uuid, p_dados jsonb, p_simular boolean default true)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare
  a public.fiscal_contador; v_doc text; v_fone text; v_depois jsonb;
begin
  if p_cliente_id is null or not coalesce(public.tenant_ok(p_cliente_id), false) then
    raise exception using errcode = '42501', message = 'Você não tem acesso a este cliente.';
  end if;
  if p_dados is null or jsonb_typeof(p_dados) <> 'object' then raise exception 'Informe os dados do escritório.'; end if;
  v_doc := nullif(regexp_replace(coalesce(p_dados->>'documento', ''), '\D', '', 'g'), '');
  if btrim(coalesce(p_dados->>'nome', '')) = '' then raise exception 'Informe o nome do escritório.'; end if;
  if v_doc is not null and not public._fn_cpf_cnpj_valido(v_doc) then raise exception 'CNPJ/CPF do escritório inválido (deixe em branco se não souber).'; end if;
  v_fone := nullif(regexp_replace(coalesce(p_dados->>'fone', ''), '\D', '', 'g'), '');
  v_depois := jsonb_build_object('nome', btrim(p_dados->>'nome'), 'documento', v_doc, 'crc', nullif(btrim(coalesce(p_dados->>'crc', '')), ''),
    'email', nullif(btrim(coalesce(p_dados->>'email', '')), ''), 'fone', v_fone,
    'cidade', nullif(btrim(coalesce(p_dados->>'cidade', '')), ''), 'uf', nullif(upper(btrim(coalesce(p_dados->>'uf', ''))), ''));
  select * into a from public.fiscal_contador where cliente_id = p_cliente_id and substituida_em is null;
  if p_simular then
    return jsonb_build_object('simulado', true, 'gravado', false,
      'antes', case when a.id is null then null else jsonb_build_object('nome', a.nome, 'documento', a.documento, 'crc', a.crc, 'email', a.email,
        'fone', a.fone, 'cidade', a.cidade, 'uf', a.uf) end,
      'depois', v_depois);
  end if;
  if a.id is not null then update public.fiscal_contador set substituida_em = now() where id = a.id; end if;
  insert into public.fiscal_contador (cliente_id, nome, documento, crc, email, fone, cidade, uf, criado_por)
  values (p_cliente_id, v_depois->>'nome', v_doc, v_depois->>'crc', v_depois->>'email', v_fone, v_depois->>'cidade', v_depois->>'uf', auth.uid());
  insert into public.audit_log (cliente_id, usuario_id, modulo, acao, tabela_origem, registro_id, resumo, dados_anteriores, dados_novos, via)
  values (p_cliente_id, auth.uid(), 'fiscal', 'editou', 'fiscal_contador', p_cliente_id, 'escritório de contabilidade do cliente',
    case when a.id is null then null else to_jsonb(a) end, v_depois, public._fn_trilha_via());
  return jsonb_build_object('simulado', false, 'gravado', true);
end $$;

-- (2) as áreas
create table public.contabil_areas (
  codigo text primary key check (codigo ~ '^[a-z]{2,20}$'),
  rotulo text not null check (btrim(rotulo) <> '' and length(rotulo) <= 60),
  ordem  int  not null,
  ativo  boolean not null default true
);
insert into public.contabil_areas (codigo, rotulo, ordem) values
  ('fiscal', 'Fiscal / Notas e GTA', 1), ('folha', 'Folha de pagamento / eSocial', 2), ('rebanho', 'Rebanho / declaração ao órgão', 3),
  ('ir', 'IR / ITR / LCDPR', 4), ('contabil', 'Contábil / balanço', 5), ('geral', 'Geral', 6);
alter table public.contabil_areas enable row level security;
create policy contabil_areas_ler on public.contabil_areas for select to authenticated using (true);
revoke all on public.contabil_areas from public, anon, authenticated;
grant select on public.contabil_areas to authenticated;
grant all on public.contabil_areas to service_role;

create function public.fn_contabil_area_gravar(p_codigo text, p_rotulo text, p_ordem int, p_ativo boolean, p_simular boolean default true)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare a public.contabil_areas;
begin
  if auth.uid() is null or not public.is_admin_agroinblue(auth.uid()) then
    raise exception using errcode = '42501', message = 'Só a equipe AgroinBlue edita as áreas da contabilidade.';
  end if;
  select * into a from public.contabil_areas where codigo = p_codigo;
  if p_simular then return jsonb_build_object('simulado', true, 'antes', to_jsonb(a), 'depois',
    jsonb_build_object('codigo', p_codigo, 'rotulo', btrim(p_rotulo), 'ordem', p_ordem, 'ativo', p_ativo)); end if;
  insert into public.contabil_areas (codigo, rotulo, ordem, ativo) values (p_codigo, btrim(p_rotulo), p_ordem, p_ativo)
  on conflict (codigo) do update set rotulo = excluded.rotulo, ordem = excluded.ordem, ativo = excluded.ativo;
  insert into public.audit_log (usuario_id, modulo, acao, tabela_origem, resumo, dados_anteriores, dados_novos, via)
  values (auth.uid(), 'fiscal', 'editou', 'contabil_areas', 'área da contabilidade ' || p_codigo, to_jsonb(a),
    jsonb_build_object('codigo', p_codigo, 'rotulo', btrim(p_rotulo), 'ordem', p_ordem, 'ativo', p_ativo), public._fn_trilha_via());
  return jsonb_build_object('simulado', false, 'gravado', true);
end $$;

-- (3) os contatos do escritório (presos ao cliente: o escritório é um por cliente)
create table public.contabil_contatos (
  id          uuid primary key default gen_random_uuid(),
  cliente_id  uuid not null references public.clientes (id),
  nome        text not null check (btrim(nome) <> '' and length(nome) <= 120),
  email       text check (email is null or email ~* '^[^@[:space:],;]+@[^@[:space:],;]+[.][^@[:space:],;]+$'),
  fone        text check (fone is null or fone ~ '^[0-9]{10,15}$'),
  areas       text[] not null default '{}',
  ativo       boolean not null default true,
  criado_em   timestamptz not null default now(), criado_por uuid,
  alterado_em timestamptz not null default now(), alterado_por uuid
);
create index contabil_contatos_cliente_ix on public.contabil_contatos (cliente_id) where ativo;
comment on table public.contabil_contatos is 'CONTADOR-CONTATOS-01: os contatos do escritório de contabilidade do cliente (fiscal_contador), por área. Escrita só por fn_contabil_contato_gravar.';
alter table public.contabil_contatos enable row level security;
create policy contabil_contatos_ler on public.contabil_contatos for select to authenticated using (public.tenant_ok(cliente_id));
revoke all on public.contabil_contatos from public, anon, authenticated;
grant select on public.contabil_contatos to authenticated;
grant all on public.contabil_contatos to service_role;

create function public.fn_contabil_contato_gravar(p_cliente_id uuid, p_id uuid, p_dados jsonb, p_simular boolean default true)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare
  a public.contabil_contatos; v_areas text[]; v_ruim text; v_fone text; v_email text; v_depois jsonb; v_id uuid;
begin
  if p_cliente_id is null or not coalesce(public.tenant_ok(p_cliente_id), false) then
    raise exception using errcode = '42501', message = 'Você não tem acesso a este cliente.';
  end if;
  if p_dados is null or jsonb_typeof(p_dados) <> 'object' then raise exception 'Informe os dados do contato.'; end if;
  if p_id is not null then
    select * into a from public.contabil_contatos where id = p_id for update;
    if a.id is null or a.cliente_id <> p_cliente_id then raise exception using errcode = '42501', message = 'Contato não encontrado neste cliente.'; end if;
  end if;
  if btrim(coalesce(p_dados->>'nome', '')) = '' then raise exception 'Informe o nome do contato.'; end if;
  v_email := nullif(lower(btrim(coalesce(p_dados->>'email', ''))), '');
  if v_email is not null and v_email !~* '^[^@[:space:],;]+@[^@[:space:],;]+[.][^@[:space:],;]+$' then raise exception 'E-mail do contato inválido.'; end if;
  v_fone := nullif(regexp_replace(coalesce(p_dados->>'fone', ''), '\D', '', 'g'), '');
  if v_fone is not null and v_fone !~ '^[0-9]{10,15}$' then raise exception 'Telefone com DDD (10 a 15 dígitos).'; end if;
  select coalesce(array_agg(distinct x order by x), '{}') into v_areas
    from jsonb_array_elements_text(case when jsonb_typeof(p_dados->'areas') = 'array' then p_dados->'areas' else '[]'::jsonb end) x;
  select string_agg(x, ', ') into v_ruim from unnest(v_areas) x where not exists (select 1 from public.contabil_areas ar where ar.codigo = x and ar.ativo);
  if v_ruim is not null then raise exception 'Área desconhecida: %.', v_ruim; end if;
  v_depois := jsonb_build_object('nome', btrim(p_dados->>'nome'), 'email', v_email, 'fone', v_fone, 'areas', to_jsonb(v_areas),
    'ativo', coalesce((p_dados->>'ativo')::boolean, true));
  if p_simular then return jsonb_build_object('simulado', true, 'gravado', false, 'antes', case when a.id is null then null else to_jsonb(a) end, 'depois', v_depois); end if;
  if a.id is null then
    insert into public.contabil_contatos (cliente_id, nome, email, fone, areas, ativo, criado_por, alterado_por)
    values (p_cliente_id, v_depois->>'nome', v_email, v_fone, v_areas, (v_depois->>'ativo')::boolean, auth.uid(), auth.uid()) returning id into v_id;
  else
    update public.contabil_contatos set nome = v_depois->>'nome', email = v_email, fone = v_fone, areas = v_areas, ativo = (v_depois->>'ativo')::boolean,
           alterado_em = now(), alterado_por = auth.uid()
     where id = a.id;
    v_id := a.id;
  end if;
  insert into public.audit_log (cliente_id, usuario_id, modulo, acao, tabela_origem, registro_id, resumo, dados_anteriores, dados_novos, via)
  values (p_cliente_id, auth.uid(), 'fiscal', case when a.id is null then 'criou' else 'editou' end, 'contabil_contatos', v_id,
    'contato da contabilidade ' || (v_depois->>'nome'), case when a.id is null then null else to_jsonb(a) end, v_depois, public._fn_trilha_via());
  return jsonb_build_object('simulado', false, 'gravado', true, 'id', v_id);
end $$;

revoke all on function public.fn_contabil_area_gravar(text, text, int, boolean, boolean) from public, anon;
grant execute on function public.fn_contabil_area_gravar(text, text, int, boolean, boolean) to authenticated;
revoke all on function public.fn_contabil_contato_gravar(uuid, uuid, jsonb, boolean) from public, anon;
grant execute on function public.fn_contabil_contato_gravar(uuid, uuid, jsonb, boolean) to authenticated;
do $$
declare c uuid := '43f32d07-dba8-4670-900c-bf645440c04a'; r jsonb; v_id uuid; n int; ok boolean;
begin
  /* como o ADMIN (tenant_ok de todo cliente) */
  perform set_config('request.jwt.claims', '{"sub":"7bd0b6ad-2527-4be1-af58-f2cc0c0edd8e","role":"authenticated"}', true);
  execute 'set local role authenticated';
  r := fn_fiscal_contador_gravar(c, '{"nome":"Escritório Teste","cidade":"Cidade Teste","uf":"ms"}'::jsonb, true);
  if r->'depois'->>'documento' is not null or r->'depois'->>'uf' <> 'MS' then raise exception 'FALHOU T1 prévia: %', r; end if;
  r := fn_fiscal_contador_gravar(c, '{"nome":"Escritório Teste","cidade":"Cidade Teste","uf":"MS"}'::jsonb, false);   -- D1: sem CNPJ grava
  select count(*) into n from fiscal_contador where cliente_id = c and substituida_em is null and documento is null and cidade = 'Cidade Teste';
  if n <> 1 then raise exception 'FALHOU T1: escritório sem CNPJ não gravou'; end if;
  ok := false; begin perform fn_fiscal_contador_gravar(c, '{"nome":"X","documento":"11111111111111"}'::jsonb, false); exception when others then ok := true; end;
  if not ok then raise exception 'FALHOU T2: CNPJ inválido gravou'; end if;
  r := fn_contabil_contato_gravar(c, null, '{"nome":"Fulano","email":"Fulano@Escritorio.test","fone":"(67) 99999-0000","areas":["rebanho","ir","rebanho"]}'::jsonb, false);
  v_id := (r->>'id')::uuid;
  select count(*) into n from contabil_contatos where id = v_id and email = 'fulano@escritorio.test' and fone = '67999990000' and areas = '{ir,rebanho}';
  if n <> 1 then raise exception 'FALHOU T3: contato'; end if;
  ok := false; begin perform fn_contabil_contato_gravar(c, null, '{"nome":"B","areas":["marketing"]}'::jsonb, false); exception when others then ok := sqlerrm like 'Área desconhecida%'; end;
  if not ok then raise exception 'FALHOU T4: área desconhecida gravou'; end if;
  ok := false; begin perform fn_contabil_contato_gravar(c, null, '{"nome":"B","email":"b@x"}'::jsonb, false); exception when others then ok := true; end;
  if not ok then raise exception 'FALHOU T5: e-mail inválido gravou'; end if;
  r := fn_contabil_contato_gravar(c, v_id, '{"nome":"Fulano","ativo":false}'::jsonb, false);           -- inativar = nunca apaga
  select count(*) into n from contabil_contatos where id = v_id and not ativo;
  if n <> 1 then raise exception 'FALHOU T6: inativar'; end if;
  select count(*) into n from audit_log where tabela_origem = 'contabil_contatos' and registro_id = v_id;
  if n <> 2 then raise exception 'FALHOU T7: trilha (%)', n; end if;
  /* como um usuário de OUTRO cliente: não vê, não grava (42501), não edita área */
  perform set_config('request.jwt.claims', '{"sub":"9e07dfb1-27f1-4fd7-8f0e-605e4ed56e70","role":"authenticated"}', true);
  select count(*) into n from contabil_contatos where cliente_id = c;
  if n <> 0 then raise exception 'FALHOU T8: outro cliente vê %', n; end if;
  ok := false; begin perform fn_contabil_contato_gravar(c, null, '{"nome":"Z"}'::jsonb, false); exception when sqlstate '42501' then ok := true; end;
  if not ok then raise exception 'FALHOU T9: outro cliente gravou'; end if;
  ok := false; begin perform fn_contabil_area_gravar('geral', 'Geral', 6, true, false); exception when sqlstate '42501' then ok := true; end;
  if not ok then raise exception 'FALHOU T10: não admin editou área'; end if;
  select count(*) into n from contabil_areas where ativo;
  if n <> 6 then raise exception 'FALHOU T11: áreas %', n; end if;
  raise exception 'OK 119320: escritório sem CNPJ (D1) + cidade/UF; CNPJ inválido recusado; contato com áreas (distintas), e-mail/fone normalizados; área desconhecida e e-mail inválido recusados; inativar não apaga; trilha 2; outro cliente não vê nem grava; só admin edita área; 6 áreas (nada fica)';
end $$;
