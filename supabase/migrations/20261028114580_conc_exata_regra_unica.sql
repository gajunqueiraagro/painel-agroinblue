-- CONC-EXATA-NAO-SUGERE · lote 114580 (Gabriel/Chat 01/12 11:06–11:15) — a REGRA ÚNICA da exata no motor da conciliação.
-- FASE 0 com números: visao-20261201-1110-CONC-EXATA-NAO-SUGERE-FASE0.md (adendo 2). O modal, a linha da Conferência, o contador e o
-- "Conciliar exatas" leem a MESMA coluna `exata` daqui — nenhuma regra na tela.
--   · EXATA = valor até 5 centavos + o fornecedor no texto do banco (_fn_fornecedor_no_texto: CPF/CNPJ · 1 palavra do nome · 2 da descrição,
--     sem as genéricas; ou o documento do p_ampliado, como antes) + mesma conta (a ESTIMADA não conta como outra) + até 15 dias (vencimento
--     ESTIMADO: a janela emissão…+90 do 114560) + com saldo, qualquer status; entre as candidatas, só a MAIS PERTO da data (empate na mesma
--     distância = nenhuma).
--   · SAI a perna "mesma conta + ≤ 3 dias SEM texto" (dava exata a dois fornecedores de mesmo valor).
-- Só LEITURA: a assinatura e as colunas são as de 114560. Duas funções auxiliares novas (STABLE, search_path vazio, só authenticated).
-- PATCH GUARDADO POR md5: exige o corpo de 114560 (2aadce91…), aplica 4 trocas (cada âncora 1 vez), confere o md5 do novo e só então recria.
-- DESFAZER: reaplicar 20261028114560_conc_exato_01.sql a partir do corpo de 114400 — ou recriar com o corpo de 114560 (md5 2aadce91…);
-- as duas auxiliares podem ficar (ninguém mais as chama).

SET LOCAL lock_timeout = '2s';
SET LOCAL statement_timeout = '30s';

-- (1) as palavras que identificam um texto: sem acento/caixa, ≥ 4 letras, não só número, fora as genéricas (lista medida no FASE 0)
CREATE OR REPLACE FUNCTION public._fn_palavras_que_identificam(p_texto text)
 RETURNS text[]
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $f$
  select coalesce(array_agg(distinct w), '{}'::text[])
    from unnest(pg_catalog.regexp_split_to_array(coalesce(public._fn_normalizar_texto(p_texto), ''), '[^a-z0-9]+')) w
   where length(w) >= 4 and w !~ '^[0-9]+$'
     and w <> all (array['enviado','recebido','pagamento','pagto','pgto','boleto','transf','transferencia','debito','credito','automatico',
                         'conta','compra','cartao','tarifa','ltda','eireli','banco','brasil','brasileiro','brasileira','sicredi','itau',
                         'bradesco','santander','caixa','agencia','liquidacao','titulo','titulos','mensalidade','servico','servicos',
                         'companhia','comercial','comercio','industria','industrial','limitada','segur','seguros','seguro','folha',
                         'produtos','produto','materiais','material','agropecuaria','agropecuarios','agricola','agricolas','equipamentos',
                         'distribuidora','transportes','locadora','veiculos','automoveis','gerais','nacional','administradora',
                         'administracao','associacao','cooperativa','engenharia','solucoes','tecnologia'])
$f$;

-- (2) o fornecedor está no texto do banco? o CPF/CNPJ dele nos dígitos do texto · ou UMA palavra do nome · ou DUAS palavras da descrição
--     do lançamento (uma só da descrição pegava "PEÇAS"). A última palavra do banco (a que o banco corta) casa pelo começo.
CREATE OR REPLACE FUNCTION public._fn_fornecedor_no_texto(p_banco text, p_descricao text, p_forn_nome text, p_forn_doc text)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $f$
  with b as (
    select public._fn_palavras_que_identificam(p_banco) as tok,
           (select x[array_length(x, 1)]
              from (select pg_catalog.regexp_split_to_array(coalesce(public._fn_normalizar_texto(p_banco), ''), '[^a-z0-9]+') as x) s) as ultimo,
           pg_catalog.regexp_replace(coalesce(p_banco, ''), '\D', '', 'g') as dig,
           pg_catalog.regexp_replace(coalesce(p_forn_doc, ''), '\D', '', 'g') as doc
  ),
  lado as (
    select 'forn'::text as origem, w from unnest(public._fn_palavras_que_identificam(p_forn_nome)) w
    union all
    select 'desc'::text, w from unnest(public._fn_palavras_que_identificam(p_descricao)) w
  ),
  casa as (
    select l.origem, a
      from b cross join lateral unnest(b.tok) a
      join lado l on l.w = a or (a = b.ultimo and l.w like a || '%')
  )
  select coalesce(p_banco, '') <> '' and (
           (length(b.doc) >= 11 and position(b.doc in b.dig) > 0)
        or exists (select 1 from casa where origem = 'forn')
        or (select count(distinct a) from casa where origem = 'desc') >= 2)
    from b
$f$;

REVOKE ALL ON FUNCTION public._fn_palavras_que_identificam(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public._fn_fornecedor_no_texto(text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public._fn_palavras_que_identificam(text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public._fn_fornecedor_no_texto(text, text, text, text) TO authenticated, service_role;


DO $mig$
DECLARE
  b text;
  n int;
BEGIN
  SELECT p.prosrc INTO b FROM pg_proc p WHERE p.proname = 'fn_candidatos_conciliacao' AND p.pronamespace = 'public'::regnamespace;
  IF md5(b) IS DISTINCT FROM '2aadce91f0b107213089a7576f5497a8' THEN
    RAISE EXCEPTION 'CONC-EXATA-NAO-SUGERE: o corpo de hoje não é o de 114560 (md5 %) — nada mudou', md5(b);
  END IF;
  n := (length(b) - length(replace(b, $ta0$      (abs(abs(t.valor) - abs(m.valor)) < 0.005) as valor_igual
      from public.financeiro_lancamentos_v2 t$ta0$, ''))) / length($ta0$      (abs(abs(t.valor) - abs(m.valor)) < 0.005) as valor_igual
      from public.financeiro_lancamentos_v2 t$ta0$);
  IF n <> 1 THEN RAISE EXCEPTION 'CONC-EXATA-NAO-SUGERE: a âncora 1 aparece % vezes — nada mudou', n; END IF;
  b := replace(b, $ta0$      (abs(abs(t.valor) - abs(m.valor)) < 0.005) as valor_igual
      from public.financeiro_lancamentos_v2 t$ta0$, $tb0$      (abs(abs(t.valor) - abs(m.valor)) < 0.005) as valor_igual,
      -- CONC-EXATA-NAO-SUGERE (Gabriel/Chat 01/12 11:15): valor PERTO (até 5 centavos) e o fornecedor no texto do banco — o texto só é
      -- lido quando o valor está perto (o resto nunca é exata)
      (abs(abs(t.valor) - abs(m.valor)) <= 0.05) as valor_perto,
      case when abs(abs(t.valor) - abs(m.valor)) <= 0.05
           then coalesce(public._fn_fornecedor_no_texto(m.descricao, t.descricao, f.nome, f.cpf_cnpj), false)
           else false end as texto_casa
      from public.financeiro_lancamentos_v2 t$tb0$);
  n := (length(b) - length(replace(b, $ta1$  pontuado as (
    select b.*,$ta1$, ''))) / length($ta1$  pontuado as (
    select b.*,$ta1$);
  IF n <> 1 THEN RAISE EXCEPTION 'CONC-EXATA-NAO-SUGERE: a âncora 2 aparece % vezes — nada mudou', n; END IF;
  b := replace(b, $ta1$  pontuado as (
    select b.*,$ta1$, $tb1$  pontuado0 as (
    select b.*,$tb1$);
  n := (length(b) - length(replace(b, $ta2$      -- CONC-EXATO-01: EXATO = valor igual (meio centavo) e — sem nada estimado — mesma conta e até 3 dias, QUALQUER status (o realizado sem
      -- extrato também); com vencimento/conta ESTIMADO, valor + fornecedor que confere (CNPJ do texto do banco ou o nome). O de antes
      -- (valor + CNPJ, qualquer banco) segue exato. O nome nunca faz o exato sozinho.
      coalesce(b.valor_igual and (
          b.documento_casa is not null
       or (not b.venc_estimado and not b.conta_estimada and not b.outra_conta and b.delta_dias <= 3)
       or ((b.venc_estimado or b.conta_estimada) and b.nome_casa)), false)         as exata,   -- NULL nunca (no DESC iria ao topo)$ta2$, ''))) / length($ta2$      -- CONC-EXATO-01: EXATO = valor igual (meio centavo) e — sem nada estimado — mesma conta e até 3 dias, QUALQUER status (o realizado sem
      -- extrato também); com vencimento/conta ESTIMADO, valor + fornecedor que confere (CNPJ do texto do banco ou o nome). O de antes
      -- (valor + CNPJ, qualquer banco) segue exato. O nome nunca faz o exato sozinho.
      coalesce(b.valor_igual and (
          b.documento_casa is not null
       or (not b.venc_estimado and not b.conta_estimada and not b.outra_conta and b.delta_dias <= 3)
       or ((b.venc_estimado or b.conta_estimada) and b.nome_casa)), false)         as exata,   -- NULL nunca (no DESC iria ao topo)$ta2$);
  IF n <> 1 THEN RAISE EXCEPTION 'CONC-EXATA-NAO-SUGERE: a âncora 3 aparece % vezes — nada mudou', n; END IF;
  b := replace(b, $ta2$      -- CONC-EXATO-01: EXATO = valor igual (meio centavo) e — sem nada estimado — mesma conta e até 3 dias, QUALQUER status (o realizado sem
      -- extrato também); com vencimento/conta ESTIMADO, valor + fornecedor que confere (CNPJ do texto do banco ou o nome). O de antes
      -- (valor + CNPJ, qualquer banco) segue exato. O nome nunca faz o exato sozinho.
      coalesce(b.valor_igual and (
          b.documento_casa is not null
       or (not b.venc_estimado and not b.conta_estimada and not b.outra_conta and b.delta_dias <= 3)
       or ((b.venc_estimado or b.conta_estimada) and b.nome_casa)), false)         as exata,   -- NULL nunca (no DESC iria ao topo)$ta2$, $tb2$      -- CONC-EXATA-NAO-SUGERE (regra ÚNICA, Gabriel/Chat 01/12 11:10–11:15): CANDIDATA a exata = valor até 5 centavos + o fornecedor no
      -- texto do banco (uma palavra do nome; só da descrição, duas; ou o CPF/CNPJ; ou o documento do p_ampliado) + mesma conta (a conta
      -- ESTIMADA não conta como outra) + até 15 dias (vencimento ESTIMADO: a janela emissão…+90 do 114560) + ainda com saldo, qualquer
      -- status. A EXATA (a mais perto) sai em `pontuado`, logo abaixo. A perna "≤ 3 dias sem texto" do 114560 SAIU.
      coalesce(b.valor_perto and b.saldo > 0
        and (b.texto_casa or b.documento_casa is not null)
        and (not b.outra_conta or b.conta_estimada)
        and (b.delta_dias <= 15 or (b.venc_estimado and b.mov_data between b.competencia and b.competencia + 90)), false) as exata_cand,$tb2$);
  n := (length(b) - length(replace(b, $ta3$      from base b
  ),
  elegivel as ($ta3$, ''))) / length($ta3$      from base b
  ),
  elegivel as ($ta3$);
  IF n <> 1 THEN RAISE EXCEPTION 'CONC-EXATA-NAO-SUGERE: a âncora 4 aparece % vezes — nada mudou', n; END IF;
  b := replace(b, $ta3$      from base b
  ),
  elegivel as ($ta3$, $tb3$      from base b
  ),
  -- CONC-EXATA-NAO-SUGERE: das candidatas, a EXATA é a MAIS PERTO da data; duas na mesma distância = nenhuma (o Gabriel escolhe)
  pontuado as (
    select p0.*,
           coalesce(p0.exata_cand
             and p0.delta_dias = min(p0.delta_dias) filter (where p0.exata_cand) over ()
             and count(*) filter (where p0.exata_cand) over (partition by p0.delta_dias) = 1, false) as exata
      from pontuado0 p0
  ),
  elegivel as ($tb3$);
  IF md5(b) IS DISTINCT FROM 'bfe9c61f47cbc4dc42d1cb1ef412a4ab' THEN
    RAISE EXCEPTION 'CONC-EXATA-NAO-SUGERE: o corpo novo não é o ensaiado (md5 %) — nada mudou', md5(b);
  END IF;
  EXECUTE $cab$CREATE OR REPLACE FUNCTION public.fn_candidatos_conciliacao(p_cliente_id uuid, p_extrato_id uuid, p_limite integer DEFAULT 10, p_ampliado boolean DEFAULT false)
 RETURNS TABLE(id uuid, descricao text, favorecido text, numero_documento text, data_referencia date, valor text, status text, ja_conciliado text, saldo text, delta_valor text, delta_dias integer, score integer, pre_marcado boolean, ambiguo boolean, indisponivel boolean, motivo_indisponivel text, transferencia_id uuid, contraparte_nome text, competencia date, vencimento date, pagamento date, vencido boolean, dias_atraso integer,
               conta_bancaria_id uuid, conta_nome text, outra_conta boolean, documento_casa text, exata boolean, origem text,
               parcela_id uuid, parcela_rotulo text, dias_uteis integer)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $cab$ || quote_literal(b);
END
$mig$;

REVOKE ALL ON FUNCTION public.fn_candidatos_conciliacao(uuid, uuid, integer, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_candidatos_conciliacao(uuid, uuid, integer, boolean) TO authenticated, service_role;
