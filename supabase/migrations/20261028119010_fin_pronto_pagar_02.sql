-- FIN-PRONTO-PAGAR-02 — "PREVISTO NUNCA É VERDE" + o DOCUMENTO entra no pronto para pagar (Gabriel 27/11 10:41, regra final 28/11 06:50,
-- decisões 07:59/08:02, mock v2 aprovado 08:25). UMA regra no banco; Lançamentos, Aprovar (V3) e a CPR leem dela.
--
-- A REGRA (o ponto da coluna Forma):
--   · sem ponto: não é saída a pagar (entrada, já paga, sem caixa) — e a COMPRA NO CARTÃO DE CRÉDITO (D2a: quem paga é a fatura);
--   · CINZA  'previsao': previsto, qualquer forma — nunca verde;
--   · VERDE: programado/agendado com o MEIO pronto (boleto no Bol, chave/dados no Pix/TED, nada a fazer no débito/dinheiro) E o
--            DOCUMENTO que a conta pede (`_fn_documento_pedido`: nota · recibo · holerite · guia · nota ou guia · nada) — ou "Sem NF"
--            marcado à mão (quem + motivo; D2c);
--   · VERMELHO: falta algo e vence em até 2 dias (ou venceu) — D4;
--   · ÂMBAR: falta algo, com mais de 2 dias.
-- O código diz o que falta: o do meio (`falta_boleto`, `falta_chave`, …), o do documento (`falta_nota`, `falta_recibo`, …) ou os dois
-- juntos por "+" ("falta_boleto+falta_nota"). Começa com "falta" sempre que falta algo (o filtro "Faltando" segue pelo prefixo).
--
-- O QUE ENTRA:
--   1. `financeiro_lancamentos_v2`: sem_nf_em · sem_nf_por · sem_nf_motivo (nulas; só a RPC do item 8 grava; a auditoria da tabela
--      registra). Nenhum gatilho olha estas colunas (editado_manual e a foto da aprovação conferidos).
--   2. A espécie "guia" no anexo do lançamento (CHECK alargado; nada muda nos anexos existentes); o gravador e o editor do anexo
--      (`fin_documento_registrar`/`_editar`, patch guardado pelo md5 vivo) passam a aceitá-la.
--   3. `_fn_pronto_para_pagar` (patch guardado pelo md5 vivo 983ccc2c…): cartão de crédito → sem ponto; previsto → 'previsao'.
--   4. NOVA `_fn_pronto_documento(lançamento, pedido)`: a conferência do documento que morava DENTRO da V3 (118600), copiada (docs,
--      folha, boleto), + a marca "Sem NF".
--   5. NOVA `_fn_pronto_final(meio, lançamento, subcentro, doc. do fornecedor)`: junta o meio e o documento num código.
--   6. NOVA `_fn_pronto_cor(código, vencimento)`: cinza · verde · âmbar · vermelho ("hoje" = o dia de Brasília).
--   7. `fn_fin_v2_lista_pagina` (patch guardado pelo md5 vivo 68a98aa2…): o código final + `pronto_cor` por linha; "Prontos" = sem
--      falta E não previsto; o resumo ganha previsao/previsao_valor.
--      `fn_aprovacao_lista_v3` (patch guardado pelo md5 vivo a3219578…): o `pronto` sai da mesma regra (o CASE local sai) e a cor vai
--      em `pagamento.cor`.
--   8. NOVA `fn_pronto_para_pagar_estado(ids)` (a CPR): código + cor + forma; NOVA `fn_lancamento_sem_nf(...)` (marcar/desmarcar, com
--      prévia; motivo obrigatório para marcar). A `fn_pronto_para_pagar_dos` fica (sem chamador depois do código; o banco é do arquiteto).

SET LOCAL lock_timeout = '2s';

DO $guarda$
BEGIN
  IF md5(pg_get_functiondef('public._fn_pronto_para_pagar(text,text,boolean,text,jsonb,boolean,text,text,text,text)'::regprocedure))
     <> '983ccc2c4bcb3df4d0146b5f28f22caa' THEN RAISE EXCEPTION '_fn_pronto_para_pagar mudou desde a FASE 0'; END IF;
  IF md5(pg_get_functiondef('public.fn_fin_v2_lista_pagina(uuid,jsonb,jsonb,integer,integer)'::regprocedure))
     <> '68a98aa208697e44b395de325a9c5135' THEN RAISE EXCEPTION 'fn_fin_v2_lista_pagina mudou desde a FASE 0'; END IF;
  IF md5(pg_get_functiondef('public.fn_aprovacao_lista_v3(uuid,date,date)'::regprocedure))
     <> 'a3219578c782ce501a642c3c801dc7de' THEN RAISE EXCEPTION 'fn_aprovacao_lista_v3 mudou desde a FASE 0'; END IF;
END $guarda$;

-- 1. a marca "Sem NF"
ALTER TABLE public.financeiro_lancamentos_v2
  ADD COLUMN sem_nf_em timestamptz,
  ADD COLUMN sem_nf_por uuid,
  ADD COLUMN sem_nf_motivo text;
COMMENT ON COLUMN public.financeiro_lancamentos_v2.sem_nf_em IS
  'FIN-PRONTO-PAGAR-02: "Sem NF" marcado à mão (conta como documento ok no pronto para pagar). Só pela fn_lancamento_sem_nf.';

-- 2. a espécie "guia"
ALTER TABLE public.financeiro_lancamento_documentos DROP CONSTRAINT fin_lanc_doc_especie_chk,
  ADD CONSTRAINT fin_lanc_doc_especie_chk CHECK (especie = ANY (ARRAY['nf'::text, 'boleto'::text, 'recibo'::text, 'comprovante'::text,
    'outro'::text, 'contrato'::text, 'acordo'::text, 'documento_bem'::text, 'guia'::text]));

-- 2b. o gravador e o editor do anexo aceitam a "guia" (cada um tem a sua lista; patch guardado pelo md5 vivo)
DO $p2b$
DECLARE d text; v_old text := '(''nf'',''boleto'',''recibo'',''comprovante'',''outro'')';
  v_new text := '(''nf'',''boleto'',''recibo'',''comprovante'',''outro'',''guia'')';
BEGIN
  d := pg_get_functiondef('public.fin_documento_registrar(uuid,uuid,jsonb)'::regprocedure);
  IF md5(d) <> 'c1f4c42acd105aa025010d7c1bca30df' THEN RAISE EXCEPTION 'fin_documento_registrar mudou'; END IF;
  IF (length(d) - length(replace(d, v_old, ''))) / length(v_old) <> 1 THEN RAISE EXCEPTION 'lista do registrar nao casa 1x'; END IF;
  EXECUTE replace(d, v_old, v_new);
  d := pg_get_functiondef('public.fin_documento_editar(uuid,uuid,integer,jsonb)'::regprocedure);
  IF md5(d) <> '53c71a77f8290efeb3797cadd23721be' THEN RAISE EXCEPTION 'fin_documento_editar mudou'; END IF;
  IF (length(d) - length(replace(d, v_old, ''))) / length(v_old) <> 1 THEN RAISE EXCEPTION 'lista do editar nao casa 1x'; END IF;
  EXECUTE replace(d, v_old, v_new);
END $p2b$;

-- 3. a regra do meio: cartão de crédito sem ponto; previsto = 'previsao'
DO $p3$
DECLARE d text; v_old text := E'    when not public._fn_pronto_para_pagar_se_aplica(p_tipo, p_status, p_sem_caixa) then null\n';
BEGIN
  d := pg_get_functiondef('public._fn_pronto_para_pagar(text,text,boolean,text,jsonb,boolean,text,text,text,text)'::regprocedure);
  IF (length(d) - length(replace(d, v_old, ''))) / length(v_old) <> 1 THEN RAISE EXCEPTION 'ancora do item 3 nao casa 1x'; END IF;
  d := replace(d, v_old, v_old
    || E'    when p_forma ~* ''cart'' and p_forma ~* ''cr[eé]d'' then null\n'
    || E'    when lower(coalesce(p_status, '''')) = ''previsto'' then ''previsao''\n');
  EXECUTE d;
END $p3$;

-- 4. o documento (copiado da V3 118600: docs · folha · boleto) + "Sem NF"
CREATE FUNCTION public._fn_pronto_documento(p_lancamento uuid, p_pedido text)
RETURNS text LANGUAGE plpgsql STABLE SET search_path TO 'public' AS $f$
DECLARE
  tem_nf boolean; tem_recibo boolean; tem_guia boolean; tem_holerite boolean; tem_guia_folha boolean; tem_bol boolean;
BEGIN
  IF p_pedido IS NULL OR p_pedido = 'nada' THEN RETURN NULL; END IF;
  IF EXISTS (SELECT 1 FROM financeiro_lancamentos_v2 x WHERE x.id = p_lancamento AND x.sem_nf_em IS NOT NULL) THEN RETURN NULL; END IF;
  -- as espécies vivas do lançamento: as MESMAS três fontes da `vw_lancamento_documentos` (anexo próprio · anexo ligado · documento da OC
  -- pela parte viva), lidas direto pelos índices — pela view, a página da NJ ia de ~350 ms a ~1,9 s (medido no ensaio). A folha da view
  -- não conta aqui (vira 'holerite'/'outro'); ela entra pela `folha_documentos` logo abaixo, como na V3. `cancelado`/`cancelada` são NOT NULL.
  SELECT coalesce(bool_or(x.especie in ('nf', 'nf_principal', 'nf_complementar', 'nf_produtor')), false),
         coalesce(bool_or(x.especie in ('recibo', 'comprovante')), false),
         coalesce(bool_or(x.especie = 'guia'), false)
    INTO tem_nf, tem_recibo, tem_guia
    FROM (SELECT d.especie FROM financeiro_lancamento_documentos d WHERE d.lancamento_id = p_lancamento AND d.cancelado = false
          UNION ALL
          SELECT d.especie FROM financeiro_documento_vinculos v
            JOIN financeiro_lancamento_documentos d ON d.id = v.documento_id AND d.cliente_id = v.cliente_id
           WHERE v.lancamento_id = p_lancamento AND d.cancelado = false
          UNION ALL
          SELECT od.especie FROM zoo_operacao_partes pt
            JOIN zoo_operacao_documentos od ON od.operacao_id = pt.operacao_id
            JOIN zoo_operacoes_comerciais oo ON oo.id = od.operacao_id
           WHERE pt.financeiro_lancamento_id = p_lancamento AND pt.cancelada = false AND od.cancelado = false) x;
  SELECT coalesce(bool_or(fd.especie in ('holerite', 'recibo_13', 'recibo_ferias', 'rescisao')), false),
         coalesce(bool_or(fd.especie in ('guia_inss', 'guia_fgts')), false)
    INTO tem_holerite, tem_guia_folha
    FROM folha_documentos fd WHERE fd.lancamento_id = p_lancamento AND fd.cancelado_em IS NULL;
  IF p_pedido IN ('guia', 'nota_ou_guia') THEN tem_bol := public._fn_tem_boleto(p_lancamento); END IF;
  RETURN CASE
    WHEN p_pedido = 'nota' AND NOT tem_nf THEN 'falta_nota'
    WHEN p_pedido = 'recibo' AND NOT (tem_recibo OR tem_nf) THEN 'falta_recibo'
    WHEN p_pedido = 'holerite' AND NOT (tem_holerite OR tem_recibo OR tem_guia_folha OR tem_guia) THEN 'falta_holerite'
    WHEN p_pedido = 'guia' AND NOT (tem_bol OR tem_guia_folha OR tem_nf OR tem_guia) THEN 'falta_guia'
    WHEN p_pedido = 'nota_ou_guia' AND NOT (tem_bol OR tem_nf OR tem_guia) THEN 'falta_nota_ou_guia'
    ELSE NULL END;
END $f$;

-- 5. o código final (o meio + o documento)
-- `p_completo = false` (o recorte inteiro da lista): quem já falta o MEIO já está em "Faltando" — o documento só entra na frase, e a
-- frase só se monta para as linhas da página (item 7a). Conferir o documento das ~1.500 em aberto da NJ levava a página a ~1,25 s.
CREATE FUNCTION public._fn_pronto_final(p_pag text, p_lancamento uuid, p_subcentro text, p_doc_fornecedor text, p_completo boolean DEFAULT true)
RETURNS text LANGUAGE plpgsql STABLE SET search_path TO 'public' AS $f$
DECLARE v_pedido text; v_doc text; v_pag text := p_pag;
BEGIN
  IF p_pag IS NULL OR p_pag = 'previsao' THEN RETURN p_pag; END IF;
  v_pedido := public._fn_documento_pedido(p_subcentro, p_doc_fornecedor);
  -- a guia é o documento E o meio (a regra da V3): sem o boleto/guia, o que falta é a guia
  IF v_pag = 'falta_boleto' AND v_pedido = 'guia' THEN RETURN 'falta_guia'; END IF;
  IF v_pag LIKE 'falta%' AND NOT p_completo THEN RETURN v_pag; END IF;
  v_doc := public._fn_pronto_documento(p_lancamento, v_pedido);
  IF v_pag LIKE 'falta%' AND v_doc IS NOT NULL THEN RETURN v_pag || '+' || v_doc; END IF;
  IF v_pag LIKE 'falta%' THEN RETURN v_pag; END IF;
  RETURN coalesce(v_doc, v_pag);
END $f$;

-- 6. a cor
CREATE FUNCTION public._fn_pronto_cor(p_codigo text, p_vencimento date)
RETURNS text LANGUAGE sql STABLE SET search_path TO 'public' AS $f$
  select case
    when p_codigo is null then null
    when p_codigo = 'previsao' then 'cinza'
    when p_codigo like 'falta%' then
      case when p_vencimento is not null and p_vencimento <= (now() at time zone 'America/Sao_Paulo')::date + 2 then 'vermelho' else 'ambar' end
    else 'verde' end
$f$;

-- 7a. a lista de Lançamentos
DO $p7a$
DECLARE d text; n int;
  a1 text := '(select public._fn_pronto_para_pagar(l.tipo_operacao, l.status_transacao, (l.sem_movimentacao_caixa is true),';
  a2 text := E'                       ppf.pix_chave, ppf.banco, ppf.agencia, ppf.conta)\n                from (select 1) u left join public.financeiro_fornecedores ppf on ppf.id = l.favorecido_id) end as pp_codigo,';
  a3 text := '''pronto_pagar'', g.pp_codigo,';
  a4 text := 'count(*) filter (where m.pp_codigo not like ''falta%'')';
  a5 text := 'sum(abs(m.valor)) filter (where m.pp_codigo not like ''falta%'')';
  a6 text := E'        ''faltando_valor'', round(coalesce(sum(abs(m.valor)) filter (where m.pp_codigo like ''falta%''), 0), 2))\n';
  a7 text := 'coalesce((m.pp_codigo like ''falta%'') = (v_pp = ''faltando''), false)';
BEGIN
  d := pg_get_functiondef('public.fn_fin_v2_lista_pagina(uuid,jsonb,jsonb,integer,integer)'::regprocedure);
  n := (length(d) - length(replace(d, a1, ''))) / length(a1); IF n <> 1 THEN RAISE EXCEPTION 'a1 casa %x', n; END IF;
  n := (length(d) - length(replace(d, a2, ''))) / length(a2); IF n <> 1 THEN RAISE EXCEPTION 'a2 casa %x', n; END IF;
  n := (length(d) - length(replace(d, a3, ''))) / length(a3); IF n <> 1 THEN RAISE EXCEPTION 'a3 casa %x', n; END IF;
  n := (length(d) - length(replace(d, a4, ''))) / length(a4); IF n <> 1 THEN RAISE EXCEPTION 'a4 casa %x', n; END IF;
  n := (length(d) - length(replace(d, a5, ''))) / length(a5); IF n <> 1 THEN RAISE EXCEPTION 'a5 casa %x', n; END IF;
  n := (length(d) - length(replace(d, a6, ''))) / length(a6); IF n <> 1 THEN RAISE EXCEPTION 'a6 casa %x', n; END IF;
  n := (length(d) - length(replace(d, a7, ''))) / length(a7); IF n <> 4 THEN RAISE EXCEPTION 'a7 casa %x (esperado 4)', n; END IF;
  d := replace(d, a1, '(select public._fn_pronto_final(public._fn_pronto_para_pagar(l.tipo_operacao, l.status_transacao, (l.sem_movimentacao_caixa is true),');
  d := replace(d, a2, E'                       ppf.pix_chave, ppf.banco, ppf.agencia, ppf.conta), l.id, l.subcentro, ppf.cpf_cnpj, false)\n                from (select 1) u left join public.financeiro_fornecedores ppf on ppf.id = l.favorecido_id) end as pp_codigo,');
  -- a página: quem falta o MEIO ganha a frase inteira (o documento junto: "falta_boleto+falta_nota"). Só os 5 códigos do meio: o código
  -- de documento ('falta_nota'…) e o 'falta_guia' já são a frase toda (remontá-los dava "falta_nota+falta_nota" — pego no ensaio D)
  d := replace(d, a3, '''pronto_pagar'', case when g.pp_codigo in (''falta_boleto'', ''falta_chave'', ''falta_dados_bancarios'', ''falta_forma'', ''falta_outro'') then public._fn_pronto_final(g.pp_codigo, l.id, l.subcentro, '
    || '(select fo.cpf_cnpj from public.financeiro_fornecedores fo where fo.id = l.favorecido_id)) else g.pp_codigo end, '
    || '''pronto_cor'', public._fn_pronto_cor(g.pp_codigo, l.data_vencimento),');
  d := replace(d, a4, 'count(*) filter (where m.pp_codigo not like ''falta%'' and m.pp_codigo <> ''previsao'')');
  d := replace(d, a5, 'sum(abs(m.valor)) filter (where m.pp_codigo not like ''falta%'' and m.pp_codigo <> ''previsao'')');
  d := replace(d, a6, E'        ''faltando_valor'', round(coalesce(sum(abs(m.valor)) filter (where m.pp_codigo like ''falta%''), 0), 2),\n'
    || E'        ''previsao'',       count(*) filter (where m.pp_codigo = ''previsao''),\n'
    || E'        ''previsao_valor'', round(coalesce(sum(abs(m.valor)) filter (where m.pp_codigo = ''previsao''), 0), 2))\n');
  d := replace(d, a7, 'coalesce(case when v_pp = ''faltando'' then m.pp_codigo like ''falta%'' else m.pp_codigo not like ''falta%'' and m.pp_codigo <> ''previsao'' end, false)');
  EXECUTE d;
END $p7a$;

-- 7b. a Aprovar (V3): o CASE local do documento sai; o pronto e a cor vêm da mesma regra
DO $p7b$
DECLARE d text; i int; j int; n int;
  ini text := 'case when c.pag is null then null';
  fim text := 'else ''pronto'' end,';
  b2 text := '''boleto_anexado'', c.tem_bol, ''emitente_nf_doc'', c.nf_emit))';
  b3 text := E'    from calc c\n    left join financeiro_aprovacoes a';
BEGIN
  d := pg_get_functiondef('public.fn_aprovacao_lista_v3(uuid,date,date)'::regprocedure);
  n := (length(d) - length(replace(d, ini, ''))) / length(ini); IF n <> 1 THEN RAISE EXCEPTION 'ini casa %x', n; END IF;
  n := (length(d) - length(replace(d, fim, ''))) / length(fim); IF n <> 1 THEN RAISE EXCEPTION 'fim casa %x', n; END IF;
  n := (length(d) - length(replace(d, b2, ''))) / length(b2); IF n <> 1 THEN RAISE EXCEPTION 'b2 casa %x', n; END IF;
  n := (length(d) - length(replace(d, b3, ''))) / length(b3); IF n <> 1 THEN RAISE EXCEPTION 'b3 casa %x', n; END IF;
  i := strpos(d, ini); j := strpos(d, fim);
  IF j < i THEN RAISE EXCEPTION 'fim antes do ini'; END IF;
  d := substr(d, 1, i - 1)
    || 'case when c.fin is null then null when c.fin = ''previsao'' then ''previsao'' when c.fin like ''falta%'' then c.fin else ''pronto'' end,'
    || substr(d, j + length(fim));
  d := replace(d, b2, '''boleto_anexado'', c.tem_bol, ''emitente_nf_doc'', c.nf_emit, ''cor'', public._fn_pronto_cor(c.fin, c.data_vencimento)))');
  d := replace(d, b3, E'    from (select c0.*, public._fn_pronto_final(c0.pag, c0.id, c0.sub, c0.fdoc) as fin from calc c0) c\n    left join financeiro_aprovacoes a');
  EXECUTE d;
END $p7b$;

-- 8a. a CPR: código + cor + forma dos ids (a mesma regra)
CREATE FUNCTION public.fn_pronto_para_pagar_estado(p_ids uuid[])
RETURNS TABLE(lancamento_id uuid, pronto_pagar text, pronto_cor text, forma_efetiva text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
begin
  if p_ids is null or cardinality(p_ids) = 0 then return; end if;
  if cardinality(p_ids) > 5000 then
    raise exception 'Pronto para pagar: no máximo 5.000 lançamentos por pedido.' using errcode = '22023';
  end if;
  if exists (select 1 from public.financeiro_lancamentos_v2 l where l.id = any(p_ids) and not public.tenant_ok(l.cliente_id)) then
    raise exception 'Pronto para pagar: sem acesso a um dos lançamentos.' using errcode = '42501';
  end if;
  return query
  select x.id, x.cod, public._fn_pronto_cor(x.cod, x.data_vencimento), x.forma_ef
    from (select l.id, l.data_vencimento,
                 public._fn_forma_efetiva_pagamento(l.forma_pagamento, f.tipo_recebimento) as forma_ef,
                 public._fn_pronto_final(
                   public._fn_pronto_para_pagar(l.tipo_operacao, l.status_transacao, (l.sem_movimentacao_caixa is true),
                     public._fn_forma_efetiva_pagamento(l.forma_pagamento, f.tipo_recebimento), l.dados_pagamento,
                     public._fn_tem_boleto(l.id), f.pix_chave, f.banco, f.agencia, f.conta),
                   l.id, l.subcentro, f.cpf_cnpj) as cod
            from public.financeiro_lancamentos_v2 l
            left join public.financeiro_fornecedores f on f.id = l.favorecido_id
           where l.id = any(p_ids)) x;
end $f$;

-- 8b. marcar / desmarcar "Sem NF" (prévia por padrão; motivo obrigatório para marcar)
CREATE FUNCTION public.fn_lancamento_sem_nf(p_lancamento uuid, p_marcar boolean, p_motivo text DEFAULT NULL, p_simular boolean DEFAULT true)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
declare
  l public.financeiro_lancamentos_v2;
  v_motivo text := nullif(btrim(coalesce(p_motivo, '')), '');
  v_antes jsonb; v_depois jsonb;
begin
  if p_lancamento is null or p_marcar is null then raise exception 'Sem NF: informe o lançamento e o que fazer.' using errcode = '22023'; end if;
  select * into l from public.financeiro_lancamentos_v2 where id = p_lancamento;
  if not found then raise exception 'Sem NF: lançamento não encontrado.' using errcode = 'P0002'; end if;
  if not public.tenant_ok(l.cliente_id) then raise exception 'Sem NF: sem acesso a este lançamento.' using errcode = '42501'; end if;
  if l.cancelado is true then raise exception 'Sem NF: o lançamento está cancelado.' using errcode = '22023'; end if;
  if coalesce(l.tipo_operacao, '') not like '2%' then raise exception 'Sem NF: só vale para saída.' using errcode = '22023'; end if;
  if p_marcar and (v_motivo is null or length(v_motivo) < 3) then
    raise exception 'Sem NF: escreva o motivo (ao menos 3 letras).' using errcode = '22023';
  end if;
  if p_marcar and length(v_motivo) > 200 then raise exception 'Sem NF: motivo com no máximo 200 letras.' using errcode = '22023'; end if;
  v_antes := jsonb_build_object('sem_nf_em', l.sem_nf_em, 'sem_nf_por', l.sem_nf_por, 'sem_nf_motivo', l.sem_nf_motivo);
  if p_marcar and l.sem_nf_em is not null and l.sem_nf_motivo is not distinct from v_motivo
     or not p_marcar and l.sem_nf_em is null then
    return jsonb_build_object('ok', true, 'mudou', false, 'simulado', p_simular, 'antes', v_antes, 'depois', v_antes);
  end if;
  v_depois := case when p_marcar
    then jsonb_build_object('sem_nf_em', now(), 'sem_nf_por', auth.uid(), 'sem_nf_motivo', v_motivo)
    else jsonb_build_object('sem_nf_em', null, 'sem_nf_por', null, 'sem_nf_motivo', null) end;
  if not p_simular then
    update public.financeiro_lancamentos_v2
       set sem_nf_em = case when p_marcar then now() end,
           sem_nf_por = case when p_marcar then auth.uid() end,
           sem_nf_motivo = case when p_marcar then v_motivo end
     where id = p_lancamento;
  end if;
  return jsonb_build_object('ok', true, 'mudou', true, 'simulado', p_simular, 'antes', v_antes, 'depois', v_depois);
end $f$;

-- nascem fechadas: as internas sem EXECUTE para PUBLIC/anon; as RPCs só para authenticated (com tenant_ok no corpo)
REVOKE ALL ON FUNCTION public._fn_pronto_documento(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public._fn_pronto_final(text, uuid, text, text, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public._fn_pronto_cor(text, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public._fn_pronto_documento(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public._fn_pronto_final(text, uuid, text, text, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public._fn_pronto_cor(text, date) TO authenticated;
REVOKE ALL ON FUNCTION public.fn_pronto_para_pagar_estado(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_pronto_para_pagar_estado(uuid[]) TO authenticated;
REVOKE ALL ON FUNCTION public.fn_lancamento_sem_nf(uuid, boolean, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_lancamento_sem_nf(uuid, boolean, text, boolean) TO authenticated;