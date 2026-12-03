-- NF-CARTAO-SUGERE-02 (regra aprovada pelo Gabriel 13:41; print no modal real aprovado 13:56) — o histórico da CONTA SUGERIDA
-- (fn_conta_sugerida_historico, lote 119350) passa a:
--   (1) somar os CADASTROS IRMÃOS do fornecedor: a mesma raiz de CNPJ (8 dígitos, só CNPJ de 14) ou, quando o nome traz o número da loja
--       ("… LJ307", "Loja 12", "Filial 3"), o mesmo nome sem esse final. Nome igual SEM o número da loja NÃO junta (dois "Luiz Carlos"
--       sem documento são duas pessoas). Mesclados (fundido_em_id) e inativos ficam de fora;
--   (2) janela: a pedida (12 m); fornecedor sem nada nela → 24 m, e a resposta diz qual ('meses');
--   (3) 'ultimas': as 10 compras mais recentes desses cadastros (qualquer data), para o ⓘ dos chips.
-- A chave 'fornecedor' e a 'atividade' mantêm a forma de hoje (a tela antiga segue lendo). Só leitura; SECURITY INVOKER como era (a RLS
-- vale). Patch guardado pelo md5 da definição viva.
SET LOCAL lock_timeout = '2s';

DO $do$
BEGIN
  IF md5(pg_get_functiondef('public.fn_conta_sugerida_historico(uuid, uuid, integer)'::regprocedure)) <> '9e70edbf654587fcd633249c947cd1f0' THEN
    RAISE EXCEPTION 'fn_conta_sugerida_historico mudou desde a leitura: nada aplicado';
  END IF;
END $do$;

CREATE OR REPLACE FUNCTION public.fn_conta_sugerida_historico(p_cliente_id uuid, p_favorecido_id uuid, p_meses integer DEFAULT 12)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare v_meses int := greatest(1, least(coalesce(p_meses, 12), 36));
  v_desde date; v jsonb; v_irmaos uuid[]; v_forn jsonb;
begin
  if p_cliente_id is null or not coalesce(public.tenant_ok(p_cliente_id), false) then
    raise exception using errcode = '42501', message = 'Você não tem acesso a este cliente.';
  end if;
  -- (1) os irmãos (o próprio sempre entra)
  if p_favorecido_id is not null then
    with eu as (
      select f.id, nullif(left(regexp_replace(coalesce(nullif(f.cpf_cnpj, ''), f.documento, ''), '\D', '', 'g'), 8), '') raiz,
             length(regexp_replace(coalesce(nullif(f.cpf_cnpj, ''), f.documento, ''), '\D', '', 'g')) = 14 cnpj,
             lower(coalesce(f.nome_norm, f.nome)) nn,
             btrim(regexp_replace(lower(coalesce(f.nome_norm, f.nome)), '\s+(lj|loja|filial|fl)\.?\s*\d+\s*$', '')) base
        from public.financeiro_fornecedores f where f.id = p_favorecido_id and f.cliente_id = p_cliente_id
    ), outros as (
      select o.id,
             left(regexp_replace(coalesce(nullif(o.cpf_cnpj, ''), o.documento, ''), '\D', '', 'g'), 8) raiz,
             length(regexp_replace(coalesce(nullif(o.cpf_cnpj, ''), o.documento, ''), '\D', '', 'g')) = 14 cnpj,
             btrim(regexp_replace(lower(coalesce(o.nome_norm, o.nome)), '\s+(lj|loja|filial|fl)\.?\s*\d+\s*$', '')) base,
             lower(coalesce(o.nome_norm, o.nome)) nn
        from public.financeiro_fornecedores o
       where o.cliente_id = p_cliente_id and o.ativo is not false and o.fundido_em_id is null and o.id <> p_favorecido_id
    )
    select array_agg(x.id) into v_irmaos from (
      select eu.id from eu
      union
      select o.id from outros o, eu
       where (eu.cnpj and o.cnpj and o.raiz = eu.raiz)
          or (eu.base <> '' and o.base = eu.base and (eu.base <> eu.nn or o.base <> o.nn))
    ) x;
  end if;
  v_irmaos := coalesce(v_irmaos, array[]::uuid[]);

  -- (2) a janela: a pedida; o fornecedor sem nada nela → 24 meses
  for i in 1..2 loop
    v_desde := (current_date - make_interval(months => v_meses))::date;
    select coalesce(jsonb_agg(jsonb_build_object('conta_id', conta, 'n', n, 'ultimo', ultimo) order by n desc, ultimo desc), '[]'::jsonb) into v_forn
      from (select l.conta_bancaria_id conta, count(*) n, max(l.data_competencia) ultimo
              from public.financeiro_lancamentos_v2 l
             where l.cliente_id = p_cliente_id and l.cancelado is not true and l.tipo_operacao like '2%'
               and l.conta_bancaria_id is not null and l.data_competencia >= v_desde and l.favorecido_id = any (v_irmaos)
             group by 1) f;
    exit when v_forn <> '[]'::jsonb or v_meses >= 24 or cardinality(v_irmaos) = 0;
    v_meses := 24;
  end loop;

  with vivos as (
    select l.conta_bancaria_id conta, coalesce(nullif(l.escopo_negocio, ''), '(sem)') escopo
      from public.financeiro_lancamentos_v2 l
     where l.cliente_id = p_cliente_id and l.cancelado is not true and l.tipo_operacao like '2%'
       and l.conta_bancaria_id is not null and l.data_competencia >= (current_date - make_interval(months => greatest(1, least(coalesce(p_meses, 12), 36))))::date
  )
  select jsonb_build_object(
    'desde', v_desde,
    'meses', v_meses,
    'irmaos', cardinality(v_irmaos),
    'fornecedor', v_forn,
    'atividade', coalesce((select jsonb_agg(jsonb_build_object('conta_id', conta, 'escopo', escopo, 'n', n) order by escopo, n desc)
                             from (select conta, escopo, count(*) n from vivos group by conta, escopo) a), '[]'::jsonb),
    -- (3) as 10 últimas compras dos irmãos (o ⓘ dos chips): a loja = o número do final do nome, quando há
    'ultimas', coalesce((select jsonb_agg(u order by u->>'data' desc, u->>'id') from (
        select jsonb_build_object('id', l.id, 'data', l.data_competencia, 'conta_id', l.conta_bancaria_id, 'valor', l.valor,
                 'status', l.status_transacao, 'nf', nullif(btrim(l.numero_documento), ''),
                 'loja', substring(lower(f.nome) from '(?:lj|loja|filial|fl)\.?\s*(\d+)\s*$')) u
          from public.financeiro_lancamentos_v2 l join public.financeiro_fornecedores f on f.id = l.favorecido_id
         where l.cliente_id = p_cliente_id and l.cancelado is not true and l.tipo_operacao like '2%' and l.favorecido_id = any (v_irmaos)
         order by l.data_competencia desc, l.id limit 10) q), '[]'::jsonb))
    into v;
  return v;
end $function$;
