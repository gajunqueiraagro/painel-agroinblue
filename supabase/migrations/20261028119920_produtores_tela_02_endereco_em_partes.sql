-- PRODUTORES-TELA-02 lote 2 (Chat 04/12 09:37 item 1: "migração do texto livre atual só por lote com md5 para aprovo, nunca adivinhar calado")
-- — o endereço fiscal em TEXTO LIVRE vira as partes, SÓ onde o próprio texto já diz o número e o bairro (2 dos 9 titulares ativos; os outros
-- 7: 6 sem endereço nenhum e 1 com "Rua Palestina", que não diz nem número nem bairro — ficam como estão, com o "cadastro incompleto").
--   · Santa Rita Agro — "Fazenda Santa Rita, s/n, Zona Rural" → Logradouro "Fazenda Santa Rita" · Nº "s/n" · Bairro "Zona Rural"
--   · Raul Juliato    — "Fazenda Monterrey, s/n, Itapiru"   → Logradouro "Fazenda Monterrey"  · Nº "s/n" · Bairro "Itapiru"
-- Cada UPDATE é guardado pelo valor de HOJE (id + o texto exato + número e bairro vazios): mudou desde a leitura = não grava e o lote PARA.
-- Trilha no audit_log (antes/depois), via "sistema:PRODUTORES-TELA-02 lote 2". Município, UF e CEP não mudam.
set lock_timeout = '2s';

do $$
declare
  n int; t record;
  alvo constant jsonb := '[
    {"id": "74867755-5e52-44bd-bdcb-1cc7257c0fc4", "de": "Fazenda Santa Rita, s/n, Zona Rural", "endereco": "Fazenda Santa Rita", "numero": "s/n", "bairro": "Zona Rural"},
    {"id": "c62aad61-8a05-43f0-8002-35e7a17a9024", "de": "Fazenda Monterrey, s/n, Itapiru", "endereco": "Fazenda Monterrey", "numero": "s/n", "bairro": "Itapiru"}
  ]';
  a jsonb;
begin
  perform set_config('app.via', 'PRODUTORES-TELA-02 lote 2', true);
  for a in select * from jsonb_array_elements(alvo) loop
    select * into t from public.fiscal_titulares where id = (a->>'id')::uuid;
    if t.id is null or t.endereco is distinct from a->>'de' or t.numero is not null or t.bairro is not null then
      raise exception 'PRODUTORES-TELA-02 lote 2: o titular % mudou desde a leitura (endereço/número/bairro): refazer.', a->>'id';
    end if;
    update public.fiscal_titulares set endereco = a->>'endereco', numero = a->>'numero', bairro = a->>'bairro', updated_at = now()
     where id = t.id and endereco = a->>'de' and numero is null and bairro is null;
    get diagnostics n = row_count;
    if n <> 1 then raise exception 'PRODUTORES-TELA-02 lote 2: esperava 1 linha para %, gravou %.', a->>'id', n; end if;
    insert into public.audit_log (cliente_id, usuario_id, modulo, acao, tabela_origem, registro_id, resumo, dados_anteriores, dados_novos, via)
    values (t.cliente_id, null, 'fiscal', 'editou', 'fiscal_titulares', t.id, format('%s · endereço fiscal em partes (lote 2)', t.nome),
      jsonb_build_object('endereco', t.endereco, 'numero', t.numero, 'bairro', t.bairro),
      jsonb_build_object('endereco', a->>'endereco', 'numero', a->>'numero', 'bairro', a->>'bairro'), public._fn_trilha_via());
  end loop;
end $$;
