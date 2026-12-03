-- PARCELAMENTOS-01 P4 (Gabriel 03/12 12:22: "SIM — pessoas do seguro no molde do cartao_portadores"). O seguro de VIDA (pessoal ou de
-- funcionário) liga UMA OU MAIS PESSOAS em vez de bem. Nada de cadastro paralelo: a pessoa é (a) um FUNCIONÁRIO da Folha
-- (folha_funcionarios), (b) um TITULAR (fiscal_titulares: o produtor/sócio) ou (c) só o NOME + parentesco, para a família que não tem cadastro
-- em lugar nenhum (a Fernanda: "esposa") — exatamente como o portador do cartão (cartao_portadores: funcionario_id | titular_fiscal_id | nome).
--   1. seguro_pessoas (uma das três, nunca duas; nada se apaga: sair = cancelado com motivo) · RLS por tenant, escrita só pela RPC
--   2. fn_seguro_pessoas_salvar(seguro, pessoas, motivo, simular): a LISTA inteira (o que sai é cancelado; o que entra nasce); prévia por
--      padrão; trilha 'pessoas' com antes × depois; recusa: seguro encerrado, pessoa de outro cliente (42501), duas na mesma linha, repetida
--   3. fn_seguros_lista devolve 'pessoas' (nome para mostrar + de onde vem) — patch guardado pelo md5 da definição viva
SET LOCAL lock_timeout = '2s';

CREATE TABLE public.seguro_pessoas (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_id       uuid NOT NULL,
  seguro_id        uuid NOT NULL REFERENCES public.seguros(id),
  funcionario_id   uuid REFERENCES public.folha_funcionarios(id),
  titular_id       uuid REFERENCES public.fiscal_titulares(id),
  nome             text,
  parentesco       text,
  criado_em        timestamptz NOT NULL DEFAULT now(),
  criado_por       uuid,
  cancelado_em     timestamptz,
  cancelado_por    uuid,
  cancelado_motivo text,
  CONSTRAINT seguro_pessoas_uma_so CHECK (num_nonnulls(funcionario_id, titular_id, nullif(btrim(coalesce(nome, '')), '')) = 1),
  CONSTRAINT seguro_pessoas_parentesco_so_do_nome CHECK (parentesco IS NULL OR nome IS NOT NULL)
);
CREATE INDEX idx_seguro_pessoas_seguro ON public.seguro_pessoas (seguro_id) WHERE cancelado_em IS NULL;
CREATE UNIQUE INDEX uq_seguro_pessoas_func ON public.seguro_pessoas (seguro_id, funcionario_id) WHERE funcionario_id IS NOT NULL AND cancelado_em IS NULL;
CREATE UNIQUE INDEX uq_seguro_pessoas_titular ON public.seguro_pessoas (seguro_id, titular_id) WHERE titular_id IS NOT NULL AND cancelado_em IS NULL;
CREATE UNIQUE INDEX uq_seguro_pessoas_nome ON public.seguro_pessoas (seguro_id, lower(btrim(nome))) WHERE nome IS NOT NULL AND cancelado_em IS NULL;
ALTER TABLE public.seguro_pessoas ENABLE ROW LEVEL SECURITY;
CREATE POLICY seguro_pessoas_select ON public.seguro_pessoas FOR SELECT TO authenticated USING (public.tenant_ok(cliente_id));
REVOKE ALL ON public.seguro_pessoas FROM public, anon, authenticated;
GRANT SELECT ON public.seguro_pessoas TO authenticated;
GRANT ALL ON public.seguro_pessoas TO service_role;

ALTER TABLE public.seguro_trilha DROP CONSTRAINT seguro_trilha_acao_check;
ALTER TABLE public.seguro_trilha ADD CONSTRAINT seguro_trilha_acao_check CHECK (acao IN ('criado', 'editado', 'encerrado', 'documento', 'pessoas'));

/* o nome para mostrar e de onde vem (a mesma regra na lista e na RPC) */
CREATE OR REPLACE FUNCTION public._fn_seguro_pessoas_json(p_seguro uuid) RETURNS jsonb
  LANGUAGE sql STABLE SET search_path TO 'public' AS $f$
  SELECT coalesce(jsonb_agg(jsonb_build_object(
           'id', p.id,
           'origem', CASE WHEN p.funcionario_id IS NOT NULL THEN 'funcionario' WHEN p.titular_id IS NOT NULL THEN 'titular' ELSE 'familia' END,
           'funcionario_id', p.funcionario_id, 'titular_id', p.titular_id,
           'nome', coalesce(f.nome, t.nome, p.nome), 'parentesco', p.parentesco)
         ORDER BY CASE WHEN p.titular_id IS NOT NULL THEN 0 WHEN p.nome IS NOT NULL THEN 1 ELSE 2 END, coalesce(f.nome, t.nome, p.nome)), '[]'::jsonb)
    FROM public.seguro_pessoas p
    LEFT JOIN public.folha_funcionarios f ON f.id = p.funcionario_id
    LEFT JOIN public.fiscal_titulares t ON t.id = p.titular_id
   WHERE p.seguro_id = p_seguro AND p.cancelado_em IS NULL
$f$;
REVOKE ALL ON FUNCTION public._fn_seguro_pessoas_json(uuid) FROM public, anon;

CREATE OR REPLACE FUNCTION public.fn_seguro_pessoas_salvar(p_seguro_id uuid, p_pessoas jsonb, p_motivo text DEFAULT NULL, p_simular boolean DEFAULT true)
  RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE
  s public.seguros; e jsonb; v_antes jsonb; v_depois jsonb; v_sim boolean := coalesce(p_simular, true);
  v_novas jsonb := '[]'::jsonb; v_sai uuid[] := '{}'; v_n_entra int := 0; k text; v_chave text; v_chaves text[] := '{}';
  v_func uuid; v_tit uuid; v_nome text; v_par text; v_id uuid;
BEGIN
  SELECT * INTO s FROM public.seguros WHERE id = p_seguro_id;
  IF NOT FOUND OR NOT coalesce(public.tenant_ok(s.cliente_id), false) THEN RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'sem acesso a este registro'; END IF;
  IF s.situacao <> 'vigente' THEN
    RETURN jsonb_build_object('ok', false, 'simulado', true, 'recusa', jsonb_build_object('motivo', 'encerrado', 'frase', 'Este seguro está encerrado.'));
  END IF;
  IF p_pessoas IS NULL OR jsonb_typeof(p_pessoas) <> 'array' THEN RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'A lista de pessoas tem de ser uma lista.'; END IF;
  v_antes := public._fn_seguro_pessoas_json(p_seguro_id);
  FOR e IN SELECT x FROM jsonb_array_elements(p_pessoas) x LOOP
    FOR k IN SELECT jsonb_object_keys(e) LOOP
      IF k NOT IN ('funcionario_id', 'titular_id', 'nome', 'parentesco') THEN RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = format('Campo %s não se usa aqui.', k); END IF;
    END LOOP;
    v_func := nullif(e->>'funcionario_id', '')::uuid; v_tit := nullif(e->>'titular_id', '')::uuid;
    v_nome := nullif(btrim(coalesce(e->>'nome', '')), ''); v_par := nullif(btrim(coalesce(e->>'parentesco', '')), '');
    IF num_nonnulls(v_func, v_tit, v_nome) <> 1 THEN
      RETURN jsonb_build_object('ok', false, 'simulado', true, 'recusa', jsonb_build_object('motivo', 'uma_so', 'frase', 'Cada pessoa é um funcionário, um titular ou um nome — uma das três.'));
    END IF;
    IF v_par IS NOT NULL AND v_nome IS NULL THEN
      RETURN jsonb_build_object('ok', false, 'simulado', true, 'recusa', jsonb_build_object('motivo', 'parentesco', 'frase', 'O parentesco é só para a pessoa da família (pelo nome).'));
    END IF;
    IF v_func IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.folha_funcionarios x WHERE x.id = v_func AND x.cliente_id = s.cliente_id)
       OR v_tit IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.fiscal_titulares x WHERE x.id = v_tit AND x.cliente_id = s.cliente_id) THEN
      RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'sem acesso a este registro';
    END IF;
    v_chave := coalesce('f:' || v_func, 't:' || v_tit, 'n:' || lower(v_nome));
    IF v_chave = ANY (v_chaves) THEN
      RETURN jsonb_build_object('ok', false, 'simulado', true, 'recusa', jsonb_build_object('motivo', 'repetida', 'frase', 'A mesma pessoa aparece duas vezes.'));
    END IF;
    v_chaves := v_chaves || v_chave;
    v_novas := v_novas || jsonb_build_object('funcionario_id', v_func, 'titular_id', v_tit, 'nome', v_nome, 'parentesco', v_par, 'chave', v_chave);
  END LOOP;
  /* o que sai: a viva cuja chave não está na lista nova */
  SELECT coalesce(array_agg(p.id), '{}') INTO v_sai FROM public.seguro_pessoas p
   WHERE p.seguro_id = p_seguro_id AND p.cancelado_em IS NULL
     AND coalesce('f:' || p.funcionario_id, 't:' || p.titular_id, 'n:' || lower(btrim(p.nome))) <> ALL (v_chaves);
  SELECT count(*) INTO v_n_entra FROM jsonb_array_elements(v_novas) x
   WHERE NOT EXISTS (SELECT 1 FROM public.seguro_pessoas p WHERE p.seguro_id = p_seguro_id AND p.cancelado_em IS NULL
                       AND coalesce('f:' || p.funcionario_id, 't:' || p.titular_id, 'n:' || lower(btrim(p.nome))) = x->>'chave');
  IF v_n_entra = 0 AND coalesce(array_length(v_sai, 1), 0) = 0 THEN
    RETURN jsonb_build_object('ok', true, 'simulado', v_sim, 'sem_mudanca', true, 'antes', v_antes, 'depois', v_antes);
  END IF;
  IF v_sim THEN
    RETURN jsonb_build_object('ok', true, 'simulado', true, 'sem_mudanca', false, 'entram', v_n_entra, 'saem', coalesce(array_length(v_sai, 1), 0), 'antes', v_antes);
  END IF;
  UPDATE public.seguro_pessoas SET cancelado_em = now(), cancelado_por = auth.uid(), cancelado_motivo = coalesce(nullif(btrim(coalesce(p_motivo, '')), ''), 'saiu da lista')
   WHERE id = ANY (v_sai);
  INSERT INTO public.seguro_pessoas (cliente_id, seguro_id, funcionario_id, titular_id, nome, parentesco, criado_por)
  SELECT s.cliente_id, p_seguro_id, nullif(x->>'funcionario_id', '')::uuid, nullif(x->>'titular_id', '')::uuid, nullif(x->>'nome', ''), nullif(x->>'parentesco', ''), auth.uid()
    FROM jsonb_array_elements(v_novas) x
   WHERE NOT EXISTS (SELECT 1 FROM public.seguro_pessoas p WHERE p.seguro_id = p_seguro_id AND p.cancelado_em IS NULL
                       AND coalesce('f:' || p.funcionario_id, 't:' || p.titular_id, 'n:' || lower(btrim(p.nome))) = x->>'chave');
  v_depois := public._fn_seguro_pessoas_json(p_seguro_id);
  INSERT INTO public.seguro_trilha (cliente_id, seguro_id, acao, antes, depois, motivo, por)
  VALUES (s.cliente_id, p_seguro_id, 'pessoas', jsonb_build_object('pessoas', v_antes), jsonb_build_object('pessoas', v_depois), nullif(btrim(coalesce(p_motivo, '')), ''), auth.uid());
  RETURN jsonb_build_object('ok', true, 'simulado', false, 'sem_mudanca', false, 'entram', v_n_entra, 'saem', coalesce(array_length(v_sai, 1), 0), 'antes', v_antes, 'depois', v_depois);
EXCEPTION WHEN unique_violation THEN
  RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'Esta pessoa acabou de ser ligada a este seguro. Nada foi gravado.';
END $f$;
REVOKE ALL ON FUNCTION public.fn_seguro_pessoas_salvar(uuid, jsonb, text, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.fn_seguro_pessoas_salvar(uuid, jsonb, text, boolean) TO authenticated;

DO $do$
DECLARE d text; n text;
  FUNCTION_LISTA constant text := 'f75af75e97d205648feacd2c8b5e6886';
BEGIN
  d := pg_get_functiondef('public.fn_seguros_lista(uuid, date)'::regprocedure);
  IF md5(d) <> FUNCTION_LISTA THEN RAISE EXCEPTION 'a lista mudou desde a leitura (md5 %): nada aplicado', md5(d); END IF;
  n := replace(d, $a$from public.seguro_bens sb join public.patrimonio_bens b on b.id = sb.bem_id where sb.seguro_id = s.id))$a$,
                  $b$from public.seguro_bens sb join public.patrimonio_bens b on b.id = sb.bem_id where sb.seguro_id = s.id),
      'pessoas', public._fn_seguro_pessoas_json(s.id))$b$);
  IF n = d THEN RAISE EXCEPTION 'lista: âncora não achada (nada aplicado)'; END IF;
  EXECUTE n;
END $do$;
