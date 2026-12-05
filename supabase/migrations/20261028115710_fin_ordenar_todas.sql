-- FIN-ORDENAR-TODAS-01 (Gabriel 03/12 08:31, Chat 09:12) — TODA coluna de Lançamentos ordena, NO BANCO (a ordem vale para o recorte inteiro,
-- nunca só para a página). Antes: 11 campos. Entram:
--   faz    = o CÓDIGO da fazenda (o que a coluna Faz. mostra: PUR, ADM, RET…)
--   conta  = a Conta (conta_bancaria_id) · corig = C. Origem (a mesma) · cdest = C. Destino (conta_destino_id): pela ORDEM QUE A TELA MOSTRA
--            (`p_ordem.contas_em_ordem`, os ids na ordem do apelido — a sigla automática é da tela); sem ela, pelo apelido/nome do cadastro
--   forma  = a forma EFETIVA (a da coluna): pela ordem do catálogo da tela (`p_ordem.formas_em_ordem`); sem ela, pelo texto
--   anexo  = quantos documentos vivos (0 primeiro no ↑)
--   lc     = o lado do livro caixa (confirmar · entra · fora · misto; sem lado por último no ↓)
--   vinc   = os selos da coluna Vínc. (F · R · P · O, a mesma regra de `vinculosDaLinha`); sem vínculo = vazio
--   status = agora pelo CICLO: Previsto → Programado → Agendado → Realizado → Conciliado (era pelo texto: agendado < previsto < programado…)
-- Empate em qualquer campo: a ordem padrão de sempre (data da dimensão, competência, id). Patch guardado por md5 (cada âncora casa N× conhecido).

DO $patch$
DECLARE
  c_md5 constant text := '7c62d8eeddc4cbdad1e1960d304ec03a';   -- a fn_fin_v2_lista_pagina depois do 115700
  v_def text := pg_get_functiondef('public.fn_fin_v2_lista_pagina(uuid,jsonb,jsonb,integer,integer)'::regprocedure);
  v_vezes int;
  i int;
  c_fe constant text := $fe$public._fn_forma_efetiva_pagamento(g.forma_pagamento, (select fo.tipo_recebimento from public.financeiro_fornecedores fo where fo.id = g.favorecido_id))$fe$;
  c_parc constant text := $pc$exists (select 1 from public.financiamento_parcelas fp join public.financiamentos ff on ff.id = fp.financiamento_id
                                where fp.lancamento_id = g.id and ff.natureza = 'parcelamento' and coalesce(fp.status, '') <> 'cancelado')$pc$;
  c_nome_conta constant text := $nc$coalesce((select coalesce(nullif(btrim(cb.apelido), ''), cb.nome_exibicao, cb.nome_conta) from public.financeiro_contas_bancarias cb where cb.id = $nc$;
  -- [âncora, troca, quantas vezes a âncora tem de casar]
  pares text[];
BEGIN
  pares := array[
    -- declarações
    $a$v_campo text; v_dir text; v_nivel text; v_pag int; v_por int;$a$,
    $b$v_campo text; v_dir text; v_nivel text; v_pag int; v_por int;
  -- FIN-ORDENAR-TODAS-01: a ordem que a TELA mostra para as contas (apelidos) e as formas (catálogo)
  v_contas_ordem uuid[]; v_formas_ordem text[];$b$, '1',
    -- os campos aceitos
    $a$if v_campo not in ('default', 'data', 'venc', 'pgto', 'valor', 'produto', 'fornecedor', 'centro', 'status', 'doc', 'safra') then$a$,
    $b$if v_campo not in ('default', 'data', 'venc', 'pgto', 'valor', 'produto', 'fornecedor', 'centro', 'status', 'doc', 'safra',
                      'faz', 'conta', 'corig', 'cdest', 'forma', 'anexo', 'lc', 'vinc') then$b$, '1',
    $a$v_dir := case when o->>'dir' = 'desc' then 'desc' else 'asc' end;$a$,
    $b$v_dir := case when o->>'dir' = 'desc' then 'desc' else 'asc' end;
  v_contas_ordem := public._fn_fin_v2_lista_de(o->'contas_em_ordem')::uuid[];
  v_formas_ordem := public._fn_fin_v2_lista_de(o->'formas_em_ordem');$b$, '1',
    -- as colunas que a ordem lê (só leitura da própria linha)
    $a$l.macro_custo, l.centro_custo, l.subcentro,$a$,
    $b$l.macro_custo, l.centro_custo, l.subcentro,
           l.fazenda_id, l.forma_pagamento, l.recorrencia_id, l.financiamento_id, l.origem_lancamento, l.origem_tipo,$b$, '1',
    -- o Status sai do texto (vai ao número do ciclo)
    $a$when 'status' then coalesce(g.status_transacao, '') when 'doc' then coalesce(g.numero_documento, '')$a$,
    $b$when 'doc' then coalesce(g.numero_documento, '')$b$, '2',
    -- os campos de TEXTO novos (asc e desc)
    $a$when 'safra' then sf.cod$a$,
    $b$when 'safra' then sf.cod
                       when 'faz' then coalesce((select fz.codigo from public.fazendas fz where fz.id = g.fazenda_id), '')
                       when 'conta' then case when v_contas_ordem is null then $b$ || c_nome_conta || $b$g.conta_bancaria_id), '') end
                       when 'corig' then case when v_contas_ordem is null then $b$ || c_nome_conta || $b$g.conta_bancaria_id), '') end
                       when 'cdest' then case when v_contas_ordem is null then $b$ || c_nome_conta || $b$g.conta_destino_id), '') end
                       when 'forma' then case when v_formas_ordem is null then coalesce($b$ || c_fe || $b$, '') end
                       when 'lc' then coalesce((select case when count(*) = 0 then null when count(distinct lv.lado) = 1 then min(lv.lado) else 'misto' end
                                                  from public.vw_fin_livro_caixa lv where lv.lancamento_id = g.id), '')
                       when 'vinc' then concat(
                         case when (g.financiamento_id is not null or g.origem_lancamento = 'parcela_financiamento' or g.origem_tipo = 'financiamento_captacao')
                                   and not $b$ || c_parc || $b$ then 'F' end,
                         case when g.recorrencia_id is not null then 'R' end,
                         case when $b$ || c_parc || $b$ then 'P' end,
                         case when exists (select 1 from public.zoo_operacao_partes zp where zp.financeiro_lancamento_id = g.id and zp.cancelada = false) then 'O' end)$b$, '2',
    -- os campos de NÚMERO novos (asc e desc)
    $a$when 'data' then extract(epoch from g.data_competencia) end end$a$,
    $b$when 'data' then extract(epoch from g.data_competencia)
                       when 'anexo' then (select count(*) from public.vw_lancamento_documentos dd where dd.lancamento_id = g.id and dd.cliente_id = p_cliente and dd.cancelado is not true)
                       when 'status' then case lower(coalesce(g.status_transacao, '')) when 'previsto' then 1 when 'programado' then 2 when 'agendado' then 3
                                                when 'realizado' then case when g.conciliado then 5 else 4 end else 6 end
                       when 'conta' then coalesce(array_position(v_contas_ordem, g.conta_bancaria_id), 2147483647)
                       when 'corig' then coalesce(array_position(v_contas_ordem, g.conta_bancaria_id), 2147483647)
                       when 'cdest' then coalesce(array_position(v_contas_ordem, g.conta_destino_id), 2147483647)
                       when 'forma' then coalesce(array_position(v_formas_ordem, $b$ || c_fe || $b$), 2147483647) end end$b$, '2'
  ];
  IF md5(v_def) <> c_md5 THEN
    RAISE EXCEPTION 'FIN-ORDENAR-TODAS-01: a fn_fin_v2_lista_pagina mudou (md5 % <> %) — refazer o patch sobre a de agora', md5(v_def), c_md5;
  END IF;
  FOR i IN 1 .. array_length(pares, 1) / 3 LOOP
    v_vezes := (length(v_def) - length(replace(v_def, pares[3 * i - 2], ''))) / length(pares[3 * i - 2]);
    IF v_vezes <> pares[3 * i]::int THEN
      RAISE EXCEPTION 'FIN-ORDENAR-TODAS-01: a âncora % casou % vezes (esperado %): %', i, v_vezes, pares[3 * i], left(pares[3 * i - 2], 80);
    END IF;
    v_def := replace(v_def, pares[3 * i - 2], pares[3 * i - 1]);
  END LOOP;
  IF position($s$when 'status' then coalesce(g.status_transacao$s$ in v_def) > 0 THEN
    RAISE EXCEPTION 'FIN-ORDENAR-TODAS-01: o Status ainda ordena pelo texto';
  END IF;
  EXECUTE v_def;
END
$patch$;
