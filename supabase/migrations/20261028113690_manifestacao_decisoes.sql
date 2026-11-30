-- NOTAS-MANIFESTACAO-90D-01 · lote A (mock aprovado pelo Gabriel 28/11 08:57). SÓ REGISTRA NO SISTEMA — NADA VAI À RECEITA (risco zero:
-- o sistema só envia a Ciência 210210; Confirmação/Desconhecimento/Não realizada 210200/210220/210240 são feitas FORA, por quem responde).
--   · `fiscal_manifestacao_responsavel`: quem responde a manifestação do cliente (contador · cliente · consultor). Tabela própria para não
--     mexer no cadastro do contador (`fiscal_contador`, do CONTADOR-CONTATOS-01).
--   · `fiscal_dfe_decisoes`: a decisão registrada por nota (confirmada · desconhecida · nao_realizada), com observação, autor e desfazer.
--   · `_fn_fiscal_prazo_manifestacao`: o prazo da nota — UMA regra (mock: autorização + 90 dias; a data de emissão do resumo é a base).
--   · `fn_fiscal_a_manifestar(p_cliente)`: as notas com Ciência (135/573) do cliente, com prazo, dias que faltam e a situação:
--     'sem_decisao' · 'decidida_no_sistema' (falta na Receita) · 'feita_na_receita' (evento conclusivo 135 achado; some sozinho).
--   · `fn_fiscal_decisao_registrar` / `_desfazer` e `fn_fiscal_manifestacao_responsavel_gravar`: prévia com `p_simular`, recusa com a frase.
-- Nenhum dado de cliente muda nesta migration. Funções nascem fechadas (só authenticated; tenant_ok → 42501).
-- DESFAZER: drop das 6 funções e das 2 tabelas (só se vazias).

SET LOCAL lock_timeout = '2s';
SET LOCAL statement_timeout = '30s';

CREATE TABLE IF NOT EXISTS public.fiscal_manifestacao_responsavel (
  cliente_id uuid PRIMARY KEY REFERENCES public.clientes (id),
  quem text NOT NULL CHECK (quem IN ('contador', 'cliente', 'consultor')),
  alterado_por uuid,
  alterado_em timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.fiscal_manifestacao_responsavel ENABLE ROW LEVEL SECURITY;
CREATE POLICY fiscal_manifestacao_responsavel_ler ON public.fiscal_manifestacao_responsavel FOR SELECT TO authenticated USING (public.tenant_ok(cliente_id));
REVOKE ALL ON public.fiscal_manifestacao_responsavel FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.fiscal_manifestacao_responsavel TO authenticated;
GRANT ALL ON public.fiscal_manifestacao_responsavel TO service_role;

CREATE TABLE IF NOT EXISTS public.fiscal_dfe_decisoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_id uuid NOT NULL REFERENCES public.clientes (id),
  chave text NOT NULL CHECK (chave ~ '^\d{44}$'),
  decisao text NOT NULL CHECK (decisao IN ('confirmada', 'desconhecida', 'nao_realizada')),
  observacao text,
  por uuid,
  em timestamptz NOT NULL DEFAULT now(),
  desfeita_em timestamptz,
  desfeita_por uuid,
  desfeita_motivo text
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_fiscal_dfe_decisoes_viva ON public.fiscal_dfe_decisoes (cliente_id, chave) WHERE desfeita_em IS NULL;
ALTER TABLE public.fiscal_dfe_decisoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY fiscal_dfe_decisoes_ler ON public.fiscal_dfe_decisoes FOR SELECT TO authenticated USING (public.tenant_ok(cliente_id));
REVOKE ALL ON public.fiscal_dfe_decisoes FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.fiscal_dfe_decisoes TO authenticated;
GRANT ALL ON public.fiscal_dfe_decisoes TO service_role;

CREATE OR REPLACE FUNCTION public._fn_fiscal_prazo_manifestacao(p_emissao date)
 RETURNS date
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$ select p_emissao + 90 $function$;

CREATE OR REPLACE FUNCTION public.fn_fiscal_a_manifestar(p_cliente uuid)
 RETURNS TABLE (chave text, titular_id uuid, numero text, emitente_nome text, emitente_documento text, valor_cent bigint, emissao date,
   prazo date, faltam integer, ciencia_em timestamptz, decisao text, decisao_em timestamptz, observacao text, situacao text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not coalesce(public.tenant_ok(p_cliente), false) then
    raise exception using errcode = '42501', message = 'sem acesso a este registro';
  end if;
  return query
  with ciencia as (
    select distinct on (e.chave) e.chave, e.titular_id, e.dh_registro
      from public.fiscal_dfe_eventos e
     where e.cliente_id = p_cliente and e.tp_evento = '210210' and e.cstat in ('135', '573')
     order by e.chave, e.dh_registro
  ), receita as (
    select distinct e.chave from public.fiscal_dfe_eventos e
     where e.cliente_id = p_cliente and e.tp_evento in ('210200', '210220', '210240') and e.cstat in ('135', '573')
  ), nota as (
    select distinct on (r.chave) r.chave, r.emitente_nome, r.emitente_documento, r.valor_cent, r.emissao
      from public.fiscal_dfe_recebidos r where r.cliente_id = p_cliente and r.tipo = 'nfe'
     order by r.chave, r.atualizado_em desc nulls last
  )
  select c.chave, c.titular_id, ltrim(substr(c.chave, 26, 9), '0'), n.emitente_nome, n.emitente_documento, n.valor_cent::bigint, n.emissao,
         public._fn_fiscal_prazo_manifestacao(n.emissao),
         (public._fn_fiscal_prazo_manifestacao(n.emissao) - (now() at time zone 'America/Sao_Paulo')::date)::integer,
         c.dh_registro, d.decisao, d.em, d.observacao,
         case when rc.chave is not null then 'feita_na_receita' when d.id is not null then 'decidida_no_sistema' else 'sem_decisao' end
    from ciencia c
    left join nota n on n.chave = c.chave
    left join receita rc on rc.chave = c.chave
    left join public.fiscal_dfe_decisoes d on d.cliente_id = p_cliente and d.chave = c.chave and d.desfeita_em is null
   order by public._fn_fiscal_prazo_manifestacao(n.emissao) nulls last, c.chave;
end $function$;

CREATE OR REPLACE FUNCTION public.fn_fiscal_decisao_registrar(p_cliente uuid, p_chave text, p_decisao text, p_observacao text DEFAULT NULL::text,
  p_simular boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_sim boolean := coalesce(p_simular, true); v_chave text := regexp_replace(coalesce(p_chave, ''), '\D', '', 'g'); d public.fiscal_dfe_decisoes; v_recusa jsonb;
begin
  if not coalesce(public.tenant_ok(p_cliente), false) then
    raise exception using errcode = '42501', message = 'sem acesso a este registro';
  end if;
  select * into d from public.fiscal_dfe_decisoes x where x.cliente_id = p_cliente and x.chave = v_chave and x.desfeita_em is null;
  if p_decisao is null or p_decisao not in ('confirmada', 'desconhecida', 'nao_realizada') then
    v_recusa := jsonb_build_object('motivo', 'decisao', 'frase', 'Escolha a decisão: Confirmada, Desconhecida ou Não realizada.');
  elsif not exists (select 1 from public.fiscal_dfe_eventos e where e.cliente_id = p_cliente and e.chave = v_chave and e.tp_evento = '210210' and e.cstat in ('135', '573')) then
    v_recusa := jsonb_build_object('motivo', 'sem_ciencia', 'frase', 'Esta nota não tem a Ciência registrada na Receita: não há o que decidir.');
  elsif d.id is not null and d.decisao = p_decisao then
    return jsonb_build_object('ok', true, 'simulado', v_sim, 'ja_estava', true, 'id', d.id);
  elsif d.id is not null then
    v_recusa := jsonb_build_object('motivo', 'ja_decidida', 'decisao', d.decisao,
      'frase', format('Esta nota já tem a decisão "%s" registrada: desfaça antes de registrar outra.', d.decisao));
  end if;
  if v_recusa is not null then
    if not v_sim then raise exception using errcode = 'P0001', message = (v_recusa->>'frase') || ' Nada foi gravado.'; end if;
    return jsonb_build_object('ok', false, 'simulado', true, 'recusa', v_recusa);
  end if;
  if v_sim then return jsonb_build_object('ok', true, 'simulado', true, 'ja_estava', false); end if;
  insert into public.fiscal_dfe_decisoes (cliente_id, chave, decisao, observacao, por)
  values (p_cliente, v_chave, p_decisao, nullif(btrim(coalesce(p_observacao, '')), ''), auth.uid()) returning * into d;
  return jsonb_build_object('ok', true, 'simulado', false, 'ja_estava', false, 'id', d.id);
exception
  when unique_violation then
    raise exception using errcode = 'P0001', message = 'Outra pessoa acabou de registrar a decisão desta nota. Nada foi gravado.';
end $function$;

CREATE OR REPLACE FUNCTION public.fn_fiscal_decisao_desfazer(p_cliente uuid, p_chave text, p_motivo text, p_simular boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_sim boolean := coalesce(p_simular, true); v_chave text := regexp_replace(coalesce(p_chave, ''), '\D', '', 'g'); d public.fiscal_dfe_decisoes;
begin
  if not coalesce(public.tenant_ok(p_cliente), false) then
    raise exception using errcode = '42501', message = 'sem acesso a este registro';
  end if;
  select * into d from public.fiscal_dfe_decisoes x where x.cliente_id = p_cliente and x.chave = v_chave and x.desfeita_em is null;
  if d.id is null then return jsonb_build_object('ok', true, 'simulado', v_sim, 'ja_estava', true); end if;
  if nullif(btrim(coalesce(p_motivo, '')), '') is null then
    if not v_sim then raise exception using errcode = 'P0001', message = 'Diga o motivo para desfazer. Nada foi gravado.'; end if;
    return jsonb_build_object('ok', false, 'simulado', true, 'recusa', jsonb_build_object('motivo', 'motivo', 'frase', 'Diga o motivo para desfazer.'));
  end if;
  if v_sim then return jsonb_build_object('ok', true, 'simulado', true, 'ja_estava', false, 'decisao', d.decisao); end if;
  update public.fiscal_dfe_decisoes set desfeita_em = now(), desfeita_por = auth.uid(), desfeita_motivo = btrim(p_motivo) where id = d.id;
  return jsonb_build_object('ok', true, 'simulado', false, 'ja_estava', false, 'decisao', d.decisao);
end $function$;

CREATE OR REPLACE FUNCTION public.fn_fiscal_manifestacao_responsavel_gravar(p_cliente uuid, p_quem text, p_simular boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_sim boolean := coalesce(p_simular, true); v_antes text;
begin
  if not coalesce(public.tenant_ok(p_cliente), false) then
    raise exception using errcode = '42501', message = 'sem acesso a este registro';
  end if;
  if p_quem is null or p_quem not in ('contador', 'cliente', 'consultor') then
    if not v_sim then raise exception using errcode = 'P0001', message = 'Escolha quem responde: Contador, Cliente ou Consultor. Nada foi gravado.'; end if;
    return jsonb_build_object('ok', false, 'simulado', true, 'recusa', jsonb_build_object('motivo', 'quem', 'frase', 'Escolha quem responde: Contador, Cliente ou Consultor.'));
  end if;
  select quem into v_antes from public.fiscal_manifestacao_responsavel where cliente_id = p_cliente;
  if v_antes is not distinct from p_quem then return jsonb_build_object('ok', true, 'simulado', v_sim, 'ja_estava', true, 'quem', p_quem); end if;
  if v_sim then return jsonb_build_object('ok', true, 'simulado', true, 'ja_estava', false, 'antes', v_antes, 'quem', p_quem); end if;
  insert into public.fiscal_manifestacao_responsavel (cliente_id, quem, alterado_por) values (p_cliente, p_quem, auth.uid())
  on conflict (cliente_id) do update set quem = excluded.quem, alterado_por = excluded.alterado_por, alterado_em = now();
  return jsonb_build_object('ok', true, 'simulado', false, 'ja_estava', false, 'antes', v_antes, 'quem', p_quem);
end $function$;

REVOKE ALL ON FUNCTION public._fn_fiscal_prazo_manifestacao(date) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.fn_fiscal_a_manifestar(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.fn_fiscal_decisao_registrar(uuid, text, text, text, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.fn_fiscal_decisao_desfazer(uuid, text, text, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.fn_fiscal_manifestacao_responsavel_gravar(uuid, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public._fn_fiscal_prazo_manifestacao(date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.fn_fiscal_a_manifestar(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.fn_fiscal_decisao_registrar(uuid, text, text, text, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.fn_fiscal_decisao_desfazer(uuid, text, text, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.fn_fiscal_manifestacao_responsavel_gravar(uuid, text, boolean) TO authenticated;
