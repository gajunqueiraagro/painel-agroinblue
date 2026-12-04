-- VG-AREA-FONTE-UNICA-01 (C) — Gabriel 04/12/2026 07:47: o TALHÃO DA SAFRA SEGUE O PASTO.
-- ⚠ POR QUE: P5A (101 ha) e P5B (86,1 ha) foram encerrados em 30/09/2026 e juntados no P5 (187,1 ha, desde 01/10); os talhões de amendoim
--   da safra 26/27 ficaram "plantada" nos dois pastos encerrados e a Visão geral contou 187 ha duas vezes (cartão Lavoura 466 × 279).
--   E os cards de fechamento dos piquetes P6-B e P6-C (grupo P6, abertos em out/26) passavam a trava `trg_card_nao_e_piquete`, que só olhava
--   INSERT e troca de pasto: fechar um deles contaria a área do piquete junto com a do P6.
-- O QUE MUDA:
--   1. a trilha do talhão aceita 'encerrar' e 'passar' (antes só 'plantio');
--   2. `fn_agri_talhoes_encerrar` / `fn_agri_talhoes_passar` (simular antes; motivo; trilha) — o gesto de tirar o talhão de um pasto que acabou;
--   3. A REGRA NO BANCO, NA MESMA OPERAÇÃO: (a) encerrar um pasto (data_fim) com talhão VIVO de safra que passa do fim RECUSA no fim da transação
--      (gatilho de restrição adiado) — quem junta/encerra passa ou encerra o talhão no mesmo gesto; (b) talhão vivo não entra (nem volta) em
--      pasto que acaba antes da safra;
--   4. o card de piquete também não FECHA nem muda de status (a trava passa a olhar `status`).
-- "Vivo" = ativo, sem colheita real, numa safra que termina depois do fim do pasto. Nada se apaga: encerrar = `ativo = false` + motivo + trilha.
set lock_timeout = '2s';

-- 1. a trilha do talhão
alter table public.agri_safra_area_trilha drop constraint agri_safra_area_trilha_acao_check;
alter table public.agri_safra_area_trilha add constraint agri_safra_area_trilha_acao_check
  check (acao = any (array['plantio'::text, 'encerrar'::text, 'passar'::text]));

-- os talhões vivos que sobram num pasto encerrado (interna)
create or replace function public._fn_talhoes_vivos_no_pasto_encerrado(p_pasto uuid)
returns table (safra_area_id uuid, cultura text, variedade text, area_plantada_ha numeric, safra text, safra_fim date, pasto text, pasto_fim date)
language sql stable security definer set search_path to 'pg_catalog', 'public'
as $$
  select a.id, a.cultura, a.variedade, a.area_plantada_ha, coalesce(s.codigo, s.nome), s.data_fim, p.nome, p.data_fim
    from public.agri_safra_area a
    join public.pastos p on p.id = a.pasto_id
    join public.financeiro_safras s on s.id = a.safra_id
   where a.pasto_id = p_pasto and a.ativo and a.data_colheita_real is null
     and p.data_fim is not null and (s.data_fim is null or s.data_fim > p.data_fim)
$$;
revoke all on function public._fn_talhoes_vivos_no_pasto_encerrado(uuid) from public, anon, authenticated;

create or replace function public._fn_frase_talhoes_vivos(p_pasto uuid)
returns text language sql stable security definer set search_path to 'pg_catalog', 'public'
as $$
  select format('O pasto %s termina em %s, mas segue com talhão plantado numa safra que passa dessa data: %s. Passe o talhão ao pasto novo ou encerre-o na mesma operação. Nada foi gravado.',
           min(t.pasto), to_char(min(t.pasto_fim), 'DD/MM/YYYY'),
           string_agg(format('%s%s %s ha (safra %s)', t.cultura, coalesce(' ' || t.variedade, ''), replace(trim_scale(t.area_plantada_ha)::text, '.', ','), t.safra), '; ' order by t.cultura))
    from public._fn_talhoes_vivos_no_pasto_encerrado(p_pasto) t
  having count(*) > 0  -- sem talhão vivo = nulo (o agregado sem linha devolveria uma frase vazia e recusaria todo encerramento)
$$;
revoke all on function public._fn_frase_talhoes_vivos(uuid) from public, anon, authenticated;

-- 2. os gestos (interno + RPC com simular)
create or replace function public._fn_agri_talhoes_encerrar_exec(p_talhoes uuid[], p_motivo text)
returns integer language plpgsql security definer set search_path to 'pg_catalog', 'public'
as $$
declare a public.agri_safra_area%rowtype; n integer := 0;
begin
  for a in select * from public.agri_safra_area where id = any (p_talhoes) and ativo order by id loop
    update public.agri_safra_area
       set ativo = false, updated_at = now(),
           observacoes = concat_ws(' · ', nullif(btrim(observacoes), ''), format('encerrado em %s: %s', to_char(now(), 'DD/MM/YYYY'), p_motivo))
     where id = a.id;
    insert into public.agri_safra_area_trilha (cliente_id, safra_area_id, acao, antes, depois, autor, autor_nome, via)
    values (a.cliente_id, a.id, 'encerrar', jsonb_build_object('ativo', true, 'pasto_id', a.pasto_id),
            jsonb_build_object('ativo', false, 'motivo', p_motivo), auth.uid(),
            (select nullif(btrim(pr.nome), '') from public.profiles pr where pr.user_id = auth.uid() limit 1), public._fn_trilha_via());
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public._fn_agri_talhoes_encerrar_exec(uuid[], text) from public, anon, authenticated;

create or replace function public.fn_agri_talhoes_encerrar(p_talhoes uuid[], p_motivo text, p_simular boolean default true)
returns jsonb language plpgsql security definer set search_path to 'pg_catalog', 'public'
as $$
declare v_cli uuid; v_lista jsonb;
begin
  if p_talhoes is null or cardinality(p_talhoes) = 0 then raise exception using errcode = 'P0001', message = 'Escolha o talhão. Nada foi gravado.'; end if;
  if nullif(btrim(coalesce(p_motivo, '')), '') is null then raise exception using errcode = 'P0001', message = 'Informe o motivo. Nada foi gravado.'; end if;
  if (select count(*) from public.agri_safra_area where id = any (p_talhoes)) <> cardinality(p_talhoes) then
    raise exception using errcode = 'P0001', message = 'Talhão da safra não encontrado. Nada foi gravado.';
  end if;
  for v_cli in select distinct cliente_id from public.agri_safra_area where id = any (p_talhoes) loop
    if not coalesce(public.tenant_ok(v_cli), false) then raise exception using errcode = '42501', message = 'acesso negado ao cliente'; end if;
  end loop;
  select coalesce(jsonb_agg(jsonb_build_object('safra_area_id', a.id, 'pasto', p.nome, 'cultura', a.cultura, 'area_plantada_ha', a.area_plantada_ha,
           'ja_encerrado', not a.ativo) order by p.nome), '[]'::jsonb)
    into v_lista from public.agri_safra_area a join public.pastos p on p.id = a.pasto_id where a.id = any (p_talhoes);
  if p_simular then return jsonb_build_object('simulado', true, 'gravado', false, 'talhoes', v_lista); end if;
  return jsonb_build_object('simulado', false, 'gravado', true, 'encerrados', public._fn_agri_talhoes_encerrar_exec(p_talhoes, btrim(p_motivo)), 'talhoes', v_lista);
end $$;
revoke all on function public.fn_agri_talhoes_encerrar(uuid[], text, boolean) from public, anon;
grant execute on function public.fn_agri_talhoes_encerrar(uuid[], text, boolean) to authenticated;

create or replace function public.fn_agri_talhoes_passar(p_talhoes uuid[], p_destino uuid, p_motivo text, p_simular boolean default true)
returns jsonb language plpgsql security definer set search_path to 'pg_catalog', 'public'
as $$
declare a public.agri_safra_area%rowtype; d public.pastos%rowtype; v_lista jsonb := '[]'::jsonb;
begin
  if p_talhoes is null or cardinality(p_talhoes) = 0 then raise exception using errcode = 'P0001', message = 'Escolha o talhão. Nada foi gravado.'; end if;
  if nullif(btrim(coalesce(p_motivo, '')), '') is null then raise exception using errcode = 'P0001', message = 'Informe o motivo. Nada foi gravado.'; end if;
  select * into d from public.pastos where id = p_destino;
  if not found then raise exception using errcode = 'P0001', message = 'Pasto de destino não encontrado. Nada foi gravado.'; end if;
  if not coalesce(public.tenant_ok(d.cliente_id), false) then raise exception using errcode = '42501', message = 'acesso negado ao cliente'; end if;
  for a in select * from public.agri_safra_area where id = any (p_talhoes) order by id loop
    if a.cliente_id <> d.cliente_id then raise exception using errcode = '42501', message = 'acesso negado ao cliente'; end if;
    if not a.ativo then raise exception using errcode = 'P0001', message = 'Este talhão foi tirado da safra. Nada foi gravado.'; end if;
    if exists (select 1 from public.agri_safra_area x where x.id <> a.id and x.safra_id = a.safra_id and x.pasto_id = d.id
                  and x.cultura = a.cultura and x.variedade is not distinct from a.variedade) then
      raise exception using errcode = 'P0001', message = format('O pasto %s já tem %s%s nesta safra: encerre um dos dois. Nada foi gravado.',
        d.nome, a.cultura, coalesce(' do cultivar "' || a.variedade || '"', ''));
    end if;
    v_lista := v_lista || jsonb_build_object('safra_area_id', a.id, 'de', (select nome from public.pastos where id = a.pasto_id), 'para', d.nome,
      'cultura', a.cultura, 'area_plantada_ha', a.area_plantada_ha);
  end loop;
  if jsonb_array_length(v_lista) <> cardinality(p_talhoes) then raise exception using errcode = 'P0001', message = 'Talhão da safra não encontrado. Nada foi gravado.'; end if;
  if p_simular then return jsonb_build_object('simulado', true, 'gravado', false, 'talhoes', v_lista); end if;
  for a in select * from public.agri_safra_area where id = any (p_talhoes) order by id loop
    update public.agri_safra_area set pasto_id = d.id, updated_at = now(),
           observacoes = concat_ws(' · ', nullif(btrim(observacoes), ''), format('passado ao pasto %s em %s: %s', d.nome, to_char(now(), 'DD/MM/YYYY'), btrim(p_motivo)))
     where id = a.id;
    insert into public.agri_safra_area_trilha (cliente_id, safra_area_id, acao, antes, depois, autor, autor_nome, via)
    values (a.cliente_id, a.id, 'passar', jsonb_build_object('pasto_id', a.pasto_id), jsonb_build_object('pasto_id', d.id, 'motivo', btrim(p_motivo)),
            auth.uid(), (select nullif(btrim(pr.nome), '') from public.profiles pr where pr.user_id = auth.uid() limit 1), public._fn_trilha_via());
  end loop;
  return jsonb_build_object('simulado', false, 'gravado', true, 'talhoes', v_lista);
end $$;
revoke all on function public.fn_agri_talhoes_passar(uuid[], uuid, text, boolean) from public, anon;
grant execute on function public.fn_agri_talhoes_passar(uuid[], uuid, text, boolean) to authenticated;

-- 3a. encerrar pasto com talhão vivo: recusa NO FIM DA TRANSAÇÃO (o gesto de juntar/encerrar tem a transação inteira para passar/encerrar o talhão)
create or replace function public._fn_pasto_encerrado_sem_talhao_vivo()
returns trigger language plpgsql security definer set search_path to 'pg_catalog', 'public'
as $$
declare v_frase text;
begin
  v_frase := public._fn_frase_talhoes_vivos(new.id);
  if v_frase is not null then raise exception using errcode = 'P0001', message = v_frase; end if;
  return null;
end $$;
revoke all on function public._fn_pasto_encerrado_sem_talhao_vivo() from public, anon, authenticated;

create constraint trigger trg_pasto_encerrado_sem_talhao_vivo
  after update of data_fim on public.pastos
  deferrable initially deferred
  for each row when (new.data_fim is not null and new.data_fim is distinct from old.data_fim)
  execute function public._fn_pasto_encerrado_sem_talhao_vivo();

-- 3b. talhão vivo não entra (nem volta, nem muda de safra) num pasto que acaba antes da safra
create or replace function public._fn_talhao_so_em_pasto_vigente()
returns trigger language plpgsql security definer set search_path to 'pg_catalog', 'public'
as $$
declare v_frase text;
begin
  if not new.ativo or new.data_colheita_real is not null then return new; end if;
  if exists (select 1 from public._fn_talhoes_vivos_no_pasto_encerrado(new.pasto_id) t where t.safra_area_id = new.id)
     or exists (select 1 from public.pastos p join public.financeiro_safras s on s.id = new.safra_id
                 where p.id = new.pasto_id and p.data_fim is not null and (s.data_fim is null or s.data_fim > p.data_fim)) then
    select format('O pasto %s terminou em %s, antes do fim da safra: o talhão vai no pasto que está no lugar dele. Nada foi gravado.',
                  p.nome, to_char(p.data_fim, 'DD/MM/YYYY')) into v_frase from public.pastos p where p.id = new.pasto_id;
    raise exception using errcode = 'P0001', message = v_frase;
  end if;
  return new;
end $$;
revoke all on function public._fn_talhao_so_em_pasto_vigente() from public, anon, authenticated;

create trigger trg_talhao_so_em_pasto_vigente
  before insert or update of pasto_id, ativo, safra_id on public.agri_safra_area
  for each row execute function public._fn_talhao_so_em_pasto_vigente();

-- 4. o card de piquete não fecha nem muda de status (a trava de 116xxx só olhava INSERT e troca de pasto)
create or replace trigger trg_card_nao_e_piquete
  before insert or update of pasto_id, status on public.fechamento_pastos
  for each row execute function public._fn_card_nao_e_piquete();
