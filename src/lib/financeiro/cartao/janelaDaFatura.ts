/**
 * CARTAO-FATURA-03 (Chat 30/11 07:47; FASE 0: a prévia da fatura Ourocard 10/2026 da NJ dizia "41 lançar" quando 49 de 51 compras JÁ
 * estavam no cartão) — o que a prévia COMPARA com a fatura. Antes: TODOS os lançamentos do cliente (todas as contas) com vencimento na
 * janela, cortados em 1000 SEM ORDEM — a NJ tem 1.759 nessa janela e a leitura sumia com os pares certos. Agora, SEM TETO e na mesma ordem
 * sempre: (a) os lançamentos dos CARTÕES do cliente na janela; (b) das OUTRAS contas, só os de MESMO VALOR de alguma linha da fatura (o
 * "lançado em outra conta = mover"). Cada consulta é paginada até o fim (o PostgREST devolve no máximo 1000 por pedido).
 */
export const PAGINA = 1000;

/** o construtor de consulta que a leitura usa (o supabase-js; injetável no teste) */
export interface ConsultaDaJanela {
  select(c: string): ConsultaDaJanela; eq(c: string, v: unknown): ConsultaDaJanela; in(c: string, v: readonly unknown[]): ConsultaDaJanela;
  gte(c: string, v: string): ConsultaDaJanela; lte(c: string, v: string): ConsultaDaJanela; order(c: string): ConsultaDaJanela;
  range(de: number, ate: number): PromiseLike<{ data: unknown[] | null; error: unknown }>;
}
export type Banco = { from(t: string): ConsultaDaJanela };

/** os valores (em reais, 2 casas) das linhas da fatura — o filtro das outras contas */
export const valoresDaFatura = (centavos: readonly number[]): string[] =>
  [...new Set(centavos.filter((c) => c !== 0).map((c) => (Math.abs(c) / 100).toFixed(2)))].sort();

async function todas(montar: () => ConsultaDaJanela): Promise<unknown[]> {
  const out: unknown[] = [];
  for (let de = 0; ; de += PAGINA) {
    const r = await montar().range(de, de + PAGINA - 1);
    if (r.error) throw r.error;
    const d = r.data ?? [];
    out.push(...d);
    if (d.length < PAGINA) return out;
  }
}
const idDe = (r: unknown): string | null => (typeof r === 'object' && r !== null && 'id' in r && typeof r.id === 'string' ? r.id : null);

/** Os lançamentos que a prévia compara: os dos cartões + os de mesmo valor nas outras contas; sem repetir, na ordem do id. */
export async function lerJanelaDaFatura(db: Banco, o: { clienteId: string; colunas: string; de: string; ate: string; valores: readonly string[] }): Promise<unknown[]> {
  const cartoes = (await todas(() => db.from('financeiro_contas_bancarias').select('id').eq('cliente_id', o.clienteId).eq('tipo_conta', 'cartao').order('id')))
    .map(idDe).filter((x): x is string => !!x);
  const janela = () => db.from('financeiro_lancamentos_v2').select(o.colunas).eq('cliente_id', o.clienteId).eq('cancelado', false)
    .gte('data_vencimento', o.de).lte('data_vencimento', o.ate);
  const [doCartao, mesmoValor] = await Promise.all([
    cartoes.length ? todas(() => janela().in('conta_bancaria_id', cartoes).order('id')) : Promise.resolve([]),
    o.valores.length ? todas(() => janela().in('valor', o.valores).order('id')) : Promise.resolve([]),
  ]);
  const vistos = new Set<string>();
  const out: unknown[] = [];
  for (const r of [...doCartao, ...mesmoValor]) {
    const id = idDe(r);
    if (!id || vistos.has(id)) continue;
    vistos.add(id); out.push(r);
  }
  return out.sort((a, b) => (idDe(a) ?? '').localeCompare(idDe(b) ?? ''));
}
