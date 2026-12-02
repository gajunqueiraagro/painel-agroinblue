-- CONC-EXATA-FOLHA · lote 114620 (Chat 02/12 09:58, Gabriel 09:55 — NJ, BB 03/11/2026: o líquido do holerite de uma funcionária, −2.045,43,
-- com o vencimento no mês seguinte, ficou fora da exata e o previsto de 518,00 subiu na frente).
-- A FOLHA paga até o 5º dia útil e o lançamento costuma estar com o vencimento do mês seguinte: o lançamento DE UM FUNCIONÁRIO
-- (`funcionario_id`) com o nome dele no texto do banco e valor até 5 centavos é CANDIDATA a exata até 45 dias (os outros seguem em 15).
-- Todo o resto da regra única do 114580 fica: mesma conta (a ESTIMADA não conta como outra), com saldo, e entre as candidatas só a MAIS
-- PERTO da data (empate = nenhuma) — o realizado do mês, quando existe, ganha do previsto do mês seguinte.
-- A pré-marcação do motor (score ≥ 90) nunca pega "valor ≠" (sem valor igual o score não passa de 30): nada muda nela.
-- Só LEITURA: a assinatura e as colunas são as de 114560/114580.
-- PATCH GUARDADO POR md5: exige o corpo de 114580 (bfe9c61f…), aplica 3 trocas (cada âncora 1 vez), confere o md5 do novo e só então recria.
-- DESFAZER: recriar com o corpo de 114580 (md5 bfe9c61f…) — reaplicar 20261028114580_conc_exata_regra_unica.sql a partir do corpo de 114560.

SET LOCAL lock_timeout = '2s';
SET LOCAL statement_timeout = '30s';

DO $mig$
DECLARE
  b text;
  n int;
BEGIN
  SELECT p.prosrc INTO b FROM pg_proc p WHERE p.proname = 'fn_candidatos_conciliacao' AND p.pronamespace = 'public'::regnamespace;
  IF md5(b) IS DISTINCT FROM 'bfe9c61f47cbc4dc42d1cb1ef412a4ab' THEN
    RAISE EXCEPTION 'CONC-EXATA-FOLHA: o corpo de hoje não é o de 114580 (md5 %) — nada mudou', md5(b);
  END IF;
  -- (1) a marca da folha no `base`: o lançamento é de um funcionário
  n := (length(b) - length(replace(b, $ta0$      (abs(abs(t.valor) - abs(m.valor)) < 0.005) as valor_igual,
$ta0$, ''))) / length($ta0$      (abs(abs(t.valor) - abs(m.valor)) < 0.005) as valor_igual,
$ta0$);
  IF n <> 1 THEN RAISE EXCEPTION 'CONC-EXATA-FOLHA: a âncora 1 aparece % vezes — nada mudou', n; END IF;
  b := replace(b, $ta0$      (abs(abs(t.valor) - abs(m.valor)) < 0.005) as valor_igual,
$ta0$, $tb0$      (abs(abs(t.valor) - abs(m.valor)) < 0.005) as valor_igual,
      -- CONC-EXATA-FOLHA (114620): o lançamento é de um FUNCIONÁRIO (a folha vence até o 5º dia útil, muitas vezes no mês seguinte)
      (t.funcionario_id is not null) as folha_do_funcionario,
$tb0$);
  -- (2) a janela da candidata: folha com o nome no banco até 45 dias
  n := (length(b) - length(replace(b, $ta1$        and (b.delta_dias <= 15 or (b.venc_estimado and b.mov_data between b.competencia and b.competencia + 90)), false) as exata_cand,$ta1$, ''))) / length($ta1$        and (b.delta_dias <= 15 or (b.venc_estimado and b.mov_data between b.competencia and b.competencia + 90)), false) as exata_cand,$ta1$);
  IF n <> 1 THEN RAISE EXCEPTION 'CONC-EXATA-FOLHA: a âncora 2 aparece % vezes — nada mudou', n; END IF;
  b := replace(b, $ta1$        and (b.delta_dias <= 15 or (b.venc_estimado and b.mov_data between b.competencia and b.competencia + 90)), false) as exata_cand,$ta1$, $tb1$        and (b.delta_dias <= 15 or (b.venc_estimado and b.mov_data between b.competencia and b.competencia + 90)
          -- CONC-EXATA-FOLHA (114620): o funcionário com o nome no texto do banco — até 45 dias
          or (b.folha_do_funcionario and b.texto_casa and b.delta_dias <= 45)), false) as exata_cand,$tb1$);
  -- (3) a mesma folha nunca fica "fora da janela" (senão a exata não chega à lista)
  n := (length(b) - length(replace(b, $ta2$        and not (b.venc_estimado and b.mov_data between b.competencia and b.competencia + 90)) as fora_da_janela,$ta2$, ''))) / length($ta2$        and not (b.venc_estimado and b.mov_data between b.competencia and b.competencia + 90)) as fora_da_janela,$ta2$);
  IF n <> 1 THEN RAISE EXCEPTION 'CONC-EXATA-FOLHA: a âncora 3 aparece % vezes — nada mudou', n; END IF;
  b := replace(b, $ta2$        and not (b.venc_estimado and b.mov_data between b.competencia and b.competencia + 90)) as fora_da_janela,$ta2$, $tb2$        and not (b.venc_estimado and b.mov_data between b.competencia and b.competencia + 90)
        and not (b.folha_do_funcionario and b.valor_perto and b.texto_casa and b.delta_dias <= 45)) as fora_da_janela,$tb2$);
  IF md5(b) IS DISTINCT FROM '5da7f7f3542f411b910d1a04cb99b15d' THEN
    RAISE EXCEPTION 'CONC-EXATA-FOLHA: o corpo novo não é o ensaiado (md5 %) — nada mudou', md5(b);
  END IF;
  EXECUTE $cab$CREATE OR REPLACE FUNCTION public.fn_candidatos_conciliacao(p_cliente_id uuid, p_extrato_id uuid, p_limite integer DEFAULT 10, p_ampliado boolean DEFAULT false)
 RETURNS TABLE(id uuid, descricao text, favorecido text, numero_documento text, data_referencia date, valor text, status text, ja_conciliado text, saldo text, delta_valor text, delta_dias integer, score integer, pre_marcado boolean, ambiguo boolean, indisponivel boolean, motivo_indisponivel text, transferencia_id uuid, contraparte_nome text, competencia date, vencimento date, pagamento date, vencido boolean, dias_atraso integer,
               conta_bancaria_id uuid, conta_nome text, outra_conta boolean, documento_casa text, exata boolean, origem text,
               parcela_id uuid, parcela_rotulo text, dias_uteis integer)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $cab$ || quote_literal(b);
END
$mig$;

REVOKE ALL ON FUNCTION public.fn_candidatos_conciliacao(uuid, uuid, integer, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_candidatos_conciliacao(uuid, uuid, integer, boolean) TO authenticated, service_role;
