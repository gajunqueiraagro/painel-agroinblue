-- LANC-DUPLICATA-01 (lote 117690) — teste vivo: roda como postgres DEPOIS do lote, no cliente Teste; termina em RAISE 'OK…' (nada fica).
do $$
declare
  c_cli constant uuid := '43f32d07-dba8-4670-900c-bf645440c04a';
  c_faz constant uuid := 'c2498ace-8478-410c-a697-d3f2e2934d1f';
  c_contaA constant uuid := '131b8501-caf7-4964-b1b1-3f552ad2b75d';
  c_fav constant uuid := '085c00ce-b4bb-48d6-9881-099db7aed3e2';
  c_fav2 constant uuid := '7cc5be0a-2f88-44b9-b616-00048f8e1de3';
  c_plano constant uuid := 'fdfaf8a0-2a50-41a4-a700-c80f6c9395f6';
  contaB uuid; fl uuid; sl uuid; xl uuid; v jsonb; n int; j uuid; recusou boolean := false;
begin
  set local statement_timeout = '25s';
  perform set_config('request.jwt.claims', json_build_object('sub', '2290944b-34e3-4b91-871c-81063411b9ee', 'role', 'authenticated')::text, true);
  insert into public.financeiro_contas_bancarias (cliente_id, fazenda_id, nome_exibicao) values (c_cli, c_faz, 'ZZ Cartão Ensaio') returning id into contaB;
  insert into public.financeiro_lancamentos_v2 (cliente_id, fazenda_id, tipo_operacao, sinal, valor, data_competencia, data_vencimento, conta_bancaria_id, favorecido_id,
    status_transacao, numero_documento, descricao, plano_conta_id, origem_lancamento)
  values (c_cli, c_faz, '2-Saídas', '-1', 805.69, '2026-10-01', '2026-10-10', c_contaA, c_fav, 'programado', '000.435.182', 'ZZ Cardan', c_plano, 'manual') returning id into fl;
  insert into public.financeiro_lancamentos_v2 (cliente_id, fazenda_id, tipo_operacao, sinal, valor, data_competencia, data_vencimento, data_pagamento, conta_bancaria_id, favorecido_id,
    status_transacao, descricao, plano_conta_id, origem_lancamento, forma_pagamento)
  values (c_cli, c_faz, '2-Saídas', '-1', 805.69, '2026-10-01', '2026-10-10', '2026-10-10', contaB, c_fav, 'realizado', 'ZZ Verificar NF', c_plano, 'cartao_fatura', 'Cartão de crédito') returning id into sl;
  insert into public.financeiro_lancamentos_v2 (cliente_id, fazenda_id, tipo_operacao, sinal, valor, data_competencia, data_vencimento, conta_bancaria_id, favorecido_id,
    status_transacao, descricao, plano_conta_id, origem_lancamento)
  values (c_cli, c_faz, '2-Saídas', '-1', 805.69, '2026-10-01', '2026-10-11', contaB, c_fav2, 'realizado', 'ZZ Outro fornecedor', c_plano, 'manual') returning id into xl;
  -- T1 o par pela lista; o de outro fornecedor NÃO
  select count(*) into n from public.fn_lancamento_duplicatas(c_cli, array[fl]) d where d.par_id = sl;
  if n <> 1 then raise exception 'T1: o par não veio (%)', n; end if;
  if exists (select 1 from public.fn_lancamento_duplicatas(c_cli, array[fl]) d where d.par_id = xl) then raise exception 'T1b: fornecedor diferente virou par'; end if;
  -- T2 a prévia do modal (lançamento novo, com a NF, na conta A)
  select count(*) into n from public.fn_lancamento_duplicatas_previa(c_cli, null, '2-Saídas', c_fav, 805.69, '2026-10-10', c_contaA, '000.435.182', true) d where d.par_id = sl;
  if n <> 1 then raise exception 'T2: a prévia não achou'; end if;
  -- T3 juntar (prévia) · T8 recusa ao contrário (fica o sem documento)
  v := public.fn_lancamentos_juntar(fl, sl, 'mesma compra', true);
  if (v->'depois'->>'conta_id')::uuid <> contaB or v->'depois'->>'status' <> 'realizado' then raise exception 'T3: %', v; end if;
  begin perform public.fn_lancamentos_juntar(sl, fl, 'mesma compra', true); exception when others then recusou := sqlerrm like 'Fica o que tem o documento%'; end;
  if not recusou then raise exception 'T8: juntou ao contrário'; end if;
  -- T4 juntar de verdade
  v := public.fn_lancamentos_juntar(fl, sl, 'mesma compra pela NF e pela fatura', false);
  j := (v->>'juncao_id')::uuid;
  if (select count(*) from public.financeiro_lancamentos_v2 where id = fl and conta_bancaria_id = contaB and status_transacao = 'realizado' and data_pagamento = '2026-10-10' and not cancelado) <> 1 then raise exception 'T4: o que fica'; end if;
  if (select count(*) from public.financeiro_lancamentos_v2 where id = sl and cancelado and cancelado_motivo = 'juntado com ZZ Cardan') <> 1 then raise exception 'T4b: o que sai'; end if;
  -- T5 depois de juntado, não há par
  if exists (select 1 from public.fn_lancamento_duplicatas(c_cli, array[fl]) d where d.par_id = sl) then raise exception 'T5'; end if;
  -- T6 desfazer
  v := public.fn_lancamentos_juntar_desfazer(j, false);
  if (select count(*) from public.financeiro_lancamentos_v2 where id = fl and conta_bancaria_id = c_contaA and status_transacao = 'programado' and data_pagamento is null) <> 1
     or (select cancelado from public.financeiro_lancamentos_v2 where id = sl) then raise exception 'T6: o desfazer'; end if;
  -- T7 "é outro": nunca mais avisa
  v := public.fn_lancamentos_nao_e_o_mesmo(fl, sl, false);
  if exists (select 1 from public.fn_lancamento_duplicatas(c_cli, array[fl]) d where d.par_id = sl) then raise exception 'T7'; end if;
  raise exception 'OK ENSAIO 117690: T1 par pela lista (outro fornecedor fora) · T2 prévia do modal · T3 prévia do juntar · T8 recusa ao contrário · T4 juntou (conta/situação/pagamento do cartão; o outro cancelado "juntado com…") · T5 sem par depois · T6 desfazer · T7 "é outro" (nada ficou)';
end $$;
