-- REBANHO-ORGAO-01 (Gabriel 28/11 12:46: "nenhuma faixa pode ficar negativa — vale também no banco"). A tela já recusa a edição que deixa
-- uma faixa negativa; aqui o banco recusa MARCAR COMO DECLARADA uma proposta com qualquer faixa negativa (linhas.F/M[].proposto < 0).
-- A conta da proposta mora na tela (precisa dos fatos do sistema); o banco confere o que vai ser congelado. Só muda o corpo da
-- fn_rebanho_declaracao_declarar (mesma assinatura, mesmos privilégios: CREATE OR REPLACE mantém o ACL); guarda pelo md5 do corpo de hoje.
set lock_timeout = '2s';

do $$
begin
  if md5(pg_get_functiondef('public.fn_rebanho_declaracao_declarar'::regproc)) <> 'c4424555ede7bfb157b7a01ab8245ff1' then
    raise exception 'REBANHO-ORGAO 119220: fn_rebanho_declaracao_declarar mudou: refazer.';
  end if;
end $$;

CREATE OR REPLACE FUNCTION public.fn_rebanho_declaracao_declarar(p_id uuid, p_proposta jsonb, p_comprovante_arquivo text, p_versao integer, p_simular boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare d rebanho_declaracoes; v_neg text;
begin
  select * into d from rebanho_declaracoes where id = p_id for update;
  if not found or not coalesce(public.tenant_ok(d.cliente_id), false) then raise exception 'Sem acesso a esta declaração.' using errcode = '42501'; end if;
  if p_simular is null or p_proposta is null or jsonb_typeof(p_proposta) <> 'object' then raise exception 'REBANHO-ORGAO: a proposta é um objeto.' using errcode = '22023'; end if;
  /* NENHUMA FAIXA NEGATIVA (Gabriel 28/11): a primeira faixa com proposto < 0 recusa, com o sexo, a faixa e o número */
  select format('%s %s = %s', case s.sexo when 'F' then 'Fêmea' else 'Macho' end,
                case l->>'faixa' when '0' then '0 a 12 meses' when '1' then '13 a 24 meses' when '2' then '25 a 36 meses' else 'acima de 36 meses' end,
                l->>'proposto')
    into v_neg
    from (values ('F'), ('M')) s(sexo), jsonb_array_elements(coalesce(p_proposta->'linhas'->s.sexo, '[]'::jsonb)) l
   where jsonb_typeof(l->'proposto') = 'number' and (l->>'proposto')::numeric < 0
   limit 1;
  if v_neg is not null then
    raise exception 'Nenhuma faixa pode ficar negativa (%): corrija mortes, consumo ou o que passa. Nada foi gravado.', v_neg using errcode = 'P0001';
  end if;
  if not public._fn_rebanho_orgao_arquivo_ok(d.cliente_id, p_comprovante_arquivo) then
    raise exception 'REBANHO-ORGAO: o arquivo tem de estar na pasta do cliente (<cliente>/orgao/…).' using errcode = '22023';
  end if;
  if d.status = 'declarada' then raise exception 'Esta declaração já está marcada como declarada. Nada foi gravado.' using errcode = 'P0001'; end if;
  if p_versao is distinct from d.versao then raise exception 'Outra pessoa mudou esta declaração: abra de novo. Nada foi gravado.' using errcode = '40001'; end if;
  if p_simular then return jsonb_build_object('ok', true, 'simulado', true, 'id', d.id, 'de', d.status, 'para', 'declarada'); end if;
  update rebanho_declaracoes set status = 'declarada', proposta = p_proposta, comprovante_arquivo = p_comprovante_arquivo, declarada_em = now(),
         declarada_por = auth.uid(), versao = versao + 1, alterado_em = now(), alterado_por = auth.uid()
   where id = d.id;
  insert into rebanho_orgao_trilha (cliente_id, alvo, alvo_id, acao, antes, depois, por)
  values (d.cliente_id, 'declaracao', d.id, 'declarada', jsonb_build_object('status', d.status),
          jsonb_build_object('status', 'declarada', 'proposta', p_proposta, 'comprovante_arquivo', p_comprovante_arquivo), auth.uid());
  return jsonb_build_object('ok', true, 'simulado', false, 'id', d.id, 'versao', d.versao + 1);
end $function$;
