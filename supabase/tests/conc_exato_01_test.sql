-- ⚠ SUBSTITUÍDO pelo lote 114580 (CONC-EXATA-NAO-SUGERE, 01/12): a perna "≤ 3 dias sem texto" saiu e a exata vai a 5 centavos — C2 e C6 daqui
--   descrevem a regra de 30/11 e NÃO valem contra o motor de hoje; o teste vivo é supabase/tests/conc_exata_regra_unica_test.sql.
-- CONC-EXATO-01 — teste do motor (fn_candidatos_conciliacao) com os casos do print do Gabriel (30/11 11:20), dados INVENTADOS no cliente
-- Teste (43f32d07). Roda DEPOIS da migration 20261028114560 (o CREATE OR REPLACE) e termina em RAISE 'OK…': nada fica no banco.
--   C1 o REALIZADO sem extrato (folha paga no dia, mesma conta) é EXATO e vem 1º; a prevista do mês seguinte, mesmo valor, não é exata e vem depois
--   C2 o nome do banco ≠ o do fornecedor ("MADEIRAS QUATRO IRMAOS" × fornecedor de outro nome): exato pelo valor + conta + data
--   C3 o programado com Δ 0 dias e Δ 0,00 (o diesel): exato
--   C4 NF sem duplicata, vencimento e conta ESTIMADOS, pago 16 dias depois noutra conta, banco sem o nome: PROVÁVEL (não exato), o 1º da lista
--   C5 o mesmo com o nome do fornecedor no texto do banco: EXATO
--   C6 1 centavo de diferença: NÃO é exato (meio centavo)
do $$
declare
  cli uuid := '43f32d07-dba8-4670-900c-bf645440c04a';
  faz uuid := (select id from public.fazendas where cliente_id = '43f32d07-dba8-4670-900c-bf645440c04a' limit 1);
  ca uuid := (select id from public.financeiro_contas_bancarias where cliente_id = '43f32d07-dba8-4670-900c-bf645440c04a' limit 1);
  cb uuid := gen_random_uuid();
  f1 uuid := gen_random_uuid(); f2 uuid := gen_random_uuid(); f3 uuid := gen_random_uuid(); f4 uuid := gen_random_uuid();
  e1 uuid := gen_random_uuid(); e2 uuid := gen_random_uuid(); e3 uuid := gen_random_uuid(); e4 uuid := gen_random_uuid();
  e5 uuid := gen_random_uuid(); e6 uuid := gen_random_uuid();
  l1a uuid := gen_random_uuid(); l1b uuid := gen_random_uuid(); l2 uuid := gen_random_uuid(); l3 uuid := gen_random_uuid();
  l4 uuid := gen_random_uuid(); l6 uuid := gen_random_uuid();
  r record; primeiro uuid;
begin
  insert into public.financeiro_contas_bancarias (id, cliente_id, nome_conta, banco) values (cb, cli, 'Conta B Sintetica', 'Banco Sintetico');
  insert into public.financeiro_fornecedores (id, cliente_id, nome) values
    (f1, cli, 'Fulano Sintetico Peres'), (f2, cli, 'Comercial Sintetica Fernandes'), (f3, cli, 'Unipetro Sintetica Ltda'), (f4, cli, 'Lojaexemplo Sintetica Ltda');
  /* o `sinal` é posto pelo app ao gravar (o insert direto não o tem; o motor filtra por ele): '-1' na saída */
  /* C4 e C5 têm o mesmo dia e valor: o `documento` distingue (a chave natural do extrato) */
  insert into public.extrato_bancario_v2 (id, cliente_id, conta_bancaria_id, data_movimento, valor, tipo_movimento, hash_movimento, descricao, documento) values
    (e1, cli, ca, '2026-11-03', -6648.50, 'debito', 'conc-exato-01-e1', 'PIX ENVIADO FULANO PERES SINTETICO', 'DOC-SINT-E1'),
    (e2, cli, ca, '2026-11-04', -5950.00, 'debito', 'conc-exato-01-e2', 'PIX MADEIRAS QUATRO IRMAOS', 'DOC-SINT-E2'),
    (e3, cli, ca, '2026-11-03', -22050.00, 'debito', 'conc-exato-01-e3', 'PAGTO BOLETO POSTO DIESEL', 'DOC-SINT-E3'),
    (e4, cli, ca, '2026-11-18', -1234.56, 'debito', 'conc-exato-01-e4', 'PIX QR CODE PAGAMENTO', 'DOC-SINT-E4'),
    (e5, cli, ca, '2026-11-18', -1234.56, 'debito', 'conc-exato-01-e5', 'PIX LOJAEXEMPLO COMERCIO', 'DOC-SINT-E5'),
    (e6, cli, ca, '2026-11-10', -300.00, 'debito', 'conc-exato-01-e6', 'PIX OUTRO SINTETICO', 'DOC-SINT-E6');
  insert into public.financeiro_lancamentos_v2 (id, cliente_id, fazenda_id, conta_bancaria_id, tipo_operacao, valor, descricao, favorecido_id,
      data_competencia, data_vencimento, data_pagamento, status_transacao, vencimento_origem, conta_origem, sinal) values
    (l1a, cli, faz, ca, '2-Saídas', 6648.50, 'Folha sintetica novembro', f1, '2026-11-01', '2026-11-05', '2026-11-03', 'realizado', null, null, '-1'),
    (l1b, cli, faz, ca, '2-Saídas', 6648.50, 'Folha sintetica dezembro', f1, '2026-12-01', '2026-12-05', null, 'previsto', null, null, '-1'),
    (l2,  cli, faz, ca, '2-Saídas', 5950.00, 'Lascas sinteticas 5/6', f2, '2026-11-04', '2026-11-04', '2026-11-04', 'realizado', null, null, '-1'),
    (l3,  cli, faz, ca, '2-Saídas', 22050.00, 'Diesel sintetico NF 1', f3, '2026-11-01', '2026-11-03', null, 'programado', null, null, '-1'),
    (l4,  cli, faz, cb, '2-Saídas', 1234.56, 'Nota sintetica sem duplicata', f4, '2026-11-02', '2026-12-10', null, 'programado', 'estimado', 'estimado', '-1'),
    (l6,  cli, faz, ca, '2-Saídas', 300.01, 'Um centavo sintetico', f1, '2026-11-10', '2026-11-10', null, 'programado', null, null, '-1');

  -- C1
  select c.id into primeiro from public.fn_candidatos_conciliacao(cli, e1, 10, true) c limit 1;
  if primeiro is distinct from l1a then
    raise exception 'C1: o 1º não é o realizado: %', (select string_agg(format('[%s|%s|exata=%s|v=%s|Δd=%s|%s|%s|ind=%s|venc=%s|outra=%s]',
      left(c.id::text, 8), c.descricao, c.exata, c.valor, c.delta_dias, c.status, c.origem, c.indisponivel, c.vencido, c.outra_conta), ' ')
      from (select * from public.fn_candidatos_conciliacao(cli, e1, 10, true) limit 4) c);
  end if;
  select c.exata into r from public.fn_candidatos_conciliacao(cli, e1, 10, true) c where c.id = l1a;
  if r.exata is distinct from true then raise exception 'C1: o realizado não é exato (%)', r.exata; end if;   -- NULL também reprova
  select c.exata into r from public.fn_candidatos_conciliacao(cli, e1, 10, true) c where c.id = l1b;
  /* a prevista do mês seguinte (Δ 32 dias) pode nem vir; se vier, nunca exata */
  if r.exata is true then raise exception 'C1: a prevista do mês seguinte não pode ser exata'; end if;
  -- C2
  select c.exata into r from public.fn_candidatos_conciliacao(cli, e2, 10, true) c where c.id = l2;
  if r.exata is distinct from true then raise exception 'C2: nome diferente derrubou o exato (%)', r.exata; end if;
  -- C3
  select c.id into primeiro from public.fn_candidatos_conciliacao(cli, e3, 10, true) c limit 1;
  select c.exata into r from public.fn_candidatos_conciliacao(cli, e3, 10, true) c where c.id = l3;
  if primeiro is distinct from l3 or r.exata is distinct from true then raise exception 'C3: o diesel Δ 0 não veio 1º e exato'; end if;
  -- C4 (o estimado sem o nome: provável — aparece, não é exato, e vem 1º)
  select c.id into primeiro from public.fn_candidatos_conciliacao(cli, e4, 10, true) c limit 1;
  select c.exata into r from public.fn_candidatos_conciliacao(cli, e4, 10, true) c where c.id = l4;
  if primeiro is distinct from l4 then raise exception 'C4: o estimado não veio 1º (veio %)', primeiro; end if;
  if r.exata is distinct from false then raise exception 'C4: estimado sem o fornecedor não pode ser exato (%)', r.exata; end if;
  -- C5 (o estimado com o nome no texto do banco: exato)
  select c.exata into r from public.fn_candidatos_conciliacao(cli, e5, 10, true) c where c.id = l4;
  if r.exata is distinct from true then raise exception 'C5: estimado com o fornecedor no banco tem de ser exato (%)', r.exata; end if;
  -- C6
  select c.exata into r from public.fn_candidatos_conciliacao(cli, e6, 10, true) c where c.id = l6;
  if r.exata is distinct from false then raise exception 'C6: 1 centavo de diferença virou exato (%)', r.exata; end if;

  raise exception 'OK CONC-EXATO-01: C1–C6';
end $$;
