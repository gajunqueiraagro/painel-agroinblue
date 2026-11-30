-- REBANHO-ORGAO-01 · 119220 — o banco recusa declarar proposta com faixa negativa. Roda como authenticated (claims do admin), fixture no
-- cliente Teste (sintético), termina em RAISE: nada fica.
do $$
declare
  c_teste constant uuid := '43f32d07-dba8-4670-900c-bf645440c04a';
  u_admin constant uuid := '7bd0b6ad-2527-4be1-af58-f2cc0c0edd8e';
  v_id uuid; v_v int; r jsonb;
  neg jsonb := '{"referencia":"2026-11-23","desde":"2026-05-04","linhas":{"F":[{"faixa":0,"proposto":5},{"faixa":2,"proposto":-12}],"M":[{"faixa":0,"proposto":3}]},"sistema":{}}';
  pos jsonb := '{"referencia":"2026-11-23","desde":"2026-05-04","linhas":{"F":[{"faixa":0,"proposto":5},{"faixa":2,"proposto":0}],"M":[{"faixa":0,"proposto":3}]},"sistema":{}}';
begin
  insert into rebanho_declaracoes (cliente_id, fazenda_id, etapa_id) values (c_teste, 'c2498ace-8478-410c-a697-d3f2e2934d1f', 'd8539b17-13ba-4a97-a400-1056c0e2d6b8')
  returning id, versao into v_id, v_v;
  perform set_config('request.jwt.claims', json_build_object('sub', u_admin, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  /* T1 a proposta com F 25-36 = -12 é recusada (prévia E gravação), com o sexo, a faixa e o número */
  begin perform fn_rebanho_declaracao_declarar(v_id, neg, null, v_v, true); raise exception 'T1 FALHOU: a prévia aceitou faixa negativa';
  exception when raise_exception then if sqlerrm !~ 'Nenhuma faixa pode ficar negativa \(Fêmea 25 a 36 meses = -12\)' then raise; end if; end;
  begin perform fn_rebanho_declaracao_declarar(v_id, neg, null, v_v, false); raise exception 'T1 FALHOU: gravou faixa negativa';
  exception when raise_exception then if sqlerrm !~ 'Nenhuma faixa pode ficar negativa' then raise; end if; end;
  /* T2 a proposta sem negativo passa (prévia e gravação), como antes */
  r := fn_rebanho_declaracao_declarar(v_id, pos, null, v_v, true);
  if (r->>'simulado')::boolean is not true then raise exception 'T2 FALHOU: prévia (%)', r; end if;
  r := fn_rebanho_declaracao_declarar(v_id, pos, null, v_v, false);
  execute 'reset role';
  if (select status from rebanho_declaracoes where id = v_id) <> 'declarada' then raise exception 'T2 FALHOU: não declarou'; end if;
  raise exception 'OK REBANHO-ORGAO 119220: T1–T2 verdes (nada fica)';
end $$;
