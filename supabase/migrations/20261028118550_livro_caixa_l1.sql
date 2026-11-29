-- LIVRO-CAIXA-RETOMADA-01 · F2a · L1 (Gabriel 24/11: D-FC1 a · D-L2 a · D-L3 · D-L4 a) — a ÚNICA somadora do Livro Caixa, SÓ LEITURA.
-- Base: `vw_fin_livro_caixa` (o lado por PARTE: entra/fora/confirmar + exceção, NO AR desde 114130). Regime de CAIXA: só realizado/conciliado,
-- pela `data_pagamento`. Nada aqui grava.
--   `fn_fiscal_livro_caixa_linhas(cliente, produtor, de, até)`: uma linha por PARTE da classificação, com o imóvel de gestão, o imóvel fiscal
--     (+ de onde veio), a natureza (receita/custeio/investimento/transferência), a conta, o participante (nome + CPF/CNPJ), o documento
--     (o nº da NF anexada, senão o nº do lançamento), entrada/saída NA PARTE DO PRODUTOR e o lado com o motivo.
--     Produtor × imóvel = `fiscal_fazenda_titulares` vigente na data; `registra = 'total'` (o sistema tem o movimento INTEIRO do imóvel)
--     multiplica pela participação; `'so_a_parte'` (os lançamentos já são só a parte dele) não multiplica (nunca dividir duas vezes — D-P5). Fazenda de outro produtor fica fora. Fazenda SEM produtor (Administrativo,
--     ou fazenda sem cadastro fiscal) entra com `imovel_origem = 'sem_imovel'` e é pendência — o imóvel principal (D-FC1 a) vem na F2b.
--   `fn_fiscal_livro_caixa_resumo(cliente, produtor, ano)`: soma SÓ pelas linhas acima — totais do lado "entra" (receita · custeio ·
--     investimento · resultado; com e sem os "sem imóvel"), os 12 meses, o "fora" e o "confirmar", e as PENDÊNCIAS (sem imóvel, confirmar,
--     participante sem CPF/CNPJ, sem participante, previsto/programado vencido, cadastro do produtor e dos imóveis — D-L2: a aba Pendências).
--   `fn_fiscal_obrigacao_ano(produtor, ano)`: receita bruta do ano (lado entra, natureza receita) × `fiscal_limites` (lcdpr_obrigatorio;
--     aviso_perto_pct) → {receita, limite, pct, obrigado, perto, norma}. Sem limite cadastrado no ano = obrigado nulo, com a frase.
-- SECURITY INVOKER (a RLS do tenant vale) + `tenant_ok` explícito (42501); REVOKE de PUBLIC/anon; EXECUTE para authenticated.
SET LOCAL lock_timeout = '2s';

CREATE OR REPLACE FUNCTION public.fn_fiscal_livro_caixa_linhas(p_cliente uuid, p_titular uuid, p_de date, p_ate date)
RETURNS TABLE (lancamento_id uuid, parte_ordem int, partes_total int, data_pagamento date, ano_mes text,
               fazenda_gestao_id uuid, imovel_fiscal_id uuid, imovel_origem text, participacao numeric, registra text,
               tipo_operacao text, natureza text, plano_conta_id uuid, subcentro text, conta_id uuid,
               participante_id uuid, participante_nome text, participante_documento text, documento text, descricao text,
               valor_parte numeric, valor_produtor numeric, entrada numeric, saida numeric,
               lado text, origem text, motivo text, excecao_id uuid)
LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path = public SET plan_cache_mode = force_custom_plan AS $f$
BEGIN
  IF NOT coalesce(public.tenant_ok(p_cliente), false) THEN
    RAISE EXCEPTION 'sem acesso a este registro' USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.fiscal_titulares t WHERE t.id = p_titular AND t.cliente_id = p_cliente) THEN
    RAISE EXCEPTION 'O produtor escolhido não é deste cliente.' USING ERRCODE = '22023';
  END IF;
  IF p_de IS NULL OR p_ate IS NULL OR p_ate < p_de THEN
    RAISE EXCEPTION 'Período inválido.' USING ERRCODE = '22023';
  END IF;
  RETURN QUERY
  WITH base AS (
    SELECT v.lancamento_id, v.parte_ordem, v.partes_total, v.data_pagamento, v.valor, v.plano_conta_id, v.subcentro, v.tipo_operacao,
           v.lado, v.origem, v.motivo, v.excecao_id,
           l.fazenda_id, l.conta_efetiva_id, l.favorecido_id, l.descricao, l.numero_documento
      FROM public.vw_fin_livro_caixa v
      JOIN public.financeiro_lancamentos_v2 l ON l.id = v.lancamento_id
     WHERE v.cliente_id = p_cliente
       AND v.status_transacao IN ('realizado', 'conciliado')
       AND v.data_pagamento BETWEEN p_de AND p_ate
  ), com_imovel AS (
    SELECT b.*,
           ft.fazenda_id AS imovel_id, ft.participacao AS part, ft.registra AS reg,
           EXISTS (SELECT 1 FROM public.fiscal_fazenda_titulares o
                    WHERE o.cliente_id = p_cliente AND o.fazenda_id = b.fazenda_id AND o.substituida_em IS NULL
                      AND o.vigencia_inicio <= b.data_pagamento AND (o.vigencia_fim IS NULL OR o.vigencia_fim >= b.data_pagamento)) AS tem_dono
      FROM base b
      LEFT JOIN LATERAL (
        SELECT f.fazenda_id, f.participacao, f.registra FROM public.fiscal_fazenda_titulares f
         WHERE f.titular_id = p_titular AND f.fazenda_id = b.fazenda_id AND f.substituida_em IS NULL
           AND f.vigencia_inicio <= b.data_pagamento AND (f.vigencia_fim IS NULL OR f.vigencia_fim >= b.data_pagamento)
         ORDER BY f.vigencia_inicio DESC LIMIT 1) ft ON true
  ), escopo AS (
    SELECT c.*,
           CASE WHEN c.imovel_id IS NOT NULL THEN 'fazenda' ELSE 'sem_imovel' END AS orig_imovel,
           round(c.valor * CASE WHEN c.imovel_id IS NOT NULL AND c.reg = 'total' THEN coalesce(c.part, 100) / 100 ELSE 1 END, 2) AS vp
      FROM com_imovel c
     WHERE c.imovel_id IS NOT NULL OR NOT c.tem_dono
  )
  SELECT e.lancamento_id, e.parte_ordem, e.partes_total, e.data_pagamento, to_char(e.data_pagamento, 'YYYY-MM'),
         e.fazenda_id, e.imovel_id, e.orig_imovel, e.part, e.reg,
         e.tipo_operacao,
         CASE WHEN e.tipo_operacao LIKE '1-%' THEN 'receita'
              WHEN e.tipo_operacao LIKE '2-%' AND pc.macro_custo ILIKE 'Investimento%' THEN 'investimento'
              WHEN e.tipo_operacao LIKE '2-%' THEN 'custeio'
              WHEN e.tipo_operacao LIKE '3-%' THEN 'transferencia'
              ELSE 'outro' END,
         e.plano_conta_id, e.subcentro, e.conta_efetiva_id,
         e.favorecido_id, fo.nome, nullif(btrim(coalesce(fo.cpf_cnpj, fo.documento, '')), ''),
         coalesce((SELECT d.numero FROM public.financeiro_lancamento_documentos d
                    WHERE d.lancamento_id = e.lancamento_id AND d.especie = 'nf' AND NOT coalesce(d.cancelado, false)
                      AND nullif(btrim(d.numero), '') IS NOT NULL
                    ORDER BY d.uploaded_em, d.id LIMIT 1), nullif(btrim(e.numero_documento), '')),
         e.descricao,
         e.valor, e.vp,
         CASE WHEN e.tipo_operacao LIKE '1-%' THEN e.vp ELSE 0 END,
         CASE WHEN e.tipo_operacao LIKE '1-%' THEN 0 ELSE e.vp END,
         e.lado, e.origem, e.motivo, e.excecao_id
    FROM escopo e
    LEFT JOIN public.financeiro_plano_contas pc ON pc.id = e.plano_conta_id
    LEFT JOIN public.financeiro_fornecedores fo ON fo.id = e.favorecido_id;
END $f$;

CREATE OR REPLACE FUNCTION public.fn_fiscal_obrigacao_ano(p_titular uuid, p_ano int)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path = public AS $f$
DECLARE v_cli uuid; v_receita numeric; v_lim record; v_perto numeric;
BEGIN
  SELECT t.cliente_id INTO v_cli FROM public.fiscal_titulares t WHERE t.id = p_titular;
  IF v_cli IS NULL OR NOT coalesce(public.tenant_ok(v_cli), false) THEN
    RAISE EXCEPTION 'sem acesso a este registro' USING ERRCODE = '42501';
  END IF;
  IF p_ano IS NULL OR p_ano < 2000 OR p_ano > 2100 THEN
    RAISE EXCEPTION 'Ano inválido.' USING ERRCODE = '22023';
  END IF;
  SELECT coalesce(sum(x.entrada), 0) INTO v_receita
    FROM public.fn_fiscal_livro_caixa_linhas(v_cli, p_titular, make_date(p_ano, 1, 1), make_date(p_ano, 12, 31)) x
   WHERE x.lado = 'entra' AND x.natureza = 'receita';
  SELECT l.valor, l.descricao, l.fonte INTO v_lim FROM public.fiscal_limites l
   WHERE l.ano = p_ano AND l.chave = 'lcdpr_obrigatorio' AND l.substituida_em IS NULL ORDER BY l.criado_em DESC LIMIT 1;
  SELECT l.valor INTO v_perto FROM public.fiscal_limites l
   WHERE l.ano <= p_ano AND l.chave = 'aviso_perto_pct' AND l.substituida_em IS NULL ORDER BY l.ano DESC, l.criado_em DESC LIMIT 1;
  IF v_lim.valor IS NULL THEN
    RETURN jsonb_build_object('ano', p_ano, 'receita', round(v_receita, 2), 'limite', NULL, 'pct', NULL, 'obrigado', NULL, 'perto', NULL,
             'frase', format('Sem limite do LCDPR cadastrado para %s: confirme com o contador.', p_ano));
  END IF;
  RETURN jsonb_build_object('ano', p_ano, 'receita', round(v_receita, 2), 'limite', v_lim.valor,
           'pct', round(100 * v_receita / nullif(v_lim.valor, 0), 1),
           'obrigado', v_receita > v_lim.valor,
           'perto', v_receita <= v_lim.valor AND v_perto IS NOT NULL AND v_receita >= v_lim.valor * (1 - v_perto / 100),
           'norma', v_lim.descricao, 'fonte', v_lim.fonte);
END $f$;

CREATE OR REPLACE FUNCTION public.fn_fiscal_livro_caixa_resumo(p_cliente uuid, p_titular uuid, p_ano int)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path = public SET plan_cache_mode = force_custom_plan AS $f$
DECLARE v_de date; v_ate date; v_ret jsonb; v_tit record; v_venc int;
BEGIN
  IF NOT coalesce(public.tenant_ok(p_cliente), false) THEN
    RAISE EXCEPTION 'sem acesso a este registro' USING ERRCODE = '42501';
  END IF;
  IF p_ano IS NULL OR p_ano < 2000 OR p_ano > 2100 THEN
    RAISE EXCEPTION 'Ano inválido.' USING ERRCODE = '22023';
  END IF;
  v_de := make_date(p_ano, 1, 1); v_ate := make_date(p_ano, 12, 31);
  SELECT t.* INTO v_tit FROM public.fiscal_titulares t WHERE t.id = p_titular AND t.cliente_id = p_cliente;
  IF v_tit.id IS NULL THEN
    RAISE EXCEPTION 'O produtor escolhido não é deste cliente.' USING ERRCODE = '22023';
  END IF;

  -- previsto/programado/agendado vencido no ano (até hoje) nos imóveis do produtor ou sem dono: o mês não fecha
  SELECT count(*) INTO v_venc FROM public.financeiro_lancamentos_v2 l
   WHERE l.cliente_id = p_cliente AND NOT coalesce(l.cancelado, false) AND coalesce(l.cenario, 'realizado') <> 'meta'
     AND l.status_transacao NOT IN ('realizado', 'conciliado')
     AND l.data_vencimento BETWEEN v_de AND least(v_ate, current_date - 1)
     AND (EXISTS (SELECT 1 FROM public.fiscal_fazenda_titulares f WHERE f.titular_id = p_titular AND f.fazenda_id = l.fazenda_id AND f.substituida_em IS NULL)
          OR NOT EXISTS (SELECT 1 FROM public.fiscal_fazenda_titulares o WHERE o.cliente_id = p_cliente AND o.fazenda_id = l.fazenda_id AND o.substituida_em IS NULL));

  WITH x AS (SELECT * FROM public.fn_fiscal_livro_caixa_linhas(p_cliente, p_titular, v_de, v_ate)),
  e AS (SELECT * FROM x WHERE lado = 'entra'),
  meses AS (SELECT to_char(make_date(p_ano, m, 1), 'YYYY-MM') am FROM generate_series(1, 12) m),
  imoveis AS (SELECT DISTINCT f.fazenda_id, z.nome, fc.nirf, fc.ie FROM public.fiscal_fazenda_titulares f
                JOIN public.fazendas z ON z.id = f.fazenda_id
                LEFT JOIN public.fazenda_cadastros fc ON fc.fazenda_id = f.fazenda_id
               WHERE f.titular_id = p_titular AND f.substituida_em IS NULL)
  SELECT jsonb_build_object(
    'ano', p_ano, 'produtor', jsonb_build_object('id', v_tit.id, 'nome', v_tit.nome),
    'totais', jsonb_build_object(
      'receita', round(coalesce((SELECT sum(entrada) FROM e WHERE natureza = 'receita'), 0), 2),
      'custeio', round(coalesce((SELECT sum(saida) FROM e WHERE natureza = 'custeio'), 0), 2),
      'investimento', round(coalesce((SELECT sum(saida) FROM e WHERE natureza = 'investimento'), 0), 2),
      'outras_saidas', round(coalesce((SELECT sum(saida) FROM e WHERE natureza NOT IN ('custeio', 'investimento')), 0), 2),
      'resultado', round(coalesce((SELECT sum(entrada) - sum(saida) FROM e), 0), 2),
      'no_imovel', jsonb_build_object(
        'receita', round(coalesce((SELECT sum(entrada) FROM e WHERE imovel_origem = 'fazenda'), 0), 2),
        'saidas', round(coalesce((SELECT sum(saida) FROM e WHERE imovel_origem = 'fazenda'), 0), 2)),
      'linhas', (SELECT count(*) FROM e)),
    'meses', (SELECT jsonb_agg(jsonb_build_object('ano_mes', m.am,
                'receita', round(coalesce((SELECT sum(entrada) FROM e WHERE e.ano_mes = m.am), 0), 2),
                'saidas', round(coalesce((SELECT sum(saida) FROM e WHERE e.ano_mes = m.am), 0), 2),
                'custeio', round(coalesce((SELECT sum(saida) FROM e WHERE e.ano_mes = m.am AND natureza = 'custeio'), 0), 2),
                'investimento', round(coalesce((SELECT sum(saida) FROM e WHERE e.ano_mes = m.am AND natureza = 'investimento'), 0), 2))
                ORDER BY m.am) FROM meses m),
    'fora', jsonb_build_object('linhas', (SELECT count(*) FROM x WHERE lado = 'fora'),
              'entradas', round(coalesce((SELECT sum(entrada) FROM x WHERE lado = 'fora'), 0), 2),
              'saidas', round(coalesce((SELECT sum(saida) FROM x WHERE lado = 'fora'), 0), 2)),
    'pendencias', jsonb_build_object(
      'sem_imovel', jsonb_build_object('linhas', (SELECT count(*) FROM e WHERE imovel_origem = 'sem_imovel'),
                      'entradas', round(coalesce((SELECT sum(entrada) FROM e WHERE imovel_origem = 'sem_imovel'), 0), 2),
                      'saidas', round(coalesce((SELECT sum(saida) FROM e WHERE imovel_origem = 'sem_imovel'), 0), 2)),
      'confirmar', jsonb_build_object('linhas', (SELECT count(*) FROM x WHERE lado = 'confirmar'),
                      'valor', round(coalesce((SELECT sum(entrada + saida) FROM x WHERE lado = 'confirmar'), 0), 2)),
      'participante_sem_documento', jsonb_build_object(
                      'linhas', (SELECT count(*) FROM e WHERE participante_id IS NOT NULL AND participante_documento IS NULL),
                      'participantes', (SELECT count(DISTINCT participante_id) FROM e WHERE participante_id IS NOT NULL AND participante_documento IS NULL),
                      'valor', round(coalesce((SELECT sum(entrada + saida) FROM e WHERE participante_id IS NOT NULL AND participante_documento IS NULL), 0), 2)),
      'sem_participante', (SELECT count(*) FROM e WHERE participante_id IS NULL AND natureza IN ('receita', 'custeio', 'investimento')),
      'vencidos_em_aberto', v_venc,
      'produtor_sem_endereco', (nullif(btrim(coalesce(v_tit.endereco, '')), '') IS NULL OR nullif(btrim(coalesce(v_tit.cod_municipio_ibge, '')), '') IS NULL),
      'imoveis_sem_nirf', coalesce((SELECT jsonb_agg(jsonb_build_object('fazenda_id', i.fazenda_id, 'nome', i.nome) ORDER BY i.nome)
                                      FROM imoveis i WHERE nullif(btrim(coalesce(i.nirf, '')), '') IS NULL), '[]'::jsonb),
      'imoveis_sem_ie', coalesce((SELECT jsonb_agg(jsonb_build_object('fazenda_id', i.fazenda_id, 'nome', i.nome) ORDER BY i.nome)
                                    FROM imoveis i WHERE nullif(btrim(coalesce(i.ie, '')), '') IS NULL), '[]'::jsonb)),
    'obrigacao', public.fn_fiscal_obrigacao_ano(p_titular, p_ano))
  INTO v_ret;
  RETURN v_ret;
END $f$;

REVOKE ALL ON FUNCTION public.fn_fiscal_livro_caixa_linhas(uuid, uuid, date, date) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.fn_fiscal_livro_caixa_resumo(uuid, uuid, int) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.fn_fiscal_obrigacao_ano(uuid, int) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_fiscal_livro_caixa_linhas(uuid, uuid, date, date) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.fn_fiscal_livro_caixa_resumo(uuid, uuid, int) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.fn_fiscal_obrigacao_ano(uuid, int) TO authenticated, service_role;
