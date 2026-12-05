-- OF-TERMO-V3 (Chat 05/12 11:48, Gabriel abriu o link real da Santa Rita: o texto v2 saía com RESTOS DE MODELO) — a VERSÃO 3 do texto do termo
-- da TecnoSpeed (openfinance_termo_tecnospeed_versoes), nascida da versão 2 por 7 trocas, cada uma com âncora que casa UMA vez (diverge = para):
--   1. item 1: ", neste ato representado por {{representante}}." → "{{representacao}}." (o código preenche SÓ na PJ, com o nome e o cargo
--      do representante; na PF fica vazio — nunca mais "não se aplica (pessoa física)")
--   2. item 4: "[5] dias úteis" → "5 (cinco) dias úteis"
--   3. item 4: sai o parágrafo "Opcional (preencher só se aplicável) … ☐ Sim ☐ Não"
--   4. assinatura: "AGROinBLUE: [nome do representante]" → "AGROinBLUE: Gabriel F. de Rezende Junqueira — CNPJ 34.053.649/0001-92" (Gabriel 11:47)
--   5. sai a linha "Modelo de referência: não substitui a revisão de um advogado."
--   6. item 7: a cópia do termo não depende de e-mail (o envio por e-mail está desligado e o titular pode não ter e-mail)
--   7. assinatura do Cliente: "**Cliente:** {{assinante_nome}} — CPF/CNPJ {{assinante_documento}}" → "**Cliente:** {{assinatura_cliente}}" (o código
--      preenche: PF "Nome — CPF ***"; PJ "Razão social — CNPJ …, representada por Nome (CPF ***)"; nunca mais "CPF do representante, conferido no aceite")
--   (o item 6 passa a mostrar "código · nome do banco" pelo bancos_referencia — é código, não texto)
-- Guardado pelo md5 da versão 2 (a aplicada em 04/12, 5b649fb1…). O texto da v3 não pode ter "[", "]", "☐", "não se aplica", "conferido no aceite"
-- nem "preencher" (confere aqui
-- também; a trava do texto PREENCHIDO está no código: restosDoModelo). Os termos já preparados seguem com a versão com que nasceram; o preparar
-- novo pega a 3. Sem dado de cliente.
set lock_timeout = '2s';

do $$
declare
  v2 text; v3 text;
  trocas constant text[][] := array[
    array[', neste ato representado por {{representante}}.', '{{representacao}}.'],
    array['em até [5] dias úteis.', 'em até 5 (cinco) dias úteis.'],
    array[E'**Opcional (preencher só se aplicável):** o Cliente autoriza [nome do responsável na AGROinBLUE] a confirmar o consentimento em seu nome, usando o acesso que o próprio Cliente lhe concedeu. ☐ Sim ☐ Não\n\n', ''],
    array['**AGROinBLUE:** [nome do representante]', '**AGROinBLUE:** Gabriel F. de Rezende Junqueira — CNPJ 34.053.649/0001-92'],
    array[E'\n\n*Modelo de referência: não substitui a revisão de um advogado.*', ''],
    array['O Cliente declara que o e-mail informado no seu cadastro é de uso próprio. Após o aceite, recebe por e-mail uma cópia do Termo assinado, que também fica guardada nos documentos do Cliente no sistema.',
          'Após o aceite, o Cliente recebe uma cópia do Termo assinado (por e-mail, quando houver e-mail cadastrado, ou pelo mesmo canal do link), que também fica guardada nos documentos do Cliente no sistema.'],
    array['**Cliente:** {{assinante_nome}} — CPF/CNPJ {{assinante_documento}}', '**Cliente:** {{assinatura_cliente}}']
  ];
  i int; n int;
begin
  if exists (select 1 from public.openfinance_termo_tecnospeed_versoes where versao = 3) then raise exception 'OF-TERMO-V3: a versão 3 já existe: refazer.'; end if;
  select texto into v2 from public.openfinance_termo_tecnospeed_versoes where versao = 2;
  if md5(v2) is distinct from '5b649fb18c26c19406bcfe34a70bb906' then raise exception 'OF-TERMO-V3: a versão 2 não é a lida (md5 %): refazer.', md5(v2); end if;
  v3 := v2;
  for i in 1 .. array_length(trocas, 1) loop
    n := (length(v3) - length(replace(v3, trocas[i][1], ''))) / length(trocas[i][1]);
    if n <> 1 then raise exception 'OF-TERMO-V3: a troca % casa % vezes (esperado 1): refazer.', i, n; end if;
    v3 := replace(v3, trocas[i][1], trocas[i][2]);
  end loop;
  if v3 ~ '[\[\]☐]' or v3 ~* '(não se aplica|conferid[oa] no aceite|preencher)' then raise exception 'OF-TERMO-V3: sobrou resto de modelo na versão 3: refazer.'; end if;
  insert into public.openfinance_termo_tecnospeed_versoes (versao, texto, texto_md5, fonte)
  values (3, v3, md5(v3), 'OF-TERMO-V3 (Chat 05/12 11:48; assinatura confirmada pelo Gabriel 11:47): versão 2 sem restos de modelo');
end $$;
