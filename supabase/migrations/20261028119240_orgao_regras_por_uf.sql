-- REBANHO-ORGAO-01 (Gabriel 29/11 09:42/10:0x): as REGRAS DO ÓRGÃO POR UF numa tabela editável pelo admin — nunca texto fixo no código.
--   · o guia "ⓘ Como fazer" (texto + fonte: portaria, data, artigos) da UF;
--   · os índices de MORTES + CONSUMO por faixa no semestre, acima dos quais a tela AVISA (nunca bloqueia) e pede o laudo:
--     até 12 meses e adultos (padrão do Chat: 5% e 3%).
-- Leitura: todo usuário (referência global, como o calendário `orgao_etapas`); escrita: SÓ o admin AgroinBlue, pela
-- `fn_orgao_regras_gravar` (prévia por p_simular; trilha própria imutável). Semente: MS = Portaria IAGRO/MS 3.754/2025.
set lock_timeout = '2s';

do $$
begin
  if to_regclass('public.orgao_regras') is not null then raise exception 'REBANHO-ORGAO 119240: orgao_regras já existe: refazer.'; end if;
end $$;

create table public.orgao_regras (
  uf                   text primary key check (uf ~ '^[A-Z]{2}$'),
  orgao                text not null check (length(orgao) between 2 and 60),
  guia_texto           text not null check (length(guia_texto) between 1 and 20000),
  guia_fonte           text check (length(guia_fonte) <= 500),
  indice_morte_ate12   numeric(5,2) not null default 5 check (indice_morte_ate12 between 0 and 100),
  indice_morte_adulto  numeric(5,2) not null default 3 check (indice_morte_adulto between 0 and 100),
  alterado_em          timestamptz not null default now(),
  alterado_por         uuid
);
create table public.orgao_regras_trilha (
  id     uuid primary key default gen_random_uuid(),
  uf     text not null,
  antes  jsonb,
  depois jsonb,
  por    uuid,
  em     timestamptz not null default now()
);
alter table public.orgao_regras enable row level security;
alter table public.orgao_regras_trilha enable row level security;
create policy orgao_regras_select on public.orgao_regras for select to authenticated using (true);
create policy orgao_regras_trilha_admin on public.orgao_regras_trilha for select to authenticated using (public.is_admin_agroinblue((select auth.uid())));
revoke all on public.orgao_regras, public.orgao_regras_trilha from public, anon, authenticated;
grant select on public.orgao_regras, public.orgao_regras_trilha to authenticated;
grant all on public.orgao_regras, public.orgao_regras_trilha to service_role;

create function public.fn_orgao_regras_gravar(p_uf text, p_campos jsonb, p_simular boolean default true)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare
  v_u uuid := (select auth.uid()); r orgao_regras; n orgao_regras; k text;
  v_campos constant text[] := array['orgao', 'guia_texto', 'guia_fonte', 'indice_morte_ate12', 'indice_morte_adulto'];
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
  if p_simular then return jsonb_build_object('ok', true, 'simulado', true, 'antes', to_jsonb(r), 'depois', to_jsonb(n)); end if;
  update orgao_regras set orgao = n.orgao, guia_texto = n.guia_texto, guia_fonte = n.guia_fonte, indice_morte_ate12 = n.indice_morte_ate12,
         indice_morte_adulto = n.indice_morte_adulto, alterado_em = now(), alterado_por = v_u
   where uf = p_uf;
  insert into orgao_regras_trilha (uf, antes, depois, por) values (p_uf, to_jsonb(r), to_jsonb(n), v_u);
  return jsonb_build_object('ok', true, 'simulado', false);
end $$;
revoke all on function public.fn_orgao_regras_gravar(text, jsonb, boolean) from public, anon;
grant execute on function public.fn_orgao_regras_gravar(text, jsonb, boolean) to authenticated;

insert into public.orgao_regras (uf, orgao, guia_texto, guia_fonte, indice_morte_ate12, indice_morte_adulto)
values ('MS', 'IAGRO', $guia$1. Quando: duas vezes por ano — 1 a 31 de maio e 1 a 30 de novembro (Planalto e Pantanal). Caiu em fim de semana/feriado = próximo dia útil. (art. 6º)
2. Onde: e-SANIAGRO (eservicos.sefaz.ms.gov.br), junto com a atualização cadastral; ou na Unidade Local da IAGRO com o FOR.DIR.005 assinado. (arts. 2º e 6º §1º)
3. O que se informa: estoque por espécie, sexo e faixa (0–12 · 13–24 · 25–36 · acima de 36 meses), e as movimentações desde a última declaração: nascimentos, mortes, consumo e EVOLUÇÃO DE ERA, "respeitando os parâmetros dos atos normativos". (arts. 7º e 8º)
4. Evolução de era (regra prática do e-SANIAGRO): o animal passa SÓ para a faixa seguinte (0–12 → 13–24 → 25–36 → acima de 36); não se pula faixa. Nascido entra em 0–12. Uma faixa não pode ficar negativa.
5. Entre as etapas: nascimentos, mortes e evolução de era podem ser comunicados na Unidade Local; a evolução pode exigir análise do extrato pelo fiscal ou vistoria com contagem. (art. 12)
6. Brucelose: a vacinação das fêmeas da etapa pode ser registrada junto. (art. 9º)
7. Durante a etapa, a e-GTA fica bloqueada para tudo, exceto abate, até declarar. (art. 11)
8. Fora do prazo: a exploração é bloqueada automaticamente; desbloqueio só regularizando e com as penalidades (Leis estaduais 3.823/2009 e 4.518/2014). Informação falsa ou omissa: sanções e possível interdição da ficha. (arts. 13 a 15 e 18)
9. Mortes e consumo acima do normal: a mortalidade anormal de bovinos tem de ser comunicada de imediato à IAGRO (e-Sisbravet ou notifica@iagro.ms.gov.br); a baixa do saldo é feita após inspeção do serviço oficial ou com laudo de veterinário particular. (Notas técnicas IAGRO/SEMADESC 2023 e 2025) — para bovinos não há percentual-limite publicado; para caprinos/ovinos a referência de MS é mortalidade de 10–20% até 1 ano e 5–10% acima de 1 ano (Portaria IAGRO/MS 3.743/2024).$guia$, $fonte$Portaria IAGRO/MS nº 3.754, de 28/04/2025 (DOE-MS 29/04/2025; vigente desde 01/05/2025; revogou a 3.725/2024). Conferido em 29/11/2026.$fonte$, 5, 3);
