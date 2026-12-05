-- OF-TERMO-01 · LIGAR O PAGADOR AO PRODUTOR (Chat 17:10: publicar o termo hoje). O 119930 criou openfinance_pagadores.titular_id, mas nada o grava
-- (a tabela só tem leitura). O termo sai do produtor do pagador (nome, documento, e-mail pessoal / representante), então a tela precisa ligá-los.
--   fn_of_pagador_ligar_titular(p_pagador, p_titular, p_simular): só o admin AGROinBLUE (como toda a tela da TecnoSpeed); o produtor é do MESMO
--   cliente e está ativo; o documento dele tem de ser o do pagador na TecnoSpeed (tipo e final 4 — o pagador não guarda o documento inteiro);
--   prévia antes; trilha em openfinance_eventos. Trocar de produtor com termo assinado = recusa (o termo é dele).
-- Sem dado de cliente (só o gesto do admin grava). Função nasce fechada (só authenticated; anon/public não).
set lock_timeout = '2s';

create function public.fn_of_pagador_ligar_titular(p_pagador uuid, p_titular uuid, p_simular boolean default true)
returns jsonb language plpgsql security definer set search_path = public as $$
declare g openfinance_pagadores; t fiscal_titulares; v_autor uuid := auth.uid(); v_tipo text;
begin
  select * into g from openfinance_pagadores where id = p_pagador and ativo;
  if g.id is null or not coalesce(public.tenant_ok(g.cliente_id), false) or not coalesce(public.is_admin_agroinblue(v_autor), false) then
    raise exception using errcode = '42501', message = 'Só a equipe AGROinBLUE liga o pagador ao produtor.';
  end if;
  select * into t from fiscal_titulares where id = p_titular and cliente_id = g.cliente_id;
  if t.id is null then raise exception 'Produtor não encontrado neste cliente.' using errcode = '22023'; end if;
  if not t.ativo then raise exception '%', format('%s está inativo no cadastro.', t.nome) using errcode = '22023'; end if;
  v_tipo := case when length(t.documento) = 11 then 'CPF' else 'CNPJ' end;
  if upper(coalesce(g.documento_tipo, '')) <> v_tipo or coalesce(g.documento_final4, '') <> right(t.documento, 4) then
    raise exception '%', format('O pagador na TecnoSpeed é do %s final %s; %s tem outro documento: escolha o produtor do mesmo documento.',
                                upper(coalesce(g.documento_tipo, '?')), coalesce(g.documento_final4, '?'), t.nome) using errcode = '22023';
  end if;
  if g.titular_id is not distinct from t.id then
    return jsonb_build_object('ok', true, 'simulado', p_simular, 'gravado', false, 'frase', format('O pagador já é de %s.', t.nome));
  end if;
  if g.titular_id is not null and exists (select 1 from openfinance_termo_assinaturas a where a.pagador_id = g.id and a.assinado_em is not null) then
    raise exception 'O pagador já tem termo assinado por outro produtor: não troca.' using errcode = '22023';
  end if;
  if p_simular then
    return jsonb_build_object('ok', true, 'simulado', true, 'gravado', false, 'frase', format('O pagador passa a ser de %s (%s final %s).', t.nome, v_tipo, right(t.documento, 4)));
  end if;
  update openfinance_pagadores set titular_id = t.id where id = g.id;
  insert into openfinance_eventos (origem, evento, item_id, client_user_id, cliente_id, autor, resultado)
  values ('agroinblue', 'agroinblue/pagador_ligado', g.chave_interna, g.cliente_id::text, g.cliente_id, v_autor, format('produtor %s final %s', v_tipo, right(t.documento, 4)));
  return jsonb_build_object('ok', true, 'simulado', false, 'gravado', true, 'frase', format('Pagador ligado a %s.', t.nome));
end $$;
revoke all on function public.fn_of_pagador_ligar_titular(uuid, uuid, boolean) from public, anon;
grant execute on function public.fn_of_pagador_ligar_titular(uuid, uuid, boolean) to authenticated;
