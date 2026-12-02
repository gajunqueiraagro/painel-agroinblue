-- FIN-PRONTO-PAGAR-03 · G2 (Gabriel 01/12 17:28; Chat 20:30) — DADO DE CLIENTE (Vera Ligia Milani): a "Guia de FGTS Digital e Crédito do Trabalhador
-- 11.2026" do lançamento FGTS de 18/12/2026 (R$ 1.243,73, programado) foi anexada como NF; passa a GUIA (a espécie certa) — com a regra do lote 117660,
-- a guia é o documento E o meio e o ponto fica verde. PELO GRAVADOR DA TELA (`fin_documento_editar`, versão esperada, trilha), um documento só.
-- Guardas: o documento na versão lida (2), espécie 'nf', deste lançamento e deste cliente — qualquer divergência = nada muda.
-- c_ensaio = true no ensaio (termina em RAISE, nada fica); o arquivo aplicado tem false.
do $$
declare
  c_ensaio constant boolean := false;
  c_cliente constant uuid := 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';
  c_lanc constant uuid := 'd7771f3f-f882-43ef-898d-c1aaa7b071e6';
  c_doc constant uuid := '315f480f-1b15-41e4-a849-830853d15b7c';
  v_admin uuid; v jsonb;
begin
  set local lock_timeout = '2s';
  set local statement_timeout = '20s';
  select m.user_id into v_admin from public.cliente_membros m where m.perfil = 'admin_agroinblue' and m.ativo order by m.created_at limit 1;
  if v_admin is null then raise exception 'FGTS-VERA: nenhum admin da equipe. Nada mudou.'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  perform set_config('app.via', 'code4:FIN-PRONTO-PAGAR-03-FGTS-VERA', true);
  if (select count(*) from public.financeiro_lancamento_documentos d where d.id = c_doc and d.lancamento_id = c_lanc and d.cliente_id = c_cliente
        and d.especie = 'nf' and d.versao = 2 and d.cancelado = false) <> 1 then
    raise exception 'FGTS-VERA: o documento mudou desde a leitura (versão 2, espécie nf). Nada mudou.';
  end if;
  v := public.fin_documento_editar(c_doc, c_cliente, 2, jsonb_build_object('especie', 'guia'));
  if (select especie from public.financeiro_lancamento_documentos where id = c_doc) <> 'guia' then
    raise exception 'FGTS-VERA: conferência — a espécie não virou guia.';
  end if;
  if c_ensaio then raise exception 'OK ENSAIO 117670: a guia do FGTS de 18/12 (R$ 1.243,73) passou de nf a guia pelo fin_documento_editar (nada ficou)'; end if;
  raise notice 'OK 117670: a guia do FGTS de 18/12 (R$ 1.243,73) passou de nf a guia';
end $$;
