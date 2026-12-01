-- OC-LISTA-LAYOUT-01 (mock v2 aprovado pelo Gabriel 01/12 16:41, Chat 19:42/19:44) — o NÚMERO da OC, sequencial por cliente ("OC 0063"),
-- no lugar do pedaço do id ("a1f3c9e2") que a Central e os diálogos mostravam. Até aqui a OC não tinha número humano
-- (`numero_documento` é o documento da negociação e está vazio nas 63 do NJ).
-- ⚠ As existentes recebem o número pela ORDEM DE CRIAÇÃO (created_at, id), por cliente; rascunho e cancelada também contam (o número é da
--    OC, não do estado dela). Nada muda nas linhas além da coluna nova.
-- ⚠ As novas ganham o número no gatilho BEFORE INSERT (max + 1 do cliente, sob trava por cliente: duas criações ao mesmo tempo não pegam
--    o mesmo número). Número informado na inserção é recusado se repetir (índice único).
-- ⚠ Tabela em uso: lock_timeout curto; a coluna nasce nula, é preenchida e só então vira NOT NULL.
SET LOCAL lock_timeout = '2s';
SET LOCAL statement_timeout = '8s';

ALTER TABLE public.zoo_operacoes_comerciais ADD COLUMN numero integer;

DO $$
DECLARE v_total int; v_feitos int;
BEGIN
  PERFORM set_config('app.via', 'OC-LISTA-LAYOUT-01 lote 115660', true);
  SELECT count(*) INTO v_total FROM public.zoo_operacoes_comerciais;
  UPDATE public.zoo_operacoes_comerciais o
     SET numero = n.seq
    FROM (SELECT id, row_number() OVER (PARTITION BY cliente_id ORDER BY created_at, id) AS seq
            FROM public.zoo_operacoes_comerciais) n
   WHERE n.id = o.id AND o.numero IS NULL;
  GET DIAGNOSTICS v_feitos = ROW_COUNT;
  IF v_feitos <> v_total THEN
    RAISE EXCEPTION 'lote 115660: esperava numerar % OCs, numerou %', v_total, v_feitos;
  END IF;
END $$;

ALTER TABLE public.zoo_operacoes_comerciais ALTER COLUMN numero SET NOT NULL;
CREATE UNIQUE INDEX zoo_operacoes_comerciais_cliente_numero_uq ON public.zoo_operacoes_comerciais (cliente_id, numero);
COMMENT ON COLUMN public.zoo_operacoes_comerciais.numero IS
  'OC-LISTA-LAYOUT-01: número humano da OC, sequencial por cliente (ordem de criação); dado pelo gatilho trg_oc_numero na inserção.';

CREATE OR REPLACE FUNCTION public._fn_oc_numero()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $fn$
BEGIN
  IF NEW.numero IS NULL THEN
    PERFORM pg_advisory_xact_lock(hashtext('oc_numero:' || NEW.cliente_id::text));
    SELECT coalesce(max(o.numero), 0) + 1 INTO NEW.numero
      FROM public.zoo_operacoes_comerciais o WHERE o.cliente_id = NEW.cliente_id;
  END IF;
  RETURN NEW;
END $fn$;
REVOKE ALL ON FUNCTION public._fn_oc_numero() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER trg_oc_numero BEFORE INSERT ON public.zoo_operacoes_comerciais
  FOR EACH ROW EXECUTE FUNCTION public._fn_oc_numero();
