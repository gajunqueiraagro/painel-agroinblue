-- PRODUTORES-TELA-02 · teste (roda como AUTHENTICATED com as claims de um admin; termina em RAISE 'OK…'; nada fica no banco). Fixture
-- SINTÉTICO no cliente Teste (que não tem titular). CPF de exemplo com dígito válido.
do $$
declare
  A uuid := '43f32d07-dba8-4670-900c-bf645440c04a';
  r jsonb; T uuid; lin record; l jsonb; ok boolean; pend jsonb;
begin
  perform set_config('request.jwt.claims', '{"sub":"7bd0b6ad-2527-4be1-af58-f2cc0c0edd8e","role":"authenticated"}', true);
  perform set_config('role', 'authenticated', true);

  -- T1 cria pelo Gravar com o endereço em partes; "S/N" vira "s/n"
  r := public.fn_fiscal_titular_gravar(A, null, jsonb_build_object('nome', 'Produtor Sintético Teste', 'documento', '529.982.247-25',
         'papel', 'produtor', 'endereco', 'Rodovia Teste, km 1', 'numero', 'S/N', 'bairro', 'Zona Rural', 'municipio', 'Uberaba', 'uf', 'mg',
         'cep', '38010-000'), false);
  T := (r->>'titular_id')::uuid;
  select numero, bairro, endereco, cep into lin from public.fiscal_titulares where id = T;
  if lin.numero <> 's/n' or lin.bairro <> 'Zona Rural' or lin.cep <> '38010000' then raise exception 'T1 %', row_to_json(lin); end if;

  -- T2 a lista devolve número e bairro
  select x into l from jsonb_array_elements(public.fn_fiscal_titulares_lista(A)) x where x->>'id' = T::text;
  if l->>'numero' <> 's/n' or l->>'bairro' <> 'Zona Rural' then raise exception 'T2 %', l; end if;

  -- T3 endereço completo = nenhuma pendência de endereço
  if exists (select 1 from jsonb_array_elements_text(l->'pendencias') p where p like 'Endereço%') then raise exception 'T3 %', l->'pendencias'; end if;

  -- T4 a prévia não grava e mostra a diferença do bairro
  r := public.fn_fiscal_titular_gravar(A, T, jsonb_build_object('bairro', 'Centro'), true);
  if (r->>'gravado')::boolean or (select bairro from public.fiscal_titulares where id = T) <> 'Zona Rural'
     or not exists (select 1 from jsonb_array_elements(r->'diferencas') d where d->>'campo' = 'bairro' and d->>'depois' = 'Centro') then raise exception 'T4 %', r; end if;

  -- T5 vazio LIMPA o bairro e a pendência DIZ o que falta (nunca o genérico de antes); chave ausente MANTÉM o número
  r := public.fn_fiscal_titular_gravar(A, T, jsonb_build_object('bairro', ''), false);
  select numero, bairro into lin from public.fiscal_titulares where id = T;
  if lin.bairro is not null or lin.numero <> 's/n' then raise exception 'T5a %', row_to_json(lin); end if;
  pend := r->'pendencias';
  if not (pend ? 'Endereço sem bairro') or pend ? 'Endereço fiscal incompleto' or pend ? 'Endereço sem número (use s/n)' then raise exception 'T5b %', pend; end if;

  -- T8 número longo demais = frase clara
  ok := false; begin perform public.fn_fiscal_titular_gravar(A, T, jsonb_build_object('numero', repeat('9', 21)), false);
  exception when others then ok := sqlerrm like 'Número: até 20 caracteres%'; end;
  if not ok then raise exception 'T8'; end if;

  -- de volta ao dono da sessão (RESET ROLE sempre pode) para ler a trilha e as permissões
  execute 'reset role';
  -- T7 a trilha leva número e bairro
  if not exists (select 1 from public.audit_log a where a.registro_id = T and a.tabela_origem = 'fiscal_titulares'
                   and a.dados_novos->>'numero' = 's/n' and a.dados_novos ? 'bairro') then raise exception 'T7'; end if;
  -- T6 cada parte que falta tem a sua frase (a interna é fechada a authenticated: lida como dono)
  pend := to_jsonb(public._fn_fiscal_titular_pendencias(jsonb_build_object('papel', 'produtor', 'tipo', 'PJ', 'ies', '[1]'::jsonb, 'email_fiscal', 'x')));
  if not (pend ?& array['Endereço sem logradouro', 'Endereço sem número (use s/n)', 'Endereço sem bairro', 'Endereço sem município', 'Endereço sem UF', 'Endereço sem CEP'])
  then raise exception 'T6 %', pend; end if;
  -- o terceiro segue sem pendência
  if cardinality(public._fn_fiscal_titular_pendencias('{"papel":"terceiro"}'::jsonb)) <> 0 then raise exception 'T6b'; end if;

  -- T9 as permissões ficaram as de antes (o REPLACE não abre nem fecha)
  if not has_function_privilege('authenticated', 'public.fn_fiscal_titular_gravar(uuid,uuid,jsonb,boolean)', 'execute')
     or has_function_privilege('anon', 'public.fn_fiscal_titular_gravar(uuid,uuid,jsonb,boolean)', 'execute')
     or has_function_privilege('anon', 'public.fn_fiscal_titulares_lista(uuid)', 'execute')
     or has_function_privilege('authenticated', 'public._fn_fiscal_titular_pendencias(jsonb)', 'execute') then raise exception 'T9'; end if;

  raise exception 'OK PRODUTORES-TELA-02: T1–T9 verdes (nada fica no banco)';
end $$;
