-- PRODUTORES-TELA-02 (Chat 04/12 09:37 + 09:39; parte do OF-PAGADOR-DO-CADASTRO-01) — o ENDEREÇO FISCAL do produtor em partes, pelo MESMO
-- Gravar da ficha. As colunas `fiscal_titulares.numero` e `bairro` já existem (FISCAL F-B, 115330), mas o Gravar, a lista e as pendências
-- as ignoravam (a TecnoSpeed recusa o pagador sem bairro: o 422 de 04/12).
--   1. fn_fiscal_titular_gravar: aceita `numero` e `bairro` no p_dados (ausente = mantém; vazio = limpa), na mesma transação, prévia e trilha;
--      o número aceita "s/n" (grava "s/n").
--   2. fn_fiscal_titulares_lista: devolve `numero` e `bairro`.
--   3. _fn_fiscal_titular_pendencias: o "Endereço fiscal incompleto" vira O QUE FALTA (logradouro, número, bairro, município, UF, CEP).
-- Corpo grande: PATCH guardado por md5 do corpo atual (o que foi lido no proto em 04/12) e cada âncora tem de casar UMA vez; diverge = para.
-- Sem dado de cliente.
set lock_timeout = '2s';

do $$
declare
  v_def text; v_novo text;
begin
  -- ─── 1. o Gravar ──────────────────────────────────────────────────────────────────────────────────────────────────────────
  select pg_get_functiondef(p.oid) into v_def from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname = 'fn_fiscal_titular_gravar';
  if md5(v_def) <> 'faf54156b2d2b544461c4b2563f40c6d' then
    raise exception 'PRODUTORES-TELA-02: o corpo de fn_fiscal_titular_gravar mudou desde a leitura (md5 %): refazer.', md5(v_def);
  end if;
  v_novo := v_def;
  -- cada par: (âncora que casa UMA vez, substituição)
  declare
    a text[] := array[
      'v_email text; v_end text;',
      'v_mun := public._fn_fiscal_campo_texto(p_dados, ''municipio'', t.municipio);',
      '''email_fiscal'', t.email_fiscal, ''endereco'', t.endereco,',
      '''email_fiscal'', v_email, ''endereco'', v_end,',
      '''email_fiscal'', ''endereco'', ''municipio'', ''uf'',',
      'nascimento, email_fiscal, endereco, municipio,',
      'v_nasc, v_email, v_end, v_mun,',
      'endereco = v_end, municipio = v_mun,'];
    b text[] := array[
      'v_email text; v_end text; v_num text; v_bai text;',
      'v_mun := public._fn_fiscal_campo_texto(p_dados, ''municipio'', t.municipio);
  v_num := public._fn_fiscal_campo_texto(p_dados, ''numero'', t.numero);
  if v_num is not null and lower(replace(v_num, '' '', '''')) in (''s/n'', ''sn'', ''s.n.'', ''s/nº'', ''snº'') then v_num := ''s/n''; end if;
  if v_num is not null and length(v_num) > 20 then raise exception ''Número: até 20 caracteres (sem número: s/n).''; end if;
  v_bai := public._fn_fiscal_campo_texto(p_dados, ''bairro'', t.bairro);
  if v_bai is not null and length(v_bai) > 80 then raise exception ''Bairro: até 80 caracteres.''; end if;',
      '''email_fiscal'', t.email_fiscal, ''endereco'', t.endereco, ''numero'', t.numero, ''bairro'', t.bairro,',
      '''email_fiscal'', v_email, ''endereco'', v_end, ''numero'', v_num, ''bairro'', v_bai,',
      '''email_fiscal'', ''endereco'', ''numero'', ''bairro'', ''municipio'', ''uf'',',
      'nascimento, email_fiscal, endereco, numero, bairro, municipio,',
      'v_nasc, v_email, v_end, v_num, v_bai, v_mun,',
      'endereco = v_end, numero = v_num, bairro = v_bai, municipio = v_mun,'];
    i int; n int;
  begin
    for i in 1 .. array_length(a, 1) loop
      n := (length(v_novo) - length(replace(v_novo, a[i], ''))) / length(a[i]);
      if n <> 1 then raise exception 'PRODUTORES-TELA-02: a âncora % do Gravar casa % vezes (esperado 1): refazer.', i, n; end if;
      v_novo := replace(v_novo, a[i], b[i]);
    end loop;
  end;
  execute v_novo;

  -- ─── 2. a lista ───────────────────────────────────────────────────────────────────────────────────────────────────────────
  select pg_get_functiondef(p.oid) into v_def from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname = 'fn_fiscal_titulares_lista';
  if (length(v_def) - length(replace(v_def, '''endereco'', t.endereco, ''municipio'', t.municipio,', ''))) / length('''endereco'', t.endereco, ''municipio'', t.municipio,') <> 1 then
    raise exception 'PRODUTORES-TELA-02: a âncora da lista não casa 1 vez: refazer.';
  end if;
  execute replace(v_def, '''endereco'', t.endereco, ''municipio'', t.municipio,',
                         '''endereco'', t.endereco, ''numero'', t.numero, ''bairro'', t.bairro, ''municipio'', t.municipio,');
end $$;

-- ─── 3. as pendências: o que falta do endereço, item a item (o resto IGUAL ao de hoje) ───────────────────────────────────────────
create or replace function public._fn_fiscal_titular_pendencias(p jsonb)
 returns text[]
 language sql
 immutable
 set search_path to 'pg_catalog'
as $function$
  select case when p->>'papel' = 'terceiro' then '{}'::text[] else array_remove(array[
    case when coalesce(jsonb_array_length(p->'ies'), 0) = 0 then 'Sem inscrição estadual' end,
    case when p->>'tipo' = 'PF' and p->>'nascimento' is null then 'Sem data de nascimento' end,
    case when p->>'email_fiscal' is null then 'Sem e-mail fiscal' end,
    case when p->>'endereco' is null then 'Endereço sem logradouro' end,
    case when p->>'numero' is null then 'Endereço sem número (use s/n)' end,
    case when p->>'bairro' is null then 'Endereço sem bairro' end,
    case when p->>'municipio' is null then 'Endereço sem município' end,
    case when p->>'uf' is null then 'Endereço sem UF' end,
    case when p->>'cep' is null then 'Endereço sem CEP' end,
    case when p->>'regime_ir' is null then 'Sem regime do IR' end,
    case when not coalesce((p->>'tem_fazenda')::boolean, false) then 'Sem fazenda' end,
    case when not coalesce((p->>'tem_condicao_ibs')::boolean, false) then 'Sem condição no IBS/CBS' end,
    case when p->>'tipo' = 'PF' and coalesce((p->>'cnpj_exigido')::boolean, false)
              and exists (select 1 from jsonb_array_elements(coalesce(p->'ies', '[]'::jsonb)) x where x->>'cnpj' is null)
         then 'Sem CNPJ do estabelecimento' end
  ], null) end
$function$;
