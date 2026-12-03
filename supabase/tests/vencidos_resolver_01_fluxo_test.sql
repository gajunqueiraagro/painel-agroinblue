-- VENCIDOS-RESOLVER-01 (lote 117700) — o FLUXO pelos gravadores que a tela chama, no cliente Teste (Gabriel 12:22: "fluxo real no cliente TESTE"):
-- F1 o motor (extrato + duplicado, cada um com o par certo) · F2 casar (fn_vincular_extrato_lancamento, o valor do vencido) → realizado e sai da lista ·
-- F3 desfazer o casar (fn_desfazer_vinculo_extrato) · F4 juntar (fn_lancamentos_juntar: fica o vencido, recebe o pagamento do par) · F5 desfazer o juntar.
-- Roda como postgres com as claims de um usuário REAL (o vínculo grava `criado_por` com FK em auth.users); termina em RAISE 'OK…' (nada fica).
do $$
declare
  c_cli constant uuid := '43f32d07-dba8-4670-900c-bf645440c04a';
  c_faz constant uuid := 'c2498ace-8478-410c-a697-d3f2e2934d1f';
  c_contaA constant uuid := '131b8501-caf7-4964-b1b1-3f552ad2b75d';
  c_fav constant uuid := '085c00ce-b4bb-48d6-9881-099db7aed3e2';
  c_plano constant uuid := 'fdfaf8a0-2a50-41a4-a700-c80f6c9395f6';
  c_usuario constant uuid := '7bd0b6ad-2527-4be1-af58-f2cc0c0edd8e';
  contaB uuid; v1 uuid; v2 uuid; d uuid; e1 uuid; r jsonb; j uuid; caso1 text; caso2 text; par1 uuid; par2 uuid; st text; n int;
begin
  set local statement_timeout = '25s'; set local lock_timeout = '2s';
  perform set_config('request.jwt.claims', json_build_object('sub', c_usuario, 'role', 'authenticated')::text, true);
  insert into financeiro_contas_bancarias (cliente_id, fazenda_id, nome_exibicao) values (c_cli, c_faz, 'ZZ Cartão Fluxo') returning id into contaB;
  insert into financeiro_lancamentos_v2 (cliente_id, fazenda_id, tipo_operacao, sinal, valor, data_competencia, data_vencimento, conta_bancaria_id, favorecido_id, status_transacao, descricao, plano_conta_id, origem_lancamento)
    values (c_cli, c_faz, '2-Saídas', '-1', 1234.56, current_date - 20, current_date - 20, c_contaA, c_fav, 'programado', 'ZZ Vencido pago no extrato', c_plano, 'manual') returning id into v1;
  insert into extrato_bancario_v2 (cliente_id, conta_bancaria_id, data_movimento, descricao, valor, tipo_movimento, hash_movimento)
    values (c_cli, c_contaA, current_date - 18, 'PIX ENVIADO ZZ FORNECEDOR FLUXO', -1234.56, 'debito', 'zz-fluxo-' || gen_random_uuid()) returning id into e1;
  insert into financeiro_lancamentos_v2 (cliente_id, fazenda_id, tipo_operacao, sinal, valor, data_competencia, data_vencimento, data_pagamento, conta_bancaria_id, favorecido_id, status_transacao, descricao, plano_conta_id, origem_lancamento)
    values (c_cli, c_faz, '2-Saídas', '-1', 777.77, current_date - 30, current_date - 30, current_date - 30, contaB, c_fav, 'realizado', 'ZZ Pago no cartão', c_plano, 'manual') returning id into d;
  insert into financeiro_lancamentos_v2 (cliente_id, fazenda_id, tipo_operacao, sinal, valor, data_competencia, data_vencimento, conta_bancaria_id, favorecido_id, status_transacao, descricao, plano_conta_id, origem_lancamento)
    values (c_cli, c_faz, '2-Saídas', '-1', 777.77, current_date - 28, current_date - 28, c_contaA, c_fav, 'programado', 'ZZ Vencido duplicado', c_plano, 'manual') returning id into v2;
  select caso, par_extrato_id into caso1, par1 from fn_vencidos_proposta(c_cli, array[v1]);
  select caso, par_lancamento_id into caso2, par2 from fn_vencidos_proposta(c_cli, array[v2]);
  if caso1 <> 'extrato' or par1 <> e1 then raise exception 'F1a: % %', caso1, par1; end if;
  if caso2 <> 'duplicado' or par2 <> d then raise exception 'F1b: % %', caso2, par2; end if;
  r := fn_vincular_extrato_lancamento(e1, v1, 1234.56, false);
  set constraints all immediate;
  select status_transacao into st from financeiro_lancamentos_v2 where id = v1;
  if st <> 'realizado' then raise exception 'F2: depois do casar = %', st; end if;
  if exists (select 1 from fn_vencidos_proposta(c_cli, array[v1])) then raise exception 'F2b: ainda vencido'; end if;
  perform fn_desfazer_vinculo_extrato(e1, 'fluxo VENCIDOS-RESOLVER-01 (teste)');
  set constraints all immediate;
  select count(*) into n from conciliacao_bancaria_itens where extrato_id = e1 and desfeito_em is null;
  if n <> 0 then raise exception 'F3: vínculo ainda vivo'; end if;
  r := fn_lancamentos_juntar(v2, d, 'fluxo VENCIDOS-RESOLVER-01 (teste)', false);
  j := (r->>'juncao_id')::uuid;
  if (select status_transacao from financeiro_lancamentos_v2 where id = v2) <> 'realizado' or not (select cancelado from financeiro_lancamentos_v2 where id = d) then raise exception 'F4: o juntar'; end if;
  r := fn_lancamentos_juntar_desfazer(j, false);
  if (select status_transacao from financeiro_lancamentos_v2 where id = v2) <> 'programado' or (select cancelado from financeiro_lancamentos_v2 where id = d) then raise exception 'F5: o desfazer'; end if;
  raise exception 'OK FLUXO VENCIDOS (cliente Teste): F1 motor (extrato + duplicado, par certo) · F2 casar → realizado e sai da lista · F3 desfazer o casar (v1 volta a %) · F4 juntar → um só, pago · F5 desfazer o juntar',
    (select status_transacao from financeiro_lancamentos_v2 where id = v1);
end $$;
