-- PLANO-OUTRAS-RECEITAS-PEC-01 — conta global "Outras Receitas Pecuária" (pedido do Code 6, FILA 27/11 19:46; Gabriel aprovou em
-- conceito). Destino: o incentivo de abate (PROAPE e equivalentes) que o importador do abate (IMPORTAR-ABATE-LOTES-01) divide do
-- acerto. Hoje a pecuária não tem receita "outras": a "Outras Receitas" 3020 é administrativa e fica fora do DRE da pecuária.
--
-- O QUE ENTRA (1 linha, global, id FIXO para o importador apontar sem procurar por texto):
--   1035 · 1-Entradas · Receita Operacional › Receita Pecuária › Outras Receitas › "Outras Receitas Pecuária"
--          escopo pecuaria, compoe_dre, bloco_dre 'receita' (o mesmo do Arrendamento 1030); grupo_fluxo pelo gatilho do plano.
--
-- ⚠ A ORDEM É O VÃO 1035, como no PLANO-HEDGE-01: a regra PLANO-ORDEM-01 é centro a-z, e "Outras Receitas" cai entre Arrendamento
--   (1030) e Venda Ativos (1040). Nenhuma ordem existente muda (1110–1150 são literais da meta).
-- ⚠ O DRE da pecuária soma por bloco_dre + centro (fn_dre_pecuaria): a conta nova entra sem mexer em função nenhuma.
-- Nenhum lançamento muda: a conta nasce vazia.

DO $mig$
DECLARE n int; v_gf text;
BEGIN
  PERFORM 1 FROM financeiro_plano_contas
   WHERE cliente_id IS NULL AND escopo_negocio='pecuaria' AND ordem_exibicao=1030 AND subcentro='Receita de Arrendamento de Pasto';
  IF NOT FOUND THEN RAISE EXCEPTION 'vizinho 1030 nao confere'; END IF;
  PERFORM 1 FROM financeiro_plano_contas
   WHERE cliente_id IS NULL AND escopo_negocio='pecuaria' AND ordem_exibicao=1040 AND subcentro='Venda de Máquinas Pecuária';
  IF NOT FOUND THEN RAISE EXCEPTION 'vizinho 1040 nao confere'; END IF;

  SELECT count(*) INTO n FROM financeiro_plano_contas WHERE ordem_exibicao=1035;
  IF n <> 0 THEN RAISE EXCEPTION 'o vao 1035 nao esta livre (% ocupados)', n; END IF;
  SELECT count(*) INTO n FROM financeiro_plano_contas
   WHERE id='233f6353-f382-4b02-88ed-1e7e211627ed'
      OR (tipo_operacao='1-Entradas' AND macro_custo='Receita Operacional' AND grupo_custo='Receita Pecuária'
          AND centro_custo='Outras Receitas' AND subcentro='Outras Receitas Pecuária');
  IF n <> 0 THEN RAISE EXCEPTION 'a conta ja existe (% linhas)', n; END IF;

  INSERT INTO financeiro_plano_contas
    (id, cliente_id, tipo_operacao, macro_custo, grupo_custo, centro_custo, subcentro,
     escopo_negocio, ativo, ordem_exibicao, compoe_dre, bloco_dre)
  VALUES
    ('233f6353-f382-4b02-88ed-1e7e211627ed', NULL, '1-Entradas', 'Receita Operacional', 'Receita Pecuária', 'Outras Receitas',
     'Outras Receitas Pecuária', 'pecuaria', true, 1035, true, 'receita');
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 1 THEN RAISE EXCEPTION 'esperado 1 conta nova, veio %', n; END IF;

  SELECT grupo_fluxo INTO v_gf FROM financeiro_plano_contas WHERE id='233f6353-f382-4b02-88ed-1e7e211627ed';
  IF v_gf IS DISTINCT FROM 'Receitas operacionais' THEN RAISE EXCEPTION 'grupo_fluxo inesperado: %', v_gf; END IF;

  SELECT count(*) INTO n FROM financeiro_plano_contas
   WHERE cliente_id IS NULL AND escopo_negocio='pecuaria' AND tipo_operacao='1-Entradas' AND grupo_custo='Receita Pecuária'
     AND ordem_exibicao IN (1010,1020,1030,1040,1050,1055,1060,1070,1080,1090,1100,1110,1120,1130,1140,1150);
  IF n <> 16 THEN RAISE EXCEPTION 'ordens existentes mudaram: esperado 16, veio %', n; END IF;
END $mig$;