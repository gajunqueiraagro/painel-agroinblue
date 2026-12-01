/**
 * VG-SR-REBANHO-01 (Gabriel 30/11 13:55, Santa Rita) — o "mês completo" do GLOBAL no PC-100 e na Visão geral: toda fazenda pecuária ativa tem
 * o P1 fechado OU "não se aplica" no mês (a regra única do REBANHO-SEM-GADO-01, que o `get_status_pilares_ano` aplica: sem pasto, sem saldo e
 * sem movimento a fazenda não entra no fechamento). Sem total (nenhuma fazenda pecuária), completo.
 */
export function mesCompletoNoGlobal(fechadas: number, naoSeAplica: number, totalPecuarias: number): boolean {
  if (totalPecuarias <= 0) return true;
  return fechadas + naoSeAplica >= totalPecuarias;
}
