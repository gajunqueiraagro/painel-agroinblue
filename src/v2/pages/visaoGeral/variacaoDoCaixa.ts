/**
 * UI-ATUALIZANDO-01 (Gabriel 27/11 11:16) — o detalhe do cartão "Caixa no fim do mês" ("+R$ 380K no mês").
 * O bug: a série do saldo (`useSaldoCaixaMensal`) traz NaN no mês SEM saldo gravado (por desenho: "NaN, não 0"), o `?? null` não pega
 * NaN e a conta virava "−null no mês" (Santa Rita, out/26: há saldo de set e não de out). A regra: só número FINITO é saldo; faltando
 * um dos dois, o detalhe é "—" e o porquê vai no ⓘ — nunca zero no lugar do ausente.
 */

/** NaN/±Infinity/undefined → null (o "—" da tela); o resto passa como está. */
export function saldoOuNulo(v: number | null | undefined): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

export interface VariacaoDoCaixa {
  /** "+R$ 380,0K no mês" · "−R$ 1,2M no ano" · "—" */
  detalhe: string;
  /** o porquê do "—" (no ⓘ); null quando há número */
  porque: string | null;
}

export function variacaoDoCaixa({ saldoInicial, saldoFinal, isPeriodo, rotuloInicio, rotuloFim, formatar }: {
  saldoInicial: number | null | undefined;
  saldoFinal: number | null | undefined;
  isPeriodo: boolean;
  /** o mês do saldo inicial e o do final, como a tela os escreve ("set/26", "out/26") */
  rotuloInicio: string;
  rotuloFim: string;
  formatar: (v: number) => string | null;
}): VariacaoDoCaixa {
  const ini = saldoOuNulo(saldoInicial);
  const fim = saldoOuNulo(saldoFinal);
  if (ini === null || fim === null) {
    const faltam = [ini === null ? rotuloInicio : null, fim === null ? rotuloFim : null].filter(Boolean).join(' e ');
    return {
      detalhe: '—',
      porque: `Sem o saldo de ${faltam} nas contas bancárias (Conciliação › Saldos por conta). A variação precisa do saldo do início e do fim; sem ele, nada é estimado.`,
    };
  }
  const dif = fim - ini;
  const texto = formatar(Math.abs(dif));
  if (texto === null) return { detalhe: '—', porque: 'A variação do caixa não pôde ser calculada.' };
  return { detalhe: `${dif >= 0 ? '+' : '−'}${texto} no ${isPeriodo ? 'ano' : 'mês'}`, porque: null };
}
