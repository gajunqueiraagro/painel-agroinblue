-- OF-TERMO-01 · TERMO ANTES DO PAGADOR (Chat 18:26; regra do Gabriel: "TERMO ANTES do pagador"). Na Santa Rita (sem pagador — o cadastro na
-- TecnoSpeed é amanhã) o passo do termo não saía: fn_of_termo_preparar exige o pagador. O termo passa a nascer do CLIENTE + PRODUTOR:
--   1. openfinance_termo_assinaturas.pagador_id deixa de ser obrigatório (o termo é do produtor; o pagador, quando existir, só se anota).
--   2. fn_of_termo_preparar_titular(p_cliente, p_titular, p_contas, p_canal, p_simular): as MESMAS regras do preparar de hoje (só as contas do
--      produtor; e-mail pessoal na PF / representante na PJ; o aberto anterior do MESMO produtor vira "substituído"; token só em hash, 7 dias),
--      sem exigir pagador; tenant_ok do cliente. A trava continua pela CONTA (_fn_of_termo_conta_liberada): quando o pagador existir, nada se refaz.
--   3. fn_of_termo_preparar (por pagador) fica como está (a tela passa a usar a nova).
-- Sem dado de cliente. Função nova nasce fechada (só authenticated).
set lock_timeout = '2s';

alter table public.openfinance_termo_assinaturas alter column pagador_id drop not null;
create index if not exists ix_openfinance_termo_assinaturas_titular on public.openfinance_termo_assinaturas (cliente_id, titular_id, criado_em desc);

create function public.fn_of_termo_preparar_titular(p_cliente uuid, p_titular uuid, p_contas uuid[], p_canal text, p_simular boolean default true)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  t fiscal_titulares; g openfinance_pagadores; v openfinance_termo_tecnospeed_versoes; v_contas jsonb; n int; v_token text; v_id uuid; v_ant uuid;
  v_autor uuid := auth.uid(); v_pj boolean; v_email text; v_outra text;
begin
  if p_cliente is null or not coalesce(public.tenant_ok(p_cliente), false) then
    raise exception using errcode = '42501', message = 'Você não tem acesso a este cliente.';
  end if;
  if coalesce(p_canal, '') not in ('presencial', 'email', 'link') then raise exception 'Termo: canal presencial, e-mail ou link.' using errcode = '22023'; end if;
  select * into t from fiscal_titulares where id = p_titular and cliente_id = p_cliente;
  if t.id is null then raise exception 'Termo: escolha o produtor deste cliente.' using errcode = '22023'; end if;
  if not t.ativo then raise exception '%', format('%s está inativo no cadastro.', t.nome) using errcode = '22023'; end if;
  v_pj := length(t.documento) = 14;
  if v_pj and (t.rep_nome is null or t.rep_cpf is null) then
    raise exception 'Falta o representante legal da empresa (nome e CPF): complete em Cadastros › Produtores.' using errcode = '22023';
  end if;
  v_email := case when v_pj then t.rep_email else t.email_pessoal end;
  if p_canal = 'email' and v_email is null then
    raise exception '%', case when v_pj then 'Falta o e-mail do representante legal: complete em Cadastros › Produtores.'
                              else 'Falta o e-mail pessoal do produtor: complete em Cadastros › Produtores.' end using errcode = '22023';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('conta_bancaria_id', b.id, 'nome', coalesce(b.nome_exibicao, b.nome_conta), 'banco', b.banco,
           'agencia', b.agencia, 'conta', concat_ws('-', b.numero_conta, nullif(b.conta_digito, '')), 'tipo', b.tipo_conta) order by b.nome_conta), '[]'::jsonb), count(*)
    into v_contas, n
    from financeiro_contas_bancarias b where b.id = any (coalesce(p_contas, '{}')) and b.cliente_id = p_cliente and b.ativa;
  if n = 0 or n <> cardinality(array(select distinct x from unnest(coalesce(p_contas, '{}')) x)) then
    raise exception 'Termo: marque as contas deste cliente (ativas) que entram no termo.' using errcode = '22023';
  end if;
  select string_agg(coalesce(b.nome_exibicao, b.nome_conta), ', ') into v_outra
    from financeiro_contas_bancarias b where b.id = any (p_contas) and b.titular_documento is distinct from t.documento;
  if v_outra is not null then
    raise exception '%', format('Termo: %s não é de %s (o titular da conta é outro): troque o titular na conta ou tire-a do termo.', v_outra, t.nome) using errcode = '22023';
  end if;
  select * into v from openfinance_termo_tecnospeed_versoes order by versao desc limit 1;
  if v.versao is null then raise exception 'Termo: sem texto vigente.' using errcode = '22023'; end if;
  if p_simular then
    return jsonb_build_object('ok', true, 'simulado', true, 'contas', v_contas, 'versao', v.versao, 'email', v_email,
      'assinante', case when v_pj then t.rep_nome else t.nome end,
      'frase', format('Termo para %s%s com %s conta(s)%s.', t.nome, case when v_pj then format(' (assina %s)', t.rep_nome) else '' end, n,
                      case when p_canal = 'email' then format(', enviado para %s', v_email) else '' end));
  end if;
  /* o pagador, se já existir (é só anotado; o termo não depende dele) */
  select * into g from openfinance_pagadores where cliente_id = p_cliente and ativo order by criado_em desc limit 1;
  select id into v_ant from openfinance_termo_assinaturas
   where cliente_id = p_cliente and titular_id = t.id and assinado_em is null and substituido_em is null order by criado_em desc limit 1;
  if p_canal <> 'presencial' then v_token := encode(extensions.gen_random_bytes(24), 'hex'); end if;
  insert into openfinance_termo_assinaturas (cliente_id, pagador_id, titular_id, versao, texto_md5, contas, representado, canal, email_destino, token_hash,
                                             criado_por, enviado_em, expira_em)
  values (p_cliente, g.id, t.id, v.versao, v.texto_md5, v_contas,
          case when v_pj then jsonb_build_object('nome', t.nome, 'cnpj', public._fn_cpf_cnpj_formatado(t.documento), 'representante', t.rep_nome,
                                                 'cargo', t.rep_cargo) end,
          p_canal, case when p_canal = 'email' then v_email end,
          case when v_token is not null then encode(extensions.digest(v_token, 'sha256'), 'hex') end,
          coalesce(v_autor, '00000000-0000-0000-0000-000000000000'), case when p_canal = 'email' then now() end, now() + interval '7 days')
  returning id into v_id;
  if v_ant is not null then update openfinance_termo_assinaturas set substituido_em = now(), substituido_por = v_id where id = v_ant; end if;
  insert into openfinance_eventos (origem, evento, item_id, client_user_id, cliente_id, autor, resultado)
  values ('agroinblue', 'agroinblue/termo_preparado', g.chave_interna, p_cliente::text, p_cliente, v_autor, format('%s · %s conta(s)%s', p_canal, n, case when g.id is null then ' · sem pagador' else '' end));
  return jsonb_build_object('ok', true, 'simulado', false, 'id', v_id, 'token', v_token, 'expira_em', now() + interval '7 days', 'substituiu', v_ant);
end $$;
revoke all on function public.fn_of_termo_preparar_titular(uuid, uuid, uuid[], text, boolean) from public, anon;
grant execute on function public.fn_of_termo_preparar_titular(uuid, uuid, uuid[], text, boolean) to authenticated;
