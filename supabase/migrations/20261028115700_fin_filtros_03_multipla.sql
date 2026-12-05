-- FIN-FILTROS-03 (3) — a ESCOLHA MÚLTIPLA em todos os filtros de Lançamentos (Gabriel 03/12 05:59; Chat 07:55: "SIM, lote com ensaio + md5").
-- A `fn_fin_v2_lista_pagina` aceitava UM valor em Fazenda, Atividade, Tipo, Safra, Cultura, Macro, Grupo, Centro, Subcentro e nas duas
-- contas (Fornecedor e Status já eram lista). Agora aceita a LISTA (`fazenda_ids`, `atividades`, `tipos`, `safras`, `culturas`, `macros`,
-- `grupos`, `centros`, `subcentros`, `conta_origem_ids`, `conta_destino_ids`), que manda sobre o valor único quando vem com ≥ 1 item;
-- sem a lista, o valor único vira lista de 1 — o MESMO resultado de hoje (o ensaio compara as duas versões, cliente a cliente).
-- Regras da lista: dentro do mesmo filtro é OU; entre filtros, E (como sempre). "Sem safra" / "Sem cultura (rateia)" entram na lista
-- como as sentinelas de hoje. Contas: uma lista de cada lado = transferência de uma conta da origem para uma do destino; o "ponto de
-- vista da conta" (`v_foco`, o sentido entrada/saída) só existe com UMA conta de UM lado (com várias, a transferência conta como tal).
-- ADITIVO: nada da tela muda até ela mandar as listas. Patch do corpo guardado por md5 (a função tem 30 KB; cada âncora tem de casar 1×).

-- (1) a lista do jsonb: array com ≥ 1 texto não vazio, ou nulo (= o filtro não veio)
CREATE OR REPLACE FUNCTION public._fn_fin_v2_lista_de(j jsonb)
 RETURNS text[]
 LANGUAGE sql
 IMMUTABLE
AS $function$
  SELECT CASE WHEN jsonb_typeof(j) = 'array'
              THEN nullif(array(SELECT btrim(x) FROM jsonb_array_elements_text(j) x WHERE btrim(x) <> ''), '{}'::text[]) END
$function$;
REVOKE ALL ON FUNCTION public._fn_fin_v2_lista_de(jsonb) FROM PUBLIC, anon, authenticated;

-- (2) a parte da classificação dividida casa com as LISTAS (a irmã de `_fn_fin_parte_casa`, que fica como está)
CREATE OR REPLACE FUNCTION public._fn_fin_parte_casa_lista(p financeiro_lancamento_partes, p_macros text[], p_grupos text[], p_centros text[],
  p_subs text[], p_safras text[], p_culturas text[], p_ativs text[])
 RETURNS boolean
 LANGUAGE sql
 STABLE
AS $function$
  SELECT (p_macros IS NULL OR p.macro_custo = ANY (p_macros)) AND (p_grupos IS NULL OR p.grupo_custo = ANY (p_grupos))
     AND (p_centros IS NULL OR p.centro_custo = ANY (p_centros)) AND (p_subs IS NULL OR p.subcentro = ANY (p_subs))
     AND (p_safras IS NULL OR (p.safra_id IS NULL AND '__sem_safra__' = ANY (p_safras)) OR p.safra_id::text = ANY (p_safras))
     AND (p_culturas IS NULL OR (coalesce(p.cultura, '') = '' AND '__sem_cultura__' = ANY (p_culturas)) OR p.cultura = ANY (p_culturas))
     AND (p_ativs IS NULL OR CASE
            WHEN lower(btrim(coalesce(p.escopo_negocio, ''))) IN ('pecuaria', 'pecuária') THEN 'pecuaria'
            WHEN lower(btrim(coalesce(p.escopo_negocio, ''))) IN ('agricultura', 'agri') THEN 'agricultura'
            WHEN lower(btrim(coalesce(p.escopo_negocio, ''))) = 'silvicultura' THEN 'silvicultura'
            WHEN lower(btrim(coalesce(p.escopo_negocio, ''))) = 'administrativo' THEN 'administrativo'
            ELSE 'outros' END = ANY (p_ativs))
$function$;
REVOKE ALL ON FUNCTION public._fn_fin_parte_casa_lista(financeiro_lancamento_partes, text[], text[], text[], text[], text[], text[], text[]) FROM PUBLIC, anon, authenticated;

-- (3) o patch da lista, guardado por md5 do corpo de hoje
DO $patch$
DECLARE
  c_md5 constant text := 'a44d77c4ed0949d1ea9536203d7be821';
  v_def text := pg_get_functiondef('public.fn_fin_v2_lista_pagina(uuid,jsonb,jsonb,integer,integer)'::regprocedure);
  v_par text[];
  v_vezes int;
  i int;
  pares constant text[] := array[
    -- declarações
    $a$v_prod_n text; v_prod_itens uuid[];$a$,
    $b$v_prod_n text; v_prod_itens uuid[];
  -- FIN-FILTROS-03 (3): as listas da escolha múltipla (nulo = o filtro não veio)
  v_fazs uuid[]; v_tipos text[]; v_corigs uuid[]; v_cdests uuid[]; v_macros text[]; v_grupos text[]; v_centros text[]; v_subs text[];
  v_safras text[]; v_culturas text[]; v_ativs text[];$b$,
    -- a leitura das listas (logo depois do conjunto de fornecedores)
    $a$then array(select jsonb_array_elements_text(f->'fornecedor_ids')::uuid) end;$a$,
    $b$then array(select jsonb_array_elements_text(f->'fornecedor_ids')::uuid) end;
  -- FIN-FILTROS-03 (3) — a ESCOLHA MÚLTIPLA: a lista com ≥ 1 item manda sobre o valor único; sem ela, o único vira lista de 1
  v_fazs     := coalesce(public._fn_fin_v2_lista_de(f->'fazenda_ids')::uuid[], case when v_faz is not null then array[v_faz] end);
  v_tipos    := coalesce(public._fn_fin_v2_lista_de(f->'tipos'), case when v_tipo is not null then array[v_tipo] end);
  if v_tipos && c_transf then v_tipos := v_tipos || c_transf; end if;   -- as duas grafias da transferência, como `v_tipo_transf`
  v_corigs   := coalesce(public._fn_fin_v2_lista_de(f->'conta_origem_ids')::uuid[], case when v_corig is not null then array[v_corig] end);
  v_cdests   := coalesce(public._fn_fin_v2_lista_de(f->'conta_destino_ids')::uuid[], case when v_cdest is not null then array[v_cdest] end);
  -- o ponto de vista da conta: UMA conta de UM lado só
  v_foco     := case when v_cdests is not null and v_corigs is null and cardinality(v_cdests) = 1 then v_cdests[1]
                     when v_corigs is not null and v_cdests is null and cardinality(v_corigs) = 1 then v_corigs[1] end;
  v_macros   := coalesce(public._fn_fin_v2_lista_de(f->'macros'), case when v_macro is not null then array[v_macro] end);
  v_grupos   := coalesce(public._fn_fin_v2_lista_de(f->'grupos'), case when v_grupo is not null then array[v_grupo] end);
  v_centros  := coalesce(public._fn_fin_v2_lista_de(f->'centros'), case when v_centro is not null then array[v_centro] end);
  v_subs     := coalesce(public._fn_fin_v2_lista_de(f->'subcentros'), case when v_sub is not null then array[v_sub] end);
  v_safras   := coalesce(public._fn_fin_v2_lista_de(f->'safras'), case when v_safra is not null then array[v_safra] end);
  perform x::uuid from unnest(coalesce(v_safras, '{}')) x where x <> '__sem_safra__';   -- safra torta recusa, como o `v_safra::uuid`
  v_culturas := coalesce(public._fn_fin_v2_lista_de(f->'culturas'), case when v_cultura is not null then array[v_cultura] end);
  v_ativs    := coalesce(public._fn_fin_v2_lista_de(f->'atividades'), case when v_ativ is not null then array[v_ativ] end);$b$,
    -- fazenda
    $a$and (v_faz is null or l.fazenda_id = v_faz)$a$,
    $b$and (v_fazs is null or l.fazenda_id = any (v_fazs))$b$,
    -- contas (as duas = transferência entre elas; uma = o lado dela) e o tipo
    $a$case when v_corig is not null and v_cdest is not null then$a$,
    $b$case when v_corigs is not null and v_cdests is not null then$b$,
    $a$l.tipo_operacao = '3-Transferências' and l.conta_bancaria_id = v_corig and l.conta_destino_id = v_cdest$a$,
    $b$l.tipo_operacao = '3-Transferências' and l.conta_bancaria_id = any (v_corigs) and l.conta_destino_id = any (v_cdests)$b$,
    $a$else (v_corig is null or l.conta_bancaria_id = v_corig) and (v_cdest is null or l.conta_destino_id = v_cdest)$a$,
    $b$else (v_corigs is null or l.conta_bancaria_id = any (v_corigs)) and (v_cdests is null or l.conta_destino_id = any (v_cdests))$b$,
    $a$and (v_tipo is null or (case when v_tipo_transf then l.tipo_operacao = any (c_transf) else l.tipo_operacao = v_tipo end))$a$,
    $b$and (v_tipos is null or l.tipo_operacao = any (v_tipos))$b$,
    $a$and (v_tipo is null or (case when v_tipo_transf then btrim(coalesce(l.tipo_operacao, '')) = any (c_transf)$a$,
    $b$and (v_tipos is null or (btrim(coalesce(l.tipo_operacao, '')) = any (v_tipos)$b$,
    $a$else btrim(coalesce(l.tipo_operacao, '')) = v_tipo end))$a$,
    $b$))$b$,
    $a$and (not (v_corig is not null and v_cdest is null)$a$,
    $b$and (not (v_corigs is not null and v_cdests is null)$b$,
    $a$and (not (v_cdest is not null and v_corig is null)$a$,
    $b$and (not (v_cdests is not null and v_corigs is null)$b$,
    -- a classificação (não dividida)
    $a$or v_macro  is null or l.macro_custo  = v_macro)$a$,
    $b$or v_macros is null or l.macro_custo = any (v_macros))$b$,
    $a$or v_grupo  is null or l.grupo_custo  = v_grupo)$a$,
    $b$or v_grupos is null or l.grupo_custo = any (v_grupos))$b$,
    $a$or v_centro is null or l.centro_custo = v_centro)$a$,
    $b$or v_centros is null or l.centro_custo = any (v_centros))$b$,
    $a$or v_sub    is null or l.subcentro    = v_sub)$a$,
    $b$or v_subs is null or l.subcentro = any (v_subs))$b$,
    $a$or v_safra is null or (case when v_safra = '__sem_safra__' then l.safra_id is null else l.safra_id = v_safra_id end))$a$,
    $b$or v_safras is null or (l.safra_id is null and '__sem_safra__' = any (v_safras)) or l.safra_id::text = any (v_safras))$b$,
    $a$or v_cultura is null or (case when v_cultura = '__sem_cultura__' then coalesce(l.cultura, '') = '' else l.cultura = v_cultura end))$a$,
    $b$or v_culturas is null or (coalesce(l.cultura, '') = '' and '__sem_cultura__' = any (v_culturas)) or l.cultura = any (v_culturas))$b$,
    $a$or v_ativ is null or v_ativ = case$a$,
    $b$or v_ativs is null or array[case$b$,
    $a$else 'outros' end)$a$,
    $b$else 'outros' end] <@ v_ativs)$b$
  ];
BEGIN
  IF md5(v_def) <> c_md5 THEN
    RAISE EXCEPTION 'FIN-FILTROS-03: a fn_fin_v2_lista_pagina mudou (md5 % <> %) — refazer o patch sobre a de agora', md5(v_def), c_md5;
  END IF;
  FOR i IN 1 .. array_length(pares, 1) / 2 LOOP
    v_vezes := (length(v_def) - length(replace(v_def, pares[2 * i - 1], ''))) / length(pares[2 * i - 1]);
    IF v_vezes <> 1 THEN
      RAISE EXCEPTION 'FIN-FILTROS-03: a âncora % casou % vezes (esperado 1): %', i, v_vezes, left(pares[2 * i - 1], 80);
    END IF;
    v_def := replace(v_def, pares[2 * i - 1], pares[2 * i]);
  END LOOP;
  -- a parte dividida: as 4 chamadas trocam para a irmã com as listas
  v_vezes := (length(v_def) - length(replace(v_def, 'public._fn_fin_parte_casa(p, v_macro, v_grupo, v_centro, v_sub, v_safra, v_safra_id, v_cultura, v_ativ)', '')))
             / length('public._fn_fin_parte_casa(p, v_macro, v_grupo, v_centro, v_sub, v_safra, v_safra_id, v_cultura, v_ativ)');
  IF v_vezes <> 4 THEN RAISE EXCEPTION 'FIN-FILTROS-03: _fn_fin_parte_casa casou % vezes (esperado 4)', v_vezes; END IF;
  v_def := replace(v_def, 'public._fn_fin_parte_casa(p, v_macro, v_grupo, v_centro, v_sub, v_safra, v_safra_id, v_cultura, v_ativ)',
                          'public._fn_fin_parte_casa_lista(p, v_macros, v_grupos, v_centros, v_subs, v_safras, v_culturas, v_ativs)');
  IF position('v_faz is null' in v_def) > 0 OR position('= v_macro)' in v_def) > 0 OR position('l.conta_bancaria_id = v_corig' in v_def) > 0 THEN
    RAISE EXCEPTION 'FIN-FILTROS-03: sobrou comparação com o valor único';
  END IF;
  EXECUTE v_def;
END
$patch$;
