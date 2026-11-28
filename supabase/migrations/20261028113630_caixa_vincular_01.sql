-- CAIXA-VINCULAR-01 (mock aprovado pelo Gabriel 28/11 06:03) — "Vincular a um lançamento…" em TODA linha da Caixa de entrada. O arquivo que
-- não é boleto nem nota (folha, guia sem código, recibo, contrato…) passa a poder ser ANEXADO a um lançamento escolhido pelo usuário e sair
-- para Resolvidos. Hoje isso não existe: `fn_entrada_resolver` só aceita boleto (com o boleto), nota (com o lançamento) e folha (sem
-- lançamento), e a linha fica para sempre em "A resolver" com só "Ignorar".
-- O que muda, e só isso:
--   1. o estado novo 'vinculado' na `entrada_arquivos` (sempre COM o lançamento; o arquivo já é anexado ao lançamento pela tela, com o
--      gravador de sempre `fin_documento_registrar`);
--   2. `fn_entrada_resolver` aceita 'vinculado' (exige o lançamento, do mesmo cliente);
--   3. `fn_entrada_voltar` (o Desfazer de Resolvidos) e `_fn_entrada_ignorar` tratam 'vinculado' como os outros resolvidos;
--   4. `fn_entrada_resolvidos` mostra o lançamento do 'vinculado' (como o da nota).
-- O resto de cada função é byte a byte o de antes. Nenhum dado de cliente muda (nenhuma linha está em 'vinculado' hoje). Permissões iguais.
-- DESFAZER: recriar as 4 funções com o texto anterior (ledger) e voltar as 3 travas sem 'vinculado' (só se nenhuma linha estiver nele).

SET LOCAL lock_timeout = '2s';
SET LOCAL statement_timeout = '30s';

ALTER TABLE public.entrada_arquivos DROP CONSTRAINT entrada_arquivos_estado_check;
ALTER TABLE public.entrada_arquivos ADD CONSTRAINT entrada_arquivos_estado_check
  CHECK ((estado = ANY (ARRAY['a_ler'::text, 'boleto'::text, 'nota'::text, 'folha'::text, 'vinculado'::text, 'nao_reconhecido'::text, 'sem_anexo'::text, 'recusado'::text, 'confirmacao_gmail'::text, 'dispensado'::text])));

ALTER TABLE public.entrada_arquivos DROP CONSTRAINT chk_entrada_lancamento_so_resolvido;
ALTER TABLE public.entrada_arquivos ADD CONSTRAINT chk_entrada_lancamento_so_resolvido
  CHECK (((lancamento_id IS NULL) OR (estado = ANY (ARRAY['boleto'::text, 'nota'::text, 'vinculado'::text]))));

ALTER TABLE public.entrada_arquivos DROP CONSTRAINT entrada_arquivos_check2;
ALTER TABLE public.entrada_arquivos ADD CONSTRAINT entrada_arquivos_check2
  CHECK (((estado <> ALL (ARRAY['a_ler'::text, 'boleto'::text, 'nota'::text, 'folha'::text, 'vinculado'::text, 'nao_reconhecido'::text])) OR (md5 IS NOT NULL)));

-- o vinculado SEMPRE tem o lançamento
ALTER TABLE public.entrada_arquivos ADD CONSTRAINT chk_entrada_vinculado_tem_lancamento
  CHECK (((estado <> 'vinculado'::text) OR (lancamento_id IS NOT NULL)));

CREATE OR REPLACE FUNCTION public.fn_entrada_resolver(p_id uuid, p_estado text, p_boleto_id uuid DEFAULT NULL::uuid, p_lancamento_id uuid DEFAULT NULL::uuid, p_simular boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v entrada_arquivos; v_cli uuid;
begin
  if p_estado not in ('boleto', 'nota', 'folha', 'vinculado') then raise exception 'Estado inválido.' using errcode = '22023'; end if;
  select * into v from entrada_arquivos where id = p_id for update;
  if not found then raise exception 'Linha da entrada não encontrada.' using errcode = 'P0002'; end if;
  if not public.tenant_ok(v.cliente_id) then raise exception 'Sem acesso a este cliente.' using errcode = '42501'; end if;
  if v.estado in ('boleto', 'nota', 'folha', 'vinculado', 'dispensado') then
    raise exception 'Este arquivo já foi resolvido ou ignorado.' using errcode = 'P0001';
  end if;
  if v.md5 is null then raise exception 'Esta linha não tem arquivo.' using errcode = 'P0001'; end if;
  if p_estado = 'boleto' then
    if p_boleto_id is null then raise exception 'Falta o boleto.' using errcode = '22023'; end if;
    select cliente_id into v_cli from boletos where id = p_boleto_id;
    if v_cli is distinct from v.cliente_id then raise exception 'O boleto não é deste cliente.' using errcode = '42501'; end if;
  elsif p_boleto_id is not null then raise exception 'Só o estado boleto leva o boleto.' using errcode = '22023';
  end if;
  if p_estado = 'folha' and p_lancamento_id is not null then raise exception 'A folha não leva lançamento (são vários).' using errcode = '22023'; end if;
  if p_estado = 'vinculado' and p_lancamento_id is null then raise exception 'Escolha o lançamento.' using errcode = '22023'; end if;
  if p_lancamento_id is not null then
    select cliente_id into v_cli from financeiro_lancamentos_v2 where id = p_lancamento_id;
    if v_cli is distinct from v.cliente_id then raise exception 'O lançamento não é deste cliente.' using errcode = '42501'; end if;
  end if;
  if not p_simular then
    update entrada_arquivos set estado = p_estado, boleto_id = p_boleto_id, lancamento_id = p_lancamento_id, lido_em = now(), lido_por = auth.uid()
     where id = v.id;
    insert into entrada_trilha (cliente_id, entrada_id, acao, antes, depois, motivo, por, via)
    select v.cliente_id, v.id, 'resolvido', public._fn_entrada_foto(v), public._fn_entrada_foto(e), null, auth.uid(), public._fn_entrada_via()
      from entrada_arquivos e where e.id = v.id;
  end if;
  return jsonb_build_object('ok', true, 'simulado', p_simular);
end $function$;

CREATE OR REPLACE FUNCTION public.fn_entrada_voltar(p_id uuid, p_simular boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v entrada_arquivos;
begin
  select * into v from entrada_arquivos where id = p_id for update;
  if not found then raise exception 'Linha da entrada não encontrada.' using errcode = 'P0002'; end if;
  if not public.tenant_ok(v.cliente_id) then raise exception 'Sem acesso a este cliente.' using errcode = '42501'; end if;
  if v.estado not in ('dispensado', 'boleto', 'nota', 'folha', 'vinculado') then
    return jsonb_build_object('ok', true, 'simulado', p_simular, 'ja_estava', true);
  end if;
  if v.md5 is null then raise exception 'Esta linha não tem arquivo para ler.' using errcode = 'P0001'; end if;
  if not p_simular then
    update entrada_arquivos set estado = 'a_ler', ignorado_motivo = null, ignorado_detalhe = null, boleto_id = null, lancamento_id = null,
           dispensado_em = null, dispensado_por = null, lido_em = null, lido_por = null
     where id = v.id;
    insert into entrada_trilha (cliente_id, entrada_id, acao, antes, depois, motivo, por, via)
    select v.cliente_id, v.id, 'voltou', public._fn_entrada_foto(v), public._fn_entrada_foto(e), null, auth.uid(), public._fn_entrada_via()
      from entrada_arquivos e where e.id = v.id;
  end if;
  return jsonb_build_object('ok', true, 'simulado', p_simular, 'ja_estava', false, 'era', v.estado, 'lancamento_id', v.lancamento_id);
end $function$;

CREATE OR REPLACE FUNCTION public._fn_entrada_ignorar(p_ids uuid[], p_motivo text, p_detalhe text, p_simular boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v entrada_arquivos; v_cli uuid; v_n int := 0; v_ja int := 0; v_det text := nullif(btrim(coalesce(p_detalhe, '')), '');
begin
  if p_ids is null or cardinality(p_ids) = 0 then raise exception 'Nada escolhido para ignorar.' using errcode = '22023'; end if;
  if cardinality(p_ids) > 200 then raise exception 'No máximo 200 de uma vez.' using errcode = '22023'; end if;
  if p_motivo = 'outro' and v_det is null then raise exception 'Escreva o motivo.' using errcode = 'P0001'; end if;
  if (select count(*) from entrada_arquivos where id = any(p_ids)) <> (select count(distinct x) from unnest(p_ids) x) then
    raise exception 'Linha da entrada não encontrada.' using errcode = 'P0002';
  end if;
  select min(cliente_id::text)::uuid into v_cli from entrada_arquivos where id = any(p_ids);
  if exists (select 1 from entrada_arquivos where id = any(p_ids) and cliente_id <> v_cli) then
    raise exception 'Sem acesso a este cliente.' using errcode = '42501';
  end if;
  if not public.tenant_ok(v_cli) then raise exception 'Sem acesso a este cliente.' using errcode = '42501'; end if;
  for v in select * from entrada_arquivos where id = any(p_ids) order by recebido_em, id for update loop
    if v.estado in ('boleto', 'nota', 'folha', 'vinculado') then
      raise exception 'Este arquivo já foi resolvido; para tirá-lo, use "Desfazer" em Resolvidos.' using errcode = 'P0001';
    end if;
    if v.estado = 'dispensado' then v_ja := v_ja + 1; continue; end if;
    v_n := v_n + 1;
    if not p_simular then
      update entrada_arquivos set estado = 'dispensado', ignorado_motivo = p_motivo, ignorado_detalhe = left(v_det, 300),
             dispensado_em = now(), dispensado_por = auth.uid()
       where id = v.id;
      insert into entrada_trilha (cliente_id, entrada_id, acao, antes, depois, motivo, por, via)
      select v.cliente_id, v.id, 'ignorado', public._fn_entrada_foto(v), public._fn_entrada_foto(e), left(v_det, 300), auth.uid(), public._fn_entrada_via()
        from entrada_arquivos e where e.id = v.id;
    end if;
  end loop;
  return jsonb_build_object('ok', true, 'simulado', p_simular, 'ignorados', v_n, 'ja_estavam', v_ja);
end $function$;

CREATE OR REPLACE FUNCTION public.fn_entrada_resolvidos(p_cliente uuid)
 RETURNS TABLE(entrada_id uuid, origem text, quem text, quando timestamp with time zone, o_que jsonb)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
#variable_conflict use_column
begin
  if p_cliente is null or not public.tenant_ok(p_cliente) then raise exception 'Sem acesso a este cliente.' using errcode = '42501'; end if;
  return query
  select e.id, e.origem, public._fn_nome_do_usuario(coalesce(e.lido_por, e.enviado_por)), e.lido_em,
         case e.estado
           when 'folha' then (
             select jsonb_build_object('tipo', min(t.depois->>'tipo'), 'competencia', min(t.depois->>'competencia'),
                                       'lancamentos', count(distinct t.depois->>'lancamento_id'), 'pessoas', count(*))
               from folha_trilha t join folha_documentos d on d.id = t.registro_id
              where t.cliente_id = e.cliente_id and t.via = 'folha-recibo:' || e.md5 and t.tabela = 'folha_documentos'
                and t.acao = 'registrar' and d.cancelado_em is null)
           when 'boleto' then (select jsonb_build_object('beneficiario', b.beneficiario_nome, 'valor', b.valor, 'vencimento', b.vencimento)
                                 from boletos b where b.id = e.boleto_id)
           when 'nota' then (select jsonb_build_object('lancamento_id', l.id, 'descricao', l.descricao, 'valor', l.valor)
                               from financeiro_lancamentos_v2 l where l.id = e.lancamento_id)
           when 'vinculado' then (select jsonb_build_object('lancamento_id', l.id, 'descricao', l.descricao, 'valor', l.valor,
                                                            'vencimento', l.data_vencimento, 'status', l.status_transacao)
                                    from financeiro_lancamentos_v2 l where l.id = e.lancamento_id)
         end
    from entrada_arquivos e
   where e.cliente_id = p_cliente and e.estado in ('boleto', 'nota', 'folha', 'vinculado')
   order by e.lido_em desc nulls last, e.id
   limit 300;
end $function$;
