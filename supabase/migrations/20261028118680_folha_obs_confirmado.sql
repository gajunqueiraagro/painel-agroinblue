-- FOLHA-OBS-CONFIRMADO-01 (Gabriel 24/11/2026 17:27, item 3) — a Observação do lançamento diz de onde veio o valor. Hoje o aplicar só
-- escreve a Observação de quem ele CRIA ("criado pelo recibo do contador (<arquivo>)"); no casar e no completar a estimativa da F8
-- ("estimado: 50% do salário (…) × N/12 avos — confirmar pelo recibo do contador (F8, 18/11/2026)") fica, e o valor já é o do recibo.
--   (1) fn_folha_recibos_aplicar: ao registrar a página (folha_documentos), a estimativa vira "confirmado pelo recibo do contador
--       (<arquivo>, pág. N)"; o "criado pelo recibo do contador (<arquivo>)" ganha a página. Outra Observação (escrita à mão) fica.
--   (2) fn_folha_recibos_desfazer: volta também a Observação (a trilha do lançamento guarda a linha inteira de antes).
--   (3) Os 22 de hoje (NJ 19: 18 estimados + 1 criado; Vera 3 criados) pela mesma regra, com a via do recibo de cada um — o desfazer
--       daquele recibo volta a Observação de antes também. Autor = o usuário do Gabriel.
-- Corpo grande: patch guardado por md5 (as âncoras casam 1 vez cada). DESFAZER: recriar as duas funções com o texto de antes (o md5
-- guardado aqui) e a Observação dos 22 pela trilha (audit_log, via folha-recibo:<md5>).

set local lock_timeout = '2s';
set local statement_timeout = '30s';

do $m$
declare
  a text := pg_get_functiondef('public.fn_folha_recibos_aplicar(uuid,uuid,jsonb,jsonb,boolean)'::regprocedure);
  d text := pg_get_functiondef('public.fn_folha_recibos_desfazer(uuid,text,text,boolean)'::regprocedure);
  a1 constant text := $p$      returning id into v_doc;
$p$;
  a1n constant text := $p$      returning id into v_doc;
      -- FOLHA-OBS-CONFIRMADO-01: a estimativa vira "confirmado pelo recibo do contador (<arquivo>, pág. N)"; o criado ganha a página
      update financeiro_lancamentos_v2 set observacao = case
               when observacao ~* '^estimado:.*confirmar pelo recibo do contador'
                 then left('confirmado pelo recibo do contador (' || coalesce(p_documento->>'nome', '')
                           || case when v_pag ~ '^[0-9]+$' then ', pág. ' || v_pag else '' end || ')', 500)
               else left(replace(observacao, 'criado pelo recibo do contador (' || coalesce(p_documento->>'nome', '') || ')',
                                 'criado pelo recibo do contador (' || coalesce(p_documento->>'nome', '') || ', pág. ' || v_pag || ')'), 500) end,
             updated_by = auth.uid()
       where id = v_lanc and (observacao ~* '^estimado:.*confirmar pelo recibo do contador'
              or (v_pag ~ '^[0-9]+$' and strpos(observacao, 'criado pelo recibo do contador (' || coalesce(p_documento->>'nome', '') || ')') = 1));
$p$;
  d1 constant text := $p$a.dados_anteriores->>'status_transacao' status_antes
$p$;
  d1n constant text := $p$a.dados_anteriores->>'status_transacao' status_antes,
                  a.dados_anteriores ? 'observacao' tem_obs, a.dados_anteriores->>'observacao' obs_antes
$p$;
  d2 constant text := $p$status_transacao = coalesce(r.status_antes, status_transacao), updated_by = auth.uid()$p$;
  d2n constant text := $p$status_transacao = coalesce(r.status_antes, status_transacao),
             observacao = case when r.tem_obs then r.obs_antes else observacao end, updated_by = auth.uid()$p$;
begin
  if md5(a) <> 'a7e18d427317bc292fc92c284fa654af' or md5(d) <> '3dbda5f8f7a5d187722efe454e00572d' then
    raise exception 'FOLHA-OBS-CONFIRMADO-01: as funções de hoje não são as medidas (md5): nada gravado.';
  end if;
  if (length(a) - length(replace(a, a1, ''))) / length(a1) <> 1 or (length(d) - length(replace(d, d1, ''))) / length(d1) <> 1
     or (length(d) - length(replace(d, d2, ''))) / length(d2) <> 1 then
    raise exception 'FOLHA-OBS-CONFIRMADO-01: uma âncora não casa 1 vez: nada gravado.';
  end if;
  execute replace(a, a1, a1n);
  execute replace(replace(d, d1, d1n), d2, d2n);
end $m$;

do $dados$
declare
  c_autor constant uuid := '7bd0b6ad-2527-4be1-af58-f2cc0c0edd8e';
  r record; v_n int := 0; v_nova text;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', c_autor, 'role', 'authenticated')::text, true);
  for r in
    select l.id, l.cliente_id, l.observacao, t.via, t.depois->>'documento_nome' arq, substring(fd.storage_path from '-p([0-9]+)\.pdf$') pag
      from folha_documentos fd
      join folha_trilha t on t.registro_id = fd.id and t.tabela = 'folha_documentos' and t.acao = 'registrar'
      join financeiro_lancamentos_v2 l on l.id = fd.lancamento_id
     where fd.cancelado_em is null and not coalesce(l.cancelado, false)
       and l.cliente_id in ('f2d67cd4-24d0-456f-a079-a3281dcce7fd', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890')
       and t.via in ('folha-recibo:b4f9b4e017d8eac1dea9372224f6cc0f', 'folha-recibo:2ebcb628f1e28640b0b806e1ca794a99')
  loop
    if r.pag is null or r.arq is null then raise exception 'FOLHA-OBS-CONFIRMADO-01: sem página/arquivo (%): nada gravado.', r.id; end if;
    v_nova := case
      when r.observacao ~* '^estimado:.*confirmar pelo recibo do contador' then 'confirmado pelo recibo do contador (' || r.arq || ', pág. ' || r.pag || ')'
      when strpos(r.observacao, 'criado pelo recibo do contador (' || r.arq || ')') = 1
        then replace(r.observacao, 'criado pelo recibo do contador (' || r.arq || ')', 'criado pelo recibo do contador (' || r.arq || ', pág. ' || r.pag || ')')
    end;
    if v_nova is null then raise exception 'FOLHA-OBS-CONFIRMADO-01: Observação fora do medido (%): nada gravado.', r.id; end if;
    perform set_config('app.via', r.via, true);
    update financeiro_lancamentos_v2 set observacao = left(v_nova, 500), updated_by = c_autor where id = r.id and cliente_id = r.cliente_id;
    v_n := v_n + 1;
  end loop;
  perform set_config('app.via', '', true);
  if v_n <> 22 then raise exception 'FOLHA-OBS-CONFIRMADO-01: % lançamentos (o medido era 22): nada gravado.', v_n; end if;
  if (select count(*) from financeiro_lancamentos_v2 l join folha_documentos fd on fd.lancamento_id = l.id and fd.cancelado_em is null
       where l.observacao ~ '^(confirmado|criado) pelo recibo do contador \(.*, pág\. [0-9]+\)') <> 22 then
    raise exception 'FOLHA-OBS-CONFIRMADO-01: a Observação dos 22 não ficou como a regra: nada gravado.';
  end if;
end $dados$;
