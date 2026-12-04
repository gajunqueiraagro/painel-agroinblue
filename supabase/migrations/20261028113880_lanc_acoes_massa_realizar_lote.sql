-- LANC-ACOES-MASSA-01 fatia 1 (Gabriel 04/12: A1–A6 sim; mock v2 aprovado 15:42) — "Marcar realizado" em massa no padrão:
-- UM gesto = UMA transação = UM `gesto` (o AUDITORIA-REVERTER-01 acha o gesto por ele), com PRÉVIA linha a linha (p_simular) e o motivo
-- de quem fica de fora. Era um UPDATE direto do navegador em blocos de 100 (marcarRealizadoEmLote): sem prévia, sem gesto, e o bloco
-- que falhava deixava os anteriores gravados.
-- Fica de fora (as MESMAS regras da tela de hoje + as do Gabriel): não encontrado · excluído · já realizado/conciliado · casado com o
-- extrato · sem conta · sem data de pagamento · status fora de previsto/programado/agendado · exercício entregue no LCDPR (A4) ·
-- perfil do cliente não muda pagamento em massa (A5: só o admin AgroinBlue e o perfil financeiro).
-- Função nova nasce fechada: tenant_ok (42501), sem PUBLIC/anon; nunca 40001.
create or replace function public.fn_lancamentos_realizar_lote(p_cliente uuid, p_itens jsonb, p_simular boolean default true)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_gesto timestamptz := now();
  v_pode boolean;
  v_ok jsonb := '[]'::jsonb;
  v_recusas jsonb := '[]'::jsonb;
  r record;
  v_cod text; v_frase text; v_trava text;
begin
  if p_cliente is null or not coalesce(public.tenant_ok(p_cliente), false) then
    raise exception using errcode = '42501', message = 'Você não tem acesso a este cliente.';
  end if;
  if jsonb_typeof(coalesce(p_itens, 'null'::jsonb)) <> 'array' then
    raise exception using errcode = '22023', message = 'Os lançamentos vieram num formato que não sei ler.';
  end if;
  v_pode := public.is_admin_agroinblue(auth.uid())
    or exists (select 1 from public.cliente_membros m where m.user_id = auth.uid() and m.cliente_id = p_cliente and m.ativo and m.perfil = 'financeiro');

  for r in
    select x.pedido, x.data_pgto, l.id, l.cancelado, l.status_transacao, l.conta_bancaria_id, l.fazenda_id, l.data_pagamento
      from (select distinct on (nullif(e->>'id', '')::uuid) nullif(e->>'id', '')::uuid pedido,
                   case when coalesce(e->>'data_pagamento', '') ~ '^\d{4}-\d{2}-\d{2}$' then (e->>'data_pagamento')::date end data_pgto
              from jsonb_array_elements(p_itens) e where nullif(e->>'id', '') is not null) x
      left join public.financeiro_lancamentos_v2 l on l.id = x.pedido and l.cliente_id = p_cliente
  loop
    v_cod := null; v_frase := null; v_trava := null;
    if not v_pode then
      v_cod := 'perfil'; v_frase := 'Pagamento em massa é do financeiro/consultor: o perfil do cliente marca um a um.';
    elsif r.id is null then
      v_cod := 'nao_encontrado'; v_frase := 'Lançamento não encontrado neste cliente.';
    elsif r.cancelado then
      v_cod := 'excluido'; v_frase := 'Excluído.';
    elsif r.status_transacao in ('realizado', 'conciliado') then
      v_cod := 'ja_realizado'; v_frase := 'Já realizado.';
    elsif public._fin_lancamento_casado_com_extrato(r.id) then
      v_cod := 'conciliado'; v_frase := 'Casado com o extrato: o banco já disse o estado.';
    elsif r.status_transacao not in ('previsto', 'programado', 'agendado') then
      v_cod := 'outro_status'; v_frase := format('Status «%s»: só previsto, programado ou agendado viram realizado.', r.status_transacao);
    elsif r.conta_bancaria_id is null then
      v_cod := 'sem_conta'; v_frase := 'Sem conta: escolha a conta antes de marcar realizado.';
    elsif r.data_pgto is null then
      v_cod := 'sem_data'; v_frase := 'Sem data de pagamento.';
    else
      v_trava := public._fn_lcdpr_trava_do_pagamento(r.fazenda_id, r.data_pgto, 'realizado', false);
      if v_trava is not null then
        v_cod := 'mes_fechado'; v_frase := format('Exercício %s entregue no LCDPR: o consultor reabre com motivo.', v_trava);
      end if;
    end if;
    if v_cod is null then
      v_ok := v_ok || jsonb_build_object('id', r.id, 'antes', jsonb_build_object('status', r.status_transacao, 'data_pagamento', r.data_pagamento),
                                         'depois', jsonb_build_object('status', 'realizado', 'data_pagamento', r.data_pgto));
    else
      v_recusas := v_recusas || jsonb_build_object('id', r.pedido, 'codigo', v_cod, 'frase', v_frase);
    end if;
  end loop;

  if p_simular or jsonb_array_length(v_ok) = 0 then
    return jsonb_build_object('simulado', p_simular, 'mudam', v_ok, 'recusas', v_recusas, 'gesto', null);
  end if;

  update public.financeiro_lancamentos_v2 l
     set status_transacao = 'realizado', data_pagamento = (o->'depois'->>'data_pagamento')::date, editado_manual = true,
         updated_by = auth.uid(), updated_at = v_gesto
    from jsonb_array_elements(v_ok) o
   where l.id = (o->>'id')::uuid and l.cliente_id = p_cliente and l.cancelado = false;

  return jsonb_build_object('simulado', false, 'mudam', v_ok, 'recusas', v_recusas, 'gesto', v_gesto);
end
$function$;

revoke all on function public.fn_lancamentos_realizar_lote(uuid, jsonb, boolean) from public, anon;
grant execute on function public.fn_lancamentos_realizar_lote(uuid, jsonb, boolean) to authenticated, service_role;
