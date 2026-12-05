-- NOTA-ETAPA1-CANDIDATOS-01 · lote 114630 (Chat 02/12 13:40, Gabriel 12:39 — NJ › NF 86.106 Inpasa: a etapa 1 mostrava "20260402149830600" como NF).
-- LIMPEZA do numero_documento que a IMPORTAÇÃO do banco gravou: o identificador do OFX = AAAAMMDD (a data de pagamento, vencimento ou
-- competência do próprio lançamento) + 1 dígito + o valor × 1000. NÃO é nota fiscal — a tela já o ignora (nfDeImportacao.ts, a MESMA regra).
-- Só os lançamentos VIVOS e SEM documento ligado. Medido 02/12 (prévia): 1.336 (2 clientes, origem ofx/extrato, todos conciliados, nenhum com
-- documento). O tipo_documento fica como está (só o número sai).
-- BACKUP: public.nf_importacao_limpeza (o número antigo por lançamento). Prévia diferente de 1.336 = nada muda (RAISE).
-- DESFAZER: select public.fn_nf_importacao_desfazer(<cliente>) — volta o número antigo onde o campo ainda está vazio (só postgres/service_role).

SET LOCAL lock_timeout = '2s';
SET LOCAL statement_timeout = '60s';

CREATE TABLE IF NOT EXISTS public.nf_importacao_limpeza (
  id bigserial PRIMARY KEY,
  lancamento_id uuid NOT NULL,
  cliente_id uuid NOT NULL,
  numero_antigo text NOT NULL,
  limpo_em timestamptz NOT NULL DEFAULT clock_timestamp(),
  desfeito_em timestamptz
);
ALTER TABLE public.nf_importacao_limpeza ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.nf_importacao_limpeza FROM PUBLIC, anon, authenticated;
REVOKE ALL ON SEQUENCE public.nf_importacao_limpeza_id_seq FROM PUBLIC, anon, authenticated;

DO $lote$
DECLARE
  n_backup int;
  n_limpos int;
BEGIN
  PERFORM set_config('app.via', 'nf-importacao-limpeza', true);
  INSERT INTO public.nf_importacao_limpeza (lancamento_id, cliente_id, numero_antigo)
  SELECT l.id, l.cliente_id, l.numero_documento
    FROM public.financeiro_lancamentos_v2 l
   WHERE l.cancelado IS NOT TRUE
     AND l.numero_documento ~ '^[0-9]{11,}$'
     AND substr(l.numero_documento, 10) = (round(abs(l.valor) * 100)::bigint * 10)::text
     AND substr(l.numero_documento, 1, 8) IN (to_char(l.data_pagamento, 'YYYYMMDD'), to_char(l.data_vencimento, 'YYYYMMDD'),
                                              to_char(l.data_competencia, 'YYYYMMDD'))
     AND NOT EXISTS (SELECT 1 FROM public.financeiro_lancamento_documentos d WHERE d.lancamento_id = l.id AND d.cancelado IS NOT TRUE)
     AND NOT EXISTS (SELECT 1 FROM public.nf_importacao_limpeza b WHERE b.lancamento_id = l.id AND b.desfeito_em IS NULL);
  GET DIAGNOSTICS n_backup = ROW_COUNT;
  IF n_backup <> 1336 THEN
    RAISE EXCEPTION 'NF-IMPORTACAO-LIMPEZA: a prévia era 1.336, hoje são % — nada mudou (refazer o ensaio e o md5)', n_backup;
  END IF;
  UPDATE public.financeiro_lancamentos_v2 l SET numero_documento = NULL
    FROM public.nf_importacao_limpeza b
   WHERE b.lancamento_id = l.id AND b.desfeito_em IS NULL AND l.numero_documento = b.numero_antigo;
  GET DIAGNOSTICS n_limpos = ROW_COUNT;
  IF n_limpos <> n_backup THEN
    RAISE EXCEPTION 'NF-IMPORTACAO-LIMPEZA: backup % × limpos % — nada mudou', n_backup, n_limpos;
  END IF;
END
$lote$;

CREATE OR REPLACE FUNCTION public.fn_nf_importacao_desfazer(p_cliente uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO ''
AS $f$
DECLARE n int;
BEGIN
  PERFORM set_config('app.via', 'nf-importacao-limpeza-desfazer', true);
  WITH volta AS (
    UPDATE public.financeiro_lancamentos_v2 l SET numero_documento = b.numero_antigo
      FROM public.nf_importacao_limpeza b
     WHERE b.cliente_id = p_cliente AND b.desfeito_em IS NULL AND b.lancamento_id = l.id AND l.numero_documento IS NULL
    RETURNING b.id)
  UPDATE public.nf_importacao_limpeza b SET desfeito_em = clock_timestamp() FROM volta WHERE b.id = volta.id;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END
$f$;
REVOKE ALL ON FUNCTION public.fn_nf_importacao_desfazer(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_nf_importacao_desfazer(uuid) TO service_role;
