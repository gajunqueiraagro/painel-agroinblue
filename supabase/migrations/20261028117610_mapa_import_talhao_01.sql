-- MAPA-IMPORT-KMZ-01 etapa 2 · D5 (Gabriel 01/12 09:28, "sim a tudo"): o "+ Novo talhão" do Importar mapa. O talhão JÁ MORA em `pastos` (tipo_uso
-- `agricultura` ou `eucalipto`; `agri_safra_area.pasto_id` aponta para ele) — sem 2ª tabela. O único buraco: `fn_mapa_fazenda_substituir` criava
-- TODO pasto novo como 'recria'. Agora o item `pasto_novo` pode levar `tipo_uso`: SÓ 'agricultura' ou 'eucalipto' são aceitos; qualquer outro (ou
-- nenhum) = 'recria', como antes. Nada mais muda no corpo.
-- ⚠ PATCH GUARDADO (corpo grande): só troca se o corpo de hoje é o lido em 01/12 (md5 9113fe9b…) e se a âncora aparece UMA vez; confere o novo.
set lock_timeout = '2s';

do $$
declare
  v_fn regprocedure := 'public.fn_mapa_fazenda_substituir(uuid, jsonb)'::regprocedure;
  v_ancora constant text := $a$round(nullif(e.item->>'area_ha', '')::numeric, 2), 'recria', NULL, true,$a$;
  v_novo constant text := $a$round(nullif(e.item->>'area_ha', '')::numeric, 2),
              CASE WHEN e.item->>'tipo_uso' IN ('agricultura', 'eucalipto') THEN e.item->>'tipo_uso' ELSE 'recria' END, NULL, true,$a$;
  v_def text;
begin
  if md5((select prosrc from pg_proc where oid = v_fn)) <> '9113fe9b99b68299b8bcbadf1e1033ef' then
    raise exception 'MAPA-IMPORT-KMZ-01 117610: o corpo da fn_mapa_fazenda_substituir mudou desde 01/12 — refazer o patch.';
  end if;
  v_def := pg_get_functiondef(v_fn);
  if (length(v_def) - length(replace(v_def, v_ancora, ''))) / length(v_ancora) <> 1 then
    raise exception 'MAPA-IMPORT-KMZ-01 117610: a âncora não aparece UMA vez — refazer.';
  end if;
  execute replace(v_def, v_ancora, v_novo);
  if position($a$e.item->>'tipo_uso' IN ('agricultura', 'eucalipto')$a$ in (select prosrc from pg_proc where oid = v_fn)) = 0 then
    raise exception 'MAPA-IMPORT-KMZ-01 117610: o corpo novo não ficou — refazer.';
  end if;
end $$;
