-- VALOR-TERRA-01 · conserto 119660 (BUG no ar 03/12 15:34, NJ › Faz. Pureza › Valor da terra › Nova avaliação › 'Ver prévia' = erro): a
-- fn_terra_avaliacao_gravar lia `fazenda_cadastros.em_uso_desde` (TEXTO 'AAAA-MM', ex. '2020-01') numa variável DATE → 22007 "invalid input
-- syntax for type date" em TODA fazenda com o 'em uso desde' preenchido (a prévia e o gravar). Agora o campo é lido como texto e só vira data
-- (o 1º dia do mês) quando tem a forma AAAA-MM; sem ela, vale a data da avaliação. Nada mais muda (o resto do corpo é o do 119610, verbatim).
SET LOCAL lock_timeout = '2s';

CREATE OR REPLACE FUNCTION public.fn_terra_avaliacao_gravar(p_fazenda uuid, p_avaliacao jsonb, p_simular boolean DEFAULT true)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  f public.fazendas%rowtype; v_cat uuid; v_bem uuid; v_mat numeric; v_tipo text := nullif(p_avaliacao->>'fonte_tipo', '');
  v_base text := nullif(p_avaliacao->>'base', ''); v_rot text; v_r jsonb; v_data date := nullif(p_avaliacao->>'data', '')::date; v_desde text;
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
    values (f.cliente_id, p_fazenda, v_cat, 'Terra · ' || f.nome, 'em_uso', coalesce(case when v_desde ~ '^[0-9]{4}-[0-9]{2}' then (left(v_desde, 7) || '-01')::date end, v_data, current_date), 'compartilhado', 'lancamentos',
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
