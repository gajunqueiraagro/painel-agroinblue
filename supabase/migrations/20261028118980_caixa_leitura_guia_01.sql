-- CAIXA-LEITURA-GUIA-01 (Gabriel 28/11; pré-requisito do CAIXA-VINCULAR-01b do Code 1): a leitura guardada da Caixa passa a aceitar a GUIA
-- (DARF, GFD, fatura de energia NF3e) — só o que casa a guia com o lançamento previsto: espécie, valor, vencimento, competência, quem paga
-- (CPF/CNPJ e nome), o Pix ou o código, e da energia a unidade consumidora, a chave e o CNPJ da concessionária.
--  * 'boletos' ganha a chave opcional `guia` (o DARF);
--  * 'gfd' e 'fatura' entram como tipos: SÓ {v, k, guia} (nada de trabalhador, rubrica, endereço ou consumo).
-- Só ALARGA a regra (o que valia segue valendo). Nenhuma linha muda.
CREATE OR REPLACE FUNCTION public._fn_entrada_leitura_guia_valida(g jsonb)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select g is not null and jsonb_typeof(g) = 'object'
     and not exists (select 1 from jsonb_object_keys(g) c
                     where c not in ('especie', 'valor', 'vencimento', 'competencia', 'documento', 'nome', 'pix', 'codigo', 'uc', 'chave', 'emissor'))
     and coalesce(g->>'especie', '') in ('darf', 'gfd', 'nf3e')
     and (g->'valor' is null or jsonb_typeof(g->'valor') in ('number', 'null'))
     and (g->>'vencimento' is null or g->>'vencimento' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$')
     and (g->>'competencia' is null or g->>'competencia' ~ '^[0-9]{4}-[0-9]{2}$')
     and (g->>'documento' is null or g->>'documento' ~ '^[0-9]{11,14}$')
     and (g->>'emissor' is null or g->>'emissor' ~ '^[0-9]{11,14}$')
     and (g->>'chave' is null or g->>'chave' ~ '^[0-9]{44}$')
     and length(coalesce(g->>'nome', '')) <= 300 and length(coalesce(g->>'pix', '')) <= 600
     and length(coalesce(g->>'codigo', '')) <= 60 and length(coalesce(g->>'uc', '')) <= 40
$function$;
REVOKE ALL ON FUNCTION public._fn_entrada_leitura_guia_valida(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public._fn_entrada_leitura_guia_valida(jsonb) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public._fn_entrada_leitura_valida(p jsonb)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select p is not null and jsonb_typeof(p) = 'object' and octet_length(p::text) <= 32768
     and jsonb_typeof(p->'v') = 'string' and length(p->>'v') between 1 and 20
     and coalesce(p->>'k', '') in ('nota', 'boletos', 'folha', 'resumo', 'nada', 'senha', 'gfd', 'fatura')
     and not exists (select 1 from jsonb_object_keys(p) c
                     where c not in ('v', 'k', 'nota', 'boletos', 'beneficiario', 'pagador', 'paginaDeCada', 'totalDePaginas', 'frase', 'guia'))
     and case p->>'k'
       when 'nota' then jsonb_typeof(p->'nota') = 'object'
         and (select count(*) from jsonb_object_keys(p) c) = 3
         and not exists (select 1 from jsonb_object_keys(p->'nota') c where c not in ('chave', 'numero', 'emitente', 'valor', 'vencimento', 'destinatario'))
         and coalesce(p->'nota'->>'chave', '') ~ '^[0-9]{44}$'
         and length(coalesce(p->'nota'->>'emitente', '')) <= 300
         and (p->'nota'->'destinatario' is null or (jsonb_typeof(p->'nota'->'destinatario') = 'object'
              and not exists (select 1 from jsonb_object_keys(p->'nota'->'destinatario') c where c not in ('documento', 'nome'))
              and length(coalesce(p->'nota'->'destinatario'->>'documento', '')) <= 20 and length(coalesce(p->'nota'->'destinatario'->>'nome', '')) <= 300))
       when 'boletos' then jsonb_typeof(p->'boletos') = 'array' and jsonb_array_length(p->'boletos') between 1 and 200
         and not exists (select 1 from jsonb_object_keys(p) c where c in ('nota', 'frase'))
         and not exists (select 1 from jsonb_array_elements(p->'boletos') b
                         where jsonb_typeof(b) <> 'object'
                            or exists (select 1 from jsonb_object_keys(b) c where c not in ('ok', 'codigo_barras', 'linha', 'tipo', 'banco', 'valor', 'vencimento'))
                            or coalesce(b->>'codigo_barras', '') !~ '^[0-9]{44}$')
         and jsonb_typeof(p->'beneficiario') = 'object' and jsonb_typeof(p->'pagador') = 'object'
         and not exists (select 1 from jsonb_object_keys(p->'beneficiario') c where c not in ('documento', 'nome', 'confira'))
         and not exists (select 1 from jsonb_object_keys(p->'pagador') c where c not in ('documento', 'nome', 'confira'))
         and length(coalesce(p->'beneficiario'->>'nome', '')) <= 300 and length(coalesce(p->'pagador'->>'nome', '')) <= 300
         and (p->'guia' is null or (public._fn_entrada_leitura_guia_valida(p->'guia') and p->'guia'->>'especie' = 'darf'))
       when 'nada' then (select count(*) from jsonb_object_keys(p) c) = 3 and jsonb_typeof(p->'frase') = 'string' and length(p->>'frase') <= 300
       -- CAIXA-LEITURA-GUIA-01: a GFD e a fatura de energia guardam SÓ a guia
       when 'gfd' then (select count(*) from jsonb_object_keys(p) c) = 3 and public._fn_entrada_leitura_guia_valida(p->'guia') and p->'guia'->>'especie' = 'gfd'
       when 'fatura' then (select count(*) from jsonb_object_keys(p) c) = 3 and public._fn_entrada_leitura_guia_valida(p->'guia') and p->'guia'->>'especie' = 'nf3e'
       else (select count(*) from jsonb_object_keys(p) c) = 2   -- folha, resumo, senha: só o tipo (nada de salário, pessoa ou senha)
     end
$function$;
