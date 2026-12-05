-- FORMA-PAGAMENTO-PADRAO-01 · 20261028114640 — O CATÁLOGO ÚNICO DAS FORMAS DE PAGAMENTO (Code 2; proposta aprovada, Gabriel 03/12 06:45, D1–D5).
-- · Dono: `financeiro_formas_pagamento` (código · nome gravado · sigla · ordem · cor · tPag da NF-e · grafias antigas). Leitura para quem está
--   logado; escrita só por migration.
-- · Normaliza o que está gravado em 3 colunas — `financeiro_lancamentos_v2.forma_pagamento`, `financeiro_recorrencias.forma_pagamento`,
--   `financeiro_contratos.forma_pagamento` — para o NOME do catálogo, com BACKUP linha a linha (`financeiro_forma_padrao_backup`) e desfazer.
--   D1 TED/DOC/Transferência Bancária → Transferência · D2 PIX/Transferência Bancária → PIX · D3 Débito em Conta/Cartão de Débito → Débito em
--   conta, Debito Auto → Débito automático · D4 Cheque entra · D5 'Débito' → 'Débito em conta'.
-- · FICA FORA (vocabulário próprio): `financeiro_fornecedores.tipo_recebimento` e `financeiro_fornecedor_contas.forma` (como o fornecedor
--   RECEBE: PIX/Transferência Bancária, com CHECK), OC, liberações, seguros, fatura do cartão. O contrato que copia o tipo de recebimento do
--   fornecedor passa pelo gatilho ('Transferência Bancária' → 'Transferência').
-- · Gatilho nas 3 tabelas: a grafia antiga vira o nome; o que não está no catálogo é RECUSADO ('Forma de pagamento fora do catálogo: x').
--   Sem FK de propósito: as 69 funções que gravam a coluna ficam como estão (as que gravam valor fixo usam 'PIX', 'Boleto', 'Cartão de
--   crédito', que são nomes do catálogo). No UPDATE só olha quando a forma MUDA.
-- · `editado_manual` NÃO acende: a normalização usa o mesmo interruptor da correção de forma (`app.correcao_forma_cartao` = 'on', já no
--   `mark_financeiro_lancamento_v2_editado_manual`). Medido no proto (03/12): nenhuma linha a normalizar é importação histórica, tem aprovação
--   viva ou pagamento agendado no banco — nenhuma trava recusa.
set local lock_timeout = '2s';

-- (1) o catálogo
create table public.financeiro_formas_pagamento (
  codigo text primary key check (codigo ~ '^[a-z_]+$'),
  nome text not null unique check (btrim(nome) = nome and nome <> ''),
  sigla text not null,
  ordem smallint not null unique,
  cor text not null check (cor ~ '^#[0-9a-f]{6}$'),
  ativo boolean not null default true,
  tpag_nfe text[] not null default '{}',
  grafias text[] not null default '{}',
  created_at timestamptz not null default now()
);
alter table public.financeiro_formas_pagamento enable row level security;
revoke all on table public.financeiro_formas_pagamento from public, anon, authenticated;
grant select on table public.financeiro_formas_pagamento to authenticated;
create policy financeiro_formas_pagamento_ler on public.financeiro_formas_pagamento for select to authenticated using (true);

insert into public.financeiro_formas_pagamento (codigo, nome, sigla, ordem, cor, tpag_nfe, grafias) values
  ('pix',               'PIX',               'Pix',    1, '#0d9488', '{17}', '{"PIX/Transferência Bancária","PIX/Transferência"}'),
  ('boleto',            'Boleto',            'Bol',    2, '#d97706', '{15}', '{}'),
  ('cartao_credito',    'Cartão de crédito', 'Cartão', 3, '#db2777', '{03}', '{"Cartão","Cartão de Credito","Cartao de Credito","Crédito","Credito"}'),
  ('debito_automatico', 'Débito automático', 'DA',     4, '#7c3aed', '{}',   '{"Debito Automatico","Debito Auto","Débito Auto"}'),
  ('debito_conta',      'Débito em conta',   'Déb.',   5, '#4f46e5', '{04}', '{"Débito","Debito","Debito em Conta","Cartão de Débito","Cartao de Debito"}'),
  ('transferencia',     'Transferência',     'TED',    6, '#2563eb', '{18}', '{"TED","DOC","DOC/TED","Transferência Bancária","Transferencia","Transferencia Bancaria"}'),
  ('dinheiro',          'Dinheiro',          'Din.',   7, '#64748b', '{01}', '{}'),
  ('cheque',            'Cheque',            'Chq.',   8, '#64748b', '{02}', '{}'),
  ('outro',             'Outro',             'Outro',  9, '#64748b', '{}',   '{}');

-- uma grafia (sem caixa) aponta para UMA forma só; e nenhum tPag em duas formas
do $$
begin
  if exists (select g from (select codigo, lower(nome) g from public.financeiro_formas_pagamento
                            union all select codigo, lower(x) from public.financeiro_formas_pagamento, unnest(grafias) x) t group by g having count(distinct codigo) > 1) then
    raise exception 'FORMA 114640: uma grafia aponta para duas formas.';
  end if;
  if exists (select t from public.financeiro_formas_pagamento, unnest(tpag_nfe) t group by t having count(*) > 1) then
    raise exception 'FORMA 114640: um tPag em duas formas.';
  end if;
end $$;

-- (2) a forma canônica de um texto (nome ou grafia, sem caixa); vazio = null; desconhecido volta como veio (o gatilho recusa)
create or replace function public._fn_forma_pagamento_canonica(p text)
returns text language sql stable set search_path = pg_catalog, public as $$
  select case when nullif(btrim(coalesce(p, '')), '') is null then null else coalesce(
    (select f.nome from public.financeiro_formas_pagamento f
      where lower(f.nome) = lower(btrim(p)) or lower(btrim(p)) = any (select lower(g) from unnest(f.grafias) g) limit 1),
    btrim(p)) end
$$;
revoke all on function public._fn_forma_pagamento_canonica(text) from public, anon;
grant execute on function public._fn_forma_pagamento_canonica(text) to authenticated, service_role;

-- (3) o backup da normalização (e de um desfazer)
create table public.financeiro_forma_padrao_backup (
  id bigint generated always as identity primary key,
  lote text not null check (lote like 'forma_padrao:%'),
  tabela text not null check (tabela in ('financeiro_lancamentos_v2', 'financeiro_recorrencias', 'financeiro_contratos')),
  registro_id uuid not null,
  cliente_id uuid,
  forma_antes text not null,
  forma_nova text not null,
  feito_em timestamptz not null default clock_timestamp(),
  desfeito_em timestamptz
);
create index financeiro_forma_padrao_backup_lote_idx on public.financeiro_forma_padrao_backup (lote);
alter table public.financeiro_forma_padrao_backup enable row level security;
revoke all on table public.financeiro_forma_padrao_backup from public, anon, authenticated;
grant select on table public.financeiro_forma_padrao_backup to authenticated;
create policy financeiro_forma_padrao_backup_ler on public.financeiro_forma_padrao_backup
  for select to authenticated using (cliente_id is not null and public.tenant_ok(cliente_id));

-- (4) a normalização (uma vez, aqui): só a coluna da forma muda
do $$
declare v_op text := 'forma_padrao:20261028114640'; v_n int; v_fora int;
begin
  insert into public.financeiro_forma_padrao_backup (lote, tabela, registro_id, cliente_id, forma_antes, forma_nova)
  select v_op, 'financeiro_lancamentos_v2', l.id, l.cliente_id, l.forma_pagamento, public._fn_forma_pagamento_canonica(l.forma_pagamento)
    from public.financeiro_lancamentos_v2 l
   where nullif(btrim(coalesce(l.forma_pagamento, '')), '') is not null
     and public._fn_forma_pagamento_canonica(l.forma_pagamento) is distinct from l.forma_pagamento
  union all
  select v_op, 'financeiro_recorrencias', r.id, r.cliente_id, r.forma_pagamento, public._fn_forma_pagamento_canonica(r.forma_pagamento)
    from public.financeiro_recorrencias r
   where nullif(btrim(coalesce(r.forma_pagamento, '')), '') is not null
     and public._fn_forma_pagamento_canonica(r.forma_pagamento) is distinct from r.forma_pagamento
  union all
  select v_op, 'financeiro_contratos', c.id, c.cliente_id, c.forma_pagamento, public._fn_forma_pagamento_canonica(c.forma_pagamento)
    from public.financeiro_contratos c
   where nullif(btrim(coalesce(c.forma_pagamento, '')), '') is not null
     and public._fn_forma_pagamento_canonica(c.forma_pagamento) is distinct from c.forma_pagamento;

  /* o que sobra FORA do catálogo depois da troca: o lote para (ninguém fica com forma que o gatilho recusaria sem saber) */
  select count(*) into v_fora from public.financeiro_forma_padrao_backup b
   where b.lote = v_op and not exists (select 1 from public.financeiro_formas_pagamento f where f.nome = b.forma_nova);
  if v_fora > 0 then raise exception 'FORMA 114640: % linhas com forma fora do catálogo — mapear antes.', v_fora; end if;

  perform set_config('app.via', 'sistema:forma_padrao', true);
  perform set_config('app.correcao_forma_cartao', 'on', true);
  perform set_config('app.forma_pela_conta_off', 'on', true);
  update public.financeiro_lancamentos_v2 l set forma_pagamento = b.forma_nova
    from public.financeiro_forma_padrao_backup b where b.lote = v_op and b.tabela = 'financeiro_lancamentos_v2' and l.id = b.registro_id;
  update public.financeiro_recorrencias r set forma_pagamento = b.forma_nova
    from public.financeiro_forma_padrao_backup b where b.lote = v_op and b.tabela = 'financeiro_recorrencias' and r.id = b.registro_id;
  update public.financeiro_contratos c set forma_pagamento = b.forma_nova
    from public.financeiro_forma_padrao_backup b where b.lote = v_op and b.tabela = 'financeiro_contratos' and c.id = b.registro_id;
  perform set_config('app.forma_pela_conta_off', 'off', true);
  perform set_config('app.correcao_forma_cartao', 'off', true);

  /* a trilha: UMA linha por cliente (o audit_log exige o cliente) */
  insert into public.audit_log (cliente_id, usuario_id, modulo, acao, tabela_origem, registro_id, resumo, dados_anteriores, dados_novos, via)
  select b.cliente_id, null, 'financeiro', 'editou', 'financeiro_formas_pagamento', null,
         format('Forma de pagamento: %s registros passaram ao nome do catálogo único', count(*)),
         (select jsonb_object_agg(x.forma_antes, x.n) from (select b2.forma_antes, count(*) n from public.financeiro_forma_padrao_backup b2
            where b2.lote = v_op and b2.cliente_id = b.cliente_id group by 1) x),
         jsonb_build_object('gesto', 'forma_padrao', 'operacao', v_op, 'registros', count(*)), 'sistema:forma_padrao'
    from public.financeiro_forma_padrao_backup b
   where b.lote = v_op and b.cliente_id is not null
   group by b.cliente_id;
  select count(*) into v_n from public.financeiro_forma_padrao_backup where lote = v_op and cliente_id is null;
  if v_n > 0 then raise exception 'FORMA 114640: % registros sem cliente — a trilha não os cobre.', v_n; end if;
end $$;

-- (5) o gatilho: grafia antiga vira o nome; fora do catálogo é recusado
create or replace function public._fn_forma_pagamento_catalogo_trg()
returns trigger language plpgsql set search_path = pg_catalog, public as $$
declare v text;
begin
  if tg_op = 'UPDATE' and new.forma_pagamento is not distinct from old.forma_pagamento then return new; end if;
  if nullif(btrim(coalesce(new.forma_pagamento, '')), '') is null then new.forma_pagamento := null; return new; end if;
  v := public._fn_forma_pagamento_canonica(new.forma_pagamento);
  if not exists (select 1 from public.financeiro_formas_pagamento f where f.nome = v and f.ativo) then
    raise exception 'Forma de pagamento fora do catálogo: %', new.forma_pagamento using errcode = '23514';
  end if;
  new.forma_pagamento := v;
  return new;
end $$;
revoke all on function public._fn_forma_pagamento_catalogo_trg() from public, anon;

create trigger trg_zz_forma_pagamento_catalogo before insert or update on public.financeiro_lancamentos_v2
  for each row execute function public._fn_forma_pagamento_catalogo_trg();
create trigger trg_zz_forma_pagamento_catalogo before insert or update on public.financeiro_recorrencias
  for each row execute function public._fn_forma_pagamento_catalogo_trg();
create trigger trg_zz_forma_pagamento_catalogo before insert or update on public.financeiro_contratos
  for each row execute function public._fn_forma_pagamento_catalogo_trg();

-- (6) o desfazer da normalização (admin AgroinBlue; prévia por padrão). Volta só o que AINDA está como o lote deixou.
--     ⚠ A grafia antiga volta pelo backup com o gatilho LIGADO, que a trocaria de novo: o desfazer só faz sentido depois de tirar os gatilhos
--       (a migration de reversão faz as duas coisas). Por isso aqui ele só MEDE (quantos voltariam) e não grava.
create or replace function public.fn_forma_padrao_desfazer_previa()
returns jsonb language plpgsql stable security definer set search_path = pg_catalog, public as $$
begin
  if not coalesce(public.is_admin_agroinblue(auth.uid()), false) then
    raise exception using errcode = '42501', message = 'Rotina do admin AgroinBlue.';
  end if;
  return (select jsonb_build_object('registros', count(*), 'voltariam', count(*) filter (where atual = b.forma_nova))
    from public.financeiro_forma_padrao_backup b
    cross join lateral (select case b.tabela
        when 'financeiro_lancamentos_v2' then (select l.forma_pagamento from public.financeiro_lancamentos_v2 l where l.id = b.registro_id)
        when 'financeiro_recorrencias' then (select r.forma_pagamento from public.financeiro_recorrencias r where r.id = b.registro_id)
        else (select c.forma_pagamento from public.financeiro_contratos c where c.id = b.registro_id) end as atual) a
   where b.lote = 'forma_padrao:20261028114640' and b.desfeito_em is null);
end $$;
revoke all on function public.fn_forma_padrao_desfazer_previa() from public, anon;
grant execute on function public.fn_forma_padrao_desfazer_previa() to authenticated, service_role;
