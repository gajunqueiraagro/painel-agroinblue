-- NOTA-TIPO-ABATE-01 · LOTE NF 7.291 (OK do Gabriel 29/11 08:29, "mandioca ok"; prévia notas-20261129-0816-NF-7291-PREVIA.md).
-- A NF-e 7.291 (NJ, T Cortez Fraga Lopes, R$ 21.608,65) foi lançada à mão em 21/10 como SAÍDA programada ("Operações de Colheita
-- Agricultura", lanç. f33be494…), mas é a VENDA de mandioca que JÁ ESTÁ no sistema em 2 cargas da NF do comprador 9320690 (01/09/2026):
-- 11.080,80 (4c17bbd8…) + 10.571,15 (9bf2470a…) = 21.651,95 − SENAR retido 43,30 (1f915e87…, "NF 9320690 · NF-e 7.291") = 21.608,65.
-- O lote (a regra do Gabriel: "se existir, a 7.291 é cancelada e liga a nota ao que já existe"):
--   1. o documento da NF 7.291 (f605ba48…, com o arquivo e a chave) passa a ser da carga principal (4c17bbd8) e fica ligado também à
--      outra carga (9bf2470a) pelo vínculo de documento de sempre (`financeiro_documento_vinculos`);
--   2. o lançamento f33be494 é CANCELADO com o motivo (as mesmas conferências da `fn_lancamentos_cancelar_lote`: não conciliado, não é
--      título de OC, não é parcela). Nada se apaga; os 2 realizados não mudam (valor, datas, status, conciliação, classificação).
-- GUARDA: só se tudo ainda está como medido em 29/11; senão não toca em nada e avisa (RAISE).
-- DESFAZER: devolver o documento ao f33be494 (lancamento_id), apagar os 2 vínculos criados aqui e descancelar o f33be494.

SET LOCAL lock_timeout = '2s';
SET LOCAL statement_timeout = '30s';

DO $lote$
declare
  v_cli constant uuid := 'f2d67cd4-24d0-456f-a079-a3281dcce7fd';
  v_dup constant uuid := 'f33be494-6c42-45c5-ab58-fcfa75773aa3';
  v_c1  constant uuid := '4c17bbd8-1049-4194-b077-7b0f45f7cb92';
  v_c2  constant uuid := '9bf2470a-a7f1-42bc-8918-a882822bd612';
  v_doc constant uuid := 'f605ba48-d9d4-447a-933b-8c56ef812a34';
begin
  if not exists (select 1 from public.financeiro_lancamentos_v2 l where l.id = v_dup and l.cliente_id = v_cli and not coalesce(l.cancelado, false)
                   and l.tipo_operacao = '2-Saídas' and l.status_transacao = 'programado' and l.valor = 21608.65 and l.conciliado_em is null) then
    raise exception 'lote 113660: o lançamento f33be494 não está mais como medido (programado, saída, 21.608,65, sem conciliação) — nada feito';
  end if;
  if (select count(*) from public.financeiro_lancamentos_v2 l where l.id in (v_c1, v_c2) and l.cliente_id = v_cli and not coalesce(l.cancelado, false)
        and l.tipo_operacao = '1-Entradas' and l.status_transacao in ('realizado', 'conciliado')) <> 2 then
    raise exception 'lote 113660: as 2 cargas da venda 9320690 não estão mais como medidas — nada feito';
  end if;
  if not exists (select 1 from public.financeiro_lancamento_documentos d where d.id = v_doc and d.cliente_id = v_cli and d.lancamento_id = v_dup
                   and not d.cancelado and d.chave_acesso = '41260932945441000152550010000072911411226926') then
    raise exception 'lote 113660: o documento da NF 7.291 não está mais no f33be494 — nada feito';
  end if;
  if public._fin_lancamento_casado_com_extrato(v_dup)
     or exists (select 1 from public.zoo_operacao_partes p where p.financeiro_lancamento_id = v_dup and p.cancelada = false)
     or exists (select 1 from public.financiamento_parcelas p where p.lancamento_id = v_dup)
     or exists (select 1 from public._fn_split_vivo_do_lancamento(v_dup)) then
    raise exception 'lote 113660: o f33be494 ficou preso (extrato, OC, parcela ou desmembramento) — nada feito';
  end if;

  -- 1. a nota passa para a carga principal e liga à outra
  update public.financeiro_lancamento_documentos
     set lancamento_id = v_c1, versao = versao + 1, updated_at = now()
   where id = v_doc;
  insert into public.financeiro_documento_vinculos (documento_id, documento_lancamento_id, lancamento_id, cliente_id, criado_por)
  values (v_doc, v_c1, v_c2, v_cli, null)
  on conflict (documento_id, lancamento_id) do nothing;

  -- 2. a duplicada sai, com o motivo
  update public.financeiro_lancamentos_v2
     set cancelado = true, cancelado_em = now(), cancelado_por = null,
         cancelado_motivo = 'lote 113660 — duplicava a venda de mandioca NF 9320690 (2 cargas realizadas em 04/09); a NF-e 7.291 foi ligada às cargas (Gabriel 29/11 08:29)',
         updated_at = now()
   where id = v_dup and cliente_id = v_cli and not coalesce(cancelado, false);
end $lote$;
