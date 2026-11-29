-- CAIXA-VINCULAR-01 · conserto prioritário (Gabriel 28/11 06:24, Vera): o DARF E-Social 11/2026 (R$ 1.013,23, venc 18/12) foi LIGADO ao
-- lançamento "E-Social", o anexo aparece, mas o lançamento continuou PREVISTO, venc 20/12, forma PIX sem chave — o ponto do "pronto para
-- pagar" ficou âmbar. REGRA UNIVERSAL: vincular um documento de PAGAMENTO (boleto, DARF/guia com código) ao lançamento o deixa PRONTO:
--   · status → programado (só de previsto/programado; agendado, pago e conciliado não mudam);
--   · vencimento = o do documento (marca `vencimento_origem = 'boleto'`);
--   · valor = o do documento — DIFERENTE só com a confirmação do operador (`p_aceitar_valor`), nunca em silêncio; na recorrência o valor
--     do mês fica marcado (`valor_do_mes_origem = 'manual'`: o Propagar não o sobrescreve);
--   · forma = Boleto e `dados_pagamento` = a linha digitável (o ponto fica verde: forma boleto + boleto ligado = pronto_boleto).
-- `fn_boleto_programar` (prévia com `p_simular`, a recusa diz o porquê) e `fn_boleto_programar_desfazer` (volta o antes da trilha, SÓ se o
-- lançamento ainda está como a função o deixou). Só o boleto ligado a UM lançamento (o que paga vários segue como está). Trilha em
-- `boleto_trilha` ('programado' / 'programado_desfeito', com o antes e o depois). A Caixa chama depois de ligar; nada muda sem o gesto.
-- Nenhum dado de cliente muda nesta migration (o E-Social da Vera vai no lote 113650). Funções novas nascem fechadas (só authenticated).
-- DESFAZER: drop das 3 funções e a trava da trilha sem as 2 ações novas (só se nenhuma linha as usar).

SET LOCAL lock_timeout = '2s';
SET LOCAL statement_timeout = '30s';

ALTER TABLE public.boleto_trilha DROP CONSTRAINT boleto_trilha_acao_check;
ALTER TABLE public.boleto_trilha ADD CONSTRAINT boleto_trilha_acao_check
  CHECK ((acao = ANY (ARRAY['entrou'::text, 'entrou_de_novo'::text, 'ligado'::text, 'desligado'::text, 'substituido'::text, 'sem_par'::text, 'descartado'::text, 'reaberto'::text, 'vencimento_corrigido'::text, 'programado'::text, 'programado_desfeito'::text])));

-- a foto do que a regra muda no lançamento
CREATE OR REPLACE FUNCTION public._fn_boleto_foto_do_lancamento(l public.financeiro_lancamentos_v2)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  select jsonb_build_object('lancamento_id', l.id, 'status', l.status_transacao, 'valor', l.valor, 'vencimento', l.data_vencimento,
    'vencimento_origem', l.vencimento_origem, 'forma', l.forma_pagamento, 'dados', l.dados_pagamento,
    'valor_do_mes_origem', l.valor_do_mes_origem, 'valor_do_mes_em', l.valor_do_mes_em)
$function$;

-- o miolo (sem o usuário: o lote 113650 o chama como a rotina); a pública confere o acesso
CREATE OR REPLACE FUNCTION public._fn_boleto_programar(p_boleto uuid, p_lancamento uuid, p_aceitar_valor boolean, p_simular boolean, p_motivo text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare b public.boletos; l public.financeiro_lancamentos_v2; v_n int; v_antes jsonb; v_depois jsonb; v_recusa jsonb;
  v_valor numeric; v_venc date; v_muda_valor boolean; v_status text; v_mudou boolean;
begin
  select * into b from public.boletos where id = p_boleto;
  select * into l from public.financeiro_lancamentos_v2 where id = p_lancamento for update;
  if b.id is null or l.id is null or b.cliente_id <> l.cliente_id then
    raise exception using errcode = '42501', message = 'sem acesso a este registro';
  end if;
  select count(*) into v_n from public.boleto_lancamentos bl where bl.boleto_id = b.id and bl.vivo;
  v_valor := coalesce(b.valor, abs(l.valor));
  v_venc := coalesce(b.vencimento, l.data_vencimento);
  v_muda_valor := b.valor is not null and abs(abs(l.valor) - b.valor) > 0.005;
  v_status := case when l.status_transacao = 'previsto' then 'programado' else l.status_transacao end;
  if not exists (select 1 from public.boleto_lancamentos bl where bl.boleto_id = b.id and bl.lancamento_id = l.id and bl.vivo) then
    v_recusa := jsonb_build_object('motivo', 'nao_ligado', 'frase', 'Este documento não está ligado a este lançamento.');
  elsif v_n <> 1 then
    v_recusa := jsonb_build_object('motivo', 'varios', 'frase', 'O documento paga mais de um lançamento: confira cada um à mão.');
  elsif coalesce(l.cancelado, false) then
    v_recusa := jsonb_build_object('motivo', 'cancelado', 'frase', 'O lançamento está cancelado.');
  elsif l.status_transacao not in ('previsto', 'programado') then
    v_recusa := jsonb_build_object('motivo', 'status', 'frase', format('O lançamento está %s: nada muda.', l.status_transacao));
  elsif v_muda_valor and not coalesce(p_aceitar_valor, false) then
    v_recusa := jsonb_build_object('motivo', 'valor_diferente', 'valor_documento', b.valor, 'valor_lancamento', abs(l.valor),
      'diferenca', round(b.valor - abs(l.valor), 2),
      'frase', format('O documento é R$ %s e o lançamento R$ %s: confirme para o lançamento ficar com o valor do documento.',
                      replace(to_char(b.valor, 'FM999999990.00'), '.', ','), replace(to_char(abs(l.valor), 'FM999999990.00'), '.', ',')));
  end if;
  v_antes := public._fn_boleto_foto_do_lancamento(l);
  v_depois := v_antes || jsonb_build_object('status', v_status, 'valor', case when v_muda_valor then v_valor * sign(l.valor) else l.valor end,
    'vencimento', v_venc, 'vencimento_origem', case when v_venc is distinct from l.data_vencimento then 'boleto' else l.vencimento_origem end,
    'forma', 'Boleto', 'dados', coalesce(to_jsonb(nullif(btrim(coalesce(b.linha_digitavel, '')), '')), l.dados_pagamento));
  if v_muda_valor and l.recorrencia_id is not null then
    v_depois := v_depois || jsonb_build_object('valor_do_mes_origem', 'manual', 'valor_do_mes_em', now());
  end if;
  if v_recusa is not null then
    return jsonb_build_object('ok', false, 'simulado', true, 'recusa', v_recusa, 'antes', v_antes);
  end if;
  v_mudou := (v_antes - 'valor_do_mes_em') is distinct from (v_depois - 'valor_do_mes_em');
  if not v_mudou then
    return jsonb_build_object('ok', true, 'simulado', p_simular, 'ja_estava', true, 'antes', v_antes, 'depois', v_antes);
  end if;
  if p_simular then
    return jsonb_build_object('ok', true, 'simulado', true, 'ja_estava', false, 'antes', v_antes, 'depois', v_depois, 'muda_valor', v_muda_valor);
  end if;
  update public.financeiro_lancamentos_v2 set
      status_transacao = v_depois->>'status',
      valor = (v_depois->>'valor')::numeric,
      data_vencimento = (v_depois->>'vencimento')::date,
      vencimento_origem = v_depois->>'vencimento_origem',
      forma_pagamento = 'Boleto',
      dados_pagamento = v_depois->'dados',
      valor_do_mes_origem = v_depois->>'valor_do_mes_origem',
      valor_do_mes_em = (v_depois->>'valor_do_mes_em')::timestamptz
   where id = l.id;
  insert into public.boleto_trilha (cliente_id, boleto_id, acao, antes, depois, motivo, por)
  values (b.cliente_id, b.id, 'programado', v_antes, v_depois, nullif(btrim(coalesce(p_motivo, '')), ''), auth.uid());
  return jsonb_build_object('ok', true, 'simulado', false, 'ja_estava', false, 'antes', v_antes, 'depois', v_depois, 'muda_valor', v_muda_valor);
end $function$;

CREATE OR REPLACE FUNCTION public.fn_boleto_programar(p_boleto uuid, p_lancamento uuid, p_aceitar_valor boolean DEFAULT false, p_simular boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_cli uuid; r jsonb;
begin
  select cliente_id into v_cli from public.boletos where id = p_boleto;
  if v_cli is null or not coalesce(public.tenant_ok(v_cli), false) then
    raise exception using errcode = '42501', message = 'sem acesso a este registro';
  end if;
  r := public._fn_boleto_programar(p_boleto, p_lancamento, p_aceitar_valor, coalesce(p_simular, true), null);
  if not coalesce(p_simular, true) and (r->>'ok')::boolean is not true then
    raise exception using errcode = 'P0001', message = (r#>>'{recusa,frase}') || ' Nada foi gravado.';
  end if;
  return r;
end $function$;

CREATE OR REPLACE FUNCTION public.fn_boleto_programar_desfazer(p_boleto uuid, p_lancamento uuid, p_simular boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare b public.boletos; l public.financeiro_lancamentos_v2; t public.boleto_trilha; v_agora jsonb;
begin
  select * into b from public.boletos where id = p_boleto;
  if b.id is null or not coalesce(public.tenant_ok(b.cliente_id), false) then
    raise exception using errcode = '42501', message = 'sem acesso a este registro';
  end if;
  select * into l from public.financeiro_lancamentos_v2 where id = p_lancamento and cliente_id = b.cliente_id for update;
  if l.id is null then raise exception using errcode = '42501', message = 'sem acesso a este registro'; end if;
  select * into t from public.boleto_trilha x where x.boleto_id = b.id and x.acao = 'programado' and (x.depois->>'lancamento_id')::uuid = l.id
   order by x.em desc limit 1;
  if t.id is null or exists (select 1 from public.boleto_trilha y where y.boleto_id = b.id and y.acao = 'programado_desfeito'
                                and (y.depois->>'lancamento_id')::uuid = l.id and y.em > t.em) then
    return jsonb_build_object('ok', true, 'simulado', p_simular, 'ja_estava', true);
  end if;
  v_agora := public._fn_boleto_foto_do_lancamento(l);
  if (v_agora - 'valor_do_mes_em') is distinct from (t.depois - 'valor_do_mes_em') then
    if not p_simular then raise exception using errcode = 'P0001', message = 'O lançamento mudou depois de programado pelo documento: desfaça à mão. Nada foi gravado.'; end if;
    return jsonb_build_object('ok', false, 'simulado', true, 'recusa', jsonb_build_object('motivo', 'mudou', 'frase', 'O lançamento mudou depois de programado pelo documento: desfaça à mão.'));
  end if;
  if p_simular then return jsonb_build_object('ok', true, 'simulado', true, 'ja_estava', false, 'volta', t.antes); end if;
  update public.financeiro_lancamentos_v2 set
      status_transacao = t.antes->>'status',
      valor = (t.antes->>'valor')::numeric,
      data_vencimento = (t.antes->>'vencimento')::date,
      vencimento_origem = t.antes->>'vencimento_origem',
      forma_pagamento = t.antes->>'forma',
      dados_pagamento = case when jsonb_typeof(t.antes->'dados') = 'null' then null else t.antes->'dados' end,
      valor_do_mes_origem = t.antes->>'valor_do_mes_origem',
      valor_do_mes_em = (t.antes->>'valor_do_mes_em')::timestamptz
   where id = l.id;
  insert into public.boleto_trilha (cliente_id, boleto_id, acao, antes, depois, motivo, por)
  values (b.cliente_id, b.id, 'programado_desfeito', v_agora, t.antes, 'desfeito na Caixa', auth.uid());
  return jsonb_build_object('ok', true, 'simulado', false, 'ja_estava', false, 'volta', t.antes);
end $function$;

REVOKE ALL ON FUNCTION public._fn_boleto_foto_do_lancamento(public.financeiro_lancamentos_v2) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._fn_boleto_programar(uuid, uuid, boolean, boolean, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_boleto_programar(uuid, uuid, boolean, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.fn_boleto_programar_desfazer(uuid, uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_boleto_programar(uuid, uuid, boolean, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.fn_boleto_programar_desfazer(uuid, uuid, boolean) TO authenticated;
