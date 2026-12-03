/**
 * FOLHA-01-BASE · peça 4 "HOLERITE MANDA" (lote 119600) — o recibo do contador que JÁ ESTÁ ANEXADO nos salários do mês e nunca foi lido
 * (caso NJ: o MESMO PDF inteiro anexado à mão em vários lançamentos, todos previstos). Daqui sai a oferta "Aplicar o recibo já anexado":
 * o arquivo é o anexo PDF de espécie recibo que mais lançamentos SEM recibo da folha compartilham (pela url). Nada se lê aqui: só se escolhe.
 */
export interface AnexoDoLancamento { lancamento_id: string; url: string | null; nome: string | null; tipo: string | null; especie: string | null }
export interface ReciboAnexado { url: string; nome: string; lancamentos: string[] }

const ehPdf = (a: AnexoDoLancamento) => (a.tipo ?? '').includes('pdf') || /\.pdf$/i.test(a.nome ?? '');

/** o anexo que os lançamentos sem recibo compartilham; empate = o de mais lançamentos e, depois, o nome; nenhum = null */
export function reciboAnexadoDoMes(anexos: readonly AnexoDoLancamento[], semRecibo: ReadonlySet<string>): ReciboAnexado | null {
  const porUrl = new Map<string, { nome: string; lanc: Set<string> }>();
  for (const a of anexos) {
    if (!a.url || a.especie !== 'recibo' || !ehPdf(a) || !semRecibo.has(a.lancamento_id)) continue;
    const g = porUrl.get(a.url) ?? { nome: a.nome ?? 'recibo.pdf', lanc: new Set<string>() };
    g.lanc.add(a.lancamento_id);
    porUrl.set(a.url, g);
  }
  const melhor = [...porUrl.entries()].sort((x, y) => y[1].lanc.size - x[1].lanc.size || x[1].nome.localeCompare(y[1].nome))[0];
  return melhor ? { url: melhor[0], nome: melhor[1].nome, lancamentos: [...melhor[1].lanc].sort() } : null;
}
