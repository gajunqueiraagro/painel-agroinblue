/**
 * CONC-EXATA-PROGRESSO-01 (Gabriel 02/12 11:44 "sim", mock v2 aprovado 11:25) — o COMPONENTE ÚNICO "Etapas": ✓ feito · a atual destacada ·
 * as que andam junto (sem destaque) · futuras cinza · uma frase por etapa · números REAIS (nada estimado). Reaproveitável em importar extrato,
 * ler fatura, fechamento do mês, cadastro de cliente novo. Aqui só o tipo e as regras puras; o desenho é `components/marca/Etapas.tsx`.
 */

export type EstadoDaEtapa = 'feito' | 'atual' | 'andando' | 'futuro';

export interface Etapa {
  chave: string;
  frase: string;
  /** o número da etapa, já em texto ("225 movimentos", "73/160"); vazio = nada à direita */
  valor: string;
  estado: EstadoDaEtapa;
  /** a barra embaixo da etapa (só na atual) */
  progresso?: { feitos: number; total: number };
}

/** A fração da barra, sempre entre 0 e 1 (total 0 = 0). */
export function fracaoDaBarra(p: { feitos: number; total: number }): number {
  if (!(p.total > 0)) return 0;
  return Math.min(1, Math.max(0, p.feitos / p.total));
}

const plural = (n: number, um: string, varios: string) => `${n.toLocaleString('pt-BR')} ${n === 1 ? um : varios}`;

/** O que o motor das exatas já sabe, com os números da mesa (os mesmos da tela). */
export interface EstadoDaBuscaDasExatas {
  movimentos: number;
  lancamentos: number;
  feitos: number;
  total: number;
  exatas: number;
  buscando: boolean;
  buscou: boolean;
}

/** As 5 etapas da busca das exatas (Chat 10:49): ler o extrato, os lançamentos do mês, comparar, pré-marcar, pronto. */
export function etapasDasExatas(e: EstadoDaBuscaDasExatas): Etapa[] {
  const terminou = e.buscou && !e.buscando && e.feitos >= e.total;
  const comparando = e.buscou && !terminou;
  return [
    { chave: 'extrato', frase: 'Lendo o extrato', valor: plural(e.movimentos, 'movimento', 'movimentos'), estado: 'feito' },
    { chave: 'lancamentos', frase: 'Buscando os lançamentos do mês', valor: plural(e.lancamentos, 'lançamento', 'lançamentos'), estado: 'feito' },
    { chave: 'comparar', frase: 'Comparando valor · data · favorecido', valor: `${e.feitos}/${e.total}`,
      estado: terminou ? 'feito' : comparando ? 'atual' : 'futuro', ...(comparando ? { progresso: { feitos: e.feitos, total: e.total } } : {}) },
    { chave: 'premarcar', frase: 'Pré-marcando as exatas',
      valor: terminou ? plural(e.exatas, 'exata', 'exatas') : comparando ? `${e.exatas} achadas até agora` : '',
      estado: terminou ? 'feito' : comparando ? 'andando' : 'futuro' },
    { chave: 'pronto', frase: 'Pronto',
      valor: terminou ? `${plural(e.exatas, 'exata', 'exatas')} · ${e.total - e.exatas} sem par` : '— exatas · — sem par',
      estado: terminou ? 'feito' : 'futuro' },
  ];
}
