-- GESTAO-VISTA-01 (mock base aprovado 28/11 07:26; respostas G1–G6 do Gabriel 28/11 07:58) — os prazos e obrigações de todos os
-- clientes (consultor) e de um cliente (o próprio), numa leitura só. Cada item LÊ do seu DONO; nada de agenda paralela, exceto o que
-- não tem dono (G2: reunião e demanda).
--
-- O QUE ENTRA:
--   1. `gestao_compromissos` — SÓ o que não tem dono (reunião, demanda): cliente, data, título, se o cliente vê, concluída, cancelada.
--      Lê quem é do cliente (tenant_ok), o cliente só o que é `visivel_cliente`; grava SÓ o admin; nada se apaga (cancela).
--   2. `fn_gestao_vista(cliente, de, até)` — uma linha por item: cliente · tipo · título · data · estado (vencida · ate5 · prazo ·
--      concluida) · detalhe · de onde vem (ref + id) · fazenda. `cliente` nulo = todos (só admin); com cliente, tenant_ok.
--      Os donos (G1–G6):
--        · Evolução do rebanho por UF: `orgao_etapas` (declaracao, a tabela de prazos editável) × a UF da fazenda (`fazenda_cadastros`)
--          × `rebanho_declaracoes` (status 'declarada' = concluída). Só fazenda ativa com pecuária.
--        · Brucelose: o prazo da etapa (`orgao_etapas`, brucelose). ⚠ A leitura do Comprovante de Saldo (data da vacina, fêmeas 0–12)
--          NÃO está gravada no banco hoje (vive na tela do Code 5): v1 mostra só o prazo; concluída quando a leitura for gravada.
--        · Guias da folha: os lançamentos de saída de "Salários e Encargos" cuja descrição é de guia (INSS · FGTS · DARF · GPS · IRRF ·
--          e-Social) — `folha_guias` está vazia; concluída = paga (realizado/conciliado).
--        · Fechamento do mês: os pilares do dono (`_fn_status_pilares_fechamento`): P1 e P2 em oficial/não se aplica em TODAS as
--          fazendas ativas com pecuária; o prazo é o dia `config.prazo_fechamento_dia` do cliente (G3: padrão 10) do mês seguinte.
--        · Ciência das notas (G4, Ajuste SINIEF 14/26): nota só em resumo = sem ciência → prazo = autorização + 10 dias.
--        · Manifestação conclusiva (G4): com ciência (210210) e sem conclusiva (210200/210220/210240) → prazo = autorização + 90 dias.
--          O sistema SÓ avisa (a conclusiva é do cliente/contador — trava só-210210 intacta).
--        · Certificado digital: `fiscal_certificados` ativo, `valido_ate`.
--        · Reuniões e demandas: `gestao_compromissos`.
--      As notas viram UMA linha por cliente e prazo (com a contagem), não uma por nota.

SET LOCAL lock_timeout = '2s';

-- 1. o que não tem dono
CREATE TABLE public.gestao_compromissos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_id uuid NOT NULL REFERENCES public.clientes(id),
  data date NOT NULL,
  titulo text NOT NULL CHECK (length(btrim(titulo)) BETWEEN 3 AND 120),
  tipo text NOT NULL CHECK (tipo IN ('reuniao', 'demanda')),
  visivel_cliente boolean NOT NULL DEFAULT true,
  concluido_em timestamptz, concluido_por uuid,
  cancelado_em timestamptz, cancelado_por uuid, cancelado_motivo text,
  criado_por uuid DEFAULT auth.uid(), criado_em timestamptz NOT NULL DEFAULT now(), atualizado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_gestao_compromissos_cliente_data ON public.gestao_compromissos (cliente_id, data);
ALTER TABLE public.gestao_compromissos ENABLE ROW LEVEL SECURITY;
CREATE POLICY gestao_compromissos_select ON public.gestao_compromissos FOR SELECT TO authenticated
  USING (public.tenant_ok(cliente_id) AND (visivel_cliente OR public.is_admin_agroinblue((SELECT auth.uid()))));
CREATE POLICY gestao_compromissos_insert ON public.gestao_compromissos FOR INSERT TO authenticated
  WITH CHECK (public.is_admin_agroinblue((SELECT auth.uid())));
CREATE POLICY gestao_compromissos_update ON public.gestao_compromissos FOR UPDATE TO authenticated
  USING (public.is_admin_agroinblue((SELECT auth.uid()))) WITH CHECK (public.is_admin_agroinblue((SELECT auth.uid())));
REVOKE ALL ON public.gestao_compromissos FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE ON public.gestao_compromissos TO authenticated;
CREATE TRIGGER trg_trilha_registro AFTER INSERT OR UPDATE OR DELETE ON public.gestao_compromissos
  FOR EACH ROW EXECUTE FUNCTION public._fn_trilha_registro();
CREATE TRIGGER trg_sem_delete_direto BEFORE DELETE ON public.gestao_compromissos
  FOR EACH ROW EXECUTE FUNCTION public._fn_sem_delete_direto();
CREATE TRIGGER trg_atualizado_em BEFORE UPDATE ON public.gestao_compromissos
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 2. a leitura única
CREATE FUNCTION public.fn_gestao_vista(p_cliente uuid, p_de date, p_ate date)
RETURNS TABLE(cliente_id uuid, tipo text, titulo text, data date, estado text, detalhe text, ref text, ref_id uuid, fazenda_id uuid)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE
  v_admin boolean := public.is_admin_agroinblue(auth.uid());
  v_hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  v_ids uuid[];
BEGIN
  IF p_de IS NULL OR p_ate IS NULL OR p_de > p_ate OR p_ate - p_de > 400 THEN
    RAISE EXCEPTION 'Gestão à vista: período inválido (até 400 dias).' USING ERRCODE = '22023';
  END IF;
  IF p_cliente IS NULL THEN
    IF NOT v_admin THEN RAISE EXCEPTION 'Gestão à vista: sem acesso.' USING ERRCODE = '42501'; END IF;
    SELECT array_agg(c.id) INTO v_ids FROM clientes c WHERE c.ativo IS NOT FALSE;
  ELSE
    IF NOT coalesce(public.tenant_ok(p_cliente), false) THEN
      RAISE EXCEPTION 'Gestão à vista: sem acesso a este cliente.' USING ERRCODE = '42501';
    END IF;
    v_ids := ARRAY[p_cliente];
  END IF;

  RETURN QUERY
  WITH itens AS (
    -- Evolução do rebanho (declaração ao órgão), por fazenda
    SELECT f.cliente_id AS cli, 'rebanho'::text AS tp, ('Evolução do rebanho · ' || e.orgao || '/' || e.uf) AS tit,
           coalesce(e.prorrogado_ate, e.fim) AS dt,
           EXISTS (SELECT 1 FROM rebanho_declaracoes d WHERE d.fazenda_id = f.id AND d.etapa_id = e.id AND d.status = 'declarada') AS feito,
           f.nome AS det, 'rebanho_declaracao'::text AS rf, e.id AS rid, f.id AS faz
      FROM orgao_etapas e
      JOIN fazenda_cadastros fc ON fc.estado = e.uf
      JOIN fazendas f ON f.id = fc.fazenda_id
     WHERE e.ativo AND e.tipo = 'declaracao' AND f.cliente_id = ANY (v_ids) AND f.status_operacional = 'ativa' AND f.tem_pecuaria IS TRUE
       AND coalesce(e.prorrogado_ate, e.fim) BETWEEN p_de AND p_ate
    UNION ALL
    -- Brucelose (v1: o prazo da etapa)
    SELECT f.cliente_id, 'sanidade', ('Brucelose · ' || e.orgao || '/' || e.uf), coalesce(e.prorrogado_ate, e.fim), false,
           f.nome, 'orgao_etapa', e.id, f.id
      FROM orgao_etapas e
      JOIN fazenda_cadastros fc ON fc.estado = e.uf
      JOIN fazendas f ON f.id = fc.fazenda_id
     WHERE e.ativo AND e.tipo = 'brucelose' AND f.cliente_id = ANY (v_ids) AND f.status_operacional = 'ativa' AND f.tem_pecuaria IS TRUE
       AND coalesce(e.prorrogado_ate, e.fim) BETWEEN p_de AND p_ate
    UNION ALL
    -- Guias da folha (os lançamentos de encargos)
    SELECT l.cliente_id, 'folha', l.descricao, l.data_vencimento, l.status_transacao IN ('realizado', 'conciliado'),
           l.subcentro, 'lancamento', l.id, l.fazenda_id
      FROM financeiro_lancamentos_v2 l
     WHERE l.cliente_id = ANY (v_ids) AND l.cancelado IS NOT TRUE AND l.tipo_operacao LIKE '2%'
       AND l.subcentro ~ '^Salários e Encargos' AND l.descricao ~* '(inss|fgts|darf|gps|irrf|e-?social)'
       AND l.data_vencimento BETWEEN p_de AND p_ate
    UNION ALL
    -- Fechamento do mês (os pilares do dono), por cliente
    SELECT x.cli, 'fechamento', ('Fechamento do mês · ' || to_char(x.mes, 'MM/YYYY')), x.prazo,
           NOT EXISTS (SELECT 1 FROM fazendas f2
                        WHERE f2.cliente_id = x.cli AND f2.status_operacional = 'ativa' AND f2.tem_pecuaria IS TRUE
                          AND NOT (
                            (public._fn_status_pilares_fechamento(f2.id, to_char(x.mes, 'YYYY-MM')) #>> '{p1_mapa_pastos,status}') IN ('oficial', 'nao_aplicavel')
                            AND (public._fn_status_pilares_fechamento(f2.id, to_char(x.mes, 'YYYY-MM')) #>> '{p2_valor_rebanho,status}') IN ('oficial', 'nao_aplicavel'))),
           NULL::text, 'fechamento', NULL::uuid, NULL::uuid
      FROM (SELECT c.id AS cli, m.mes::date AS mes,
                   ((m.mes + interval '1 month')::date + (coalesce(nullif(c.config->>'prazo_fechamento_dia', '')::int, 10) - 1)) AS prazo
              FROM clientes c
              CROSS JOIN generate_series(date_trunc('month', p_de - interval '1 month'), date_trunc('month', p_ate), interval '1 month') m(mes)
             WHERE c.id = ANY (v_ids)
               AND EXISTS (SELECT 1 FROM fazendas f3 WHERE f3.cliente_id = c.id AND f3.status_operacional = 'ativa' AND f3.tem_pecuaria IS TRUE)) x
     WHERE x.prazo BETWEEN p_de AND p_ate
    UNION ALL
    -- Ciência das notas (10 dias da autorização), uma linha por cliente e prazo
    SELECT r.cliente_id, 'fiscal', ('Ciência das notas (' || count(*) || ')'), (r.emissao::date + 10), false,
           NULL::text, 'notas_ciencia', NULL::uuid, NULL::uuid
      FROM fiscal_dfe_recebidos r
     WHERE r.cliente_id = ANY (v_ids) AND r.situacao = 'resumo' AND r.emissao IS NOT NULL
       AND (r.emissao::date + 10) BETWEEN p_de AND p_ate
     GROUP BY r.cliente_id, (r.emissao::date + 10)
    UNION ALL
    -- Manifestação conclusiva (90 dias da autorização, depois da ciência), uma linha por cliente e prazo
    SELECT r.cliente_id, 'fiscal', ('Manifestação conclusiva (' || count(*) || ')'), (r.emissao::date + 90), false,
           'confirmar · desconhecer · não realizada (o sistema só avisa)', 'notas_conclusiva', NULL::uuid, NULL::uuid
      FROM fiscal_dfe_recebidos r
     WHERE r.cliente_id = ANY (v_ids) AND r.emissao IS NOT NULL AND r.situacao <> 'cancelado_na_sefaz'
       AND EXISTS (SELECT 1 FROM fiscal_dfe_eventos ev WHERE ev.chave = r.chave AND ev.tp_evento = '210210' AND ev.cstat IN ('135', '136'))
       AND NOT EXISTS (SELECT 1 FROM fiscal_dfe_eventos ev WHERE ev.chave = r.chave AND ev.tp_evento IN ('210200', '210220', '210240'))
       AND (r.emissao::date + 90) BETWEEN p_de AND p_ate
     GROUP BY r.cliente_id, (r.emissao::date + 90)
    UNION ALL
    -- Certificado digital vencendo
    SELECT ce.cliente_id, 'fiscal', 'Certificado digital vence', ce.valido_ate::date, false,
           ce.documento, 'certificado', ce.id, NULL::uuid
      FROM fiscal_certificados ce
     WHERE ce.cliente_id = ANY (v_ids) AND ce.situacao = 'ativo' AND ce.valido_ate::date BETWEEN p_de AND p_ate
    UNION ALL
    -- Reuniões e demandas (o que não tem dono)
    SELECT g.cliente_id, g.tipo, g.titulo, g.data, g.concluido_em IS NOT NULL, NULL::text, 'compromisso', g.id, NULL::uuid
      FROM gestao_compromissos g
     WHERE g.cliente_id = ANY (v_ids) AND g.cancelado_em IS NULL AND g.data BETWEEN p_de AND p_ate
       AND (g.visivel_cliente OR v_admin)
  )
  SELECT i.cli, i.tp, i.tit, i.dt,
         CASE WHEN i.feito THEN 'concluida' WHEN i.dt < v_hoje THEN 'vencida' WHEN i.dt <= v_hoje + 5 THEN 'ate5' ELSE 'prazo' END,
         i.det, i.rf, i.rid, i.faz
    FROM itens i
   ORDER BY i.dt, i.cli, i.tp, i.tit;
END $f$;
REVOKE ALL ON FUNCTION public.fn_gestao_vista(uuid, date, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_gestao_vista(uuid, date, date) TO authenticated;