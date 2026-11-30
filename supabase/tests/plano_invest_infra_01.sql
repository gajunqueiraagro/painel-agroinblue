-- PLANO-INVEST-INFRA-01 — prova (roda como postgres DEPOIS da migration 20261028119380; termina em RAISE 'OK…'; nada fica no banco):
--   P1 as 9 contas existem, ativas, do plano PADRÃO, 2-Saídas, macro/centro/bloco certos, grupo de fluxo "Investimentos" (o gatilho preencheu)
--   P2 a regra do bem (`_fn_patrimonio_conta_investimento`) aceita as 9
--   P3 cada categoria do patrimônio tem os ids certos (acrescentados, sem tirar os de antes) — 9 ids no total
--   P4 as ordens das 9 são únicas no plano inteiro
do $$
declare
  v_ordens int[] := array[9011, 9012, 9013, 9014, 9015, 9016, 9021, 9022, 22011];
  v_n int;
  v_ids uuid[];
begin
  select count(*) into v_n from financeiro_plano_contas
   where cliente_id is null and ordem_exibicao = any (v_ordens) and ativo and tipo_operacao = '2-Saídas'
     and macro_custo = 'Investimento na Fazenda' and centro_custo = 'Infraestrutura' and bloco_dre = 'investimento' and compoe_dre
     and grupo_fluxo = 'Investimentos'
     and ((ordem_exibicao = 22011 and grupo_custo = 'Investimento Administrativo' and escopo_negocio = 'administrativo')
       or (ordem_exibicao <> 22011 and grupo_custo = 'Investimento Pecuária' and escopo_negocio = 'pecuaria'));
  if v_n <> 9 then raise exception 'P1 falhou: % de 9 contas no formato', v_n; end if;

  select array_agg(id) into v_ids from financeiro_plano_contas where cliente_id is null and ordem_exibicao = any (v_ordens);
  select count(*) into v_n from unnest(v_ids) i where _fn_patrimonio_conta_investimento(i);
  if v_n <> 9 then raise exception 'P2 falhou: a regra do bem aceita % de 9', v_n; end if;

  select count(*) into v_n from (
    select k.codigo, p.id from (values ('benfeitorias', 9011), ('benfeitorias', 9012), ('benfeitorias', 22011), ('instalacoes', 9013),
      ('instalacoes', 9014), ('instalacoes', 9016), ('rede_agua', 9015), ('estradas_aceiros', 9021), ('terra', 9022)) k(codigo, ordem)
    join financeiro_plano_contas p on p.cliente_id is null and p.ordem_exibicao = k.ordem
    join patrimonio_categorias c on c.cliente_id is null and c.codigo = k.codigo and p.id = any (c.contas_sugeridas)) x;
  if v_n <> 9 then raise exception 'P3 falhou: % de 9 contas sugeridas na categoria certa', v_n; end if;

  select count(*) into v_n from financeiro_plano_contas where ordem_exibicao = any (v_ordens);
  if v_n <> 9 then raise exception 'P4 falhou: % linhas nas 9 ordens (esperado 9)', v_n; end if;

  raise exception 'OK plano_invest_infra_01 (P1–P4)';
end $$;
