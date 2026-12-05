-- CAIXA-BOLETO-CRIA-01 · D2 (Gabriel 04/12 17:31): antes de oferecer "Criar lançamento" pelo boleto, a 2ª PASSADA — o caso Allianz da Vera:
-- o lançamento do MESMO fornecedor (CNPJ) com o MESMO valor estava programado 11 dias antes do vencimento do boleto, fora da janela de ±5 da
-- `_fn_boleto_pool`, e a Caixa disse "nenhum lançamento parecido" (criar duplicaria o seguro).
--   `_fn_boleto_candidatos`: NADA achado (exato / soma / por nome) = o tipo novo 'longe' — mesmo CNPJ inteiro + valor exato (±0,005), saída aberta
--   (previsto/programado/agendado), sem boleto vivo, vencimento a até 60 dias do boleto; ordem: o mais perto do vencimento. Cada candidato leva
--   `dias` (vencimento do lançamento − do boleto). A tela oferece "Ligar e mover para dd/mm" (a `fn_boleto_ligar` só AVISA vencimento diferente;
--   a `fn_boleto_programar` põe o vencimento do documento) e "Criar mesmo assim" por último.
-- ⚠ PATCH GUARDADO POR MD5 (corpo vivo 04/12: dd161d3fe3985abb42336b49330b42a9); a âncora casa UMA vez. A janela de ±5 dos outros tipos NÃO muda.
DO $patch$
DECLARE
  d text; n int; a text; b text;
BEGIN
  SELECT pg_get_functiondef(p.oid) INTO d FROM pg_proc p
   WHERE p.proname = '_fn_boleto_candidatos' AND p.pronamespace = 'public'::regnamespace;
  IF md5(d) <> 'dd161d3fe3985abb42336b49330b42a9' THEN
    RAISE EXCEPTION 'CAIXA-BOLETO-CRIA-01: o corpo vivo de _fn_boleto_candidatos mudou (md5 %); nada foi aplicado', md5(d);
  END IF;

  a := E'  return v;\nend $function$';
  b := E'  /* CAIXA-BOLETO-CRIA-01 D2 — nada perto: a 2ª passada LONGE (mesmo CNPJ + valor exato, aberto, sem boleto, até 60 dias) antes do "Criar" */\n'
    || E'  if jsonb_array_length(v) = 0 and k is not null and b.vencimento is not null then\n'
    || E'    select coalesce(jsonb_agg(jsonb_build_object(''tipo'', ''longe'', ''soma'', abs(l.valor), ''dias'', l.data_vencimento - b.vencimento,\n'
    || E'             ''lancamentos'', jsonb_build_array(public._fn_boleto_lancamento_json(l.id))) order by abs(l.data_vencimento - b.vencimento), l.id), ''[]''::jsonb)\n'
    || E'      into v\n'
    || E'      from public.financeiro_lancamentos_v2 l join public.financeiro_fornecedores f on f.id = l.favorecido_id\n'
    || E'     where l.cliente_id = b.cliente_id and not coalesce(l.cancelado, false) and l.tipo_operacao = ''2-Saídas''\n'
    || E'       and l.status_transacao in (''previsto'', ''programado'', ''agendado'')\n'
    || E'       and public._fn_fornecedor_chave_documento(f.cpf_cnpj) = k and abs(abs(l.valor) - b.valor) <= 0.005\n'
    || E'       and l.data_vencimento between b.vencimento - 60 and b.vencimento + 60\n'
    || E'       and not exists (select 1 from public.boleto_lancamentos bl where bl.lancamento_id = l.id and bl.vivo);\n'
    || E'  end if;\n'
    || E'  return v;\nend $function$';
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  IF n <> 1 THEN RAISE EXCEPTION 'CAIXA-BOLETO-CRIA-01: âncora casou % vezes', n; END IF;
  d := replace(d, a, b);

  EXECUTE d;
END $patch$;
