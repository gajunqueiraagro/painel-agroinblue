-- MAPA-IMPORT-KMZ-01 117610 — ensaio (rodado no proto 01/12, canal de escrita, nada ficou — o corpo seguiu com o md5 9113fe9b…: "OK 117610:
-- SINT Pasto 01=recria · SINT Pasto 02=recria · SINT Talhão 01=agricultura · SINT Talhão 02=eucalipto · retorno total 4 · pastos_criados 4").
-- Aplicar o arquivo da migration e depois, na MESMA transação, o bloco abaixo; termina em RAISE 'OK…' (nada
-- fica). Fazenda do cliente Teste (43f32d07), como admin: 4 polígonos "pasto_novo" — tipo_uso agricultura, eucalipto, um inválido e um sem → os
-- pastos nascem agricultura · eucalipto · recria · recria; o resto do retorno igual ao de antes (total, pastos_criados).
do $$
declare
  k constant uuid := '43f32d07-dba8-4670-900c-bf645440c04a'; faz uuid; r jsonb; t text;
  q constant jsonb := '{"type":"Polygon","coordinates":[[[-54,-20],[-53.99,-20],[-53.99,-20.01],[-54,-20.01],[-54,-20]]]}';
begin
  select id into faz from fazendas where cliente_id = k order by nome limit 1;
  if faz is null then raise exception 'FALHOU: o cliente Teste não tem fazenda'; end if;
  perform set_config('request.jwt.claims', '{"sub":"7bd0b6ad-2527-4be1-af58-f2cc0c0edd8e","role":"authenticated"}', true);
  execute 'set local role authenticated';
  r := fn_mapa_fazenda_substituir(faz, jsonb_build_array(
    jsonb_build_object('tipo', 'pasto_novo', 'nome_original', 'SINT Talhão 01', 'geojson', q, 'area_ha', 100.5, 'tipo_uso', 'agricultura'),
    jsonb_build_object('tipo', 'pasto_novo', 'nome_original', 'SINT Talhão 02', 'geojson', q, 'area_ha', 80, 'tipo_uso', 'eucalipto'),
    jsonb_build_object('tipo', 'pasto_novo', 'nome_original', 'SINT Pasto 01', 'geojson', q, 'area_ha', 50, 'tipo_uso', 'reserva'),
    jsonb_build_object('tipo', 'pasto_novo', 'nome_original', 'SINT Pasto 02', 'geojson', q, 'area_ha', 40)));
  execute 'reset role';
  select string_agg(nome || '=' || tipo_uso, ' · ' order by nome) into t from pastos where fazenda_id = faz and nome like 'SINT %';
  if t is distinct from 'SINT Pasto 01=recria · SINT Pasto 02=recria · SINT Talhão 01=agricultura · SINT Talhão 02=eucalipto' then
    raise exception 'FALHOU tipo_uso: %', t;
  end if;
  if (r->>'pastos_criados')::int <> 4 or (r->>'total')::int <> 4 then raise exception 'FALHOU retorno: %', r; end if;
  raise exception 'OK 117610: % · retorno total % · pastos_criados % (nada fica)', t, r->>'total', r->>'pastos_criados';
end $$;
