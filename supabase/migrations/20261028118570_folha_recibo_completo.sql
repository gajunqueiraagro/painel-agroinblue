-- FOLHA-RECIBO-COMPLETO-01 (Gabriel 24/11/2026 10:55, "FOLHA FUNCIONANDO — PRIORIDADE 1") — a regra do recibo completa, para todo cliente.
-- O QUE FAZ (fn_folha_recibos_aplicar, mesma assinatura; o retorno de hoje + campos novos):
--   1. 13º 1ª parcela: casa com "13º Salário 1ª Parcela%" (valor; vencimento = a data do recibo, se veio). Se o que casa é o 13º
--      GENÉRICO/INTEIRO ("Folha … 13", "13º" sem parcela — `_fn_folha_tipo` = '13º'), ele NÃO é sobrescrito: nasce o "13º Salário 1ª
--      Parcela <ano>" (cópia de conta, fazenda, classificação, fornecedor, forma, safra e funcionário dele; valor do recibo; vencimento = a
--      data do recibo ou 30/11) e ele vira "13º Salário 2ª Parcela <ano>", vencimento 20/12, valor = o da 1ª até o recibo da 2ª
--      (`dividir`). O parcelado ("1ª Parcela") manda sobre o genérico do mesmo funcionário. Vencimento no fim de semana = a sexta antes
--      (`_fn_folha_dia_util_ate(…, false)`).
--      A 2ª NUNCA é estimativa − 1ª (Gabriel 24/11 12:48): a estimativa antiga pode estar errada (ex.: 5/12 avos); o recibo da 2ª
--      corrige em dezembro. Provado no teste (genérico 3.200, recibo 1.500 → a 2ª = 1.500; M6/M7).
--   2. 13º 2ª parcela: casa SÓ com "13º Salário 2ª Parcela%" (o genérico deixou de entrar).
--   3. Mensal: o de hoje (o salário do mês; vencimento = a data do recibo, se veio).
--   4. Criar (o recibo sem lançamento, com "criar"): o molde é o SALÁRIO mais recente do mesmo funcionário; sem ele, o casado do
--      documento (o de hoje). Descrição do 13º = "13º Salário 1ª/2ª Parcela <ano>"; competência = a do documento. Sem molde: na prévia é
--      pendência 'sem_molde'; no aplicar recusa (como hoje).
--   5. Prévia por funcionário (Code 5, FILA 11:02): automaticos[] com acao, status, descrição/vencimento antes × depois e, no dividir, a
--      segunda; criar[] com descrição, vencimento, competência e molde. Simular de documento já aplicado devolve {ja_aplicado, documentos}
--      (o aplicar segue recusando com P0001).
--   6. fn_folha_recibos_desfazer volta também a DESCRIÇÃO e o VENCIMENTO (da 1ª edição desta via), não só o valor; o que nasceu é cancelado.
-- NÃO FAZ: não muda nenhum lançamento, funcionário ou documento (só as duas funções). Trilha: a de sempre (app.via folha-recibo:<md5>).
-- DESFAZER: recriar as duas funções da 118435 (fn_folha_recibos_aplicar) e da 118430 (fn_folha_recibos_desfazer).

set local lock_timeout = '2s';
set local statement_timeout = '60s';

do $g$
begin
  if md5(pg_get_functiondef('public.fn_folha_recibos_aplicar(uuid,uuid,jsonb,jsonb,boolean)'::regprocedure)) <> '6eb381a7accf1d2940e575876164e228'
     or md5(pg_get_functiondef('public.fn_folha_recibos_desfazer(uuid,text,text,boolean)'::regprocedure)) <> 'd32162a0d18a1b05f707547d1c381b6c' then
    raise exception 'FOLHA-RECIBO-COMPLETO-01: as funções de hoje não são as medidas (md5): nada gravado.';
  end if;
end $g$;

create or replace function public.fn_folha_recibos_aplicar(p_cliente uuid, p_entrada uuid, p_documento jsonb, p_itens jsonb, p_simular boolean)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v_md5 text := lower(p_documento->>'md5'); v_tipo text := p_documento->>'tipo'; v_comp text := p_documento->>'competencia';
  v_total numeric := round((p_documento->>'total')::numeric, 2); v_especie text; v_ini date; v_fim date; v_soma numeric;
  v_ano text; v_data date; v_venc1 date; v_venc2 date; v_desc1 text; v_desc2 text; v_meses int;
  i jsonb; v_k int := 0; v_nf int; v_nfe int; v_nl int; v_fid uuid; v_fmodo text; v_cand uuid; v_modo text; v_por text; v_gen boolean;
  l public.financeiro_lancamentos_v2; m public.financeiro_lancamentos_v2;
  v_forn uuid; v_novo uuid; v_lanc uuid; v_via text; v_doc uuid; v_dfid uuid; v_path text; v_pag text; v_antes numeric; v_criado boolean;
  v_auto jsonb := '[]'; v_pend jsonb := '[]'; v_casados uuid[] := '{}'; v_sem_recibo jsonb; v_sem_doc jsonb; v_docs jsonb := '[]';
begin
  if p_cliente is null or not folha_ok(p_cliente) then raise exception 'Sem acesso à folha deste cliente.' using errcode = '42501'; end if;
  if p_simular is null or coalesce(v_md5, '') !~ '^[0-9a-f]{32}$' or coalesce(v_tipo, '') not in ('mensal', '13_1', '13_2')
     or coalesce(v_comp, '') !~ '^[0-9]{4}-(0[1-9]|1[0-2])$' or v_total is null or jsonb_typeof(p_itens) is distinct from 'array'
     or jsonb_array_length(p_itens) = 0 or coalesce(p_documento->>'data', '2000-01-01') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
    raise exception 'Recibos: pedido inválido.' using errcode = '22023';
  end if;
  if p_entrada is not null and not exists (select 1 from entrada_arquivos where id = p_entrada and cliente_id = p_cliente) then
    raise exception 'sem acesso a este registro' using errcode = '42501';
  end if;
  v_via := 'folha-recibo:' || v_md5;
  if exists (select 1 from financeiro_lancamento_documentos d where d.cliente_id = p_cliente and not d.cancelado and d.observacao like v_via || '%')
     or exists (select 1 from folha_trilha t join folha_documentos d on d.id = t.registro_id
                 where t.cliente_id = p_cliente and t.via = v_via and t.tabela = 'folha_documentos' and t.acao = 'registrar' and d.cancelado_em is null)
     -- sem arquivo, a trilha do lançamento diz: aplicado depois do último desfazer
     or (select max(a.created_at) from audit_log a where a.cliente_id = p_cliente and a.via = v_via)
        > coalesce((select max(a.created_at) from audit_log a where a.cliente_id = p_cliente and a.via = v_via || ':desfazer'), '-infinity') then
    if p_simular then
      -- Code 5 (FILA 11:02): a prévia de um documento já aplicado diz o que ele gravou, em vez de recusar
      return jsonb_build_object('ok', true, 'simulado', true, 'ja_aplicado', true, 'documentos',
        (select coalesce(jsonb_agg(jsonb_build_object('documento_id', d.id, 'storage_path', d.storage_path, 'funcionario_id', d.funcionario_id,
                 'lancamento_id', d.lancamento_id) order by d.storage_path), '[]')
           from folha_trilha t join folha_documentos d on d.id = t.registro_id
          where t.cliente_id = p_cliente and t.via = v_via and t.tabela = 'folha_documentos' and t.acao = 'registrar' and d.cancelado_em is null));
    end if;
    raise exception 'Este documento do contador já foi aplicado (desfaça antes de aplicar de novo).' using errcode = 'P0001';
  end if;
  select coalesce(sum(round((x->>'valor')::numeric, 2)), 0) into v_soma from jsonb_array_elements(p_itens) x;
  if v_soma <> v_total then
    raise exception 'Os recibos somam % e o documento diz %: nada foi gravado.', v_soma, v_total using errcode = 'P0001';
  end if;
  v_ini := (v_comp || '-01')::date; v_fim := (v_ini + interval '1 month')::date;
  v_especie := case v_tipo when 'mensal' then 'holerite' else 'recibo_13' end;
  v_ano := left(v_comp, 4);
  v_data := nullif(p_documento->>'data', '')::date;
  v_desc1 := '13º Salário 1ª Parcela ' || v_ano; v_desc2 := '13º Salário 2ª Parcela ' || v_ano;
  v_venc1 := coalesce(v_data, _fn_folha_dia_util_ate((v_ano || '-11-30')::date, false));
  v_venc2 := _fn_folha_dia_util_ate((v_ano || '-12-20')::date, false);

  -- 0. os lançamentos do tipo nesta competência. 13º 1ª: o parcelado e o GENÉRICO (sem parcela: `generico`); 13º 2ª: SÓ o parcelado;
  --    mensal: o tipo 'Salário' da regra única (os ligados, e os sem ligação da conta Salários e Encargos)
  create temp table if not exists _rec_lc (id uuid, funcionario_id uuid, favorecido_id uuid, generico boolean) on commit drop;
  delete from _rec_lc where true;
  insert into _rec_lc
  select l2.id, l2.funcionario_id, l2.favorecido_id, v_tipo = '13_1' and l2.descricao not like '13º Salário _ª Parcela%'
    from financeiro_lancamentos_v2 l2 left join financeiro_plano_contas pc on pc.id = l2.plano_conta_id
   where l2.cliente_id = p_cliente and not coalesce(l2.cancelado, false) and l2.data_competencia >= v_ini and l2.data_competencia < v_fim
     and case v_tipo when '13_1' then (l2.descricao like '13º Salário 1ª Parcela%' or (_fn_folha_tipo(l2.descricao, pc.subcentro) = '13º' and l2.descricao not like '13º Salário _ª Parcela%'))
                     when '13_2' then l2.descricao like '13º Salário 2ª Parcela%'
                     else _fn_folha_tipo(l2.descricao, pc.subcentro) = 'Salário'
                          and (l2.funcionario_id is not null or pc.subcentro ilike 'Salários e Encargos%') end;

  -- 1. casar cada recibo (tudo lido antes de gravar). D-C2 a: o nome do recibo acha UM funcionário (exato manda sobre parcial) e o
  --    funcionário acha o lançamento ligado; sem lançamento ligado (ou sem funcionário), pelo nome do favorecido entre os sem ligação.
  --    O parcelado manda sobre o genérico: havendo os dois, só o parcelado conta.
  create temp table if not exists _recc (k int, item jsonb, lanc uuid, modo text, acao text, fid uuid, casou_por text, molde uuid) on commit drop;
  delete from _recc where true;
  for i in select * from jsonb_array_elements(p_itens) loop
    v_k := v_k + 1; v_fid := null; v_fmodo := null; v_cand := null; v_modo := null; v_por := null; v_nl := 0;
    select count(*) filter (where c.modo = 'exato'), count(*) into v_nfe, v_nf
      from (select _fn_folha_nome_casa(i->>'nome', f.nome) modo from folha_funcionarios f where f.cliente_id = p_cliente) c where c.modo is not null;
    if v_nfe > 1 or (v_nfe = 0 and v_nf > 1) then
      insert into _recc values (v_k, i, null, null, 'ambiguo', null, 'funcionario', null);
      continue;
    end if;
    if v_nf > 0 then
      select f.id, _fn_folha_nome_casa(i->>'nome', f.nome) into v_fid, v_fmodo from folha_funcionarios f
       where f.cliente_id = p_cliente and _fn_folha_nome_casa(i->>'nome', f.nome) = case when v_nfe = 1 then 'exato' else 'parcial' end;
    end if;
    if v_fid is not null and exists (select 1 from _rec_lc where funcionario_id = v_fid) then
      select count(*), (array_agg(id))[1] into v_nl, v_cand from _rec_lc
       where funcionario_id = v_fid and generico = not exists (select 1 from _rec_lc z where z.funcionario_id = v_fid and not z.generico);
      v_modo := v_fmodo; v_por := 'funcionario';
    else
      select count(*), (array_agg(c.id))[1], min(c.modo) into v_nl, v_cand, v_modo from (
        select b.*, bool_or(not b.generico) over () tem_parcela from (
          select r2.id, r2.generico, _fn_folha_nome_casa(i->>'nome', fo.nome) modo
            from _rec_lc r2 join financeiro_fornecedores fo on fo.id = r2.favorecido_id where r2.funcionario_id is null) b
         where b.modo is not null) c
       where c.generico = not c.tem_parcela;
      v_por := 'favorecido';
    end if;
    if v_nl = 1 then
      select generico into v_gen from _rec_lc where id = v_cand;
      insert into _recc values (v_k, i, v_cand, v_modo, case when v_gen then 'dividir' else 'casar' end, v_fid, v_por, null);
    elsif v_nl > 1 then
      insert into _recc values (v_k, i, null, null, 'ambiguo', v_fid, v_por, null);
    elsif coalesce((i->>'criar')::boolean, false) then
      insert into _recc values (v_k, i, null, null, 'criar', v_fid, null, null);
    else
      insert into _recc values (v_k, i, null, null, 'sem_lancamento', v_fid, null, null);
    end if;
  end loop;
  if exists (select lanc from _recc where lanc is not null group by lanc having count(*) > 1) then
    raise exception 'Dois recibos casaram com o mesmo lançamento: confira os nomes.' using errcode = 'P0001';
  end if;
  v_casados := array(select lanc from _recc where lanc is not null);
  -- o funcionário do documento: o casado; sem ele, o do lançamento; sem ele, o único funcionário com aquele favorecido
  update _recc r set fid = coalesce(r.fid, x.funcionario_id,
           (select min(f.id::text)::uuid from folha_funcionarios f where f.cliente_id = p_cliente and f.favorecido_id = x.favorecido_id having count(*) = 1))
    from financeiro_lancamentos_v2 x where x.id = r.lanc and r.fid is null;
  -- o molde do que nasce: o SALÁRIO mais recente do mesmo funcionário; sem ele, o casado mais comum do MESMO empregador (cei) neste
  -- documento; sem ele, o mais comum do documento. Sem molde: pendência (na prévia) / recusa (no aplicar)
  update _recc r set molde = coalesce(
      (select s.id from financeiro_lancamentos_v2 s left join financeiro_plano_contas pc on pc.id = s.plano_conta_id
        where r.fid is not null and s.cliente_id = p_cliente and s.funcionario_id = r.fid and not coalesce(s.cancelado, false)
          and _fn_folha_tipo(s.descricao, pc.subcentro) = 'Salário'
        order by s.data_competencia desc, s.created_at desc limit 1),
      (select x.lanc from _recc x join financeiro_lancamentos_v2 l2 on l2.id = x.lanc
        where x.acao in ('casar', 'dividir')
        order by (x.item->>'cei' is not distinct from r.item->>'cei') desc,
                 count(*) over (partition by l2.plano_conta_id, l2.fazenda_id, l2.conta_bancaria_id) desc, x.k
        limit 1))
   where r.acao = 'criar';
  if not p_simular and exists (select 1 from _recc where acao = 'criar' and molde is null) then
    raise exception 'Sem lançamento-molde para criar %.', (select item->>'nome' from _recc where acao = 'criar' and molde is null order by k limit 1)
      using errcode = 'P0001';
  end if;
  update _recc set acao = 'sem_molde' where acao = 'criar' and molde is null;

  -- 2. conferir os casados (estado do lançamento); o genérico que se divide tem de estar em aberto e fora do extrato
  for i in select to_jsonb(r) from _recc r where r.acao in ('casar', 'dividir') loop
    select * into l from financeiro_lancamentos_v2 where id = (i->>'lanc')::uuid for update;
    if i->>'acao' = 'dividir' and (l.status_transacao not in ('previsto', 'programado', 'agendado') or _fin_lancamento_casado_com_extrato(l.id)) then
      raise exception '%: o 13º inteiro já está % (ou conciliado): não o divido em parcelas: nada foi gravado.', i->'item'->>'nome', l.status_transacao using errcode = 'P0001';
    end if;
    if l.status_transacao not in ('previsto', 'programado', 'agendado') and l.valor <> round((i->'item'->>'valor')::numeric, 2) then
      raise exception '%: o lançamento já está % com outro valor (% × recibo %): nada foi gravado.', i->'item'->>'nome', l.status_transacao, l.valor, i->'item'->>'valor' using errcode = 'P0001';
    end if;
    if _fin_lancamento_casado_com_extrato(l.id) and l.valor <> round((i->'item'->>'valor')::numeric, 2) then
      raise exception '%: o lançamento está conciliado com outro valor: nada foi gravado.', i->'item'->>'nome' using errcode = 'P0001';
    end if;
    if exists (select 1 from financeiro_fechamentos ff where ff.cliente_id = p_cliente and ff.status_fechamento = 'fechado' and ff.ano_mes = to_char(l.data_competencia, 'YYYY-MM')) then
      raise exception 'O mês % está fechado: nada foi gravado.', to_char(l.data_competencia, 'MM/YYYY') using errcode = 'P0001';
    end if;
    v_auto := v_auto || jsonb_build_object('pagina', i->'item'->'paginas', 'nome', i->'item'->>'nome', 'lancamento_id', l.id, 'antes', l.valor,
      'depois', round((i->'item'->>'valor')::numeric, 2), 'nome_confere', i->>'modo', 'casou_por', i->>'casou_por', 'funcionario_id', i->>'fid',
      'acao', i->>'acao', 'status', l.status_transacao, 'descricao_antes', l.descricao,
      'descricao_depois', case when i->>'acao' = 'dividir' then v_desc1 else l.descricao end,
      'vencimento_antes', l.data_vencimento,
      'vencimento_depois', case when i->>'acao' = 'dividir' then v_venc1 else coalesce(v_data, l.data_vencimento) end,
      'segunda', case when i->>'acao' = 'dividir' then jsonb_build_object('lancamento_id', l.id, 'descricao', v_desc2,
                       'valor', round((i->'item'->>'valor')::numeric, 2), 'vencimento', v_venc2) end);
  end loop;
  select coalesce(jsonb_agg(jsonb_build_object('pagina', r.item->'paginas', 'nome', r.item->>'nome', 'valor', r.item->>'valor', 'pendencia', r.acao,
           'funcionario_id', r.fid) order by r.k), '[]')
    into v_pend from _recc r where r.acao in ('ambiguo', 'sem_lancamento', 'sem_molde');
  select coalesce(jsonb_agg(jsonb_build_object('lancamento_id', l2.id, 'nome', coalesce(fu.nome, f.nome), 'funcionario_id', l2.funcionario_id,
           'valor', l2.valor, 'pendencia', 'sem_recibo') order by coalesce(fu.nome, f.nome)), '[]')
    into v_sem_recibo
    from _rec_lc x join financeiro_lancamentos_v2 l2 on l2.id = x.id left join financeiro_fornecedores f on f.id = l2.favorecido_id
    left join folha_funcionarios fu on fu.id = l2.funcionario_id
   where not l2.id = any (v_casados) and (v_tipo <> 'mensal' or l2.funcionario_id is not null);
  -- o arquivo que não acha funcionário não se guarda (folha_documentos exige um): aparece na prévia
  select coalesce(jsonb_agg(jsonb_build_object('pagina', r.item->'paginas', 'nome', r.item->>'nome', 'motivo', 'sem funcionário no cadastro') order by r.k), '[]')
    into v_sem_doc from _recc r where r.acao in ('casar', 'dividir', 'criar') and r.fid is null and jsonb_typeof(r.item->'arquivo') = 'object';

  if p_simular then
    return jsonb_build_object('ok', true, 'simulado', true, 'automaticos', v_auto,
      'criar', (select coalesce(jsonb_agg(jsonb_build_object('nome', r.item->>'nome', 'valor', r.item->>'valor', 'funcionario_id', r.fid,
                  'molde_id', r.molde, 'descricao', case v_tipo when '13_1' then v_desc1 when '13_2' then v_desc2 else mo.descricao end,
                  'competencia', case when v_tipo = 'mensal' and mo.data_competencia >= v_ini and mo.data_competencia < v_fim then mo.data_competencia else v_ini end,
                  'vencimento', case v_tipo when '13_1' then v_venc1 when '13_2' then coalesce(v_data, v_venc2)
                                 else coalesce(v_data, mo.data_vencimento + make_interval(months => ((extract(year from v_ini) - extract(year from mo.data_competencia)) * 12
                                        + extract(month from v_ini) - extract(month from mo.data_competencia))::int)) end) order by r.k), '[]')
                  from _recc r join financeiro_lancamentos_v2 mo on mo.id = r.molde where r.acao = 'criar'),
      'pendencias', v_pend, 'sem_recibo', v_sem_recibo, 'documentos_sem_funcionario', v_sem_doc, 'soma', v_soma);
  end if;

  -- 3. gravar
  perform set_config('app.via', v_via, true);
  perform set_config('app.motivo', 'atualizado pelo recibo do contador · ' || coalesce(p_documento->>'nome', '') || ' · ' || to_char(now(), 'DD/MM/YYYY'), true);
  for i in select to_jsonb(r) from _recc r where r.acao in ('casar', 'dividir', 'criar') order by r.k loop
    v_criado := i->>'acao' in ('criar', 'dividir');
    v_antes := null;
    if i->>'acao' = 'criar' then
      select * into m from financeiro_lancamentos_v2 where id = (i->>'molde')::uuid;
      v_forn := m.favorecido_id;
      if (i->>'fid') is null or m.funcionario_id is distinct from (i->>'fid')::uuid then
        -- o molde é de outra pessoa: o fornecedor é o do nome do recibo
        v_forn := null;
        select f.id into v_forn from financeiro_fornecedores f
         where f.cliente_id = p_cliente and f.ativo and _fn_folha_nome_casa(i->'item'->>'nome', f.nome) = 'exato' order by f.created_at limit 1;
        if v_forn is null then
          insert into financeiro_fornecedores (cliente_id, nome, ativo, tipo_pessoa) values (p_cliente, btrim(i->'item'->>'nome'), true, 'PF') returning id into v_forn;
        end if;
      end if;
      v_meses := ((extract(year from v_ini) - extract(year from m.data_competencia)) * 12 + extract(month from v_ini) - extract(month from m.data_competencia))::int;
      insert into financeiro_lancamentos_v2 (cliente_id, fazenda_id, conta_bancaria_id, plano_conta_id, favorecido_id, descricao, valor, sinal, tipo_operacao,
             status_transacao, data_competencia, data_vencimento, forma_pagamento, cenario, safra_id, origem_lancamento, observacao, created_by, updated_by, funcionario_id)
      values (p_cliente, m.fazenda_id, m.conta_bancaria_id, m.plano_conta_id, v_forn,
             case v_tipo when '13_1' then v_desc1 when '13_2' then v_desc2 else m.descricao end,
             round((i->'item'->>'valor')::numeric, 2), m.sinal, m.tipo_operacao, 'previsto',
             case when v_tipo = 'mensal' and m.data_competencia >= v_ini and m.data_competencia < v_fim then m.data_competencia else v_ini end,
             case v_tipo when '13_1' then v_venc1 when '13_2' then coalesce(v_data, v_venc2)
                         else coalesce(v_data, m.data_vencimento + make_interval(months => v_meses)) end,
             m.forma_pagamento, m.cenario, case when v_tipo = 'mensal' and v_meses = 0 then m.safra_id end, 'manual',
             'criado pelo recibo do contador (' || coalesce(p_documento->>'nome', '') || ')', auth.uid(), auth.uid(), coalesce((i->>'fid')::uuid, m.funcionario_id))
      returning id into v_novo;
      update _recc set lanc = v_novo where k = (i->>'k')::int;
      v_lanc := v_novo;
    elsif i->>'acao' = 'dividir' then
      -- o 13º inteiro NÃO é sobrescrito: nasce a 1ª (o valor do recibo) e ele vira a 2ª (o valor da 1ª até o recibo da 2ª)
      select * into l from financeiro_lancamentos_v2 where id = (i->>'lanc')::uuid;
      v_antes := l.valor;
      insert into financeiro_lancamentos_v2 (cliente_id, fazenda_id, conta_bancaria_id, plano_conta_id, favorecido_id, descricao, valor, sinal, tipo_operacao,
             status_transacao, data_competencia, data_vencimento, forma_pagamento, cenario, safra_id, origem_lancamento, observacao, created_by, updated_by, funcionario_id)
      values (p_cliente, l.fazenda_id, l.conta_bancaria_id, l.plano_conta_id, l.favorecido_id, v_desc1, round((i->'item'->>'valor')::numeric, 2), l.sinal,
             l.tipo_operacao, 'previsto', l.data_competencia, v_venc1, l.forma_pagamento, l.cenario, l.safra_id, 'manual',
             'criado pelo recibo do contador (' || coalesce(p_documento->>'nome', '') || ') · a 1ª parcela do 13º', auth.uid(), auth.uid(),
             coalesce(l.funcionario_id, (i->>'fid')::uuid))
      returning id into v_novo;
      update financeiro_lancamentos_v2 set descricao = v_desc2, data_vencimento = v_venc2, valor = round((i->'item'->>'valor')::numeric, 2), updated_by = auth.uid()
       where id = l.id;
      update _recc set lanc = v_novo where k = (i->>'k')::int;
      v_lanc := v_novo;
    else
      v_lanc := (i->>'lanc')::uuid;
      select abs(valor) into v_antes from financeiro_lancamentos_v2 where id = v_lanc;
      update financeiro_lancamentos_v2 set valor = round((i->'item'->>'valor')::numeric, 2), data_vencimento = coalesce(v_data, data_vencimento), updated_by = auth.uid()
       where id = v_lanc and (valor <> round((i->'item'->>'valor')::numeric, 2) or (v_data is not null and data_vencimento is distinct from v_data));
    end if;
    -- D-C5 a: UM registro em folha_documentos (funcionário + lançamento); a Caixa sobe o PDF no caminho devolvido
    v_dfid := (i->>'fid')::uuid;
    if jsonb_typeof(i->'item'->'arquivo') = 'object' and v_dfid is not null then
      v_pag := regexp_replace(coalesce(case jsonb_typeof(i->'item'->'paginas') when 'array' then i->'item'->'paginas'->>0 else i->'item'->>'paginas' end, ''), '[^0-9]', '', 'g');
      if v_pag = '' then v_pag := 'i' || (i->>'k'); end if;
      v_path := p_cliente::text || '/' || v_md5 || '-p' || v_pag || '.pdf';
      insert into folha_documentos (cliente_id, funcionario_id, lancamento_id, especie, nome, storage_path, tipo, tamanho_bytes, md5, entrada_arquivo_id, enviado_por)
      values (p_cliente, v_dfid, v_lanc, v_especie, coalesce(nullif(btrim(i->'item'->'arquivo'->>'nome'), ''), 'recibo-p' || v_pag || '.pdf'), v_path,
              'application/pdf', nullif(i->'item'->'arquivo'->>'tamanho', '')::bigint,
              case when lower(i->'item'->'arquivo'->>'md5') ~ '^[0-9a-f]{32}$' then lower(i->'item'->'arquivo'->>'md5') end, p_entrada, auth.uid())
      returning id into v_doc;
      perform _fn_folha_trilha(p_cliente, 'folha_documentos', v_doc, 'registrar', jsonb_build_object('valor', v_antes, 'criado', v_criado),
        jsonb_build_object('especie', v_especie, 'funcionario_id', v_dfid, 'lancamento_id', v_lanc, 'valor', round((i->'item'->>'valor')::numeric, 2),
                           'tipo', v_tipo, 'competencia', v_comp, 'paginas', i->'item'->'paginas', 'documento_md5', v_md5,
                           'documento_nome', p_documento->>'nome', 'casou_por', i->>'casou_por', 'entrada', p_entrada, 'acao', i->>'acao'), null);
      v_docs := v_docs || jsonb_build_object('documento_id', v_doc, 'bucket', 'folha-documentos', 'storage_path', v_path, 'nome', i->'item'->>'nome',
                                             'paginas', i->'item'->'paginas', 'funcionario_id', v_dfid, 'lancamento_id', v_lanc);
    end if;
  end loop;
  return jsonb_build_object('ok', true, 'simulado', false, 'automaticos', v_auto,
    'criados', (select coalesce(jsonb_agg(jsonb_build_object('nome', r.item->>'nome', 'lancamento_id', r.lanc, 'acao', r.acao)), '[]') from _recc r where r.acao in ('criar', 'dividir')),
    'pendencias', v_pend, 'sem_recibo', v_sem_recibo, 'documentos', v_docs, 'documentos_sem_funcionario', v_sem_doc, 'soma', v_soma);
end $function$;

create or replace function public.fn_folha_recibos_desfazer(p_cliente uuid, p_md5 text, p_motivo text, p_simular boolean)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v_via text := 'folha-recibo:' || lower(coalesce(p_md5, '')); r record; v_valores int := 0; v_criados int := 0; v_docs int := 0;
begin
  if p_cliente is null or not folha_ok(p_cliente) then raise exception 'Sem acesso à folha deste cliente.' using errcode = '42501'; end if;
  if p_simular is null or nullif(btrim(coalesce(p_motivo, '')), '') is null then raise exception 'Informe o motivo.' using errcode = 'P0001'; end if;
  create temp table if not exists _rec_docs (id uuid) on commit drop;
  delete from _rec_docs where true;
  insert into _rec_docs select d.id from folha_trilha t join folha_documentos d on d.id = t.registro_id
   where t.cliente_id = p_cliente and t.via = v_via and t.tabela = 'folha_documentos' and t.acao = 'registrar' and d.cancelado_em is null;
  if not exists (select 1 from audit_log a where a.cliente_id = p_cliente and a.via = v_via)
     and not exists (select 1 from financeiro_lancamento_documentos d where d.cliente_id = p_cliente and not d.cancelado and d.observacao like v_via || '%')
     and not exists (select 1 from _rec_docs) then
    raise exception 'Nada aplicado por este documento.' using errcode = 'P0001';
  end if;
  -- os tocados: não podem ter sido pagos/conciliados depois
  for r in select distinct l.id, l.status_transacao from audit_log a join financeiro_lancamentos_v2 l on l.id = a.registro_id
            where a.cliente_id = p_cliente and a.via = v_via and a.tabela_origem = 'financeiro_lancamentos_v2' loop
    if r.status_transacao not in ('previsto', 'programado', 'agendado') or _fin_lancamento_casado_com_extrato(r.id) then
      raise exception 'Um lançamento deste documento já foi pago ou conciliado: desfaça isso antes.' using errcode = 'P0001';
    end if;
  end loop;
  select count(*) filter (where a.acao <> 'criou'), count(*) filter (where a.acao = 'criou') into v_valores, v_criados
    from (select distinct on (a.registro_id) a.registro_id, a.acao from audit_log a
           where a.cliente_id = p_cliente and a.via = v_via and a.tabela_origem = 'financeiro_lancamentos_v2' order by a.registro_id, a.created_at) a;
  select count(*) + (select count(*) from _rec_docs) into v_docs
    from financeiro_lancamento_documentos d where d.cliente_id = p_cliente and not d.cancelado and d.observacao like v_via || '%';
  if p_simular then return jsonb_build_object('ok', true, 'simulado', true, 'valores', v_valores, 'criados', v_criados, 'documentos', v_docs); end if;

  perform set_config('app.via', v_via || ':desfazer', true);
  perform set_config('app.motivo', btrim(p_motivo), true);
  update financeiro_lancamento_documentos set cancelado = true, cancelado_em = now(), cancelado_por = auth.uid(), cancelado_motivo = btrim(p_motivo)
   where cliente_id = p_cliente and not cancelado and observacao like v_via || '%';
  -- os recibos em folha_documentos: cancelados com o motivo (nunca apagados), com trilha
  update folha_documentos set cancelado_em = now(), cancelado_por = auth.uid(), cancelado_motivo = btrim(p_motivo)
   where id in (select id from _rec_docs) and cancelado_em is null;
  for r in select id from _rec_docs loop
    perform _fn_folha_trilha(p_cliente, 'folha_documentos', r.id, 'cancelar', null, jsonb_build_object('documento_md5', lower(p_md5)), p_motivo);
  end loop;
  -- o de ANTES = o dados_anteriores da 1ª edição desta via: valor, descrição e vencimento (o 13º inteiro que virou 2ª volta a ser ele)
  for r in select distinct on (a.registro_id) a.registro_id, a.acao, (a.dados_anteriores->>'valor')::numeric valor_antes,
                  a.dados_anteriores->>'descricao' desc_antes, (a.dados_anteriores->>'data_vencimento')::date venc_antes
             from audit_log a
            where a.cliente_id = p_cliente and a.via = v_via and a.tabela_origem = 'financeiro_lancamentos_v2' order by a.registro_id, a.created_at loop
    if r.acao = 'criou' then
      update financeiro_lancamentos_v2 set cancelado = true, cancelado_em = now(), cancelado_por = auth.uid(), cancelado_motivo = btrim(p_motivo)
       where id = r.registro_id and not coalesce(cancelado, false);
    elsif r.valor_antes is not null or r.desc_antes is not null or r.venc_antes is not null then
      update financeiro_lancamentos_v2 set valor = coalesce(r.valor_antes, valor), descricao = coalesce(r.desc_antes, descricao),
             data_vencimento = coalesce(r.venc_antes, data_vencimento), updated_by = auth.uid()
       where id = r.registro_id;
    end if;
  end loop;
  return jsonb_build_object('ok', true, 'simulado', false, 'valores', v_valores, 'criados', v_criados, 'documentos', v_docs);
end $function$;

do $chegada$
begin
  if has_function_privilege('anon', 'public.fn_folha_recibos_aplicar(uuid,uuid,jsonb,jsonb,boolean)', 'execute')
     or has_function_privilege('anon', 'public.fn_folha_recibos_desfazer(uuid,text,text,boolean)', 'execute')
     or not has_function_privilege('authenticated', 'public.fn_folha_recibos_aplicar(uuid,uuid,jsonb,jsonb,boolean)', 'execute')
     or not has_function_privilege('authenticated', 'public.fn_folha_recibos_desfazer(uuid,text,text,boolean)', 'execute') then
    raise exception 'FOLHA-RECIBO-COMPLETO-01: as funções não chegaram fechadas.';
  end if;
end $chegada$;
