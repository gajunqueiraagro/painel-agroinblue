-- VENCIDOS-RESOLVER-01 (Gabriel 11:39: mock v1 APROVADO; 11:29: o "pago no extrato" é caso próprio) — o MOTOR: para cada vencido (previsto/programado com
-- vencimento — sem ele, a competência — antes de hoje; não cancelado, sem transferência, sem meta) UMA proposta, com a prova. SÓ LEITURA: nenhum gravador
-- novo — Casar = o vínculo da conciliação de hoje · Juntar = fn_lancamentos_juntar (117690) · Cartão = a função do Code 5 + o Pagar da fatura (119510) ·
-- Pago direto = o registro da liberação (Code 1) · Sem pista = pagar, reprogramar, cancelar com motivo.
-- A REGRA é a da FASE 0 (financeiro-20261202-1150-VENCIDOS-RESOLVER-01-FASE0.md), na ordem (cada vencido em UM caso):
--   duplicado   o mesmo já REALIZADO/conciliado: fornecedor (id ou raiz do CNPJ), valor ≤ R$ 0,05, até 10 dias, nunca a mesma recorrência, nunca "k/N"
--               diferente, nunca duas NFs diferentes (a regra solta dava 138 no NJ; 136 eram a parcela/mês vizinho)
--   cartao      a conta do vencido é cartão (a frase e a fatura vêm de fn_vencido_cartao_proposta, do Code 5)
--   pago_direto (Gabriel 11:39, reservado; FASE 0 do Code 1 11:41) o banco do financiamento pagou DIRETO ao fornecedor (financiamento_liberacoes.forma =
--               'fornecedor', viva): o valor = a SOMA liberada direto da destinação, ou = UMA liberação direta do mesmo fornecedor (id ou raiz). O fornecedor
--               sozinho NÃO basta. Caso real: Coimma 108.000 = 75.600 + 32.400 ("Coima", sem CNPJ, × "Coimma …": casa pelo valor)
--   saldo_contrato  o valor = o SALDO da destinação (orçado − liberado direto) e o fornecedor é o dela: não é pago pelo banco — é a parte do recurso
--               próprio (Semecat 250.000 = 2.250.000 − 2.000.000). Nunca vai a "sem pista" nem é dado como pago
--   extrato     movimento do banco LIVRE (sem vínculo vivo cobrindo o valor), mesmo sentido, valor ≤ R$ 0,05, de −10 a +20 dias; a mesma conta primeiro
--   sem_pista   o resto; `mes_vizinho_pago` quando a parcela/mês vizinho da mesma série (mesma recorrência, "k/N" diferente, ou 25–35 dias) foi pago
set lock_timeout = '2s';

do $$
begin
  if to_regprocedure('public.fn_vencidos_proposta(uuid, uuid[])') is not null then raise exception 'VENCIDOS-RESOLVER-01: a função já existe: refazer.'; end if;
end $$;

create function public.fn_vencidos_proposta(p_cliente uuid, p_ids uuid[] default null)
returns table (
  lancamento_id uuid, caso text, tipo_operacao text, vencimento date, competencia date, descricao text, fornecedor text, conta_id uuid, conta text,
  valor numeric, status text, mes_vizinho_pago boolean, vizinho text,
  par_lancamento_id uuid, par_extrato_id uuid, par_conta_id uuid, par_data date, nome_difere boolean, financiamento_id uuid, prova text)
language plpgsql stable security definer set search_path = public set plan_cache_mode = force_custom_plan as $$
begin
  if p_cliente is null or not coalesce(public.tenant_ok(p_cliente), false) then
    raise exception using errcode = '42501', message = 'sem acesso a este cliente';
  end if;
  if p_ids is not null and cardinality(p_ids) > 2000 then raise exception using errcode = '22023', message = 'no máximo 2000 lançamentos por pedido'; end if;
  return query
  with base as (
    select l.id, l.valor, l.tipo_operacao, l.favorecido_id, l.status_transacao, l.numero_documento, l.recorrencia_id, l.descricao, l.conta_bancaria_id,
           l.data_competencia, coalesce(l.data_vencimento, l.data_competencia) as dt, cb.tipo_conta, coalesce(cb.nome_exibicao, cb.nome_conta) as conta_nome,
           f.nome as forn, left(regexp_replace(coalesce(f.cpf_cnpj, ''), '\D', '', 'g'), 8) as raiz,
           ltrim(regexp_replace(coalesce(l.numero_documento, ''), '\D', '', 'g'), '0') as nf,
           substring(l.descricao from '(\d+)\s*/\s*\d+\s*$') as k
      from financeiro_lancamentos_v2 l
      left join financeiro_contas_bancarias cb on cb.id = l.conta_bancaria_id
      left join financeiro_fornecedores f on f.id = l.favorecido_id
     where l.cliente_id = p_cliente and l.cancelado is not true and l.tipo_operacao <> '3-Transferências'
       and coalesce(l.cenario, 'realizado') <> 'meta'
       and coalesce(l.data_vencimento, l.data_competencia) >= current_date - 500
  ),
  venc as (
    select b.* from base b
     where b.status_transacao in ('previsto', 'programado') and b.dt < current_date and (p_ids is null or b.id = any (p_ids))
  ),
  dup as (
    select distinct on (v.id) v.id as vid, o.id as par, o.conta_bancaria_id as pconta, o.dt as pdt,
           concat_ws(' · ', nullif(btrim(o.descricao), ''), o.conta_nome, o.status_transacao, to_char(o.dt, 'DD/MM/YYYY')) as prova
      from venc v
      join base o on o.id <> v.id and o.tipo_operacao = v.tipo_operacao and o.status_transacao in ('realizado', 'conciliado')
       and (o.favorecido_id = v.favorecido_id or (length(v.raiz) = 8 and o.raiz = v.raiz))
       and abs(abs(o.valor) - abs(v.valor)) <= 0.05 and abs(o.dt - v.dt) <= 10
       and not (v.recorrencia_id is not null and v.recorrencia_id = o.recorrencia_id)
       and not (v.k is not null and o.k is not null and v.k <> o.k)
       and not (v.nf <> '' and o.nf <> '' and v.nf <> o.nf)
     order by v.id, (v.nf <> '' and v.nf = o.nf) desc, abs(o.dt - v.dt), o.id
  ),
  lib0 as (
    select d.id as dest_id, d.financiamento_id, fi.numero_contrato, d.descricao as dest, d.valor as dest_valor, d.fornecedor_id as dest_forn,
           sum(li.valor) as liberado, array_agg(li.valor) as valores,
           array_agg(distinct li.fornecedor_id) filter (where li.fornecedor_id is not null) as libs_forn
      from financiamento_liberacoes li
      join financiamento_destinacoes d on d.id = li.destinacao_id
      join financiamentos fi on fi.id = li.financiamento_id
     where li.cliente_id = p_cliente and li.forma = 'fornecedor' and li.cancelado_em is null
     group by d.id, d.financiamento_id, fi.numero_contrato, d.descricao, d.valor, d.fornecedor_id
  ),
  lib as (
    select l0.*,
           array(select distinct left(regexp_replace(coalesce(lf.cpf_cnpj, ''), '\D', '', 'g'), 8) from financeiro_fornecedores lf
                  where (lf.id = l0.dest_forn or lf.id = any (l0.libs_forn)) and length(regexp_replace(coalesce(lf.cpf_cnpj, ''), '\D', '', 'g')) >= 11) as raizes
      from lib0 l0
  ),
  direto as (
    select distinct on (v.id) v.id as vid, lb.financiamento_id,
           case when abs(abs(v.valor) - (lb.dest_valor - lb.liberado)) <= 0.05 and not abs(abs(v.valor) - lb.liberado) <= 0.05 then 'saldo_contrato' else 'pago_direto' end as caso,
           case when abs(abs(v.valor) - (lb.dest_valor - lb.liberado)) <= 0.05 and not abs(abs(v.valor) - lb.liberado) <= 0.05
                then concat_ws(' · ', lb.numero_contrato, lb.dest, 'saldo ' || 'R$ ' || translate(to_char(lb.dest_valor - lb.liberado, 'FM999,999,990.00'), ',.', '.,') || ' a pagar com recurso próprio')
                else concat_ws(' · ', lb.numero_contrato, lb.dest, 'pago direto pelo banco ' || 'R$ ' || translate(to_char(lb.liberado, 'FM999,999,990.00'), ',.', '.,')) end as prova
      from venc v
      join lib lb on v.tipo_operacao = '2-Saídas' and (
           abs(abs(v.valor) - lb.liberado) <= 0.05
        or ((v.favorecido_id = lb.dest_forn or v.favorecido_id = any (lb.libs_forn) or (length(v.raiz) = 8 and v.raiz = any (lb.raizes))) and (abs(abs(v.valor) - (lb.dest_valor - lb.liberado)) <= 0.05
                                                           or exists (select 1 from unnest(lb.valores) x where abs(abs(v.valor) - x) <= 0.05))))
     order by v.id, lb.liberado desc
  ),
  livre as (
    select e.id, e.conta_bancaria_id, e.data_movimento, abs(e.valor) as val, e.valor > 0 as entrada, e.descricao as hist
      from extrato_bancario_v2 e
      left join lateral (select coalesce(sum(c.valor_aplicado), 0) as aplicado from conciliacao_bancaria_itens c
                          where c.extrato_id = e.id and c.desfeito_em is null) ap on true
     where e.cliente_id = p_cliente and e.cancelado_em is null and e.ignorado_em is null
       and e.data_movimento >= current_date - 520
       and ap.aplicado < abs(e.valor) - 0.005
  ),
  ext as (
    select distinct on (v.id) v.id as vid, x.id as par, x.conta_bancaria_id as pconta, x.data_movimento as pdt,
           concat_ws(' · ', to_char(x.data_movimento, 'DD/MM'), x.hist) as prova,
           not (v.forn is not null and public._fn_normalizar_texto(x.hist) like '%' || split_part(public._fn_normalizar_texto(v.forn), ' ', 1) || '%') as difere
      from venc v
      join livre x on abs(x.val - abs(v.valor)) <= 0.05 and x.data_movimento between v.dt - 10 and v.dt + 20
       and x.entrada = (v.tipo_operacao = '1-Entradas')
     where coalesce(v.tipo_conta, '') <> 'cartao'
     order by v.id, (x.conta_bancaria_id = v.conta_bancaria_id) desc, abs(x.data_movimento - v.dt), x.id
  ),
  serie as (
    select distinct on (v.id) v.id as vid, concat_ws(' · ', nullif(btrim(o.descricao), ''), to_char(o.dt, 'DD/MM/YYYY')) as viz
      from venc v
      join base o on o.id <> v.id and o.status_transacao in ('realizado', 'conciliado') and o.tipo_operacao = v.tipo_operacao
       and o.favorecido_id = v.favorecido_id and abs(abs(o.valor) - abs(v.valor)) <= 0.05 and abs(o.dt - v.dt) <= 45
       and ((v.recorrencia_id is not null and v.recorrencia_id = o.recorrencia_id) or (v.k is not null and o.k is not null and v.k <> o.k)
            or abs(o.dt - v.dt) between 25 and 35)
     order by v.id, abs(o.dt - v.dt), o.id
  )
  select v.id,
         case when du.vid is not null then 'duplicado' when v.tipo_conta = 'cartao' then 'cartao' when di.vid is not null then di.caso
              when ex.vid is not null then 'extrato' else 'sem_pista' end,
         v.tipo_operacao, v.dt, v.data_competencia, v.descricao, v.forn, v.conta_bancaria_id, v.conta_nome, abs(v.valor), v.status_transacao,
         se.vid is not null, se.viz,
         case when du.vid is not null then du.par end,
         case when du.vid is null and v.tipo_conta is distinct from 'cartao' and di.vid is null and ex.vid is not null then ex.par end,
         case when du.vid is not null then du.pconta when v.tipo_conta is distinct from 'cartao' and di.vid is null and ex.vid is not null then ex.pconta end,
         case when du.vid is not null then du.pdt when v.tipo_conta is distinct from 'cartao' and di.vid is null and ex.vid is not null then ex.pdt end,
         coalesce(du.vid is null and v.tipo_conta is distinct from 'cartao' and di.vid is null and ex.difere, false),
         case when du.vid is null and v.tipo_conta is distinct from 'cartao' then di.financiamento_id end,
         case when du.vid is not null then du.prova when v.tipo_conta = 'cartao' then null when di.vid is not null then di.prova
              when ex.vid is not null then ex.prova end
    from venc v
    left join dup du on du.vid = v.id
    left join direto di on di.vid = v.id
    left join ext ex on ex.vid = v.id
    left join serie se on se.vid = v.id
   order by v.dt, v.id;
end $$;
revoke all on function public.fn_vencidos_proposta(uuid, uuid[]) from public, anon;
grant execute on function public.fn_vencidos_proposta(uuid, uuid[]) to authenticated;
