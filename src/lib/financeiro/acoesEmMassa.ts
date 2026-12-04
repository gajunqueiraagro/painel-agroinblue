/**
 * LANC-ACOES-MASSA-01 fatia 1 (Gabriel 04/12: A1–A6 sim; mock v2 aprovado 15:42) — as ações em massa da lista de Lançamentos no padrão:
 * UM gesto = UMA transação no banco, com a PRÉVIA linha a linha antes ("N mudam · M ficam de fora: motivo"). A prévia é a PRÓPRIA RPC com
 * `p_simular` (o banco decide quem muda e por quê; a tela só desenha). Aqui: o menu (grupos do mock v2), a leitura das respostas das duas
 * RPCs (`fn_lancamentos_realizar_lote` e a PORTA DECIDIDA do cancelar, `fn_lancamentos_cancelar` — 119790, D3' = A: prévia do banco, motivo,
 * pago/conciliado só com "Entendi"; a `fn_lancamentos_cancelar_lote` antiga NÃO, Chat 16:50: duas portas = duas verdades) e as linhas da prévia.
 */

/** um item do menu "Ações ▾": ligado nesta fatia, ou o motivo de estar desligado (o mock mostra o menu inteiro) */
export interface ItemDoMenu { chave: string; rotulo: string; dica?: string; desligado?: string }
export interface GrupoDoMenu { titulo: string; itens: readonly ItemDoMenu[] }

const FATIA_2 = 'na fatia 2 (depois da HASH-IMPORT-RECALCULA-01)';
/** os grupos do mock v2 (aprovado), na ordem; a fatia 1 liga Trocar fornecedor e Excluir — "Marcar realizado" e "Excluir" seguem visíveis na barra (A1) */
export const GRUPOS_DO_MENU: readonly GrupoDoMenu[] = [
  { titulo: 'Classificar', itens: [
    { chave: 'subcentro', rotulo: 'Subcentro / plano de contas…', desligado: FATIA_2 },
    { chave: 'fazenda', rotulo: 'Fazenda…', desligado: 'na fatia 1b (a troca de fazenda pede a conta de cada uma)' },
    { chave: 'safra', rotulo: 'Safra e fase…', desligado: FATIA_2 },
  ] },
  { titulo: 'Datas', itens: [
    { chave: 'competencia', rotulo: 'Competência…', desligado: FATIA_2 },
    { chave: 'vencimento', rotulo: 'Vencimento…', dica: 'só não pagos', desligado: FATIA_2 },
  ] },
  { titulo: 'Pagamento', itens: [
    { chave: 'forma', rotulo: 'Forma…', desligado: FATIA_2 },
    { chave: 'conta', rotulo: 'Conta origem…', dica: 'só não conciliados', desligado: FATIA_2 },
    { chave: 'programado', rotulo: 'Voltar a programado', dica: 'só não conciliados', desligado: FATIA_2 },
  ] },
  { titulo: 'Cadastro e ligar', itens: [
    { chave: 'fornecedor', rotulo: 'Trocar fornecedor…' },
    { chave: 'juntar', rotulo: 'Juntar em compra parcelada…', desligado: 'pela fatia do @Code 5 (LANC-JUNTAR-PARCELADO-01)' },
    { chave: 'documento', rotulo: 'Ligar documento / NF…', desligado: 'na fatia 3' },
    { chave: 'bem', rotulo: 'Ligar a bem / financiamento…', desligado: 'na fatia 3' },
  ] },
  { titulo: 'Exportar · excluir', itens: [
    { chave: 'exportar', rotulo: 'Exportar a seleção', desligado: 'na fatia 3' },
    { chave: 'excluir', rotulo: 'Excluir…', dica: 'aviso se pago/conciliado' },
  ] },
];

/** quem fica de fora e por quê (o banco manda o código e a frase) */
export interface Recusa { id: string; codigo: string; frase: string }
/** a resposta lida da RPC, nas duas ações */
export interface RespostaDoLote { simulado: boolean; mudam: string[]; recusas: Recusa[]; gesto: string | null;
  /** o cancelar: há pago/conciliado entre os que mudam → aplicar só com "Entendi" (o banco recusa sem) */
  precisaEntendi?: boolean; pagos?: string[];
  /** o que se desfaz em cada pago/conciliado (a porta devolve): o pagamento (data, conta) e os extratos casados — o aviso forte das 14:07 */
  desfaz?: Record<string, Desfaz> }
export interface Desfaz { pagamentoEm: string | null; conta: string | null; extratos: { data: string | null; valor: number; historico: string }[] }

/** o motivo CURTO na coluna (a frase inteira do banco vai no title) — Chat 16:58: "fica de fora: título de OC" */
export const MOTIVO_CURTO: Readonly<Record<string, string>> = {
  titulo_oc: 'título de OC', oc: 'título de OC', ja_cancelado: 'já excluído', ja_excluido: 'já excluído', excluido: 'já excluído',
  ja_realizado: 'já realizado', conciliado: 'conciliado', mes_fechado: 'mês fechado (LCDPR)', perfil: 'perfil do cliente', sem_conta: 'sem conta',
  sem_data: 'sem data', outro_status: 'outro status', nao_encontrado: 'não encontrado', parcela: 'parcela de compra', split: 'desmembramento',
  rebanho: 'do rebanho', historico: 'histórico', banco: 'o banco recusa',
};

const ehObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const lerRecusas = (x: unknown): Recusa[] => (Array.isArray(x) ? x : []).flatMap((r) => (ehObj(r) && typeof r.id === 'string'
  ? [{ id: r.id, codigo: typeof r.codigo === 'string' ? r.codigo : '', frase: typeof r.frase === 'string' ? r.frase : '' }] : []));

/** `fn_lancamentos_realizar_lote` → { mudam: [{id, antes, depois}], recusas, gesto } */
export function lerRespostaDoRealizar(r: unknown): RespostaDoLote {
  if (!ehObj(r)) return { simulado: true, mudam: [], recusas: [], gesto: null };
  const mudam = (Array.isArray(r.mudam) ? r.mudam : []).flatMap((m) => (ehObj(m) && typeof m.id === 'string' ? [m.id] : []));
  return { simulado: r.simulado !== false, mudam, recusas: lerRecusas(r.recusas), gesto: typeof r.gesto === 'string' ? r.gesto : null };
}
/** `fn_lancamentos_cancelar` (a porta decidida) → { ok, simulado, precisa_entendi, linhas: [{id, pago, recusa: {motivo, frase} | null}], cancelados }.
 *  A porta é TUDO OU NADA: aplicar com uma recusa no meio recusa o lote inteiro — por isso o Aplicar manda só os `mudam` da prévia. */
export function lerRespostaDoCancelar(r: unknown): RespostaDoLote {
  if (!ehObj(r)) return { simulado: true, mudam: [], recusas: [], gesto: null };
  const linhas = (Array.isArray(r.linhas) ? r.linhas : []).filter(ehObj).filter((l) => typeof l.id === 'string');
  const recusa = (l: Record<string, unknown>) => (ehObj(l.recusa) ? l.recusa : null);
  return {
    simulado: r.simulado !== false,
    mudam: linhas.filter((l) => !recusa(l)).map((l) => String(l.id)),
    recusas: linhas.flatMap((l) => { const x = recusa(l); return x ? [{ id: String(l.id), codigo: typeof x.motivo === 'string' ? x.motivo : '',
      frase: typeof x.frase === 'string' ? x.frase : '' }] : []; }),
    gesto: typeof r.gesto === 'string' ? r.gesto : null,
    precisaEntendi: linhas.some((l) => !recusa(l) && l.pago === true),
    pagos: linhas.filter((l) => !recusa(l) && l.pago === true).map((l) => String(l.id)),
    desfaz: Object.fromEntries(linhas.filter((l) => !recusa(l) && l.pago === true).map((l) => {
      const d = ehObj(l.desfaz) ? l.desfaz : {};
      const pg = ehObj(d.pagamento) ? d.pagamento : null;
      const ext = (Array.isArray(d.conciliacao) ? d.conciliacao : []).filter(ehObj).map((e) => ({
        data: typeof e.data === 'string' ? e.data : null, valor: Number(e.valor) || 0, historico: typeof e.historico === 'string' ? e.historico : '' }));
      return [String(l.id), { pagamentoEm: pg && typeof pg.em === 'string' ? pg.em : null, conta: pg && typeof pg.conta === 'string' ? pg.conta : null, extratos: ext }];
    })),
  };
}

/** a linha da prévia: o lançamento da página + a situação que o banco deu */
export interface LinhaDaPrevia {
  id: string; competencia: string | null; vencimento: string | null; descricao: string;
  /** o valor SEM sinal; a natureza diz o sinal e a cor (R4: saída vermelha "−", entrada verde "+") */
  valor: number; saida: boolean;
  situacao: 'muda' | 'fora'; motivo: string | null; motivoCurto: string | null;
}
export interface LancamentoDaPagina { id: string; data_competencia?: string | null; data_vencimento?: string | null; descricao?: string | null;
  valor?: number | string | null; tipo_operacao?: string | null }

/** As linhas da prévia, na ordem da seleção: o que muda primeiro, depois o que fica de fora (com a frase do banco). Id que o banco não
 *  devolveu em nenhum dos dois lados (não deveria acontecer) vai "fora" com "o banco não respondeu por este" — nunca some. */
export function linhasDaPrevia(resp: RespostaDoLote, selecionados: readonly LancamentoDaPagina[]): LinhaDaPrevia[] {
  const mudam = new Set(resp.mudam);
  const fora = new Map(resp.recusas.map((r) => [r.id, r]));
  const linha = (l: LancamentoDaPagina, situacao: 'muda' | 'fora', motivo: string | null, curto: string | null): LinhaDaPrevia => {
    const v = Number(l.valor) || 0;
    /* a natureza: o tipo da operação (2-Saídas / 1-Entradas); sem tipo, o sinal gravado */
    const saida = l.tipo_operacao ? l.tipo_operacao.startsWith('2') : v < 0;
    return { id: l.id, competencia: l.data_competencia ?? null, vencimento: l.data_vencimento ?? null, descricao: l.descricao ?? '',
      valor: Math.abs(v), saida, situacao, motivo, motivoCurto: curto };
  };
  const a = selecionados.filter((l) => mudam.has(l.id)).map((l) => linha(l, 'muda', null, null));
  const b = selecionados.filter((l) => !mudam.has(l.id)).map((l) => {
    const r = fora.get(l.id);
    const frase = r ? (r.frase || r.codigo) : 'o banco não respondeu por este';
    return linha(l, 'fora', frase, r ? (MOTIVO_CURTO[r.codigo] ?? frase) : 'sem resposta');
  });
  return [...a, ...b];
}

/** "8 mudam · 7 ficam de fora" — a contagem da prévia, com os motivos agrupados (o maior primeiro) */
export function resumoDaPrevia(linhas: readonly LinhaDaPrevia[]): { mudam: number; fora: number; motivos: { motivo: string; n: number }[] } {
  const motivos = new Map<string, number>();
  for (const l of linhas) { const m = l.motivoCurto ?? l.motivo; if (l.situacao === 'fora' && m) motivos.set(m, (motivos.get(m) ?? 0) + 1); }
  return { mudam: linhas.filter((l) => l.situacao === 'muda').length, fora: linhas.filter((l) => l.situacao === 'fora').length,
    motivos: [...motivos.entries()].map(([motivo, n]) => ({ motivo, n })).sort((x, y) => y.n - x.n) };
}
