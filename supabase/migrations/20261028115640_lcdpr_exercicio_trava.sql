-- LIVRO-CAIXA F2 · TRAVA DO EXERCÍCIO (mock aprovado 29/11 12:49, D3; defaults do Chat 29/11 15:13: P3 e P5): o exercício do LCDPR
-- ENTREGUE fica só leitura; reabrir só o consultor AgroinBlue (is_admin_agroinblue — o perfil que já decide "admin/consultor" hoje), com
-- motivo, na trilha. Reusa fiscal_lcdpr_entregas (situação 'entregue'; a nova entrega que retifica volta a travar).
-- "Travado" = existe entrega 'entregue' do produtor no ano e a última reabertura (se houver) é ANTERIOR ao arquivo entregue mais novo.
-- A autoridade é do BANCO (como o mês fechado P1). No exercício travado o banco recusa:
--   (1) mudar lançamento realizado/conciliado em campo que muda o livro (valor, data de pagamento, status, conta do plano, fazenda,
--       cancelado, tipo, favorecido, sinal, conta bancária);
--   (2) P3 — gravar/mudar a EXCEÇÃO do selo LC (fin_livro_caixa_excecao) de lançamento daquele produtor e ano;
--   (3) P3 — gravar/mudar/apagar a REGRA da conta (fin_livro_caixa_regra) usada por lançamento pago daquele produtor e ano.
-- P5 — até o gerador do Code 2 (F3), a entrega é MANUAL: o .txt que o contador entregou + o RECIBO (arquivo), os dois no armazenamento de
-- documentos que já existe (fin-documentos, pasta do cliente); `recibo_storage_path` guarda o vínculo exercício ↔ recibo.
-- Não muda dado nenhum; sem backfill.

SET LOCAL lock_timeout = '2s';

CREATE TABLE IF NOT EXISTS public.fiscal_lcdpr_reaberturas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_id uuid NOT NULL REFERENCES public.clientes(id),
  titular_id uuid NOT NULL REFERENCES public.fiscal_titulares(id),
  ano smallint NOT NULL CHECK (ano BETWEEN 2018 AND 2100),
  entrega_id uuid NOT NULL REFERENCES public.fiscal_lcdpr_entregas(id),
  motivo text NOT NULL CHECK (length(btrim(motivo)) >= 3),
  reaberto_por uuid,
  reaberto_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_fiscal_lcdpr_reaberturas_titular_ano ON public.fiscal_lcdpr_reaberturas (titular_id, ano, reaberto_em DESC);
ALTER TABLE public.fiscal_lcdpr_reaberturas ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS fiscal_lcdpr_reaberturas_ler ON public.fiscal_lcdpr_reaberturas;
CREATE POLICY fiscal_lcdpr_reaberturas_ler ON public.fiscal_lcdpr_reaberturas FOR SELECT TO authenticated USING (public.tenant_ok(cliente_id));
REVOKE ALL ON public.fiscal_lcdpr_reaberturas FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.fiscal_lcdpr_reaberturas TO authenticated;

/* P5 — o recibo da entrega manual (o arquivo do recibo da Receita, no armazenamento de documentos) */
ALTER TABLE public.fiscal_lcdpr_entregas ADD COLUMN IF NOT EXISTS recibo_storage_path text
  CHECK (recibo_storage_path IS NULL OR btrim(recibo_storage_path) <> '');

/* o exercício (produtor × ano) está travado? */
CREATE OR REPLACE FUNCTION public._fn_lcdpr_ano_travado(p_titular uuid, p_ano integer)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.fiscal_lcdpr_entregas e
     WHERE e.titular_id = p_titular AND e.ano = p_ano AND e.situacao = 'entregue'
       AND NOT EXISTS (SELECT 1 FROM public.fiscal_lcdpr_reaberturas r
                        WHERE r.titular_id = p_titular AND r.ano = p_ano AND r.reaberto_em > e.gerado_em))
$function$;

/* um pagamento (fazenda, data, status) cai num exercício travado? devolve "<ano> de <produtor>" ou nulo */
CREATE OR REPLACE FUNCTION public._fn_lcdpr_trava_do_pagamento(p_fazenda uuid, p_data date, p_status text, p_cancelado boolean)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
  SELECT extract(year FROM p_data)::int || ' de ' || t.nome
    FROM public.fiscal_fazenda_titulares f JOIN public.fiscal_titulares t ON t.id = f.titular_id
   WHERE p_data IS NOT NULL AND p_status IN ('realizado', 'conciliado') AND NOT coalesce(p_cancelado, false)
     AND f.fazenda_id = p_fazenda AND f.substituida_em IS NULL
     AND f.vigencia_inicio <= p_data AND (f.vigencia_fim IS NULL OR f.vigencia_fim >= p_data)
     AND public._fn_lcdpr_ano_travado(f.titular_id, extract(year FROM p_data)::int)
   LIMIT 1
$function$;

/* a situação do exercício para a tela (faixa "entregue", o Reabrir, a história) */
CREATE OR REPLACE FUNCTION public.fn_lcdpr_exercicio_situacao(p_cliente uuid, p_titular uuid, p_ano integer)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE v_e public.fiscal_lcdpr_entregas;
BEGIN
  IF NOT coalesce(public.tenant_ok(p_cliente), false) THEN
    RAISE EXCEPTION 'sem acesso a este registro' USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.fiscal_titulares t WHERE t.id = p_titular AND t.cliente_id = p_cliente) THEN
    RAISE EXCEPTION 'O produtor escolhido não é deste cliente.' USING ERRCODE = '22023';
  END IF;
  SELECT * INTO v_e FROM public.fiscal_lcdpr_entregas e
   WHERE e.titular_id = p_titular AND e.ano = p_ano AND e.situacao = 'entregue' ORDER BY e.gerado_em DESC LIMIT 1;
  RETURN jsonb_build_object(
    'travado', public._fn_lcdpr_ano_travado(p_titular, p_ano),
    'pode_reabrir', coalesce(public.is_admin_agroinblue(auth.uid()), false),
    'entrega', CASE WHEN v_e.id IS NULL THEN NULL ELSE jsonb_build_object('id', v_e.id, 'entregue_em', v_e.entregue_em, 'recibo', v_e.recibo,
                 'gerado_em', v_e.gerado_em, 'gerado_por', v_e.gerado_por, 'retifica_id', v_e.retifica_id,
                 'storage_path', v_e.storage_path, 'recibo_storage_path', v_e.recibo_storage_path) END,
    'reaberturas', coalesce((SELECT jsonb_agg(jsonb_build_object('em', r.reaberto_em, 'por', r.reaberto_por, 'motivo', r.motivo) ORDER BY r.reaberto_em DESC)
                              FROM public.fiscal_lcdpr_reaberturas r WHERE r.titular_id = p_titular AND r.ano = p_ano), '[]'::jsonb));
END $function$;

/* REABRIR o exercício entregue: só o consultor AgroinBlue, com motivo; prévia por p_simular (padrão: simular) */
CREATE OR REPLACE FUNCTION public.fn_lcdpr_exercicio_reabrir(p_cliente uuid, p_titular uuid, p_ano integer, p_motivo text, p_simular boolean DEFAULT true)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE v_e public.fiscal_lcdpr_entregas; v_motivo text := nullif(btrim(coalesce(p_motivo, '')), ''); v_id uuid;
BEGIN
  IF NOT coalesce(public.tenant_ok(p_cliente), false) THEN
    RAISE EXCEPTION 'sem acesso a este registro' USING ERRCODE = '42501';
  END IF;
  IF NOT coalesce(public.is_admin_agroinblue(auth.uid()), false) THEN
    RAISE EXCEPTION 'Só o consultor AgroinBlue reabre um exercício entregue.' USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.fiscal_titulares t WHERE t.id = p_titular AND t.cliente_id = p_cliente) THEN
    RAISE EXCEPTION 'O produtor escolhido não é deste cliente.' USING ERRCODE = '22023';
  END IF;
  IF NOT public._fn_lcdpr_ano_travado(p_titular, p_ano) THEN
    RAISE EXCEPTION 'O exercício % deste produtor não está entregue (nada a reabrir).', p_ano USING ERRCODE = '22023';
  END IF;
  IF v_motivo IS NULL OR length(v_motivo) < 3 THEN
    RAISE EXCEPTION 'Diga por que o exercício vai ser reaberto.' USING ERRCODE = '22023';
  END IF;
  SELECT * INTO v_e FROM public.fiscal_lcdpr_entregas e
   WHERE e.titular_id = p_titular AND e.ano = p_ano AND e.situacao = 'entregue' ORDER BY e.gerado_em DESC LIMIT 1;
  IF p_simular THEN
    RETURN jsonb_build_object('simulado', true, 'gravado', false, 'entrega_id', v_e.id, 'entregue_em', v_e.entregue_em);
  END IF;
  INSERT INTO public.fiscal_lcdpr_reaberturas (cliente_id, titular_id, ano, entrega_id, motivo, reaberto_por)
  VALUES (p_cliente, p_titular, p_ano, v_e.id, v_motivo, auth.uid()) RETURNING id INTO v_id;
  INSERT INTO public.audit_log (cliente_id, usuario_id, modulo, acao, tabela_origem, registro_id, resumo, dados_anteriores, dados_novos, via)
  VALUES (p_cliente, auth.uid(), 'fiscal', 'editou', 'fiscal_lcdpr_reaberturas', v_id, format('LCDPR %s · exercício reaberto', p_ano),
          jsonb_build_object('travado', true, 'entrega_id', v_e.id), jsonb_build_object('travado', false, 'motivo', v_motivo),
          public._fn_trilha_via());
  RETURN jsonb_build_object('simulado', false, 'gravado', true, 'reabertura_id', v_id);
END $function$;

/* P5 — a ENTREGA MANUAL (até o F3): o .txt entregue pelo contador e o recibo, já no armazenamento de documentos (pasta do cliente).
   Reusa o registro de sempre (fn_lcdpr_entrega_registrar + fn_lcdpr_entrega_situacao); exercício travado não recebe entrega nova (reabrir
   antes); a anterior entregue (reaberta) vira a retificada. Prévia por p_simular (padrão: simular). */
CREATE OR REPLACE FUNCTION public.fn_lcdpr_entrega_manual(p_titular_id uuid, p_ano smallint, p_qtd_linhas integer, p_md5 text, p_txt_path text,
  p_recibo_path text, p_entregue_em date, p_recibo_numero text, p_simular boolean DEFAULT true)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE t public.fiscal_titulares; v_ant uuid; v_reg jsonb; v_id uuid;
BEGIN
  SELECT * INTO t FROM public.fiscal_titulares WHERE id = p_titular_id;
  IF t.id IS NULL OR NOT coalesce(public.tenant_ok(t.cliente_id), false) THEN
    RAISE EXCEPTION 'Você não tem acesso a este produtor.' USING ERRCODE = '42501';
  END IF;
  IF public._fn_lcdpr_ano_travado(t.id, p_ano) THEN
    RAISE EXCEPTION 'O exercício % já está entregue: o consultor reabre com motivo antes de uma entrega nova.', p_ano USING ERRCODE = '22023';
  END IF;
  IF btrim(coalesce(p_recibo_path, '')) = '' OR p_recibo_path !~ ('^' || t.cliente_id::text || '/') THEN
    RAISE EXCEPTION 'Suba o recibo da entrega (na pasta do cliente).' USING ERRCODE = '22023';
  END IF;
  IF p_entregue_em IS NULL THEN
    RAISE EXCEPTION 'Informe a data da entrega.' USING ERRCODE = '22023';
  END IF;
  SELECT e.id INTO v_ant FROM public.fiscal_lcdpr_entregas e
   WHERE e.titular_id = t.id AND e.ano = p_ano AND e.situacao = 'entregue' ORDER BY e.gerado_em DESC LIMIT 1;
  v_reg := public.fn_lcdpr_entrega_registrar(t.id, p_ano, p_qtd_linhas, p_md5, p_txt_path, v_ant, p_simular);
  IF p_simular THEN
    RETURN v_reg || jsonb_build_object('entregue_em', p_entregue_em, 'recibo', p_recibo_numero, 'recibo_storage_path', p_recibo_path);
  END IF;
  v_id := (v_reg->>'id')::uuid;
  PERFORM public.fn_lcdpr_entrega_situacao(v_id, 'entregue', p_entregue_em, p_recibo_numero, NULL, false);
  UPDATE public.fiscal_lcdpr_entregas SET recibo_storage_path = p_recibo_path WHERE id = v_id;
  RETURN jsonb_build_object('simulado', false, 'gravado', true, 'id', v_id, 'retifica_id', v_ant);
END $function$;

/* a GUARDA (1): no exercício travado, o lançamento realizado/conciliado não muda o que o livro mostra */
CREATE OR REPLACE FUNCTION public._fn_lcdpr_guarda_lancamento()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE v_cliente uuid := coalesce(CASE WHEN TG_OP = 'DELETE' THEN OLD.cliente_id ELSE NEW.cliente_id END, OLD.cliente_id);
        v_trava text;
BEGIN
  -- saída rápida: o cliente não tem exercício entregue
  IF NOT EXISTS (SELECT 1 FROM public.fiscal_lcdpr_entregas e WHERE e.cliente_id = v_cliente AND e.situacao = 'entregue') THEN
    RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
  END IF;
  IF TG_OP = 'UPDATE'
     AND OLD.valor IS NOT DISTINCT FROM NEW.valor AND OLD.data_pagamento IS NOT DISTINCT FROM NEW.data_pagamento
     AND OLD.status_transacao IS NOT DISTINCT FROM NEW.status_transacao AND OLD.plano_conta_id IS NOT DISTINCT FROM NEW.plano_conta_id
     AND OLD.fazenda_id IS NOT DISTINCT FROM NEW.fazenda_id AND OLD.cancelado IS NOT DISTINCT FROM NEW.cancelado
     AND OLD.tipo_operacao IS NOT DISTINCT FROM NEW.tipo_operacao AND OLD.favorecido_id IS NOT DISTINCT FROM NEW.favorecido_id
     AND OLD.sinal IS NOT DISTINCT FROM NEW.sinal AND OLD.conta_bancaria_id IS NOT DISTINCT FROM NEW.conta_bancaria_id THEN
    RETURN NEW;
  END IF;
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    v_trava := public._fn_lcdpr_trava_do_pagamento(OLD.fazenda_id, OLD.data_pagamento, OLD.status_transacao, OLD.cancelado);
  END IF;
  IF v_trava IS NULL AND TG_OP IN ('UPDATE', 'INSERT') THEN
    v_trava := public._fn_lcdpr_trava_do_pagamento(NEW.fazenda_id, NEW.data_pagamento, NEW.status_transacao, NEW.cancelado);
  END IF;
  IF v_trava IS NOT NULL THEN
    RAISE EXCEPTION 'O exercício % foi entregue no LCDPR: para mudar este lançamento, o consultor reabre o exercício com motivo.', v_trava
      USING ERRCODE = '23514';
  END IF;
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END $function$;

/* a GUARDA (2) — P3: a exceção do selo LC de lançamento de exercício travado não grava nem muda */
CREATE OR REPLACE FUNCTION public._fn_lcdpr_guarda_excecao()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE v_trava text;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.fiscal_lcdpr_entregas e WHERE e.cliente_id = NEW.cliente_id AND e.situacao = 'entregue') THEN
    RETURN NEW;
  END IF;
  SELECT public._fn_lcdpr_trava_do_pagamento(l.fazenda_id, l.data_pagamento, l.status_transacao, l.cancelado) INTO v_trava
    FROM public.financeiro_lancamentos_v2 l WHERE l.id = NEW.lancamento_id;
  IF v_trava IS NOT NULL THEN
    RAISE EXCEPTION 'O exercício % foi entregue no LCDPR: a marca do livro deste lançamento só muda depois de o consultor reabrir o exercício.', v_trava
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $function$;

/* a GUARDA (3) — P3: a regra da conta usada por lançamento pago de exercício travado não grava, não muda e não sai */
CREATE OR REPLACE FUNCTION public._fn_lcdpr_guarda_regra()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE v_conta uuid := CASE WHEN TG_OP = 'DELETE' THEN OLD.plano_conta_id ELSE NEW.plano_conta_id END;
        v_cliente uuid := CASE WHEN TG_OP = 'DELETE' THEN OLD.cliente_id ELSE NEW.cliente_id END;
        v_trava text;
BEGIN
  -- parte das entregas (poucas linhas): só os exercícios entregues do cliente da regra (regra global = todos os clientes)
  SELECT e.ano || ' de ' || t.nome INTO v_trava
    FROM public.fiscal_lcdpr_entregas e
    JOIN public.fiscal_titulares t ON t.id = e.titular_id
   WHERE e.situacao = 'entregue' AND (v_cliente IS NULL OR e.cliente_id = v_cliente)
     AND public._fn_lcdpr_ano_travado(e.titular_id, e.ano)
     AND EXISTS (SELECT 1 FROM public.fiscal_fazenda_titulares f
                   JOIN public.financeiro_lancamentos_v2 l ON l.fazenda_id = f.fazenda_id
                  WHERE f.titular_id = e.titular_id AND f.substituida_em IS NULL
                    AND l.cliente_id = e.cliente_id AND l.plano_conta_id = v_conta
                    AND l.status_transacao IN ('realizado', 'conciliado') AND NOT coalesce(l.cancelado, false)
                    AND l.data_pagamento BETWEEN make_date(e.ano, 1, 1) AND make_date(e.ano, 12, 31)
                    AND f.vigencia_inicio <= l.data_pagamento AND (f.vigencia_fim IS NULL OR f.vigencia_fim >= l.data_pagamento))
   LIMIT 1;
  IF v_trava IS NOT NULL THEN
    RAISE EXCEPTION 'A regra do livro desta conta não muda: há lançamento dela no exercício % entregue no LCDPR (o consultor reabre antes).', v_trava
      USING ERRCODE = '23514';
  END IF;
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END $function$;

-- nascem fechadas
REVOKE ALL ON FUNCTION public._fn_lcdpr_ano_travado(uuid, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._fn_lcdpr_trava_do_pagamento(uuid, date, text, boolean) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._fn_lcdpr_guarda_lancamento() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._fn_lcdpr_guarda_excecao() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._fn_lcdpr_guarda_regra() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_lcdpr_exercicio_situacao(uuid, uuid, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.fn_lcdpr_exercicio_reabrir(uuid, uuid, integer, text, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.fn_lcdpr_entrega_manual(uuid, smallint, integer, text, text, text, date, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_lcdpr_exercicio_situacao(uuid, uuid, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.fn_lcdpr_exercicio_reabrir(uuid, uuid, integer, text, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.fn_lcdpr_entrega_manual(uuid, smallint, integer, text, text, text, date, text, boolean) TO authenticated;

DROP TRIGGER IF EXISTS trg_zz_lcdpr_exercicio_travado ON public.financeiro_lancamentos_v2;
CREATE TRIGGER trg_zz_lcdpr_exercicio_travado
  BEFORE INSERT OR UPDATE OR DELETE ON public.financeiro_lancamentos_v2
  FOR EACH ROW EXECUTE FUNCTION public._fn_lcdpr_guarda_lancamento();
DROP TRIGGER IF EXISTS trg_zz_lcdpr_excecao_travada ON public.fin_livro_caixa_excecao;
CREATE TRIGGER trg_zz_lcdpr_excecao_travada
  BEFORE INSERT OR UPDATE ON public.fin_livro_caixa_excecao
  FOR EACH ROW EXECUTE FUNCTION public._fn_lcdpr_guarda_excecao();
DROP TRIGGER IF EXISTS trg_zz_lcdpr_regra_travada ON public.fin_livro_caixa_regra;
CREATE TRIGGER trg_zz_lcdpr_regra_travada
  BEFORE INSERT OR UPDATE OR DELETE ON public.fin_livro_caixa_regra
  FOR EACH ROW EXECUTE FUNCTION public._fn_lcdpr_guarda_regra();
