/**
 * MOBILE-01 · 1ª entrega (o DONO) — mock aprovado 29/11 (`ui-validar/mobile-01/mock-mobile-v1.html`; D1 PWA, D2 dono → campeiro → consultor,
 * D3 offline na 2ª). O celular é o MESMO sistema em versão de bolso: mesma conta, mesmas permissões, as MESMAS fontes do computador.
 * Aqui só o que é regra pura: quem vê o bolso, os pedidos à lista de lançamentos (o banco filtra, conta e soma) e as frases.
 */
import { filtrosDaPaginaV2, lerPaginaV2, ordemDaPaginaV2, type FiltrosDaTelaV2, type PaginaDaListaV2 } from '@/lib/financeiro/listaPaginaV2';
import type { LancamentoV2 } from '@/hooks/useFinanceiroV2';
import type { LinhaVG, TelaVG } from '@/lib/financeiro/visaoGeral';

/** Abaixo disto a Visão geral do dono vira o Início do bolso (o `md` do Tailwind: a barra do celular já some a partir dele). */
export const LARGURA_DO_BOLSO = 768;

/** D2: a 1ª entrega é a do DONO (proprietário, gestor do cliente) — e o consultor, que entra no cliente como o dono o vê. */
export function vaiProBolso(perfil: string | null | undefined, isAdmin: boolean): boolean {
  return isAdmin || perfil === 'proprietario' || perfil === 'gestor_cliente';
}

export type AbaDoBolso = 'inicio' | 'aprovar' | 'vencimentos' | 'resumo';

/* ── datas (texto aaaa-mm-dd, sem fuso) ─────────────────────────────────────────────── */
export function somarDias(iso: string, n: number): string {
  const d = new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)) + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export const dataBr = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

/* ── a lista de lançamentos: o MESMO pedido da tela de Lançamentos (fn_fin_v2_lista_pagina) ─────── */
/** Os status ainda não pagos — os mesmos chips iniciais do Financeiro e da CPR. */
export const STATUS_EM_ABERTO: readonly string[] = ['previsto', 'programado', 'agendado'];
export const SAIDAS = '2-Saídas';
export const ENTRADAS = '1-Entradas';

const FILTROS_VAZIOS: FiltrosDaTelaV2 = {
  fazendaId: '', anos: [], meses: [], dimensao: 'vencimento', tipoOperacao: '', status: [], contaOrigem: '', contaDestino: '',
  macro: '', grupo: '', centro: '', subcentro: '', safra: '', cultura: '', atividade: '', produto: '', documento: '', fornecedor: '',
  modoSemCaixa: 'ocultar',
};

/** O pedido de uma página por VENCIMENTO, em aberto, num tipo (ou nos dois), entre duas datas (inclusivas). */
export function pedidoPorVencimento(de: string, ate: string, tipo: string | null, porPagina: number) {
  return {
    p_filtros: filtrosDaPaginaV2({ ...FILTROS_VAZIOS, tipoOperacao: tipo ?? '', status: STATUS_EM_ABERTO, periodo: { de, ate } }),
    p_ordem: ordemDaPaginaV2('venc', 'asc', 'centro'),
    p_pagina: 0,
    p_por_pagina: porPagina,
  };
}

export interface SomaDoBolso { valor: number; n: number }
export interface SemanaDoBolso {
  pagar: SomaDoBolso;
  receber: SomaDoBolso;
  vencidos: SomaDoBolso & { maisAntigo: string | null };
}

/** As três respostas da lista → os números do Início. Resposta torta = nulo (a tela diz "—", nunca zero inventado). */
export function semanaDasPaginas(pagar: unknown, receber: unknown, vencidos: unknown): SemanaDoBolso | null {
  const p = lerPaginaV2(pagar); const r = lerPaginaV2(receber); const v = lerPaginaV2(vencidos);
  if (!p || !r || !v) return null;
  return {
    pagar: { valor: Math.abs(p.totais.saidas), n: p.total },
    receber: { valor: Math.abs(r.totais.entradas), n: r.total },
    vencidos: { valor: Math.abs(v.totais.saidas), n: v.total, maisAntigo: v.linhas[0]?.data_vencimento ?? null },
  };
}

/** A lista dos Vencimentos: por dia de vencimento, o dia em ordem. */
export interface DiaDeVencimento { data: string; linhas: LancamentoV2[]; pagar: number; receber: number }
export function vencimentosPorDia(pagina: PaginaDaListaV2): DiaDeVencimento[] {
  const dias = new Map<string, DiaDeVencimento>();
  for (const l of pagina.linhas) {
    const data = l.data_vencimento ?? '';
    if (!data) continue;
    const d = dias.get(data) ?? { data, linhas: [], pagar: 0, receber: 0 };
    d.linhas.push(l);
    if (l.tipo_operacao === SAIDAS) d.pagar += Math.abs(l.valor); else if (l.tipo_operacao === ENTRADAS) d.receber += Math.abs(l.valor);
    dias.set(data, d);
  }
  return [...dias.values()].sort((a, b) => a.data.localeCompare(b.data));
}

/* ── o Resumo do mês: a MESMA tela do banco da Visão Geral financeira (fn_vg_tela) ───────────── */
export interface GrupoDoResumo { rotulo: string; valor: number; pct: number | null; vsMedia: number | null }
export interface ResumoDoBolso { mes: string; total: number; grupos: GrupoDoResumo[] }

/** As linhas de GRUPO de um lado no mês atual da tela: valor, a parte no lado (`pct_mes`) e o "x média" (`vs_media`), do banco. */
export function resumoDoLado(tela: TelaVG, lado: 'entrada' | 'saida'): ResumoDoBolso | null {
  const i = tela.meses.findIndex((m) => m.am === tela.mes_atual);
  if (i < 0) return null;
  const doLado = (l: LinhaVG) => l.lado === lado;
  const total = tela.linhas.find((l) => l.tipo === 'total' && doLado(l));
  const grupos = tela.linhas.filter((l) => l.tipo === 'grupo' && doLado(l))
    .map((l) => ({ rotulo: l.rotulo, valor: Math.abs(l.valores[i] ?? 0), pct: l.pct_mes?.[i] ?? null, vsMedia: l.vs_media?.[i] ?? null }))
    .filter((g) => g.valor > 0)
    .sort((a, b) => b.valor - a.valor);
  return { mes: tela.mes_atual, total: Math.abs(total?.valores[i] ?? grupos.reduce((s, g) => s + g.valor, 0)), grupos };
}

/** A rosca: os 3 maiores grupos e "Outras" (o resto), com as cores de SAÍDA da casa (laranja, violeta, vermelho, cinza) — azul só entrada. */
export const CORES_DA_SAIDA = ['#e07a2e', '#7b4fb8', '#c8382e', '#8a94a3'];
export const CORES_DA_ENTRADA = ['#1f5fbf', '#4f86d6', '#8fb3e8', '#8a94a3'];
export function fatiasDaRosca(r: ResumoDoBolso): { rotulo: string; valor: number; pct: number }[] {
  if (r.total <= 0) return [];
  const top = r.grupos.slice(0, 3);
  const resto = r.grupos.slice(3).reduce((s, g) => s + g.valor, 0);
  const fatias = [...top.map((g) => ({ rotulo: g.rotulo, valor: g.valor })), ...(resto > 0 ? [{ rotulo: 'Outras', valor: resto }] : [])];
  return fatias.map((f) => ({ ...f, pct: (f.valor / r.total) * 100 }));
}

export type { PaginaDaListaV2 };

/* ── a chuva do mês (a tela Chuvas lê; aqui só se soma) ─────────────────────────────────── */
export interface ChuvaDoBolso { mm: number; media: number | null; anos: number }
/**
 * Os mm do mês e a MÉDIA do mesmo mês nos anos anteriores com registro. Várias fazendas (Global): a média ENTRE as fazendas com registro
 * no mês — somar chuva de fazendas diferentes não é chuva de lugar nenhum. Sem registro no mês = nulo ("—", nunca 0 mm).
 */
export function chuvaDoMes(chuvas: readonly { fazendaId: string; data: string; milimetros: number }[], anoMes: string): ChuvaDoBolso | null {
  const porMesFazenda = new Map<string, Map<string, number>>(); // aaaa-mm → fazenda → mm
  for (const c of chuvas) {
    const am = c.data.slice(0, 7);
    const m = porMesFazenda.get(am) ?? new Map<string, number>();
    m.set(c.fazendaId, (m.get(c.fazendaId) ?? 0) + c.milimetros);
    porMesFazenda.set(am, m);
  }
  const doMes = (am: string): number | null => {
    const m = porMesFazenda.get(am);
    if (!m || m.size === 0) return null;
    return [...m.values()].reduce((s, v) => s + v, 0) / m.size;
  };
  const agora = doMes(anoMes);
  if (agora === null) return null;
  const ano = Number(anoMes.slice(0, 4)); const mes = anoMes.slice(5, 7);
  const anteriores = [...porMesFazenda.keys()].filter((am) => am.slice(5, 7) === mes && Number(am.slice(0, 4)) < ano)
    .map(doMes).filter((v): v is number => v !== null);
  return { mm: agora, media: anteriores.length ? anteriores.reduce((s, v) => s + v, 0) / anteriores.length : null, anos: anteriores.length };
}
