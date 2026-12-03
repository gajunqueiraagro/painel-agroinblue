-- CONC-EXATA-NAO-SUGERE · lote 114580 — teste da REGRA ÚNICA da exata no motor (fn_candidatos_conciliacao), dados INVENTADOS no cliente
-- Teste (43f32d07). Roda DEPOIS da migration 20261028114580 e termina em RAISE 'OK…'/'FALHOU…': nada fica no banco. As chamadas ao motor
-- rodam como `authenticated` com as claims de um admin (a RLS de verdade).
--   N1  mesmo fornecedor e valor a Δ5 e a Δ35 (o Khronos): só o de Δ5 é exata
--   N2  dois a Δ2 e Δ9 (o União 22.500): só o MAIS PERTO é exata
--   N3  dois na MESMA distância (Δ3 antes e Δ3 depois): nenhum é exata (o Gabriel escolhe)
--   N4  outro fornecedor, mesmo valor, Δ0, mesma conta (o Somak × "MULTIPLIKE"): NÃO é exata (a perna "≤ 3 dias sem texto" saiu)
--   N5a uma palavra só da DESCRIÇÃO ("PEÇAS", o Ademir × "AUTO PEÇAS"): NÃO é exata · N5b duas (OURO + VIDA): exata
--   N6  o CNPJ do fornecedor nos dígitos do texto, sem o nome (sem p_ampliado): exata
--   N7a 4 centavos: exata · N7b 6 centavos: não
--   N8a outra conta: não · N8b conta ESTIMADA: exata
--   N9  Δ16: não
--   N10 a última palavra do banco cortada ("LOJAEXEMP…") casa pelo começo: exata
--   N11 só palavras genéricas em comum (MATERIAIS, BRASIL): não
--   N12 o REALIZADO sem extrato com o nome, Δ0: exata; a prevista do mês seguinte (Δ32): não

create or replace function pg_temp._t_conc_exata_dados() returns void language plpgsql as $f$
declare
  cli uuid := '43f32d07-dba8-4670-900c-bf645440c04a';
  faz uuid := (select id from public.fazendas where cliente_id = '43f32d07-dba8-4670-900c-bf645440c04a' order by id limit 1);
  ca  uuid;
begin
  select id into ca from public.financeiro_contas_bancarias where cliente_id = cli and id::text like '131b8501%';
  if ca is null then raise exception 'teste: a conta 131b8501 do cliente Teste sumiu'; end if;
  create temp table t_ids (k text primary key, id uuid not null) on commit drop;
  grant select on t_ids to authenticated;   -- o motor roda como authenticated e lê os ids daqui
  insert into t_ids values ('cb', gen_random_uuid());
  insert into public.financeiro_contas_bancarias (id, cliente_id, nome_conta, banco)
    values ((select id from t_ids where k = 'cb'), cli, 'Conta B Sintetica 114580', 'Banco Sintetico');
  insert into t_ids select k, gen_random_uuid() from unnest(array['f1','f2','f3','f4','f5a','f5b','f6','f7','f8','f9','f10','f11','f12']) k;
  insert into public.financeiro_fornecedores (id, cliente_id, nome, cpf_cnpj)
  select t.id, cli, v.nome, v.doc from t_ids t join (values
    ('f1','Khronoteste Sintetico',null), ('f2','Uniaoteste Nutricao',null), ('f3','Empateteste Rural',null), ('f4','Somakteste Maquinas',null),
    ('f5a','Ademirteste Lopes',null), ('f5b','Fornecedorxyz Sintet',null), ('f6','Cnpjteste Sintet','12.345.678/0001-95'),
    ('f7','Centavoteste Sintet',null), ('f8','Outracontateste Sintet',null), ('f9','Dezesseisteste Sintet',null),
    ('f10','Lojaexemploteste Sintet',null), ('f11','Materiais Brasil Ltda',null), ('f12','Folhateste Peres',null)) v(k, nome, doc) on v.k = t.k;
  insert into t_ids select k, gen_random_uuid() from unnest(array['e1','e2','e3','e4','e5a','e5b','e6','e7a','e7b','e8a','e8b','e9','e10','e11','e12']) k;
  /* o `documento` distingue (a chave natural do extrato) */
  insert into public.extrato_bancario_v2 (id, cliente_id, conta_bancaria_id, data_movimento, valor, tipo_movimento, hash_movimento, descricao, documento)
  select t.id, cli, ca, v.d::date, v.v, 'debito', 'conc-exata-114580-' || v.k, v.des, 'DOC-SINT-114580-' || v.k from t_ids t join (values
    ('e1','2026-11-03',-195.83,'PAGAMENTO DE BOLETO - KHRONOTESTE'),
    ('e2','2026-11-16',-2250.00,'PAGAMENTO DE BOLETO - UNIAOTESTE NUT'),
    ('e3','2026-11-10',-777.77,'PIX ENVIADO EMPATETESTE'),
    ('e4','2026-11-05',-1283.33,'PAGAMENTO DE BOLETO - MULTIPLIKTESTE S'),
    ('e5a','2026-11-17',-380.03,'PAGAMENTO DE BOLETO - AUTO PECAS MERC'),
    ('e5b','2026-11-04',-841.48,'SEGURO DE VIDA - OURO VIDA'),
    ('e6','2026-11-13',-11201.62,'LIQUIDACAO BOLETO- 12345678000195 ALTA PAU'),
    ('e7a','2026-11-06',-500.04,'PIX ENVIADO CENTAVOTESTE'),
    ('e7b','2026-11-06',-600.06,'PIX ENVIADO CENTAVOTESTE'),
    ('e8a','2026-11-07',-432.10,'PIX ENVIADO OUTRACONTATESTE'),
    ('e8b','2026-11-07',-432.20,'PIX ENVIADO OUTRACONTATESTE'),
    ('e9','2026-11-01',-999.99,'PIX ENVIADO DEZESSEISTESTE'),
    ('e10','2026-11-08',-123.45,'PAGAMENTO DE BOLETO - LOJAEXEMP'),
    ('e11','2026-11-09',-654.32,'PIX ENVIADO MATERIAIS BRASIL'),
    ('e12','2026-11-03',-6648.50,'PIX ENVIADO FOLHATESTE PERES')) v(k, d, v, des) on v.k = t.k;
  insert into t_ids select k, gen_random_uuid() from unnest(array['l1a','l1b','l2a','l2b','l3a','l3b','l4','l5a','l5b','l6','l7a','l7b','l8a','l8b','l9','l10','l11','l12a','l12b']) k;
  /* o `sinal` é posto pelo app ao gravar (o insert direto não o tem; o motor filtra por ele): '-1' na saída */
  insert into public.financeiro_lancamentos_v2 (id, cliente_id, fazenda_id, conta_bancaria_id, tipo_operacao, valor, descricao, favorecido_id,
      data_competencia, data_vencimento, data_pagamento, status_transacao, vencimento_origem, conta_origem, sinal)
  select t.id, cli, faz, case when v.conta = 'b' then (select id from t_ids where k = 'cb') else ca end, '2-Saídas', v.v, v.des,
         (select id from t_ids where k = v.f), v.comp::date, v.venc::date, v.pg::date, v.st, null, v.corig, '-1'
    from t_ids t join (values
    ('l1a','f1',195.83,'Energia sintetica nov','2026-11-01','2026-11-08',null,'programado','a',null),
    ('l1b','f1',195.83,'Energia sintetica dez','2026-12-01','2026-12-08',null,'programado','a',null),
    ('l2a','f2',2250.00,'Nucleo sintetico 1/2','2026-11-01','2026-11-14',null,'programado','a',null),
    ('l2b','f2',2250.00,'Nucleo sintetico 2/2','2026-11-01','2026-11-25',null,'programado','a',null),
    ('l3a','f3',777.77,'Empate sintetico A','2026-11-01','2026-11-07',null,'programado','a',null),
    ('l3b','f3',777.77,'Empate sintetico B','2026-11-01','2026-11-13',null,'programado','a',null),
    ('l4','f4',1283.33,'Reboque sintetico 7/7','2026-11-01','2026-11-05',null,'programado','a',null),
    ('l5a','f5a',380.03,'Pecas Maquinas 2/3','2026-11-01','2026-11-15',null,'programado','a',null),
    ('l5b','f5b',841.48,'Seguro Ouro Vida sintetico','2026-11-01','2026-11-04',null,'programado','a',null),
    ('l6','f6',11201.62,'Ref NFs sinteticas','2026-11-01','2026-11-13',null,'programado','a',null),
    ('l7a','f7',500.00,'Centavos sinteticos A','2026-11-01','2026-11-06',null,'programado','a',null),
    ('l7b','f7',600.00,'Centavos sinteticos B','2026-11-01','2026-11-06',null,'programado','a',null),
    ('l8a','f8',432.10,'Outra conta sintetica','2026-11-01','2026-11-07',null,'programado','b',null),
    ('l8b','f8',432.20,'Conta estimada sintetica','2026-11-01','2026-11-07',null,'programado','b','estimado'),
    ('l9','f9',999.99,'Dezesseis sintetico','2026-11-01','2026-11-17',null,'programado','a',null),
    ('l10','f10',123.45,'Loja sintetica','2026-11-01','2026-11-08',null,'programado','a',null),
    ('l11','f11',654.32,'Generico sintetico','2026-11-01','2026-11-09',null,'programado','a',null),
    ('l12a','f12',6648.50,'Folha sintetica novembro','2026-11-01','2026-11-05','2026-11-03','realizado','a',null),
    ('l12b','f12',6648.50,'Folha sintetica dezembro','2026-12-01','2026-12-05',null,'previsto','a',null)
    ) v(k, f, v, des, comp, venc, pg, st, conta, corig) on v.k = t.k;
end
$f$;

-- os casos: devolve '' (todos passaram) ou a lista dos que falharam; chama o motor como `authenticated`
create or replace function pg_temp._t_conc_exata_casos() returns text language plpgsql as $f$
declare
  cli uuid := '43f32d07-dba8-4670-900c-bf645440c04a';
  adm constant uuid := '7bd0b6ad-2527-4be1-af58-f2cc0c0edd8e';
  f text[] := '{}';
  ex jsonb;
begin
  create temp table if not exists t_res (e text, l text, exata boolean) on commit drop;
  grant select, insert, delete on t_res to authenticated;
  delete from t_res where true;
  perform set_config('request.jwt.claims', json_build_object('sub', adm, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  insert into t_res
  select x.k, coalesce(l.k, '?'), c.exata
    from t_ids x
    cross join lateral public.fn_candidatos_conciliacao(cli, x.id, 10, x.k <> 'e6') c   -- N6 sem p_ampliado: o CNPJ pela regra nova
    left join t_ids l on l.id = c.id
   where x.k like 'e%';
  execute 'reset role';
  select jsonb_object_agg(e || '/' || l, exata) into ex from t_res where l <> '?';
  ex := coalesce(ex, '{}'::jsonb);
  -- esperado: true = exata; false = vem e não é exata OU nem vem (ausente conta como não-exata)
  if (ex->>'e1/l1a')::boolean is distinct from true then f := array_append(f, 'N1: Δ5 não é exata'); end if;
  if (ex->>'e1/l1b')::boolean is true then f := array_append(f, 'N1: Δ35 virou exata'); end if;
  if (ex->>'e2/l2a')::boolean is distinct from true then f := array_append(f, 'N2: o mais perto (Δ2) não é exata'); end if;
  if (ex->>'e2/l2b')::boolean is true then f := array_append(f, 'N2: o de Δ9 também virou exata'); end if;
  if (ex->>'e3/l3a')::boolean is true or (ex->>'e3/l3b')::boolean is true then f := array_append(f, 'N3: empate na mesma distância virou exata'); end if;
  if (ex->>'e4/l4')::boolean is true then f := array_append(f, 'N4: outro fornecedor (só valor+conta+data) virou exata'); end if;
  if (ex->>'e5a/l5a')::boolean is true then f := array_append(f, 'N5a: 1 palavra só da descrição virou exata'); end if;
  if (ex->>'e5b/l5b')::boolean is distinct from true then f := array_append(f, 'N5b: 2 palavras da descrição não deram exata'); end if;
  if (ex->>'e6/l6')::boolean is distinct from true then f := array_append(f, 'N6: o CNPJ no texto não deu exata'); end if;
  if (ex->>'e7a/l7a')::boolean is distinct from true then f := array_append(f, 'N7a: 4 centavos não deram exata'); end if;
  if (ex->>'e7b/l7b')::boolean is true then f := array_append(f, 'N7b: 6 centavos viraram exata'); end if;
  if (ex->>'e8a/l8a')::boolean is true then f := array_append(f, 'N8a: outra conta virou exata'); end if;
  if (ex->>'e8b/l8b')::boolean is distinct from true then f := array_append(f, 'N8b: conta estimada não deu exata'); end if;
  if (ex->>'e9/l9')::boolean is true then f := array_append(f, 'N9: Δ16 virou exata'); end if;
  if (ex->>'e10/l10')::boolean is distinct from true then f := array_append(f, 'N10: a palavra cortada não casou pelo começo'); end if;
  if (ex->>'e11/l11')::boolean is true then f := array_append(f, 'N11: só genéricas viraram exata'); end if;
  if (ex->>'e12/l12a')::boolean is distinct from true then f := array_append(f, 'N12: o realizado sem extrato não é exata'); end if;
  if (ex->>'e12/l12b')::boolean is true then f := array_append(f, 'N12: a prevista do mês seguinte virou exata'); end if;
  return array_to_string(f, ' · ');
end
$f$;

do $$
declare r text;
begin
  perform pg_temp._t_conc_exata_dados();
  r := pg_temp._t_conc_exata_casos();
  if r <> '' then raise exception 'FALHOU CONC-EXATA 114580: %', r; end if;
  raise exception 'OK CONC-EXATA 114580: N1–N12 (18 conferências)';
end $$;
