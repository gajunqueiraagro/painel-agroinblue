-- ONBOARDING-CHECKLIST-01 (Gabriel 15:25/15:27: "checklist de TUDO que preciso pedir ao cliente de uma vez só — tem de estar NO SISTEMA";
-- FASE 0 aprovada, Chat 15:48: D6 catálogo global + "não se aplica" por cliente; noite 18:30). Conteúdo = o doc do Chat "Checklist de entrada
-- do cliente — AGROinBLUE" (5 seções, 45 itens, cada um com quem tem / como pegar / para que serve).
-- SSOT: o checklist LÊ o cadastro, não guarda cópia.
--   · onboarding_itens   — o CATÁLOGO global (o mesmo para todo cliente; só o admin AGROinBLUE escreve);
--   · onboarding_estado  — por cliente, SÓ o que não se deduz: "não se aplica" (com motivo) e o "recebido à mão"; quem marcou e quando;
--   · fn_onboarding_checklist(cliente) — a lista calculada na leitura: os itens por titular (produtor ativo, PF/PJ) e por fazenda ativa
--     (a lista cresce sozinha com os cadastros); 16 itens marcam SOZINHOS pelo cadastro (_fn_onboarding_pelo_cadastro), o resto é manual;
--   · fn_onboarding_marcar(...) — o único escritor do estado (prévia com p_simular; trilha no audit_log).
-- ⚠ Nenhum dado de cliente é tocado: tabelas novas (o estado nasce vazio). Os itens da Santa Rita entram depois, pela tela, com prévia.
-- ⚠ Funções novas nascem fechadas: REVOKE de PUBLIC/anon; a leitura é INVOKER (a RLS do tenant vale) e confere tenant_ok (42501, nunca vazio);
--   o escritor é DEFINER (a trilha), com tenant_ok e o alvo conferido.
SET LOCAL lock_timeout = '2s';

CREATE TABLE public.onboarding_itens (
  codigo          text PRIMARY KEY CHECK (codigo ~ '^[a-z][a-z0-9_]{2,40}$'),
  secao           smallint NOT NULL CHECK (secao BETWEEN 1 AND 5),
  ordem           smallint NOT NULL,
  item            text NOT NULL CHECK (btrim(item) <> ''),
  escopo          text NOT NULL CHECK (escopo IN ('cliente', 'titular', 'titular_pf', 'titular_pj', 'fazenda')),
  quem_tem        text NOT NULL CHECK (quem_tem IN ('cliente', 'contador', 'gerente')),
  quem_tem_texto  text NOT NULL,
  como_pegar      text,
  para_que        text NOT NULL,
  regra           text NOT NULL CHECK (regra IN ('cadastro', 'manual')),
  ativo           boolean NOT NULL DEFAULT true,
  UNIQUE (secao, ordem)
);
COMMENT ON TABLE public.onboarding_itens IS
  'ONBOARDING-CHECKLIST-01: catálogo GLOBAL do checklist de entrada do cliente (doc do Chat). regra=cadastro: marca sozinho (_fn_onboarding_pelo_cadastro); manual: o consultor marca.';
ALTER TABLE public.onboarding_itens ENABLE ROW LEVEL SECURITY;
CREATE POLICY onboarding_itens_select ON public.onboarding_itens FOR SELECT TO authenticated USING (true);
CREATE POLICY onboarding_itens_escrita ON public.onboarding_itens FOR ALL TO authenticated
  USING (public.is_admin_agroinblue((SELECT auth.uid()))) WITH CHECK (public.is_admin_agroinblue((SELECT auth.uid())));
REVOKE ALL ON public.onboarding_itens FROM anon;
GRANT SELECT ON public.onboarding_itens TO authenticated;

CREATE TABLE public.onboarding_estado (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_id   uuid NOT NULL REFERENCES public.clientes(id),
  item_codigo  text NOT NULL REFERENCES public.onboarding_itens(codigo),
  alvo_id      uuid,
  situacao     text NOT NULL CHECK (situacao IN ('recebido', 'nao_se_aplica')),
  motivo       text,
  marcado_por  uuid DEFAULT auth.uid(),
  marcado_em   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_onboarding_nao_se_aplica_motivo CHECK (situacao <> 'nao_se_aplica' OR nullif(btrim(motivo), '') IS NOT NULL),
  CONSTRAINT uq_onboarding_estado UNIQUE NULLS NOT DISTINCT (cliente_id, item_codigo, alvo_id)
);
COMMENT ON TABLE public.onboarding_estado IS
  'ONBOARDING-CHECKLIST-01: por cliente, só o que NÃO se deduz do cadastro (não se aplica com motivo; recebido à mão). alvo_id = titular ou fazenda (nulo = do cliente). Escrita só por fn_onboarding_marcar.';
ALTER TABLE public.onboarding_estado ENABLE ROW LEVEL SECURITY;
CREATE POLICY onboarding_estado_tenant ON public.onboarding_estado FOR ALL TO authenticated
  USING (public.tenant_ok(cliente_id)) WITH CHECK (public.tenant_ok(cliente_id));
REVOKE ALL ON public.onboarding_estado FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.onboarding_estado TO authenticated;

INSERT INTO public.onboarding_itens (codigo, secao, ordem, item, escopo, quem_tem, quem_tem_texto, como_pegar, para_que, regra) VALUES
  -- 1. Pessoas e empresas (um bloco por titular)
  ('tit_lista', 1, 1, 'Lista dos titulares: quem é dono de cada fazenda, conta e inscrição', 'cliente', 'cliente', 'cliente + contador', NULL, 'saber em nome de quem lançar tudo', 'manual'),
  ('tit_documento', 1, 2, 'RG ou CNH e CPF', 'titular_pf', 'cliente', 'cliente', NULL, 'cadastro, termo do Open Finance', 'manual'),
  ('tit_comprovante_endereco', 1, 3, 'Comprovante de endereço (até 90 dias)', 'titular', 'cliente', 'cliente', NULL, 'endereço fiscal da nota e da TecnoSpeed', 'manual'),
  ('tit_contatos', 1, 4, 'E-mail pessoal e celular/WhatsApp', 'titular', 'cliente', 'cliente', NULL, 'termo do Open Finance, avisos, cobrança', 'cadastro'),
  ('tit_estado_civil', 1, 5, 'Estado civil, regime de bens e cônjuge (nome, CPF)', 'titular_pf', 'cliente', 'cliente', NULL, 'condomínio, sucessão, LCDPR', 'manual'),
  ('tit_contrato_social', 1, 6, 'Contrato social e última alteração', 'titular_pj', 'contador', 'contador', NULL, 'sócios, quem assina', 'manual'),
  ('tit_cartao_cnpj', 1, 7, 'Cartão CNPJ e regime (Simples, Presumido ou Real)', 'titular_pj', 'contador', 'contador', NULL, 'nota fiscal, impostos', 'manual'),
  ('tit_representante', 1, 8, 'Representante legal: nome, CPF, cargo, e-mail, celular', 'titular_pj', 'cliente', 'cliente', NULL, 'quem assina o termo e os contratos', 'cadastro'),
  ('tit_procuracoes', 1, 9, 'Procurações (se alguém assina pelo titular)', 'titular', 'cliente', 'cliente', NULL, 'validar quem pode autorizar', 'manual'),
  ('tit_contato_apoio', 1, 10, 'Contatos de apoio: filha, secretária, gerente (nome, celular, e-mail)', 'titular', 'cliente', 'cliente', NULL, 'quem resolve no dia a dia', 'cadastro'),
  -- 2. Fazendas (um bloco por imóvel)
  ('faz_matricula', 2, 1, 'Matrícula atualizada do imóvel (até 30 dias)', 'fazenda', 'cliente', 'cliente ou cartório', 'certidão no cartório de registro de imóveis da comarca, ou online pelo ONR/registradores', 'dono e área oficiais', 'cadastro'),
  ('faz_ccir', 2, 2, 'CCIR do ano (INCRA)', 'fazenda', 'cliente', 'cliente', 'o titular emite no site do SNCR/INCRA com o código do imóvel', 'código do imóvel, área, LCDPR', 'cadastro'),
  ('faz_itr_nirf', 2, 3, 'ITR: recibo da última declaração e NIRF (CIB)', 'fazenda', 'contador', 'contador', 'Receita Federal (DITR); o NIRF/CIB vem na declaração', 'NIRF do LCDPR, área tributável', 'cadastro'),
  ('faz_car', 2, 4, 'CAR: recibo e demonstrativo', 'fazenda', 'cliente', 'cliente ou consultor ambiental', 'SICAR, pelo número do CAR', 'situação ambiental, contorno do mapa', 'cadastro'),
  ('faz_sigef_kml', 2, 5, 'Georreferenciamento (SIGEF) ou mapa/KML', 'fazenda', 'cliente', 'cliente ou topógrafo', 'arquivo do levantamento; SIGEF se certificado', 'área total e pastos/talhões no mapa', 'manual'),
  ('faz_contratos', 2, 6, 'Contratos de arrendamento, parceria ou comodato (com aditivos)', 'fazenda', 'cliente', 'cliente', 'cópia assinada', 'quem usa, quanto paga, de quem é a parte', 'manual'),
  ('faz_ie', 2, 7, 'Inscrição estadual de produtor rural (por fazenda e UF)', 'fazenda', 'contador', 'contador', 'cartão de IE / SEFAZ do estado', 'nota de venda, GTA', 'cadastro'),
  ('faz_condominos', 2, 8, 'Condôminos e % de cada um (se a fazenda tem mais de um dono)', 'fazenda', 'cliente', 'cliente + contador', 'matrícula + contrato', 'rateio e LCDPR de cada um', 'manual'),
  ('faz_licencas', 2, 9, 'Licenças ambientais e outorga de água (se houver)', 'fazenda', 'cliente', 'cliente', 'órgão ambiental do estado', 'vencimentos e obrigações', 'manual'),
  ('faz_areas', 2, 10, 'Área total, produtiva, pastos e talhões, benfeitorias', 'fazenda', 'gerente', 'gerente', 'levantamento com a AGROinBLUE', 'mapa, lotação, custo por hectare', 'cadastro'),
  -- 3. Financeiro
  ('fin_contas', 3, 1, 'Lista de contas: banco, agência, conta e titular de cada uma', 'cliente', 'cliente', 'cliente', NULL, 'cadastro, Open Finance, conciliação', 'cadastro'),
  ('fin_cartoes', 3, 2, 'Lista de cartões: banco, bandeira, final (4 últimos dígitos), titular e adicionais, conta que paga a fatura, dia de fechamento e de vencimento, limite', 'cliente', 'cliente', 'cliente', NULL, 'lançar e conferir a fatura', 'cadastro'),
  ('fin_saldo_inicial', 3, 3, 'Saldo de cada conta na data de início (extrato do dia)', 'cliente', 'cliente', 'cliente ou banco', NULL, 'saldo inicial que bate com o banco', 'cadastro'),
  ('fin_extratos', 3, 4, 'Extratos dos últimos 12 meses (OFX ou PDF), só se a conta não entrar no Open Finance', 'cliente', 'cliente', 'cliente', NULL, 'histórico e conciliação', 'manual'),
  ('fin_open_finance', 3, 5, 'Autorização do Open Finance: termo assinado pelo sistema + autorização no app do banco', 'titular', 'cliente', 'titular', NULL, 'extrato automático', 'manual'),
  ('fin_financiamentos', 3, 6, 'Financiamentos, consórcios e parcelamentos: contrato e cronograma de parcelas', 'cliente', 'cliente', 'cliente ou banco', NULL, 'dívida, juros, fluxo de caixa', 'manual'),
  ('fin_seguros', 3, 7, 'Seguros: apólices (vencimento, valor, bem segurado)', 'cliente', 'cliente', 'cliente', NULL, 'avisos e custo', 'manual'),
  ('fin_em_aberto', 3, 8, 'Contas a pagar e a receber em aberto (boletos, notas, contratos de venda)', 'cliente', 'cliente', 'cliente', NULL, 'vencidos e previsão', 'manual'),
  ('fin_certificado', 3, 9, 'Certificado digital A1 do titular (arquivo .pfx) e a senha, por canais separados', 'titular', 'cliente', 'cliente ou contador', NULL, 'notas da Receita e da SEFAZ automáticas', 'cadastro'),
  ('fin_veiculos', 3, 10, 'Veículos e máquinas: documento (CRLV), IPVA e licenciamento', 'cliente', 'cliente', 'cliente', NULL, 'patrimônio e avisos de vencimento', 'manual'),
  -- 4. Fiscal e contábil (pedir ao contador, num e-mail só)
  ('cont_escritorio', 4, 1, 'Nome do escritório e contatos por área (fiscal, folha, contábil)', 'cliente', 'contador', 'contador', NULL, 'saber a quem mandar cada coisa', 'cadastro'),
  ('cont_regime', 4, 2, 'Regime de cada titular e opção do Funrural (folha ou comercialização)', 'titular', 'contador', 'contador', NULL, 'impostos e LCDPR', 'cadastro'),
  ('cont_ies', 4, 3, 'Inscrições estaduais de cada titular, por fazenda', 'titular', 'contador', 'contador', NULL, 'notas e GTA', 'cadastro'),
  ('cont_lcdpr', 4, 4, 'Último LCDPR / Livro Caixa entregue', 'titular', 'contador', 'contador', NULL, 'ponto de partida do ano', 'manual'),
  ('cont_ir', 4, 5, 'Última declaração de IR (atividade rural) de cada titular', 'titular', 'contador', 'contador', NULL, 'saldo de rebanho, dívidas, bens', 'manual'),
  ('cont_notas_venda', 4, 6, 'Notas de venda emitidas no ano (gado, grãos) ou acesso pelo certificado', 'cliente', 'contador', 'contador', NULL, 'receitas', 'manual'),
  ('cont_folha', 4, 7, 'Folha: funcionários, salários, guias de FGTS e eSocial', 'cliente', 'contador', 'contador', NULL, 'custo de pessoal', 'manual'),
  ('cont_obrigacoes', 4, 8, 'Obrigações em aberto: parcelamentos de impostos, CND', 'cliente', 'contador', 'contador', NULL, 'avisos e vencimentos', 'manual'),
  -- 5. Rebanho e operação (com o gerente)
  ('reb_inventario', 5, 1, 'Inventário atual por fazenda e categoria (contagem)', 'cliente', 'gerente', 'gerente', NULL, 'rebanho inicial', 'manual'),
  ('reb_ficha_sanitaria', 5, 2, 'Ficha sanitária / saldo no órgão estadual (IAGRO, IMA etc.)', 'cliente', 'gerente', 'gerente', NULL, 'conferir o saldo oficial', 'manual'),
  ('reb_movimentos', 5, 3, 'Compras, vendas e abates dos últimos 12 meses (notas, GTAs, romaneios)', 'cliente', 'gerente', 'gerente', NULL, 'histórico e custo', 'manual'),
  ('reb_pastos', 5, 4, 'Pastos, lotes e lotação de hoje', 'cliente', 'gerente', 'gerente', NULL, 'mapa e fechamento mensal', 'manual'),
  ('reb_funcionarios', 5, 5, 'Funcionários da fazenda e função', 'cliente', 'gerente', 'gerente', NULL, 'folha e custo por atividade', 'manual'),
  ('reb_maquinas', 5, 6, 'Máquinas e veículos em uso', 'cliente', 'gerente', 'gerente', NULL, 'patrimônio e custo', 'manual'),
  ('reb_rotina', 5, 7, 'Rotina: quem lança, quem aprova, dia de pagamento', 'cliente', 'gerente', 'gerente', NULL, 'etapas de pagamento e acessos ao sistema', 'manual');

-- a regra de "recebido pelo cadastro" de cada item regra=cadastro (um lugar só; o item manual devolve falso)
CREATE OR REPLACE FUNCTION public._fn_onboarding_pelo_cadastro(p_cliente_id uuid, p_codigo text, p_alvo_id uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  t public.fiscal_titulares;
  fc public.fazenda_cadastros;
  tem text := '';
begin
  if p_codigo like 'tit\_%' escape '\' or p_codigo in ('fin_certificado', 'cont_regime', 'cont_ies') then
    select * into t from public.fiscal_titulares where id = p_alvo_id and cliente_id = p_cliente_id;
  elsif p_codigo like 'faz\_%' escape '\' then
    select * into fc from public.fazenda_cadastros where fazenda_id = p_alvo_id and cliente_id = p_cliente_id;
  end if;
  return case p_codigo
    when 'tit_contatos' then nullif(btrim(t.email_pessoal), '') is not null and nullif(btrim(t.celular), '') is not null
    when 'tit_representante' then nullif(btrim(t.rep_nome), '') is not null and nullif(btrim(t.rep_cpf), '') is not null
      and nullif(btrim(t.rep_email), '') is not null and nullif(btrim(t.rep_celular), '') is not null
    when 'tit_contato_apoio' then nullif(btrim(t.contato_alt_nome), '') is not null
      and (nullif(btrim(t.contato_alt_celular), '') is not null or nullif(btrim(t.contato_alt_email), '') is not null)
    when 'faz_matricula' then fc.matricula_conferida_em is not null
    when 'faz_ccir' then nullif(btrim(fc.ccir), '') is not null
    when 'faz_itr_nirf' then nullif(btrim(fc.nirf), '') is not null
    when 'faz_car' then nullif(btrim(fc.car), '') is not null
    when 'faz_ie' then nullif(btrim(fc.ie), '') is not null
      or exists (select 1 from public.fiscal_titular_ies i where i.cliente_id = p_cliente_id and i.fazenda_id = p_alvo_id and i.ativo)
    when 'faz_areas' then coalesce(fc.area_total_ha, 0) > 0 and coalesce(fc.area_produtiva_ha, 0) > 0
    when 'fin_contas' then
      exists (select 1 from public.financeiro_contas_bancarias c where c.cliente_id = p_cliente_id and c.ativa and c.tipo_conta = 'cc'
               and coalesce(c.banco, '') <> 'Dinheiro')
      and not exists (select 1 from public.financeiro_contas_bancarias c where c.cliente_id = p_cliente_id and c.ativa
               and c.tipo_conta in ('cc', 'inv') and coalesce(c.banco, '') <> 'Dinheiro'
               and (nullif(btrim(c.agencia), '') is null or nullif(btrim(c.numero_conta), '') is null or nullif(btrim(c.titular_documento), '') is null))
    when 'fin_cartoes' then
      exists (select 1 from public.financeiro_contas_bancarias c where c.cliente_id = p_cliente_id and c.ativa and c.tipo_conta = 'cartao')
      and not exists (select 1 from public.financeiro_contas_bancarias c where c.cliente_id = p_cliente_id and c.ativa and c.tipo_conta = 'cartao'
               and (c.cartao_final is null or c.dia_fechamento is null or c.dia_vencimento is null or c.paga_pela_conta_id is null))
    when 'fin_saldo_inicial' then
      exists (select 1 from public.financeiro_contas_bancarias c where c.cliente_id = p_cliente_id and c.ativa and c.tipo_conta in ('cc', 'inv'))
      and not exists (select 1 from public.financeiro_contas_bancarias c where c.cliente_id = p_cliente_id and c.ativa and c.tipo_conta in ('cc', 'inv')
               and (c.mes_inicio is null or c.saldo_inicial_oficial is null))
    when 'fin_certificado' then exists (select 1 from public.fiscal_certificados x where x.cliente_id = p_cliente_id and x.titular_id = p_alvo_id
               and x.situacao = 'ativo' and x.valido_ate > now())
    when 'cont_escritorio' then exists (select 1 from public.fiscal_contador x where x.cliente_id = p_cliente_id and x.substituida_em is null
               and nullif(btrim(x.nome), '') is not null)
    when 'cont_regime' then nullif(btrim(t.regime_ir), '') is not null
    when 'cont_ies' then exists (select 1 from public.fiscal_titular_ies i where i.cliente_id = p_cliente_id and i.titular_id = p_alvo_id and i.ativo)
    else false
  end;
end
$function$;
REVOKE ALL ON FUNCTION public._fn_onboarding_pelo_cadastro(uuid, text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public._fn_onboarding_pelo_cadastro(uuid, text, uuid) TO authenticated;

-- a lista do cliente: um item por alvo (titular produtor ativo / fazenda ativa / o cliente), com a situação calculada
CREATE OR REPLACE FUNCTION public.fn_onboarding_checklist(p_cliente_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  v jsonb;
begin
  if not coalesce(public.tenant_ok(p_cliente_id), false) then
    raise exception using errcode = '42501', message = 'Você não tem acesso a este cliente.';
  end if;
  with tit as (
    select t.id, t.nome, t.tipo from public.fiscal_titulares t
     where t.cliente_id = p_cliente_id and t.ativo and t.papel = 'produtor'
  ), faz as (
    select f.id, f.nome from public.fazendas f
     where f.cliente_id = p_cliente_id and f.status_operacional = 'ativa' and not coalesce(f.eh_administrativa, false)
  ), alvos as (
    select i.*, null::uuid as alvo_id, null::text as alvo_nome, null::text as alvo_tipo from public.onboarding_itens i where i.ativo and i.escopo = 'cliente'
    union all
    select i.*, t.id, t.nome, 'titular' from public.onboarding_itens i join tit t
        on i.escopo = 'titular' or (i.escopo = 'titular_pf' and t.tipo = 'PF') or (i.escopo = 'titular_pj' and t.tipo = 'PJ')
     where i.ativo
    union all
    select i.*, f.id, f.nome, 'fazenda' from public.onboarding_itens i cross join faz f where i.ativo and i.escopo = 'fazenda'
  ), calc as (
    select a.*, e.situacao as marcado, e.motivo, e.marcado_em,
           (a.regra = 'cadastro' and public._fn_onboarding_pelo_cadastro(p_cliente_id, a.codigo, a.alvo_id)) as pelo_cadastro
      from alvos a
      left join public.onboarding_estado e
        on e.cliente_id = p_cliente_id and e.item_codigo = a.codigo and e.alvo_id is not distinct from a.alvo_id
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'codigo', c.codigo, 'secao', c.secao, 'ordem', c.ordem, 'item', c.item, 'escopo', c.escopo,
      'alvo_id', c.alvo_id, 'alvo_nome', c.alvo_nome, 'alvo_tipo', c.alvo_tipo,
      'quem_tem', c.quem_tem, 'quem_tem_texto', c.quem_tem_texto, 'como_pegar', c.como_pegar, 'para_que', c.para_que, 'regra', c.regra,
      'situacao', case when c.marcado = 'nao_se_aplica' then 'nao_se_aplica' when c.pelo_cadastro or c.marcado = 'recebido' then 'recebido' else 'pendente' end,
      'fonte', case when c.marcado is not null then 'manual' when c.pelo_cadastro then 'cadastro' else null end,
      'motivo', c.motivo, 'marcado_em', c.marcado_em)
    order by c.secao, c.alvo_nome nulls first, c.ordem), '[]'::jsonb)
    into v from calc c;
  return v;
end
$function$;
REVOKE ALL ON FUNCTION public.fn_onboarding_checklist(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_onboarding_checklist(uuid) TO authenticated;

-- o único escritor do estado: recebido à mão / não se aplica (com motivo) / limpar (p_situacao nulo); prévia com p_simular; trilha.
-- SECURITY DEFINER (a trilha é imutável e só se escreve por função), com tenant_ok do cliente e o alvo conferido como do cliente
CREATE OR REPLACE FUNCTION public.fn_onboarding_marcar(p_cliente_id uuid, p_item text, p_alvo_id uuid, p_situacao text, p_motivo text DEFAULT NULL,
  p_simular boolean DEFAULT true)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  i public.onboarding_itens;
  e public.onboarding_estado;
  v_motivo text := nullif(btrim(coalesce(p_motivo, '')), '');
  v_antes jsonb; v_depois jsonb;
begin
  if not coalesce(public.tenant_ok(p_cliente_id), false) then
    raise exception using errcode = '42501', message = 'Você não tem acesso a este cliente.';
  end if;
  select * into i from public.onboarding_itens where codigo = p_item and ativo;
  if i.codigo is null then raise exception using errcode = '22023', message = 'Item do checklist não encontrado.'; end if;
  if p_situacao is not null and p_situacao not in ('recebido', 'nao_se_aplica') then
    raise exception using errcode = '22023', message = 'Situação: recebido, não se aplica ou limpar.';
  end if;
  if p_situacao = 'nao_se_aplica' and v_motivo is null then
    raise exception using errcode = '22023', message = 'Não se aplica pede o motivo (uma frase).';
  end if;
  if i.escopo = 'cliente' and p_alvo_id is not null then
    raise exception using errcode = '22023', message = 'Este item é do cliente, não de um titular ou fazenda.';
  elsif i.escopo like 'titular%' and not exists (select 1 from public.fiscal_titulares t where t.id = p_alvo_id and t.cliente_id = p_cliente_id) then
    raise exception using errcode = '22023', message = 'Este item é de um titular do cliente: escolha o titular.';
  elsif i.escopo = 'fazenda' and not exists (select 1 from public.fazendas f where f.id = p_alvo_id and f.cliente_id = p_cliente_id) then
    raise exception using errcode = '22023', message = 'Este item é de uma fazenda do cliente: escolha a fazenda.';
  end if;
  select * into e from public.onboarding_estado
   where cliente_id = p_cliente_id and item_codigo = p_item and alvo_id is not distinct from p_alvo_id;
  v_antes := case when e.id is null then null else jsonb_build_object('situacao', e.situacao, 'motivo', e.motivo) end;
  v_depois := case when p_situacao is null then null else jsonb_build_object('situacao', p_situacao, 'motivo', v_motivo) end;
  if p_simular or v_antes is not distinct from v_depois then
    return jsonb_build_object('simulado', p_simular, 'gravado', false, 'item', i.item, 'antes', v_antes, 'depois', v_depois,
      'nada_muda', v_antes is not distinct from v_depois);
  end if;
  if p_situacao is null then
    delete from public.onboarding_estado where id = e.id;
  elsif e.id is null then
    insert into public.onboarding_estado (cliente_id, item_codigo, alvo_id, situacao, motivo) values (p_cliente_id, p_item, p_alvo_id, p_situacao, v_motivo);
  else
    update public.onboarding_estado set situacao = p_situacao, motivo = v_motivo, marcado_por = auth.uid(), marcado_em = now() where id = e.id;
  end if;
  insert into public.audit_log (cliente_id, usuario_id, modulo, acao, tabela_origem, registro_id, resumo, dados_anteriores, dados_novos, via)
  values (p_cliente_id, auth.uid(), 'cadastro', 'editou', 'onboarding_estado', p_alvo_id, format('checklist de entrada · %s', i.item),
    v_antes, v_depois, public._fn_trilha_via());
  return jsonb_build_object('simulado', false, 'gravado', true, 'item', i.item);
end
$function$;
REVOKE ALL ON FUNCTION public.fn_onboarding_marcar(uuid, text, uuid, text, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_onboarding_marcar(uuid, text, uuid, text, text, boolean) TO authenticated;
