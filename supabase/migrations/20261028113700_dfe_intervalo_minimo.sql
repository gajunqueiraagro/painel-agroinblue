-- AGENDA-DFE · INTERVALO MÍNIMO POR TITULAR (Chat 30/11 09:53, pelo combinado depois do cStat 656 do NJ em 24/11: "o NJ a cada 2 h até
-- saber quem mais consulta com o mesmo certificado"). Medido 30/11: a agenda do servidor (`fiscal_dfe_agenda`, */5) buscava o NJ ~1×/hora
-- (22 buscas em 24 h), porque o `nao_antes_de` que a busca grava é o da Receita (1 h depois do 137).
--   · `fiscal_dfe_controle.intervalo_minimo` (nulo = sem mínimo; de 1 h a 24 h): a agenda só chama o titular quando a ÚLTIMA busca tem
--     pelo menos esse intervalo — além do `nao_antes_de` de sempre (o que vier depois vale).
--   · `_fn_fiscal_dfe_devidos`: o corpo de sempre, copiado do banco, com UMA condição a mais em `livres`.
--   · o NJ (titular 0b1dba55) com 2 h. A Vera segue sem mínimo.
-- DESFAZER: update fiscal_dfe_controle set intervalo_minimo = null; recriar a função sem a condição; drop da coluna.

SET LOCAL lock_timeout = '2s';
SET LOCAL statement_timeout = '30s';

ALTER TABLE public.fiscal_dfe_controle ADD COLUMN IF NOT EXISTS intervalo_minimo interval
  CHECK (intervalo_minimo IS NULL OR (intervalo_minimo >= interval '1 hour' AND intervalo_minimo <= interval '24 hours'));

CREATE OR REPLACE FUNCTION public._fn_fiscal_dfe_devidos(p_limite integer DEFAULT 10)
 RETURNS TABLE(titular_id uuid, cliente_id uuid, nunca_buscou boolean, ultima_busca_em timestamp with time zone)
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'public'
AS $function$
  with cert as (
    select c.titular_id, max(c.valido_ate) as valido_ate
      from public.fiscal_certificados c
     where c.situacao = 'ativo' and c.valido_ate > now() and (c.valido_de is null or c.valido_de <= now())
     group by c.titular_id
  ), base as (
    select t.id as titular_id, t.cliente_id, regexp_replace(coalesce(t.documento, ''), '\D', '', 'g') as doc,
           x.ultima_busca_em, x.nao_antes_de, x.em_andamento_desde, x.intervalo_minimo
      from public.fiscal_titulares t
      join cert on cert.titular_id = t.id
      left join public.fiscal_dfe_controle x on x.titular_id = t.id
     where coalesce(t.ativo, true)
  ), livres as (
    select b.* from base b
     where (b.nao_antes_de is null or b.nao_antes_de <= now())
       and (b.em_andamento_desde is null or b.em_andamento_desde < now() - interval '5 minutes')
       -- AGENDA-DFE: o intervalo mínimo do titular (o NJ a cada 2 h depois do 656 de 24/11)
       and (b.intervalo_minimo is null or b.ultima_busca_em is null or b.ultima_busca_em <= now() - b.intervalo_minimo)
       and not exists (select 1 from public.fiscal_dfe_pausa p where p.titular_id = b.titular_id and (p.ate is null or p.ate > now()))
       -- o 656 é da Receita por CPF/CNPJ: outro titular com o mesmo documento ainda na espera do 656 segura este também
       and not exists (select 1 from public.fiscal_dfe_controle x2 join public.fiscal_titulares t2 on t2.id = x2.titular_id
                        where t2.id <> b.titular_id and b.doc <> '' and regexp_replace(coalesce(t2.documento, ''), '\D', '', 'g') = b.doc
                          and x2.ultimo_cstat = '656' and x2.nao_antes_de > now())
  ), um_por_documento as (
    select distinct on (case when doc = '' then titular_id::text else doc end) *
      from livres
     order by case when doc = '' then titular_id::text else doc end, ultima_busca_em asc nulls first
  )
  select u.titular_id, u.cliente_id, u.ultima_busca_em is null, u.ultima_busca_em
    from um_por_documento u
   order by u.ultima_busca_em asc nulls first
   limit greatest(1, least(coalesce(p_limite, 10), 50));
$function$;

UPDATE public.fiscal_dfe_controle SET intervalo_minimo = interval '2 hours' WHERE titular_id = '0b1dba55-7048-4d79-9414-39d274a2a8ae';
