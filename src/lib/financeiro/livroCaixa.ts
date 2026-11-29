/**
 * A MARCA DO LIVRO CAIXA — NOTAS-ITENS-LIVRO-CAIXA-01 fatia 2 (Gabriel 05/11; migrations 20261028114130/114140).
 *
 * ⚠ UM DONO: a marca é a `vw_fin_livro_caixa` (por parte: exceção > sem caixa > regra do cliente > regra global > "confirmar"). Esta lib só
 *   LÊ a visão e chama as RPCs da exceção (`fn_livro_caixa_excecao_gravar` / `_desfazer`). Nenhuma regra mora aqui; o `gera_lcdpr` não é fonte.
 * ⚠ O lançamento NOVO (ou com a conta trocada no modal) ainda não está na visão: vale a REGRA da conta escolhida, "ao salvar".
 */
import { supabase } from '@/integrations/supabase/client';

export type LadoDoLivro = 'entra' | 'fora' | 'confirmar';
export type OrigemDaMarca = 'excecao' | 'sem_caixa' | 'sem_classificacao' | 'regra_cliente' | 'regra' | 'sem_regra';

export interface MarcaDoLivro {
  /** 'misto' = as partes de um lançamento dividido caem em lados diferentes. */
  lado: LadoDoLivro | 'misto';
  origem: OrigemDaMarca | 'misto';
  /** O porquê em português (o motivo da regra, da exceção ou do sem caixa). */
  motivo: string;
  /** A exceção viva do lançamento, se houver. */
  excecao: { lado: 'entra' | 'fora'; motivo: string } | null;
  /** O lado da CONTA (sem a exceção): o "padrão" para o "Voltar ao padrão". */
  ladoDaConta: LadoDoLivro | 'misto';
}

export const ROTULO_DO_LADO: Record<LadoDoLivro | 'misto', string> = {
  entra: 'Entra', fora: 'Fora', confirmar: 'Confirmar com o contador', misto: 'Partes em lados diferentes',
};

const ehLado = (v: unknown): v is LadoDoLivro => v === 'entra' || v === 'fora' || v === 'confirmar';
const ORIGENS: readonly OrigemDaMarca[] = ['excecao', 'sem_caixa', 'sem_classificacao', 'regra_cliente', 'regra', 'sem_regra'];
const ehOrigem = (v: unknown): v is OrigemDaMarca => ORIGENS.some((o) => o === v);

export interface LinhaDaVisao { lancamento_id: string; lado: unknown; origem: unknown; motivo: unknown; lado_da_conta: unknown; excecao_id: unknown }

/** As linhas da visão (uma por parte) viram UMA marca por lançamento. Puro. */
export function marcasDasLinhas(linhas: readonly LinhaDaVisao[]): Map<string, MarcaDoLivro> {
  const porLanc = new Map<string, LinhaDaVisao[]>();
  for (const l of linhas) porLanc.set(l.lancamento_id, [...(porLanc.get(l.lancamento_id) ?? []), l]);
  const saida = new Map<string, MarcaDoLivro>();
  for (const [id, ls] of porLanc) {
    const lados = [...new Set(ls.map((l) => (ehLado(l.lado) ? l.lado : 'confirmar')))];
    const daConta = [...new Set(ls.map((l) => (ehLado(l.lado_da_conta) ? l.lado_da_conta : 'confirmar')))];
    const origens = [...new Set(ls.map((l) => (ehOrigem(l.origem) ? l.origem : 'sem_regra')))];
    const primeira = ls[0];
    const temExcecao = ls.some((l) => l.excecao_id != null);
    const ladoExc = ls.find((l) => l.excecao_id != null)?.lado;
    saida.set(id, {
      lado: lados.length === 1 ? lados[0] : 'misto',
      origem: origens.length === 1 ? origens[0] : 'misto',
      motivo: lados.length === 1 ? String(primeira.motivo ?? '') : 'As partes deste lançamento caem em lados diferentes do livro caixa (cada conta tem a sua regra).',
      excecao: temExcecao && (ladoExc === 'entra' || ladoExc === 'fora') ? { lado: ladoExc, motivo: String(primeira.motivo ?? '') } : null,
      ladoDaConta: daConta.length === 1 ? daConta[0] : 'misto',
    });
  }
  return saida;
}

/** A marca dos lançamentos (só os pedidos: a página da lista, ou o do modal). */
export async function lerMarcas(ids: readonly string[]): Promise<Map<string, MarcaDoLivro>> {
  if (!ids.length) return new Map();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- a visão nova ainda não está nos tipos gerados
  const { data, error } = await (supabase as any).from('vw_fin_livro_caixa')
    .select('lancamento_id, lado, origem, motivo, lado_da_conta, excecao_id').in('lancamento_id', [...ids]);
  if (error || !Array.isArray(data)) return new Map();
  return marcasDasLinhas(data);
}

/** A regra da CONTA (a do cliente antes da global) — o lançamento novo ou com a conta trocada: "ao salvar". */
export async function lerRegraDaConta(clienteId: string, planoContaId: string): Promise<{ lado: LadoDoLivro; motivo: string } | null> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- a tabela nova ainda não está nos tipos gerados
  const { data, error } = await (supabase as any).from('fin_livro_caixa_regra').select('cliente_id, lado, motivo')
    .eq('plano_conta_id', planoContaId).is('substituida_em', null);
  if (error || !Array.isArray(data)) return null;
  const linhas: { cliente_id: string | null; lado: unknown; motivo: unknown }[] = data;
  const r = linhas.find((l) => l.cliente_id === clienteId) ?? linhas.find((l) => l.cliente_id == null);
  return r && ehLado(r.lado) ? { lado: r.lado, motivo: String(r.motivo ?? '') } : null;
}

/** A frase da recusa do banco (P0001 já vem pronta), ou null. */
const fraseDoErro = (e: { message?: string } | null): string | null => (e ? (e.message || 'Não foi gravado.') : null);

export async function gravarExcecao(lancamentoId: string, lado: 'entra' | 'fora', motivo: string): Promise<string | null> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- idioma documentado: o `.rpc` do repo
  const { error } = await (supabase as any).rpc('fn_livro_caixa_excecao_gravar', { p_lancamento: lancamentoId, p_lado: lado, p_motivo: motivo, p_simular: false });
  return fraseDoErro(error);
}

export async function voltarAoPadrao(lancamentoId: string, motivo: string): Promise<string | null> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- idioma documentado: o `.rpc` do repo
  const { error } = await (supabase as any).rpc('fn_livro_caixa_excecao_desfazer', { p_lancamento: lancamentoId, p_motivo: motivo, p_simular: false });
  return fraseDoErro(error);
}

/** O texto do ⓘ da marca (Gabriel 05/11: o que entra, o que fica fora e por quê). */
export const AJUDA_DO_LIVRO_CAIXA = {
  titulo: 'Livro caixa',
  oQueE: 'O livro caixa do produtor rural registra o dinheiro que entrou e saiu da atividade (é a base do LCDPR e do imposto de renda da atividade rural).',
  porQue: 'Entram as receitas da atividade, custeio, investimento, compra de animais, juros e impostos da venda. Ficam fora transferências entre contas, retiradas (dividendos), financiamento recebido ou pago (o principal), rendimentos de aplicação, arrendamento e imposto de renda. Alguns casos (venda de máquina, outras receitas) o contador confirma.',
  comoFazer: 'A marca vem da conta do lançamento. Se este lançamento for um caso diferente, use "Mudar…": escolha Entra ou Fora e escreva o motivo (fica na trilha). "Voltar ao padrão da conta" desfaz.',
} as const;

/* ── LIVRO CAIXA F1 · a coluna "LC" da lista (mock livro-caixa-selo-lista-v2, L1 = (a) depois do Valor, Gabriel 25/11) ─────────────
   O lado vem PRONTO na linha da `fn_fin_v2_lista_pagina` (`livro`: { lado, origem, motivo }, as partes juntas; 115350). A tela só desenha. */

/** O seletor "Livro caixa" (o `livro` de `p_filtros`; 'pendente' = alguma parte no "confirmar"). */
export type FiltroDoLivro = 'todos' | 'entra' | 'fora' | 'pendente';

export interface SeloDaLinha {
  lado: LadoDoLivro | 'misto';
  /** ✓ entra · ○ fora · ? confirmar com o contador · ± partes em lados diferentes */
  simbolo: '✓' | '○' | '?' | '±';
  /** o ◆ ao lado: o lançamento tem exceção */
  excecao: boolean;
  /** o porquê, no `title` da célula */
  titulo: string;
}

const SIMBOLO: Record<LadoDoLivro | 'misto', SeloDaLinha['simbolo']> = { entra: '✓', fora: '○', confirmar: '?', misto: '±' };
const ehLadoDaLinha = (v: unknown): v is LadoDoLivro | 'misto' => ehLado(v) || v === 'misto';

/** O `livro` da linha da lista → o selo da coluna LC. Sem marca (ou peça torta) = null: a célula fica vazia. Puro. */
export function seloDaLinha(livro: unknown): SeloDaLinha | null {
  if (typeof livro !== 'object' || livro === null || Array.isArray(livro)) return null;
  const lado = Reflect.get(livro, 'lado');
  if (!ehLadoDaLinha(lado)) return null;
  const motivo = String(Reflect.get(livro, 'motivo') ?? '').trim();
  const excecao = Reflect.get(livro, 'origem') === 'excecao';
  const rotulo = ROTULO_DO_LADO[lado];
  const titulo = lado === 'misto' ? `${rotulo} (cada conta tem a sua regra)`
    : excecao ? `${rotulo} · exceção${motivo ? `: ${motivo}` : ''}`
    : motivo ? `${rotulo} · ${motivo}` : rotulo;
  return { lado, simbolo: SIMBOLO[lado], excecao, titulo };
}

/** A coluna "Livro caixa" do Exportar (vazio = sem marca; nunca "-", que no Excel é um valor). */
export function livroParaExportar(livro: unknown): string {
  const s = seloDaLinha(livro);
  if (!s) return '';
  return s.lado === 'confirmar' ? 'Confirmar' : ROTULO_DO_LADO[s.lado];
}

/** O cliente tem produtor rural cadastrado (Cadastros › Produtores, papel produtor, ativo)? Sem ele a coluna e o filtro não aparecem.
 *  Falhou a leitura = false (a grade fica como sempre foi; é exibição, nada se decide por ela). */
export async function temProdutorRural(clienteId: string): Promise<boolean> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- idioma documentado do repo
  const { data, error } = await (supabase as any).from('fiscal_titulares').select('id')
    .eq('cliente_id', clienteId).eq('papel', 'produtor').eq('ativo', true).limit(1);
  return !error && Array.isArray(data) && data.length > 0;
}
