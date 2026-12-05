-- PATR-BEM-MODAL-02 (Chat 11:56, itens 2 e 3; LANC-BEM-01 adendo: "data e valor de aquisição = os do lançamento, nunca 'R$ 0,00 · liga
-- quando for pago'"). O VALOR DE AQUISIÇÃO do bem soma o lançamento ligado JÁ COMPROMETIDO — programado e agendado, além do realizado —
-- na data de competência (a da NF). Antes, só o realizado (ou a parcela de compra parcelada/consórcio) somava; o IMP-051 da NJ
-- (Pulverizador Bisão, NF 000.210.789, R$ 17.774,00 programado, em uso desde 30/09/2026) ficava com aquisição 0, base 0, depreciação 0.
-- O PREVISTO (estimativa, recorrência) continua "a realizar": não é compra feita. Cancelado e conta que deixou de ser de Investimento
-- seguem "a conferir". Nada se grava: a depreciação é calculada na leitura (`fn_patrimonio_depreciacao` → `_fn_patrimonio_serie`).
-- Medido antes (NJ + Vera, bens não baixados): 1 bem muda (IMP-051, +R$ 17.774,00); nenhum outro tem vínculo programado/agendado.
-- Patch guardado pelo md5 da definição viva (4ea28708…) e pela âncora única; ACL e SECURITY (invoker) intactos pelo REPLACE.
SET LOCAL lock_timeout = '2s';

DO $do$
DECLARE d text; n text;
  ANTES constant text := '4ea28708971c896e80ae417c1b1d09dd';
BEGIN
  d := pg_get_functiondef('public._fn_patrimonio_vinculos(uuid, uuid, date)'::regprocedure);
  IF md5(d) <> ANTES THEN RAISE EXCEPTION 'os vínculos mudaram desde a leitura (md5 %): nada aplicado', md5(d); END IF;
  n := replace(d, $a$(c.de_contrato or v.status_transacao = 'realizado')$a$,
                  $b$(c.de_contrato or v.status_transacao in ('realizado', 'programado', 'agendado'))$b$);
  IF n = d THEN RAISE EXCEPTION 'vínculos: âncora não achada (nada aplicado)'; END IF;
  EXECUTE n;
END $do$;
