/**
 * GESTAO-VISTA-01 (mock base aprovado 28/11 07:26; G1–G6 07:58; lote 119030) — a Gestão à vista na TELA. Quem decide o item, a data e o
 * ESTADO é o banco (`fn_gestao_vista`: cada item lê do seu dono). Aqui só se lê, conta as 4 faixas, agrupa por dia e escolhe o rótulo.
 * UM componente, dois escopos: consultor (todos os clientes) e cliente (só o dele).
 */
export type EstadoGestao = 'vencida' | 'ate5' | 'prazo' | 'concluida';
export type TipoGestao = 'rebanho' | 'sanidade' | 'folha' | 'fechamento' | 'fiscal' | 'reuniao' | 'demanda';

export interface ItemGestao {
  clienteId: string; tipo: TipoGestao; titulo: string; data: string; estado: EstadoGestao;
  detalhe: string | null; ref: string; refId: string | null; fazendaId: string | null;
}

/** A ordem das 4 faixas (o mock) e a dos tipos (o filtro). */
export const ESTADOS: readonly EstadoGestao[] = ['vencida', 'ate5', 'prazo', 'concluida'];
export const TIPOS: readonly TipoGestao[] = ['rebanho', 'sanidade', 'folha', 'fechamento', 'fiscal', 'reuniao', 'demanda'];
const ehEstado = (v: unknown): v is EstadoGestao => ESTADOS.some((e) => e === v);
const ehTipo = (v: unknown): v is TipoGestao => TIPOS.some((t) => t === v);
const texto = (v: unknown): string | null => (typeof v === 'string' && v.trim() !== '' ? v : null);

/** As linhas da `fn_gestao_vista`; linha torta (sem cliente, tipo, data ou estado conhecido) fica de fora — nunca inventada. */
export function lerItensGestao(data: unknown): ItemGestao[] {
  if (!Array.isArray(data)) return [];
  const itens: ItemGestao[] = [];
  for (const bruto of data) {
    if (typeof bruto !== 'object' || bruto === null) continue;
    const g = (k: string) => Reflect.get(bruto, k);
    const cliente = texto(g('cliente_id')), dataItem = texto(g('data')), titulo = texto(g('titulo')), ref = texto(g('ref'));
    const tipo = g('tipo'), estado = g('estado');
    if (!cliente || !dataItem || !titulo || !ref || !ehTipo(tipo) || !ehEstado(estado)) continue;
    itens.push({ clienteId: cliente, tipo, titulo, data: dataItem.slice(0, 10), estado, detalhe: texto(g('detalhe')), ref,
      refId: texto(g('ref_id')), fazendaId: texto(g('fazenda_id')) });
  }
  return itens;
}

/** As 4 faixas do topo (o mock): vencidas · vencem em até 5 dias · no prazo · concluídas. */
export type FaixasGestao = Record<EstadoGestao, number>;
export function contarFaixas(itens: readonly ItemGestao[]): FaixasGestao {
  const f: FaixasGestao = { vencida: 0, ate5: 0, prazo: 0, concluida: 0 };
  for (const i of itens) f[i.estado] += 1;
  return f;
}
export const ROTULO_DA_FAIXA: Readonly<Record<EstadoGestao, string>> = {
  vencida: 'vencidas ou sem dados para o prazo', ate5: 'vencem em até 5 dias', prazo: 'no prazo · próximos 30 dias', concluida: 'concluídas no mês',
};
/** A cor de cada estado (a faixa, o ponto e a borda do evento) — as do mock aprovado. */
export const COR_DO_ESTADO: Readonly<Record<EstadoGestao, string>> = {
  vencida: '#c8382e', ate5: '#d9a21b', prazo: '#1f5fbf', concluida: '#2e8b57',
};
export const ROTULO_DO_TIPO: Readonly<Record<TipoGestao, string>> = {
  rebanho: 'Rebanho (órgão)', sanidade: 'Sanidade', folha: 'Folha e encargos', fechamento: 'Fechamento', fiscal: 'Fiscal', reuniao: 'Reunião',
  demanda: 'Demanda',
};
/** O rótulo CURTO do evento no calendário ("IAGRO ×4", "Guias · Vera"): o tipo + o cliente (consultor) ou só o tipo (cliente). */
const CURTO_DO_TIPO: Readonly<Record<TipoGestao, string>> = {
  rebanho: 'Rebanho', sanidade: 'Brucelose', folha: 'Guias', fechamento: 'Fechar', fiscal: 'Fiscal', reuniao: 'Reunião', demanda: 'Demanda',
};

/** Um evento do calendário: os itens do MESMO dia e tipo viram UM (o mock: "agrupado por tipo"), com a contagem e o pior estado. */
export interface EventoDoDia { tipo: TipoGestao; rotulo: string; estado: EstadoGestao; itens: ItemGestao[] }
const ORDEM_DO_ESTADO: Readonly<Record<EstadoGestao, number>> = { vencida: 0, ate5: 1, prazo: 2, concluida: 3 };
export function eventosPorDia(itens: readonly ItemGestao[], nomeDoCliente: (id: string) => string | null): Map<string, EventoDoDia[]> {
  const porDia = new Map<string, Map<TipoGestao, ItemGestao[]>>();
  for (const i of itens) {
    const dia = porDia.get(i.data) ?? new Map<TipoGestao, ItemGestao[]>();
    dia.set(i.tipo, [...(dia.get(i.tipo) ?? []), i]);
    porDia.set(i.data, dia);
  }
  const saida = new Map<string, EventoDoDia[]>();
  for (const [dia, tipos] of porDia) {
    saida.set(dia, [...tipos].map(([tipo, lista]) => {
      const estado = lista.reduce<EstadoGestao>((pior, i) => (ORDEM_DO_ESTADO[i.estado] < ORDEM_DO_ESTADO[pior] ? i.estado : pior), 'concluida');
      const clientes = [...new Set(lista.map((i) => i.clienteId))];
      const quem = clientes.length === 1 ? nomeDoCliente(clientes[0]) : null;
      const rotulo = lista.length > 1 ? `${CURTO_DO_TIPO[tipo]} ×${lista.length}` : quem ? `${CURTO_DO_TIPO[tipo]} · ${quem}` : CURTO_DO_TIPO[tipo];
      return { tipo, rotulo, estado, itens: lista };
    }));
  }
  return saida;
}

/** "há 3 d" · "hoje" · "em 2 d" (datas aaaa-mm-dd). */
export function faltaAte(data: string, hoje: string): string {
  const ms = Date.UTC(Number(data.slice(0, 4)), Number(data.slice(5, 7)) - 1, Number(data.slice(8, 10)))
    - Date.UTC(Number(hoje.slice(0, 4)), Number(hoje.slice(5, 7)) - 1, Number(hoje.slice(8, 10)));
  const d = Math.round(ms / 86_400_000);
  if (d === 0) return 'hoje';
  return d > 0 ? `em ${d} d` : `há ${-d} d`;
}
