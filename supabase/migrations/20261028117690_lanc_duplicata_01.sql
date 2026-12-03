-- LANC-DUPLICATA-01 (Gabriel 02/12 10:06: mock v1 + D1–D5 como recomendado) — a MESMA compra lançada em duas contas (a NF na C/C e o "verificar…" do
-- cartão/extrato): o banco ACHA o par (uma regra só, usada pela lista, pelo modal e pela fatura do Code 5) e JUNTA em um gesto, com trilha e desfazer.
--   1. a REGRA (D1, forte): mesmo cliente e tipo (entrada/saída, nunca transferência), não cancelados, CONTAS diferentes, valor ±1% (mín. R$ 0,01),
--      até 45 dias (vencimento, senão competência), não conciliados os dois; E (a) a mesma NF nos dois, ou (b) MESMO fornecedor com UM lado com
--      documento e o outro SEM. Fornecedor diferente com mesmo valor NÃO é par (ruído: 71 no NJ). O par marcado "é outro" (D2) não volta.
--   2. fn_lancamento_duplicatas(cliente, ids)            os pares dos lançamentos pedidos (a lista: só a página; o Resumo: um)
--   3. fn_lancamento_duplicatas_previa(…)                 os candidatos de um lançamento AINDA NÃO GRAVADO (o modal, antes do Salvar)
--   4. fn_lancamentos_juntar(fica, sai, motivo, simular)  D4: FICA o que tem o documento (descrição, fornecedor, classificação, documentos, competência);
--      dele recebe do outro a conta, o vencimento, a situação, a data e a forma de pagamento e os VÍNCULOS do extrato; o valor do outro quando ele
--      já foi pago (realizado). O outro é CANCELADO "juntado com …" (nunca apagado). Trilha em financeiro_lancamento_juncoes.
--   5. fn_lancamentos_juntar_desfazer(juncao, simular)    volta os dois como estavam (se o que ficou não mudou depois)
--   6. fn_lancamentos_nao_e_o_mesmo(a, b, simular)        D2: o par "é outro" nunca mais avisa
-- Os gatilhos de hoje continuam valendo: pagamento agendado no banco, parcela de compra parcelada e OC realizada recusam com a frase deles.
-- Sem dado de cliente.
set lock_timeout = '2s';

do $$
begin
  if to_regclass('public.financeiro_lancamento_juncoes') is not null or to_regclass('public.financeiro_lancamento_pares_distintos') is not null then
    raise exception 'LANC-DUPLICATA-01: as tabelas já existem: refazer.';
  end if;
end $$;

create table public.financeiro_lancamento_juncoes (
  id               uuid primary key default gen_random_uuid(),
  cliente_id       uuid not null references public.clientes(id),
  fica_id          uuid not null references public.financeiro_lancamentos_v2(id),
  sai_id           uuid not null references public.financeiro_lancamentos_v2(id),
  fica_antes       jsonb not null,
  sai_antes        jsonb not null,
  vinculos         uuid[] not null default '{}',
  motivo           text not null check (length(btrim(motivo)) >= 3),
  por              uuid,
  em               timestamptz not null default now(),
  desfeito_em      timestamptz,
  desfeito_por     uuid,
  check (fica_id <> sai_id)
);
create index ix_lanc_juncoes_fica on public.financeiro_lancamento_juncoes (fica_id);
create index ix_lanc_juncoes_sai on public.financeiro_lancamento_juncoes (sai_id);
alter table public.financeiro_lancamento_juncoes enable row level security;
create policy financeiro_lancamento_juncoes_select on public.financeiro_lancamento_juncoes for select to authenticated using (public.tenant_ok(cliente_id));
revoke all on public.financeiro_lancamento_juncoes from public, anon, authenticated;
grant select on public.financeiro_lancamento_juncoes to authenticated;
grant all on public.financeiro_lancamento_juncoes to service_role;

create table public.financeiro_lancamento_pares_distintos (
  cliente_id  uuid not null references public.clientes(id),
  a_id        uuid not null references public.financeiro_lancamentos_v2(id),
  b_id        uuid not null references public.financeiro_lancamentos_v2(id),
  por         uuid,
  em          timestamptz not null default now(),
  primary key (a_id, b_id),
  check (a_id < b_id)
);
alter table public.financeiro_lancamento_pares_distintos enable row level security;
create policy financeiro_lancamento_pares_distintos_select on public.financeiro_lancamento_pares_distintos for select to authenticated using (public.tenant_ok(cliente_id));
revoke all on public.financeiro_lancamento_pares_distintos from public, anon, authenticated;
grant select on public.financeiro_lancamento_pares_distintos to authenticated;
grant all on public.financeiro_lancamento_pares_distintos to service_role;

-- o lançamento tem documento? (o nº próprio ou um anexo vivo, próprio ou ligado)
create function public._fn_lanc_tem_documento(p_lancamento uuid, p_numero text) returns boolean
language sql stable set search_path = public as $$
  select nullif(btrim(coalesce(p_numero, '')), '') is not null and btrim(p_numero) !~ '^[-–—]+$'
      or exists (select 1 from financeiro_lancamento_documentos d where d.lancamento_id = p_lancamento and d.cancelado = false)
      or exists (select 1 from financeiro_documento_vinculos v join financeiro_lancamento_documentos d on d.id = v.documento_id
                  where v.lancamento_id = p_lancamento and d.cancelado = false)
$$;
revoke all on function public._fn_lanc_tem_documento(uuid, text) from public, anon;
grant execute on function public._fn_lanc_tem_documento(uuid, text) to authenticated;

-- a REGRA (pura, sobre os campos): o par é "provavelmente o mesmo"?
create function public._fn_duplicata_provavel(
  a_tipo text, a_fav uuid, a_valor numeric, a_data date, a_conta uuid, a_nf text, a_doc boolean, a_conc boolean,
  b_tipo text, b_fav uuid, b_valor numeric, b_data date, b_conta uuid, b_nf text, b_doc boolean, b_conc boolean) returns boolean
language sql immutable set search_path = public as $$
  select coalesce(
    a_tipo = b_tipo and a_tipo <> '3-Transferências'
    and a_conta is not null and b_conta is not null and a_conta <> b_conta
    and abs(abs(a_valor) - abs(b_valor)) <= greatest(abs(a_valor) * 0.01, 0.01)
    and abs(a_data - b_data) <= 45
    and not (a_conc and b_conc)
    and ( (nullif(regexp_replace(coalesce(a_nf, ''), '\D', '', 'g'), '') is not null
           and ltrim(regexp_replace(a_nf, '\D', '', 'g'), '0') = ltrim(regexp_replace(coalesce(b_nf, ''), '\D', '', 'g'), '0'))
       or (a_fav is not null and a_fav = b_fav and a_doc <> b_doc) ),
    false)
$$;
revoke all on function public._fn_duplicata_provavel(text, uuid, numeric, date, uuid, text, boolean, boolean, text, uuid, numeric, date, uuid, text, boolean, boolean) from public, anon;
grant execute on function public._fn_duplicata_provavel(text, uuid, numeric, date, uuid, text, boolean, boolean, text, uuid, numeric, date, uuid, text, boolean, boolean) to authenticated;

-- os candidatos de um lançamento (gravado ou não) — o miolo das duas leituras
create function public._fn_duplicatas_de(p_cliente uuid, p_excluir uuid, p_tipo text, p_fav uuid, p_valor numeric, p_data date, p_conta uuid,
  p_nf text, p_doc boolean, p_conc boolean)
returns table (par_id uuid, descricao text, valor numeric, conta_id uuid, status text, vencimento date, numero_documento text, tem_documento boolean,
               conciliado boolean, fornecedor text)
language sql stable set search_path = public as $$
  select o.id, o.descricao, o.valor, o.conta_bancaria_id, o.status_transacao, coalesce(o.data_vencimento, o.data_competencia), o.numero_documento,
         public._fn_lanc_tem_documento(o.id, o.numero_documento),
         exists (select 1 from conciliacao_bancaria_itens c where c.lancamento_id = o.id and c.desfeito_em is null),
         f.nome
    from financeiro_lancamentos_v2 o
    left join financeiro_fornecedores f on f.id = o.favorecido_id
   where o.cliente_id = p_cliente and o.cancelado is not true and o.id is distinct from p_excluir
     and o.tipo_operacao = p_tipo and o.conta_bancaria_id is distinct from p_conta
     and abs(o.valor) between abs(p_valor) * 0.99 - 0.01 and abs(p_valor) * 1.01 + 0.01
     and coalesce(o.data_vencimento, o.data_competencia) between p_data - 45 and p_data + 45
     and (o.favorecido_id = p_fav or nullif(regexp_replace(coalesce(p_nf, ''), '\D', '', 'g'), '') is not null)
     and not exists (select 1 from financeiro_lancamento_pares_distintos d
                      where d.a_id = least(o.id, p_excluir) and d.b_id = greatest(o.id, p_excluir))
     and public._fn_duplicata_provavel(
           p_tipo, p_fav, p_valor, p_data, p_conta, p_nf, p_doc, p_conc,
           o.tipo_operacao, o.favorecido_id, o.valor, coalesce(o.data_vencimento, o.data_competencia), o.conta_bancaria_id, o.numero_documento,
           public._fn_lanc_tem_documento(o.id, o.numero_documento),
           exists (select 1 from conciliacao_bancaria_itens c where c.lancamento_id = o.id and c.desfeito_em is null))
   order by abs(coalesce(o.data_vencimento, o.data_competencia) - p_data), o.id
   limit 5
$$;
revoke all on function public._fn_duplicatas_de(uuid, uuid, text, uuid, numeric, date, uuid, text, boolean, boolean) from public, anon, authenticated;

-- 2. os pares dos lançamentos pedidos
create function public.fn_lancamento_duplicatas(p_cliente uuid, p_ids uuid[])
returns table (lancamento_id uuid, par_id uuid, descricao text, valor numeric, conta_id uuid, status text, vencimento date, numero_documento text,
               tem_documento boolean, conciliado boolean, fornecedor text)
language plpgsql stable security definer set search_path = public as $$
begin
  if p_cliente is null or not coalesce(public.tenant_ok(p_cliente), false) then
    raise exception using errcode = '42501', message = 'sem acesso a este cliente';
  end if;
  if p_ids is null or cardinality(p_ids) = 0 then return; end if;
  if cardinality(p_ids) > 500 then raise exception using errcode = '22023', message = 'no máximo 500 lançamentos por pedido'; end if;
  return query
  select l.id, d.*
    from financeiro_lancamentos_v2 l
    cross join lateral public._fn_duplicatas_de(l.cliente_id, l.id, l.tipo_operacao, l.favorecido_id, l.valor,
      coalesce(l.data_vencimento, l.data_competencia), l.conta_bancaria_id, l.numero_documento, public._fn_lanc_tem_documento(l.id, l.numero_documento),
      exists (select 1 from conciliacao_bancaria_itens c where c.lancamento_id = l.id and c.desfeito_em is null)) d
   where l.id = any (p_ids) and l.cliente_id = p_cliente and l.cancelado is not true;
end $$;
revoke all on function public.fn_lancamento_duplicatas(uuid, uuid[]) from public, anon;
grant execute on function public.fn_lancamento_duplicatas(uuid, uuid[]) to authenticated;

-- 3. os candidatos de um lançamento ainda NÃO gravado (o modal antes do Salvar; em edição, p_excluir = o próprio id)
create function public.fn_lancamento_duplicatas_previa(p_cliente uuid, p_excluir uuid, p_tipo text, p_favorecido uuid, p_valor numeric, p_data date,
  p_conta uuid, p_numero_documento text, p_tem_documento boolean)
returns table (par_id uuid, descricao text, valor numeric, conta_id uuid, status text, vencimento date, numero_documento text, tem_documento boolean,
               conciliado boolean, fornecedor text)
language plpgsql stable security definer set search_path = public as $$
begin
  if p_cliente is null or not coalesce(public.tenant_ok(p_cliente), false) then
    raise exception using errcode = '42501', message = 'sem acesso a este cliente';
  end if;
  if p_tipo is null or p_valor is null or p_data is null or abs(p_valor) < 0.01 then return; end if;
  return query select * from public._fn_duplicatas_de(p_cliente, p_excluir, p_tipo, p_favorecido, p_valor, p_data, p_conta, p_numero_documento,
                                                      coalesce(p_tem_documento, false), false);
end $$;
revoke all on function public.fn_lancamento_duplicatas_previa(uuid, uuid, text, uuid, numeric, date, uuid, text, boolean) from public, anon;
grant execute on function public.fn_lancamento_duplicatas_previa(uuid, uuid, text, uuid, numeric, date, uuid, text, boolean) to authenticated;

-- 4. JUNTAR
create function public.fn_lancamentos_juntar(p_fica uuid, p_sai uuid, p_motivo text, p_simular boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  f financeiro_lancamentos_v2%rowtype; s financeiro_lancamentos_v2%rowtype; v_uid uuid := auth.uid(); v_vinc uuid[]; v_juncao uuid;
  v_valor numeric; v_motivo text := btrim(coalesce(p_motivo, '')); v_doc_f boolean; v_doc_s boolean;
begin
  if p_fica is null or p_sai is null or p_simular is null or p_fica = p_sai then raise exception using errcode = '22023', message = 'pedido inválido'; end if;
  select * into f from financeiro_lancamentos_v2 where id = p_fica for update;
  select * into s from financeiro_lancamentos_v2 where id = p_sai for update;
  if f.id is null or s.id is null then raise exception using errcode = 'P0002', message = 'Um dos lançamentos não existe mais: recarregue.'; end if;
  if f.cliente_id <> s.cliente_id or not coalesce(public.tenant_ok(f.cliente_id), false) then
    raise exception using errcode = '42501', message = 'sem acesso a este registro';
  end if;
  if f.cancelado or s.cancelado then raise exception using errcode = 'P0001', message = 'Um dos dois já está cancelado: nada a juntar.'; end if;
  if f.tipo_operacao <> s.tipo_operacao or f.tipo_operacao = '3-Transferências' then
    raise exception using errcode = 'P0001', message = 'Só se juntam duas saídas ou duas entradas (transferência não).';
  end if;
  if abs(abs(f.valor) - abs(s.valor)) > greatest(abs(f.valor) * 0.01, 0.01) then
    raise exception using errcode = 'P0001', message = format('Os valores são diferentes demais (R$ %s × R$ %s): não é a mesma compra.', abs(f.valor), abs(s.valor));
  end if;
  v_doc_f := public._fn_lanc_tem_documento(f.id, f.numero_documento);
  v_doc_s := public._fn_lanc_tem_documento(s.id, s.numero_documento);
  if not v_doc_f and v_doc_s then
    raise exception using errcode = 'P0001', message = 'Fica o que tem o documento: inverta (o outro tem a NF).';
  end if;
  if length(v_motivo) < 3 then raise exception using errcode = 'P0001', message = 'Diga o motivo de juntar.'; end if;
  select coalesce(array_agg(c.id), '{}') into v_vinc from conciliacao_bancaria_itens c where c.lancamento_id = s.id and c.desfeito_em is null;
  -- o valor: o do outro quando ele já foi pago (o banco manda); senão o do que fica
  v_valor := case when s.status_transacao = 'realizado' then s.valor else f.valor end;
  if p_simular then
    return jsonb_build_object('ok', true, 'simulado', true, 'fica_id', f.id, 'sai_id', s.id, 'vinculos', cardinality(v_vinc),
      'antes', jsonb_build_object('conta_id', f.conta_bancaria_id, 'vencimento', f.data_vencimento, 'status', f.status_transacao,
        'pagamento', f.data_pagamento, 'forma', f.forma_pagamento, 'valor', f.valor),
      'depois', jsonb_build_object('conta_id', s.conta_bancaria_id, 'vencimento', s.data_vencimento, 'status', s.status_transacao,
        'pagamento', s.data_pagamento, 'forma', s.forma_pagamento, 'valor', v_valor),
      'sai_motivo', 'juntado com ' || coalesce(nullif(btrim(f.descricao), ''), 'o lançamento com o documento'));
  end if;
  insert into financeiro_lancamento_juncoes (cliente_id, fica_id, sai_id, fica_antes, sai_antes, vinculos, motivo, por)
  values (f.cliente_id, f.id, s.id, to_jsonb(f), to_jsonb(s), v_vinc, v_motivo, v_uid) returning id into v_juncao;
  -- 1) os vínculos do extrato passam para o que fica (antes de cancelar: o cancelamento desfaz os vínculos do cancelado)
  update conciliacao_bancaria_itens set lancamento_id = f.id where id = any (v_vinc);
  -- 2) o que fica recebe a conta, o vencimento, a situação e o pagamento do outro
  perform set_config('app.motivo', 'juntado: ' || v_motivo, true);
  update financeiro_lancamentos_v2 set conta_bancaria_id = s.conta_bancaria_id, data_vencimento = s.data_vencimento,
         status_transacao = s.status_transacao, data_pagamento = s.data_pagamento, forma_pagamento = s.forma_pagamento, valor = v_valor,
         updated_by = v_uid, updated_at = now()
   where id = f.id;
  -- 3) o outro é cancelado (nunca apagado)
  update financeiro_lancamentos_v2 set cancelado = true, cancelado_em = now(), cancelado_por = v_uid,
         cancelado_motivo = left('juntado com ' || coalesce(nullif(btrim(f.descricao), ''), 'o lançamento com o documento'), 200),
         updated_by = v_uid, updated_at = now()
   where id = s.id;
  perform set_config('app.motivo', '', true);
  return jsonb_build_object('ok', true, 'simulado', false, 'juncao_id', v_juncao, 'fica_id', f.id, 'sai_id', s.id, 'vinculos', cardinality(v_vinc));
end $$;
revoke all on function public.fn_lancamentos_juntar(uuid, uuid, text, boolean) from public, anon;
grant execute on function public.fn_lancamentos_juntar(uuid, uuid, text, boolean) to authenticated;

-- 5. DESFAZER o juntar
create function public.fn_lancamentos_juntar_desfazer(p_juncao uuid, p_simular boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare j financeiro_lancamento_juncoes%rowtype; f financeiro_lancamentos_v2%rowtype; s financeiro_lancamentos_v2%rowtype; v_uid uuid := auth.uid();
begin
  if p_juncao is null or p_simular is null then raise exception using errcode = '22023', message = 'pedido inválido'; end if;
  select * into j from financeiro_lancamento_juncoes where id = p_juncao for update;
  if j.id is null or not coalesce(public.tenant_ok(j.cliente_id), false) then raise exception using errcode = '42501', message = 'sem acesso a este registro'; end if;
  if j.desfeito_em is not null then raise exception using errcode = 'P0001', message = 'Esta junção já foi desfeita.'; end if;
  select * into f from financeiro_lancamentos_v2 where id = j.fica_id for update;
  select * into s from financeiro_lancamentos_v2 where id = j.sai_id for update;
  -- o que ficou não pode ter mudado depois (senão o desfazer apagaria o trabalho de alguém)
  if f.cancelado or f.conta_bancaria_id is distinct from s.conta_bancaria_id or f.status_transacao is distinct from s.status_transacao
     or f.data_vencimento is distinct from s.data_vencimento or not s.cancelado then
    raise exception using errcode = 'P0001', message = 'O lançamento mudou depois da junção: desfaça à mão (a trilha mostra o que era).';
  end if;
  if p_simular then return jsonb_build_object('ok', true, 'simulado', true, 'fica_id', f.id, 'sai_id', s.id, 'vinculos', cardinality(j.vinculos)); end if;
  perform set_config('app.motivo', 'desfeita a junção', true);
  update financeiro_lancamentos_v2 set cancelado = false, cancelado_em = null, cancelado_por = null, cancelado_motivo = null, updated_by = v_uid, updated_at = now()
   where id = s.id;
  update conciliacao_bancaria_itens set lancamento_id = s.id where id = any (j.vinculos) and lancamento_id = f.id and desfeito_em is null;
  update financeiro_lancamentos_v2 set conta_bancaria_id = (j.fica_antes->>'conta_bancaria_id')::uuid, data_vencimento = (j.fica_antes->>'data_vencimento')::date,
         status_transacao = j.fica_antes->>'status_transacao', data_pagamento = (j.fica_antes->>'data_pagamento')::date,
         forma_pagamento = j.fica_antes->>'forma_pagamento', valor = (j.fica_antes->>'valor')::numeric, updated_by = v_uid, updated_at = now()
   where id = f.id;
  update financeiro_lancamento_juncoes set desfeito_em = now(), desfeito_por = v_uid where id = j.id;
  perform set_config('app.motivo', '', true);
  return jsonb_build_object('ok', true, 'simulado', false, 'fica_id', f.id, 'sai_id', s.id);
end $$;
revoke all on function public.fn_lancamentos_juntar_desfazer(uuid, boolean) from public, anon;
grant execute on function public.fn_lancamentos_juntar_desfazer(uuid, boolean) to authenticated;

-- 6. "É outro" (D2)
create function public.fn_lancamentos_nao_e_o_mesmo(p_a uuid, p_b uuid, p_simular boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a financeiro_lancamentos_v2%rowtype; b financeiro_lancamentos_v2%rowtype;
begin
  if p_a is null or p_b is null or p_a = p_b or p_simular is null then raise exception using errcode = '22023', message = 'pedido inválido'; end if;
  select * into a from financeiro_lancamentos_v2 where id = p_a;
  select * into b from financeiro_lancamentos_v2 where id = p_b;
  if a.id is null or b.id is null or a.cliente_id <> b.cliente_id or not coalesce(public.tenant_ok(a.cliente_id), false) then
    raise exception using errcode = '42501', message = 'sem acesso a este registro';
  end if;
  if p_simular then return jsonb_build_object('ok', true, 'simulado', true); end if;
  insert into financeiro_lancamento_pares_distintos (cliente_id, a_id, b_id, por) values (a.cliente_id, least(p_a, p_b), greatest(p_a, p_b), auth.uid())
  on conflict do nothing;
  return jsonb_build_object('ok', true, 'simulado', false);
end $$;
revoke all on function public.fn_lancamentos_nao_e_o_mesmo(uuid, uuid, boolean) from public, anon;
grant execute on function public.fn_lancamentos_nao_e_o_mesmo(uuid, uuid, boolean) to authenticated;
