-- REBANHO-ORGAO-01 · 119240 — as regras do órgão por UF. Como authenticated (claims de usuários reais), termina em RAISE: nada fica.
do $$
declare
  u_admin constant uuid := '7bd0b6ad-2527-4be1-af58-f2cc0c0edd8e';
  u_sr    constant uuid := '2963b113-e61e-4764-93aa-22ee9711db44';   -- membro SÓ da Santa Rita (não admin)
  r jsonb; n int;
begin
  /* T1 o membro de cliente LÊ a regra de MS (referência global) e NÃO grava */
  perform set_config('request.jwt.claims', json_build_object('sub', u_sr, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from orgao_regras where uf = 'MS' and guia_texto like '%Evolução de era%' and indice_morte_ate12 = 5 and indice_morte_adulto = 3;
  if n <> 1 then raise exception 'T1 FALHOU: o membro não leu a regra de MS'; end if;
  begin perform fn_orgao_regras_gravar('MS', '{"indice_morte_adulto": 9}', false); raise exception 'T1 FALHOU: membro gravou';
  exception when insufficient_privilege then null; end;
  select count(*) into n from orgao_regras_trilha;
  if n <> 0 then raise exception 'T1 FALHOU: membro viu a trilha'; end if;
  execute 'reset role';
  /* T2 o admin: prévia não grava; gravar grava com trilha (antes/depois); campo estranho recusa; índice fora de 0–100 recusa */
  perform set_config('request.jwt.claims', json_build_object('sub', u_admin, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  r := fn_orgao_regras_gravar('MS', '{"indice_morte_adulto": 4}', true);
  if (r->>'simulado')::boolean is not true or (r->'depois'->>'indice_morte_adulto')::numeric <> 4 then raise exception 'T2 FALHOU: prévia (%)', r; end if;
  if (select indice_morte_adulto from orgao_regras where uf = 'MS') <> 3 then raise exception 'T2 FALHOU: a prévia gravou'; end if;
  perform fn_orgao_regras_gravar('MS', '{"indice_morte_adulto": 4, "guia_fonte": "teste"}', false);
  if (select indice_morte_adulto from orgao_regras where uf = 'MS') <> 4 then raise exception 'T2 FALHOU: não gravou'; end if;
  if (select count(*) from orgao_regras_trilha where uf = 'MS' and (antes->>'indice_morte_adulto')::numeric = 3 and (depois->>'indice_morte_adulto')::numeric = 4) <> 1 then
    raise exception 'T2 FALHOU: trilha'; end if;
  begin perform fn_orgao_regras_gravar('MS', '{"uf": "GO"}', false); raise exception 'T2 FALHOU: aceitou campo estranho';
  exception when invalid_parameter_value then null; end;
  begin perform fn_orgao_regras_gravar('MS', '{"indice_morte_adulto": 150}', false); raise exception 'T2 FALHOU: aceitou índice de 150 por cento';
  exception when numeric_value_out_of_range or check_violation then null; end;
  execute 'reset role';
  /* T3 anon não executa */
  if has_function_privilege('anon', 'public.fn_orgao_regras_gravar(text,jsonb,boolean)', 'execute') then raise exception 'T3 FALHOU: anon executa'; end if;
  raise exception 'OK REBANHO-ORGAO 119240: T1–T3 verdes (nada fica)';
end $$;
