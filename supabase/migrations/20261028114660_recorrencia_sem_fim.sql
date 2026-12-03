-- RECORRENCIA-MODAL-02 D4 · 20261028114660 — a recorrência SEM FIM (Code 2; mock aprovado, Gabriel 03/12 06:45). Depende da 114650.
-- · Marca nova `financeiro_recorrencias.sem_fim` (padrão false). A `data_fim` continua obrigatória e passa a ser, na sem fim, o HORIZONTE que
--   anda: a cada Gerar ela vai ao último dia de daqui a 11 meses (12 meses à frente contando o atual) — nunca recua.
--   Por quê assim e não `data_fim` vazia: a vigência (`data_fim`) é lida por 6 funções (gerar, a gerar, vagas, propagar, fora da vigência,
--   criar do lançamento); com o horizonte gravado, só 2 mudam e as outras seguem certas sem patch.
-- · `fn_recorrencia_gerar`: na sem fim, o fim em memória anda antes da janela; gravando (não simulando), a `data_fim` anda no banco.
-- · `fn_recorrencias_a_gerar`: na sem fim, a janela vai até o horizonte de hoje (o aviso "a gerar" aparece quando o mês vira).
-- · Encurtar/cancelar segue pela `fn_recorrencia_fora_da_vigencia` (P154): a tela desmarca a sem fim e grava o fim escolhido.
-- · Patches guardados pelo md5 (o do gerar é o de DEPOIS da 114650); cada âncora casa 1 vez.
set local lock_timeout = '2s';

alter table public.financeiro_recorrencias add column sem_fim boolean not null default false;

do $$
declare d text; a text; b text; n int;
begin
  -- (1) gerar: o horizonte da sem fim anda
  d := pg_get_functiondef('public.fn_recorrencia_gerar(uuid, date, boolean)'::regprocedure);
  if md5(d) <> '0eb696fc0fb1dc3372e52358da9055f2' then raise exception 'REC 114660: fn_recorrencia_gerar mudou (md5 %; a 114650 entrou?).', md5(d); end if;
  a := $A$  IF NOT v_r.ativo THEN RAISE EXCEPTION 'recorrencia cancelada nao gera'; END IF;$A$;
  b := $B$  IF NOT v_r.ativo THEN RAISE EXCEPTION 'recorrencia cancelada nao gera'; END IF;

  -- RECORRENCIA-MODAL-02 D4 (114660): SEM FIM = o fim anda até o último dia de daqui a 11 meses (12 à frente com o atual); nunca recua.
  IF v_r.sem_fim THEN
    v_r.data_fim := greatest(v_r.data_fim, (date_trunc('month', current_date) + interval '12 months' - interval '1 day')::date);
    IF NOT p_simular THEN
      UPDATE public.financeiro_recorrencias SET data_fim = v_r.data_fim, updated_at = now(), updated_by = v_uid
       WHERE id = v_r.id AND data_fim < v_r.data_fim;
    END IF;
  END IF;$B$;
  n := (length(d) - length(replace(d, a, ''))) / length(a); if n <> 1 then raise exception 'REC 114660: âncora do gerar casa % vezes.', n; end if;
  execute replace(d, a, b);

  -- (2) a gerar: a janela da sem fim vai até o horizonte de hoje
  d := pg_get_functiondef('public.fn_recorrencias_a_gerar(uuid, date)'::regprocedure);
  if md5(d) <> '39e226b0473de4fed4e0cfb5a4d47824' then raise exception 'REC 114660: fn_recorrencias_a_gerar mudou (md5 %).', md5(d); end if;
  a := $A$date_trunc('month', rr.data_fim)::date AS v_fim$A$;
  b := $B$CASE WHEN rr.sem_fim THEN greatest(date_trunc('month', rr.data_fim)::date, (date_trunc('month', p_hoje) + interval '11 months')::date)
                ELSE date_trunc('month', rr.data_fim)::date END AS v_fim$B$;
  n := (length(d) - length(replace(d, a, ''))) / length(a); if n <> 1 then raise exception 'REC 114660: âncora do a gerar casa % vezes.', n; end if;
  execute replace(d, a, b);
end $$;
