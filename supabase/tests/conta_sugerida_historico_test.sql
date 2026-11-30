-- NF-CARTAO-SUGERE-01 119350 — ensaio (rodado no proto 30/11: "OK 119350: 29 ms · fornecedor 3 contas · atividade 36 pares · outro cliente 42501").
-- Aplicar o arquivo da migration e depois, na MESMA transação, o bloco abaixo; termina em RAISE 'OK…' (nada fica).
do $$
declare c uuid; fav uuid; r jsonb; t0 timestamptz; ms numeric; ok boolean := false;
begin
  select id into c from clientes where nome = 'NJ Pecuária';
  select l.favorecido_id into fav from financeiro_lancamentos_v2 l join financeiro_contas_bancarias cb on cb.id = l.conta_bancaria_id
   where l.cliente_id = c and cb.tipo_conta = 'cartao' and l.favorecido_id is not null and l.cancelado is not true group by 1 order by count(*) desc limit 1;
  perform set_config('request.jwt.claims', '{"sub":"7bd0b6ad-2527-4be1-af58-f2cc0c0edd8e","role":"authenticated"}', true);
  execute 'set local role authenticated';
  t0 := clock_timestamp(); r := fn_conta_sugerida_historico(c, fav, 12); ms := extract(epoch from clock_timestamp() - t0) * 1000;
  perform set_config('request.jwt.claims', '{"sub":"9e07dfb1-27f1-4fd7-8f0e-605e4ed56e70","role":"authenticated"}', true);
  begin perform fn_conta_sugerida_historico(c, fav, 12); exception when sqlstate '42501' then ok := true; end;
  if not ok then raise exception 'FALHOU: outro cliente leu'; end if;
  raise exception 'OK 119350: % ms · fornecedor % contas · atividade % pares · outro cliente 42501 (nada fica)', round(ms), jsonb_array_length(r->'fornecedor'), jsonb_array_length(r->'atividade');
end $$;
