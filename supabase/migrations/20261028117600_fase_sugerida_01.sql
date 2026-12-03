-- FASE-SUGERIDA-01 (Gabriel 01/12 08:30, mini-mock v1 aprovado + D1–D4 = sim): a FASE (cria/recria/engorda) sugerida no NOVO lançamento de
-- pecuária = a fase do ÚLTIMO lançamento COM fase (D1) do cliente, nos últimos 24 meses (D4), procurado nesta ordem (D2) e parando no 1º:
--   1 'produto'              — um item da nota deste lançamento (NCM + descrição, sem acento/caixa: `_fn_normalizar_texto`) igual a um item
--                              da nota de um lançamento anterior (lançamento → documento → nota pela chave → itens);
--   2 'fornecedor_subcentro' — o mesmo fornecedor no mesmo subcentro (plano_conta_id);
--   3 'fornecedor'           — o mesmo fornecedor;
--   nada = null (a tela fica no "Todas (rateia)").
-- SÓ LEITURA: nada grava (a tela põe o sugerido no campo e ele grava ao Salvar — D3). SECURITY INVOKER (a RLS por tenant já filtra) + a recusa
-- explícita (42501) para cliente sem acesso; nasce fechada (só authenticated). O mesmo desenho da `fn_conta_sugerida_historico` (119350).
set lock_timeout = '2s';

do $$
begin
  if to_regprocedure('public.fn_fase_sugerida(uuid, uuid, uuid, jsonb)') is not null then
    raise exception 'FASE-SUGERIDA-01 117600: a função já existe: refazer.';
  end if;
end $$;

create function public.fn_fase_sugerida(p_cliente_id uuid, p_favorecido_id uuid, p_plano_conta_id uuid, p_itens jsonb default '[]'::jsonb)
returns jsonb language plpgsql stable security invoker set search_path = pg_catalog, public as $$
declare v_desde date := (current_date - interval '24 months')::date; v jsonb;
begin
  if p_cliente_id is null or not coalesce(public.tenant_ok(p_cliente_id), false) then
    raise exception using errcode = '42501', message = 'Você não tem acesso a este cliente.';
  end if;

  -- 1 · o mesmo PRODUTO (os itens vêm da nota que a tela leu: [{ncm, descricao}])
  if jsonb_typeof(p_itens) = 'array' and jsonb_array_length(p_itens) > 0 then
    select jsonb_build_object('fase', l.fase, 'base', 'produto', 'nome', i.descricao, 'data', l.data_competencia, 'lancamento_id', l.id)
      into v
      from jsonb_to_recordset(p_itens) as q(ncm text, descricao text)
      join public.nota_fiscal_itens i
        on i.cliente_id = p_cliente_id and i.ncm = nullif(btrim(q.ncm), '')
       and public._fn_normalizar_texto(i.descricao) = public._fn_normalizar_texto(q.descricao)
      join public.nota_fiscal n on n.id = i.nota_id
      join public.financeiro_lancamento_documentos d
        on d.cliente_id = p_cliente_id and d.chave_acesso = n.chave_acesso and d.cancelado is not true
      join public.financeiro_lancamentos_v2 l on l.id = d.lancamento_id
     where l.cliente_id = p_cliente_id and l.cancelado is not true and nullif(l.fase, '') is not null and l.data_competencia >= v_desde
     order by l.data_competencia desc, l.created_at desc
     limit 1;
    if v is not null then return v; end if;
  end if;

  if p_favorecido_id is null then return null; end if;

  -- 2 · o mesmo FORNECEDOR no mesmo SUBCENTRO
  if p_plano_conta_id is not null then
    select jsonb_build_object('fase', l.fase, 'base', 'fornecedor_subcentro', 'nome', f.nome, 'subcentro', p.subcentro,
                              'data', l.data_competencia, 'lancamento_id', l.id)
      into v
      from public.financeiro_lancamentos_v2 l
      join public.financeiro_fornecedores f on f.id = l.favorecido_id
      left join public.financeiro_plano_contas p on p.id = l.plano_conta_id
     where l.cliente_id = p_cliente_id and l.favorecido_id = p_favorecido_id and l.plano_conta_id = p_plano_conta_id
       and l.cancelado is not true and nullif(l.fase, '') is not null and l.data_competencia >= v_desde
     order by l.data_competencia desc, l.created_at desc
     limit 1;
    if v is not null then return v; end if;
  end if;

  -- 3 · o mesmo FORNECEDOR
  select jsonb_build_object('fase', l.fase, 'base', 'fornecedor', 'nome', f.nome, 'data', l.data_competencia, 'lancamento_id', l.id)
    into v
    from public.financeiro_lancamentos_v2 l
    join public.financeiro_fornecedores f on f.id = l.favorecido_id
   where l.cliente_id = p_cliente_id and l.favorecido_id = p_favorecido_id
     and l.cancelado is not true and nullif(l.fase, '') is not null and l.data_competencia >= v_desde
   order by l.data_competencia desc, l.created_at desc
   limit 1;
  return v;
end $$;
revoke all on function public.fn_fase_sugerida(uuid, uuid, uuid, jsonb) from public, anon;
grant execute on function public.fn_fase_sugerida(uuid, uuid, uuid, jsonb) to authenticated;
