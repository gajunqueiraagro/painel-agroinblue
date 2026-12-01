-- 119450 · FOLHA-MES-CLARA-01 F3 (Chat 30/11 17:22 · 01/12 11:25 "terminar o NJ"): o MÊS DA FOLHA de um lançamento é
-- coalesce(folha_competencia, data_competencia). A recorrência do NJ pôs a competência no mês do VENCIMENTO para 5 pessoas (o salário
-- de out, pago 03/11, está em 11/2026; o de nov, vence 05/12, em 12/2026): a Folha do mês mostrava o pago de out em nov e o recibo
-- mensal de nov batia no lançamento de out já realizado ("já está realizado com outro valor" — simulado em 01/12, nada gravado).
-- A coluna folha_competencia já existe (texto 'AAAA-MM', FOLHA-PREVISTO-01, única por funcionário; vazia no NJ); este patch só faz os 2 leitores da folha a respeitarem:
--   · fn_folha_recibos_aplicar — os lançamentos "desta competência" (o casamento do recibo);
--   · fn_folha_mes — a lista do mês e os encargos do mês.
-- Sem folha_competencia preenchida, nada muda (coalesce = data_competencia). O lote de dado que a preenche é separado (para no md5).
-- PATCH GUARDADO POR MD5: o corpo de hoje tem de ser o lido em 01/12 (senão aborta, nada muda); cada âncora casa UMA vez.
set local lock_timeout = '2s';
do $$
declare
  v_def text; v_novo text;
begin
  -- 1. fn_folha_recibos_aplicar
  v_def := pg_get_functiondef('public.fn_folha_recibos_aplicar(uuid,uuid,jsonb,jsonb,boolean)'::regprocedure);
  if md5(v_def) <> '8bcdde6e59d6166b71e0245856d486e7' then
    raise exception '119450: fn_folha_recibos_aplicar mudou desde 01/12 (md5 %) — nada aplicado', md5(v_def);
  end if;
  if (length(v_def) - length(replace(v_def, 'l2.data_competencia >= v_ini and l2.data_competencia < v_fim', ''))) / length('l2.data_competencia >= v_ini and l2.data_competencia < v_fim') <> 1 then
    raise exception '119450: a âncora de fn_folha_recibos_aplicar não casa 1 vez — nada aplicado';
  end if;
  v_novo := replace(v_def, 'l2.data_competencia >= v_ini and l2.data_competencia < v_fim',
    'coalesce((l2.folha_competencia || ''-01'')::date, l2.data_competencia) >= v_ini and coalesce((l2.folha_competencia || ''-01'')::date, l2.data_competencia) < v_fim');
  execute v_novo;

  -- 2. fn_folha_mes (a lista do mês e os encargos do mês)
  v_def := pg_get_functiondef('public.fn_folha_mes(uuid,text,text)'::regprocedure);
  if md5(v_def) <> 'cfe8582a1746932e8c8d5465f7a12ba3' then
    raise exception '119450: fn_folha_mes mudou desde 01/12 (md5 %) — nada aplicado', md5(v_def);
  end if;
  if (length(v_def) - length(replace(v_def, 'l.data_competencia >= v_ini and l.data_competencia < v_fim', ''))) / length('l.data_competencia >= v_ini and l.data_competencia < v_fim') <> 1
     or (length(v_def) - length(replace(v_def, 'x.data_competencia >= v_ini and x.data_competencia < v_fim', ''))) / length('x.data_competencia >= v_ini and x.data_competencia < v_fim') <> 1 then
    raise exception '119450: as âncoras de fn_folha_mes não casam 1 vez cada — nada aplicado';
  end if;
  v_novo := replace(replace(v_def,
    'l.data_competencia >= v_ini and l.data_competencia < v_fim',
    'coalesce((l.folha_competencia || ''-01'')::date, l.data_competencia) >= v_ini and coalesce((l.folha_competencia || ''-01'')::date, l.data_competencia) < v_fim'),
    'x.data_competencia >= v_ini and x.data_competencia < v_fim',
    'coalesce((x.folha_competencia || ''-01'')::date, x.data_competencia) >= v_ini and coalesce((x.folha_competencia || ''-01'')::date, x.data_competencia) < v_fim');
  execute v_novo;
end $$;
