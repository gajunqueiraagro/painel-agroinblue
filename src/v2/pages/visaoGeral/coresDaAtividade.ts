/**
 * VG-AJUSTES-02 item 1 (Gabriel 07:49) — UMA cor por atividade na Visão geral inteira (fonte única): o donut do Caixa pintava pela ORDEM
 * das fatias (Pecuária azul, Silvicultura verde) e o bloco "Área no mês" pela atividade (Pecuária verde, Silvicultura azul). Agora os dois
 * leem daqui: Pecuária = verde (`success`), Agricultura/Lavoura = amarelo (`cta`), Silvicultura = azul (`primary`) — as do bloco Área, que
 * já eram as do mapa. Fatia que não é atividade (Outras receitas, subcentros) pega o resto da paleta, sem repetir estas.
 */
export interface CorDaFatia { stroke: string; bola: string }

export const COR_DA_ATIVIDADE: Readonly<Record<string, CorDaFatia>> = {
  'Pecuária': { stroke: 'stroke-success', bola: 'bg-success' },
  'Agricultura': { stroke: 'stroke-cta', bola: 'bg-cta' },
  'Lavoura': { stroke: 'stroke-cta', bola: 'bg-cta' },
  'Silvicultura': { stroke: 'stroke-primary', bola: 'bg-primary' },
};

/** A cor de cada fatia, na ordem: a da atividade quando o rótulo é uma; senão a próxima da paleta que ainda não foi usada. PURA. */
export function coresDasFatias(rotulos: readonly string[], paleta: readonly CorDaFatia[]): CorDaFatia[] {
  const usadas = new Set(rotulos.map((r) => COR_DA_ATIVIDADE[r]?.bola).filter((b): b is string => !!b));
  const livres = paleta.filter((c) => !usadas.has(c.bola));
  let i = 0;
  return rotulos.map((r) => COR_DA_ATIVIDADE[r] ?? livres[Math.min(i++, livres.length - 1)] ?? paleta[paleta.length - 1]);
}
