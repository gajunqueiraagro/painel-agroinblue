-- MAPA pacote 03 — os GRAVADORES da tela do mapa (Gabriel 01/12: MAPA-APAGAR-POLIGONO-01 mock v1 13:36, MAPA-SUBSTITUI-01 mock v1 15:44,
-- regra das 15:22 "o que o lote da Sta. Luzia faz tem de existir NA TELA"). Só FUNÇÕES NOVAS; nenhum dado de cliente; nenhum gravador
-- antigo muda (os de hoje são chamados por dentro e conferidos por md5 abaixo).
--   1. _fn_pasto_uso_registrado(pasto)   o que prende o pasto ao histórico (fechamentos, movimentações, safra, patrimônio, infra, grupo)
--   2. fn_pasto_inativar / fn_pasto_reativar   pasto criado por ENGANO (o import fez pasto para a reserva): sai do cadastro, com motivo e trilha
--      (audit_log pelo `_fn_trilha_cadastro`); com uso registrado RECUSA ("encerre por mês"); reativar é o desfazer
--   3. fn_mapa_apagar_poligono(geo, caminho, tipo_area, motivo, simular)   os 3 caminhos do Apagar de um polígono LIGADO a pasto:
--        'reclassificar' = vira ÁREA (o tipo escolhido) + inativa o pasto · 'inativar' = apaga o polígono + inativa o pasto ·
--        'so_poligono'   = apaga o polígono, o pasto fica SEM MAPA. A prévia (simular) diz se dá para inativar e por quê.
--   4. fn_mapa_substituir(geo, antigos[], campos, mes, motivo, simular)   o polígono SEM VÍNCULO vira um pasto/talhão NOVO "a partir de <mês>"
--      (antigos vazio = o "+ Novo a partir de…") e ENCERRA os antigos no mês anterior (o "Substitui estes a partir de…"); nenhum mês com os
--      dois; mês fechado não muda (a trava de área de hoje); prévia mês × antes/depois.
--   5. fn_pastos_encerrar_lote(pastos[], mes_fim, motivo, simular)   o "Encerrar em lote a partir de…" da lista de pastos sem desenho.
-- Todos: só a equipe (o mapa é só admin, MAPA-SO-ADMIN-01), tenant_ok, motivo, simular antes; tudo ou nada numa transação.
set lock_timeout = '2s';

do $$
begin
  if to_regprocedure('public.fn_pasto_inativar(uuid, text, boolean)') is not null or to_regprocedure('public.fn_mapa_substituir(uuid, uuid[], jsonb, text, text, boolean)') is not null
     or to_regprocedure('public.fn_mapa_apagar_poligono(uuid, text, text, text, boolean)') is not null
     or to_regprocedure('public.fn_pastos_encerrar_lote(uuid[], text, text, boolean)') is not null then
    raise exception 'MAPA-PACOTE-03: as funções já existem: refazer.';
  end if;
  if md5(pg_get_functiondef('public.fn_pasto_ficha_salvar(uuid, integer, jsonb, text, boolean)'::regprocedure)) <> '8b8e44287e396908978a1f172b24c463'
     or md5(pg_get_functiondef('public.fn_pasto_criar(uuid, jsonb, numeric, boolean)'::regprocedure)) <> '4d6f0fae2045a64a68db9bce3fc66e7c'
     or md5(pg_get_functiondef('public.fn_mapa_geometria_classificar(uuid, text, uuid, text, boolean)'::regprocedure)) <> 'adbc86a13f62921d3991754a88839e85'
     or md5(pg_get_functiondef('public.fn_geometria_gravar(uuid, jsonb, boolean)'::regprocedure)) <> '41a9a8fd0644baeb2bc3761f3c56f3a9'
     or md5(pg_get_functiondef('public._fn_pasto_area_trava(uuid, uuid, date)'::regprocedure)) <> '3b77a1e1499a789243a72d9141ea7a1a' then
    raise exception 'MAPA-PACOTE-03: um gravador de hoje mudou desde a leitura: conferir.';
  end if;
end $$;

-- 1. o que prende o pasto ao histórico
create function public._fn_pasto_uso_registrado(p_pasto uuid) returns jsonb
language sql stable security definer set search_path = pg_catalog, public as $$
  select jsonb_build_object(
    'fechamentos', (select count(distinct x.ano_mes) from (
        select fp.ano_mes from public.fechamento_pastos fp where fp.pasto_id = p_pasto
        union all select fp.ano_mes from public.fechamento_pastos_membros m join public.fechamento_pastos fp on fp.id = m.fechamento_pasto_id
                   where m.pasto_id = p_pasto
        union all select null from public.fechamento_alocacoes a where a.pasto_id = p_pasto) x),
    'movimentacoes', (select count(*) from public.pasto_movimentacoes m
        where p_pasto in (m.pasto_id, m.pasto_origem_id, m.pasto_destino_id)),
    'outros', (select count(*) from public.agri_safra_area s where s.pasto_id = p_pasto)
            + (select count(*) from public.patrimonio_bem_pastos b where b.pasto_id = p_pasto)
            + (select count(*) from public.fazenda_infraestruturas i where i.pasto_id = p_pasto)
            + (select count(*) from public.pasto_grupos g where g.pasto_origem_id = p_pasto))
$$;
revoke all on function public._fn_pasto_uso_registrado(uuid) from public, anon, authenticated;

-- a frase de "não dá para inativar" (nula = pode)
create function public._fn_pasto_frase_nao_inativa(p_nome text, p_uso jsonb) returns text
language sql immutable set search_path = pg_catalog, public as $$
  select case when coalesce((p_uso->>'fechamentos')::int, 0) + coalesce((p_uso->>'movimentacoes')::int, 0) + coalesce((p_uso->>'outros')::int, 0) = 0
    then null
    else format('Não dá: o pasto %s tem %s — encerre por mês (vigência) em vez de inativar.', p_nome,
      concat_ws(', ',
        case when (p_uso->>'fechamentos')::int > 0 then (p_uso->>'fechamentos') || case when (p_uso->>'fechamentos')::int = 1 then ' mês fechado' else ' meses fechados' end end,
        case when (p_uso->>'movimentacoes')::int > 0 then (p_uso->>'movimentacoes') || case when (p_uso->>'movimentacoes')::int = 1 then ' movimentação' else ' movimentações' end end,
        case when (p_uso->>'outros')::int > 0 then (p_uso->>'outros') || ' outro(s) vínculo(s) (safra, patrimônio, infraestrutura ou grupo)' end))
  end
$$;
revoke all on function public._fn_pasto_frase_nao_inativa(text, jsonb) from public, anon, authenticated;

-- 2. inativar / reativar
create function public.fn_pasto_inativar(p_pasto uuid, p_motivo text, p_simular boolean)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare p public.pastos%rowtype; v_uso jsonb; v_frase text;
begin
  perform public._fn_mapa_so_admin();
  select * into p from public.pastos where id = p_pasto for update;
  if p.id is null or not coalesce(public.tenant_ok(p.cliente_id), false) then
    raise exception using errcode = '42501', message = 'sem acesso a este registro';
  end if;
  if p_simular is null then raise exception using errcode = '22023', message = 'pedido inválido'; end if;
  if length(btrim(coalesce(p_motivo, ''))) < 3 then raise exception using errcode = 'P0001', message = 'Diga o motivo para inativar o pasto.'; end if;
  if not p.ativo then return jsonb_build_object('ok', true, 'simulado', p_simular, 'sem_mudanca', true, 'pasto_id', p.id); end if;
  v_uso := public._fn_pasto_uso_registrado(p.id);
  v_frase := public._fn_pasto_frase_nao_inativa(p.nome, v_uso);
  if p_simular then
    return jsonb_build_object('ok', true, 'simulado', true, 'pasto_id', p.id, 'nome', p.nome, 'pode', v_frase is null, 'frase', v_frase, 'uso', v_uso);
  end if;
  if v_frase is not null then raise exception using errcode = 'P0001', message = v_frase; end if;
  perform set_config('app.motivo', 'inativado: ' || btrim(p_motivo), true);
  update public.pastos set ativo = false, updated_at = now() where id = p.id;
  perform set_config('app.motivo', '', true);
  return jsonb_build_object('ok', true, 'simulado', false, 'pasto_id', p.id);
end $$;
revoke all on function public.fn_pasto_inativar(uuid, text, boolean) from public, anon;
grant execute on function public.fn_pasto_inativar(uuid, text, boolean) to authenticated;

create function public.fn_pasto_reativar(p_pasto uuid, p_motivo text, p_simular boolean)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare p public.pastos%rowtype;
begin
  perform public._fn_mapa_so_admin();
  select * into p from public.pastos where id = p_pasto for update;
  if p.id is null or not coalesce(public.tenant_ok(p.cliente_id), false) then
    raise exception using errcode = '42501', message = 'sem acesso a este registro';
  end if;
  if p_simular is null then raise exception using errcode = '22023', message = 'pedido inválido'; end if;
  if length(btrim(coalesce(p_motivo, ''))) < 3 then raise exception using errcode = 'P0001', message = 'Diga o motivo para reativar o pasto.'; end if;
  if p.ativo then return jsonb_build_object('ok', true, 'simulado', p_simular, 'sem_mudanca', true, 'pasto_id', p.id); end if;
  if p_simular then return jsonb_build_object('ok', true, 'simulado', true, 'pasto_id', p.id, 'nome', p.nome); end if;
  perform set_config('app.motivo', 'reativado: ' || btrim(p_motivo), true);
  update public.pastos set ativo = true, updated_at = now() where id = p.id;
  perform set_config('app.motivo', '', true);
  return jsonb_build_object('ok', true, 'simulado', false, 'pasto_id', p.id);
end $$;
revoke all on function public.fn_pasto_reativar(uuid, text, boolean) from public, anon;
grant execute on function public.fn_pasto_reativar(uuid, text, boolean) to authenticated;

-- 3. apagar um polígono LIGADO a pasto: os 3 caminhos
create function public.fn_mapa_apagar_poligono(p_geometria uuid, p_caminho text, p_tipo_area text, p_motivo text, p_simular boolean)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare
  g public.fazenda_geometrias%rowtype; p public.pastos%rowtype; v_uso jsonb; v_frase text; v_versao int; v_res jsonb; v_gesto jsonb;
  v_motivo text := btrim(coalesce(p_motivo, ''));
begin
  perform public._fn_mapa_so_admin();
  select * into g from public.fazenda_geometrias where id = p_geometria for update;
  if g.id is null or not coalesce(public.tenant_ok(g.cliente_id), false) then
    raise exception using errcode = '42501', message = 'sem acesso a este registro';
  end if;
  if p_simular is null or p_caminho is null or p_caminho not in ('reclassificar', 'inativar', 'so_poligono') then
    raise exception using errcode = '22023', message = 'pedido inválido';
  end if;
  if length(v_motivo) < 3 then raise exception using errcode = 'P0001', message = 'Diga o motivo para apagar o polígono.'; end if;
  if g.pasto_id is null then raise exception using errcode = 'P0001', message = 'Este polígono não está ligado a pasto: apague-o pela lista.'; end if;
  if p_caminho = 'reclassificar' and (p_tipo_area is null or p_tipo_area in ('pasto', 'outra', 'area_total') or public._fn_mapa_tipo_rotulo(p_tipo_area) is null) then
    raise exception using errcode = 'P0001', message = 'Escolha o tipo de área.';
  end if;
  select * into p from public.pastos where id = g.pasto_id;
  v_uso := public._fn_pasto_uso_registrado(p.id);
  v_frase := public._fn_pasto_frase_nao_inativa(p.nome, v_uso);
  if p_simular then
    return jsonb_build_object('ok', true, 'simulado', true, 'nome', g.nome_original, 'caminho', p_caminho,
      'pasto', jsonb_build_object('id', p.id, 'nome', p.nome, 'area_ha', p.area_produtiva_ha), 'pode_inativar', v_frase is null,
      'frase_inativar', v_frase, 'uso', v_uso);
  end if;
  if p_caminho in ('reclassificar', 'inativar') and v_frase is not null then raise exception using errcode = 'P0001', message = v_frase; end if;

  if p_caminho = 'reclassificar' then
    perform public.fn_mapa_geometria_classificar(g.id, p_tipo_area, null, v_motivo, false);
  else
    -- desliga o vínculo (trilha da classificação) e apaga pelo gesto da edição (trilha + desfazer do polígono)
    perform public.fn_mapa_geometria_classificar(g.id, 'outra', null, v_motivo, false);
    select versao into v_versao from public.fazenda_geometrias where id = g.id;
    v_gesto := jsonb_build_object('acao', 'apagar', 'motivo', v_motivo, 'remover', jsonb_build_array(jsonb_build_object('id', g.id, 'versao', v_versao)));
    v_res := public.fn_geometria_gravar(g.fazenda_id, v_gesto, false);
  end if;
  if p_caminho in ('reclassificar', 'inativar') then
    perform public.fn_pasto_inativar(p.id, v_motivo, false);
  end if;
  return jsonb_build_object('ok', true, 'simulado', false, 'caminho', p_caminho, 'pasto_id', p.id, 'gesto_id', v_res->>'gesto_id');
end $$;
revoke all on function public.fn_mapa_apagar_poligono(uuid, text, text, text, boolean) from public, anon;
grant execute on function public.fn_mapa_apagar_poligono(uuid, text, text, text, boolean) to authenticated;

-- 4. substituir / + novo a partir de <mês>
create function public.fn_mapa_substituir(p_geometria uuid, p_antigos uuid[], p_campos jsonb, p_mes text, p_motivo text, p_simular boolean)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare
  g public.fazenda_geometrias%rowtype; r record; v_inicio date; v_fim date; v_area numeric; v_trava text; v jsonb; v_novo uuid;
  v_antigos uuid[] := coalesce(p_antigos, '{}'); v_meses jsonb; v_hoje date := date_trunc('month', (now() at time zone 'America/Sao_Paulo')::date)::date;
  v_motivo text := btrim(coalesce(p_motivo, '')); v_nomes text;
begin
  perform public._fn_mapa_so_admin();
  select * into g from public.fazenda_geometrias where id = p_geometria for update;
  if g.id is null or not coalesce(public.tenant_ok(g.cliente_id), false) then
    raise exception using errcode = '42501', message = 'sem acesso a este registro';
  end if;
  if p_simular is null or p_campos is null then raise exception using errcode = '22023', message = 'pedido inválido'; end if;
  if g.pasto_id is not null or g.tipo <> 'outra' then
    raise exception using errcode = 'P0001', message = 'Este polígono já está classificado: só o sem vínculo vira pasto novo.';
  end if;
  if p_mes is null or p_mes !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception using errcode = 'P0001', message = 'Escolha o mês: a partir de quando.'; end if;
  v_inicio := to_date(p_mes || '-01', 'YYYY-MM-DD');
  v_fim := v_inicio - 1;
  if cardinality(v_antigos) > 0 and length(v_motivo) < 3 then
    raise exception using errcode = 'P0001', message = 'Diga o motivo de substituir os antigos.';
  end if;
  v_area := round(public._fn_area_geodesica_ha(g.geojson), 2);
  if v_area is null or v_area <= 0 then raise exception using errcode = 'P0001', message = 'O polígono não tem área.'; end if;

  -- os antigos: desta fazenda, ativos, começaram ANTES do mês e não terminaram antes dele; nenhum mês fechado de <mês> em diante
  if (select count(*) from public.pastos p where p.id = any (v_antigos)) <> cardinality(v_antigos) then
    raise exception using errcode = 'P0001', message = 'Um dos pastos escolhidos não existe mais: recarregue.';
  end if;
  for r in select p.* from public.pastos p where p.id = any (v_antigos) order by p.nome loop
    if r.fazenda_id <> g.fazenda_id then raise exception using errcode = 'P0001', message = format('%s não é desta fazenda.', r.nome); end if;
    if not r.ativo then raise exception using errcode = 'P0001', message = format('%s está inativo.', r.nome); end if;
    if r.data_inicio is not null and r.data_inicio >= v_inicio then
      raise exception using errcode = 'P0001', message = format('%s começou em %s: não dá para encerrar antes disso.', r.nome, to_char(r.data_inicio, 'MM/YYYY'));
    end if;
    if r.data_fim is not null and r.data_fim < v_fim then
      raise exception using errcode = 'P0001', message = format('%s já está encerrado em %s.', r.nome, to_char(r.data_fim, 'MM/YYYY'));
    end if;
    v_trava := public._fn_pasto_area_trava(r.id, r.fazenda_id, v_inicio);
    if v_trava is not null then
      raise exception using errcode = 'P0001', message = format('Não dá a partir de %s: %s (%s). Escolha um mês aberto.', to_char(v_inicio, 'MM/YYYY'), v_trava, r.nome);
    end if;
  end loop;
  select string_agg(p.nome, ', ' order by p.nome) into v_nomes from public.pastos p where p.id = any (v_antigos);

  if p_simular then
    -- a prévia do pasto novo (a trava de mês e o "não depois do mês atual" são dele) e o quadro mês × antes/depois
    v := public.fn_pasto_criar(g.fazenda_id, p_campos || jsonb_build_object('mes_inicio', p_mes), v_area, true);
    select coalesce(jsonb_agg(jsonb_build_object('ano_mes', to_char(m, 'YYYY-MM'),
             'antes_ha', (select coalesce(sum(public.fn_pasto_area_no_mes(p.id, to_char(m, 'YYYY-MM'))), 0) from public.pastos p
                           where p.id = any (v_antigos) and public.fn_pasto_vigente_no_mes(p.ativo, p.data_inicio, p.data_fim, to_char(m, 'YYYY-MM'))),
             'depois_ha', case when m >= v_inicio then v_area
                          else (select coalesce(sum(public.fn_pasto_area_no_mes(p.id, to_char(m, 'YYYY-MM'))), 0) from public.pastos p
                                 where p.id = any (v_antigos) and public.fn_pasto_vigente_no_mes(p.ativo, p.data_inicio, p.data_fim, to_char(m, 'YYYY-MM'))) end)
             order by m), '[]'::jsonb)
      into v_meses
      from generate_series(greatest((v_inicio - interval '1 month')::date, (v_hoje - interval '23 months')::date), v_hoje, interval '1 month') m;
    return jsonb_build_object('ok', true, 'simulado', true, 'nome', g.nome_original, 'area_ha', v_area, 'mes', p_mes,
      'encerra_em', case when cardinality(v_antigos) > 0 then to_char(v_fim, 'YYYY-MM') end, 'antigos', coalesce(v_nomes, ''),
      'pasto', v->'pasto', 'meses', v_meses);
  end if;

  for r in select p.id, p.ficha_versao from public.pastos p where p.id = any (v_antigos) order by p.nome loop
    v := public.fn_pasto_ficha_salvar(r.id, r.ficha_versao, jsonb_build_object('mes_fim', to_char(v_fim, 'YYYY-MM')), v_motivo, false);
  end loop;
  v := public.fn_pasto_criar(g.fazenda_id, p_campos || jsonb_build_object('mes_inicio', p_mes)
         || case when cardinality(v_antigos) > 0 and not (p_campos ? 'observacoes')
                 then jsonb_build_object('observacoes', format('Substitui %s (encerrados em %s).', v_nomes, to_char(v_fim, 'MM/YYYY'))) else '{}'::jsonb end,
       v_area, false);
  v_novo := (v->>'pasto_id')::uuid;
  perform public.fn_mapa_geometria_classificar(g.id, 'pasto', v_novo, nullif(v_motivo, ''), false);
  return jsonb_build_object('ok', true, 'simulado', false, 'pasto_id', v_novo, 'area_ha', v_area, 'encerrados', cardinality(v_antigos));
end $$;
revoke all on function public.fn_mapa_substituir(uuid, uuid[], jsonb, text, text, boolean) from public, anon;
grant execute on function public.fn_mapa_substituir(uuid, uuid[], jsonb, text, text, boolean) to authenticated;

-- 5. encerrar em lote a partir de <mês> (o último mês de uso é o anterior)
create function public.fn_pastos_encerrar_lote(p_pastos uuid[], p_mes text, p_motivo text, p_simular boolean)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare
  r record; v_inicio date; v_fim date; v_trava text; v_lista jsonb := '[]'::jsonb; v jsonb;
  v_motivo text := btrim(coalesce(p_motivo, ''));
begin
  perform public._fn_mapa_so_admin();
  if p_simular is null or p_pastos is null or cardinality(p_pastos) = 0 then raise exception using errcode = '22023', message = 'pedido inválido'; end if;
  if p_mes is null or p_mes !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception using errcode = 'P0001', message = 'Escolha o mês: a partir de quando.'; end if;
  if length(v_motivo) < 3 then raise exception using errcode = 'P0001', message = 'Diga o motivo de encerrar.'; end if;
  v_inicio := to_date(p_mes || '-01', 'YYYY-MM-DD');
  v_fim := v_inicio - 1;
  if (select count(*) from public.pastos p where p.id = any (p_pastos)) <> cardinality(p_pastos) then
    raise exception using errcode = 'P0001', message = 'Um dos pastos escolhidos não existe mais: recarregue.';
  end if;
  for r in select p.* from public.pastos p where p.id = any (p_pastos) order by p.nome for update loop
    if not coalesce(public.tenant_ok(r.cliente_id), false) then raise exception using errcode = '42501', message = 'sem acesso a este registro'; end if;
    if not r.ativo then raise exception using errcode = 'P0001', message = format('%s está inativo.', r.nome); end if;
    if r.data_inicio is not null and r.data_inicio >= v_inicio then
      raise exception using errcode = 'P0001', message = format('%s começou em %s: não dá para encerrar antes disso.', r.nome, to_char(r.data_inicio, 'MM/YYYY'));
    end if;
    if r.data_fim is not null and r.data_fim <= v_fim then
      raise exception using errcode = 'P0001', message = format('%s já está encerrado em %s.', r.nome, to_char(r.data_fim, 'MM/YYYY'));
    end if;
    v_trava := public._fn_pasto_area_trava(r.id, r.fazenda_id, v_inicio);
    if v_trava is not null then
      raise exception using errcode = 'P0001', message = format('Não dá a partir de %s: %s (%s). Escolha um mês aberto.', to_char(v_inicio, 'MM/YYYY'), v_trava, r.nome);
    end if;
    v_lista := v_lista || jsonb_build_object('pasto_id', r.id, 'nome', r.nome, 'area_ha', r.area_produtiva_ha,
                 'fim_antes', r.data_fim, 'fim_depois', v_fim);
    if not p_simular then
      v := public.fn_pasto_ficha_salvar(r.id, r.ficha_versao, jsonb_build_object('mes_fim', to_char(v_fim, 'YYYY-MM')), v_motivo, false);
    end if;
  end loop;
  return jsonb_build_object('ok', true, 'simulado', p_simular, 'ultimo_mes', to_char(v_fim, 'YYYY-MM'), 'pastos', v_lista);
end $$;
revoke all on function public.fn_pastos_encerrar_lote(uuid[], text, text, boolean) from public, anon;
grant execute on function public.fn_pastos_encerrar_lote(uuid[], text, text, boolean) to authenticated;
