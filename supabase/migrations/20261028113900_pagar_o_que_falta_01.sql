-- PAGAR-O-QUE-FALTA-01 (Gabriel 05/12 07:59; mock v1 aprovado com D1–D5) — o filtro "Falta para pagar" (D2) e o detalhe do card Faltando (D5)
-- na lista de Lançamentos, pela MESMA regra que já pinta a bolinha e conta "Documentos prontos" (`_fn_pronto_final`: o meio pela forma + o
-- documento pela conta). Nada de regra nova: só se LÊ o código que a grade já calcula.
--   P1 `pronto_pagar` aceita também: falta_boleto · falta_documento (NF, recibo, holerite, guia, NF ou guia, NF ou recibo) · falta_chave ·
--      falta_dados (bancários) · falta_forma (sem forma ou forma sem regra).
--   P2 com o filtro "falta documento" o código da grade vem COMPLETO (`p_completo` = (v_pp = 'falta_documento')): sem ele, com o meio
--      faltando, o documento só entra na linha devolvida (depois da página) e o filtro não acharia a NF que falta junto do boleto/chave.
--      Só nesse filtro: completo SEMPRE custa +580 ms em toda carga (NJ, ano 2026: 665 → 1.240 ms, medido); assim fica igual a hoje.
--      A linha devolvida não muda.
--   P3 os 4 recortes por `pronto_pagar` (grade, sem caixa, uso dos filtros e os totais) com os valores novos.
--   P4 o resumo `pronto_pagar` ganha `faltas` {boleto, chave, dados, forma}: quantos dos que faltam pedem cada coisa. O DOCUMENTO não entra
--      (contá-lo exige completar o código: os mesmos +580 ms); o número de "falta NF" é o total do filtro `falta_documento`.
-- PATCH GUARDADO POR MD5 (corpo de 40 KB; nada redigitado): cada âncora casa o número de vezes esperado, senão aborta sem gravar.
do $patch$
declare
  d text; n int;
  f_velho constant text := $f$(v_pp = 'todos' or coalesce(case when v_pp = 'faltando' then m.pp_codigo like 'falta%' else m.pp_codigo not like 'falta%' and m.pp_codigo <> 'previsao' end, false))$f$;
  f_novo constant text := $f$(v_pp = 'todos' or coalesce(case v_pp when 'faltando' then m.pp_codigo like 'falta%' when 'prontos' then m.pp_codigo not like 'falta%' and m.pp_codigo <> 'previsao'
         when 'falta_boleto' then m.pp_codigo ~ '(^|\+)falta_boleto($|\+)'
         when 'falta_documento' then m.pp_codigo ~ '(^|\+)falta_(nota|recibo|holerite|guia|nota_ou_guia|nota_ou_recibo)($|\+)'
         when 'falta_chave' then m.pp_codigo ~ '(^|\+)falta_chave($|\+)'
         when 'falta_dados' then m.pp_codigo ~ '(^|\+)falta_dados_bancarios($|\+)'
         when 'falta_forma' then m.pp_codigo ~ '(^|\+)falta_(forma|outro)($|\+)' end, false))$f$;
  r_velho constant text := $r$'previsao_valor', round(coalesce(sum(abs(m.valor)) filter (where m.pp_codigo = 'previsao'), 0), 2))$r$;
  r_novo constant text := $r$'previsao_valor', round(coalesce(sum(abs(m.valor)) filter (where m.pp_codigo = 'previsao'), 0), 2),
        'faltas', jsonb_build_object(
          'boleto',    count(*) filter (where m.pp_codigo ~ '(^|\+)falta_boleto($|\+)'),
          'chave',     count(*) filter (where m.pp_codigo ~ '(^|\+)falta_chave($|\+)'),
          'dados',     count(*) filter (where m.pp_codigo ~ '(^|\+)falta_dados_bancarios($|\+)'),
          'forma',     count(*) filter (where m.pp_codigo ~ '(^|\+)falta_(forma|outro)($|\+)')))$r$;
begin
  d := pg_get_functiondef('public.fn_fin_v2_lista_pagina'::regproc);
  if md5(d) <> '49e673856cf84cac10617b8137019e03' then
    raise exception 'fn_fin_v2_lista_pagina mudou (md5 %): refazer o patch', md5(d);
  end if;
  -- P1 os valores aceitos
  n := (length(d) - length(replace(d, $v$if v_pp not in ('todos', 'prontos', 'faltando') then$v$, ''))) / length($v$if v_pp not in ('todos', 'prontos', 'faltando') then$v$);
  if n <> 1 then raise exception 'P1 casou % vezes', n; end if;
  d := replace(d, $v$if v_pp not in ('todos', 'prontos', 'faltando') then$v$,
    $v$if v_pp not in ('todos', 'prontos', 'faltando', 'falta_boleto', 'falta_documento', 'falta_chave', 'falta_dados', 'falta_forma') then$v$);
  -- P2 o código da grade completo (o documento junto do meio que falta)
  n := (length(d) - length(replace(d, 'ppf.cpf_cnpj, false)', ''))) / length('ppf.cpf_cnpj, false)');
  if n <> 1 then raise exception 'P2 casou % vezes', n; end if;
  d := replace(d, 'ppf.cpf_cnpj, false)', 'ppf.cpf_cnpj, (v_pp = ''falta_documento''))');
  -- P3 os 4 recortes
  n := (length(d) - length(replace(d, f_velho, ''))) / length(f_velho);
  if n <> 4 then raise exception 'P3 casou % vezes (esperado 4)', n; end if;
  d := replace(d, f_velho, f_novo);
  -- P4 o detalhe do card Faltando
  n := (length(d) - length(replace(d, r_velho, ''))) / length(r_velho);
  if n <> 1 then raise exception 'P4 casou % vezes', n; end if;
  d := replace(d, r_velho, r_novo);
  execute d;
end $patch$;
