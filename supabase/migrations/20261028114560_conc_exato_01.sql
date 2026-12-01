-- CONC-EXATO-01 (Gabriel 30/11 11:21, 11:24 e 11:39; Chat 11:24/11:26/11:42) — o EXATO e a ORDEM do motor da conciliação.
-- Causa (FASE 0, visao-20261130-1135-EXATAS-BB-ORDEM-SUGESTOES-FASE0.md): o exato exigia o CNPJ no texto do banco (o PIX do BB não traz) e,
-- sem exato, o score (+15 à parcela de contrato que cita PARCELA/FINANC) punha Pronaf/CPR no topo e cortava o realizado no limite de 10.
--   · EXATO = valor igual (meio centavo) + mesma conta + até 3 dias, QUALQUER status (o realizado sem extrato também); o de antes (valor + CNPJ)
--     segue exato; com vencimento/conta ESTIMADO (lote 113710), exato só com valor + fornecedor que confere (CNPJ ou o nome pelo texto do banco);
--   · vencimento ESTIMADO: a janela vai da emissão (competência — a base da fn_estimativa_do_pagamento) até +90; a data só ordena;
--   · conta ESTIMADA: não é exigida;
--   · ORDEM (e o corte do p_limite): exatos → prováveis com estimado → mesmo fornecedor no mês → o resto por |Δ dias| (parcela de contrato a mais
--     de 60 dias e de valor diferente por último).
-- Só LEITURA: a assinatura e as colunas são as de 114400 (o corpo dela, md5 bb6d7fe5…, é a base deste). A troca do vencimento/conta estimados
-- pelo extrato AO CASAR é gravação: fica com o dono do 113710 (combinado na FILA).
-- PATCH GUARDADO POR md5 (corpo grande): lê o corpo de hoje, exige o md5 de 114400 (bb6d7fe5…), aplica as 12 trocas (cada âncora 1 vez, em
-- ordem), confere o md5 do novo (2aadce91…) e só então recria; qualquer diferença aborta sem mudar nada.
-- O NULO nunca vira categoria: venc/conta estimados e as 4 marcas novas com coalesce(…, false) (no ORDER BY DESC o NULL iria ao topo).
-- DESFAZER: reaplicar o corpo de 20261028114400_conc_regra_financiamento.sql (a mesma assinatura; CREATE OR REPLACE).

SET LOCAL lock_timeout = '2s';
SET LOCAL statement_timeout = '30s';

DO $mig$
DECLARE
  b text;
  n int;
BEGIN
  SELECT p.prosrc INTO b FROM pg_proc p WHERE p.proname = 'fn_candidatos_conciliacao' AND p.pronamespace = 'public'::regnamespace;
  IF md5(b) IS DISTINCT FROM 'bb6d7fe511d3efe7d8bf625fe9e28b3f' THEN
    RAISE EXCEPTION 'CONC-EXATO-01: o corpo de hoje não é o de 114400 (md5 %) — nada mudou', md5(b);
  END IF;
  n := (length(b) - length(replace(b, $a1$      fi.parcela_id, fi.rotulo as parcela_rotulo, fi.dias_uteis
      from public.financeiro_lancamentos_v2 t$a1$, ''))) / length($a1$      fi.parcela_id, fi.rotulo as parcela_rotulo, fi.dias_uteis
      from public.financeiro_lancamentos_v2 t$a1$);
  IF n <> 1 THEN RAISE EXCEPTION 'CONC-EXATO-01: a âncora 1 aparece % vezes — nada mudou', n; END IF;
  b := replace(b, $a1$      fi.parcela_id, fi.rotulo as parcela_rotulo, fi.dias_uteis
      from public.financeiro_lancamentos_v2 t$a1$, $b1$      fi.parcela_id, fi.rotulo as parcela_rotulo, fi.dias_uteis,
      -- CONC-EXATO-01 (Gabriel 30/11 11:21/11:39): o que o 113710 marcou como ESTIMADO (vencimento/conta da NF sem duplicata) e o nome do
      -- fornecedor no texto do banco (a 1ª palavra que identifica, a mesma do credor) — o nome só confere/desempata, nunca faz o exato sozinho
      coalesce(t.vencimento_origem = 'estimado', false) as venc_estimado,
      coalesce(t.conta_origem = 'estimado', false) as conta_estimada,
      (f.nome is not null and length(public._fn_palavra_do_credor(f.nome)) >= 4
        and strpos(lower(public._fn_normalizar_texto(coalesce(m.descricao, ''))), public._fn_palavra_do_credor(f.nome)) > 0) as nome_casa,
      (abs(abs(t.valor) - abs(m.valor)) < 0.005) as valor_igual
      from public.financeiro_lancamentos_v2 t$b1$);
  n := (length(b) - length(replace(b, $a2$            -- regra de financiamento
            or fi.lancamento_id is not null)$a2$, ''))) / length($a2$            -- regra de financiamento
            or fi.lancamento_id is not null)$a2$);
  IF n <> 1 THEN RAISE EXCEPTION 'CONC-EXATO-01: a âncora 2 aparece % vezes — nada mudou', n; END IF;
  b := replace(b, $a2$            -- regra de financiamento
            or fi.lancamento_id is not null)$a2$, $b2$            -- regra de financiamento
            or fi.lancamento_id is not null
            -- CONC-EXATO-01 (1): vencimento ESTIMADO = a janela vai da emissão (competência) até emissão + 90; a data só ordena
            or (t.vencimento_origem = 'estimado' and m.data_movimento between t.data_competencia and t.data_competencia + 90))$b2$);
  n := (length(b) - length(replace(b, $a3$          -- regra de financiamento
          or fi.lancamento_id is not null
           )$a3$, ''))) / length($a3$          -- regra de financiamento
          or fi.lancamento_id is not null
           )$a3$);
  IF n <> 1 THEN RAISE EXCEPTION 'CONC-EXATO-01: a âncora 3 aparece % vezes — nada mudou', n; END IF;
  b := replace(b, $a3$          -- regra de financiamento
          or fi.lancamento_id is not null
           )$a3$, $b3$          -- regra de financiamento
          or fi.lancamento_id is not null
          -- CONC-EXATO-01 (1)
          or (t.vencimento_origem = 'estimado' and m.data_movimento between t.data_competencia and t.data_competencia + 90)
           )$b3$);
  n := (length(b) - length(replace(b, $a4$       and (t.conta_efetiva_id = m.conta_bancaria_id
            or (p_ampliado and t.status_transacao in ('previsto', 'agendado', 'programado') and t.data_pagamento is null))$a4$, ''))) / length($a4$       and (t.conta_efetiva_id = m.conta_bancaria_id
            or (p_ampliado and t.status_transacao in ('previsto', 'agendado', 'programado') and t.data_pagamento is null))$a4$);
  IF n <> 1 THEN RAISE EXCEPTION 'CONC-EXATO-01: a âncora 4 aparece % vezes — nada mudou', n; END IF;
  b := replace(b, $a4$       and (t.conta_efetiva_id = m.conta_bancaria_id
            or (p_ampliado and t.status_transacao in ('previsto', 'agendado', 'programado') and t.data_pagamento is null))$a4$, $b4$       and (t.conta_efetiva_id = m.conta_bancaria_id
            or (p_ampliado and t.status_transacao in ('previsto', 'agendado', 'programado') and t.data_pagamento is null)
            -- CONC-EXATO-01 (2): conta ESTIMADA não é exigida (a mesma conta só sobe na ordem)
            or t.conta_origem = 'estimado')$b4$);
  n := (length(b) - length(replace(b, $a5$        and not b.doc_aberto
        and b.parcela_id is null) as fora_da_janela,$a5$, ''))) / length($a5$        and not b.doc_aberto
        and b.parcela_id is null) as fora_da_janela,$a5$);
  IF n <> 1 THEN RAISE EXCEPTION 'CONC-EXATO-01: a âncora 5 aparece % vezes — nada mudou', n; END IF;
  b := replace(b, $a5$        and not b.doc_aberto
        and b.parcela_id is null) as fora_da_janela,$a5$, $b5$        and not b.doc_aberto
        and b.parcela_id is null
        and not (b.venc_estimado and b.mov_data between b.competencia and b.competencia + 90)) as fora_da_janela,$b5$);
  n := (length(b) - length(replace(b, $a6$      (abs(b.delta_valor) <= 0.01 and b.documento_casa is not null)      as exata
      from base b$a6$, ''))) / length($a6$      (abs(b.delta_valor) <= 0.01 and b.documento_casa is not null)      as exata
      from base b$a6$);
  IF n <> 1 THEN RAISE EXCEPTION 'CONC-EXATO-01: a âncora 6 aparece % vezes — nada mudou', n; END IF;
  b := replace(b, $a6$      (abs(b.delta_valor) <= 0.01 and b.documento_casa is not null)      as exata
      from base b$a6$, $b6$      -- CONC-EXATO-01: EXATO = valor igual (meio centavo) e — sem nada estimado — mesma conta e até 3 dias, QUALQUER status (o realizado sem
      -- extrato também); com vencimento/conta ESTIMADO, valor + fornecedor que confere (CNPJ do texto do banco ou o nome). O de antes
      -- (valor + CNPJ, qualquer banco) segue exato. O nome nunca faz o exato sozinho.
      coalesce(b.valor_igual and (
          b.documento_casa is not null
       or (not b.venc_estimado and not b.conta_estimada and not b.outra_conta and b.delta_dias <= 3)
       or ((b.venc_estimado or b.conta_estimada) and b.nome_casa)), false)         as exata,   -- NULL nunca (no DESC iria ao topo)
      -- PROVÁVEL · data/conta estimada: valor igual e algo estimado, sem o fornecedor que confere (logo abaixo dos exatos; nunca em lote)
      coalesce(b.valor_igual and (b.venc_estimado or b.conta_estimada) and b.documento_casa is null and not b.nome_casa, false) as provavel_estimado,
      -- a parcela de contrato longe (> 60 dias) e de valor diferente vai para o fim
      coalesce(b.parcela_id is not null and b.delta_dias > 60 and not b.valor_igual, false) as parcela_longe,
      coalesce(b.nome_casa and date_trunc('month', b.data_referencia) = date_trunc('month', b.mov_data::timestamp), false) as mesmo_fornecedor_mes
      from base b$b6$);
  n := (length(b) - length(replace(b, $a7$    select p.*, row_number() over (order by (p_ampliado and p.exata) desc, p.score desc, p.delta_dias, p.id) as rn,$a7$, ''))) / length($a7$    select p.*, row_number() over (order by (p_ampliado and p.exata) desc, p.score desc, p.delta_dias, p.id) as rn,$a7$);
  IF n <> 1 THEN RAISE EXCEPTION 'CONC-EXATO-01: a âncora 7 aparece % vezes — nada mudou', n; END IF;
  b := replace(b, $a7$    select p.*, row_number() over (order by (p_ampliado and p.exata) desc, p.score desc, p.delta_dias, p.id) as rn,$a7$, $b7$    select p.*, row_number() over (order by p.exata desc, p.provavel_estimado desc, p.mesmo_fornecedor_mes desc, p.parcela_longe,
                                            p.delta_dias, p.score desc, p.id) as rn,$b7$);
  n := (length(b) - length(replace(b, $a8$  select
    p.id, p.descricao, p.favorecido, p.numero_documento, p.data_referencia,$a8$, ''))) / length($a8$  select
    p.id, p.descricao, p.favorecido, p.numero_documento, p.data_referencia,$a8$);
  IF n <> 1 THEN RAISE EXCEPTION 'CONC-EXATO-01: a âncora 8 aparece % vezes — nada mudou', n; END IF;
  b := replace(b, $a8$  select
    p.id, p.descricao, p.favorecido, p.numero_documento, p.data_referencia,$a8$, $b8$  select u.id, u.descricao, u.favorecido, u.numero_documento, u.data_referencia, u.valor, u.status, u.ja_conciliado, u.saldo, u.delta_valor,
         u.delta_dias, u.score, u.pre_marcado, u.ambiguo, u.indisponivel, u.motivo_indisponivel, u.transferencia_id, u.contraparte_nome,
         u.competencia, u.vencimento, u.pagamento, u.vencido, u.dias_atraso, u.conta_bancaria_id, u.conta_nome, u.outra_conta,
         u.documento_casa, u.exata, u.origem, u.parcela_id, u.parcela_rotulo, u.dias_uteis
    from (
  select
    p.id, p.descricao, p.favorecido, p.numero_documento, p.data_referencia,$b8$);
  n := (length(b) - length(replace(b, $a9$    round(p.valor, 2)::text, p.status,
    round(p.ja_conciliado, 2)::text, round(p.saldo, 2)::text,
    round(p.delta_valor, 2)::text, p.delta_dias, p.score,$a9$, ''))) / length($a9$    round(p.valor, 2)::text, p.status,
    round(p.ja_conciliado, 2)::text, round(p.saldo, 2)::text,
    round(p.delta_valor, 2)::text, p.delta_dias, p.score,$a9$);
  IF n <> 1 THEN RAISE EXCEPTION 'CONC-EXATO-01: a âncora 9 aparece % vezes — nada mudou', n; END IF;
  b := replace(b, $a9$    round(p.valor, 2)::text, p.status,
    round(p.ja_conciliado, 2)::text, round(p.saldo, 2)::text,
    round(p.delta_valor, 2)::text, p.delta_dias, p.score,$a9$, $b9$    round(p.valor, 2)::text as valor, p.status,
    round(p.ja_conciliado, 2)::text as ja_conciliado, round(p.saldo, 2)::text as saldo,
    round(p.delta_valor, 2)::text as delta_valor, p.delta_dias, p.score,$b9$);
  n := (length(b) - length(replace(b, $a10$    g.ambiguo, p.indisponivel,
    case when p.indisponivel
         then 'Lancamento ja conciliado integralmente — nada em aberto para vincular.'
    end,
    p.transferencia_id,$a10$, ''))) / length($a10$    g.ambiguo, p.indisponivel,
    case when p.indisponivel
         then 'Lancamento ja conciliado integralmente — nada em aberto para vincular.'
    end,
    p.transferencia_id,$a10$);
  IF n <> 1 THEN RAISE EXCEPTION 'CONC-EXATO-01: a âncora 10 aparece % vezes — nada mudou', n; END IF;
  b := replace(b, $a10$    g.ambiguo, p.indisponivel,
    case when p.indisponivel
         then 'Lancamento ja conciliado integralmente — nada em aberto para vincular.'
    end,
    p.transferencia_id,$a10$, $b10$    g.ambiguo, p.indisponivel,
    case when p.indisponivel
         then 'Lancamento ja conciliado integralmente — nada em aberto para vincular.'
    end as motivo_indisponivel,
    p.transferencia_id,$b10$);
  n := (length(b) - length(replace(b, $a11$        and t2.cancelado is not true
      limit 1),
    p.competencia, p.vencimento, p.pagamento,
    p.fora_da_janela and p.vencido,
    case when p.fora_da_janela and p.vencido then p.dias_atraso end,
    p.conta_id,
    (select coalesce(cb.nome_exibicao, cb.nome_conta) from public.financeiro_contas_bancarias cb where cb.id = p.conta_id),
    p.outra_conta, p.documento_casa, p.exata, 'lancamento'::text,
    p.parcela_id, p.parcela_rotulo, p.dias_uteis
    from pontuado p$a11$, ''))) / length($a11$        and t2.cancelado is not true
      limit 1),
    p.competencia, p.vencimento, p.pagamento,
    p.fora_da_janela and p.vencido,
    case when p.fora_da_janela and p.vencido then p.dias_atraso end,
    p.conta_id,
    (select coalesce(cb.nome_exibicao, cb.nome_conta) from public.financeiro_contas_bancarias cb where cb.id = p.conta_id),
    p.outra_conta, p.documento_casa, p.exata, 'lancamento'::text,
    p.parcela_id, p.parcela_rotulo, p.dias_uteis
    from pontuado p$a11$);
  IF n <> 1 THEN RAISE EXCEPTION 'CONC-EXATO-01: a âncora 11 aparece % vezes — nada mudou', n; END IF;
  b := replace(b, $a11$        and t2.cancelado is not true
      limit 1),
    p.competencia, p.vencimento, p.pagamento,
    p.fora_da_janela and p.vencido,
    case when p.fora_da_janela and p.vencido then p.dias_atraso end,
    p.conta_id,
    (select coalesce(cb.nome_exibicao, cb.nome_conta) from public.financeiro_contas_bancarias cb where cb.id = p.conta_id),
    p.outra_conta, p.documento_casa, p.exata, 'lancamento'::text,
    p.parcela_id, p.parcela_rotulo, p.dias_uteis
    from pontuado p$a11$, $b11$        and t2.cancelado is not true
      limit 1) as contraparte_nome,
    p.competencia, p.vencimento, p.pagamento,
    p.fora_da_janela and p.vencido as vencido,
    case when p.fora_da_janela and p.vencido then p.dias_atraso end as dias_atraso,
    p.conta_id as conta_bancaria_id,
    (select coalesce(cb.nome_exibicao, cb.nome_conta) from public.financeiro_contas_bancarias cb where cb.id = p.conta_id) as conta_nome,
    p.outra_conta, p.documento_casa, p.exata, 'lancamento'::text as origem,
    p.parcela_id, p.parcela_rotulo, p.dias_uteis,
    p.provavel_estimado as o_provavel, p.mesmo_fornecedor_mes as o_mesmo, p.parcela_longe as o_longe
    from pontuado p$b11$);
  n := (length(b) - length(replace(b, $a12$    null::uuid, null::text, null::int
    from notas n
   -- a ordem de hoje (vencido fora da janela · indisponível · score · Δ dias · id) com a exata antes do score: sem p_ampliado
   -- `exata` e `outra_conta` são sempre false (forn_doc e notas vazios), e a ordem fica a de hoje.
   -- 22 = vencido · 15 = indisponível · 28 = exata · 26 = outra conta (depois da do extrato)
   order by 22, 15, 28 desc, 26, 12 desc, 11, 1;$a12$, ''))) / length($a12$    null::uuid, null::text, null::int
    from notas n
   -- a ordem de hoje (vencido fora da janela · indisponível · score · Δ dias · id) com a exata antes do score: sem p_ampliado
   -- `exata` e `outra_conta` são sempre false (forn_doc e notas vazios), e a ordem fica a de hoje.
   -- 22 = vencido · 15 = indisponível · 28 = exata · 26 = outra conta (depois da do extrato)
   order by 22, 15, 28 desc, 26, 12 desc, 11, 1;$a12$);
  IF n <> 1 THEN RAISE EXCEPTION 'CONC-EXATO-01: a âncora 12 aparece % vezes — nada mudou', n; END IF;
  b := replace(b, $a12$    null::uuid, null::text, null::int
    from notas n
   -- a ordem de hoje (vencido fora da janela · indisponível · score · Δ dias · id) com a exata antes do score: sem p_ampliado
   -- `exata` e `outra_conta` são sempre false (forn_doc e notas vazios), e a ordem fica a de hoje.
   -- 22 = vencido · 15 = indisponível · 28 = exata · 26 = outra conta (depois da do extrato)
   order by 22, 15, 28 desc, 26, 12 desc, 11, 1;$a12$, $b12$    null::uuid, null::text, null::int,
    false, false, false
    from notas n
    ) u
   -- CONC-EXATO-01 (Gabriel 30/11 11:21): vencido fora da janela · indisponível · EXATOS (|Δ dias|) → prováveis com estimado → mesmo
   -- fornecedor no mês → o resto por |Δ dias| (a parcela de contrato longe e de valor diferente por último); a mesma conta antes da outra
   order by u.vencido, u.indisponivel, u.exata desc, u.o_provavel desc, u.o_mesmo desc, u.o_longe, u.outra_conta, u.delta_dias, u.score desc, u.id;$b12$);
  IF md5(b) IS DISTINCT FROM '2aadce91f0b107213089a7576f5497a8' THEN
    RAISE EXCEPTION 'CONC-EXATO-01: o corpo novo não é o testado (md5 %) — nada mudou', md5(b);
  END IF;
  EXECUTE $cab$CREATE OR REPLACE FUNCTION public.fn_candidatos_conciliacao(p_cliente_id uuid, p_extrato_id uuid, p_limite integer DEFAULT 10, p_ampliado boolean DEFAULT false)
 RETURNS TABLE(id uuid, descricao text, favorecido text, numero_documento text, data_referencia date, valor text, status text, ja_conciliado text, saldo text, delta_valor text, delta_dias integer, score integer, pre_marcado boolean, ambiguo boolean, indisponivel boolean, motivo_indisponivel text, transferencia_id uuid, contraparte_nome text, competencia date, vencimento date, pagamento date, vencido boolean, dias_atraso integer,
               conta_bancaria_id uuid, conta_nome text, outra_conta boolean, documento_casa text, exata boolean, origem text,
               parcela_id uuid, parcela_rotulo text, dias_uteis integer)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $cab$ || quote_literal(b);
END
$mig$;

REVOKE ALL ON FUNCTION public.fn_candidatos_conciliacao(uuid, uuid, integer, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_candidatos_conciliacao(uuid, uuid, integer, boolean) TO authenticated, service_role;