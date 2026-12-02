-- MAPA pacote 03 (lote 117650) — teste vivo: roda como postgres DEPOIS do lote, no cliente Teste (Fazenda Teste Cana); termina em RAISE 'OK…' (nada fica).
do $$
declare
  c_faz constant uuid := 'c2498ace-8478-410c-a697-d3f2e2934d1f';
  v jsonb; a uuid; b uuid; c uuid; d uuid; e uuid; g1 uuid; g2 uuid; g3 uuid; g4 uuid; novo uuid; n int;
  recusou boolean;
begin
  set local statement_timeout = '25s';
  perform set_config('request.jwt.claims', json_build_object('sub', '2290944b-34e3-4b91-871c-81063411b9ee', 'role', 'authenticated')::text, true);
  -- pastos sintéticos
  a := (public.fn_pasto_criar(c_faz, '{"nome":"ZZ Ensaio A","tipo_uso":"recria","mes_inicio":"2026-10"}', 10, false)->>'pasto_id')::uuid;
  b := (public.fn_pasto_criar(c_faz, '{"nome":"ZZ Ensaio B","tipo_uso":"recria","mes_inicio":"2026-10"}', 7, false)->>'pasto_id')::uuid;
  c := (public.fn_pasto_criar(c_faz, '{"nome":"ZZ Ensaio C","tipo_uso":"recria","mes_inicio":"2026-12"}', 5, false)->>'pasto_id')::uuid;
  d := (public.fn_pasto_criar(c_faz, '{"nome":"ZZ Ensaio D","tipo_uso":"recria","mes_inicio":"2026-12"}', 5, false)->>'pasto_id')::uuid;
  e := (public.fn_pasto_criar(c_faz, '{"nome":"ZZ Ensaio E","tipo_uso":"recria","mes_inicio":"2026-12"}', 5, false)->>'pasto_id')::uuid;
  -- polígonos: G1 sem vínculo; G2..G4 ligados a C, D, E
  v := public.fn_geometria_gravar(c_faz, jsonb_build_object('acao','desenhar','criar', jsonb_build_array(jsonb_build_object('nome_original','ZZ G1',
        'geojson', '{"type":"Polygon","coordinates":[[[-60.00,-30.00],[-59.99,-30.00],[-59.99,-30.01],[-60.00,-30.01],[-60.00,-30.00]]]}'::jsonb))), false);
  select id into g1 from public.fazenda_geometrias where fazenda_id = c_faz and nome_original = 'ZZ G1';
  v := public.fn_geometria_gravar(c_faz, jsonb_build_object('acao','desenhar','criar', jsonb_build_array(jsonb_build_object('nome_original','ZZ G2','pasto_id', c,
        'geojson', '{"type":"Polygon","coordinates":[[[-60.02,-30.00],[-60.01,-30.00],[-60.01,-30.01],[-60.02,-30.01],[-60.02,-30.00]]]}'::jsonb))), false);
  select id into g2 from public.fazenda_geometrias where fazenda_id = c_faz and nome_original = 'ZZ G2';
  v := public.fn_geometria_gravar(c_faz, jsonb_build_object('acao','desenhar','criar', jsonb_build_array(jsonb_build_object('nome_original','ZZ G3','pasto_id', d,
        'geojson', '{"type":"Polygon","coordinates":[[[-60.04,-30.00],[-60.03,-30.00],[-60.03,-30.01],[-60.04,-30.01],[-60.04,-30.00]]]}'::jsonb))), false);
  select id into g3 from public.fazenda_geometrias where fazenda_id = c_faz and nome_original = 'ZZ G3';
  v := public.fn_geometria_gravar(c_faz, jsonb_build_object('acao','desenhar','criar', jsonb_build_array(jsonb_build_object('nome_original','ZZ G4','pasto_id', e,
        'geojson', '{"type":"Polygon","coordinates":[[[-60.06,-30.00],[-60.05,-30.00],[-60.05,-30.01],[-60.06,-30.01],[-60.06,-30.00]]]}'::jsonb))), false);
  select id into g4 from public.fazenda_geometrias where fazenda_id = c_faz and nome_original = 'ZZ G4';

  -- T1 substituir: prévia (nada muda) e real (A encerra em 11/2026; o novo desde 12/2026 ligado a G1)
  v := public.fn_mapa_substituir(g1, array[a], '{"nome":"ZZ Novo","tipo_uso":"eucalipto"}', '2026-12', 'ensaio substitui', true);
  if (v->>'encerra_em') <> '2026-11' or jsonb_array_length(v->'meses') < 2 then raise exception 'T1 prévia: %', v; end if;
  if (select data_fim from public.pastos where id = a) is not null then raise exception 'T1: a prévia gravou'; end if;
  v := public.fn_mapa_substituir(g1, array[a], '{"nome":"ZZ Novo","tipo_uso":"eucalipto"}', '2026-12', 'ensaio substitui', false);
  novo := (v->>'pasto_id')::uuid;
  if (select data_fim from public.pastos where id = a) <> date '2026-11-30' then raise exception 'T1: A não encerrou'; end if;
  if (select count(*) from public.pastos where id = novo and tipo_uso = 'eucalipto' and data_inicio = date '2026-12-01' and ativo) <> 1 then raise exception 'T1: o novo'; end if;
  if (select count(*) from public.fazenda_geometrias where id = g1 and tipo = 'pasto' and pasto_id = novo) <> 1 then raise exception 'T1: G1 não ligou'; end if;
  -- T2 recusas do substituir: já classificado; antigo que começa no mês
  recusou := false; begin perform public.fn_mapa_substituir(g1, '{}', '{"nome":"X","tipo_uso":"recria"}', '2026-12', 'x', true); exception when others then recusou := sqlerrm like '%já está classificado%'; end;
  if not recusou then raise exception 'T2a'; end if;
  -- T3 encerrar em lote: B termina em 11/2026; prévia não grava; mês do início recusa
  v := public.fn_pastos_encerrar_lote(array[b], '2026-12', 'ensaio encerrar', true);
  if (select data_fim from public.pastos where id = b) is not null then raise exception 'T3: a prévia gravou'; end if;
  v := public.fn_pastos_encerrar_lote(array[b], '2026-12', 'ensaio encerrar', false);
  if (select data_fim from public.pastos where id = b) <> date '2026-11-30' then raise exception 'T3: B não encerrou'; end if;
  recusou := false; begin perform public.fn_pastos_encerrar_lote(array[c], '2026-12', 'x y z', true); exception when others then recusou := sqlerrm like '%começou em 12/2026%'; end;
  if not recusou then raise exception 'T3b'; end if;
  -- T4 apagar: inativar (G2 some, C inativo, gesto com desfazer) · reativar
  v := public.fn_mapa_apagar_poligono(g2, 'inativar', null, 'importado errado', true);
  if not (v->>'pode_inativar')::boolean then raise exception 'T4 prévia: %', v; end if;
  v := public.fn_mapa_apagar_poligono(g2, 'inativar', null, 'importado errado', false);
  if exists (select 1 from public.fazenda_geometrias where id = g2) or (select ativo from public.pastos where id = c) then raise exception 'T4: %', v; end if;
  if v->>'gesto_id' is null then raise exception 'T4: sem gesto'; end if;
  v := public.fn_pasto_reativar(c, 'ensaio volta', false);
  if not (select ativo from public.pastos where id = c) then raise exception 'T4: reativar'; end if;
  -- T5 reclassificar: G3 vira reserva legal, D inativo
  v := public.fn_mapa_apagar_poligono(g3, 'reclassificar', 'reserva_legal', 'é reserva', false);
  if (select count(*) from public.fazenda_geometrias where id = g3 and tipo = 'reserva_legal' and pasto_id is null) <> 1 or (select ativo from public.pastos where id = d) then raise exception 'T5'; end if;
  -- T6 só o polígono: G4 some, E segue ativo sem mapa
  v := public.fn_mapa_apagar_poligono(g4, 'so_poligono', null, 'redesenhar depois', false);
  if exists (select 1 from public.fazenda_geometrias where id = g4) or not (select ativo from public.pastos where id = e) then raise exception 'T6'; end if;
  -- T7 a frase do "não dá" e a recusa do inativar com uso
  if public._fn_pasto_frase_nao_inativa('P', '{"fechamentos":2,"movimentacoes":1,"outros":0}') <> 'Não dá: o pasto P tem 2 meses fechados, 1 movimentação — encerre por mês (vigência) em vez de inativar.' then
    raise exception 'T7: %', public._fn_pasto_frase_nao_inativa('P', '{"fechamentos":2,"movimentacoes":1,"outros":0}');
  end if;
  if public._fn_pasto_frase_nao_inativa('P', '{"fechamentos":0,"movimentacoes":0,"outros":0}') is not null then raise exception 'T7b'; end if;
  select count(*) into n from public.pastos p where p.fazenda_id = c_faz and exists (select 1 from public.fechamento_pastos fp where fp.pasto_id = p.id);
  -- T8 sem motivo recusa
  recusou := false; begin perform public.fn_pastos_encerrar_lote(array[e], '2026-12', '', true); exception when others then recusou := sqlerrm like '%motivo%'; end;
  if not recusou then raise exception 'T8'; end if;
  raise exception 'OK ENSAIO 117650: T1 substituir (prévia sem rastro; A encerrou 30/11, novo eucalipto desde 12/2026 ligado) · T2 recusa classificado · T3 encerrar em lote (prévia sem rastro; recusa o mês do início) · T4 apagar+inativar e reativar · T5 reclassificar · T6 só o polígono · T7 frase · T8 motivo (nada ficou)';
end $$;
