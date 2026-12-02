-- CARTAO-FATURA-06 + CARTAO-REGRA-01 (mock v4 aprovado pelo Gabriel 02/12 09:31; Chat 09:35/09:03/08:12) — o gravador da fatura
-- (fn_fatura_cartao_gravar, lote 118540/118840) ganha:
--   (1) o gesto PAGAR: o lançamento DESTE cartão vira realizado com a data de pagamento = o vencimento desta fatura (a regra fixa do
--       cartão); e a chave "pagar": true junto do mover/ajustar faz o mesmo no mesmo item (trocar conta + pagar = um clique);
--   (2) o PORTADOR: o item traz o "final" da linha da fatura → financeiro_lancamentos_v2.cartao_portador_id (coluna NOVA, FK para
--       cartao_portadores do lote 118730; a trava confere que o portador é do MESMO cartão do lançamento);
--   (3) o CARTÃO ESTIMADO (conta_origem = 'estimado', lote 113710) vira 'documento' quando a fatura confirma.
-- O retrato da trilha passa a guardar data_pagamento, cartao_portador_id e conta_origem, e o "Desfazer gravação" os devolve (só quando o
-- retrato os tem: as gravações antigas voltam como antes). Nada se apaga. Patch das 3 funções guardado pelo md5 da definição viva.
SET LOCAL lock_timeout = '2s';

ALTER TABLE public.financeiro_lancamentos_v2
  ADD COLUMN IF NOT EXISTS cartao_portador_id uuid REFERENCES public.cartao_portadores(id) ON DELETE SET NULL;
COMMENT ON COLUMN public.financeiro_lancamentos_v2.cartao_portador_id IS
  'CARTAO-FATURA-06: o portador (titular/adicional, pelo final) da compra no cartão; só de um portador do MESMO cartão (trg_lanc_portador_mesma_conta).';
CREATE INDEX IF NOT EXISTS idx_fin_lanc_v2_cartao_portador ON public.financeiro_lancamentos_v2 (cartao_portador_id) WHERE cartao_portador_id IS NOT NULL;

-- a trilha da gravação passa a aceitar o gesto 'pagar' (o ensaio pegou: fcgi_gesto só tinha lancar/mover/ajustar)
ALTER TABLE public.fatura_cartao_gravacao_itens DROP CONSTRAINT IF EXISTS fcgi_gesto;
ALTER TABLE public.fatura_cartao_gravacao_itens ADD CONSTRAINT fcgi_gesto CHECK (gesto IN ('lancar', 'mover', 'ajustar', 'pagar'));

CREATE OR REPLACE FUNCTION public._fn_lanc_portador_mesma_conta() RETURNS trigger
  LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
BEGIN
  IF NEW.cartao_portador_id IS NOT NULL AND NOT EXISTS (
       SELECT 1 FROM public.cartao_portadores p WHERE p.id = NEW.cartao_portador_id AND p.conta_bancaria_id = NEW.conta_bancaria_id) THEN
    RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'O portador escolhido não é deste cartão.';
  END IF;
  RETURN NEW;
END $f$;
REVOKE ALL ON FUNCTION public._fn_lanc_portador_mesma_conta() FROM PUBLIC, anon;
DROP TRIGGER IF EXISTS trg_lanc_portador_mesma_conta ON public.financeiro_lancamentos_v2;
CREATE TRIGGER trg_lanc_portador_mesma_conta BEFORE INSERT OR UPDATE OF cartao_portador_id, conta_bancaria_id ON public.financeiro_lancamentos_v2
  FOR EACH ROW WHEN (NEW.cartao_portador_id IS NOT NULL) EXECUTE FUNCTION public._fn_lanc_portador_mesma_conta();

DO $do$
DECLARE d text; n text;
  FUNCTION_RETRATO constant text := 'c4b462afe5324bdb95f21aff6c740a1f';
  FUNCTION_DESFAZER constant text := '7a78b208ea61b8bc92373434fc674be8';
  FUNCTION_GRAVAR   constant text := '7277566b471e76ca0429ba858f3900f6';
BEGIN
  -- ── o retrato da trilha ──
  d := pg_get_functiondef('public._fn_fatura_cartao_retrato(uuid)'::regprocedure);
  IF md5(d) <> FUNCTION_RETRATO THEN RAISE EXCEPTION 'o retrato mudou desde a leitura (md5 %): nada aplicado', md5(d); END IF;
  n := replace(d, $a$'valor_do_mes_em', l.valor_do_mes_em, 'valor_do_mes_origem', l.valor_do_mes_origem)$a$,
                  $b$'valor_do_mes_em', l.valor_do_mes_em, 'valor_do_mes_origem', l.valor_do_mes_origem,
           'data_pagamento', l.data_pagamento, 'cartao_portador_id', l.cartao_portador_id, 'conta_origem', l.conta_origem)$b$);
  IF n = d THEN RAISE EXCEPTION 'retrato: âncora não achada'; END IF;
  EXECUTE n;

  -- ── o desfazer devolve status/pagamento/portador/origem (quando o retrato os tem) ──
  d := pg_get_functiondef('public.fn_fatura_cartao_desfazer(uuid, text, boolean)'::regprocedure);
  IF md5(d) <> FUNCTION_DESFAZER THEN RAISE EXCEPTION 'o desfazer mudou desde a leitura (md5 %): nada aplicado', md5(d); END IF;
  n := replace(d, $a$valor_do_mes_origem = CASE WHEN v_i.antes ? 'valor_do_mes_em' THEN v_i.antes->>'valor_do_mes_origem' ELSE valor_do_mes_origem END
             WHERE id = v_l.id;$a$,
    $b$valor_do_mes_origem = CASE WHEN v_i.antes ? 'valor_do_mes_em' THEN v_i.antes->>'valor_do_mes_origem' ELSE valor_do_mes_origem END,
                   -- CARTAO-FATURA-06: o "pagar" e o portador voltam (só o retrato novo os tem)
                   status_transacao = CASE WHEN v_i.antes ? 'data_pagamento' THEN v_i.antes->>'status_transacao' ELSE status_transacao END,
                   data_pagamento = CASE WHEN v_i.antes ? 'data_pagamento' THEN (v_i.antes->>'data_pagamento')::date ELSE data_pagamento END,
                   cartao_portador_id = CASE WHEN v_i.antes ? 'cartao_portador_id' THEN (v_i.antes->>'cartao_portador_id')::uuid ELSE cartao_portador_id END,
                   conta_origem = CASE WHEN v_i.antes ? 'conta_origem' THEN v_i.antes->>'conta_origem' ELSE conta_origem END
             WHERE id = v_l.id;$b$);
  IF n = d THEN RAISE EXCEPTION 'desfazer: âncora não achada'; END IF;
  EXECUTE n;

  -- ── o gravador: o gesto PAGAR, a chave "pagar", o portador e o estimado ──
  d := pg_get_functiondef('public.fn_fatura_cartao_gravar(uuid, uuid, jsonb, jsonb, boolean)'::regprocedure);
  IF md5(d) <> FUNCTION_GRAVAR THEN RAISE EXCEPTION 'o gravador mudou desde a leitura (md5 %): nada aplicado', md5(d); END IF;
  n := d;
  n := replace(n, $a$v_gesto NOT IN ('lancar', 'mover', 'ajustar') THEN
      v_rec_m := 'gesto_invalido'; v_rec_f := 'Gesto desconhecido: só lançar, mover ou ajustar.';$a$,
                  $b$v_gesto NOT IN ('lancar', 'mover', 'ajustar', 'pagar') THEN
      v_rec_m := 'gesto_invalido'; v_rec_f := 'Gesto desconhecido: só lançar, mover, ajustar ou pagar.';$b$);
  n := replace(n, $a$      ELSIF v_gesto = 'mover' AND v_l.conta_bancaria_id = p_conta AND v_l.data_vencimento IS NOT DISTINCT FROM v_venc THEN$a$,
                  $b$      ELSIF v_gesto = 'pagar' AND v_l.conta_bancaria_id IS DISTINCT FROM p_conta THEN
        v_rec_m := 'outra_conta'; v_rec_f := 'Está em outra conta: use mover (com pagar).';
      ELSIF v_gesto = 'mover' AND v_l.conta_bancaria_id = p_conta AND v_l.data_vencimento IS NOT DISTINCT FROM v_venc
            AND NOT coalesce((v_it->>'pagar')::boolean, false) THEN$b$);
  n := replace(n, $a$      ELSIF v_gesto = 'ajustar' AND v_valor = round(v_l.valor, 2) THEN$a$,
                  $b$      ELSIF v_gesto = 'ajustar' AND v_valor = round(v_l.valor, 2) AND NOT coalesce((v_it->>'pagar')::boolean, false) THEN$b$);
  n := replace(n, $a$          ELSE
            UPDATE public.financeiro_lancamentos_v2 SET valor = v_valor,$a$,
                  $b$          ELSIF v_gesto = 'ajustar' THEN
            UPDATE public.financeiro_lancamentos_v2 SET valor = v_valor,$b$);
  n := replace(n, $a$            v_n_ajustar := v_n_ajustar + 1;
          END IF;$a$,
                  $b$            v_n_ajustar := v_n_ajustar + 1;
          END IF;
          -- CARTAO-FATURA-06: pagar (o gesto ou a chave) = realizado com a data de pagamento = o vencimento desta fatura
          IF v_gesto = 'pagar' OR coalesce((v_it->>'pagar')::boolean, false) THEN
            UPDATE public.financeiro_lancamentos_v2 SET status_transacao = 'realizado', data_pagamento = v_venc
             WHERE id = v_lid AND cliente_id = p_cliente;
          END IF;$b$);
  n := replace(n, $a$          v_lid := v_novo; v_n_lancar := v_n_lancar + 1;$a$,
                  $b$          v_lid := v_novo; v_n_lancar := v_n_lancar + 1;
          UPDATE public.financeiro_lancamentos_v2 SET conta_origem = 'documento' WHERE id = v_lid AND conta_origem IS NULL;$b$);
  -- o portador (pelo final da linha) e o estimado confirmado — em todo gesto, depois da mudança
  n := replace(n, $a$      EXCEPTION WHEN others THEN
        v_recusadas := v_recusadas + 1;
        v_recusa := jsonb_build_object('motivo', 'banco_recusou', 'frase', sqlerrm);$a$,
                  $b$        UPDATE public.financeiro_lancamentos_v2
           SET cartao_portador_id = coalesce((SELECT p.id FROM public.cartao_portadores p WHERE p.conta_bancaria_id = p_conta
                                               AND p.final = nullif(btrim(coalesce(v_it->>'final', '')), '') AND p.ativo LIMIT 1), cartao_portador_id),
               conta_origem = CASE WHEN conta_origem = 'estimado' THEN 'documento' ELSE conta_origem END
         WHERE id = v_lid AND cliente_id = p_cliente AND conta_bancaria_id = p_conta;
      EXCEPTION WHEN others THEN
        v_recusadas := v_recusadas + 1;
        v_recusa := jsonb_build_object('motivo', 'banco_recusou', 'frase', sqlerrm);$b$);
  IF (length(n) - length(d)) < 1000 OR position($x$v_gesto = 'pagar' OR coalesce((v_it->>'pagar')::boolean, false)$x$ in n) = 0
     OR position($x$ELSIF v_gesto = 'ajustar' THEN$x$ in n) = 0 OR position($x$'pagar') THEN$x$ in n) = 0
     OR position($x$Está em outra conta: use mover (com pagar).$x$ in n) = 0 OR position($x$AND p.final = nullif$x$ in n) = 0
     OR position($x$conta_origem = 'documento' WHERE id = v_lid AND conta_origem IS NULL$x$ in n) = 0
     OR position($x$AND NOT coalesce((v_it->>'pagar')::boolean, false) THEN$x$ in n) = 0 THEN
    RAISE EXCEPTION 'gravador: alguma âncora não casou (nada aplicado)';
  END IF;
  EXECUTE n;
END $do$;
