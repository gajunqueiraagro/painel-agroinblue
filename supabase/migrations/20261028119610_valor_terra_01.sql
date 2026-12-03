-- VALOR-TERRA-01 (Gabriel 03/12 07:59; D1–D4 08:05; mock aprovado 08:26 com D5–D6) — o VALOR DA TERRA de cada fazenda como SÉRIE no tempo.
-- Nada de tabela paralela: o lugar é o do PATR-01 — o bem de categoria `terra` da fazenda (patrimonio_bens) e as avaliações dele
-- (patrimonio_avaliacoes, base terra_nua/terra_formada, R$/ha × área). Este lote acrescenta:
--   · patrimonio_avaliacoes.fonte_tipo — a fonte em LISTA FECHADA (laudo · pesquisa_regional · oferta_mercado · vtn_itr · estimativa_consultor);
--     a `fonte` de texto segue como o detalhe ("Laudo Eng. X");
--   · patrimonio_bens.valorizacao_anual_pct (+ quando/quem) — a referência de valorização do consultor, POR FAZENDA (D3);
--   · fn_terra_avaliacao_gravar(fazenda, avaliação, simular) — cria o bem terra da fazenda na 1ª avaliação; a área é a da MATRÍCULA do
--     cadastro, GRAVADA na avaliação (D1: o histórico não muda sozinho); VTN do ITR ⇒ terra nua; sem VTN a base é obrigatória (D2);
--     grava pela fn_patrimonio_avaliacao_salvar (a mesma regra do Patrimônio); simular = a prévia;
--   · fn_terra_projecao_definir(fazenda, %, simular) — o % a.a. da fazenda;
--   · fn_terra_da_fazenda(fazenda) — a leitura da ficha: a série, a matrícula de hoje, o % e os 10 anos do gráfico (D4: os últimos 5 com
--     o valor VIGENTE no fim de cada ano — D6 — e os próximos 5 projetados pelo % sobre o vigente; sem % a projeção vem nula);
--   · fn_terra_do_cliente(cliente) — o card "Valor da terra" da lista (D5): Σ das fazendas avaliadas, R$/ha médio ponderado, N de M.
-- Cancelar avaliação = a fn_patrimonio_avaliacao_cancelar de hoje (com motivo; nunca apaga). Todas nascem fechadas e conferem o tenant.
SET LOCAL lock_timeout = '2s';

ALTER TABLE public.patrimonio_avaliacoes ADD COLUMN IF NOT EXISTS fonte_tipo text;
ALTER TABLE public.patrimonio_avaliacoes DROP CONSTRAINT IF EXISTS patrimonio_avaliacao_fonte_tipo_chk;
ALTER TABLE public.patrimonio_avaliacoes ADD CONSTRAINT patrimonio_avaliacao_fonte_tipo_chk
  CHECK (fonte_tipo IS NULL OR fonte_tipo = ANY (ARRAY['laudo', 'pesquisa_regional', 'oferta_mercado', 'vtn_itr', 'estimativa_consultor']));

ALTER TABLE public.patrimonio_bens ADD COLUMN IF NOT EXISTS valorizacao_anual_pct numeric(6,2);
ALTER TABLE public.patrimonio_bens ADD COLUMN IF NOT EXISTS valorizacao_definida_em timestamptz;
ALTER TABLE public.patrimonio_bens ADD COLUMN IF NOT EXISTS valorizacao_definida_por uuid;
ALTER TABLE public.patrimonio_bens DROP CONSTRAINT IF EXISTS patrimonio_bem_valorizacao_chk;
ALTER TABLE public.patrimonio_bens ADD CONSTRAINT patrimonio_bem_valorizacao_chk
  CHECK ((valorizacao_anual_pct IS NULL OR valorizacao_anual_pct BETWEEN -50 AND 100)
         AND ((valorizacao_anual_pct IS NULL) = (valorizacao_definida_em IS NULL)));

-- o bem terra VIVO da fazenda (no máximo um: o mais antigo)
CREATE OR REPLACE FUNCTION public._fn_terra_bem_da_fazenda(p_fazenda uuid)
 RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'pg_catalog', 'public'
AS $function$
  select b.id from public.patrimonio_bens b join public.patrimonio_categorias c on c.id = b.categoria_id
   where b.fazenda_id = p_fazenda and c.codigo = 'terra' and b.situacao <> 'baixado'
   order by b.criado_em, b.id limit 1
$function$;
REVOKE ALL ON FUNCTION public._fn_terra_bem_da_fazenda(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.fn_terra_avaliacao_gravar(p_fazenda uuid, p_avaliacao jsonb, p_simular boolean DEFAULT true)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  f public.fazendas%rowtype; v_cat uuid; v_bem uuid; v_mat numeric; v_tipo text := nullif(p_avaliacao->>'fonte_tipo', '');
  v_base text := nullif(p_avaliacao->>'base', ''); v_rot text; v_r jsonb; v_data date := nullif(p_avaliacao->>'data', '')::date; v_desde date;
begin
  select * into f from public.fazendas where id = p_fazenda;
  if f.id is null or not coalesce(public.tenant_ok(f.cliente_id), false) then
    raise exception using errcode = '42501', message = 'sem acesso a este registro';
  end if;
  if p_simular is null then raise exception using errcode = '22023', message = 'Diga se é prévia ou gravação.'; end if;
  v_rot := case v_tipo when 'laudo' then 'Laudo/avaliação' when 'pesquisa_regional' then 'Pesquisa regional' when 'oferta_mercado' then 'Oferta de mercado'
                       when 'vtn_itr' then 'VTN do ITR' when 'estimativa_consultor' then 'Estimativa do consultor' end;
  if v_rot is null then raise exception using errcode = 'P0001', message = 'Escolha a fonte: laudo, pesquisa regional, oferta de mercado, VTN do ITR ou estimativa do consultor.'; end if;
  -- D2: VTN do ITR é terra nua; nas outras fontes a base é obrigatória
  if v_tipo = 'vtn_itr' then v_base := 'terra_nua'; end if;
  if v_base is null or v_base not in ('terra_nua', 'terra_formada') then
    raise exception using errcode = 'P0001', message = 'Diga a base da avaliação: terra nua (VTN do ITR) ou terra formada (laudo).';
  end if;
  -- D1: a área é a da MATRÍCULA de hoje, gravada na avaliação
  select fc.area_total_ha, fc.em_uso_desde into v_mat, v_desde from public.fazenda_cadastros fc where fc.fazenda_id = p_fazenda;
  if coalesce(v_mat, 0) <= 0 then
    raise exception using errcode = 'P0001', message = 'A fazenda não tem a área da matrícula no cadastro: preencha antes de avaliar a terra.';
  end if;
  v_bem := public._fn_terra_bem_da_fazenda(p_fazenda);
  if v_bem is null then
    select id into v_cat from public.patrimonio_categorias where codigo = 'terra' and (cliente_id is null or cliente_id = f.cliente_id) and ativo
     order by cliente_id nulls last limit 1;
    if v_cat is null then raise exception using errcode = 'P0001', message = 'Sem a categoria Terra no patrimônio.'; end if;
    if p_simular then
      -- a prévia da 1ª avaliação: o bem ainda não existe; confere só a conta
      if v_data is null or v_data > public._fn_patrimonio_hoje() then raise exception using errcode = 'P0001', message = 'Informe a data da avaliação (até hoje).'; end if;
      if coalesce(nullif(p_avaliacao->>'valor_ha', '')::numeric, 0) <= 0 then raise exception using errcode = 'P0001', message = 'Informe o R$/ha e a área da avaliação.'; end if;
      return jsonb_build_object('ok', true, 'simulado', true, 'cria_terra', true, 'base', v_base, 'fonte_tipo', v_tipo, 'area_ha', v_mat,
        'valor_ha', round((p_avaliacao->>'valor_ha')::numeric, 2), 'valor_total', round(round((p_avaliacao->>'valor_ha')::numeric, 2) * v_mat, 2));
    end if;
    insert into public.patrimonio_bens (cliente_id, fazenda_id, categoria_id, descricao, situacao, em_uso_desde, atividade, origem_valor, codigo, area_ha, versao, criado_por)
    values (f.cliente_id, p_fazenda, v_cat, 'Terra · ' || f.nome, 'em_uso', coalesce(v_desde, v_data, current_date), 'compartilhado', 'lancamentos',
            public._fn_patrimonio_proximo_codigo(f.cliente_id, v_cat), v_mat, 1, auth.uid())
    returning id into v_bem;
  end if;
  v_r := public.fn_patrimonio_avaliacao_salvar(v_bem,
    p_avaliacao || jsonb_build_object('base', v_base, 'area_ha', v_mat,
      'fonte', coalesce(nullif(btrim(coalesce(p_avaliacao->>'fonte', '')), ''), v_rot)), p_simular);
  if not p_simular then
    update public.patrimonio_avaliacoes set fonte_tipo = v_tipo where id = (v_r->>'id')::uuid;
  end if;
  return v_r || jsonb_build_object('cria_terra', false, 'fonte_tipo', v_tipo, 'bem_id', v_bem);
end $function$;
REVOKE ALL ON FUNCTION public.fn_terra_avaliacao_gravar(uuid, jsonb, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_terra_avaliacao_gravar(uuid, jsonb, boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.fn_terra_projecao_definir(p_fazenda uuid, p_pct numeric, p_simular boolean DEFAULT true)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog', 'public'
AS $function$
declare v_cli uuid; v_bem uuid; v_antes numeric;
begin
  select cliente_id into v_cli from public.fazendas where id = p_fazenda;
  if v_cli is null or not coalesce(public.tenant_ok(v_cli), false) then raise exception using errcode = '42501', message = 'sem acesso a este registro'; end if;
  if p_simular is null then raise exception using errcode = '22023', message = 'Diga se é prévia ou gravação.'; end if;
  if p_pct is not null and (p_pct < -50 or p_pct > 100) then raise exception using errcode = 'P0001', message = 'A valorização vai de −50% a 100% ao ano.'; end if;
  v_bem := public._fn_terra_bem_da_fazenda(p_fazenda);
  if v_bem is null then raise exception using errcode = 'P0001', message = 'Avalie a terra antes de definir a valorização.'; end if;
  select valorizacao_anual_pct into v_antes from public.patrimonio_bens where id = v_bem;
  if p_simular then return jsonb_build_object('ok', true, 'simulado', true, 'antes', v_antes, 'depois', round(p_pct, 2)); end if;
  update public.patrimonio_bens set valorizacao_anual_pct = round(p_pct, 2),
         valorizacao_definida_em = case when p_pct is null then null else now() end,
         valorizacao_definida_por = case when p_pct is null then null else auth.uid() end,
         alterado_em = now(), alterado_por = auth.uid()
   where id = v_bem;
  return jsonb_build_object('ok', true, 'simulado', false, 'antes', v_antes, 'depois', round(p_pct, 2));
end $function$;
REVOKE ALL ON FUNCTION public.fn_terra_projecao_definir(uuid, numeric, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_terra_projecao_definir(uuid, numeric, boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.fn_terra_da_fazenda(p_fazenda_id uuid)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'pg_catalog', 'public'
AS $function$
declare v_cli uuid; v_bem uuid; v_mat numeric; v_pct numeric; v_em timestamptz; v_ano int := extract(year from public._fn_patrimonio_hoje())::int;
  v_vig numeric; v_av jsonb; v_anos jsonb := '[]'; a int; v numeric; vt numeric;
begin
  select cliente_id into v_cli from public.fazendas where id = p_fazenda_id;
  if v_cli is null or not coalesce(public.tenant_ok(v_cli), false) then raise exception using errcode = '42501', message = 'sem acesso a este registro'; end if;
  select fc.area_total_ha into v_mat from public.fazenda_cadastros fc where fc.fazenda_id = p_fazenda_id;
  v_bem := public._fn_terra_bem_da_fazenda(p_fazenda_id);
  select valorizacao_anual_pct, valorizacao_definida_em into v_pct, v_em from public.patrimonio_bens where id = v_bem;
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'data', x.data, 'valor_ha', x.valor_ha, 'area_ha', x.area_ha, 'valor_total', x.valor_total,
           'base', x.base, 'fonte_tipo', x.fonte_tipo, 'fonte', x.fonte, 'observacao', x.observacao) order by x.data desc, x.criado_em desc), '[]')
    into v_av from public.patrimonio_avaliacoes x where x.bem_id = v_bem and x.cancelado_em is null and x.base in ('terra_nua', 'terra_formada');
  -- D4/D6: os últimos 5 anos com o valor VIGENTE no fim do ano (o de agora, no ano corrente)
  for a in v_ano - 4 .. v_ano loop
    select x.valor_ha, x.valor_total into v, vt from public.patrimonio_avaliacoes x
     where x.bem_id = v_bem and x.cancelado_em is null and x.base in ('terra_nua', 'terra_formada') and extract(year from x.data) <= a
     order by x.data desc, x.criado_em desc limit 1;
    v_anos := v_anos || jsonb_build_object('ano', a, 'tipo', 'historico', 'valor_ha', v, 'valor_total', vt);
    if a = v_ano then v_vig := v; end if;
    v := null; vt := null;
  end loop;
  -- os próximos 5 pelo % da fazenda sobre o vigente, × a matrícula de hoje; sem % (ou sem avaliação) = nulo
  for a in 1 .. 5 loop
    v := case when v_pct is not null and v_vig is not null then round(v_vig * power(1 + v_pct / 100, a), 2) end;
    v_anos := v_anos || jsonb_build_object('ano', v_ano + a, 'tipo', 'projecao', 'valor_ha', v,
                                           'valor_total', case when v is not null and v_mat > 0 then round(v * v_mat, 2) end);
  end loop;
  return jsonb_build_object('ok', true, 'matricula_ha', v_mat, 'valorizacao_anual_pct', v_pct, 'valorizacao_definida_em', v_em::date,
    'ano_atual', v_ano, 'avaliacoes', v_av, 'anos', v_anos);
end $function$;
REVOKE ALL ON FUNCTION public.fn_terra_da_fazenda(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_terra_da_fazenda(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.fn_terra_do_cliente(p_cliente uuid)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'pg_catalog', 'public'
AS $function$
declare r jsonb;
begin
  if p_cliente is null or not coalesce(public.tenant_ok(p_cliente), false) then raise exception using errcode = '42501', message = 'sem acesso a este registro'; end if;
  with fz as (
    select f.id from public.fazendas f where f.cliente_id = p_cliente and coalesce(f.eh_administrativa, false) = false
       and coalesce(f.status_operacional, 'ativa') = 'ativa'),
  vig as (
    select distinct on (b.fazenda_id) b.fazenda_id, x.valor_total, x.area_ha
      from public.patrimonio_avaliacoes x join public.patrimonio_bens b on b.id = x.bem_id join public.patrimonio_categorias c on c.id = b.categoria_id
     where b.cliente_id = p_cliente and c.codigo = 'terra' and b.situacao <> 'baixado' and x.cancelado_em is null and x.base in ('terra_nua', 'terra_formada')
     order by b.fazenda_id, x.data desc, x.criado_em desc)
  select jsonb_build_object('ok', true, 'fazendas', (select count(*) from fz), 'avaliadas', count(v.fazenda_id),
           'valor_total', sum(v.valor_total), 'valor_ha_medio', case when sum(v.area_ha) > 0 then round(sum(v.valor_total) / sum(v.area_ha), 2) end)
    into r from fz left join vig v on v.fazenda_id = fz.id;
  return r;
end $function$;
REVOKE ALL ON FUNCTION public.fn_terra_do_cliente(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_terra_do_cliente(uuid) TO authenticated;
