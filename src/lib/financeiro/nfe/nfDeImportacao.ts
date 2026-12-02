/**
 * NOTA-ETAPA1-CANDIDATOS-01 (Gabriel 02/12 12:39, NJ › NF 86.106 Inpasa 49.830,60: a etapa 1 mostrava "20260402149830600" como NF e dizia
 * "a NF … continua anexada") — o `numero_documento` que a IMPORTAÇÃO do banco gravou (o identificador do OFX: AAAAMMDD da data do
 * movimento + 1 dígito + o valor × 1000) NÃO é nota fiscal. Medido no proto 02/12: 1.336 lançamentos assim (2 clientes, origem ofx/extrato,
 * nenhum com documento anexado). A regra é UMA (esta, pura): quem lê o lançamento para a nota trata esse número como vazio.
 */

const soDigitos = (t: string) => t.replace(/\D/g, '');

/** O número é o identificador da importação: só dígitos, começa pela data (uma das datas do lançamento) e termina no valor × 1000. */
export function ehNumeroDeImportacao(numero: string | null | undefined, datas: readonly (string | null | undefined)[], valorCent: number): boolean {
  const t = (numero ?? '').trim();
  if (!t || soDigitos(t) !== t || t.length < 11) return false;
  const m = /^(\d{8})\d(\d+)$/.exec(t);
  if (!m) return false;
  const doValor = String(Math.round(Math.abs(valorCent)) * 10);
  if (m[2] !== doValor) return false;
  return datas.some((d) => !!d && soDigitos(d.slice(0, 10)) === m[1]);
}

/** O número de NF do lançamento para a tela da nota: o da importação vira `null` (nunca é mostrado nem comparado como nota). */
export function numeroDeNotaDoLancamento(numero: string | null, datas: readonly (string | null | undefined)[], valorCent: number): string | null {
  return ehNumeroDeImportacao(numero, datas, valorCent) ? null : numero;
}
