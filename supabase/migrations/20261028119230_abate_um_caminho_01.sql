-- ABATE-UM-CAMINHO-01 (mock aprovado pelo Gabriel 29/11 08:54; Chat 08:56; D1–D5 pela recomendação) — um motor só: a OC do abate.
-- Este lote só LÊ (nenhuma tabela nova, nenhuma escrita):
--  1. fn_abate_achar   — a função ÚNICA "achar o abate", para as 4 portas (Importar abate, OC à mão, NF pelo Financeiro, abate antigo).
--     D1: comprador pela RAIZ do CNPJ (8 dígitos; CPF inteiro) — sem cadastro, pelo NOME (marcado) — + data ±15 dias +
--     cabeças iguais (quando as duas pontas têm) + valor ±5% (quando as duas pontas têm). Procura em 3 lugares:
--       'oc'            — a OC de abate (rascunho entra, marcado);
--       'receita_solta' — a receita do Financeiro que não é parte de OC nenhuma (o duplicado que nasce pela porta da NF);
--       'abate_antigo'  — o abate do diálogo antigo do rebanho, sem OC (agrupado por data + fazenda + comprador: 1 abate = N linhas).
--     A CHAVE de um documento do abate (a NF e as que ela referencia, ex.: a NF do produtor) casa direto ('chave', o mais forte,
--     sem filtro de cabeças/valor). Nunca liga nada: devolve os candidatos; a porta pede o clique (D1).
--  2. fn_abate_checklist(operacao) — as 7 peças do abate (D2): NF do produtor · NF do frigorífico · romaneio · NPR · acerto · GTA ·
--     recebimento (parte da OC casada no extrato; confere = recebido igual ao líquido do acerto, tolerância R$ 0,01). Nunca bloqueia.
set local lock_timeout = '2s';

create or replace function public._fn_doc_raiz(p_doc text)
 returns text
 language sql
 immutable
 set search_path to 'pg_catalog', 'public'
as $function$
  select case length(d) when 14 then left(d, 8) when 11 then d else null end
    from (select regexp_replace(coalesce(p_doc, ''), '\D', '', 'g') as d) x
$function$;

-- o primeiro nome que identifica o comprador ("jbs", "minerva", "fortunceres", "frigolon"); palavras genéricas não contam
create or replace function public._fn_abate_nome_chave(p_nome text)
 returns text
 language sql
 stable
 set search_path to 'pg_catalog', 'public'
as $function$
  select w from unnest(regexp_split_to_array(public._fn_normalizar_texto(coalesce(p_nome, '')), '[^a-z0-9]+')) with ordinality t(w, n)
   where length(w) >= 3 and w not in ('sa', 'ltda', 'frigorifico', 'frigorificos', 'industria', 'comercio', 'alimentos', 'unid', 'unidade', 'abate', 'abatedouro', 'the', 'de', 'do', 'da', 'dos', 'das')
   order by n limit 1
$function$;

create or replace function public.fn_abate_achar(p_cliente uuid, p_data date, p_comprador_id uuid default null, p_comprador_documento text default null,
  p_comprador_nome text default null, p_cabecas integer default null, p_valor numeric default null, p_ignorar_operacao uuid default null,
  p_chaves text[] default null)
 returns table (origem text, ids uuid[], data date, fazenda text, comprador text, cabecas integer, valor numeric, casou_por text,
                dias integer, valor_dif_pct numeric, rascunho boolean, rotulo text)
 language plpgsql
 stable security definer
 set search_path to 'pg_catalog', 'public'
as $function$
#variable_conflict use_column
declare v_raiz text; v_nome text; v_de date; v_ate date; v_chaves text[];
begin
  perform public._fn_exigir_tenant_das_linhas(array[p_cliente]);
  -- as chaves de 44 dígitos que o documento traz (a própria NF e as referenciadas: a NF do produtor do abate)
  select array_agg(distinct d) into v_chaves from (select regexp_replace(c, '\D', '', 'g') as d from unnest(coalesce(p_chaves, '{}'::text[])) c) x where length(d) = 44;
  if p_data is null then raise exception using errcode = '22023', message = 'Informe a data do abate.'; end if;
  select coalesce(public._fn_doc_raiz(p_comprador_documento), public._fn_doc_raiz(f.cpf_cnpj)),
         public._fn_abate_nome_chave(coalesce(p_comprador_nome, f.nome))
    into v_raiz, v_nome
    from (select 1) z left join public.financeiro_fornecedores f on f.id = p_comprador_id and f.cliente_id = p_cliente;
  if v_raiz is null and v_nome is null and v_chaves is null then
    raise exception using errcode = '22023', message = 'Informe o comprador (cadastro, CNPJ ou nome) ou a chave de um documento do abate.';
  end if;
  v_de := p_data - 15; v_ate := p_data + 15;
  return query
  with cand as (
    -- 1. a OC de abate
    select 'oc'::text as origem, array[o.id] as ids, coalesce(o.data_abate, o.data_operacao)::date as data, o.fazenda_id,
           f.nome as comprador, f.cpf_cnpj as doc,
           coalesce(o.qtd_negociada, (select sum(lo.qtd_negociada)::integer from public.zoo_operacao_lotes lo where lo.operacao_id = o.id)) as cab,
           coalesce(nullif(o.valor_total, 0), nullif(o.valor_acordado, 0), nullif(o.valor_bruto, 0),
                    (select nullif(sum(ab.valor_liquido), 0) from public.zoo_operacao_abate ab where ab.operacao_id = o.id)) as valor,
           coalesce(o.rascunho, false) as rascunho,
           'Abate de ' || to_char(coalesce(o.data_abate, o.data_operacao), 'DD/MM/YYYY') || coalesce(' · ' || nullif(btrim(f.nome), ''), '') as rotulo,
           exists (select 1 from public.zoo_operacao_documentos dk where dk.operacao_id = o.id and not dk.cancelado
                    and regexp_replace(coalesce(dk.chave_acesso, ''), '\D', '', 'g') = any (v_chaves)) as tem_chave
      from public.zoo_operacoes_comerciais o
      left join public.financeiro_fornecedores f on f.id = o.contraparte_id
     where o.cliente_id = p_cliente and o.tipo_operacao = 'abate' and o.cancelado_em is null and o.status_comercial <> 'cancelada'
       and o.id is distinct from p_ignorar_operacao and coalesce(o.is_teste, false) = false
       and coalesce(o.data_abate, o.data_operacao) between v_de and v_ate
    union all
    -- 2. a receita solta do Financeiro (não é parte de OC)
    select 'receita_solta', array[l.id], l.data_competencia, l.fazenda_id, f.nome, f.cpf_cnpj,
           nullif(substring(l.descricao from '(?i)abate\s+0*([0-9]+)'), '')::integer, l.valor, false,
           coalesce(l.descricao, 'Receita') || ' · ' || to_char(l.data_competencia, 'DD/MM/YYYY'),
           exists (select 1 from public.financeiro_lancamento_documentos dk where dk.lancamento_id = l.id and not coalesce(dk.cancelado, false)
                    and regexp_replace(coalesce(dk.chave_acesso, ''), '\D', '', 'g') = any (v_chaves))
      from public.financeiro_lancamentos_v2 l
      left join public.financeiro_fornecedores f on f.id = l.favorecido_id
     where l.cliente_id = p_cliente and not l.cancelado and l.tipo_operacao = '1-Entradas'
       and l.data_competencia between v_de and v_ate
       and not exists (select 1 from public.zoo_operacao_partes p where p.financeiro_lancamento_id = l.id and not p.cancelada)
    union all
    -- 3. o abate antigo do rebanho (sem OC), agrupado: um abate vira várias linhas (uma por categoria)
    select 'abate_antigo', array_agg(a.id order by a.id), a.data, a.fazenda_id, min(coalesce(f.nome, a.fornecedor_nome_snapshot, a.frigorifico, a.abate_frigorifico)),
           min(f.cpf_cnpj), sum(a.quantidade)::integer, sum(a.valor_total), false,
           'Abate antigo de ' || to_char(a.data, 'DD/MM/YYYY') || ' · ' || sum(a.quantidade) || ' cab' ||
             coalesce(' · ' || min(coalesce(f.nome, a.fornecedor_nome_snapshot, a.frigorifico, a.abate_frigorifico)), ''),
           false
      from public.lancamentos a
      left join public.financeiro_fornecedores f on f.id = a.fornecedor_id
     where a.cliente_id = p_cliente and a.tipo = 'abate' and a.cenario = 'realizado' and not a.cancelado
       and a.data between v_de and v_ate
       and not exists (select 1 from public.zoo_operacao_movimentacoes m where m.movimentacao_id = a.id)
     group by a.data, a.fazenda_id, coalesce(a.fornecedor_id::text, public._fn_abate_nome_chave(coalesce(a.fornecedor_nome_snapshot, a.frigorifico, a.abate_frigorifico)))
  ), casou as (
    select c.*,
           case when c.tem_chave then 'chave'
                when v_raiz is not null and public._fn_doc_raiz(c.doc) = v_raiz then 'cnpj'
                when v_nome is not null and public._fn_abate_nome_chave(c.comprador) = v_nome then 'nome' end as por
      from cand c
  )
  select c.origem, c.ids, c.data, fz.nome, c.comprador, c.cab, round(c.valor, 2), c.por, (c.data - p_data)::integer,
         case when p_valor is not null and p_valor <> 0 and c.valor is not null then round(100 * (c.valor - p_valor) / p_valor, 2) end,
         c.rascunho, c.rotulo
    from casou c left join public.fazendas fz on fz.id = c.fazenda_id
   where c.por is not null
     and (c.por = 'chave' or p_cabecas is null or c.cab is null or c.cab = p_cabecas)
     and (c.por = 'chave' or p_valor is null or c.valor is null or abs(c.valor - p_valor) <= abs(p_valor) * 0.05)
   order by (c.por = 'chave') desc, (c.por = 'cnpj') desc, abs(c.data - p_data), c.origem;
end $function$;

create or replace function public.fn_abate_checklist(p_operacao uuid)
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to 'pg_catalog', 'public'
as $function$
declare o public.zoo_operacoes_comerciais%rowtype; v_cab integer; v_liq numeric; v_rec numeric; v_rec_conc boolean; v_itens jsonb; v_ok integer;
begin
  select * into o from public.zoo_operacoes_comerciais where id = p_operacao;
  perform public._fn_exigir_tenant_das_linhas(array[o.cliente_id]);
  if o.tipo_operacao is distinct from 'abate' then
    raise exception using errcode = '22023', message = 'O checklist é do abate; esta operação não é abate.';
  end if;
  v_cab := coalesce(o.qtd_negociada, (select sum(lo.qtd_negociada)::integer from public.zoo_operacao_lotes lo where lo.operacao_id = o.id));
  select sum(a.valor_liquido) into v_liq from public.zoo_operacao_abate a where a.operacao_id = o.id and coalesce(a.cenario, 'realizado') = 'realizado';
  select sum(l.valor), bool_and(exists (select 1 from public.conciliacao_bancaria_itens ci where ci.lancamento_id = l.id and ci.desfeito_em is null))
    into v_rec, v_rec_conc
    from public.zoo_operacao_partes p join public.financeiro_lancamentos_v2 l on l.id = p.financeiro_lancamento_id
   where p.operacao_id = o.id and not p.cancelada and not l.cancelado and l.tipo_operacao = '1-Entradas'
     and p.componente in ('recebimento', 'principal');  -- o dinheiro que entra (a entrega é sem caixa; deduções e taxas ficam fora)
  with pecas(ordem, peca, rotulo) as (values
    (1, 'nf_produtor', 'NF do produtor'), (2, 'nf_principal', 'NF do frigorífico'), (3, 'romaneio', 'Romaneio'),
    (4, 'npr', 'NPR'), (5, 'acerto', 'Acerto'), (6, 'gta', 'GTA'))
  select jsonb_agg(jsonb_build_object(
           'peca', p.peca, 'rotulo', p.rotulo,
           'status', case when d.n > 0 then 'ok' else 'falta' end,
           'documentos', coalesce(d.docs, '[]'::jsonb),
           'cabecas', d.cab,
           'confere_cabecas', case when d.cab is null or v_cab is null then null else d.cab = v_cab end) order by p.ordem)
    into v_itens
    from pecas p
    left join lateral (
      select count(*) as n, sum(x.cab)::integer as cab,
             jsonb_agg(jsonb_build_object('id', x.id, 'numero', x.numero, 'cab', x.cab, 'data', x.data_emissao, 'chave', x.chave_acesso) order by x.data_emissao) as docs
        from public.zoo_operacao_documentos x
       where x.operacao_id = o.id and not x.cancelado
         and (x.especie = p.peca or (p.peca = 'npr' and x.especie = 'npr'))) d on true;
  v_itens := v_itens || jsonb_build_array(jsonb_build_object(
    'peca', 'recebimento', 'rotulo', 'Recebimento',
    'status', case when coalesce(v_rec_conc, false) then 'ok' else 'falta' end,
    'recebido', v_rec, 'liquido_do_acerto', v_liq,
    'confere_valor', case when v_rec is null or v_liq is null or not coalesce(v_rec_conc, false) then null else abs(v_rec - v_liq) <= 0.01 end));
  select count(*) into v_ok from jsonb_array_elements(v_itens) e where e->>'status' = 'ok';
  return jsonb_build_object('operacao_id', o.id, 'cabecas', v_cab, 'completas', v_ok, 'de', 7,
    'proximo', (select e->>'rotulo' from jsonb_array_elements(v_itens) with ordinality t(e, n)
                 where e->>'status' = 'falta' order by case e->>'peca' when 'acerto' then 0 when 'nf_produtor' then 1 when 'nf_principal' then 2 else 3 end, n limit 1),
    'itens', v_itens);
end $function$;

revoke all on function public._fn_doc_raiz(text) from public, anon;
revoke all on function public._fn_abate_nome_chave(text) from public, anon;
revoke all on function public.fn_abate_achar(uuid, date, uuid, text, text, integer, numeric, uuid, text[]) from public, anon;
revoke all on function public.fn_abate_checklist(uuid) from public, anon;
grant execute on function public._fn_doc_raiz(text) to authenticated;
grant execute on function public._fn_abate_nome_chave(text) to authenticated;
grant execute on function public.fn_abate_achar(uuid, date, uuid, text, text, integer, numeric, uuid, text[]) to authenticated;
grant execute on function public.fn_abate_checklist(uuid) to authenticated;
