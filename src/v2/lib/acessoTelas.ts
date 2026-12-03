/**
 * O ACESSO A TELA TEM UM DONO — ACESSOS-02a (piloto do financeiro, Gabriel 04/10/2026).
 *
 * A pergunta "esta pessoa acessa esta tela?" se responde AQUI, por `nivelDaTela`, e so' aqui: a lateral, o drawer, a barra do
 * celular e a rota do `V2Index` consultam; nenhum componente decide por conta propria.
 *
 * DUAS CAMADAS, nesta ordem:
 *   1. A MARCA `liberadaClientes` do item em `NAV_GRUPOS` (`navGrupos.ts`, a lista unica de telas). Sem ela, quem nao e' admin
 *      do AGROinBLUE NAO ve^ e NAO abre a tela, qualquer que seja o perfil. O piloto comeca com o minimo e libera aos poucos.
 *   2. A MATRIZ perfil × grupo (aprovada em 16/09/2026): tres niveis — nao ve^ · ve^ · edita.
 *
 * ⚠ VISIBILIDADE NAO E' PERMISSAO (o mesmo aviso do `soAdmin`): isto decide o que se OFERECE e o que a rota ABRE. O que se pode
 *   ler e gravar e' do banco (RLS, e a trava por perfil do 01F, que ainda nao existe).
 * ⚠ 'ver' x 'editar' AINDA NAO TEM EFEITO NAS TELAS: nenhuma delas tem modo somente leitura por perfil. A funcao ja' devolve o
 *   nivel; o efeito e' PR seguinte. No piloto as tres telas liberadas sao 'editar' para gestor e financeiro.
 */
import {
  CHUVAS_LANCAMENTO_LIBERADA_CLIENTES, EVOLUCAO_CATEGORIA_LIBERADA_CLIENTES, HOME_LIBERADA_CLIENTES, NAV_GRUPOS, OPERACAO_COMERCIAL_LIBERADA_CLIENTES, TELA_OPERACAO_COMERCIAL,
  type NavGrupo, type NavItem, type V2Section,
} from './navGrupos';

export type NivelTela = 'nao' | 'ver' | 'editar';

/** Os perfis de membro de cliente (`cliente_membros.perfil`). O admin do AGROinBLUE nao entra na matriz: ele edita tudo. */
/* PERFIL-PROPRIETARIO (118780/118790, Gabriel 25/11): o Proprietário tem TUDO o que o Gestor tem (as mesmas células), mais conectar o
   Open Finance; a diferença mora no dono de cada gesto (`podeConectarOpenFinance`), nunca numa tabela daqui. */
export type PerfilCliente = 'proprietario' | 'gestor_cliente' | 'financeiro' | 'campo' | 'leitura';

/** Os grupos da matriz: os `id` de `NAV_GRUPOS` mais a 'home' (a Visao Geral, que nao e' grupo do menu). */
export type GrupoAcesso = 'home' | 'rebanho' | 'financeiro' | 'planejamento' | 'executivo' | 'auditoria' | 'cadastros' | 'validar';

/**
 * A MATRIZ, num lugar so'. Linha = grupo do menu; coluna = perfil.
 * ⚠ "leitura" nao estava na matriz aprovada em 16/09: decisao do arquiteto, 'ver' onde o gestor tem acesso.
 * ⚠ 'validar' e' a bancada do admin: 'nao' para todo perfil de cliente.
 */
export const MATRIZ_ACESSO: Record<GrupoAcesso, Record<PerfilCliente, NivelTela>> = {
  home:         { proprietario: 'ver', gestor_cliente: 'ver',    financeiro: 'ver',    campo: 'ver',    leitura: 'ver' },
  rebanho:      { proprietario: 'editar', gestor_cliente: 'editar', financeiro: 'ver',    campo: 'editar', leitura: 'ver' },
  financeiro:   { proprietario: 'editar', gestor_cliente: 'editar', financeiro: 'editar', campo: 'nao',    leitura: 'ver' },
  planejamento: { proprietario: 'editar', gestor_cliente: 'editar', financeiro: 'editar', campo: 'nao',    leitura: 'ver' },
  executivo:    { proprietario: 'ver', gestor_cliente: 'ver',    financeiro: 'ver',    campo: 'nao',    leitura: 'ver' },
  auditoria:    { proprietario: 'ver', gestor_cliente: 'ver',    financeiro: 'ver',    campo: 'nao',    leitura: 'ver' },
  cadastros:    { proprietario: 'editar', gestor_cliente: 'editar', financeiro: 'editar', campo: 'nao',    leitura: 'ver' },
  validar:      { proprietario: 'nao', gestor_cliente: 'nao',    financeiro: 'nao',    campo: 'nao',    leitura: 'nao' },
};

/**
 * A EXCECAO POR TELA — ACESSOS-OC-01. Consultada ANTES da matriz do grupo, e so' para tela LIBERADA: da' a uma tela um nivel
 * diferente do grupo dela, sem mexer no resto do grupo. Nasce com a Operacao Comercial, que mora no grupo `rebanho` (onde o
 * financeiro so' ve^ e o campo edita) mas e' trabalho comercial e financeiro.
 * ⚠ GESTOR E FINANCEIRO (ACESSOS-OC-03a, Gabriel 05/10/2026): os dois abrem a lista e a OC. O que o financeiro NAO faz dentro
 *   dela (desde o ACESSOS-FIN-01, so' abate e boitel, ate' o 03b) e' do dono de
 *   CAPACIDADE, `podeNaOperacao` (`acessoOperacao.ts`) — aqui so' se decide quem ABRE. Campo e leitura: fora.
 * ⚠ A lista (`operacoes-comerciais`) e a tela da operacao andam JUNTAS: quem ve^ a lista abre a OC.
 */
const GESTOR_E_FINANCEIRO: Record<PerfilCliente, NivelTela> = { proprietario: 'editar', gestor_cliente: 'editar', financeiro: 'editar', campo: 'nao', leitura: 'nao' };

/**
 * AS TELAS DO TRABALHO DO FINANCEIRO — ACESSOS-FIN-01 (Gabriel, 06/10/2026: "O financeiro tem um acesso mais completo do
 * sistema. O bloqueio maior tem que ser com o campo: o campo não pode ver nem mexer no financeiro, mas o financeiro pode mexer
 * em mais áreas. Poderia bloquear para ele metas."). Cada uma ganhou a marca `liberadaClientes` no menu E uma linha aqui:
 * gestor e financeiro 'editar', campo e leitura 'nao'. A matriz por grupo NAO mudou.
 * ⚠ O FINANCEIRO 'EDITA' TELAS DE GRUPOS EM QUE A MATRIZ SO' LHE DARIA 'ver' (rebanho, executivo): e' a excecao da TELA, de
 *   proposito — e' o trabalho dele.
 * ⚠ O CAMPO FICA 'nao' NAS CINCO DE PRODUCAO (decisao do Gabriel, 06/10/2026), embora a matriz do grupo `rebanho` lhe desse
 *   'editar': tres delas mostram dinheiro (Pecuária › Lançamentos, Estoque de Grãos, Barter) e "Lançar › Pecuária" leva a' OC.
 *   Abrir Producao ao campo e' PR proprio.
 * ⚠ O LEITURA FICA 'nao', PROVISORIO: o efeito de 'ver' (modo somente leitura por perfil) ainda nao existe — com 'ver' ele
 *   EDITARIA. Quando o efeito existir, estas linhas voltam a' matriz.
 * ⚠ CONTINUA FECHADO PARA O FINANCEIRO, por falta da marca: Planejamento (META), Auditoria, Validar e os Cadastros fora de
 *   Fornecedores e Contas Bancarias. Tela nova para ele entra NESTA lista e ganha a marca — nunca `if` de perfil na tela.
 */
export const TELAS_DO_FINANCEIRO: readonly V2Section[] = [
  'financiamentos', 'parcelamentos', 'contratos', 'recorrencias', 'painel-financiamentos', 'visao-consolidada', 'fluxo-caixa',
  'lancamentos-zoot', 'conferencia-lancamentos', 'fechamento', 'estoque-graos', 'barter-contratos',
  'valor-rebanho', 'dre', 'painel-consultor',
  'fornecedores', 'contas-bancarias',
  /* PATR-01 (Chat 30/10): Cadastros › Patrimônio, gestor e financeiro editam */
  'patrimonio',
  /* FOLHA-01 · PR B: a Folha de pagamento (gestor e financeiro; e, por cima, a marca 'folha' do banco — D5) */
  'folha-pagamento',
];

/**
 * A EVOLUÇÃO DO REBANHO — PEC-ABAS-01 (Gabriel 05/11/2026: "a Evolução no ano é LIBERADA para os perfis de cliente, no menu e na aba"):
 * a Evolução no ano (item de menu e 4ª aba da Pecuária) e o mês dela (Evolução por Categoria, que se abre clicando o mês), no nível
 * das outras abas da Pecuária: gestor e financeiro. Campo e leitura seguem fora (a decisão de 06/10 da Produção; e eles não veem meta).
 */
export const TELAS_DA_EVOLUCAO: readonly V2Section[] = ['conferencia-mensal', 'evolucao-categoria'];

/**
 * AS TELAS DO GESTOR DO CLIENTE — PERFIL-GESTOR-01 (Gabriel 16/11/2026: "a Amanda tem que ter acesso a QUASE TUDO"). O gestor VÊ e
 * EDITA todas as telas do cliente: Visão geral, Produção, Financeiro, Planejamento, Executivo e os Cadastros do cliente. Estas são as
 * que ele ganha além das que já tinha (`TELAS_DO_FINANCEIRO`, OC, Evolução); financeiro, campo e leitura seguem 'nao' nelas.
 * ⚠ FICAM SÓ COM O CONSULTOR (sem a marca): Plano de contas, Aliases de subcentro, os dois rateios, Auditoria, Validar e Configurações.
 * ⚠ A GRADE META segue só do admin: no Planejamento o gestor entra, mas criar/editar meta continua barrado por `EDITA_META` (abaixo),
 *   onde a tela o consulta (a grade do Fluxo de caixa e a linha de meta da Pecuária).
 */
export const TELAS_DO_GESTOR: readonly V2Section[] = [
  'home', 'rebanho-home', 'mapa-pastos', 'mapa-geo-pastos', 'lotes', 'chuvas', 'chuvas-lancamento', 'lancamentos-agricultura',
  'painel-periodo',
  /* do Planejamento, SÓ as que respeitam a trava da meta (`EDITA_META`) — Gabriel 16/11: GMD, Preços, Áreas META e Lançamentos META
     zoo (o "Lançar meta" cria sem consultar a trava) entram quando a respeitarem */
  'planejamento-home', 'lancamentos-meta-fin',
  'fechamento-periodo', 'indicadores-zoot',
  'config-fazendas', 'produtores', 'contabilidade', 'safras', 'locais-estoque', 'dividendos',
  /* REBANHO-ORGAO-01 F3 v3 (D3, Gabriel 27/11: "o gestor do cliente vê e edita"): a Declaração ao órgão — só o gestor (e o proprietário) */
  'declaracao-orgao',
];
const SO_GESTOR: Record<PerfilCliente, NivelTela> = { proprietario: 'editar', gestor_cliente: 'editar', financeiro: 'nao', campo: 'nao', leitura: 'nao' };

export const NIVEL_POR_TELA: Partial<Record<V2Section, Record<PerfilCliente, NivelTela>>> = {
  /* BPO-APROVACAO-01 P1: o gestor e o financeiro VEEM a fila (decidir é do aprovador marcado — o banco recusa os outros) */
  'aprovar-pagamentos': { proprietario: 'ver', gestor_cliente: 'ver', financeiro: 'ver', campo: 'nao', leitura: 'nao' },
  'operacoes-comerciais': GESTOR_E_FINANCEIRO,
  [TELA_OPERACAO_COMERCIAL]: GESTOR_E_FINANCEIRO,
  ...Object.fromEntries(TELAS_DO_FINANCEIRO.map((t) => [t, GESTOR_E_FINANCEIRO])),
  ...Object.fromEntries(TELAS_DA_EVOLUCAO.map((t) => [t, GESTOR_E_FINANCEIRO])),
  ...Object.fromEntries(TELAS_DO_GESTOR.map((t) => [t, SO_GESTOR])),
};

const PERFIS: readonly string[] = ['proprietario', 'gestor_cliente', 'financeiro', 'campo', 'leitura'];
function ehPerfilCliente(p: string | null | undefined): p is PerfilCliente {
  return !!p && PERFIS.includes(p);
}
function ehGrupoAcesso(g: string): g is GrupoAcesso {
  return Object.prototype.hasOwnProperty.call(MATRIZ_ACESSO, g);
}

/* Onde cada tela mora e se esta' liberada — lido do PROPRIO menu (nenhuma segunda lista). Tela que nao e' item de menu (rota
   interna, legado, drill) NAO tem marca: so' o admin a abre. */
let indice: Map<V2Section, { grupo: GrupoAcesso; liberada: boolean }> | null = null;
function infoDaTela(tela: V2Section): { grupo: GrupoAcesso; liberada: boolean } | null {
  if (!indice) {
    const m = new Map<V2Section, { grupo: GrupoAcesso; liberada: boolean }>();
    m.set('home', { grupo: 'home', liberada: HOME_LIBERADA_CLIENTES });
    m.set(TELA_OPERACAO_COMERCIAL, { grupo: 'rebanho', liberada: OPERACAO_COMERCIAL_LIBERADA_CLIENTES });
    m.set('evolucao-categoria', { grupo: 'rebanho', liberada: EVOLUCAO_CATEGORIA_LIBERADA_CLIENTES });
    m.set('chuvas-lancamento', { grupo: 'rebanho', liberada: CHUVAS_LANCAMENTO_LIBERADA_CLIENTES });
    for (const g of NAV_GRUPOS) {
      if (!ehGrupoAcesso(g.id)) continue;
      for (const sec of g.drawer) for (const item of sec.itens) m.set(item.id, { grupo: g.id, liberada: item.liberadaClientes === true });
    }
    indice = m;
  }
  return indice.get(tela) ?? null;
}

/**
 * A META SE LE^; SO' O ADMIN A CRIA OU EDITA — ACESSOS-FIN-03 (Gabriel, 06/10/2026, substitui a parte de meta do ACESSOS-FIN-02):
 * "O financeiro tem acesso a tudo. Só a criação da meta — onde eu coloco valor de meta no fluxo de caixa, lançar rebanho,
 * nascimento, morte, área, tudo da meta — por enquanto sou só eu. Nem o dono, nem o financeiro, nem o campo. […] O financeiro pode
 * ver a meta do período no PC-100; ali ele não consegue editar nem mudar nada. Não adianta bloquear tanto assim."
 *
 * DUAS PERGUNTAS SEPARADAS, as duas aqui; a tela so' consulta (`usePodeVerMeta`, `usePodeEditarMeta`):
 *      perfil            ver meta   editar meta
 *      admin             S          S
 *      proprietario      S          N
 *      gestor_cliente    S          N
 *      financeiro        S          N
 *      campo             N          N
 *      leitura           N          N
 * ⚠ VER: a opcao Meta dos controles de cenario (PC-100, Fluxo Caixa, DRE, Pecuária › Lançamentos) fica acesa para quem ve^; para
 *   quem nao ve^, APAGADA com `MOTIVO_SEM_META`, e quem chega com "meta" gravado cai em Realizado.
 * ⚠ EDITAR: onde a meta se cria, altera ou apaga (a grade META do Fluxo Caixa — que e' a grade do Planejamento —, a linha de meta
 *   em Pecuária › Lançamentos), quem nao edita ve^ em LEITURA, com os gestos de gravacao APAGADOS e `MOTIVO_META_SO_ADMIN`.
 * ⚠ E' O QUE A TELA OFERECE: o banco nao distingue perfil, e as telas buscam a meta mesmo sem mostrar — a trava e' o 01F.
 */
export const VE_META: Record<PerfilCliente, boolean> = { proprietario: true, gestor_cliente: true, financeiro: true, campo: false, leitura: false };
/** Nenhum perfil de CLIENTE edita meta: so' o admin do AGROinBLUE. Linha escrita para a decisao ser uma celula, como as outras. */
export const EDITA_META: Record<PerfilCliente, boolean> = { proprietario: false, gestor_cliente: false, financeiro: false, campo: false, leitura: false };
export const MOTIVO_SEM_META = 'meta: só para quem tem o Planejamento';
export const MOTIVO_META_SO_ADMIN = 'meta: só o administrador edita';
export function podeVerMeta(perfil: string | null | undefined, isAdmin: boolean): boolean {
  if (isAdmin) return true;
  if (!ehPerfilCliente(perfil)) return false;
  return VE_META[perfil];
}
export function podeEditarMeta(perfil: string | null | undefined, isAdmin: boolean): boolean {
  if (isAdmin) return true;
  if (!ehPerfilCliente(perfil)) return false;
  return EDITA_META[perfil];
}

/**
 * O NIVEL DE ACESSO de uma pessoa a uma tela.
 * - admin do AGROinBLUE: 'editar' em tudo, como sempre (inclusive `validar` e as telas fora do menu).
 * - nao admin: tela sem a marca `liberadaClientes` -> 'nao', qualquer que seja o perfil; liberada -> a excecao da tela
 *   (`NIVEL_POR_TELA`), se houver; senao a matriz perfil × grupo.
 * - perfil desconhecido ou nulo -> 'nao' em tudo.
 */
/** BPO-APROVACAO-01 P1 — telas que só aparecem no menu do cliente com o BPO LIGADO (o admin vê sempre: é ele quem liga). */
export const TELAS_SO_COM_BPO: readonly V2Section[] = ['aprovar-pagamentos'];
/** o que o menu sabe do cliente além do perfil (lido uma vez por cliente) */
export interface ContextoDoMenu {
  bpoAtivo?: boolean;
  /** FOLHA-01 · PR B (D5): as telas que o banco esconde desta pessoa neste cliente (a Folha sem `folha_ok`); só o menu filtra por ela */
  ocultas?: ReadonlySet<V2Section>;
}

export function nivelDaTela(perfil: string | null | undefined, isAdmin: boolean, tela: V2Section, ctx: ContextoDoMenu = {}): NivelTela {
  if (isAdmin) return 'editar';
  /* BPO-APROVACAO-01 P1: sem o BPO ligado no cliente, a tela não existe para o perfil de cliente — no menu, no drawer e na ROTA */
  if (TELAS_SO_COM_BPO.includes(tela) && ctx.bpoAtivo !== true) return 'nao';
  const info = infoDaTela(tela);
  if (!info || !info.liberada) return 'nao';
  if (!ehPerfilCliente(perfil)) return 'nao';
  return NIVEL_POR_TELA[tela]?.[perfil] ?? MATRIZ_ACESSO[info.grupo][perfil];
}

/** A pessoa ve^ este item do menu? UI-VARREDURA-01 L5 (Gabriel 03/11/2026): item "em construção" NAO aparece para ninguem, nem
 *  para o admin — volta ao menu quando a tela existir (basta tirar o `emConstrucao` do item). A secao que fica sem item some. */
export const itemVisivel = (perfil: string | null | undefined, isAdmin: boolean, item: NavItem, ctx: ContextoDoMenu = {}): boolean =>
  !item.emConstrucao && !item.escondido && !(ctx.ocultas?.has(item.id)) && nivelDaTela(perfil, isAdmin, item.id, ctx) !== 'nao';

/** As secoes do drawer de um grupo, so' com os itens visiveis; a secao sem item some.
 *  FOLHA-01 · PR B (D5): `ctx.ocultas` = as telas que o BANCO diz que esta pessoa nao ve^ neste cliente (hoje so' a Folha, pelo `folha_ok`) —
 *  quem le^ o banco e' o hospedeiro do menu; aqui so' se filtra. */
export function secoesVisiveis(perfil: string | null | undefined, isAdmin: boolean, grupo: NavGrupo, ctx: ContextoDoMenu = {}): NavGrupo['drawer'] {
  return grupo.drawer
    .map((sec) => ({ ...sec, itens: sec.itens.filter((i) => itemVisivel(perfil, isAdmin, i, ctx)) }))
    .filter((sec) => sec.itens.length > 0);
}

/** Os grupos da lateral: o grupo sem nenhum item visivel some. `soAdmin` continua valendo (o grupo Validar). */
export function gruposVisiveis(perfil: string | null | undefined, isAdmin: boolean, ctx: ContextoDoMenu = {}): NavGrupo[] {
  return NAV_GRUPOS.filter((g) => (!g.soAdmin || isAdmin) && secoesVisiveis(perfil, isAdmin, g, ctx).length > 0);
}

/** ACESSOS-OC-01 — a tela de ENTRADA de quem nao tem a 'home': Lançamentos Financeiros, para quem a tem. Liberar uma tela
 *  que vem antes dela no menu (a lista de Operações Comerciais) nao muda onde a pessoa entra; so' na falta dela vale a
 *  primeira permitida na ordem do menu. */
export const TELA_DE_ENTRADA_PREFERIDA: V2Section = 'financeiro-lanc';

/**
 * A PRIMEIRA TELA PERMITIDA, na ordem do menu: a Visao Geral, depois os grupos de cima para baixo. E' onde cai quem nao tem a
 * 'home' (no piloto, o financeiro cai em Lancamentos Financeiros). `null` = nenhuma tela liberada para o perfil.
 * Item "em construção" nao conta: ele nao tem tela.
 */
export function primeiraTelaPermitida(
  perfil: string | null | undefined,
  isAdmin: boolean,
  preferida: V2Section = TELA_DE_ENTRADA_PREFERIDA,
): V2Section | null {
  if (nivelDaTela(perfil, isAdmin, 'home') !== 'nao') return 'home';
  if (nivelDaTela(perfil, isAdmin, preferida) !== 'nao') return preferida;
  for (const g of gruposVisiveis(perfil, isAdmin)) {
    for (const sec of secoesVisiveis(perfil, isAdmin, g)) {
      const item = sec.itens.find((i) => !i.emConstrucao);
      if (item) return item.id;
    }
  }
  return null;
}
