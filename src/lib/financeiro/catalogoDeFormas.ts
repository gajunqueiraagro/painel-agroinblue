/**
 * FORMA-PAGAMENTO-PADRAO-01 (proposta aprovada, Gabriel 03/12 06:45) — o CATÁLOGO ÚNICO das formas de pagamento, do lado da tela.
 * O dono é o banco (`financeiro_formas_pagamento`, lote 114640): nome gravado · sigla · ordem · cor · tPag da NF-e · grafias antigas. Aqui só a
 * regra PURA de ler o que veio: a forma canônica de um texto (a MESMA do `_fn_forma_pagamento_canonica` do banco: nome ou grafia, sem caixa e
 * sem espaço nas pontas; vazio = nulo) e a sigla da coluna Forma. Nada de lista escrita na tela: quem precisa das formas lê pelo
 * `useFormasPagamento`.
 */
export interface FormaDoCatalogo {
  codigo: string;
  nome: string;
  sigla: string;
  ordem: number;
  cor: string;
  tpagNfe: readonly string[];
  grafias: readonly string[];
}

const chave = (t: string) => t.trim().toLowerCase();

/** A forma do catálogo de um texto gravado (o nome ou uma grafia antiga, sem caixa). Vazio ou desconhecido = `null`. */
export function formaDoTexto(catalogo: readonly FormaDoCatalogo[], texto: string | null | undefined): FormaDoCatalogo | null {
  const k = chave(texto ?? '');
  if (!k) return null;
  return catalogo.find((f) => chave(f.nome) === k || f.grafias.some((g) => chave(g) === k)) ?? null;
}

/** O que GRAVAR para um texto: o nome do catálogo; vazio = `null`; desconhecido volta como veio (o gatilho do banco recusa). */
export function nomeCanonico(catalogo: readonly FormaDoCatalogo[], texto: string | null | undefined): string | null {
  const t = (texto ?? '').trim();
  if (!t) return null;
  return formaDoTexto(catalogo, t)?.nome ?? t;
}

/** A forma pelo tPag da NF-e ('01', '03', '15'…); fora do catálogo = `null`. */
export function formaDoTpag(catalogo: readonly FormaDoCatalogo[], tpag: string | null | undefined): FormaDoCatalogo | null {
  const t = (tpag ?? '').trim();
  return t ? catalogo.find((f) => f.tpagNfe.includes(t)) ?? null : null;
}

/** As formas ATIVAS na ordem do catálogo (a ordem das listas de escolha em todo o sistema). */
export function emOrdem(catalogo: readonly FormaDoCatalogo[]): FormaDoCatalogo[] {
  return [...catalogo].sort((a, b) => a.ordem - b.ordem);
}

/** Uma linha crua do banco → a forma (lida campo a campo, sem `as`: o que não tiver a forma esperada fica de fora). */
export function formaDaLinha(r: unknown): FormaDoCatalogo | null {
  if (!r || typeof r !== 'object') return null;
  const o: Record<string, unknown> = { ...r };
  const texto = (v: unknown) => (typeof v === 'string' ? v : null);
  const lista = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
  const codigo = texto(o.codigo); const nome = texto(o.nome); const sigla = texto(o.sigla); const cor = texto(o.cor);
  if (!codigo || !nome || !sigla || !cor || typeof o.ordem !== 'number' || o.ativo === false) return null;
  return { codigo, nome, sigla, ordem: o.ordem, cor, tpagNfe: lista(o.tpag_nfe), grafias: lista(o.grafias) };
}
