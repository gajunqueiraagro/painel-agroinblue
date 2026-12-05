-- CADASTROS-PADRAO-01 · MUNICIPIO PROFISSIONAL (Gabriel 15:23; Chat 15:26 e 18:30): o município do produtor é o da TABELA OFICIAL DO IBGE
-- (public.municipios_ibge, 5.571, já no banco desde o FISCAL F-B) — o código de 7 dígitos que a NFS-e, o LCDPR e a TecnoSpeed usam.
-- A tela escolhe UF -> Município da tabela (grava o NOME oficial + a UF pelo Gravar de sempre); este gatilho liga o CÓDIGO pelo nome + UF.
--   · nome + UF casam (sem acento, sem maiúscula: _fn_normalizar_texto) = o código; não casam = código NULO (fica para conferir, nunca chute);
--   · o código escolhido direto (fn_fiscal_titular_endereco_gravar, do LCDPR) traz o nome e a UF oficiais junto — um endereço, um código.
-- ⚠ Nenhum dado de cliente é tocado: o gatilho só age quando município/UF/código MUDAM. Os 3 endereços já gravados se ligam num lote à parte,
--   com prévia (os que não baterem viram lista). O nome digitado NÃO é reescrito (só o código entra).
-- ⚠ Gatilho que chama função interna = SECURITY DEFINER (a _fn_normalizar_texto não é aberta a authenticated); nasce fechada (REVOKE).
SET LOCAL lock_timeout = '2s';

CREATE OR REPLACE FUNCTION public._fn_titular_municipio_ibge()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  m public.municipios_ibge;
  v_codigo_escolhido boolean;
begin
  v_codigo_escolhido := new.cod_municipio_ibge is not null and (
       (tg_op = 'INSERT' and new.municipio is null)
    or (tg_op = 'UPDATE' and new.cod_municipio_ibge is distinct from old.cod_municipio_ibge
        and new.municipio is not distinct from old.municipio and new.uf is not distinct from old.uf));
  if v_codigo_escolhido then
    select * into m from public.municipios_ibge where cod_ibge = new.cod_municipio_ibge;
    new.municipio := m.nome;
    new.uf := m.uf;
    return new;
  end if;
  if tg_op = 'INSERT' or new.municipio is distinct from old.municipio or new.uf is distinct from old.uf then
    if new.municipio is null or new.uf is null then
      new.cod_municipio_ibge := null;
      return new;
    end if;
    select * into m from public.municipios_ibge
     where uf = upper(btrim(new.uf)) and public._fn_normalizar_texto(nome) = public._fn_normalizar_texto(new.municipio);
    new.cod_municipio_ibge := m.cod_ibge;
  end if;
  return new;
end
$function$;
REVOKE ALL ON FUNCTION public._fn_titular_municipio_ibge() FROM PUBLIC, anon, authenticated;
COMMENT ON FUNCTION public._fn_titular_municipio_ibge() IS
  'CADASTROS-PADRAO-01: liga fiscal_titulares.cod_municipio_ibge pelo nome + UF (tabela IBGE); não casou = nulo (conferir). Código escolhido direto traz nome e UF oficiais.';

CREATE TRIGGER trg_titular_municipio_ibge
  BEFORE INSERT OR UPDATE OF municipio, uf, cod_municipio_ibge ON public.fiscal_titulares
  FOR EACH ROW EXECUTE FUNCTION public._fn_titular_municipio_ibge();
