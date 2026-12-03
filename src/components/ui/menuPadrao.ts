/**
 * O PADRÃO DE TODO MENU ABERTO DO SISTEMA — UI-DROPDOWN-PADRAO-01 (A23 do docs/PADROES-UI.md); cor e medida no -fix1.
 *
 * Um dono só para o fundo, a fonte e a altura do item de qualquer menu: `Select`, `DropdownMenu`, `Command` (os combobox
 * com busca) e `SearchableSelect` importam daqui. Mudar o padrão é mudar ESTE arquivo — inclusive o realce.
 *
 * ⚠ NASCE DE DUAS QUEIXAS DO GABRIEL (02/10): "quando abro o drop-down o texto está muito grande" e "vi telas em que o
 *   fundo é preto e outras um cinza mais claro". Medido no proto: o item ia de 10px/22 (Select) a 12px/26 (DropdownMenu,
 *   fornecedor), e ainda 41 telas sobrescreviam o tamanho; e o fundo era TRANSLÚCIDO (zinc-950 a 55% + desfoque de fundo),
 *   então a cor que se via era a do que estava atrás — cinza sobre a página branca, quase preto sobre o navy.
 * ⚠ OPACO DE PROPÓSITO: sem alpha e sem blur, o mesmo `backgroundColor` em qualquer fundo.
 * ⚠ NENHUMA TELA SOBRESCREVE: classe de tamanho ou de altura no item de menu de uma tela é a segunda forma que este
 *   padrão existe para eliminar.
 */
import type { MouseEvent } from 'react';

/** O painel: borda, fundo e texto. OPACO. */
/* ⚠ UI-DROPDOWN-PADRAO-01-fix1 (Gabriel, 02/10 09:57): "é um cinza e não preto assim". O padrão antigo era
   zinc-950 a 55% + desfoque, que sobre a tela branca se via como cinza médio (~rgb(120,120,121)); o 01 fixou
   zinc-800 opaco (rgb(39,39,42)) e ficou quase preto. Agora zinc-600 (rgb(82,82,91)), OPACO como no 01, com o texto BRANCO
   (decisão do Gabriel, 02/10): medido, o zinc-500 só passava 4,5:1 com o branco, e o zinc-600 passa com todos os tons. */
export const MENU_PALETA = 'border-zinc-500/40 bg-zinc-600 text-white';

/** O item: 20px de altura mínima, 9,5px de texto (o piso da casa), uma linha. */
/* UI-DROPDOWN-PADRAO-02 (Chat 02/12 18:20 + RÉGUA NOVA 18:49: o CPR é a referência) — o item de TODA lista a 24px com o texto a 10 (a fonte
   do texto do CPR), ≥ 12 itens visíveis antes de rolar (a lista tem ALTURA_DA_LISTA). Era 20px a 9,5: "mostrar mais categorias, aproximar". */
export const MENU_ITEM = 'min-h-[24px] px-2 py-[4px] text-[10px] leading-[16px]';
/** A altura máxima de toda lista suspensa: 12 itens de 24px + a folga (o Select, o SearchableSelect, o Command). */
export const ALTURA_DA_LISTA = 'max-h-[320px]';
/** FIN-FILTROS-03 — a MESMA altura numa lista DENTRO de um Popover com busca + "Marcar todos" (64px de cabeça): nunca passa do espaço que o
 *  Radix diz haver do lado em que abriu. A 1126×579 o painel de 356px abria para cima e saía da tela (o ui-desloca pegou). */
export const ALTURA_DA_LISTA_NO_POPOVER = 'max-h-[min(320px,calc(var(--radix-popover-content-available-height)_-_64px))]';
/** A mesma, para a lista com SÓ a busca em cima (SearchableSelect, FavorecidoSelect: ~32px de cabeça) — com 64 de folga a Morte › Motivo mostrava
 *  11 dos 12 a 1168 × 680 (medição do Chat 03/12 10:50). */
export const ALTURA_DA_LISTA_SO_BUSCA = 'max-h-[min(320px,calc(var(--radix-popover-content-available-height)_-_36px))]';

/**
 * FIN-FILTROS-02 / UI-DROPDOWN-PADRAO-01 (mock aprovado 02/12 13:34) — o item das LISTAS DE FILTRO: 12px em linha de 24px (o Gabriel: "itens
 * 12 px, linha 24 px"). ⚠ POR ORA SÓ NO `SelectMultiplo` (Status e Fornecedor de Lançamentos, D1 do mock): levar ao `MENU_ITEM` é mudar
 * TODO menu do sistema, e isso pede o gate de tela completo — frente própria.
 */
export const MENU_ITEM_LISTA = 'h-6 min-h-[24px] px-2 text-[10px] leading-[16px]';
/** A busca dessas listas: 24px (quem a usa põe `h-6`; FIN-FILTROS-03, a régua do CPR), 10px. */
export const MENU_BUSCA_LISTA = 'bg-zinc-700 text-[10px] text-white placeholder:text-zinc-300';

/** O rótulo de grupo / label do menu. */
export const MENU_ROTULO = 'text-[9.5px] font-medium text-zinc-200';

/**
 * O REALCE do item, num dono só (fix1): destacado/hover `zinc-700`, escolhido `zinc-700/60`. As variantes vêm ESCRITAS
 * POR EXTENSO porque o Tailwind só gera a classe que lê literal no código — `focus:${x}` montado em tempo de execução
 * não existiria no CSS.
 */
export const MENU_REALCE = 'bg-zinc-700';
export const MENU_REALCE_HOVER = 'hover:bg-zinc-700';
export const MENU_REALCE_FOCO = 'focus:bg-zinc-700';
export const MENU_REALCE_ABERTO = 'data-[state=open]:bg-zinc-700';
export const MENU_REALCE_SELECIONADO = 'data-[selected=true]:bg-zinc-700';
export const MENU_ESCOLHIDO = 'bg-zinc-700/60';
export const MENU_ESCOLHIDO_MARCADO = 'data-[state=checked]:bg-zinc-700/60';

/** Texto secundário dentro do menu (rótulo, "Nenhum resultado", atalho, contagem). `zinc-400` sumia no painel cinza. */
export const MENU_SECUNDARIO = 'text-zinc-200';

/** "Nenhum resultado" e afins: 9,5px, secundário. */
export const MENU_VAZIO = 'text-[9.5px] text-zinc-200';

/** O campo de busca dentro do menu: fundo zinc-700, texto branco, placeholder zinc-300, 9,5px. */
export const MENU_BUSCA = 'bg-zinc-700 text-[10px] text-white placeholder:text-zinc-300';
/** SELETOR-CONTA-POR-ATIVIDADE-01 — o `Segmentado` DENTRO de um menu (a barra de atividade do seletor de conta): ocupa a largura, borda do
 *  painel, a opcao nao marcada em branco sobre o zinc-600 e o realce de sempre ao passar; a marcada segue navy (o `Segmentado`). */
export const MENU_SEGMENTADO = 'flex w-full border-zinc-500/60 [&>button]:flex-1 [&>button.bg-transparent]:text-white [&>button.bg-transparent:hover]:bg-zinc-700';

/**
 * MENU FECHADO NAO ACEITA CLIQUE — MENU-CLIQUE-FECHANDO-01 (Gabriel, 08/10/2026).
 *
 * Ao fechar, o conteudo de um menu ou de uma lista continua no DOM com `data-state="closed"` enquanto roda a animacao de saida
 * (150 ms; numa aba oculta a animacao nao anda e ele fica la' indefinidamente). Um segundo clique no mesmo lugar disparava outro
 * item. Regra de produto: nenhum gesto acontece por clique em coisa que o operador ja' nao esta' vendo.
 *
 * DUAS TRAVAS: (1) a classe `data-[state=closed]:!pointer-events-none`, ESCRITA POR EXTENSO em cada primitivo (com `!` porque o
 * Radix poe `pointer-events: auto` inline no conteudo quando ha' um modal por baixo, e inline vence classe comum); (2) esta
 * funcao, para o item que quer recusar o gesto em codigo — e' a que o teste em jsdom consegue provar (o jsdom nao aplica CSS ao
 * clique sintetico).
 */
export function conteudoFechado(el: Element | null): boolean {
  return el?.closest('[data-state][role="menu"], [data-state][role="dialog"]')?.getAttribute('data-state') === 'closed';
}

/**
 * DIALOGO, GAVETA E FOLHA FECHANDO NAO ACEITAM CLIQUE — DIALOG-CLIQUE-FECHANDO-01 (Gabriel, 09/10/2026).
 *
 * A mesma regra dos menus, para `Dialog`, `AlertDialog`, `Sheet` e `Drawer` (200 a 500 ms de saida): um segundo clique no mesmo
 * lugar acertava o Salvar / Excluir / Confirmar do dialogo que ja' estava saindo. AS MESMAS DUAS TRAVAS: (1) a classe
 * `data-[state=closed]:!pointer-events-none` no CONTEUDO e no FUNDO de cada primitivo, por extenso; (2) esta funcao, no
 * `onClickCapture` do conteudo: com o conteudo em `closed`, o clique para na captura e nenhum botao de dentro o recebe (a que o
 * jsdom prova). O `onClickCapture` de quem usa o primitivo segue valendo com o conteudo aberto.
 */
export function recusarCliqueFechado<E extends Element>(depois?: (e: MouseEvent<E>) => void) {
  return (e: MouseEvent<E>): void => {
    if (e.currentTarget.getAttribute('data-state') === 'closed') { e.preventDefault(); e.stopPropagation(); return; }
    depois?.(e);
  };
}
