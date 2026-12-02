/**
 * OC-LISTA-LAYOUT-01 (Chat 19:42: "nada de id na tela") — o número humano da OC, como a tela o escreve: 4 algarismos ("0063"; acima de
 * 9999, todos). Sem número (OC criada antes do lote 115660 chegar à tela, ou leitura sem a coluna) = "—", nunca o id.
 */
export function numeroDaOC(numero: number | null | undefined): string {
  if (numero == null || !Number.isFinite(numero) || numero <= 0) return '—';
  return String(Math.trunc(numero)).padStart(4, '0');
}
