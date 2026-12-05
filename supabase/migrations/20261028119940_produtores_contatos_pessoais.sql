-- PRODUTORES-CONTATOS-01 (Chat 04/12 15:22 item 3 + 15:31; lista relatorios/cadastros-padrao-produtor-campos-20261204.md, seção 2 + representante da PJ)
-- Os CONTATOS PESSOAIS do titular, separados do "Contato fiscal" (o e-mail das notas, do contador), e o REPRESENTANTE LEGAL da PJ (quem assina o
-- termo do Open Finance; o termo vai para o e-mail pessoal / o do representante — OF-TERMO-01).
--   1. fiscal_titulares: nome_uso · email_pessoal · celular · telefone_fixo · contato_preferencia (email|whatsapp) · contato_alt_nome/relacao/
--      celular/email · rep_nome/rep_cpf/rep_cargo/rep_email/rep_celular.
--   2. _fn_fiscal_titular_contatos(p_dados, p_atual, p_tipo): a REGRA ÚNICA da seção — ausente = mantém, vazio = limpa; e-mail em minúsculas e com
--      formato; telefone só dígitos (10 ou 11 com DDD); CPF do representante com dígito; representante só na PJ. Interna (fechada).
--   3. fn_fiscal_titular_gravar: chama a regra (mesma transação, prévia, diferenças e trilha); PATCH guardado por md5 (âncoras casam 1 vez).
--   4. fn_fiscal_titulares_lista: devolve os campos (planos, na ficha).
--   5. _fn_fiscal_titular_pendencias: + "Falta para o Open Finance: e-mail pessoal" (PF) / "...: representante legal" (PJ); o resto IGUAL.
-- Sem dado de cliente (as colunas nascem vazias).
set lock_timeout = '2s';

alter table public.fiscal_titulares
  add column if not exists nome_uso text, add column if not exists email_pessoal text, add column if not exists celular text,
  add column if not exists telefone_fixo text, add column if not exists contato_preferencia text,
  add column if not exists contato_alt_nome text, add column if not exists contato_alt_relacao text,
  add column if not exists contato_alt_celular text, add column if not exists contato_alt_email text,
  add column if not exists rep_nome text, add column if not exists rep_cpf text, add column if not exists rep_cargo text,
  add column if not exists rep_email text, add column if not exists rep_celular text;
comment on column public.fiscal_titulares.email_pessoal is
  'PRODUTORES-CONTATOS-01: e-mail PESSOAL do titular (o termo do Open Finance vai para ele). Não é o email_fiscal (o das notas / contador).';
comment on column public.fiscal_titulares.rep_cpf is 'PRODUTORES-CONTATOS-01: CPF (só dígitos) do representante legal da PJ — quem assina o termo do Open Finance.';

create or replace function public._fn_fiscal_titular_contatos(p_dados jsonb, p_atual jsonb, p_tipo text)
 returns jsonb
 language plpgsql
 stable
 set search_path to 'pg_catalog', 'public'
as $function$
declare
  c_texto constant text[] := array['nome_uso', 'contato_alt_nome', 'contato_alt_relacao', 'rep_nome', 'rep_cargo'];
  c_email constant text[] := array['email_pessoal', 'contato_alt_email', 'rep_email'];
  c_fone  constant text[] := array['celular', 'telefone_fixo', 'contato_alt_celular', 'rep_celular'];
  c_rot   constant jsonb := '{"nome_uso":"Nome de uso","contato_alt_nome":"Contato alternativo","contato_alt_relacao":"Relação do contato alternativo",
    "rep_nome":"Nome do representante","rep_cargo":"Cargo do representante","email_pessoal":"E-mail pessoal","contato_alt_email":"E-mail do contato alternativo",
    "rep_email":"E-mail do representante","celular":"Celular","telefone_fixo":"Telefone fixo","contato_alt_celular":"Celular do contato alternativo",
    "rep_celular":"Celular do representante"}';
  r jsonb := '{}'::jsonb; k text; v text;
  val text;
begin
  foreach k in array c_texto || c_email || c_fone || array['contato_preferencia', 'rep_cpf'] loop
    v := nullif(btrim(case when p_dados ? k then coalesce(p_dados->>k, '') else coalesce(p_atual->>k, '') end), '');
    if v is not null then
      if k = any (c_texto) then
        if length(v) > 120 then raise exception '%', format('%s: até 120 caracteres.', c_rot->>k); end if;
      elsif k = any (c_email) then
        v := lower(v);
        if v !~* '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' then raise exception '%', format('%s: "%s" não parece um e-mail.', c_rot->>k, v); end if;
      elsif k = any (c_fone) then
        val := regexp_replace(v, '\D', '', 'g');
        if length(val) not in (10, 11) then raise exception '%', format('%s: informe o DDD e o número (10 ou 11 dígitos).', c_rot->>k); end if;
        v := val;
      elsif k = 'contato_preferencia' then
        v := lower(v);
        if v not in ('email', 'whatsapp') then raise exception 'Preferência de contato: e-mail ou WhatsApp.'; end if;
      elsif k = 'rep_cpf' then
        val := regexp_replace(v, '\D', '', 'g');
        if length(val) <> 11 or not public._fn_cpf_cnpj_valido(val) then raise exception 'CPF do representante não é válido: confira os dígitos.'; end if;
        v := val;
      end if;
    end if;
    r := r || jsonb_build_object(k, v);
  end loop;
  if p_tipo = 'CPF' and (r->>'rep_nome' is not null or r->>'rep_cpf' is not null or r->>'rep_cargo' is not null
                         or r->>'rep_email' is not null or r->>'rep_celular' is not null) then
    raise exception 'Representante legal é só para pessoa jurídica (CNPJ).';
  end if;
  return r;
end $function$;
revoke all on function public._fn_fiscal_titular_contatos(jsonb, jsonb, text) from public, anon, authenticated;

do $$
declare
  v_def text; v_novo text; i int; n int;
  a text[] := array[
    'v_email text; v_end text;',
    '  v_end := public._fn_fiscal_campo_texto(p_dados, ''endereco'', t.endereco);',
    '''ies'', v_ies_antes) end;',
    '    ''ies'', v_ies);
  foreach k in array array[''nome'',',
    '  if v_ies is distinct from v_ies_antes then'];
  b text[] := array[
    'v_email text; v_ct jsonb; v_end text;',
    '  v_ct := public._fn_fiscal_titular_contatos(p_dados, to_jsonb(t), v_tipo);
  v_end := public._fn_fiscal_campo_texto(p_dados, ''endereco'', t.endereco);',
    '''ies'', v_ies_antes) || public._fn_fiscal_titular_contatos(''{}''::jsonb, to_jsonb(t), null) end;',
    '    ''ies'', v_ies) || v_ct;
  foreach k in array array(select jsonb_object_keys(v_ct)) || array[''nome'',',
    '  -- PRODUTORES-CONTATOS-01: os contatos pessoais e o representante, pela regra única
  update public.fiscal_titulares x set nome_uso = c.nome_uso, email_pessoal = c.email_pessoal, celular = c.celular, telefone_fixo = c.telefone_fixo,
         contato_preferencia = c.contato_preferencia, contato_alt_nome = c.contato_alt_nome, contato_alt_relacao = c.contato_alt_relacao,
         contato_alt_celular = c.contato_alt_celular, contato_alt_email = c.contato_alt_email, rep_nome = c.rep_nome, rep_cpf = c.rep_cpf,
         rep_cargo = c.rep_cargo, rep_email = c.rep_email, rep_celular = c.rep_celular
    from jsonb_populate_record(null::public.fiscal_titulares, v_ct) c
   where x.id = v_id;
  if v_ies is distinct from v_ies_antes then'];
begin
  select pg_get_functiondef(p.oid) into v_def from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname = 'fn_fiscal_titular_gravar';
  if md5(v_def) <> '520368b1245a77c6570eef0830054db4' then
    raise exception 'PRODUTORES-CONTATOS-01: o corpo de fn_fiscal_titular_gravar mudou desde a leitura (md5 %): refazer.', md5(v_def);
  end if;
  v_novo := v_def;
  for i in 1 .. array_length(a, 1) loop
    n := (length(v_novo) - length(replace(v_novo, a[i], ''))) / length(a[i]);
    if n <> 1 then raise exception 'PRODUTORES-CONTATOS-01: a âncora % do Gravar casa % vezes (esperado 1): refazer.', i, n; end if;
    v_novo := replace(v_novo, a[i], b[i]);
  end loop;
  execute v_novo;

  select pg_get_functiondef(p.oid) into v_def from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname = 'fn_fiscal_titulares_lista';
  if md5(v_def) <> '6cb24ad9b3fe0c50ae2a84813f1aa8d5' then
    raise exception 'PRODUTORES-CONTATOS-01: o corpo de fn_fiscal_titulares_lista mudou (md5 %): refazer.', md5(v_def);
  end if;
  if (length(v_def) - length(replace(v_def, '))) ficha', ''))) / length('))) ficha') <> 1 then
    raise exception 'PRODUTORES-CONTATOS-01: a âncora da lista não casa 1 vez: refazer.';
  end if;
  execute replace(v_def, '))) ficha', '))) || public._fn_fiscal_titular_contatos(''{}''::jsonb, to_jsonb(t), null) ficha');
end $$;

-- as pendências: + o que falta para o Open Finance (o resto IGUAL ao do 119910)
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
         then 'Sem CNPJ do estabelecimento' end,
    case when p->>'tipo' = 'PF' and p->>'email_pessoal' is null then 'Falta para o Open Finance: e-mail pessoal' end,
    case when p->>'tipo' = 'PJ' and (p->>'rep_nome' is null or p->>'rep_cpf' is null or p->>'rep_email' is null)
         then 'Falta para o Open Finance: representante legal (nome, CPF e e-mail)' end
  ], null) end
$function$;
