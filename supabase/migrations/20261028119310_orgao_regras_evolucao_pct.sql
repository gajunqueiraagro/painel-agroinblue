-- REBANHO-ORGAO-01 R8 (Chat 29/11 10:48, Gabriel 10:46 "evolução sobre saldos que não temos"): onde o MAPA JUNTA faixas, a troca de faixa
-- da declaração é ESTIMADA pelo tempo — por semestre passa este % do saldo anterior de cada faixa, só para a seguinte (a tela marca em
-- itálico). O % é da UF (tabela `orgao_regras`, 119240), editável pelo admin no "ⓘ Como fazer"; padrão 50 (metade de uma faixa de
-- 12 meses por semestre). A `fn_orgao_regras_gravar` passa a aceitar o campo (mesma assinatura: CREATE OR REPLACE mantém o ACL);
-- guardas: a coluna não existe e o corpo da função é o do 119240.
set lock_timeout = '2s';

do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'orgao_regras' and column_name = 'evolucao_pct_semestre') then
    raise exception 'REBANHO-ORGAO 119310: a coluna já existe: refazer.';
  end if;
  if md5(pg_get_functiondef('public.fn_orgao_regras_gravar'::regproc)) <> '85f9fa5c686f4e31c81e3b1888f8c6ff' then
    raise exception 'REBANHO-ORGAO 119310: fn_orgao_regras_gravar mudou: refazer.';
  end if;
end $$;

alter table public.orgao_regras add column evolucao_pct_semestre numeric(5,2) not null default 50 check (evolucao_pct_semestre between 0 and 100);

create or replace function public.fn_orgao_regras_gravar(p_uf text, p_campos jsonb, p_simular boolean default true)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare
  v_u uuid := (select auth.uid()); r orgao_regras; n orgao_regras; k text;
  v_campos constant text[] := array['orgao', 'guia_texto', 'guia_fonte', 'indice_morte_ate12', 'indice_morte_adulto', 'evolucao_pct_semestre'];
begin
  if v_u is null or not public.is_admin_agroinblue(v_u) then raise exception 'Só a equipe AgroinBlue edita as regras do órgão.' using errcode = '42501'; end if;
  if p_campos is null or jsonb_typeof(p_campos) <> 'object' then raise exception 'REBANHO-ORGAO: pedido inválido.' using errcode = '22023'; end if;
  for k in select jsonb_object_keys(p_campos) loop
    if not k = any (v_campos) then raise exception 'REBANHO-ORGAO: campo % não se grava aqui.', k using errcode = '22023'; end if;
  end loop;
  select * into r from orgao_regras where uf = p_uf for update;
  if not found then raise exception 'Não há regras cadastradas para a UF %.', p_uf using errcode = 'P0002'; end if;
  n := r;
  if p_campos ? 'orgao' then n.orgao := btrim(p_campos->>'orgao'); end if;
  if p_campos ? 'guia_texto' then n.guia_texto := p_campos->>'guia_texto'; end if;
  if p_campos ? 'guia_fonte' then n.guia_fonte := nullif(btrim(coalesce(p_campos->>'guia_fonte', '')), ''); end if;
  if p_campos ? 'indice_morte_ate12' then n.indice_morte_ate12 := (p_campos->>'indice_morte_ate12')::numeric; end if;
  if p_campos ? 'indice_morte_adulto' then n.indice_morte_adulto := (p_campos->>'indice_morte_adulto')::numeric; end if;
  if p_campos ? 'evolucao_pct_semestre' then n.evolucao_pct_semestre := (p_campos->>'evolucao_pct_semestre')::numeric; end if;
  if p_simular then return jsonb_build_object('ok', true, 'simulado', true, 'antes', to_jsonb(r), 'depois', to_jsonb(n)); end if;
  update orgao_regras set orgao = n.orgao, guia_texto = n.guia_texto, guia_fonte = n.guia_fonte, indice_morte_ate12 = n.indice_morte_ate12,
         indice_morte_adulto = n.indice_morte_adulto, evolucao_pct_semestre = n.evolucao_pct_semestre, alterado_em = now(), alterado_por = v_u
   where uf = p_uf;
  insert into orgao_regras_trilha (uf, antes, depois, por) values (p_uf, to_jsonb(r), to_jsonb(n), v_u);
  return jsonb_build_object('ok', true, 'simulado', false);
end $$;
