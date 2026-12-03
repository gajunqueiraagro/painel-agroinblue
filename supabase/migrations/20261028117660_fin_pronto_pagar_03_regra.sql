-- FIN-PRONTO-PAGAR-03 (decisões do Gabriel 01/12 17:28; Chat 20:30) — a REGRA do "pronto para pagar" (uma só, a do banco: a lista, a CPR,
-- a Aprovar V3 e — pela `fn_pronto_para_pagar_estado` — o Resumo do lançamento). Sem dado de cliente; nenhuma assinatura muda.
--   G2 (SIM): a GUIA anexada (espécie 'guia' no lançamento, ligada ou da OC; ou guia INSS/FGTS da folha) é o DOCUMENTO E o MEIO: o meio que
--      faltava (chave, dados, boleto, forma) vira 'pronto_guia' e nenhum documento é pedido (nem NF, nem holerite).
--   G3 (NÃO ao "cadastrar CPF"): fornecedor SEM CPF/CNPJ no cadastro não cai mais em "pede nota": pede um COMPROVANTE da despesa — NF ou recibo,
--      qualquer um vale ('comprovante' → 'falta_nota_ou_recibo', "falta nota ou recibo"). CNPJ (14) segue pedindo NF; CPF (11) recibo ou NF.
-- Códigos NOVOS: 'pronto_guia' (meio) e 'falta_nota_ou_recibo' (documento) — a lib da tela (`prontoParaPagar.ts`) já os conhece no mesmo pacote;
-- ⚠ a tela publicada ANTES do lote (código desconhecido = a linha fica sem ponto, nunca o código cru).
set lock_timeout = '2s';

do $$
begin
  if to_regprocedure('public._fn_tem_guia(uuid)') is not null then raise exception 'FIN-PRONTO-PAGAR-03: _fn_tem_guia já existe: refazer.'; end if;
  if md5(pg_get_functiondef('public._fn_documento_pedido(text, text)'::regprocedure)) <> '334029d545417b553f020eb59ba66f94'
     or md5(pg_get_functiondef('public._fn_pronto_documento(uuid, text)'::regprocedure)) <> '97d32e18c2a390683679161c1a359626'
     or md5(pg_get_functiondef('public._fn_pronto_final(text, uuid, text, text, boolean)'::regprocedure)) <> '0c2063d2ee05b662c404bed476008627' then
    raise exception 'FIN-PRONTO-PAGAR-03: a regra de hoje não é a lida (118450/119010): conferir.';
  end if;
end $$;

-- G2: há guia viva no lançamento? (as MESMAS fontes do `_fn_pronto_documento`, pelos índices)
create function public._fn_tem_guia(p_lancamento uuid) returns boolean
language sql stable set search_path = public as $$
  select exists (select 1 from financeiro_lancamento_documentos d where d.lancamento_id = p_lancamento and d.cancelado = false and d.especie = 'guia')
      or exists (select 1 from financeiro_documento_vinculos v join financeiro_lancamento_documentos d on d.id = v.documento_id and d.cliente_id = v.cliente_id
                  where v.lancamento_id = p_lancamento and d.cancelado = false and d.especie = 'guia')
      or exists (select 1 from zoo_operacao_partes pt join zoo_operacao_documentos od on od.operacao_id = pt.operacao_id
                  where pt.financeiro_lancamento_id = p_lancamento and pt.cancelada = false and od.cancelado = false and od.especie = 'guia')
      or exists (select 1 from folha_documentos fd where fd.lancamento_id = p_lancamento and fd.cancelado_em is null and fd.especie in ('guia_inss', 'guia_fgts'))
$$;
revoke all on function public._fn_tem_guia(uuid) from public, anon;
grant execute on function public._fn_tem_guia(uuid) to authenticated;

-- G3: o pedido pelo cadastro — 14 dígitos = NF; 11 = recibo; SEM documento = comprovante (NF ou recibo). As linhas de cima não mudam.
create or replace function public._fn_documento_pedido(p_subcentro text, p_doc_fornecedor text)
 returns text
 language sql
 immutable
 set search_path to 'public'
as $function$
  select case
    when p_subcentro ~* '^(Dividendos |Pr[oó][- ]?labore)' then 'nada'
    when p_subcentro ~* '^(Amortização Financiamento|Juros de Financiamento|Consórcio a contemplar|Entrada de Financiamento)' then 'nada'
    when p_subcentro ~* '^(Transferência entre Contas Bancárias|Transferência de Gado entre Fazendas|Despesas Financeiras )' then 'nada'
    when p_subcentro ~* '^(Salários e Encargos |Rescisões e Acertos )' then 'holerite'
    when p_subcentro ~* '^(Seguro e Impostos Veículos|Seguro Impostos Máquinas|Seguro, Impostos de Máquinas)' then 'nota_ou_guia'
    when p_subcentro ~* '^(CSLL|IRPJ|ITR|Taxas Patrimoniais|Taxas e Impostos |ICMS a Repassar |Impostos e Despesas de )' then 'guia'
    when length(regexp_replace(coalesce(p_doc_fornecedor, ''), '\D', '', 'g')) = 11 then 'recibo'
    when length(regexp_replace(coalesce(p_doc_fornecedor, ''), '\D', '', 'g')) = 14 then 'nota'
    else 'comprovante' end
$function$;

-- G2 + G3 no documento: a guia vale por qualquer documento pedido; o comprovante aceita NF ou recibo
create or replace function public._fn_pronto_documento(p_lancamento uuid, p_pedido text)
 returns text
 language plpgsql
 stable
 set search_path to 'public'
as $function$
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
  -- G2 (FIN-PRONTO-PAGAR-03): a guia anexada É o documento, qualquer que seja o pedido
  IF tem_guia OR tem_guia_folha THEN RETURN NULL; END IF;
  IF p_pedido IN ('guia', 'nota_ou_guia') THEN tem_bol := public._fn_tem_boleto(p_lancamento); END IF;
  RETURN CASE
    WHEN p_pedido = 'nota' AND NOT tem_nf THEN 'falta_nota'
    WHEN p_pedido = 'recibo' AND NOT (tem_recibo OR tem_nf) THEN 'falta_recibo'
    WHEN p_pedido = 'comprovante' AND NOT (tem_recibo OR tem_nf) THEN 'falta_nota_ou_recibo'
    WHEN p_pedido = 'holerite' AND NOT (tem_holerite OR tem_recibo) THEN 'falta_holerite'
    WHEN p_pedido = 'guia' AND NOT (tem_bol OR tem_nf) THEN 'falta_guia'
    WHEN p_pedido = 'nota_ou_guia' AND NOT (tem_bol OR tem_nf) THEN 'falta_nota_ou_guia'
    ELSE NULL END;
END $function$;

-- G2 no meio: a guia anexada paga — o meio que faltava vira 'pronto_guia' (antes de olhar o documento)
create or replace function public._fn_pronto_final(p_pag text, p_lancamento uuid, p_subcentro text, p_doc_fornecedor text, p_completo boolean default true)
 returns text
 language plpgsql
 stable
 set search_path to 'public'
as $function$
DECLARE v_pedido text; v_doc text; v_pag text := p_pag;
BEGIN
  IF p_pag IS NULL OR p_pag = 'previsao' THEN RETURN p_pag; END IF;
  -- G2 (FIN-PRONTO-PAGAR-03): com a guia anexada, o meio está resolvido (ela tem o código de barras) e o documento também
  IF v_pag LIKE 'falta%' AND public._fn_tem_guia(p_lancamento) THEN RETURN 'pronto_guia'; END IF;
  v_pedido := public._fn_documento_pedido(p_subcentro, p_doc_fornecedor);
  -- a guia é o documento E o meio (a regra da V3): sem o boleto/guia, o que falta é a guia
  IF v_pag = 'falta_boleto' AND v_pedido = 'guia' THEN RETURN 'falta_guia'; END IF;
  IF v_pag LIKE 'falta%' AND NOT p_completo THEN RETURN v_pag; END IF;
  v_doc := public._fn_pronto_documento(p_lancamento, v_pedido);
  IF v_pag LIKE 'falta%' AND v_doc IS NOT NULL THEN RETURN v_pag || '+' || v_doc; END IF;
  IF v_pag LIKE 'falta%' THEN RETURN v_pag; END IF;
  RETURN coalesce(v_doc, v_pag);
END $function$;
