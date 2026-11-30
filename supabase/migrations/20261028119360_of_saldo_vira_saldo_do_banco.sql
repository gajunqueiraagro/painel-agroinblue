-- OF-SALDO-AUTOMATICO-01 (Gabriel 30/11 08:10–08:16, Chat 08:12/08:17: "quando tenho OF essa tela não deveria atualizar automático?")
-- Conta com Open Finance: o SALDO DO BANCO do mês é o do OF, automático, com a data dele (posição contra posição); o manual só vale se for MAIS
-- RECENTE que o OF. Antes, o saldo do OF ia só para `openfinance_saldos` e o "saldo extrato" da Conciliação (card, passo 3, Saldo real) seguia
-- o MANUAL de 28/11 — Vera › Itaú Personalité: manual 89.033,10 (28/11) × OF 84.530,10 (30/11 08:04).
--
-- Uma regra, um lugar: `_fn_openfinance_saldo_registrar` (chamada pela borda openfinance-extrato a cada leitura) passa a gravar também o
-- saldo do mês em `financeiro_saldos_bancarios_v2` — SÓ as 3 colunas do lápis da Conciliação (`saldo_final`, `saldo_data`, `origem_saldo`
-- = 'openfinance'), como o `gravarSaldoReal` da tela. Nunca cria a linha do mês (a cadeia mensal é de quem já a cria), nunca toca mês fechado,
-- e não passa por cima de um saldo de DATA MAIS NOVA, nem de um manual do MESMO dia gravado DEPOIS da leitura do OF.
-- A trilha (`trg_trilha_cadastro`, a `audit_log`) registra a mudança com o motivo 'openfinance: saldo lido do banco'.
-- Depois: as contas com OF hoje (2) recebem o último saldo lido, pela MESMA função.

create or replace function public._fn_openfinance_saldo_registrar(p_item text, p_account text, p_saldo numeric, p_saldo_em timestamp with time zone, p_autor uuid)
 returns jsonb
 language plpgsql
 set search_path to 'public'
as $function$
declare
  v openfinance_contas_permitidas;
  u openfinance_saldos;
  v_dia date;
  v_mes_atualizado boolean := false;
begin
  if coalesce(p_item, '') = '' or coalesce(p_account, '') = '' or p_saldo is null or p_autor is null then
    raise exception 'OPENFINANCE: pedido inválido.' using errcode = '22023';
  end if;
  select * into v from openfinance_contas_permitidas where ativo and item_id = p_item and account_id = p_account;
  if v.id is null then
    raise exception 'OPENFINANCE: conta do banco não permitida.' using errcode = '42501';
  end if;
  if v.conta_bancaria_id is null then
    raise exception 'OPENFINANCE: conta do banco sem conta do sistema ligada.' using errcode = '22023';
  end if;

  -- OF-SALDO-AUTOMATICO-01: o saldo do OF vira o saldo do banco do mês (o dia em Brasília), pela regra do cabeçalho
  if p_saldo_em is not null then
    v_dia := (p_saldo_em at time zone 'America/Sao_Paulo')::date;
    perform set_config('app.motivo', 'openfinance: saldo lido do banco', true);
    update financeiro_saldos_bancarios_v2 s
       set saldo_final = round(p_saldo, 2), saldo_data = v_dia, origem_saldo = 'openfinance', updated_by = p_autor
     where s.cliente_id = v.cliente_id and s.conta_bancaria_id = v.conta_bancaria_id and s.ano_mes = to_char(v_dia, 'YYYY-MM')
       and s.fechado is not true
       and (s.saldo_data is null or s.saldo_data < v_dia
            or (s.saldo_data = v_dia and not (coalesce(s.origem_saldo, '') = 'manual' and s.updated_at > p_saldo_em)))
       and (s.saldo_final is distinct from round(p_saldo, 2) or s.saldo_data is distinct from v_dia
            or s.origem_saldo is distinct from 'openfinance');
    v_mes_atualizado := found;
  end if;

  -- a mesma foto do banco não repete linha
  select * into u from openfinance_saldos s
   where s.conta_permitida_id = v.id and s.conta_bancaria_id = v.conta_bancaria_id
     and s.saldo = round(p_saldo, 2) and s.saldo_em is not distinct from p_saldo_em
   order by s.lido_em desc limit 1;
  if u.id is not null then
    return jsonb_build_object('ok', true, 'novo', false, 'id', u.id, 'saldo_do_mes', v_mes_atualizado);
  end if;
  insert into openfinance_saldos (cliente_id, conta_permitida_id, conta_bancaria_id, saldo, saldo_em, lido_por)
  values (v.cliente_id, v.id, v.conta_bancaria_id, round(p_saldo, 2), p_saldo_em, p_autor)
  returning * into u;
  return jsonb_build_object('ok', true, 'novo', true, 'id', u.id, 'saldo_do_mes', v_mes_atualizado);
end $function$;

-- a função interna segue FECHADA (só o dono e a borda, pelo service role)
revoke all on function public._fn_openfinance_saldo_registrar(text, text, numeric, timestamp with time zone, uuid) from public, anon, authenticated;

-- as contas com OF hoje: o último saldo lido de cada uma, pela MESMA função (a regra é uma só)
do $$
declare r record;
begin
  for r in
    select distinct on (s.conta_permitida_id) p.item_id, p.account_id, s.saldo, s.saldo_em, s.lido_por
      from openfinance_saldos s join openfinance_contas_permitidas p on p.id = s.conta_permitida_id
     where p.ativo and p.conta_bancaria_id is not null and s.lido_por is not null
     order by s.conta_permitida_id, s.lido_em desc
  loop
    perform public._fn_openfinance_saldo_registrar(r.item_id, r.account_id, r.saldo, r.saldo_em, r.lido_por);
  end loop;
end $$;
