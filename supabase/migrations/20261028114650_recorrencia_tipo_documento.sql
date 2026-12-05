-- RECORRENCIA-MODAL-02 D3 · 20261028114650 — o TIPO DE DOCUMENTO na recorrência (Code 2; mock aprovado, Gabriel 03/12 06:45).
-- · Coluna nova `financeiro_recorrencias.tipo_documento` (vazia = não informado), na lista da tela (`TIPOS_DOCUMENTO`: Nota Fiscal · Fatura ·
--   Recibo · Contrato · Folha de Pagamento · Outros).
-- · Quem gera e quem propaga levam o tipo aos previstos, junto da forma (o mesmo lugar, a mesma regra):
--   `fn_recorrencia_gerar` (INSERT) · `fn_recorrencia_propagar` (os dois UPDATEs: futuros e, em 'todos', passados) ·
--   `fn_recorrencia_criar_do_lancamento` (a regra nasce com o tipo do lançamento, se ele estiver na lista; o legado 'Cartão de Credito' fica vazio).
-- · Patches guardados pelo md5 de hoje; cada âncora casa o número de vezes esperado.
set local lock_timeout = '2s';

alter table public.financeiro_recorrencias add column tipo_documento text
  check (tipo_documento is null or tipo_documento in ('Nota Fiscal', 'Fatura', 'Recibo', 'Contrato', 'Folha de Pagamento', 'Outros'));

do $$
declare d text; a text; b text; n int;
begin
  -- (1) gerar: o INSERT leva o tipo
  d := pg_get_functiondef('public.fn_recorrencia_gerar(uuid, date, boolean)'::regprocedure);
  if md5(d) <> '084636f89ce87ec066a0dbbe408cfc86' then raise exception 'REC 114650: fn_recorrencia_gerar mudou (md5 %).', md5(d); end if;
  a := 'subcentro, safra_id, forma_pagamento, observacao,'; b := 'subcentro, safra_id, forma_pagamento, tipo_documento, observacao,';
  n := (length(d) - length(replace(d, a, ''))) / length(a); if n <> 1 then raise exception 'REC 114650: âncora 1 do gerar casa % vezes.', n; end if;
  d := replace(d, a, b);
  a := 'v_r.subcentro, v_r.safra_id, v_r.forma_pagamento, v_r.observacao,'; b := 'v_r.subcentro, v_r.safra_id, v_r.forma_pagamento, v_r.tipo_documento, v_r.observacao,';
  n := (length(d) - length(replace(d, a, ''))) / length(a); if n <> 1 then raise exception 'REC 114650: âncora 2 do gerar casa % vezes.', n; end if;
  execute replace(d, a, b);

  -- (2) propagar: os dois UPDATEs levam o tipo, ao lado da forma
  d := pg_get_functiondef('public.fn_recorrencia_propagar(uuid, text, boolean)'::regprocedure);
  if md5(d) <> '3813504a5c311173f065bcadeb53b162' then raise exception 'REC 114650: fn_recorrencia_propagar mudou (md5 %).', md5(d); end if;
  a := 'forma_pagamento = v_r.forma_pagamento, observacao = v_r.observacao';
  b := 'forma_pagamento = v_r.forma_pagamento, tipo_documento = v_r.tipo_documento, observacao = v_r.observacao';
  n := (length(d) - length(replace(d, a, ''))) / length(a); if n <> 2 then raise exception 'REC 114650: âncora do propagar casa % vezes (esperado 2).', n; end if;
  execute replace(d, a, b);

  -- (3) criar do lançamento: a regra nasce com o tipo do lançamento (só da lista)
  d := pg_get_functiondef('public.fn_recorrencia_criar_do_lancamento(uuid, jsonb, boolean)'::regprocedure);
  if md5(d) <> 'e8b370c61a51880b146e2d980e38931d' then raise exception 'REC 114650: fn_recorrencia_criar_do_lancamento mudou (md5 %).', md5(d); end if;
  a := 'forma_pagamento, observacao, valor_base, periodicidade'; b := 'forma_pagamento, tipo_documento, observacao, valor_base, periodicidade';
  n := (length(d) - length(replace(d, a, ''))) / length(a); if n <> 1 then raise exception 'REC 114650: âncora 1 do criar casa % vezes.', n; end if;
  d := replace(d, a, b);
  a := 'v_l.forma_pagamento, NULL,';
  b := 'v_l.forma_pagamento, CASE WHEN v_l.tipo_documento IN (''Nota Fiscal'', ''Fatura'', ''Recibo'', ''Contrato'', ''Folha de Pagamento'', ''Outros'') THEN v_l.tipo_documento END, NULL,';
  n := (length(d) - length(replace(d, a, ''))) / length(a); if n <> 1 then raise exception 'REC 114650: âncora 2 do criar casa % vezes.', n; end if;
  execute replace(d, a, b);
end $$;
