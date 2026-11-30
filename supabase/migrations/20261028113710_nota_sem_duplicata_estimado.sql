-- NOTA-SEM-DUPLICATA-ESTIMADO-01 (mock aprovado pelo Gabriel 30/11 11:10; D1 só os novos · D2 prazo médio do fornecedor em 12 m, senão
-- emissão + 30 · D3 à vista = firme). A NF sem duplicata não diz vencimento/conta/forma: o que o sistema ESTIMOU é marcado e não passa por
-- certeza.
--   · `vencimento_origem` ganha 'estimado' (a marca EXPLÍCITA de quem estimou — o "+ Da nota"; o 'sugerido' de sempre, posto pelo gatilho
--     a quem não diz nada, NÃO muda: o lançamento digitado à mão segue como hoje);
--   · `conta_origem` e `forma_origem` (nota · documento · extrato · manual · estimado; nulo = não dito);
--   · NASCE PREVISTO: o lançamento criado Programado com vencimento OU conta 'estimado' nasce Previsto (gatilho; um dono);
--   · a mão confirma: mudar o vencimento/a conta/a forma estimados = 'manual' (o mesmo gesto do 'sugerido' → 'manual' de hoje);
--   · o boleto que casa troca também o vencimento 'estimado' (o gatilho de hoje, com 'estimado' na lista);
--   · `fn_estimativa_do_pagamento(cliente, fornecedor, emissão)`: o prazo médio do fornecedor nos últimos 12 meses (≥ 3 compras; senão emissão
--     + 30), a conta e a forma mais usadas com ele — com a base, para o ⓘ dizer de onde veio. Só leitura.
-- Nenhum lançamento existente muda (D1: os 108 Programados com 'sugerido' vão numa lista para conferir, fora deste lote).
-- DESFAZER: drop dos 2 gatilhos e das 2 funções novas; os 2 gatilhos de sempre recriados com o corpo antigo; drop das 2 colunas; o CHECK sem 'estimado'.

SET LOCAL lock_timeout = '2s';
SET LOCAL statement_timeout = '30s';

ALTER TABLE public.financeiro_lancamentos_v2 DROP CONSTRAINT IF EXISTS fin_lanc_v2_vencimento_origem_chk;
ALTER TABLE public.financeiro_lancamentos_v2 ADD CONSTRAINT fin_lanc_v2_vencimento_origem_chk
  CHECK (vencimento_origem IS NULL OR vencimento_origem = ANY (ARRAY['nota', 'boleto', 'manual', 'sugerido', 'contrato', 'cartao', 'estimado']));
ALTER TABLE public.financeiro_lancamentos_v2 ADD COLUMN IF NOT EXISTS conta_origem text
  CONSTRAINT fin_lanc_v2_conta_origem_chk CHECK (conta_origem IS NULL OR conta_origem = ANY (ARRAY['nota', 'documento', 'extrato', 'manual', 'estimado']));
ALTER TABLE public.financeiro_lancamentos_v2 ADD COLUMN IF NOT EXISTS forma_origem text
  CONSTRAINT fin_lanc_v2_forma_origem_chk CHECK (forma_origem IS NULL OR forma_origem = ANY (ARRAY['nota', 'documento', 'extrato', 'manual', 'estimado']));

/* nasce PREVISTO: o Programado com vencimento ou conta estimados */
CREATE OR REPLACE FUNCTION public._fn_trg_estimado_nasce_previsto()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'public'
AS $function$
BEGIN
  IF NEW.status_transacao = 'programado' AND (NEW.vencimento_origem = 'estimado' OR NEW.conta_origem = 'estimado') THEN
    NEW.status_transacao := 'previsto';
  END IF;
  RETURN NEW;
END
$function$;
DROP TRIGGER IF EXISTS trg_estimado_nasce_previsto ON public.financeiro_lancamentos_v2;
CREATE TRIGGER trg_estimado_nasce_previsto BEFORE INSERT ON public.financeiro_lancamentos_v2
  FOR EACH ROW WHEN (NEW.vencimento_origem = 'estimado' OR NEW.conta_origem = 'estimado') EXECUTE FUNCTION public._fn_trg_estimado_nasce_previsto();

/* a mão confirma a conta/forma estimadas (o vencimento: o gatilho de sempre, abaixo) */
CREATE OR REPLACE FUNCTION public._fn_trg_estimado_confirmado_a_mao()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'public'
AS $function$
BEGIN
  IF OLD.conta_origem = 'estimado' AND NEW.conta_origem IS NOT DISTINCT FROM OLD.conta_origem
     AND NEW.conta_bancaria_id IS DISTINCT FROM OLD.conta_bancaria_id THEN
    NEW.conta_origem := 'manual';
  END IF;
  IF OLD.forma_origem = 'estimado' AND NEW.forma_origem IS NOT DISTINCT FROM OLD.forma_origem
     AND NEW.forma_pagamento IS DISTINCT FROM OLD.forma_pagamento THEN
    NEW.forma_origem := 'manual';
  END IF;
  RETURN NEW;
END
$function$;
DROP TRIGGER IF EXISTS trg_estimado_confirmado_a_mao ON public.financeiro_lancamentos_v2;
CREATE TRIGGER trg_estimado_confirmado_a_mao BEFORE UPDATE OF conta_bancaria_id, forma_pagamento ON public.financeiro_lancamentos_v2
  FOR EACH ROW WHEN (OLD.conta_origem = 'estimado' OR OLD.forma_origem = 'estimado') EXECUTE FUNCTION public._fn_trg_estimado_confirmado_a_mao();

/* o vencimento estimado mudado à mão = 'manual' (o gatilho de sempre, agora também para o 'estimado') */
CREATE OR REPLACE FUNCTION public._fn_trg_vencimento_confirmado_a_mao()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'public'
AS $function$
BEGIN
  IF OLD.vencimento_origem IN ('sugerido', 'estimado') AND NEW.vencimento_origem IS NOT DISTINCT FROM OLD.vencimento_origem
     AND NEW.data_vencimento IS DISTINCT FROM OLD.data_vencimento THEN
    NEW.vencimento_origem := 'manual';
  END IF;
  RETURN NEW;
END
$function$;
DROP TRIGGER IF EXISTS trg_vencimento_confirmado_a_mao ON public.financeiro_lancamentos_v2;
CREATE TRIGGER trg_vencimento_confirmado_a_mao BEFORE UPDATE OF data_vencimento ON public.financeiro_lancamentos_v2
  FOR EACH ROW WHEN (OLD.vencimento_origem IN ('sugerido', 'estimado')) EXECUTE FUNCTION public._fn_trg_vencimento_confirmado_a_mao();

/* o boleto que casa troca também o vencimento estimado (o corpo de sempre, com 'estimado' na lista) */
CREATE OR REPLACE FUNCTION public._fn_trg_vencimento_pelo_boleto()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE v_venc date;
BEGIN
  IF NOT NEW.vivo THEN RETURN NEW; END IF;
  SELECT b.vencimento INTO v_venc FROM public.boletos b WHERE b.id = NEW.boleto_id AND b.cliente_id = NEW.cliente_id;
  IF v_venc IS NULL THEN RETURN NEW; END IF;
  UPDATE public.financeiro_lancamentos_v2 l
     SET data_vencimento = v_venc, vencimento_origem = 'boleto'
   WHERE l.id = NEW.lancamento_id AND l.cliente_id = NEW.cliente_id AND l.vencimento_origem IN ('sugerido', 'estimado', 'boleto')
     AND l.data_pagamento IS NULL AND coalesce(l.cancelado, false) = false
     AND coalesce(l.status_transacao, '') NOT IN ('realizado', 'conciliado');
  RETURN NEW;
END
$function$;

/* a estimativa (só leitura): prazo médio do fornecedor em 12 m (≥ 3) senão emissão + 30; a conta e a forma mais usadas com ele */
CREATE OR REPLACE FUNCTION public.fn_estimativa_do_pagamento(p_cliente uuid, p_fornecedor uuid, p_emissao date)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_n int; v_dias int; v_conta uuid; v_conta_n int; v_total int; v_forma text; v_forma_n int; v_base date := coalesce(p_emissao, (now() at time zone 'America/Sao_Paulo')::date);
begin
  if not coalesce(public.tenant_ok(p_cliente), false) then
    raise exception using errcode = '42501', message = 'sem acesso a este registro';
  end if;
  select count(*), round(avg(l.data_vencimento - l.data_competencia))::int into v_n, v_dias
    from public.financeiro_lancamentos_v2 l
   where l.cliente_id = p_cliente and l.favorecido_id = p_fornecedor and not coalesce(l.cancelado, false)
     and l.data_competencia >= v_base - 365 and l.data_competencia <= v_base
     and l.data_vencimento is not null and l.data_competencia is not null
     and l.data_vencimento - l.data_competencia between 0 and 180
     and coalesce(l.vencimento_origem, '') <> 'estimado';
  select count(*) into v_total from public.financeiro_lancamentos_v2 l
   where l.cliente_id = p_cliente and l.favorecido_id = p_fornecedor and not coalesce(l.cancelado, false)
     and l.status_transacao in ('realizado', 'conciliado') and l.data_pagamento >= v_base - 365 and l.conta_bancaria_id is not null;
  select l.conta_bancaria_id, count(*) into v_conta, v_conta_n from public.financeiro_lancamentos_v2 l
   where l.cliente_id = p_cliente and l.favorecido_id = p_fornecedor and not coalesce(l.cancelado, false)
     and l.status_transacao in ('realizado', 'conciliado') and l.data_pagamento >= v_base - 365 and l.conta_bancaria_id is not null
   group by 1 order by 2 desc, 1 limit 1;
  select l.forma_pagamento, count(*) into v_forma, v_forma_n from public.financeiro_lancamentos_v2 l
   where l.cliente_id = p_cliente and l.favorecido_id = p_fornecedor and not coalesce(l.cancelado, false)
     and l.data_competencia >= v_base - 365 and nullif(btrim(coalesce(l.forma_pagamento, '')), '') is not null
   group by 1 order by 2 desc, 1 limit 1;
  return jsonb_build_object(
    'vencimento', case when v_n >= 3 then v_base + v_dias else v_base + 30 end,
    'base', case when v_n >= 3 then 'prazo_medio' else 'emissao_30' end,
    'dias', case when v_n >= 3 then v_dias else 30 end, 'compras', v_n,
    'conta_id', v_conta, 'conta_vezes', coalesce(v_conta_n, 0), 'conta_de', coalesce(v_total, 0),
    'forma', v_forma, 'forma_vezes', coalesce(v_forma_n, 0));
end $function$;

REVOKE ALL ON FUNCTION public._fn_trg_estimado_nasce_previsto() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public._fn_trg_estimado_confirmado_a_mao() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.fn_estimativa_do_pagamento(uuid, uuid, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_estimativa_do_pagamento(uuid, uuid, date) TO authenticated;
