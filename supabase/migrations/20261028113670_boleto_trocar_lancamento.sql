-- CAIXA-VINCULAR-01 · conserto (Gabriel 29/11 09:18, Caixa do NJ): "Este boleto já está ligado. Desligue antes de ligar a outro
-- lançamento. Nada foi gravado." — um beco sem saída: não diz a quê, e "desligar" + "ligar" são dois gestos separados (no meio, o boleto
-- fica solto). `fn_boleto_trocar_lancamento` troca o(s) lançamento(s) de um boleto LIGADO numa transação só:
--   · prévia (`p_simular`): de quais lançamentos sai, para quais vai, e se o lançamento antigo volta como era (o "programado pelo
--     documento" da 113640 é desfeito pela `fn_boleto_programar_desfazer`, que só volta se ninguém mexeu depois — senão recusa e nada grava);
--   · grava: desliga os vivos (com o motivo), liga os novos, a situação fica 'ligado', trilha 'desligado' + 'ligado' em `boleto_trilha`.
-- As mesmas recusas da `fn_boleto_ligar` (1 a 10 lançamentos, repetido, cancelado, lançamento com OUTRO boleto). O programar do NOVO
-- lançamento a tela faz depois, pela `fn_boleto_programar` de sempre (com a confirmação de valor). Nenhum dado de cliente muda nesta
-- migration. Função nova nasce fechada (só authenticated).
-- DESFAZER: drop function public.fn_boleto_trocar_lancamento(uuid, uuid[], text, boolean).

SET LOCAL lock_timeout = '2s';
SET LOCAL statement_timeout = '30s';

CREATE OR REPLACE FUNCTION public.fn_boleto_trocar_lancamento(p_id uuid, p_para uuid[], p_motivo text DEFAULT NULL::text, p_simular boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare b public.boletos; v_sim boolean := coalesce(p_simular, true); v_de uuid[]; v_n int := coalesce(cardinality(p_para), 0);
  v_recusa jsonb; v_outro record; v_motivo text := coalesce(nullif(btrim(coalesce(p_motivo, '')), ''), 'trocado na Caixa'); x uuid; v_desfaz jsonb := '[]'::jsonb; r jsonb;
begin
  select * into b from public.boletos where id = p_id;
  if not found or not coalesce(public.tenant_ok(b.cliente_id), false) then raise exception using errcode = '42501', message = 'sem acesso a este registro'; end if;
  if exists (select 1 from unnest(coalesce(p_para, '{}')) u left join public.financeiro_lancamentos_v2 l on l.id = u where l.id is null or l.cliente_id <> b.cliente_id) then
    raise exception using errcode = '42501', message = 'sem acesso a este registro';
  end if;
  select coalesce(array_agg(bl.lancamento_id order by bl.lancamento_id), '{}') into v_de from public.boleto_lancamentos bl where bl.boleto_id = b.id and bl.vivo;
  select bl.lancamento_id, o.id outro into v_outro
    from public.boleto_lancamentos bl join public.boletos o on o.id = bl.boleto_id
   where bl.lancamento_id = any (p_para) and bl.vivo and bl.boleto_id <> b.id limit 1;

  if cardinality(v_de) = 0 then
    v_recusa := jsonb_build_object('motivo', 'nada_ligado', 'frase', 'Este boleto não está ligado: use Vincular.');
  elsif v_n = 0 or v_n > 10 then
    v_recusa := jsonb_build_object('motivo', 'quantidade', 'frase', 'Escolha de 1 a 10 lançamentos.');
  elsif (select count(distinct u) from unnest(p_para) u) <> v_n then
    v_recusa := jsonb_build_object('motivo', 'repetido', 'frase', 'O mesmo lançamento aparece duas vezes.');
  elsif exists (select 1 from public.financeiro_lancamentos_v2 l where l.id = any (p_para) and coalesce(l.cancelado, false)) then
    v_recusa := jsonb_build_object('motivo', 'cancelado', 'frase', 'Um dos lançamentos está cancelado.');
  elsif v_outro.lancamento_id is not null then
    v_recusa := jsonb_build_object('motivo', 'lancamento_ja_tem_boleto', 'lancamento_id', v_outro.lancamento_id,
      'frase', 'O lançamento escolhido já tem outro boleto ligado: troque aquele primeiro.');
  elsif (select array_agg(u order by u) from unnest(p_para) u) = v_de then
    return jsonb_build_object('ok', true, 'simulado', v_sim, 'ja_estava', true, 'id', b.id);
  end if;
  if v_recusa is not null then
    if not v_sim then raise exception using errcode = 'P0001', message = (v_recusa->>'frase') || ' Nada foi gravado.'; end if;
    return jsonb_build_object('ok', false, 'simulado', true, 'recusa', v_recusa);
  end if;

  -- o que sai: cada lançamento antigo que o documento PROGRAMOU volta como era (se ninguém mexeu depois)
  foreach x in array v_de loop
    if not (x = any (p_para)) then
      r := public.fn_boleto_programar_desfazer(b.id, x, true);
      if (r->>'ok')::boolean is not true then
        if not v_sim then raise exception using errcode = 'P0001', message = (r#>>'{recusa,frase}') || ' Nada foi gravado.'; end if;
        return jsonb_build_object('ok', false, 'simulado', true, 'recusa', r->'recusa');
      end if;
      if (r->>'ja_estava')::boolean is not true then v_desfaz := v_desfaz || to_jsonb(x); end if;
    end if;
  end loop;

  if v_sim then
    return jsonb_build_object('ok', true, 'simulado', true, 'ja_estava', false, 'id', b.id,
      'de', (select jsonb_agg(public._fn_boleto_lancamento_json(u) order by u) from unnest(v_de) u),
      'para', (select jsonb_agg(public._fn_boleto_lancamento_json(u) order by u) from unnest(p_para) u),
      'volta_como_era', v_desfaz);
  end if;

  foreach x in array v_de loop
    if not (x = any (p_para)) then perform public.fn_boleto_programar_desfazer(b.id, x, false); end if;
  end loop;
  update public.boleto_lancamentos set vivo = false, desligado_em = now(), desligado_por = auth.uid(), desligado_motivo = v_motivo
   where boleto_id = b.id and vivo and not (lancamento_id = any (p_para));
  insert into public.boleto_lancamentos (boleto_id, lancamento_id, cliente_id, ligado_por)
  select b.id, u, b.cliente_id, auth.uid() from unnest(p_para) u
   where not exists (select 1 from public.boleto_lancamentos bl where bl.boleto_id = b.id and bl.lancamento_id = u and bl.vivo);
  update public.boletos set situacao = 'ligado', alterado_em = now() where id = b.id;
  insert into public.boleto_trilha (cliente_id, boleto_id, acao, antes, depois, motivo, por)
  values (b.cliente_id, b.id, 'desligado', jsonb_build_object('lancamentos', to_jsonb(v_de)), jsonb_build_object('troca', true), v_motivo, auth.uid()),
         (b.cliente_id, b.id, 'ligado', jsonb_build_object('troca', true), jsonb_build_object('lancamentos', to_jsonb(p_para)), v_motivo, auth.uid());
  return jsonb_build_object('ok', true, 'simulado', false, 'ja_estava', false, 'id', b.id, 'volta_como_era', v_desfaz);
exception
  when unique_violation then
    raise exception using errcode = 'P0001', message = 'O lançamento escolhido acabou de receber outro boleto. Nada foi gravado.';
end $function$;

REVOKE ALL ON FUNCTION public.fn_boleto_trocar_lancamento(uuid, uuid[], text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_boleto_trocar_lancamento(uuid, uuid[], text, boolean) TO authenticated;
