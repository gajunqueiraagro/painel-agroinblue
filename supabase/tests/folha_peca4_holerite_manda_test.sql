-- FOLHA-01-BASE · peça 4 "HOLERITE MANDA" (lote 119600). Roda como postgres; termina em RAISE 'OK…'; nada fica no banco.
-- Fixture no cliente Teste (43f32d07) com nome e valores INVENTADOS. Usuário = um admin real (as claims da transação).
do $t$
declare
  T uuid := '43f32d07-dba8-4670-900c-bf645440c04a'; ADM uuid; mold public.financeiro_lancamentos_v2; pc uuid;
  fo uuid; fu uuid; la uuid; fd uuid; fol uuid; r jsonb; doc jsonb; itens jsonb; K_MD5 constant text := repeat('c', 32);
  URL constant text := '43f32d07-dba8-4670-900c-bf645440c04a/teste/recibo-de-pagamento-inteiro.pdf';
begin
  set local statement_timeout = '20s';
  select user_id into ADM from cliente_membros where perfil = 'admin_agroinblue' and ativo order by user_id limit 1;
  select * into mold from financeiro_lancamentos_v2 where cliente_id = T and not coalesce(cancelado, false) and tipo_operacao = '2-Saídas'
     and conta_bancaria_id is not null and fazenda_id is not null order by data_competencia desc limit 1;
  select id into pc from financeiro_plano_contas where subcentro ilike 'Salários e Encargos%' and (cliente_id = T or cliente_id is null) and coalesce(ativo, true)
   order by cliente_id nulls last limit 1;
  if ADM is null or mold.id is null or pc is null then raise exception 'sem fixture'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', ADM, 'role', 'authenticated')::text, true);

  insert into financeiro_fornecedores (cliente_id, nome, ativo) values (T, 'Fulano Holerite Inventado', true) returning id into fo;
  insert into folha_funcionarios (cliente_id, nome, favorecido_id, criado_por, atualizado_por, vinculo)
  values (T, 'Fulano Holerite Inventado', fo, ADM, ADM, 'clt') returning id into fu;
  insert into financeiro_lancamentos_v2 (cliente_id, fazenda_id, conta_bancaria_id, plano_conta_id, favorecido_id, descricao, valor, sinal, tipo_operacao,
         status_transacao, data_competencia, data_vencimento, cenario, origem_lancamento, funcionario_id)
  values (T, mold.fazenda_id, mold.conta_bancaria_id, pc, fo, 'Salário Teste 11/2026', 1500.00, mold.sinal, mold.tipo_operacao,
          'previsto', '2026-11-01', '2026-12-05', 'realizado', 'manual', fu) returning id into la;
  -- o PDF INTEIRO do contador anexado à mão (o caso NJ)
  insert into financeiro_lancamento_documentos (cliente_id, lancamento_id, nome, tipo, url, tamanho_bytes, especie)
  values (T, la, 'Recibo de Pagamento.pdf', 'application/pdf', URL, 570530, 'recibo') returning id into fd;
  -- a folha do mês (onde fica o documento do mês)
  r := fn_folha_criar(T, '2026-11', 'mensal', null, null, false);
  select id into fol from folha_folhas where cliente_id = T and competencia = '2026-11' and tipo = 'mensal' and cancelado_em is null;
  if fol is null then raise exception 'sem folha do mês: %', r; end if;

  doc := jsonb_build_object('md5', K_MD5, 'nome', 'Recibo de Pagamento.pdf', 'tipo', 'mensal', 'competencia', '2026-11', 'total', 1734.56,
    'substitui_url', URL, 'arquivo_mes', jsonb_build_object('nome', 'Recibo de Pagamento.pdf', 'tamanho', 570530));
  itens := jsonb_build_array(jsonb_build_object('nome', 'FULANO HOLERITE INVENTADO', 'cei', '1', 'paginas', '[1]'::jsonb, 'valor', 1734.56,
    'arquivo', jsonb_build_object('nome', 'p1.pdf', 'tamanho', 10, 'md5', repeat('d', 32))));

  -- H1 a prévia diz que o PDF inteiro sai deste lançamento; nada muda
  r := fn_folha_recibos_aplicar(T, null, doc, itens, true);
  if jsonb_array_length(r->'automaticos') <> 1 or (r->'automaticos'->0->>'tira_anexo')::boolean is not true
     or (select valor from financeiro_lancamentos_v2 where id = la) <> 1500 or (select cancelado from financeiro_lancamento_documentos where id = fd)
  then raise exception 'H1 %', r; end if;
  -- sem `substitui_url` a prévia não promete tirar nada
  r := fn_folha_recibos_aplicar(T, null, doc - 'substitui_url', itens, true);
  if (r->'automaticos'->0->>'tira_anexo')::boolean then raise exception 'H1b %', r; end if;

  -- H2 aplicar: o líquido do recibo, PROGRAMADO, selo 'holerite'; o PDF inteiro sai do lançamento (cancelado com motivo); fica a página dele;
  --    o PDF inteiro vira o documento do MÊS (folha_id, sem funcionário)
  r := fn_folha_recibos_aplicar(T, null, doc, itens, false);
  if (select valor from financeiro_lancamentos_v2 where id = la) <> 1734.56 or (select status_transacao from financeiro_lancamentos_v2 where id = la) <> 'programado'
     or (select valor_do_mes_origem from financeiro_lancamentos_v2 where id = la) is distinct from 'holerite'
     or (select valor_do_mes_em from financeiro_lancamentos_v2 where id = la) is null then raise exception 'H2a %', r; end if;
  if not (select cancelado from financeiro_lancamento_documentos where id = fd)
     or (select cancelado_motivo from financeiro_lancamento_documentos where id = fd) <> 'substituído pela página do recibo · folha-recibo:' || K_MD5 then raise exception 'H2b'; end if;
  if not exists (select 1 from folha_documentos where cliente_id = T and lancamento_id = la and funcionario_id = fu and cancelado_em is null) then raise exception 'H2c (sem a página)'; end if;
  if not exists (select 1 from folha_documentos where cliente_id = T and folha_id = fol and funcionario_id is null and md5 = K_MD5 and cancelado_em is null)
     or not exists (select 1 from jsonb_array_elements(r->'documentos') x where (x->>'documento_mes')::boolean) then raise exception 'H2d (sem o documento do mês) %', r; end if;

  -- H3 Desfazer: valor, status e a marca de antes; o PDF inteiro volta ao lançamento; a página e o documento do mês são cancelados
  perform fn_folha_recibos_desfazer(T, K_MD5, 'teste da peça 4', false);
  if (select valor from financeiro_lancamentos_v2 where id = la) <> 1500 or (select status_transacao from financeiro_lancamentos_v2 where id = la) <> 'previsto'
     or (select valor_do_mes_origem from financeiro_lancamentos_v2 where id = la) is not null then raise exception 'H3a'; end if;
  if (select cancelado from financeiro_lancamento_documentos where id = fd) then raise exception 'H3b (o PDF inteiro não voltou)'; end if;
  if exists (select 1 from folha_documentos where cliente_id = T and (lancamento_id = la or folha_id = fol) and md5 in (K_MD5, repeat('d', 32)) and cancelado_em is null)
  then raise exception 'H3c (página/documento do mês ficaram)'; end if;

  raise exception 'OK peça 4: H1 prévia (tira_anexo) · H2 líquido + programado + selo holerite + PDF inteiro fora + página + documento do mês · H3 desfazer devolve tudo';
end $t$;
