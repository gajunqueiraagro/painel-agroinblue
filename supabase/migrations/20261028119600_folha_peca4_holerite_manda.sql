-- FOLHA-01-BASE · peça 4 "HOLERITE MANDA" (Gabriel 03/12 08:31, Chat 09:12; caso NJ: 18 salários previstos com o PDF inteiro do contador
-- anexado à mão e nunca lido). O gravador dos recibos (fn_folha_recibos_aplicar, 118380…119450) JÁ troca o valor pelo líquido do recibo,
-- passa previsto → programado e grava a página de cada pessoa no lançamento dela; o Desfazer já existe. Este lote só acrescenta:
--   (1) o SELO: o salário que o recibo confirma leva a marca do mês 'holerite' (valor_do_mes_origem, já aceita no CHECK; o Propagar da
--       recorrência pula as marcadas); o Desfazer devolve a marca de antes;
--   (2) SÓ A PÁGINA NO LANÇAMENTO: com `p_documento.substitui_url` (o PDF inteiro que já estava anexado nos lançamentos), esse anexo sai
--       do lançamento casado (cancelado com motivo "substituído pela página do recibo · <via>", nunca apagado); a prévia diz quem perde o
--       anexo (`tira_anexo`); o Desfazer o devolve;
--   (3) O DOCUMENTO DO MÊS: com `p_documento.arquivo_mes`, o PDF inteiro fica na folha do mês (folha_documentos com folha_id, sem
--       funcionário); a porta sobe o arquivo no caminho devolvido; o Desfazer o cancela (a mesma trilha da via).
-- Patch das duas funções guardado pelo md5 da definição viva (lida 03/12); cada âncora casa UMA vez e se confere depois do replace.
SET LOCAL lock_timeout = '2s';

DO $do$
DECLARE d text; n text;
  MD5_APLICAR constant text := 'eaae0cac380e4ae79df24779f4f09b90';
BEGIN
  d := pg_get_functiondef('public.fn_folha_recibos_aplicar(uuid, uuid, jsonb, jsonb, boolean)'::regprocedure);
  IF md5(d) <> MD5_APLICAR THEN RAISE EXCEPTION 'fn_folha_recibos_aplicar mudou desde a leitura (md5 %): nada aplicado', md5(d); END IF;
  n := d;
  -- 0. a variável da folha do mês
  IF (length(n) - length(replace(n, $a$v_docs jsonb := '[]';$a$, ''))) / length($a$v_docs jsonb := '[]';$a$) <> 1 THEN RAISE EXCEPTION 'âncora 0'; END IF;
  n := replace(n, $a$v_docs jsonb := '[]';$a$, $b$v_docs jsonb := '[]'; v_fo uuid;$b$);
  -- 1. a prévia diz quem perde o PDF inteiro
  IF (length(n) - length(replace(n, $a$'acao', i->>'acao', 'status', l.status_transacao,$a$, ''))) / length($a$'acao', i->>'acao', 'status', l.status_transacao,$a$) <> 1 THEN RAISE EXCEPTION 'âncora 1'; END IF;
  n := replace(n, $a$'acao', i->>'acao', 'status', l.status_transacao,$a$,
    $b$'acao', i->>'acao', 'status', l.status_transacao,
      'tira_anexo', nullif(p_documento->>'substitui_url', '') is not null and exists (select 1 from financeiro_lancamento_documentos fd
                     where fd.cliente_id = p_cliente and fd.lancamento_id = l.id and not fd.cancelado and fd.url = p_documento->>'substitui_url'),$b$);
  -- 2. o selo 'holerite' no salário que o recibo confirma (o update do casar)
  IF (length(n) - length(replace(n, $a$status_transacao = case when status_transacao = 'previsto' then 'programado' else status_transacao end, updated_by = auth.uid()
       where id = v_lanc and (valor <> round((i->'item'->>'valor')::numeric, 2) or (v_data is not null and data_vencimento is distinct from v_data)
              or status_transacao = 'previsto');$a$, ''))) <> length($a$status_transacao = case when status_transacao = 'previsto' then 'programado' else status_transacao end, updated_by = auth.uid()
       where id = v_lanc and (valor <> round((i->'item'->>'valor')::numeric, 2) or (v_data is not null and data_vencimento is distinct from v_data)
              or status_transacao = 'previsto');$a$) THEN RAISE EXCEPTION 'âncora 2'; END IF;
  n := replace(n, $a$status_transacao = case when status_transacao = 'previsto' then 'programado' else status_transacao end, updated_by = auth.uid()
       where id = v_lanc and (valor <> round((i->'item'->>'valor')::numeric, 2) or (v_data is not null and data_vencimento is distinct from v_data)
              or status_transacao = 'previsto');$a$,
    $b$status_transacao = case when status_transacao = 'previsto' then 'programado' else status_transacao end,
             -- FOLHA peça 4 (1): o selo "pelo holerite" (a marca do mês; o Propagar pula)
             valor_do_mes_origem = 'holerite', valor_do_mes_em = now(), updated_by = auth.uid()
       where id = v_lanc and (valor <> round((i->'item'->>'valor')::numeric, 2) or (v_data is not null and data_vencimento is distinct from v_data)
              or status_transacao = 'previsto' or valor_do_mes_origem is distinct from 'holerite');$b$);
  -- 3. o PDF inteiro anexado à mão sai do lançamento casado (fica só a página dele)
  IF (length(n) - length(replace(n, $a$returning id into v_doc;$a$, ''))) / length($a$returning id into v_doc;$a$) <> 1 THEN RAISE EXCEPTION 'âncora 3'; END IF;
  n := replace(n, $a$returning id into v_doc;$a$,
    $b$returning id into v_doc;
      -- FOLHA peça 4 (2): o PDF inteiro do contador que estava anexado neste lançamento sai dele (cancelado com motivo, nunca apagado)
      if nullif(p_documento->>'substitui_url', '') is not null then
        update financeiro_lancamento_documentos set cancelado = true, cancelado_em = now(), cancelado_por = auth.uid(),
               cancelado_motivo = 'substituído pela página do recibo · ' || v_via
         where cliente_id = p_cliente and lancamento_id = v_lanc and not cancelado and url = p_documento->>'substitui_url';
      end if;$b$);
  -- 4. o documento do mês (o PDF inteiro na folha do mês)
  IF (length(n) - length(replace(n, $a$  return jsonb_build_object('ok', true, 'simulado', false, 'completar', v_completar,$a$, ''))) / length($a$  return jsonb_build_object('ok', true, 'simulado', false, 'completar', v_completar,$a$) <> 1 THEN RAISE EXCEPTION 'âncora 4'; END IF;
  n := replace(n, $a$  return jsonb_build_object('ok', true, 'simulado', false, 'completar', v_completar,$a$,
    $b$  -- FOLHA peça 4 (3): o PDF INTEIRO vira o documento do MÊS da folha (sem funcionário); a porta sobe o arquivo no caminho devolvido
  if jsonb_typeof(p_documento->'arquivo_mes') = 'object' then
    select f.id into v_fo from folha_folhas f where f.cliente_id = p_cliente and f.competencia = v_comp and f.tipo = v_tipo and f.cancelado_em is null;
    if v_fo is not null then
      v_path := p_cliente::text || '/' || v_md5 || '.pdf';
      insert into folha_documentos (cliente_id, folha_id, especie, nome, storage_path, tipo, tamanho_bytes, md5, entrada_arquivo_id, enviado_por)
      values (p_cliente, v_fo, v_especie, coalesce(nullif(btrim(p_documento->>'nome'), ''), 'folha-' || v_comp || '.pdf'), v_path, 'application/pdf',
              nullif(p_documento->'arquivo_mes'->>'tamanho', '')::bigint, v_md5, p_entrada, auth.uid())
      returning id into v_doc;
      perform _fn_folha_trilha(p_cliente, 'folha_documentos', v_doc, 'registrar', null,
        jsonb_build_object('especie', v_especie, 'folha_id', v_fo, 'documento_md5', v_md5, 'documento_nome', p_documento->>'nome', 'documento_mes', true), null);
      v_docs := v_docs || jsonb_build_object('documento_id', v_doc, 'bucket', 'folha-documentos', 'storage_path', v_path, 'documento_mes', true);
    end if;
  end if;
  return jsonb_build_object('ok', true, 'simulado', false, 'completar', v_completar,$b$);
  IF position($x$valor_do_mes_origem = 'holerite', valor_do_mes_em = now()$x$ in n) = 0 OR position($x$'tira_anexo'$x$ in n) = 0
     OR position($x$'documento_mes', true);$x$ in n) = 0 OR position($x$substituído pela página do recibo$x$ in n) = 0 THEN
    RAISE EXCEPTION 'aplicar: uma âncora não entrou (nada aplicado)';
  END IF;
  EXECUTE n;
END $do$;

DO $do$
DECLARE d text; n text;
  MD5_DESFAZER constant text := '47a7a1e64e1cc32512c06b3664a4a6de';
BEGIN
  d := pg_get_functiondef('public.fn_folha_recibos_desfazer(uuid, text, text, boolean)'::regprocedure);
  IF md5(d) <> MD5_DESFAZER THEN RAISE EXCEPTION 'fn_folha_recibos_desfazer mudou desde a leitura (md5 %): nada aplicado', md5(d); END IF;
  n := d;
  -- 1. a marca do mês de antes volta junto com o valor
  IF (length(n) - length(replace(n, $a$a.dados_anteriores ? 'observacao' tem_obs, a.dados_anteriores->>'observacao' obs_antes$a$, ''))) / length($a$a.dados_anteriores ? 'observacao' tem_obs, a.dados_anteriores->>'observacao' obs_antes$a$) <> 1 THEN RAISE EXCEPTION 'âncora d1'; END IF;
  n := replace(n, $a$a.dados_anteriores ? 'observacao' tem_obs, a.dados_anteriores->>'observacao' obs_antes$a$,
    $b$a.dados_anteriores ? 'observacao' tem_obs, a.dados_anteriores->>'observacao' obs_antes,
                  a.dados_anteriores ? 'valor_do_mes_origem' tem_vdm, a.dados_anteriores->>'valor_do_mes_origem' vdm_antes,
                  (a.dados_anteriores->>'valor_do_mes_em')::timestamptz vdm_em_antes$b$);
  IF (length(n) - length(replace(n, $a$observacao = case when r.tem_obs then r.obs_antes else observacao end, updated_by = auth.uid()$a$, ''))) / length($a$observacao = case when r.tem_obs then r.obs_antes else observacao end, updated_by = auth.uid()$a$) <> 1 THEN RAISE EXCEPTION 'âncora d2'; END IF;
  n := replace(n, $a$observacao = case when r.tem_obs then r.obs_antes else observacao end, updated_by = auth.uid()$a$,
    $b$observacao = case when r.tem_obs then r.obs_antes else observacao end,
             -- FOLHA peça 4: a marca do mês de antes (sem ela, sem marca)
             valor_do_mes_origem = case when r.tem_vdm then r.vdm_antes else valor_do_mes_origem end,
             valor_do_mes_em = case when r.tem_vdm then r.vdm_em_antes else valor_do_mes_em end, updated_by = auth.uid()$b$);
  -- 2. o PDF inteiro que saiu dos lançamentos volta para eles
  IF (length(n) - length(replace(n, $a$  return jsonb_build_object('ok', true, 'simulado', false, 'valores', v_valores$a$, ''))) / length($a$  return jsonb_build_object('ok', true, 'simulado', false, 'valores', v_valores$a$) <> 1 THEN RAISE EXCEPTION 'âncora d3'; END IF;
  n := replace(n, $a$  return jsonb_build_object('ok', true, 'simulado', false, 'valores', v_valores$a$,
    $b$  -- FOLHA peça 4: o PDF inteiro do contador que a página substituiu volta ao lançamento
  update financeiro_lancamento_documentos set cancelado = false, cancelado_em = null, cancelado_por = null, cancelado_motivo = null, updated_by = auth.uid()
   where cliente_id = p_cliente and cancelado and cancelado_motivo = 'substituído pela página do recibo · ' || v_via;
  return jsonb_build_object('ok', true, 'simulado', false, 'valores', v_valores$b$);
  IF position($x$r.tem_vdm then r.vdm_antes$x$ in n) = 0 OR position($x$set cancelado = false$x$ in n) = 0 THEN
    RAISE EXCEPTION 'desfazer: uma âncora não entrou (nada aplicado)';
  END IF;
  EXECUTE n;
END $do$;
