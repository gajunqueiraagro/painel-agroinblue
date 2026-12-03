/**
 * navGrupos.ts — Fonte única de verdade para a navegação do /v2
 * Atualizado com estrutura completa do módulo Financeiro.
 */
// PR-CLEANUP-REFERENCIAS-OPERACIONAIS-01 — import de FEATURE_FLAGS removido: o unico
// consumidor era o item condicional 'mesa-operacional', agora fora do menu.

export type V2Section =
  | 'home'
  // rebanho
  | 'rebanho-home' | 'pastos' | 'chuvas' | 'chuvas-lancamento' | 'lancamentos-zoot'
  | 'operacoes-comerciais'
  | 'operacao-comercial'   // a tela propria da Operacao Comercial (ACESSOS-OC-01/02): so' os modais da OC, sem item de menu
  | 'mapa-pastos' | 'fechamento' | 'meta-gmd' | 'mapa-geo-pastos' | 'lotes'
  | 'conferencia-lancamentos' | 'conferencia-mensal'
  | 'resumo-pastos' | 'evolucao-categoria' | 'auditoria-tecnica'
  | 'auditoria-zoot' | 'valor-rebanho' | 'indicadores-zoot'
  | 'declaracao-orgao'   // REBANHO-ORGAO-01 F3 — a declaração do rebanho ao órgão estadual (IAGRO/e-Saniagro)
  // financeiro — visão geral
  | 'financeiro-home' | 'financeiro-dashboard' | 'fluxo-caixa'
  | 'rateio-adm' | 'importacao-extratos' | 'importacao-custeio-txt' | 'recorrencias'
  // FOLHA-01 · PR B — a folha de pagamento (irmã de Recorrências)
  | 'folha-pagamento'
  | 'painel-periodo'
  | 'contas-a-pagar-receber'
  | 'importacao-lanc-excel'
  // financeiro — lançamentos
  | 'financeiro-lanc' | 'contratos'
  // BPO-APROVACAO-01 — a fila do aprovador
  | 'aprovar-pagamentos'
  // FIN-VISAO-GERAL-01 PR 3 — a Visão Geral do Financeiro (topo do grupo)
  | 'fin-visao-geral'
  // financeiro — conciliação
  | 'conciliacao' | 'conciliacao-extrato' | 'extrato-gerencial' | 'visao-consolidada' | 'saldos-mensais'
  // financeiro — financiamentos
  | 'financiamentos' | 'painel-financiamentos'
  // PARCELAMENTOS-01 (Gabriel 03/12 11:09) — compras parceladas · consórcios · seguros, fora dos Financiamentos (só crédito)
  | 'parcelamentos'
  // financeiro — fiscal (LIVRO CAIXA F2)
  | 'livro-caixa'
  // financeiro — cadastros
  | 'contas-bancarias' | 'fornecedores' | 'plano-contas' | 'dividendos'
  | 'subcentro-aliases' | 'safras' | 'rateio-admin' | 'locais-estoque'
  // cadastros — patrimônio (PATR-01: máquinas, estruturas, pastagens e terra)
  | 'patrimonio'
  // cadastros — produtores (FISCAL onda 1: titulares, IE, participação na fazenda, acordos de rateio)
  | 'produtores'
  // cadastros — CONTADOR-CONTATOS-01: o escritório de contabilidade do cliente e os contatos por área
  | 'contabilidade'
  // financeiro — análise
  | 'analise-trimestral' | 'financeiro-caixa' | 'fluxo-anual'
  // planejamento (IDs legados preservados)
  | 'planejamento-home' | 'meta-cenario' | 'meta-metas' | 'meta-consolidacao'
  | 'meta-precos' | 'fluxo-caixa-meta'
  | 'areas-meta'
  | 'painel-consultor' | 'auditoria-anual' | 'painel-anual'
  // mobile
  | 'atalhos-campeiro' | 'atalhos-financeiro'
  // config
  | 'configuracoes'
  | 'config-clientes'
  | 'config-fazendas'
  | 'config-bancario'
  | 'config-auditoria'
  | 'config-acessos'         // ACESSOS-TELA-01 — quem entra em cada cliente; SO' ADMIN (sem a marca `liberadaClientes`)
  // ── PR Reorganização — sections novas (placeholders / sem regression) ──
  | 'lancamentos-meta-zoo'   // (em construção) — futura variante de lancamentos-zoot filtrada por META
  | 'lancamentos-meta-fin'   // (em construção) — futura variante de financeiro-lanc filtrada por META
  | 'dre-executivo'          // (em construção)
  | 'dre'                    // PR-DRE-LAVOURA-01 — a grade unica do DRE da lavoura
  /* ⚠ AS DUAS ABAIXO NAO ESTAO MAIS NO MENU (PR-DRE-LAVOURA-02) e nao tem mais tela: o V2Index
     as redireciona para 'dre'. Ficam no tipo porque sao o que um link antigo ou um
     `sessionStorage` residual ainda dizem — apagar do tipo tornaria o redirect impossivel. */
  | 'dre-cultura'            // LEGADO -> 'dre'
  | 'painel-safra'           // LEGADO -> 'dre'
  | 'divergencias'           // (em construção)
  | 'logs'                   // (em construção)
  | 'validacoes'             // (em construção)
  /* ⚠ AS QUATRO ABAIXO NAO TEM ROTA e nao devem ganhar uma sem tela por tras. Existem
     porque `NavItem.id` e' tipado como V2Section e o menu anuncia o rumo do produto
     (PR-NAV-PRODUCAO-01): sao itens `emConstrucao`, nao clicaveis. Ficam FORA de
     SECTION_TO_GROUP e de SECTION_PERIODO de proposito — os tres mapas sao `Partial`,
     entao ausencia ali nao quebra nada. */
  | 'lancamentos-agricultura' | 'lancamentos-silvicultura'
  | 'barter-contratos'       // PR-AGRI-BARTER-TELA-A — a operação comercial da lavoura
  | 'estoque-graos'          // PR-ESTOQUE-GRAOS-F1 — o grão em mãos, entre a colheita e a venda
  | 'agricultura-home' | 'silvicultura-home'
  /* ── VALIDAR — PR-VALIDAR-01. Tres telas do v1 embutidas como estao, visiveis so' para
     quem e' admin do AGROinBLUE. Elas nao sao produto do cliente: sao a bancada de quem
     confere o produto, e por isso vivem num grupo proprio em vez de espalhadas. */
  | 'validar-trimestral' | 'validar-operacao' | 'validar-precos'
  | 'fechamento-periodo'    // Marco 2.4 — cockpit Fechamento do Período
  | 'executive-preview';    // FASE 3 / PR3.3A — sandbox isolado do ExecutiveSlide (fake data)

export type ItemStatus = 'ready' | 'needs-wrapper';

/** UI-VARREDURA-01 L5 — o grupo de ATIVIDADE de uma seção ou item do menu, com o MESMO código de `atividade_familias.grupo_menu`
 *  (MAPA-ATIVIDADES-01, Code 6; fonte única `fn_cliente_atividades_liberadas`). Sem a marca = sempre aparece. Ainda SEM efeito: o
 *  filtro (L5b) lê a função do Code 6. Grupos comuns (Financeiro, Planejamento, Executivo, Auditoria, Cadastros) não levam marca. */
export type GrupoDaAtividade = 'pecuaria' | 'agricultura' | 'silvicultura';

export interface NavItem {
  id: V2Section;
  label: string;
  status: ItemStatus;
  primary?: boolean;
  /* Area anunciada e ainda nao construida. UI-VARREDURA-01 L5 (Gabriel 03/11/2026): NAO aparece no menu (`itemVisivel`),
     para ninguem; o item fica aqui marcado e volta quando a tela existir. Nao e' `status`, que fala de wrapper de rota. */
  emConstrucao?: boolean;
  /**
   * A tela esta' LIBERADA PARA CLIENTES — ACESSOS-02a. Sem a marca, so' o admin do AGROinBLUE a ve^ e a abre, qualquer que seja
   * o perfil do membro. O piloto comecou com o MINIMO (04/10/2026, tres telas) e libera aos poucos: a lista de OCs (ACESSOS-OC-01)
   * e as 16 telas do trabalho do financeiro (ACESSOS-FIN-01, 06/10/2026 — a lista e' `TELAS_DO_FINANCEIRO`, em `acessoTelas.ts`).
   * ⚠ A MARCA NAO DECIDE SOZINHA: liberada, a tela ainda passa pela matriz perfil × grupo. Quem responde "esta pessoa acessa
   *   esta tela?" e' UM dono, `nivelDaTela` (`src/v2/lib/acessoTelas.ts`); menu e rota so' consultam.
   */
  liberadaClientes?: boolean;
  /** ESCONDIDO DO MENU — PERFIL-GESTOR-01 (limpeza, Gabriel 16/11/2026: "esconder antes de apagar"). Sai do menu para TODOS, inclusive
   *  o admin; a tela, a rota e o código ficam (o admin ainda abre pelo endereço). Só para tela sem uso ou repetida, à espera de
   *  remover depois. Não muda quem PODE abrir: isso segue com `nivelDaTela`. */
  escondido?: boolean;
  /** o grupo de atividade do item (só nos itens do "Lançar"; os demais herdam o da seção) */
  grupoDaAtividade?: GrupoDaAtividade;
}

/** A Visao Geral ('home') nao e' item do `NAV_GRUPOS` (e' o botao do topo da lateral), entao a marca dela mora aqui, ao lado da
 *  lista. NAO liberada no piloto (ACESSOS-02a). PERFIL-GESTOR-01 (Gabriel 16/11/2026): LIBERADA — so' o GESTOR a ve^ (a linha dela
 *  em `NIVEL_POR_TELA`), e ele entra por ela; os outros perfis seguem entrando na primeira tela permitida. */
export const HOME_LIBERADA_CLIENTES = true;

/**
 * A TELA PROPRIA DA OPERACAO COMERCIAL — ACESSOS-OC-01. E' onde a OC (compra, venda, abate) abre: os tres modais, sem os cards,
 * a lista e os formularios de rebanho de `lancamentos-zoot`. Nao e' item de menu (chega-se a ela abrindo ou criando uma OC),
 * entao a marca de liberada mora aqui, ao lado da da 'home'. Quem decide o nivel de cada perfil e' o dono (`nivelDaTela`).
 */
export const TELA_OPERACAO_COMERCIAL: V2Section = 'operacao-comercial';
export const OPERACAO_COMERCIAL_LIBERADA_CLIENTES = true;

/**
 * A EVOLUÇÃO POR CATEGORIA (o mês, nível 2 da Evolução no ano) — PEC-ABAS-01 (Gabriel 05/11/2026: "a Evolução no ano é LIBERADA para
 * os perfis de cliente, no menu e na aba"). Não é item de menu (abre-se clicando o mês), então a marca mora aqui; o nível é o das
 * outras abas da Pecuária (`TELAS_DO_FINANCEIRO`): gestor e financeiro.
 */
export const EVOLUCAO_CATEGORIA_LIBERADA_CLIENTES = true;

/**
 * O LANÇAR DA CHUVA (`chuvas-lancamento`) — PERFIL-GESTOR-01. Não é item de menu (abre-se pelo "Lançar" da tela Chuvas), então a
 * marca mora aqui. Sem ela, quem tem a tela Chuvas a veria SEM o botão Lançar (o V2Index só passa o `onLancar` a quem abre esta).
 */
export const CHUVAS_LANCAMENTO_LIBERADA_CLIENTES = true;

export interface NavSecao {
  /* Vazio = secao SEM cabecalho. Usado por "Fechamento Área", que deixou de ser
     exclusivo da pecuaria e por isso nao mora sob nenhum dos escopos. */
  titulo: string;
  itens: NavItem[];
  /** o grupo de atividade da seção inteira (ver `GrupoDaAtividade`) */
  grupoDaAtividade?: GrupoDaAtividade;
}

export interface NavGrupo {
  id: string;
  label: string;
  drawer: NavSecao[];
  /**
   * O grupo só existe para o admin do AGROinBLUE — PR-VALIDAR-01.
   *
   * ⚠ VISIBILIDADE NÃO É PERMISSÃO, e as duas moram em lugares diferentes: quem decide o
   * que pode ser lido é a RLS do banco; isto aqui decide o que se OFERECE. Um menu que
   * anuncia uma tela que o banco recusaria seria pior que não anunciá-la.
   */
  soAdmin?: boolean;
}

export const NAV_GRUPOS: NavGrupo[] = [

  // ── REBANHO ────────────────────────────────────────────────────────────────
  /* ⚠ SO ROTULO E ESTRUTURA MUDARAM (PR-NAV-PRODUCAO-01). O `id` do grupo continua
     'rebanho' e todos os `id` de item continuam os mesmos: rota, URL e envelope
     intactos. SECTION_TO_GROUP segue apontando para 'rebanho' — trocar aquela chave
     seria trocar identificador, que este PR nao faz.
     ⚠ AS TELAS NAO MUDARAM. "Fechamento Área" abre a MESMA tela que so sabe de
     pastos; o rename antecipa o escopo, nao o implementa. */
  {
    id: 'rebanho',
    label: 'Produção',
    drawer: [
      {
        titulo: 'Lançar',
        itens: [
          { id: 'lancamentos-zoot',          label: 'Pecuária',     status: 'ready', primary: true, liberadaClientes: true, grupoDaAtividade: 'pecuaria' },
          { id: 'lancamentos-agricultura',   label: 'Agricultura',  status: 'ready', liberadaClientes: true, grupoDaAtividade: 'agricultura' },
          { id: 'lancamentos-silvicultura',  label: 'Silvicultura', status: 'ready', emConstrucao: true, grupoDaAtividade: 'silvicultura' },
        ],
      },
      {
        /* SEM CABECALHO, e e' o ponto: o fechamento deixou de ser exclusivo da
           pecuaria, entao pendura-lo sob "Pecuária" diria o contrario. */
        titulo: '',
        itens: [
          { id: 'fechamento', label: 'Fechamento área', status: 'ready', primary: true, liberadaClientes: true },
        ],
      },
      {
        titulo: 'Pecuária',
        grupoDaAtividade: 'pecuaria',
        itens: [
          { id: 'rebanho-home',            label: 'Visão geral',          status: 'ready', liberadaClientes: true },
          { id: 'conferencia-lancamentos', label: 'Lançamentos',          status: 'ready', liberadaClientes: true },
          { id: 'operacoes-comerciais',    label: 'Operações comerciais', status: 'ready', primary: true, liberadaClientes: true },
          { id: 'conferencia-mensal',      label: 'Evolução no ano',      status: 'ready', liberadaClientes: true },
          { id: 'mapa-pastos',             label: 'Mapa de pastos',       status: 'ready', liberadaClientes: true },
          { id: 'mapa-geo-pastos',         label: 'Geo pastos',           status: 'ready', liberadaClientes: true },
          /* LOTES-03 F1 (Gabriel 06/11): o cadastro de lotes por assistente + a ficha (mock lotes-03-assistente.html) */
          { id: 'lotes',                   label: 'Lotes',                status: 'ready', liberadaClientes: true },
          /* REBANHO-ORGAO-01 F3 v3 (mock v3 aprovado 27/11): maio e novembro, a declaração ao órgão de defesa (MS: IAGRO). D3 (Gabriel 27/11):
             o gestor do cliente vê e edita (`TELAS_DO_GESTOR`, acessoTelas.ts); financeiro, campo e leitura não abrem. */
          { id: 'declaracao-orgao',        label: 'Declaração ao órgão',  status: 'ready', liberadaClientes: true },
          { id: 'chuvas',                  label: 'Chuvas',               status: 'ready', liberadaClientes: true },
        ],
      },
      {
        /* ⚠ O BARTER ENTRA AQUI, ao lado de "Operações Comerciais" da Pecuária logo acima: ele
           É a operação comercial da lavoura. Nasce da colheita (Lançar › Agricultura) e só
           termina no Financeiro, quando se materializa — pendurá-lo lá poria a origem no lugar
           errado. */
        titulo: 'Agricultura',
        grupoDaAtividade: 'agricultura',
        itens: [
          { id: 'agricultura-home', label: 'Visão geral', status: 'ready', emConstrucao: true },
          /* ⚠ O ESTOQUE VEM ANTES DO BARTER (decisão do Gabriel). A primeira ordem seguia o
             caminho do grão — colheita, barter, sobra —, mas o menu não é uma linha do tempo: é
             onde se procura. O estoque é a pergunta de todo dia ("quanto tenho para vender?") e
             o barter é o contrato que se abre de vez em quando. */
          { id: 'estoque-graos', label: 'Estoque de grãos', status: 'ready', liberadaClientes: true },
          { id: 'barter-contratos', label: 'Barter', status: 'ready', liberadaClientes: true },
        ],
      },
      {
        titulo: 'Silvicultura',
        grupoDaAtividade: 'silvicultura',
        itens: [
          { id: 'silvicultura-home', label: 'Visão geral', status: 'ready', emConstrucao: true },
        ],
      },
    ],
  },

  // ── FINANCEIRO ─────────────────────────────────────────────────────────────
  {
    id: 'financeiro',
    label: 'Financeiro',
    drawer: [
      {
        titulo: 'Operação',
        itens: [
          /* FIN-VISAO-GERAL-01 PR 3 — no TOPO do Financeiro, com o mesmo acesso de Lançamentos Financeiros. O "Dashboard Financeiro"
             (Gestão) fica onde está até a homologação desta. */
          { id: 'fin-visao-geral',     label: 'Visão geral',             status: 'ready', liberadaClientes: true },
          { id: 'financeiro-lanc',     label: 'Lançamentos financeiros', status: 'ready', liberadaClientes: true },
          /* BPO-APROVACAO-01 — o BPO nasce DESLIGADO (Gabriel 17/11 11:42): por ora só o admin vê; abrir ao aprovador do NJ vai com o OK de ligar */
          /* BPO-APROVACAO-01 P1 (piloto Vera): liberada ao gestor e ao financeiro do cliente, mas o item só aparece onde o BPO está LIGADO
             (`TELAS_SO_COM_BPO`, acessoTelas); quem decide segue sendo o banco (a marca de aprovador) */
          { id: 'aprovar-pagamentos',  label: 'Aprovar pagamentos',      status: 'ready', liberadaClientes: true },
          { id: 'conciliacao',         label: 'Conciliação bancária',    status: 'ready', liberadaClientes: true },
          /* ⚠ A TELA NOVA ENTRA AO LADO DAS VELHAS, e nao no lugar delas —
             FIN-CONCIL-PORTAR-01, rodada 1. Ela leva "(novo)" no rotulo porque
             conviver sem dizer qual e' qual faria o operador escolher no escuro.
             As velhas e este "Extrato Gerencial" saem na rodada 2, depois da
             homologacao. */
          { id: 'visao-consolidada',   label: 'Visão consolidada',       status: 'ready', liberadaClientes: true },
          // PR-CLEANUP-MESA-CLASSIFICACAO-01 — 'mesa-classificacao' saiu do menu. O fluxo
          // vigente e' Conciliação Bancária → Importar Banco / Enriquecer / Conciliação.
          // PR-CLEANUP-REFERENCIAS-OPERACIONAIS-01 — 'mesa-operacional' saiu do menu junto com
          // o tipo, o mapa de grupo e a rota. O item era condicionado a
          // FEATURE_FLAGS.MESA_OPERACIONAL_V2, que estava ATIVA no ambiente da Vercel apesar de
          // ausente nos .env do repo; sem este item a flag deixa de ter qualquer consumidor e
          // VITE_MESA_OPERACIONAL_V2=true nao reativa mais nada.
          /* ⚠ ROTULO CURTO POR MEDIDA, nao por gosto. A tela se chama "Parcelamentos e
             Financiamentos" (breadcrumb e titulo), mas o nome inteiro nao cabe aqui: o
             drawer e' `w-60` (240px), menos `px-2` do nav e `px-3` do item sobram 200px, e
             este item e' `needs-wrapper` — leva um ponto de 6px mais `gap-2`, entao sobram
             186px. Sao 30 caracteres em 12px contra os 23 do item mais longo de hoje
             ("Lançamentos Financeiros"), que dispoe de 200px por nao ter o ponto: 30% mais
             texto em 7% menos espaco. O `truncate` do span cortaria justamente
             "Financiamentos", a palavra pela qual o operador conhece a tela. */
          { id: 'financiamentos',      label: 'Financ. e parcelamentos', status: 'needs-wrapper', liberadaClientes: true },
          /* PARCELAMENTOS-01 (Gabriel 03/12 11:09) — a tela das compras parceladas, consórcios e seguros; o rótulo de cima vira
             "Financiamentos" quando o @Code 2 travar a tela dele no crédito (combinado na FILA) */
          { id: 'parcelamentos',       label: 'Parcelamentos',           status: 'needs-wrapper', liberadaClientes: true },
          { id: 'contratos',           label: 'Contratos',               status: 'needs-wrapper', liberadaClientes: true },
          /* FOLHA-01 · PR B (D5, Gabriel 19/11 07:07): só quem tem a marca 'folha' no cliente (`folha_ok`) vê o item — o filtro mora no
             `secoesVisiveis` (`ocultas`), alimentado pelo V2ContextDrawer; o admin vê sempre (o `folha_ok` dele é verdadeiro).
             LUGAR (Gabriel 24/11 14:09): logo abaixo de Contratos — Contratos tem dado (25 contratos, 155 lançamentos) e fica. */
          { id: 'folha-pagamento',     label: 'Folha de pagamento',      status: 'ready', liberadaClientes: true },
          { id: 'recorrencias',        label: 'Recorrências',            status: 'ready', liberadaClientes: true },
          // PR-IMPORT-EXCEL-LANC-01 — planilha no vocabulário DO CLIENTE (de-para de plano
          // de contas). Distinta de 'Importação Extratos', que exige o formato AGROinBLUE.
        ],
      },
      {
        titulo: 'Gestão',
        itens: [
          { id: 'financeiro-dashboard',  label: 'Dashboard financeiro',  status: 'needs-wrapper', escondido: true },
          { id: 'fluxo-caixa',           label: 'Fluxo de caixa',           status: 'needs-wrapper', liberadaClientes: true },
          { id: 'rateio-adm',            label: 'Rateio ADM',            status: 'needs-wrapper', escondido: true },
          /* A mesma leitura do Extrato Gerencial, com o recorte do fechamento — FIN-PAINEL-SAFRA-01.
             Fica em Gestão, e não em Conciliação, porque Conciliação é operação de UMA conta num
             mês; aqui a pergunta é por safra, ano ou datas, com todas as contas. */
          { id: 'painel-periodo',        label: 'Painel por período',    status: 'ready', liberadaClientes: true },
          /* ⚠ FICA EM GESTÃO, AO LADO DO PAINEL POR PERÍODO, e não em Operação — PR-CPR-2A.
             Operação é o que se faz numa conta e num mês; aqui a pergunta é "o que vence,
             quando, somando todas as contas", que é a mesma família do Painel por Período:
             leitura de compromisso, não lançamento. */
          { id: 'contas-a-pagar-receber', label: 'Contas a pagar/receber', status: 'ready', liberadaClientes: true },
          { id: 'painel-financiamentos', label: 'Painel financiamentos', status: 'needs-wrapper', liberadaClientes: true },
        ],
      },
      {
        /* LIVRO CAIXA F2 (mock aprovado 29/11 12:49) — o mock diz "Fiscal › Livro Caixa"; não há grupo Fiscal no menu, então a seção
           Fiscal nasce no Financeiro (decisão aberta no relatório). Sem `liberadaClientes`: só o admin abre até o Gabriel liberar. */
        titulo: 'Fiscal',
        itens: [
          { id: 'livro-caixa', label: 'Livro caixa', status: 'ready' },
        ],
      },
    ],
  },

  // ── PLANEJAMENTO ───────────────────────────────────────────────────────────
  {
    id: 'planejamento',
    label: 'Planejamento',
    drawer: [
      {
        titulo: 'Planejamento',
        itens: [
          { id: 'lancamentos-meta-zoo', label: 'Lançamentos META zoo',       status: 'ready' },
          { id: 'lancamentos-meta-fin', label: 'Lançamentos META financeiro', status: 'ready', liberadaClientes: true },
          { id: 'meta-gmd',             label: 'GMD META',                    status: 'ready' },
          { id: 'meta-precos',          label: 'Preços META',                 status: 'ready' },
          { id: 'areas-meta',           label: 'Áreas META',                  status: 'ready' },
        ],
      },
      {
        titulo: 'Gestão',
        itens: [
          { id: 'planejamento-home', label: 'Visão geral do planejamento', status: 'ready', liberadaClientes: true },
        ],
      },
    ],
  },

  // ── EXECUTIVO ──────────────────────────────────────────────────────────────
  {
    id: 'executivo',
    label: 'Executivo',
    drawer: [
      {
        titulo: 'Visão executiva',
        itens: [
          { id: 'painel-consultor',    label: 'PC-100',                       status: 'ready', liberadaClientes: true },
          { id: 'fechamento-periodo',  label: 'Fechamento do período',        status: 'ready', liberadaClientes: true },
          { id: 'indicadores-zoot',    label: 'Indicadores',                  status: 'needs-wrapper', liberadaClientes: true },
          { id: 'valor-rebanho',       label: 'Evolução patrimonial',         status: 'needs-wrapper', liberadaClientes: true },
          /* ⚠ A GRADE UNICA DA LAVOURA — compara as culturas da safra, abre os centros e, no
             clique do cabecalho de uma cultura, vira o painel dela (Resultado, Producao,
             Historico). E' a unica porta do DRE agricola desde o PR-DRE-LAVOURA-02. */
          { id: 'dre',                 label: 'DRE',                          status: 'ready', liberadaClientes: true },
          /* ⚠ "DRE por cultura" E "Painel da Safra" SAIRAM NO PR-DRE-LAVOURA-02, e nao por
             arrumacao: a grade unica de `Executivo > DRE` responde as duas perguntas — compara
             culturas E abre os centros — e o drill por cultura trouxe a Producao e o Historico
             do Painel para dentro dela. Duas telas lendo a mesma safra por caminhos diferentes
             e' como nasce divergencia de numero entre relatorios.
             ⚠ AS CHAVES CONTINUAM NO TIPO E VIRAM REDIRECT para 'dre' no V2Index: link antigo,
             favorito e `sessionStorage` residual caem na tela nova em vez de em rota morta. */
          { id: 'dre-executivo',       label: 'DRE executivo', status: 'needs-wrapper', emConstrucao: true },
        ],
      },
    ],
  },

  // ── AUDITORIA ──────────────────────────────────────────────────────────────
  {
    id: 'auditoria',
    label: 'Auditoria',
    drawer: [
      {
        titulo: 'Auditoria',
        itens: [
          { id: 'auditoria-tecnica', label: 'Auditoria técnica',          status: 'ready' },
          { id: 'auditoria-zoot',    label: 'Auditoria zootécnica',       status: 'ready' },
          { id: 'divergencias',      label: 'Divergências', status: 'needs-wrapper', emConstrucao: true },
          { id: 'logs',              label: 'Logs',       status: 'needs-wrapper', emConstrucao: true },
          { id: 'validacoes',        label: 'Validações', status: 'needs-wrapper', emConstrucao: true },
        ],
      },
    ],
  },

  // ── CADASTROS ──────────────────────────────────────────────────────────────
  {
    id: 'cadastros',
    label: 'Cadastros',
    drawer: [
      {
        titulo: 'Cadastros',
        itens: [
          /* O item abre a tela com as abas Cadastro e Pastos — "Fazendas" sozinho
             escondia metade do que ha ali. */
          { id: 'config-fazendas',   label: 'Fazendas e pastos',   status: 'ready', liberadaClientes: true },
          { id: 'contas-bancarias',  label: 'Contas bancárias',    status: 'needs-wrapper', liberadaClientes: true },
          { id: 'fornecedores',      label: 'Fornecedores',        status: 'needs-wrapper', liberadaClientes: true },
          { id: 'plano-contas',      label: 'Plano de contas',     status: 'needs-wrapper' },
          /* PATR-01 — o cadastro dos bens (máquinas, estruturas, pastagens e terra), ligado aos lançamentos de Investimento */
          { id: 'patrimonio',        label: 'Patrimônio',          status: 'ready', liberadaClientes: true },
          /* FISCAL onda 1 (Gabriel 09/11 10:36) — quem responde pelo imposto: titulares, IE, % por fazenda, acordos de rateio. Sem a marca
             `liberadaClientes`: só o admin abre até o Gabriel liberar para gestor/financeiro. */
          { id: 'produtores',        label: 'Produtores',          status: 'ready', liberadaClientes: true },
          /* CONTADOR-CONTATOS-01 (Gabriel 29/11 12:04) — o escritório de contabilidade (um por cliente) e os contatos por área */
          { id: 'contabilidade',     label: 'Contabilidade',       status: 'ready', liberadaClientes: true },
          { id: 'safras',            label: 'Safras',              status: 'ready', liberadaClientes: true },
          /* ⚠ ELE FICA EM CADASTROS, NÃO EM AGRICULTURA, e a diferença é o que o item É: um local
             de estoque é identidade que o resto referencia — como Fazendas e Fornecedores —, não
             uma operação que se lança. O grão passa por ele; ele não passa pelo grão. */
          { id: 'locais-estoque',    label: 'Locais de estoque',   status: 'ready', liberadaClientes: true },
          /* ⚠ "Rateio administrativo" NÃO É o "Rateio ADM" do Financeiro, e os nomes vão
             conviver: aquele distribui o administrativo entre FAZENDAS pelo rebanho médio
             (derivado, tela de conferência); este declara quanto do administrativo é de cada
             ATIVIDADE, por ano — cadastro, decisão do produtor. */
          { id: 'rateio-admin',      label: 'Rateio administrativo', status: 'ready' },
          { id: 'subcentro-aliases', label: 'Aliases de subcentro', status: 'needs-wrapper' },
          { id: 'dividendos',        label: 'Dividendos',          status: 'needs-wrapper', liberadaClientes: true },
        ],
      },
    ],
  },

  /* ── VALIDAR — PR-VALIDAR-01 ────────────────────────────────────────────────
     ⚠ O ULTIMO GRUPO, E SO' PARA O ADMIN. Sao tres telas do v1 embutidas como
     estao: a bancada de quem confere o produto, nao o produto. Ficam juntas
     porque respondem a mesma pergunta — "os numeros que a tela mostra batem?" —
     e espalha-las pelos grupos do cliente faria o menu dele crescer com telas
     que nao sao para ele. */
  {
    id: 'validar',
    label: 'Validar',
    soAdmin: true,
    drawer: [
      {
        titulo: 'Validar',
        itens: [
          { id: 'validar-trimestral', label: 'Análise trimestral',    status: 'ready' },
          { id: 'validar-operacao',   label: 'Operação / indicadores', status: 'ready' },
          { id: 'validar-precos',     label: 'Preços de mercado',      status: 'ready' },
        ],
      },
    ],
  },
];

export const SECTION_TO_GROUP: Partial<Record<V2Section, string>> = {
  'validar-trimestral': 'validar',
  'validar-operacao':   'validar',
  'validar-precos':     'validar',
  // ── rebanho ──
  'rebanho-home': 'rebanho', 'pastos': 'rebanho', 'chuvas': 'rebanho',
  'chuvas-lancamento': 'rebanho',
  'lancamentos-zoot': 'rebanho',
  'mapa-pastos': 'rebanho', 'fechamento': 'rebanho',
  'mapa-geo-pastos': 'rebanho', 'resumo-pastos': 'rebanho', 'lotes': 'rebanho', 'declaracao-orgao': 'rebanho',
  'evolucao-categoria': 'rebanho',
  'conferencia-lancamentos': 'rebanho', 'conferencia-mensal': 'rebanho',

  // ── financeiro ──
  'financeiro-home': 'financeiro', 'financeiro-dashboard': 'financeiro',
  'fluxo-caixa': 'financeiro', 'rateio-adm': 'financeiro', 'painel-periodo': 'financeiro',
  'contas-a-pagar-receber': 'financeiro',
  'importacao-extratos': 'financeiro', 'importacao-custeio-txt': 'financeiro', 'financeiro-lanc': 'financeiro', 'aprovar-pagamentos': 'financeiro', 'fin-visao-geral': 'financeiro',
  'recorrencias': 'financeiro',
  'folha-pagamento': 'financeiro',
  'conciliacao-extrato': 'financeiro',
  'importacao-lanc-excel': 'financeiro',
  'contratos': 'financeiro', 'conciliacao': 'financeiro',
  'saldos-mensais': 'financeiro', 'financiamentos': 'financeiro', 'parcelamentos': 'financeiro',
  'painel-financiamentos': 'financeiro',
  'livro-caixa':           'financeiro',
  'analise-trimestral': 'financeiro',
  'financeiro-caixa': 'financeiro', 'fluxo-anual': 'financeiro',

  // ── planejamento ──
  'planejamento-home': 'planejamento',
  'meta-gmd': 'planejamento', 'meta-precos': 'planejamento',
  'lancamentos-meta-zoo': 'planejamento', 'lancamentos-meta-fin': 'planejamento',
  'fluxo-caixa-meta': 'planejamento',
  'areas-meta': 'planejamento',
  // legados ainda no type (não no menu)
  'meta-cenario': 'planejamento', 'meta-consolidacao': 'planejamento', 'meta-metas': 'planejamento',

  // ── executivo ──
  'painel-consultor':    'executivo',
  'dre':                 'executivo',
  'dre-cultura':         'executivo',
  'painel-safra':        'executivo',
  'painel-anual':        'executivo',
  'auditoria-anual':     'executivo',
  'indicadores-zoot':    'executivo',
  'valor-rebanho':       'executivo',
  'dre-executivo':       'executivo',
  'fechamento-periodo':  'executivo',

  // ── auditoria ──
  'auditoria-tecnica': 'auditoria',
  'auditoria-zoot':    'auditoria',
  'divergencias':      'auditoria',
  'logs':              'auditoria',
  'validacoes':        'auditoria',

  // ── cadastros ──
  'config-fazendas':   'cadastros',
  'contas-bancarias':  'cadastros',
  'fornecedores':      'cadastros',
  'plano-contas':      'cadastros',
  'safras':            'cadastros',
  'locais-estoque':    'cadastros',
  'patrimonio':        'cadastros',
  'produtores':        'cadastros',
  'contabilidade':     'cadastros',
  'rateio-admin':      'cadastros',
  'subcentro-aliases': 'cadastros',
  'dividendos':        'cadastros',

  // ── config (legado) ──
  'config-clientes':  'configuracoes',
  'config-bancario':  'configuracoes',
  'config-auditoria': 'configuracoes',
  'config-acessos':   'configuracoes',
};

/**
 * O CAMINHO DE CADA SEÇÃO — "Grupo / Tela" — PR-BARRA-UNICA-01a.
 *
 * ⚠ SAI DO PRÓPRIO `NAV_GRUPOS`, e é por isso que mora aqui: o topo e a lateral passam a
 * dizer a mesma palavra por construção. Uma segunda tabela de rótulos divergiria do menu
 * no primeiro item renomeado — e o operador leria um nome no menu e outro na barra.
 */
const ROTULOS_FORA_DO_MENU: Partial<Record<V2Section, { area: string; secao: string }>> = {
  /* ⚠ AS DEZENOVE SEM ITEM DE MENU precisam de nome porque a barra é do SHELL: elas têm
     tela e são alcançáveis (por URL, por drill ou por aba interna), e uma barra em branco
     seria a única tela sem endereço. Nomeá-las aqui mantém a fonte única. */
  'home':                   { area: 'Início',        secao: 'Visão Geral' },
  'operacao-comercial':     { area: 'Produção',      secao: 'Operação Comercial' },
  'pastos':                 { area: 'Produção',      secao: 'Pastos' },
  'chuvas-lancamento':      { area: 'Produção',      secao: 'Chuvas — lançar' },
  /* ⚠ `'evolucao'` FICA DE FORA: ela tem ramo de render em `V2Index` mas NÃO existe na
     união `V2Section` — é a origem de um dos erros da baseline do TSC. Acrescentá-la aqui
     exigiria alargar o tipo, que é outro PR; ela cai no default e mostra o identificador. */
  'evolucao-categoria':     { area: 'Produção',      secao: 'Evolução por Categoria' },
  'resumo-pastos':          { area: 'Produção',      secao: 'Resumo de Pastos' },
  'importacao-extratos':    { area: 'Financeiro',    secao: 'Importar Extratos' },
  'importacao-custeio-txt': { area: 'Financeiro',    secao: 'Importar Custeio' },
  'importacao-lanc-excel':  { area: 'Financeiro',    secao: 'Importar Lançamentos' },
  'conciliacao-extrato':    { area: 'Financeiro',    secao: 'Extrato da Conta' },
  'extrato-gerencial':      { area: 'Financeiro',    secao: 'Extrato Gerencial' },
  'saldos-mensais':         { area: 'Financeiro',    secao: 'Saldos Mensais' },
  'fluxo-caixa-meta':       { area: 'Planejamento',  secao: 'Fluxo de Caixa META' },
  'auditoria-anual':        { area: 'Auditoria',     secao: 'Auditoria Anual' },
  'executive-preview':      { area: 'Executivo',     secao: 'Preview' },
  'configuracoes':          { area: 'Configurações', secao: 'Visão Geral' },
  'config-clientes':        { area: 'Configurações', secao: 'Clientes' },
  'config-bancario':        { area: 'Configurações', secao: 'Bancário' },
  'config-auditoria':       { area: 'Configurações', secao: 'Auditoria' },
  'config-acessos':         { area: 'Configurações', secao: 'Acessos' },
};

let mapaRotulos: Partial<Record<V2Section, { area: string; secao: string }>> | null = null;

export function rotuloDaSecao(section: V2Section): { area: string; secao: string } {
  if (!mapaRotulos) {
    const m: Partial<Record<V2Section, { area: string; secao: string }>> = {};
    for (const grupo of NAV_GRUPOS) {
      for (const sec of grupo.drawer) {
        for (const item of sec.itens) m[item.id] = { area: grupo.label, secao: item.label };
      }
    }
    mapaRotulos = { ...m, ...ROTULOS_FORA_DO_MENU };
  }
  /* Seção sem nome em lugar nenhum: a barra não inventa — mostra só o grupo vazio e o
     identificador, que ao menos diz onde se está. */
  return mapaRotulos[section] ?? { area: '', secao: section };
}
