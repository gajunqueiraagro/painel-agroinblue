-- FIN-PRONTO-PAGAR-03 (lote 117660) — teste vivo: roda como postgres DEPOIS do lote; termina em RAISE 'OK…' (nada fica).
do $$
begin
  if to_regprocedure('public._fn_tem_guia(uuid)') is null then raise exception 'falta _fn_tem_guia'; end if;
  -- G3: o pedido pelo cadastro
  if public._fn_documento_pedido('Fornecedores Diversos', null) <> 'comprovante' then raise exception 'G3: sem documento deveria pedir comprovante'; end if;
  if public._fn_documento_pedido('Fornecedores Diversos', '') <> 'comprovante' then raise exception 'G3: vazio'; end if;
  if public._fn_documento_pedido('X', '12.345.678/0001-90') <> 'nota' then raise exception 'G3: CNPJ pede nota'; end if;
  if public._fn_documento_pedido('X', '123.456.789-01') <> 'recibo' then raise exception 'G3: CPF pede recibo'; end if;
  if public._fn_documento_pedido('Salários e Encargos Pecuária', null) <> 'holerite' then raise exception 'subcentro antes do cadastro'; end if;
  -- o documento: sem lançamento (id inexistente) nada é guia e nada se anexa
  if public._fn_tem_guia('00000000-0000-0000-0000-000000000000') then raise exception 'guia fantasma'; end if;
  if public._fn_pronto_documento('00000000-0000-0000-0000-000000000000', 'comprovante') <> 'falta_nota_ou_recibo' then raise exception 'G3: falta_nota_ou_recibo'; end if;
  if public._fn_pronto_final('falta_chave', '00000000-0000-0000-0000-000000000000', 'X', null) <> 'falta_chave+falta_nota_ou_recibo' then
    raise exception 'G3 no final: %', public._fn_pronto_final('falta_chave', '00000000-0000-0000-0000-000000000000', 'X', null);
  end if;
  raise exception 'OK FIN-PRONTO-PAGAR-03: G3 (comprovante = nota ou recibo; CNPJ nota; CPF recibo) · _fn_tem_guia · final composto (nada ficou)';
end $$;
