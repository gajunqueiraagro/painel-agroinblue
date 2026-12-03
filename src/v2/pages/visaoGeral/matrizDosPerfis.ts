/**
 * VISAO-GERAL-PERFIS-01 + VISAO-GERAL-3-BLOCOS-01 (mock aprovado ui-validar/visao-geral-perfis-01/mock-aprovado.html, "Matriz dos 5 perfis")
 * — a MESMA tela, o conteúdo pelo perfil: os 5 cartões do topo, o meio e os 3 blocos de baixo (largura igual). Esta é a ÚNICA cópia da matriz.
 * ⚠ A tela NÃO decide acesso: o perfil de quem entrou e quem pode "Ver a tela como" vêm do PERFIS-VISAO-01 (Code 6), que ainda não está no
 * origin — até lá a Visão geral recebe o perfil por prop e abre sempre em 'dono'. Quem não tem acesso não vê bloco nublado: o lugar é de
 * um bloco do trabalho dele (a segurança fica no banco, não no desfoque).
 */
export const PERFIS_DA_VISAO = ['dono', 'financeiro', 'campeiro', 'contador', 'consultor'] as const;
export type PerfilDaVisao = typeof PERFIS_DA_VISAO[number];

export type CartoesDaVisao = 'operacao' | 'financeiro' | 'campo' | 'fiscal';
export type MeioDaVisao = 'mapa-e-pendencias' | 'pagamentos-e-notas' | 'mapa-e-pastos' | 'livro-caixa-e-notas' | 'mapa-e-pendencias-do-consultor';
export type BlocoDaVisao = 'caixa' | 'rebanho' | 'proximos-30' | 'a-resolver' | 'pastos-a-fechar' | 'agenda-do-campo'
  | 'notas-e-faturamento' | 'obrigacoes' | 'documentos-do-mes' | 'rotina-do-cliente';

export interface LinhaDaMatriz {
  rotulo: string;
  cartoes: CartoesDaVisao;
  meio: MeioDaVisao;
  /** os 3 blocos de baixo, da esquerda para a direita */
  blocos: readonly [BlocoDaVisao, BlocoDaVisao, BlocoDaVisao];
  /** "Valores em R$" da matriz: todos · nenhum · só os fiscais (sem resultado) */
  valoresEmReais: 'todos' | 'nenhum' | 'fiscais';
}

export const MATRIZ_DOS_PERFIS: Readonly<Record<PerfilDaVisao, LinhaDaMatriz>> = {
  dono: { rotulo: 'Dono / gestor', cartoes: 'operacao', meio: 'mapa-e-pendencias', blocos: ['caixa', 'rebanho', 'proximos-30'], valoresEmReais: 'todos' },
  financeiro: { rotulo: 'Financeiro', cartoes: 'financeiro', meio: 'pagamentos-e-notas', blocos: ['caixa', 'proximos-30', 'a-resolver'], valoresEmReais: 'todos' },
  campeiro: { rotulo: 'Campeiro', cartoes: 'campo', meio: 'mapa-e-pastos', blocos: ['rebanho', 'pastos-a-fechar', 'agenda-do-campo'], valoresEmReais: 'nenhum' },
  contador: { rotulo: 'Contador', cartoes: 'fiscal', meio: 'livro-caixa-e-notas', blocos: ['notas-e-faturamento', 'obrigacoes', 'documentos-do-mes'], valoresEmReais: 'fiscais' },
  consultor: { rotulo: 'Consultor', cartoes: 'operacao', meio: 'mapa-e-pendencias-do-consultor', blocos: ['caixa', 'proximos-30', 'rotina-do-cliente'], valoresEmReais: 'todos' },
};

/** O seletor "Ver a tela como" aparece só para o dono/gestor e o consultor (regra aprovada do mock); os outros perfis não o veem. */
export const podeVerComo = (p: PerfilDaVisao): boolean => p === 'dono' || p === 'consultor';

/** Os blocos que JÁ têm o dono do dado ligado nesta tela. Os outros esperam o leitor (perguntas do relatório) — um perfil que os pedisse
 *  ficaria com o lugar vazio, por isso só o 'dono' abre a tela enquanto o PERFIS-VISAO-01 não chega. */
export const BLOCOS_LIGADOS: ReadonlySet<BlocoDaVisao> = new Set<BlocoDaVisao>(['caixa', 'rebanho', 'proximos-30']);

export const blocosDoPerfil = (p: PerfilDaVisao): readonly [BlocoDaVisao, BlocoDaVisao, BlocoDaVisao] => MATRIZ_DOS_PERFIS[p].blocos;
