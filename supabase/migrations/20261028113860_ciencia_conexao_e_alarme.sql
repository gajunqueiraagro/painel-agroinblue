-- CIÊNCIA-CONSERTO-01 (Gabriel 03/12 11:25, "siga a sua proposta"): a ciência automática (210210) caiu em 'falha: conexao' para TODOS desde
-- 02/12 15:05 e a regra das pendentes TIRAVA da fila a nota com 3 falhas de QUALQUER tipo — 4 notas de 02/12 (INPASA, PROPARTS, JERE, LEDIO)
-- ficaram fora para sempre, dentro do prazo de 10 dias.
--   (a) `fn_fiscal_dfe_ciencia_pendentes`: só a RECUSA da Receita (falha que não é 'conexao') conta no teto de 3; a falha de conexão volta a
--       tentar a cada busca até acabar o prazo de 10 dias. Patch GUARDADO pelo md5 da definição viva; o resto da função igual, byte a byte.
--       NADA muda na regra só-210210 (a função só escolhe QUAIS notas; o evento é o mesmo).
--   (b) (na borda, não aqui) o erro curto da conexão vai no `x_motivo` do evento.
--   (c) ALARME na Central do consultor: o titular com a ciência falhando há MAIS DE 1 HORA (desde a 1a falha depois da última aceita) abre UMA
--       pendência (`consultor_pendencias`, origem 'outro', ref 'ciencia_parada:<titular>'), atualizada a cada falha; a 1a ciência aceita
--       (135/573) a RESOLVE sozinha. Gatilho AFTER INSERT em `fiscal_dfe_eventos` (SECURITY DEFINER). Ao aplicar, roda uma vez para os
--       titulares que já estão parados (abre as pendências de hoje).
-- DESFAZER O LOTE: a definição antiga da função (md5 96fed902ef660ad82f3184ce3d43aa5d, guardada abaixo pelo patch inverso: trocar a linha nova
-- pela antiga) + drop do gatilho e das 2 funções novas; as pendências abertas ficam (são histórico) e se resolvem à mão.

SET LOCAL lock_timeout = '2s';
SET LOCAL statement_timeout = '60s';

-- (a) a conexão não conta no teto
DO $patch$
DECLARE v_def text; v_ancora text; v_novo text;
BEGIN
  v_def := pg_get_functiondef('public.fn_fiscal_dfe_ciencia_pendentes(uuid,text)'::regprocedure);
  IF md5(v_def) <> '96fed902ef660ad82f3184ce3d43aa5d' THEN
    RAISE EXCEPTION 'CIENCIA-CONSERTO-01: fn_fiscal_dfe_ciencia_pendentes mudou (md5 %). Nada foi aplicado.', md5(v_def);
  END IF;
  v_ancora := $a$and e.ambiente = p_ambiente and e.falha is not null) < 3$a$;
  IF (length(v_def) - length(replace(v_def, v_ancora, ''))) / length(v_ancora) <> 1 THEN
    RAISE EXCEPTION 'CIENCIA-CONSERTO-01: a âncora não casou exatamente 1 vez. Nada foi aplicado.';
  END IF;
  v_novo := replace(v_def, v_ancora,
    $b$and e.ambiente = p_ambiente and e.falha is not null and e.falha <> 'conexao') < 3   -- CIENCIA-CONSERTO-01: só a recusa da Receita conta$b$);
  EXECUTE v_novo;
END $patch$;

-- (c) o alarme: a situação da ciência de UM titular → abre/atualiza/resolve a pendência dele
CREATE OR REPLACE FUNCTION public._fn_ciencia_parada_alarme(p_titular uuid)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE v_cli uuid; v_ok timestamptz; v_primeira timestamptz; v_notas int; v_motivo text; v_ref text; v_pend uuid;
  v_texto text; v_prazo date;
BEGIN
  SELECT cliente_id INTO v_cli FROM public.fiscal_titulares WHERE id = p_titular;
  IF v_cli IS NULL THEN RETURN; END IF;
  v_ref := 'ciencia_parada:' || p_titular::text;
  SELECT max(em) INTO v_ok FROM public.fiscal_dfe_eventos WHERE titular_id = p_titular AND tp_evento = '210210' AND cstat IS NOT NULL;
  SELECT min(em), count(DISTINCT chave) INTO v_primeira, v_notas
    FROM public.fiscal_dfe_eventos WHERE titular_id = p_titular AND tp_evento = '210210' AND falha IS NOT NULL AND em > coalesce(v_ok, '-infinity');
  SELECT id INTO v_pend FROM public.consultor_pendencias WHERE cliente_id = v_cli AND origem_tipo = 'outro' AND origem_ref = v_ref AND status <> 'resolvida' LIMIT 1;
  /* resolvida: a última coisa que aconteceu foi uma ciência aceita */
  IF v_primeira IS NULL THEN
    IF v_pend IS NOT NULL THEN
      UPDATE public.consultor_pendencias SET status = 'resolvida', resolvida_em = now() WHERE id = v_pend;
    END IF;
    RETURN;
  END IF;
  /* parada há MAIS DE 1 HORA: a 1a falha depois da última aceita tem 1 h ou mais */
  IF now() - v_primeira < interval '1 hour' THEN RETURN; END IF;
  SELECT string_agg(DISTINCT coalesce(falha, '?'), ', ') INTO v_motivo
    FROM public.fiscal_dfe_eventos WHERE titular_id = p_titular AND tp_evento = '210210' AND falha IS NOT NULL AND em > coalesce(v_ok, '-infinity');
  SELECT min(r.emissao::date + 10) INTO v_prazo FROM public.fiscal_dfe_recebidos r
   WHERE r.titular_id = p_titular AND r.situacao = 'resumo' AND r.xml IS NULL AND r.emissao >= now() - interval '10 days';
  v_texto := format('Ciência da Receita parada desde %s: %s nota(s) sem ciência (falha: %s). Prazo da mais antiga: %s.',
    to_char(v_primeira AT TIME ZONE 'America/Sao_Paulo', 'DD/MM HH24:MI'), v_notas, v_motivo, coalesce(to_char(v_prazo, 'DD/MM'), '—'));
  IF v_pend IS NULL THEN
    INSERT INTO public.consultor_pendencias (cliente_id, prazo, cobrar_de, o_que, origem_tipo, origem_ref, criada_por)
    VALUES (v_cli, v_prazo, 'Equipe AgroinBlue (ciência da Receita)', v_texto, 'outro', v_ref, NULL);
  ELSE
    UPDATE public.consultor_pendencias SET o_que = v_texto, prazo = coalesce(v_prazo, prazo) WHERE id = v_pend AND o_que IS DISTINCT FROM v_texto;
  END IF;
END
$function$;
REVOKE ALL ON FUNCTION public._fn_ciencia_parada_alarme(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public._trg_ciencia_parada_alarme()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog', 'public'
AS $function$
BEGIN
  IF NEW.tp_evento = '210210' AND NEW.titular_id IS NOT NULL THEN
    PERFORM public._fn_ciencia_parada_alarme(NEW.titular_id);
  END IF;
  RETURN NULL;
END
$function$;
REVOKE ALL ON FUNCTION public._trg_ciencia_parada_alarme() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_ciencia_parada_alarme ON public.fiscal_dfe_eventos;
CREATE TRIGGER trg_ciencia_parada_alarme AFTER INSERT ON public.fiscal_dfe_eventos
  FOR EACH ROW EXECUTE FUNCTION public._trg_ciencia_parada_alarme();

-- os que JÁ estão parados (abre as pendências de hoje)
DO $agora$
DECLARE t uuid;
BEGIN
  FOR t IN SELECT DISTINCT titular_id FROM public.fiscal_dfe_eventos WHERE tp_evento = '210210' AND falha IS NOT NULL AND em > now() - interval '10 days' LOOP
    PERFORM public._fn_ciencia_parada_alarme(t);
  END LOOP;
END $agora$;
