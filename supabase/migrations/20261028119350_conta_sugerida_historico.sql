-- NF-CARTAO-SUGERE-01 (Gabriel 30/11 07:0x, mock v1 aprovado): o HISTÓRICO que a sugestão da conta de uma nota usa — em que conta o cliente
-- pagou (a) ESTE fornecedor e (b) cada ATIVIDADE (escopo_negocio), nos últimos N meses. SÓ LEITURA: nada grava. A regra (bandeira da nota →
-- fornecedor → titular/fazenda → atividade) mora na tela (`sugerirContaDaNota`), que explica cada passo; o banco só conta.
-- SECURITY INVOKER (a RLS por tenant já filtra) + a recusa explícita (42501) para cliente sem acesso; nasce fechada (só authenticated).
set lock_timeout = '2s';

do $$
begin
  if to_regprocedure('public.fn_conta_sugerida_historico(uuid, uuid, integer)') is not null then
    raise exception 'NF-CARTAO-SUGERE 119350: a função já existe: refazer.';
  end if;
end $$;

create function public.fn_conta_sugerida_historico(p_cliente_id uuid, p_favorecido_id uuid, p_meses integer default 12)
returns jsonb language plpgsql stable security invoker set search_path = pg_catalog, public as $$
declare v_desde date := (current_date - make_interval(months => greatest(1, least(coalesce(p_meses, 12), 36))))::date; v jsonb;
begin
  if p_cliente_id is null or not coalesce(public.tenant_ok(p_cliente_id), false) then
    raise exception using errcode = '42501', message = 'Você não tem acesso a este cliente.';
  end if;
  with vivos as (
    select l.conta_bancaria_id conta, l.favorecido_id, coalesce(nullif(l.escopo_negocio, ''), '(sem)') escopo, l.data_competencia
      from public.financeiro_lancamentos_v2 l
     where l.cliente_id = p_cliente_id and l.cancelado is not true and l.tipo_operacao like '2%'
       and l.conta_bancaria_id is not null and l.data_competencia >= v_desde
  )
  select jsonb_build_object(
    'desde', v_desde,
    'fornecedor', coalesce((select jsonb_agg(jsonb_build_object('conta_id', conta, 'n', n, 'ultimo', ultimo) order by n desc, ultimo desc)
                              from (select conta, count(*) n, max(data_competencia) ultimo from vivos
                                     where p_favorecido_id is not null and favorecido_id = p_favorecido_id group by conta) f), '[]'::jsonb),
    'atividade', coalesce((select jsonb_agg(jsonb_build_object('conta_id', conta, 'escopo', escopo, 'n', n) order by escopo, n desc)
                             from (select conta, escopo, count(*) n from vivos group by conta, escopo) a), '[]'::jsonb))
    into v;
  return v;
end $$;
revoke all on function public.fn_conta_sugerida_historico(uuid, uuid, integer) from public, anon;
grant execute on function public.fn_conta_sugerida_historico(uuid, uuid, integer) to authenticated;
