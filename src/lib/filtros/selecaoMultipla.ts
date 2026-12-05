/**
 * FIN-FILTROS-02 (mock v1 aprovado, Gabriel 02/12 13:34; adendo 12:58 "como escolho MAIS DE UM fornecedor?") — a ESCOLHA MÚLTIPLA dos
 * filtros, as regras puras. PURO.
 *  - O CAMPO NÃO CRESCE: nada = o rótulo do "todos"; 1 = o nome; N = "N <plural>" ("3 fornecedores"); a lista inteira vai no `title`.
 *  - Os MARCADOS SOBEM para o topo da lista (na ordem das opções), o resto vem depois.
 *  - O FILTRO GUARDADO continua um TEXTO (`fornecedorFiltro`): '__all__' = todos; os ids separados por vírgula. O filtro salvo, a URL e
 *    a sessão de ANTES (um id só) abrem como uma lista de 1 — nada a migrar. ⚠ id de cadastro é uuid: nunca tem vírgula.
 */
export const TODOS = '__all__';

export interface OpcaoMultipla { value: string; label: string }

/** O texto guardado → a lista de ids (vazia = todos). */
export function listaDoFiltro(texto: string | null | undefined): string[] {
  if (!texto || texto === TODOS) return [];
  const vistos = new Set<string>();
  for (const p of texto.split(',')) {
    const id = p.trim();
    if (id && id !== TODOS) vistos.add(id);
  }
  return [...vistos];
}

/** A lista → o texto guardado. */
export function filtroDaLista(ids: readonly string[]): string {
  const limpos = listaDoFiltro(ids.join(','));
  return limpos.length ? limpos.join(',') : TODOS;
}

/** O que o campo mostra (uma linha só, nunca cresce). */
export function rotuloDoCampoMultiplo(valores: readonly string[], opcoes: readonly OpcaoMultipla[], o: { todos: string; plural: string }): string {
  if (valores.length === 0) return o.todos;
  if (valores.length === 1) return opcoes.find((x) => x.value === valores[0])?.label ?? '1 escolhido';
  return `${valores.length} ${o.plural}`;
}

/** O `title` do campo e do chip: os nomes inteiros, na ordem das opções. */
export function tituloDoCampoMultiplo(valores: readonly string[], opcoes: readonly OpcaoMultipla[]): string | undefined {
  if (valores.length === 0) return undefined;
  const sel = new Set(valores);
  const nomes = opcoes.filter((x) => sel.has(x.value)).map((x) => x.label);
  const conhecidos = new Set(opcoes.map((x) => x.value));
  const fora = valores.filter((v) => !conhecidos.has(v)).length;
  return [...nomes, ...(fora ? [`${fora} fora da lista`] : [])].join(' · ');
}

/** Os marcados no topo (na ordem das opções), o resto depois. */
export function marcadosNoTopo<T extends { value: string }>(opcoes: readonly T[], valores: readonly string[]): { marcadas: T[]; resto: T[] } {
  const sel = new Set(valores);
  return { marcadas: opcoes.filter((x) => sel.has(x.value)), resto: opcoes.filter((x) => !sel.has(x.value)) };
}

/** Marcar/desmarcar um. */
export function alternar(valores: readonly string[], v: string): string[] {
  return valores.includes(v) ? valores.filter((x) => x !== v) : [...valores, v];
}

/**
 * FIN-FILTRO-FILIAIS-01 com a escolha múltipla: o conjunto que vai à RPC (`fornecedor_ids`). Com "+ filiais" marcada, cada escolhido leva
 * as filiais dele (a união); desmarcada, só os escolhidos. Um id só = nulo (vai como `fornecedor_id`, como sempre).
 */
export function conjuntoDosFornecedores(escolhidos: readonly string[], filiaisDe: (id: string) => readonly string[], soOsEscolhidos: boolean): string[] | null {
  if (escolhidos.length === 0) return null;
  const todos = new Set<string>();
  for (const id of escolhidos) {
    todos.add(id);
    if (!soOsEscolhidos) for (const f of filiaisDe(id)) todos.add(f);
  }
  return todos.size > 1 ? [...todos] : null;
}

/**
 * A linha FIXA sob o campo do Fornecedor (FORN-CAMPO-01, altura reservada sempre): nada = vazia; 1 = "CNPJ · cidade/UF" (a regra do
 * seletor, `linhaDoDocumento`); N = "N escolhidos" (os nomes estão no `title` do campo).
 */
export function linhaSobOsEscolhidos<F extends { id: string }>(escolhidos: readonly string[], cadastro: readonly F[], linhaDe: (f: F) => string): string {
  if (escolhidos.length === 0) return '';
  if (escolhidos.length > 1) return `${escolhidos.length} escolhidos`;
  const f = cadastro.find((x) => x.id === escolhidos[0]);
  return f ? linhaDe(f) : '';
}

/**
 * REGRA SOBERANA (Gabriel 03/12 08:23) — a lista ABERTA na ordem da FOTO tirada ao abrir: cada opção na posição que tinha ao abrir; a que não
 * existia ainda vai para o fim, na ordem em que chegou. Assim, marcar, desmarcar ou a lista de opções ser relida (o "N lanç." muda) não move
 * nada enquanto ela está aberta. PURA e estável.
 */
export function naOrdemDaFoto<T extends { value: string }>(opcoes: readonly T[], posicao: ReadonlyMap<string, number>): T[] {
  if (posicao.size === 0) return [...opcoes];
  return opcoes.map((o, i) => ({ o, i, p: posicao.get(o.value) })).sort((a, b) => {
    if (a.p != null && b.p != null) return a.p - b.p;
    if (a.p != null) return -1;
    if (b.p != null) return 1;
    return a.i - b.i;
  }).map((x) => x.o);
}

/**
 * FIN-FILTROS-03 (3) — a ESCOLHA MÚLTIPLA nos filtros de texto/id (lote 115700): o estado da tela continua UM texto (os filtros salvos, a URL e
 * a conferência P94 seguem iguais); com 2+ escolhidos, eles vão juntos separados pelo U+001F (NUNCA a vírgula: 5 subcentros do plano têm
 * vírgula no nome). Um escolhido = o próprio valor de sempre; nenhum = '__all__'.
 */
export const SEP_LISTA = '\u001f';
export function listaDoValor(v: string | null | undefined): string[] {
  if (!v || v === TODOS) return [];
  return [...new Set(v.split(SEP_LISTA).filter((x) => x !== '' && x !== TODOS))];
}
export function valorDaLista(itens: readonly string[]): string {
  const l = [...new Set(itens.filter((x) => x !== '' && x !== TODOS))];
  return l.length ? l.join(SEP_LISTA) : TODOS;
}
/** o valor tem 2 ou mais escolhidos (vai como lista ao banco) */
export const ehLista = (v: string | null | undefined): boolean => !!v && v.includes(SEP_LISTA);
/** o valor ÚNICO (para quem só sabe de um: o ponto de vista da conta, o celular); com lista = "todos" */
export const unicoOuTodos = (v: string): string => (ehLista(v) ? TODOS : v);
/** o item casa com o filtro (vazio/todos = casa sempre) */
export const casaComOValor = (filtro: string, item: string | null | undefined): boolean => {
  const l = listaDoValor(filtro);
  return l.length === 0 || (item != null && l.includes(item));
};
