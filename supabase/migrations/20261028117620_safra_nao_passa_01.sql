-- SAFRA-NAO-PASSA-01 (B) (Gabriel 01/12 10:34, Chat 11:58) — lote 117620. DADO DE CLIENTE (NJ, Santa Rita, Agnaldo, Raul, Vera).
-- Os lançamentos de atividade OPERACIONAL (pecuária/lavoura, compõe DRE, não cancelados, não meta, não transferência) SEM safra cuja safra
-- é DEDUZÍVEL SEM AMBIGUIDADE pela MESMA regra da tela e do gatilho de criação (`_fn_safra_da_competencia`: exatamente UMA safra ATIVA do
-- escopo cobre a competência) recebem essa safra. São 32 (levantamento 01/12: mapas/… SAFRA-NAO-PASSA-01-FASE0.md).
-- ⚠ FORA DO LOTE (lista para o Gabriel): os 3 deduzíveis que NÃO compõem DRE (CPR/quitação/amortização); os 189 do Raul cobertos só por safra
--   INATIVA; os 127 de silvicultura (nenhuma safra cadastrada); os 2.729 de antes da 1ª safra; os 125 depois da última (futuro).
-- ⚠ GUARDADO: o conjunto de ids é fixo (md5 da lista ordenada 0c95df75…); cada um só muda se AINDA está sem safra e a regra ainda dá
--   exatamente UMA safra — senão NADA muda e diz qual. Só `safra_id` muda (classificação, valor, datas, status, conciliação: intactos).
--   Assina como admin da equipe; a trilha diz a via.
do $lote$
declare
  IDS constant uuid[] := array[
    '053d6d8e-3342-4403-b815-fc9c4812934b','1282521c-1a46-480e-b2a3-96e2cd667738','1539c52d-a492-4b1d-b984-f2e425e1d652',
    '157fa3db-4f2d-4871-bf0a-41c758e9b711','1f7396d1-ba56-43b1-ab1f-8d033dfe3095','23c5f363-7b30-471a-a656-0795a34c882f',
    '285becf3-b1c4-425f-8119-3e3e98dad3d4','37e621f5-3794-4e57-8f19-335883dd63d9','3a72bf4c-6d93-4963-bdf6-d761ed97509a',
    '3e51f574-82a5-4983-8c85-179d4bcd0795','40b80ac8-0253-4f51-a610-1868b607a843','48c9d860-77fd-424b-a66b-e46181972576',
    '48cc8d5c-c197-4971-81c4-5884accb92d7','5227e6f5-90a9-472a-af88-549ee83965bb','54dd7458-591f-4512-b7c4-4bf0ef06d3e5',
    '57dd50f9-3d52-4de6-8806-e0d6f7965f7b','78119136-8979-442b-851f-79cdeddbb7ae','7b9cf57c-1bc6-4e2c-b1f4-043afb8deeb3',
    '921968f8-38e3-41eb-8af8-cc5f4d38141a','96848222-cca8-42b0-a462-ba1d40b148ef','98aea0fb-db95-463e-9c4f-c8c423ec171c',
    'a28644e4-5582-4568-bcee-7d08ff0c8de7','a847d36f-c43f-4cc6-a066-de35a0c9e620','addc7c81-9898-4a8d-a1e5-f056cd463a0e',
    'b4a6a983-af2a-4376-860e-ab4070cf1081','b5e8eb78-cf59-412c-a94d-b1e99b89be7f','d1876ebf-a535-46e7-ab8f-de400c0ade9b',
    'e0e8db28-979d-4dab-9aeb-453f9a9e20a3','e7af06d4-18bd-4991-a61e-f582218caefc','ebc1180e-b4ce-4a8e-b413-4f759641f7fb',
    'edf1feae-5081-4ba6-919d-0576dff20efc','ef85c2e4-85d9-4582-add9-91b00504e517']::uuid[];
  r record; v_adm uuid; v_n int := 0;
begin
  if md5(array_to_string(array(select x::text from unnest(IDS) x order by 1), ',')) <> '0c95df75a7a1f0775da23c9abeb5d1c8' then
    raise exception 'SAFRA-NAO-PASSA-01 117620: a lista de ids não é a da prévia';
  end if;
  select user_id into v_adm from public.cliente_membros where perfil = 'admin_agroinblue' and ativo order by user_id limit 1;
  if v_adm is null then raise exception 'SAFRA-NAO-PASSA-01 117620: sem admin da equipe para assinar'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', v_adm, 'role', 'authenticated')::text, true);
  perform set_config('app.via', 'code4:SAFRA-NAO-PASSA-01', true);

  for r in
    select l.id, l.cliente_id, l.escopo_negocio, l.data_competencia, l.safra_id, l.cancelado, l.compoe_dre,
           (select count(*) from public.financeiro_safras s where s.cliente_id = l.cliente_id and s.ativa and s.escopo_negocio = l.escopo_negocio
              and l.data_competencia between s.data_inicio and s.data_fim) n_safras,
           (select s.id from public.financeiro_safras s where s.cliente_id = l.cliente_id and s.ativa and s.escopo_negocio = l.escopo_negocio
              and l.data_competencia between s.data_inicio and s.data_fim limit 1) safra
      from public.financeiro_lancamentos_v2 l where l.id = any (IDS)
  loop
    if r.safra_id is not null or r.cancelado is true or r.compoe_dre is not true or r.n_safras <> 1
       or r.escopo_negocio not in ('pecuaria', 'agricultura') then
      raise exception 'SAFRA-NAO-PASSA-01 117620: o lançamento % não está mais como na prévia (safra %, cancelado %, dre %, safras que cobrem %)',
        r.id, r.safra_id, r.cancelado, r.compoe_dre, r.n_safras;
    end if;
    update public.financeiro_lancamentos_v2 set safra_id = r.safra where id = r.id and safra_id is null;
    v_n := v_n + 1;
  end loop;
  if v_n <> 32 then raise exception 'SAFRA-NAO-PASSA-01 117620: % lançamentos achados, a prévia tinha 32', v_n; end if;
end $lote$;
