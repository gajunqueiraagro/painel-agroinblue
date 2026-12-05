-- PATR-BEM-MODAL-02 (Chat 14:08): o bloco SEGURO do modal do bem LÊ da aba Seguros (dono único) e mostra seguradora · apólice/endosso ·
-- vigência · PRÊMIO. A ficha do bem (`fn_patrimonio_bem_seguros`, S1 118070, sem chamador na tela até aqui) não devolvia o endosso nem o
-- prêmio: entram os dois. Só leitura; ACL e SECURITY intactos pelo REPLACE. Patch guardado pelo md5 vivo (5a8f883e…) e pela âncora única.
SET LOCAL lock_timeout = '2s';

DO $do$
DECLARE d text; n text;
  ANTES constant text := '5a8f883eb8e7831a101d7590e1bb561c';
BEGIN
  d := pg_get_functiondef('public.fn_patrimonio_bem_seguros(uuid, date)'::regprocedure);
  IF md5(d) <> ANTES THEN RAISE EXCEPTION 'a ficha do bem mudou desde a leitura (md5 %): nada aplicado', md5(d); END IF;
  n := replace(d, $a$'apolice', s.apolice,$a$, $b$'apolice', s.apolice, 'endosso', s.endosso, 'premio', s.premio,$b$);
  IF n = d THEN RAISE EXCEPTION 'ficha do bem: âncora não achada (nada aplicado)'; END IF;
  EXECUTE n;
END $do$;
