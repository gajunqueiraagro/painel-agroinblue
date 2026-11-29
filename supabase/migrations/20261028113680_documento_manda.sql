-- CAIXA-VINCULAR-01 · "O DOCUMENTO MANDA" para QUALQUER documento de pagamento (Gabriel 28/11, CAIXA-VINCULAR-01b; Chat 29/11 10:33,
-- caso real Energisa da Santa Rita: a fatura NF3e de R$ 61,29 foi vinculada ao previsto "Conta energia - BTG" de R$ 100,00 estimado e o
-- lançamento ficou 100,00 / Previsto — "o lançamento não muda" contrariava a regra). A 113640 fez isso só para o BOLETO ligado; esta faz
-- para o resto (fatura de consumo NF3e, guia FGTS/DARF lida, NF-e com duplicata) — o que o documento lido traz vem por parâmetro:
--   · status → programado (só de previsto/programado; agendado, pago e conciliado não mudam);
--   · vencimento e valor = os do documento (valor DIFERENTE só com `p_aceitar_valor`, a confirmação do operador; na recorrência o valor
--     do mês fica marcado 'manual'); a origem do vencimento diz de onde veio ('nota' ou 'boleto');
--   · forma e dados de pagamento quando o documento traz (linha digitável → Boleto; Pix copia e cola → PIX); sem eles, ficam como estão.
-- `fn_lancamento_documento_manda` (prévia com `p_simular`; a recusa diz o porquê) e `..._desfazer` (volta o antes, SÓ se o lançamento
-- ainda está como a função o deixou). A trilha fica em `financeiro_documento_manda` (antes, depois, motivo, quem, quando, desfeito).
-- A tela chama depois da confirmação lado a lado; nada muda sem o gesto. Nenhum dado de cliente muda nesta migration.
-- DESFAZER: drop das 2 funções e da tabela (só se vazia).

SET LOCAL lock_timeout = '2s';
SET LOCAL statement_timeout = '30s';

CREATE TABLE IF NOT EXISTS public.financeiro_documento_manda (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_id uuid NOT NULL REFERENCES public.clientes (id),
  lancamento_id uuid NOT NULL REFERENCES public.financeiro_lancamentos_v2 (id),
  antes jsonb NOT NULL,
  depois jsonb NOT NULL,
  motivo text,
  por uuid,
  em timestamptz NOT NULL DEFAULT now(),
  desfeito_em timestamptz,
  desfeito_por uuid
);
CREATE INDEX IF NOT EXISTS idx_financeiro_documento_manda_lanc ON public.financeiro_documento_manda (lancamento_id, em DESC);
ALTER TABLE public.financeiro_documento_manda ENABLE ROW LEVEL SECURITY;
CREATE POLICY financeiro_documento_manda_ler ON public.financeiro_documento_manda FOR SELECT TO authenticated USING (public.tenant_ok(cliente_id));
REVOKE ALL ON public.financeiro_documento_manda FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.financeiro_documento_manda TO authenticated;
GRANT ALL ON public.financeiro_documento_manda TO service_role;

CREATE OR REPLACE FUNCTION public.fn_lancamento_documento_manda(p_lancamento uuid, p_valor numeric, p_vencimento date, p_origem_vencimento text,
  p_forma text DEFAULT NULL::text, p_dados text DEFAULT NULL::text, p_aceitar_valor boolean DEFAULT false, p_motivo text DEFAULT NULL::text,
  p_simular boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare l public.financeiro_lancamentos_v2; v_sim boolean := coalesce(p_simular, true); v_antes jsonb; v_depois jsonb; v_recusa jsonb;
  v_muda_valor boolean; v_venc date; v_status text;
begin
  select * into l from public.financeiro_lancamentos_v2 where id = p_lancamento for update;
  if l.id is null or not coalesce(public.tenant_ok(l.cliente_id), false) then
    raise exception using errcode = '42501', message = 'sem acesso a este registro';
  end if;
  if p_origem_vencimento is not null and p_origem_vencimento not in ('nota', 'boleto') then
    raise exception using errcode = '22023', message = 'Origem do vencimento inválida.';
  end if;
  v_muda_valor := p_valor is not null and abs(abs(l.valor) - p_valor) > 0.005;
  v_venc := coalesce(p_vencimento, l.data_vencimento);
  v_status := case when l.status_transacao = 'previsto' then 'programado' else l.status_transacao end;
  if coalesce(l.cancelado, false) then
    v_recusa := jsonb_build_object('motivo', 'cancelado', 'frase', 'O lançamento está cancelado.');
  elsif l.status_transacao not in ('previsto', 'programado') then
    v_recusa := jsonb_build_object('motivo', 'status', 'frase', format('O lançamento está %s: nada muda.', l.status_transacao));
  elsif v_muda_valor and not coalesce(p_aceitar_valor, false) then
    v_recusa := jsonb_build_object('motivo', 'valor_diferente', 'valor_documento', p_valor, 'valor_lancamento', abs(l.valor),
      'diferenca', round(p_valor - abs(l.valor), 2),
      'frase', format('O documento é R$ %s e o lançamento R$ %s: confirme para o lançamento ficar com o valor do documento.',
                      replace(to_char(p_valor, 'FM999999990.00'), '.', ','), replace(to_char(abs(l.valor), 'FM999999990.00'), '.', ',')));
  end if;
  v_antes := public._fn_boleto_foto_do_lancamento(l);
  v_depois := v_antes || jsonb_build_object('status', v_status, 'valor', case when v_muda_valor then p_valor * sign(l.valor) else l.valor end,
    'vencimento', v_venc,
    'vencimento_origem', case when v_venc is distinct from l.data_vencimento then coalesce(p_origem_vencimento, l.vencimento_origem) else l.vencimento_origem end,
    'forma', coalesce(nullif(btrim(coalesce(p_forma, '')), ''), l.forma_pagamento),
    'dados', coalesce(to_jsonb(nullif(btrim(coalesce(p_dados, '')), '')), l.dados_pagamento));
  if v_muda_valor and l.recorrencia_id is not null then
    v_depois := v_depois || jsonb_build_object('valor_do_mes_origem', 'manual', 'valor_do_mes_em', now());
  end if;
  if v_recusa is not null then
    if not v_sim then raise exception using errcode = 'P0001', message = (v_recusa->>'frase') || ' Nada foi gravado.'; end if;
    return jsonb_build_object('ok', false, 'simulado', true, 'recusa', v_recusa, 'antes', v_antes);
  end if;
  if (v_antes - 'valor_do_mes_em') is not distinct from (v_depois - 'valor_do_mes_em') then
    return jsonb_build_object('ok', true, 'simulado', v_sim, 'ja_estava', true, 'antes', v_antes, 'depois', v_antes);
  end if;
  if v_sim then
    return jsonb_build_object('ok', true, 'simulado', true, 'ja_estava', false, 'antes', v_antes, 'depois', v_depois, 'muda_valor', v_muda_valor);
  end if;
  update public.financeiro_lancamentos_v2 set
      status_transacao = v_depois->>'status',
      valor = (v_depois->>'valor')::numeric,
      data_vencimento = (v_depois->>'vencimento')::date,
      vencimento_origem = v_depois->>'vencimento_origem',
      forma_pagamento = v_depois->>'forma',
      dados_pagamento = case when jsonb_typeof(v_depois->'dados') = 'null' then null else v_depois->'dados' end,
      valor_do_mes_origem = v_depois->>'valor_do_mes_origem',
      valor_do_mes_em = (v_depois->>'valor_do_mes_em')::timestamptz
   where id = l.id;
  insert into public.financeiro_documento_manda (cliente_id, lancamento_id, antes, depois, motivo, por)
  values (l.cliente_id, l.id, v_antes, v_depois, nullif(btrim(coalesce(p_motivo, '')), ''), auth.uid());
  return jsonb_build_object('ok', true, 'simulado', false, 'ja_estava', false, 'antes', v_antes, 'depois', v_depois, 'muda_valor', v_muda_valor);
end $function$;

CREATE OR REPLACE FUNCTION public.fn_lancamento_documento_manda_desfazer(p_lancamento uuid, p_simular boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare l public.financeiro_lancamentos_v2; t public.financeiro_documento_manda; v_agora jsonb;
begin
  select * into l from public.financeiro_lancamentos_v2 where id = p_lancamento for update;
  if l.id is null or not coalesce(public.tenant_ok(l.cliente_id), false) then
    raise exception using errcode = '42501', message = 'sem acesso a este registro';
  end if;
  select * into t from public.financeiro_documento_manda x where x.lancamento_id = l.id and x.desfeito_em is null order by x.em desc limit 1;
  if t.id is null then return jsonb_build_object('ok', true, 'simulado', p_simular, 'ja_estava', true); end if;
  v_agora := public._fn_boleto_foto_do_lancamento(l);
  if (v_agora - 'valor_do_mes_em') is distinct from (t.depois - 'valor_do_mes_em') then
    if not p_simular then raise exception using errcode = 'P0001', message = 'O lançamento mudou depois do documento: desfaça à mão. Nada foi gravado.'; end if;
    return jsonb_build_object('ok', false, 'simulado', true, 'recusa', jsonb_build_object('motivo', 'mudou', 'frase', 'O lançamento mudou depois do documento: desfaça à mão.'));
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
  update public.financeiro_documento_manda set desfeito_em = now(), desfeito_por = auth.uid() where id = t.id;
  return jsonb_build_object('ok', true, 'simulado', false, 'ja_estava', false, 'volta', t.antes);
end $function$;

REVOKE ALL ON FUNCTION public.fn_lancamento_documento_manda(uuid, numeric, date, text, text, text, boolean, text, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.fn_lancamento_documento_manda_desfazer(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_lancamento_documento_manda(uuid, numeric, date, text, text, text, boolean, text, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.fn_lancamento_documento_manda_desfazer(uuid, boolean) TO authenticated;
