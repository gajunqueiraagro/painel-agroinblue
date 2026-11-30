-- PLANO-INVEST-INFRA-01 (Gabriel 27/11 09:55: I1–I5; GO 30/11 "as 9 contas da FASE 1, como estão" — E3: a 9022 na Pecuária; I6: a 9010 fica
-- com o nome). Contas novas de investimento em infraestrutura no plano PADRÃO + o `contas_sugeridas` das categorias do patrimônio.
-- SÓ INSERT no plano (nenhuma conta existente muda, nenhum lançamento muda). Ordem no vão, sem renumerar (a ordem é o identificador do
-- docs/PLANO-DE-CONTAS.md). Todas: 2-Saídas · macro "Investimento na Fazenda" · centro "Infraestrutura" · bloco `investimento` ·
-- compoe_dre = true · grupo de fluxo "Investimentos" (o gatilho `trg_plano_grupo_fluxo` preenche) · gera_lcdpr nulo (como as contas-molde).
-- `contas_sugeridas`: ACRESCENTA (nada se tira) nas categorias globais.
-- Desfazer: a migration inversa — recusada se algum lançamento, parte, regra, apelido ou planejamento apontar para as 9.
set local lock_timeout = '2s';
set local statement_timeout = '30s';
do $$ begin
  if exists (select 1 from public.financeiro_plano_contas where ordem_exibicao in (9011, 9012, 9013, 9014, 9015, 9016, 9021, 9022, 22011)) then
    raise exception 'PLANO-INVEST-INFRA-01: ordem já ocupada — nada gravado';
  end if;
end $$;
insert into public.financeiro_plano_contas
  (cliente_id, tipo_operacao, macro_custo, grupo_custo, centro_custo, subcentro, escopo_negocio, ativo, ordem_exibicao, compoe_dre, bloco_dre)
values
  (null, '2-Saídas', 'Investimento na Fazenda', 'Investimento Pecuária', 'Infraestrutura', 'Investimento em Casas de Funcionários Pecuária', 'pecuaria', true, 9011, true, 'investimento'),
  (null, '2-Saídas', 'Investimento na Fazenda', 'Investimento Pecuária', 'Infraestrutura', 'Investimento em Galpões e Barracões Pecuária', 'pecuaria', true, 9012, true, 'investimento'),
  (null, '2-Saídas', 'Investimento na Fazenda', 'Investimento Pecuária', 'Infraestrutura', 'Investimento em Curral, Brete e Balança Pecuária', 'pecuaria', true, 9013, true, 'investimento'),
  (null, '2-Saídas', 'Investimento na Fazenda', 'Investimento Pecuária', 'Infraestrutura', 'Investimento em Cochos e Saleiros Pecuária', 'pecuaria', true, 9014, true, 'investimento'),
  (null, '2-Saídas', 'Investimento na Fazenda', 'Investimento Pecuária', 'Infraestrutura', 'Investimento em Água - Poços, Represas e Bebedouros Pecuária', 'pecuaria', true, 9015, true, 'investimento'),
  (null, '2-Saídas', 'Investimento na Fazenda', 'Investimento Pecuária', 'Infraestrutura', 'Investimento em Energia - Rede, Solar e Gerador Pecuária', 'pecuaria', true, 9016, true, 'investimento'),
  (null, '2-Saídas', 'Investimento na Fazenda', 'Investimento Pecuária', 'Infraestrutura', 'Investimento em Estradas, Pontes e Mata-burros Pecuária', 'pecuaria', true, 9021, true, 'investimento'),
  (null, '2-Saídas', 'Investimento na Fazenda', 'Investimento Pecuária', 'Infraestrutura', 'Investimento em Regularização Ambiental Pecuária', 'pecuaria', true, 9022, true, 'investimento'),
  (null, '2-Saídas', 'Investimento na Fazenda', 'Investimento Administrativo', 'Infraestrutura', 'Investimento em Sede e Escritório Administrativo', 'administrativo', true, 22011, true, 'investimento');
-- contas_sugeridas (acrescenta; categorias globais)
update public.patrimonio_categorias c set contas_sugeridas = c.contas_sugeridas || n.ids
  from (select k.codigo, array_agg(p.id order by p.ordem_exibicao) ids
          from (values ('benfeitorias', 9011), ('benfeitorias', 9012), ('benfeitorias', 22011), ('instalacoes', 9013), ('instalacoes', 9014),
                       ('instalacoes', 9016), ('rede_agua', 9015), ('estradas_aceiros', 9021), ('terra', 9022)) k(codigo, ordem)
          join public.financeiro_plano_contas p on p.cliente_id is null and p.ordem_exibicao = k.ordem
         group by k.codigo) n
 where c.cliente_id is null and c.codigo = n.codigo;
