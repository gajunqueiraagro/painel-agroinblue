-- FAZENDA-FISCAL-GERENCIAL-01 · L2 (Code 2, 04/12) — o Livro Caixa e o LCDPR leem a FAZENDA FISCAL do lançamento.
-- Regra (Chat 03/12 10:35 + L1 113850 do Code 1): a fazenda fiscal é a da NOTA (nota_fiscal.fazenda_fiscal_id, pela IE do destinatário);
-- sem nota, a escolha à mão (financeiro_lancamento_fazenda_nota); sem as duas, a gerencial (lancamento.fazenda_id) — D1, igual a
-- fn_fazenda_fiscal_do_lancamento. A gerencial NÃO muda: o livro só passa a pôr a linha no IMÓVEL da fiscal.
-- Fonte única: _fn_fazenda_fiscal_dos_lancamentos é a MESMA regra de _fn_nota_fiscal_do_lancamento, em conjunto (uma leitura por cliente,
-- MATERIALIZED nas três funções: por linha, a view com RLS custava 10 s / 433 lançamentos — ver o comentário do fn_lcdpr_dados).
-- SECURITY INVOKER: a RLS vale (quem lê é o usuário). Nada é gravado: só leitura.
-- Muda: fn_fiscal_livro_caixa_linhas (o imóvel), fn_fiscal_livro_caixa_resumo (os vencidos em aberto do produtor), fn_lcdpr_dados (o imóvel
-- do Q100 e a parte dos condôminos). A coluna fazenda_gestao_id do livro segue a GERENCIAL.

CREATE OR REPLACE FUNCTION public._fn_fazenda_fiscal_dos_lancamentos(p_cliente uuid)
 RETURNS TABLE(lancamento_id uuid, fazenda_id uuid, fonte text)
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'public'
AS $function$
  SELECT coalesce(n.lancamento_id, m.lancamento_id),
         CASE WHEN n.lancamento_id IS NOT NULL THEN n.fazenda_fiscal_id ELSE m.fazenda_id END,
         CASE WHEN n.lancamento_id IS NOT NULL THEN 'nota' ELSE 'lancamento' END
    FROM (SELECT DISTINCT ON (d.lancamento_id) d.lancamento_id, nf.fazenda_fiscal_id
            FROM public.vw_lancamento_documentos d
            JOIN public.nota_fiscal nf ON nf.cliente_id = d.cliente_id AND nf.chave_acesso = d.chave_acesso
           WHERE d.cliente_id = p_cliente AND d.cancelado IS NOT TRUE AND nullif(d.chave_acesso, '') IS NOT NULL
           ORDER BY d.lancamento_id, nf.nota_cent DESC NULLS LAST, nf.id) n
    FULL JOIN (SELECT x.lancamento_id, x.fazenda_id FROM public.financeiro_lancamento_fazenda_nota x WHERE x.cliente_id = p_cliente) m
      ON m.lancamento_id = n.lancamento_id
$function$;

REVOKE ALL ON FUNCTION public._fn_fazenda_fiscal_dos_lancamentos(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public._fn_fazenda_fiscal_dos_lancamentos(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.fn_fiscal_livro_caixa_linhas(p_cliente uuid, p_titular uuid, p_de date, p_ate date)
 RETURNS TABLE(lancamento_id uuid, parte_ordem integer, partes_total integer, data_pagamento date, ano_mes text, fazenda_gestao_id uuid, imovel_fiscal_id uuid, imovel_origem text, participacao numeric, registra text, tipo_operacao text, natureza text, plano_conta_id uuid, subcentro text, conta_id uuid, participante_id uuid, participante_nome text, participante_documento text, documento text, descricao text, valor_parte numeric, valor_produtor numeric, entrada numeric, saida numeric, lado text, origem text, motivo text, excecao_id uuid)
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
 SET plan_cache_mode TO 'force_custom_plan'
AS $function$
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
  WITH fis AS MATERIALIZED (
    SELECT q.lancamento_id, q.fazenda_id FROM public._fn_fazenda_fiscal_dos_lancamentos(p_cliente) q
  ), base AS (
    SELECT v.lancamento_id, v.parte_ordem, v.partes_total, v.data_pagamento, v.valor, v.plano_conta_id, v.subcentro, v.tipo_operacao,
           v.lado, v.origem, v.motivo, v.excecao_id,
           l.fazenda_id, coalesce(fis.fazenda_id, l.fazenda_id) AS fazenda_fiscal,
           l.conta_efetiva_id, l.favorecido_id, l.descricao, l.numero_documento
      FROM public.vw_fin_livro_caixa v
      JOIN public.financeiro_lancamentos_v2 l ON l.id = v.lancamento_id
      LEFT JOIN fis ON fis.lancamento_id = l.id
     WHERE v.cliente_id = p_cliente
       AND v.status_transacao IN ('realizado', 'conciliado')
       AND v.data_pagamento BETWEEN p_de AND p_ate
  ), com_imovel AS (
    SELECT b.*,
           ft.fazenda_id AS imovel_id, ft.participacao AS part, ft.registra AS reg,
           EXISTS (SELECT 1 FROM public.fiscal_fazenda_titulares o
                    WHERE o.cliente_id = p_cliente AND o.fazenda_id = b.fazenda_fiscal AND o.substituida_em IS NULL
                      AND o.vigencia_inicio <= b.data_pagamento AND (o.vigencia_fim IS NULL OR o.vigencia_fim >= b.data_pagamento)) AS tem_dono
      FROM base b
      LEFT JOIN LATERAL (
        SELECT f.fazenda_id, f.participacao, f.registra FROM public.fiscal_fazenda_titulares f
         WHERE f.titular_id = p_titular AND f.fazenda_id = b.fazenda_fiscal AND f.substituida_em IS NULL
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
END $function$;

CREATE OR REPLACE FUNCTION public.fn_fiscal_livro_caixa_resumo(p_cliente uuid, p_titular uuid, p_ano integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
 SET plan_cache_mode TO 'force_custom_plan'
AS $function$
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

  -- previsto/programado/agendado vencido no ano (até hoje) nos imóveis do produtor ou sem dono: o mês não fecha (L2: o imóvel da fazenda FISCAL)
  WITH fis AS MATERIALIZED (SELECT q.lancamento_id, q.fazenda_id FROM public._fn_fazenda_fiscal_dos_lancamentos(p_cliente) q)
  SELECT count(*) INTO v_venc
    FROM (SELECT coalesce(fis.fazenda_id, l.fazenda_id) AS faz
            FROM public.financeiro_lancamentos_v2 l
            LEFT JOIN fis ON fis.lancamento_id = l.id
           WHERE l.cliente_id = p_cliente AND NOT coalesce(l.cancelado, false) AND coalesce(l.cenario, 'realizado') <> 'meta'
             AND l.status_transacao NOT IN ('realizado', 'conciliado')
             AND l.data_vencimento BETWEEN v_de AND least(v_ate, current_date - 1)) l
   WHERE (EXISTS (SELECT 1 FROM public.fiscal_fazenda_titulares f WHERE f.titular_id = p_titular AND f.fazenda_id = l.faz AND f.substituida_em IS NULL)
          OR NOT EXISTS (SELECT 1 FROM public.fiscal_fazenda_titulares o WHERE o.cliente_id = p_cliente AND o.fazenda_id = l.faz AND o.substituida_em IS NULL));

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
END $function$;

CREATE OR REPLACE FUNCTION public.fn_lcdpr_dados(p_titular uuid, p_ano integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
DECLARE
  t   public.fiscal_titulares%ROWTYPE;
  ini date;
  fim date;
  r   jsonb;
BEGIN
  IF p_ano IS NULL OR p_ano < 2000 OR p_ano > 2100 THEN
    RAISE EXCEPTION 'LCDPR: ano inválido (%)', p_ano USING ERRCODE = '22023';
  END IF;
  SELECT * INTO t FROM public.fiscal_titulares WHERE id = p_titular;
  -- sem acesso, a RLS esconde o titular: "não existe" e "não é seu" dão a MESMA resposta (42501), sem dizer se ele existe
  IF t.id IS NULL OR NOT public.tenant_ok(t.cliente_id) THEN
    RAISE EXCEPTION 'LCDPR: titular não encontrado ou sem acesso' USING ERRCODE = '42501';
  END IF;
  ini := make_date(p_ano, 1, 1);
  fim := make_date(p_ano, 12, 31);

  WITH vin AS (
    SELECT ft.id AS vinculo_id, ft.fazenda_id, ft.participacao, ft.condicao, ft.registra, f.nome,
           greatest(coalesce(ft.vigencia_inicio, ini), ini) AS de, least(coalesce(ft.vigencia_fim, fim), fim) AS ate,
           lpad((row_number() OVER (ORDER BY f.nome, ft.vigencia_inicio NULLS FIRST, ft.id))::text, 3, '0') AS cod
      FROM public.fiscal_fazenda_titulares ft
      JOIN public.fazendas f ON f.id = ft.fazenda_id
     WHERE ft.titular_id = t.id AND ft.cliente_id = t.cliente_id AND ft.substituida_em IS NULL
       AND coalesce(ft.vigencia_inicio, ini) <= fim AND coalesce(ft.vigencia_fim, fim) >= ini
  ),
  -- L2 (FAZENDA-FISCAL, 04/12): o imóvel do Q100 é o da fazenda FISCAL (nota > escolha à mão > gerencial), lida 1× por cliente
  fis AS MATERIALIZED (
    SELECT q.lancamento_id, q.fazenda_id FROM public._fn_fazenda_fiscal_dos_lancamentos(t.cliente_id) q
  ),
  -- 114610 (Gabriel 02/12 07:01, "como o mercado faz"): CARTÃO e PERMUTA pela conta 999 (numerário em trânsito / conta de transição).
  --   · cartão (conta efetiva tipo 'cartao'): a compra entra na DATA DA COMPRA (data_competencia; sem ela, a do pagamento) — o ano é o da
  --     compra; a fatura é transferência (lado 'fora' pela regra da conta): nunca em dobro.
  --   · permuta (conta efetiva tipo 'permuta'): os lados que o livro deixa fora por "sem movimento de caixa" entram pela regra da CONTA
  --     (entra/confirmar/fora), na data do lançamento; a transferência que fecha a permuta segue fora. Uma exceção manual vale sempre.
  --   · 999 não vai ao 0050 (como o 000); 000 segue só para lançamento sem conta.
  base AS (
    SELECT x.lancamento_id, x.parte_ordem, x.tipo_operacao, x.valor,
           CASE WHEN ce.tipo_conta = 'permuta' AND x.origem = 'sem_caixa' THEN x.lado_da_conta ELSE x.lado END AS lado,
           CASE WHEN ce.tipo_conta = 'cartao' THEN coalesce(l.data_competencia, x.data_pagamento) ELSE x.data_pagamento END AS data,
           coalesce(ce.tipo_conta IN ('cartao', 'permuta'), false) AS em_transito,
           coalesce(fis.fazenda_id, l.fazenda_id) AS fazenda_id, l.descricao, l.numero_documento, l.conta_efetiva_id, l.favorecido_id
      FROM public.vw_fin_livro_caixa x
      JOIN public.financeiro_lancamentos_v2 l ON l.id = x.lancamento_id
      LEFT JOIN public.financeiro_contas_bancarias ce ON ce.id = l.conta_efetiva_id
      LEFT JOIN fis ON fis.lancamento_id = l.id
     WHERE x.cliente_id = t.cliente_id AND x.valor <> 0
       AND (x.data_pagamento BETWEEN ini AND fim OR l.data_competencia BETWEEN ini AND fim)   -- o cartão paga noutro ano: o ano é o da data abaixo
  ),
  lc AS (
    SELECT b.lancamento_id, b.parte_ordem, b.lado, b.data, b.tipo_operacao,
           round(b.valor * 100)::bigint AS cent, b.fazenda_id, b.descricao, b.numero_documento, b.conta_efetiva_id, b.em_transito,
           nullif(regexp_replace(coalesce(fo.cpf_cnpj, ''), '\D', '', 'g'), '') AS id_partic,
           v.cod, v.registra
      FROM base b
      JOIN vin v ON v.fazenda_id = b.fazenda_id AND b.data BETWEEN v.de AND v.ate
      LEFT JOIN public.financeiro_fornecedores fo ON fo.id = b.favorecido_id
     WHERE b.data BETWEEN ini AND fim AND b.lado IN ('entra', 'confirmar')
  ),
  parte AS (
    SELECT lc.*,
           CASE WHEN lc.registra = 'so_a_parte' THEN lc.cent
                ELSE public._fn_lcdpr_parte(lc.cent, g.ids, g.ps, t.id) END AS parte_cent
      FROM lc
      CROSS JOIN LATERAL (
        SELECT array_agg(o.titular_id ORDER BY o.titular_id) AS ids, array_agg(o.participacao ORDER BY o.titular_id) AS ps
          FROM public.fiscal_fazenda_titulares o
         WHERE o.fazenda_id = lc.fazenda_id AND o.substituida_em IS NULL AND o.registra = 'total'
           AND coalesce(o.vigencia_inicio, '1900-01-01'::date) <= lc.data AND coalesce(o.vigencia_fim, '9999-12-31'::date) >= lc.data
      ) g
  ),
  -- o código de compensação: o banco ligado à conta; sem ele (o caso de TODAS as contas no proto, 01/12), o banco pelo NOME, a mesma
  -- regra da conciliação (nome curto ou nome do banco iguais). Cartão e permuta NÃO entram no 0050: vão pela 999 (114610).
  contas AS (
    SELECT cb.id, lpad((row_number() OVER (ORDER BY coalesce(br.codigo_banco, ''), cb.nome_conta, cb.id))::text, 3, '0') AS cod,
           coalesce(br.codigo_banco, '') AS banco, coalesce(br.nome_curto, br.nome_banco, cb.banco, '') AS nome_banco,
           coalesce(cb.agencia, '') AS agencia, coalesce(cb.numero_conta, '') || coalesce(cb.conta_digito, '') AS numero,
           cb.tipo_conta
      FROM public.financeiro_contas_bancarias cb
      LEFT JOIN LATERAL (
        SELECT b.codigo_banco, b.nome_curto, b.nome_banco
          FROM public.bancos_referencia b
         WHERE b.id = cb.banco_referencia_id
            OR (cb.banco_referencia_id IS NULL AND b.ativo
                AND (lower(b.nome_curto) = lower(btrim(cb.banco)) OR lower(b.nome_banco) = lower(btrim(cb.banco))))
         ORDER BY (b.id = cb.banco_referencia_id) DESC, b.ordem_exibicao NULLS LAST, b.id
         LIMIT 1
      ) br ON true
     WHERE cb.id IN (SELECT DISTINCT p.conta_efetiva_id FROM parte p WHERE p.lado = 'entra' AND NOT p.em_transito AND p.conta_efetiva_id IS NOT NULL)
  ),
  -- os documentos do CLIENTE, lidos uma vez (MATERIALIZED): ligada direto aos lançamentos, a view (com a RLS) era refeita por linha —
  -- 433 lançamentos = 10,2 s; assim, 16 ms (medido no ensaio, 01/12)
  docs_do_cliente AS MATERIALIZED (
    SELECT d.lancamento_id, d.especie, d.numero, d.uploaded_em
      FROM public.vw_lancamento_documentos d
     WHERE d.cliente_id = t.cliente_id AND d.cancelado IS NOT TRUE
  ),
  docs AS (
    SELECT p.lancamento_id,
           min(CASE WHEN d.especie IN ('nf', 'nf_complementar', 'nf_principal', 'nf_produtor', 'npr') THEN 1
                    WHEN d.especie = 'recibo' THEN 3 WHEN d.especie = 'contrato' THEN 4 WHEN d.especie = 'holerite' THEN 5 ELSE 6 END) AS tipo,
           (array_agg(d.numero ORDER BY CASE WHEN d.especie LIKE 'nf%' OR d.especie = 'npr' THEN 0 ELSE 1 END, d.uploaded_em)
              FILTER (WHERE nullif(btrim(d.numero), '') IS NOT NULL))[1] AS numero
      FROM (SELECT DISTINCT lancamento_id FROM parte WHERE lado = 'entra') p
      JOIN docs_do_cliente d ON d.lancamento_id = p.lancamento_id
     GROUP BY p.lancamento_id
  )
  SELECT jsonb_build_object(
    'dados', jsonb_build_object(
      'produtor', jsonb_build_object('cpf', t.documento, 'nome', t.nome, 'situacaoInicio', 0, 'situacaoEspecial', 0, 'dataSituacaoEspecial', null),
      'periodo', jsonb_build_object('inicio', ini, 'fim', fim),
      'formaApuracao', 1,
      'endereco', jsonb_build_object('logradouro', t.endereco, 'numero', t.numero, 'complemento', null, 'bairro', t.bairro, 'uf', t.uf,
                                     'codMunIbge', t.cod_municipio_ibge, 'cep', t.cep, 'telefone', null, 'email', t.email_fiscal),
      'imoveis', coalesce((
        SELECT jsonb_agg(jsonb_build_object(
                 'cod', v.cod, 'cib', fc.nirf,
                 'caepf', (SELECT c.caepf FROM public.fiscal_caepf c WHERE c.titular_id = t.id AND c.fazenda_id = v.fazenda_id
                              AND c.substituida_em IS NULL ORDER BY c.criado_em DESC LIMIT 1),
                 'ie', coalesce((SELECT i.ie FROM public.fiscal_titular_ies i WHERE i.titular_id = t.id AND i.fazenda_id = v.fazenda_id
                                    AND i.ativo IS NOT FALSE ORDER BY i.updated_at DESC NULLS LAST LIMIT 1), fc.ie),
                 'nome', v.nome,
                 'endereco', jsonb_build_object('logradouro', fc.endereco, 'numero', fc.numero, 'complemento', null, 'bairro', fc.bairro,
                                                'uf', fc.estado, 'codMunIbge', fc.cod_municipio_ibge, 'cep', fc.cep),
                 'tipoExploracao', CASE v.condicao WHEN 'proprietario' THEN CASE WHEN v.participacao >= 100 THEN 1 ELSE 2 END
                                                   WHEN 'condomino' THEN 2 WHEN 'arrendatario' THEN 3 WHEN 'parceiro' THEN 4
                                                   WHEN 'comodatario' THEN 5 ELSE 6 END,
                 'participacao', v.participacao,
                 'vigencia', jsonb_build_object('de', v.de, 'ate', v.ate),
                 'contrapartes', coalesce((
                   SELECT jsonb_agg(cp.j ORDER BY cp.ord, cp.nome)
                     FROM (
                       SELECT 1 AS ord, ot.nome, jsonb_build_object('tipo', CASE WHEN o.condicao = 'parceiro' THEN 3 ELSE 1 END,
                                'documento', ot.documento, 'nome', ot.nome, 'percentual', o.participacao) AS j
                         FROM public.fiscal_fazenda_titulares o
                         JOIN public.fiscal_titulares ot ON ot.id = o.titular_id
                        WHERE o.fazenda_id = v.fazenda_id AND o.titular_id <> t.id AND o.substituida_em IS NULL
                          AND coalesce(o.vigencia_inicio, ini) <= v.ate AND coalesce(o.vigencia_fim, fim) >= v.de
                       UNION ALL
                       SELECT 2, ct.nome, jsonb_build_object('tipo', CASE c.tipo WHEN 'arrendador' THEN 2 WHEN 'parceiro' THEN 3
                                                                         WHEN 'comodante' THEN 4 ELSE 5 END,
                                'documento', ct.documento, 'nome', ct.nome, 'percentual', c.percentual)
                         FROM public.fiscal_fazenda_contrapartes c
                         JOIN public.fiscal_titulares ct ON ct.id = c.contraparte_id
                        WHERE c.fazenda_id = v.fazenda_id AND c.titular_id = t.id AND c.substituida_em IS NULL
                          AND coalesce(c.vigencia_inicio, ini) <= v.ate AND coalesce(c.vigencia_fim, fim) >= v.de
                     ) cp), '[]'::jsonb)
               ) ORDER BY v.cod)
          FROM vin v
          LEFT JOIN public.fazenda_cadastros fc ON fc.fazenda_id = v.fazenda_id
      ), '[]'::jsonb),
      'contas', coalesce((SELECT jsonb_agg(jsonb_build_object('cod', c.cod, 'banco', c.banco, 'nomeBanco', c.nome_banco,
                                                              'agencia', c.agencia, 'numero', c.numero, 'tipoConta', c.tipo_conta)
                                     ORDER BY c.cod) FROM contas c), '[]'::jsonb),
      'lancamentos', coalesce((
        SELECT jsonb_agg(jsonb_build_object(
                 'data', p.data, 'codImovel', p.cod, 'codConta', CASE WHEN p.em_transito THEN '999' ELSE coalesce(c.cod, '000') END,
                 'numDoc', coalesce(nullif(btrim(p.numero_documento), ''), d.numero), 'tipoDoc', coalesce(d.tipo, 6),
                 'hist', p.descricao, 'idPartic', p.id_partic,
                 'tipoLanc', CASE WHEN p.tipo_operacao LIKE '1-%' THEN 1 ELSE 2 END,
                 'entradaCent', CASE WHEN p.tipo_operacao LIKE '1-%' THEN p.parte_cent ELSE 0 END,
                 'saidaCent', CASE WHEN p.tipo_operacao LIKE '1-%' THEN 0 ELSE p.parte_cent END,
                 'lancamentoId', p.lancamento_id
               ) ORDER BY p.data, p.lancamento_id, p.parte_ordem)
          FROM parte p
          LEFT JOIN contas c ON c.id = p.conta_efetiva_id
          LEFT JOIN docs d ON d.lancamento_id = p.lancamento_id
         WHERE p.lado = 'entra' AND p.parte_cent <> 0
      ), '[]'::jsonb),
      'contador', (SELECT jsonb_build_object('nome', k.nome, 'cpfCnpj', k.documento, 'crc', k.crc, 'email', k.email, 'fone', k.fone)
                     FROM public.fiscal_contador k WHERE k.cliente_id = t.cliente_id AND k.substituida_em IS NULL
                    ORDER BY k.criado_em DESC LIMIT 1)
    ),
    'pendencias', jsonb_build_object(
      'confirmar', coalesce((
        SELECT jsonb_agg(jsonb_build_object('lancamentoId', p.lancamento_id, 'data', p.data, 'codImovel', p.cod,
                                            'valorCent', p.parte_cent, 'hist', p.descricao) ORDER BY p.data, p.lancamento_id)
          FROM parte p WHERE p.lado = 'confirmar'), '[]'::jsonb)
    )
  ) INTO r;
  RETURN r;
END
$function$;
