/**
 * RECORRENCIA-MODAL-02 (mock v1 aprovado, Gabriel 03/12 06:45, D1–D5) — a VIGÊNCIA da regra em pedaços puros: os atalhos (Este ano · Até o
 * fim da safra · 12 meses · Sem fim · Escolher), os meses da RÉGUA (competência · vencimento · valor) e a FRASE. Nenhuma regra nova: o
 * vencimento de cada mês é o de `primeiroVencimentoDe` aplicado mês a mês (o mesmo aparo de fim de mês), como a `fn_recorrencia_gerar`.
 * "Sem fim" (lote 114660): a marca `sem_fim` + o HORIZONTE gravado em `data_fim` = o último dia de daqui a 11 meses (12 meses contando o
 * atual), que o gerador faz andar.
 */
import { primeiroVencimentoDe, type MesDoFato } from '@/hooks/useRecorrencias';

export type AtalhoDaVigencia = 'este_ano' | 'fim_da_safra' | 'doze_meses' | 'sem_fim' | 'escolher';
export const ATALHOS_DA_VIGENCIA: readonly { valor: AtalhoDaVigencia; rotulo: string }[] = [
  { valor: 'este_ano', rotulo: 'Este ano' }, { valor: 'fim_da_safra', rotulo: 'Até o fim da safra' }, { valor: 'doze_meses', rotulo: '12 meses' },
  { valor: 'sem_fim', rotulo: 'Sem fim' }, { valor: 'escolher', rotulo: 'Escolher' },
];

const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const ym = (iso: string) => { const [a, m] = iso.slice(0, 7).split('-').map(Number); return { a, m }; };
const primeiroDia = (a: number, m: number) => `${a}-${String(m).padStart(2, '0')}-01`;
const ultimoDia = (a: number, m: number) => `${a}-${String(m).padStart(2, '0')}-${String(new Date(Date.UTC(a, m, 0)).getUTCDate()).padStart(2, '0')}`;
const somaMeses = (a: number, m: number, n: number) => { const t = a * 12 + (m - 1) + n; return { a: Math.floor(t / 12), m: (t % 12) + 1 }; };
export const rotuloDoMes = (iso: string) => { const { a, m } = ym(iso); return `${MES[m - 1]}/${a}`; };
const dataBr = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

/** o que cada atalho põe no Início e no Fim (o Início que já existe fica; sem ele, o mês de hoje) */
export function aplicarAtalho(atalho: AtalhoDaVigencia, ctx: { inicio: string; hoje: string; fimDaSafra: string | null }):
  { inicio: string; fim: string; semFim: boolean } | null {
  const base = ctx.inicio || primeiroDia(ym(ctx.hoje).a, ym(ctx.hoje).m);
  const { a, m } = ym(base);
  if (atalho === 'este_ano') return { inicio: base, fim: ultimoDia(a, 12), semFim: false };
  if (atalho === 'doze_meses') { const f = somaMeses(a, m, 11); return { inicio: base, fim: ultimoDia(f.a, f.m), semFim: false }; }
  if (atalho === 'sem_fim') { const h = somaMeses(ym(ctx.hoje).a, ym(ctx.hoje).m, 11); return { inicio: base, fim: ultimoDia(h.a, h.m), semFim: true }; }
  if (atalho === 'fim_da_safra') { if (!ctx.fimDaSafra) return null; const f = ym(ctx.fimDaSafra); return { inicio: base, fim: ultimoDia(f.a, f.m), semFim: false }; }
  return null;
}

/** o atalho que descreve um Início/Fim já escolhidos (a edição abre no certo; à mão = "Escolher") */
export function atalhoDe(inicio: string, fim: string, semFim: boolean, fimDaSafra: string | null): AtalhoDaVigencia {
  if (semFim) return 'sem_fim';
  if (!inicio || !fim) return 'escolher';
  const i = ym(inicio); const f = ym(fim);
  if (f.a === i.a && f.m === 12) return 'este_ano';
  const d = somaMeses(i.a, i.m, 11);
  if (d.a === f.a && d.m === f.m) return 'doze_meses';
  if (fimDaSafra && ym(fimDaSafra).a === f.a && ym(fimDaSafra).m === f.m) return 'fim_da_safra';
  return 'escolher';
}

export interface MesDaRegua { competencia: string; vencimento: string; rotulo: string }
/** os meses da vigência (competência jan..fim), cada um com o vencimento pela mesma conta do primeiro */
export function mesesDaVigencia(inicio: string, fim: string, dia: number, mesDoFato: MesDoFato): MesDaRegua[] {
  if (!inicio || !fim || fim.slice(0, 7) < inicio.slice(0, 7)) return [];
  const i = ym(inicio); const f = ym(fim);
  const n = (f.a * 12 + f.m) - (i.a * 12 + i.m) + 1;
  return Array.from({ length: Math.min(n, 120) }, (_, k) => {
    const c = somaMeses(i.a, i.m, k); const comp = primeiroDia(c.a, c.m);
    return { competencia: comp, vencimento: primeiroVencimentoDe(comp, dia, mesDoFato), rotulo: MES[c.m - 1] };
  });
}

/** a FRASE do mock: "Gera 12 previstos mensais · competência jan a dez/2027 · vencem dia 10 do mês seguinte (1º 10/02/2027, último …) · total" */
export function fraseDaVigencia(meses: readonly MesDaRegua[], dia: number, mesDoFato: MesDoFato, valor: number, semFim: boolean): string | null {
  if (meses.length === 0) return null;
  const p = meses[0]; const u = meses[meses.length - 1];
  const quando = mesDoFato === 'anterior' ? 'do mês seguinte' : 'do próprio mês';
  const total = (valor * meses.length).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const comp = `${rotuloDoMes(p.competencia).split('/')[0]}${p.competencia.slice(0, 4) === u.competencia.slice(0, 4) ? '' : `/${p.competencia.slice(0, 4)}`} a ${rotuloDoMes(u.competencia)}`;
  return `Gera ${meses.length} ${meses.length === 1 ? 'previsto mensal' : 'previstos mensais'}${semFim ? ' (sem fim: anda 12 meses à frente)' : ''} · competência ${comp} · vencem dia ${dia} ${quando} (1º ${dataBr(p.vencimento)}, último ${dataBr(u.vencimento)}) · total ${total}`;
}

/** as opções do seletor de mês (Início/Fim): 24 meses antes de hoje a 36 depois, e o já escolhido */
export function opcoesDeMes(hoje: string, escolhidos: readonly string[], fim: boolean): { value: string; label: string }[] {
  const h = ym(hoje); const set = new Map<string, string>();
  for (let k = -24; k <= 36; k++) { const c = somaMeses(h.a, h.m, k); const v = fim ? ultimoDia(c.a, c.m) : primeiroDia(c.a, c.m); set.set(v, `${MES[c.m - 1]}/${c.a}`); }
  for (const e of escolhidos) if (e) { const { a, m } = ym(e); set.set(e, `${MES[m - 1]}/${a}`); }
  return [...set].sort(([x], [y]) => (x < y ? -1 : 1)).map(([value, label]) => ({ value, label }));
}
