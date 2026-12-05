-- PRODUTORES-CONTATOS-01 (119940) · teste: roda como AUTHENTICATED com as claims de um admin; termina em RAISE 'OK…'; nada fica no banco.
-- Fixture SINTÉTICO no cliente Teste. CPF/CNPJ de exemplo com dígito válido.
do $$
declare
  A uuid := '43f32d07-dba8-4670-900c-bf645440c04a';
  r jsonb; T uuid; J uuid; lin record; l jsonb; ok boolean; m text;
begin
  perform set_config('request.jwt.claims', '{"sub":"7bd0b6ad-2527-4be1-af58-f2cc0c0edd8e","role":"authenticated"}', true);
  perform set_config('role', 'authenticated', true);

  -- C1 PF: sem e-mail pessoal = "Falta para o Open Finance: e-mail pessoal"; o e-mail fiscal (contador) não supre
  r := public.fn_fiscal_titular_gravar(A, null, jsonb_build_object('nome', 'Produtora Sintética Teste', 'documento', '529.982.247-25', 'papel', 'produtor',
         'email_fiscal', 'contador@exemplo.com.br'), false);
  T := (r->>'titular_id')::uuid;
  if not (r->'pendencias' ? 'Falta para o Open Finance: e-mail pessoal') then raise exception 'C1 %', r->'pendencias'; end if;

  -- C2 grava a seção: e-mail em minúsculas, telefone só dígitos, preferência, contato alternativo; a pendência do OF some
  r := public.fn_fiscal_titular_gravar(A, T, jsonb_build_object('nome_uso', 'Rita', 'email_pessoal', 'Rita@Exemplo.com.br', 'celular', '(34) 99876-5432',
         'telefone_fixo', '34 3333-4444', 'contato_preferencia', 'WhatsApp', 'contato_alt_nome', 'Filha Sintética', 'contato_alt_relacao', 'filha',
         'contato_alt_celular', '34988887777', 'contato_alt_email', 'filha@exemplo.com.br'), false);
  select * into lin from public.fiscal_titulares where id = T;
  if lin.email_pessoal <> 'rita@exemplo.com.br' or lin.celular <> '34998765432' or lin.telefone_fixo <> '3433334444' or lin.contato_preferencia <> 'whatsapp'
     or lin.nome_uso <> 'Rita' or lin.contato_alt_nome <> 'Filha Sintética' or lin.email_fiscal <> 'contador@exemplo.com.br' then raise exception 'C2a'; end if;
  if r->'pendencias' ? 'Falta para o Open Finance: e-mail pessoal' then raise exception 'C2b %', r->'pendencias'; end if;

  -- C3 a lista devolve os campos e a mesma pendência
  select x into l from jsonb_array_elements(public.fn_fiscal_titulares_lista(A)) x where x->>'id' = T::text;
  if l->>'email_pessoal' <> 'rita@exemplo.com.br' or l->>'celular' <> '34998765432' or l->>'nome_uso' <> 'Rita' or l->>'email_fiscal' <> 'contador@exemplo.com.br'
     or l->'pendencias' ? 'Falta para o Open Finance: e-mail pessoal' then raise exception 'C3 %', l; end if;

  -- C4 a prévia não grava e mostra a diferença
  r := public.fn_fiscal_titular_gravar(A, T, jsonb_build_object('celular', '34911112222'), true);
  if (r->>'gravado')::boolean or (select celular from public.fiscal_titulares where id = T) <> '34998765432'
     or not exists (select 1 from jsonb_array_elements(r->'diferencas') d where d->>'campo' = 'celular') then raise exception 'C4 %', r; end if;

  -- C5 frases: e-mail, telefone, preferência, representante na PF
  ok := false; begin perform public.fn_fiscal_titular_gravar(A, T, jsonb_build_object('email_pessoal', 'sem-arroba'), false);
  exception when others then ok := sqlerrm = 'E-mail pessoal: "sem-arroba" não parece um e-mail.'; end; if not ok then raise exception 'C5a'; end if;
  ok := false; begin perform public.fn_fiscal_titular_gravar(A, T, jsonb_build_object('celular', '9999-0000'), false);
  exception when others then ok := sqlerrm like 'Celular: informe o DDD%'; end; if not ok then raise exception 'C5b'; end if;
  ok := false; begin perform public.fn_fiscal_titular_gravar(A, T, jsonb_build_object('contato_preferencia', 'carta'), false);
  exception when others then ok := sqlerrm = 'Preferência de contato: e-mail ou WhatsApp.'; end; if not ok then raise exception 'C5c'; end if;
  ok := false; begin perform public.fn_fiscal_titular_gravar(A, T, jsonb_build_object('rep_nome', 'Alguém'), false);
  exception when others then ok := sqlerrm = 'Representante legal é só para pessoa jurídica (CNPJ).'; end; if not ok then raise exception 'C5d'; end if;

  -- C6 ausente MANTÉM, vazio LIMPA
  perform public.fn_fiscal_titular_gravar(A, T, jsonb_build_object('nome', 'Produtora Sintética Teste Dois'), false);
  if (select email_pessoal from public.fiscal_titulares where id = T) <> 'rita@exemplo.com.br' then raise exception 'C6a'; end if;
  perform public.fn_fiscal_titular_gravar(A, T, jsonb_build_object('contato_alt_nome', ''), false);
  select * into lin from public.fiscal_titulares where id = T;
  if lin.contato_alt_nome is not null or lin.contato_alt_email <> 'filha@exemplo.com.br' then raise exception 'C6b'; end if;

  -- C7 PJ: sem representante = pendência do OF; CPF do representante inválido = frase; completo = some
  r := public.fn_fiscal_titular_gravar(A, null, jsonb_build_object('nome', 'Agro Sintética Ltda', 'documento', '11.222.333/0001-81', 'papel', 'produtor'), false);
  J := (r->>'titular_id')::uuid;
  if not (r->'pendencias' ? 'Falta para o Open Finance: representante legal (nome, CPF e e-mail)') or r->'pendencias' ? 'Falta para o Open Finance: e-mail pessoal'
  then raise exception 'C7a %', r->'pendencias'; end if;
  ok := false; begin perform public.fn_fiscal_titular_gravar(A, J, jsonb_build_object('rep_cpf', '390.533.447-04'), false);
  exception when others then ok := sqlerrm = 'CPF do representante não é válido: confira os dígitos.'; end; if not ok then raise exception 'C7b'; end if;
  r := public.fn_fiscal_titular_gravar(A, J, jsonb_build_object('rep_nome', 'Representante Sintético', 'rep_cpf', '390.533.447-05', 'rep_cargo', 'sócio-administrador',
         'rep_email', 'Rep@Exemplo.com.br', 'rep_celular', '(34) 99111-2222'), false);
  select * into lin from public.fiscal_titulares where id = J;
  if lin.rep_cpf <> '39053344705' or lin.rep_email <> 'rep@exemplo.com.br' or lin.rep_celular <> '34991112222'
     or r->'pendencias' ? 'Falta para o Open Finance: representante legal (nome, CPF e e-mail)' then raise exception 'C7c %', r->'pendencias'; end if;

  execute 'reset role';
  -- C8 a trilha leva a seção
  if not exists (select 1 from public.audit_log a where a.registro_id = T and a.tabela_origem = 'fiscal_titulares'
                   and a.dados_novos->>'email_pessoal' = 'rita@exemplo.com.br' and a.dados_novos->>'celular' = '34998765432') then raise exception 'C8'; end if;
  -- C9 permissões: a regra interna fechada; as de antes iguais
  if has_function_privilege('authenticated', 'public._fn_fiscal_titular_contatos(jsonb,jsonb,text)', 'execute')
     or has_function_privilege('anon', 'public._fn_fiscal_titular_contatos(jsonb,jsonb,text)', 'execute')
     or not has_function_privilege('authenticated', 'public.fn_fiscal_titular_gravar(uuid,uuid,jsonb,boolean)', 'execute')
     or has_function_privilege('anon', 'public.fn_fiscal_titular_gravar(uuid,uuid,jsonb,boolean)', 'execute')
     or has_function_privilege('authenticated', 'public._fn_fiscal_titular_pendencias(jsonb)', 'execute') then raise exception 'C9'; end if;
  -- C10 os outros produtores do proto: as pendências de antes seguem iguais (só as do OF entram)
  select count(*)::text into m from public.fiscal_titulares x where x.papel = 'produtor' and x.cliente_id <> A;
  raise exception 'OK produtores_contatos_pessoais C1–C9 (produtores de outros clientes: %)', m;
end $$;
