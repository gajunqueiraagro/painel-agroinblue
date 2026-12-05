import * as React from 'react';
import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { cn } from '@/lib/utils';
import { ChevronsUpDown, X } from 'lucide-react';
import * as PopoverPrimitive from '@radix-ui/react-popover';
import { Popover, PopoverContent } from '@/components/ui/popover';
import { COMBOBOX_CONTENT } from '@/components/ui/command';
import { casaPorPalavras, normalizarParaBusca } from '@/lib/texto/busca';
import { CLASSE_DO_INEXISTENTE, FRASE_VALOR_INEXISTENTE } from '@/components/shared/ValorInexistente';
import {
  ALTURA_DA_LISTA_SO_BUSCA, MENU_BUSCA, MENU_ITEM, MENU_REALCE, MENU_REALCE_HOVER, MENU_SECUNDARIO, MENU_VAZIO,
} from '@/components/ui/menuPadrao';

export interface OpcaoSearchable {
  value: string;
  label: string;
  /** Texto curto à direita do nome, em tom apagado — ex.: a contagem de uso.
   *  ⚠ NÃO ENTRA NA BUSCA: quem digita procura pelo nome. Se a contagem casasse,
   *  digitar "41" traria todo fornecedor com 41 lançamentos. */
  hint?: string;
  /**
   * Segunda linha da opção, abaixo do nome — ex.: o CNPJ do fornecedor.
   *
   * ⚠ ADITIVA: sem ela a opção continua sendo uma linha só, como sempre foi. Só a
   * montagem que a passa muda de aparência.
   * ⚠ ENTRA NA BUSCA, ao contrário do `hint`, e a diferença é de propósito: `hint` é
   * contagem (digitar "41" traria todo fornecedor com 41 lançamentos), `sub` é
   * identidade — quem procura um frigorífico pelo CNPJ está procurando por ele.
   */
  sub?: string;
  /** Marca a segunda linha como ausência a resolver (âmbar), não como dado. */
  subAlerta?: boolean;
  /**
   * Texto que ENTRA NA BUSCA e não aparece — FIN-FINANC-28-P3-FIX3 (ex.: os dígitos do CNPJ, para achar "11222333" num `sub`
   * escrito "11.222.333/0001-44"). ⚠ ADITIVA: sem ela a busca é a de sempre.
   */
  busca?: string;
  /**
   * MAPA-AREA-TIPOS-02 — a FAMÍLIA da opção: as opções vizinhas do mesmo grupo ganham um cabeçalho (não escolhível) antes da 1ª; o nome
   * do grupo ENTRA NA BUSCA ("água" acha a represa e a lagoa). ⚠ ADITIVA: sem ela a lista é a de sempre (as outras montagens não mudam).
   * Quem passa grupos passa as opções JÁ ORDENADAS por grupo.
   */
  grupo?: string;
  /**
   * LISTAS-DIGITAVEIS-01 — os APELIDOS da opção (os termos do campo, já normalizados: "curso" → Diarreia). ENTRAM NA BUSCA e, quando
   * foi por um deles que a opção casou (o nome não contém o digitado), o termo aparece à direita, apagado. ⚠ ADITIVA.
   */
  apelidos?: string[];
}

/** LISTAS-DIGITAVEIS-01 — a faixa do "+ Criar" que não criou: o banco achou parecidos ("Usar") ou recusou (a frase). */
export interface FaixaDoCriar {
  /** o texto que a gerou: a faixa só aparece enquanto a busca for esse texto */
  texto: string;
  mensagem: string;
  opcoes: { value: string; label: string }[];
  /** oferece "Criar mesmo assim" (parecido); a recusa não oferece */
  mesmoAssim: boolean;
}

/** LISTAS-DIGITAVEIS-01 — o "+ Criar" com o texto digitado, no fim da lista (o "Outro (digitar)" sai). */
export interface CriarComTexto {
  /** o nome como vai ser gravado — a prévia da linha '+ Criar "…"' */
  frase: (texto: string) => string;
  /** o digitado já é uma opção (nome ou apelido exato)? então a linha não aparece */
  jaExiste: (texto: string) => boolean;
  /** cria: devolve o valor a escolher, ou `null` — o painel fica aberto e o chamador põe a `faixa` */
  aoCriar: (texto: string, mesmoAssim: boolean) => Promise<string | null>;
  faixa?: FaixaDoCriar | null;
}

const PREFIXO = 'ss-busca:';

/**
 * Apaga as buscas lembradas. Só o X do próprio campo e o "Limpar" geral da tela
 * esquecem — fechar, escolher ou apertar Esc, não.
 *
 * @param prefixo quando informado, só as chaves que começam com ele.
 */
export function limparBuscasLembradas(prefixo?: string): void {
  try {
    const alvo = PREFIXO + (prefixo ?? '');
    /* Recolhe ANTES de remover: `key(i)` reindexa a cada remoção, e apagar
       durante a varredura pula uma chave a cada duas. */
    const chaves: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith(alvo)) chaves.push(k);
    }
    chaves.forEach(k => sessionStorage.removeItem(k));
  } catch {
    /* navegação privada / storage bloqueado — a memória é conforto, não contrato */
  }
}

interface SearchableSelectProps {
  value: string;
  onValueChange: (val: string) => void;
  options: OpcaoSearchable[];
  /** Ação no rodapé da lista — ex.: "+ Cadastrar comprador". Ausente = nada muda. */
  acaoFinal?: { label: string; onSelect: () => void };
  placeholder?: string;
  allLabel?: string;
  allValue?: string;
  disabled?: boolean;
  /**
   * Tira o item "Todos" da LISTA — FIN-DOCUMENTO-FORM-01. O componente nasceu como FILTRO, onde "Todos" é uma escolha; num
   * campo de FORMULÁRIO (o emitente do documento) ele não é: ali o vazio é "ainda não escolhi", e quem o diz é o gatilho
   * (`allLabel`, com `allValue` = o valor vazio do campo). ⚠ OPCIONAL E `false`: as outras montagens não mudam em nada.
   */
  semTodos?: boolean;
  className?: string;
  /** Densidade opt-in (usada só pela Compra): busca sticky e lista mais alta.
   *  ⚠ NAO MEXE MAIS NO ITEM (PR-UI-SELECT-05): item, busca e painel sao os mesmos nos
   *  dois modos — a regua do sistema. `dense` distingue o GATILHO (32px contra 24px) e a
   *  altura da lista, que e' o que a grade densa de fato precisa. */
  dense?: boolean;
  /** Classes extras no PAINEL aberto (dropdown).
   *  ⚠ O PAINEL JA' NASCE ESCURO desde o PR-UI-SELECT-05 — `COMBOBOX_PALETA`, a mesma do
   *  `SelectContent` e dos comboboxes Radix. Esta prop deixou de ser o caminho para
   *  escurecer e serve so' para ajuste pontual (largura, por exemplo). */
  contentClassName?: string;
  /**
   * Liga a MEMÓRIA DA BUSCA desta instância, gravada em `sessionStorage` sob esta
   * chave. Sem ela o componente se comporta exatamente como antes — as outras 24
   * montagens do app (26 no total, em 11 arquivos) não mudam em nada.
   *
   * Nasceu de uma lista de 3.361 fornecedores: achar "Wilson" entre seis homônimos
   * custava seis reaberturas, e cada reabertura fazia o operador digitar de novo.
   *
   * ⚠ A MEMÓRIA SÓ VALE ENQUANTO O FILTRO ESTÁ ATIVO — FIN-LISTA-FILTROS-01a, e isto
   * REVERTE metade do comportamento original. Antes, fechar nunca esquecia; o efeito é que
   * um texto digitado e ABANDONADO ressuscitava horas depois, num campo que dizia "Todos".
   * O operador via seis nomes numa lista que ele não filtrou e procurava o defeito.
   * ⚠ O CASO QUE A MEMÓRIA VEIO SERVIR CONTINUA SERVIDO, e é a razão de não a apagar: quem
   * digita "wilson" e ESCOLHE um dos seis tem `value` ativo, e reabrir mantém o texto para
   * escolher outro. Quem digita e não escolhe não filtrou nada — e nada é o que se lembra.
   * ⚠ ATIVO É `value !== allValue`, a mesma sentinela que o gatilho usa para exibir "Todos".
   */
  persistKey?: string;
  /** PASSO 8 do FIN-FINANC-28 — classes do GATILHO (o botão), por cima das do modo: é o que deixa o seletor de entidade com
   *  busca vestir a altura que cada tela mediu para o `Select` de antes (h-5, h-6, h-7…). Ausente = nada muda. */
  triggerClassName?: string;
  /** Ordem de tabulação do gatilho (o modal do lançamento numera os campos). Ausente = 0, como sempre. */
  tabIndex?: number;
  /** P94 — o valor NÃO está nas opções do cliente (quem decide é o chamador, depois que as opções carregaram): o gatilho diz
   *  "valor inexistente (limpar)" em vermelho, nunca o rótulo do vazio nem o valor cru; o ✕ de sempre limpa. Ausente = nada muda. */
  valorInexistente?: boolean;
  /** P102 — o nome escolhido inteiro no gatilho, rolando no lugar (`uma-linha-que-rola`), nunca com "…" (fora de tabela, a regra da casa).
   *  Ausente = como sempre (truncate). */
  nomeInteiro?: boolean;
  /** CONTA-INATIVA-NO-LANCAMENTO-01 (Gabriel 15:13) — o valor GRAVADO que não está nas opções (inativo: conta, fornecedor, subcentro…): o
   *  gatilho mostra o NOME dele + o selo cinza (ex.: 'inativa'), e ele continua valendo (o passado não se reescreve). Sem a prop, um valor
   *  fora das opções nunca aparece cru (id): mostra '—'. */
  gravadoForaDasOpcoes?: { rotulo: string; selo: string } | null;
  /** LISTAS-DIGITAVEIS-01 — a linha '+ Criar "texto"' quando o digitado não é uma opção; Enter sem resultado também cria.
   *  Ausente = nada muda. */
  criarComTexto?: CriarComTexto;
  /** LOTE-BUSCA-01 — cada PALAVRA digitada casa em qualquer texto da opção ("vacas 9.2"); sem ela, o texto inteiro como trecho. Ausente = nada muda. */
  buscaPorPalavras?: boolean;
  /** LOTE-BUSCA-01 — desenha TODAS as opções (lista curta em grupos, ex.: os lotes da fazenda), sem o corte de 50. Ausente = nada muda. */
  semCorte?: boolean;
  /** LOTE-BUSCA-01 — a linha de baixo da opção (`sub`) inteira, QUEBRANDO a linha, nunca com "…" (fora de tabela, a regra da casa;
   *  o "onde esteve" do lote é longo). Ausente = como sempre (truncate). */
  subInteiro?: boolean;
}

export function SearchableSelect({
  value,
  onValueChange,
  options,
  acaoFinal,
  placeholder = 'Buscar...',
  allLabel = 'Todos',
  allValue = '__all__',
  disabled = false,
  semTodos = false,
  className,
  dense = false,
  contentClassName,
  persistKey,
  triggerClassName,
  tabIndex,
  valorInexistente = false,
  nomeInteiro = false,
  gravadoForaDasOpcoes = null,
  criarComTexto,
  buscaPorPalavras = false,
  semCorte = false,
  subInteiro = false,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [criando, setCriando] = useState(false);
  const montado = useRef(true);
  useEffect(() => () => { montado.current = false; }, []);
  /* "Ativo" = o campo está filtrando alguma coisa. É a mesma pergunta que decide se o
     gatilho mostra "Todos", então não há como a memória e o rótulo discordarem. */
  const filtroAtivo = value !== allValue && value !== '';
  const chave = persistKey ? PREFIXO + persistKey : null;
  /* Lembra na montagem SÓ se o campo chegou filtrando: um texto guardado ao lado de um
     campo "Todos" é a memória de uma busca que não virou filtro. */
  const [search, setSearch] = useState(() => {
    if (!chave || !filtroAtivo) return '';
    try { return sessionStorage.getItem(chave) ?? ''; } catch { return ''; }
  });

  /* Escrever a busca e lembrá-la são o MESMO ato: separá-los criaria o estado em
     que a tela mostra um texto e a sessão guarda outro. */
  const alterarBusca = useCallback((txt: string) => {
    setSearch(txt);
    if (!chave) return;
    try {
      if (txt && filtroAtivo) sessionStorage.setItem(chave, txt);
      else sessionStorage.removeItem(chave);
    } catch { /* storage bloqueado — segue sem memória */ }
  }, [chave, filtroAtivo]);

  /* Fechar esquece quando não há memória OU quando não há filtro para lembrar. Com um valor
     escolhido, fechar é fechar — que é o caso dos seis "Wilson". */
  const esquecerAoFechar = useCallback(() => {
    if (!chave || !filtroAtivo) {
      setSearch('');
      if (chave) { try { sessionStorage.removeItem(chave); } catch { /* idem */ } }
    }
  }, [chave, filtroAtivo]);
  const [highlightIdx, setHighlightIdx] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const inexistente = valorInexistente && value !== allValue;
  const naOpcao = value === allValue ? null : options.find(o => o.value === value);
  /* CONTA-INATIVA-NO-LANCAMENTO-01 — fora das opções: o nome do gravado (com selo) ou '—'; o id cru NUNCA vai ao gatilho */
  const foraDasOpcoes = value !== allValue && !naOpcao && !!value;
  const selectedLabel = value === allValue
    ? allLabel
    : naOpcao?.label || (foraDasOpcoes ? (gravadoForaDasOpcoes?.rotulo ?? '—') : value);

  /* P134: a busca ignora acento, cedilha e maiúscula nos dois lados (`normalizarParaBusca`, a regra única). O texto de cada opção é
     normalizado UMA vez por lista, não por tecla. */
  const indiceDaBusca = useMemo(
    () => options.map((o) => [normalizarParaBusca(o.label), normalizarParaBusca(o.sub), normalizarParaBusca(o.busca), normalizarParaBusca(o.grupo),
      ...(o.apelidos ?? []).map((a) => normalizarParaBusca(a))]),
    [options]);
  const filtered = useMemo(() => {
    if (!search.trim()) return options;
    if (buscaPorPalavras) return options.filter((_, i) => casaPorPalavras(indiceDaBusca[i], search));
    const q = normalizarParaBusca(search);
    return options.filter((_, i) => indiceDaBusca[i].some((t) => t.includes(q)));
  }, [options, indiceDaBusca, search, buscaPorPalavras]);

  // Cap de render: sem virtualização, listas grandes (milhares de contrapartes)
  // geravam DOM gigante e travavam o dropdown. Limite de 50 itens visíveis,
  // mesmo padrão do FornecedorSelect (Z3); acima disso o excedente é anunciado
  // e o usuário refina a busca. A busca continua operando sobre a lista
  // completa — o cap afeta apenas o DOM. Para listas pequenas, comportamento
  // idêntico ao anterior.
  const RENDER_CAP = 50;
  const filteredVisiveis = useMemo(() => (semCorte ? filtered : filtered.slice(0, RENDER_CAP)), [filtered, semCorte]);
  const excedente = filtered.length - filteredVisiveis.length;

  const selectableItems = useMemo(() => {
    return semTodos ? filteredVisiveis : [{ value: allValue, label: allLabel }, ...filteredVisiveis];
  }, [filteredVisiveis, allValue, allLabel, semTodos]);
  /* LISTAS-DIGITAVEIS-01 — o apelido que casou, quando o nome (e o resto visível) não casou: ele vai à direita da opção */
  const qBusca = normalizarParaBusca(search);
  const apelidoQueCasou = (o: OpcaoSearchable): string | undefined => {
    if (!qBusca || !o.apelidos?.length) return undefined;
    if ([o.label, o.sub, o.busca, o.grupo].some((t) => normalizarParaBusca(t).includes(qBusca))) return undefined;
    return o.apelidos.find((a) => normalizarParaBusca(a).includes(qBusca));
  };
  const textoDoCriar = search.trim();
  const mostraCriar = !!criarComTexto && textoDoCriar !== '' && !criarComTexto.jaExiste(textoDoCriar);
  const faixaAtual = criarComTexto?.faixa && normalizarParaBusca(criarComTexto.faixa.texto) === qBusca ? criarComTexto.faixa : null;

  /* o primeiro item REAL: com "Todos" na lista ele é o índice 1; sem, o 0 */
  const primeiroReal = semTodos ? 0 : (filteredVisiveis.length > 0 ? 1 : 0);

  useEffect(() => {
    setHighlightIdx(primeiroReal);
  }, [filteredVisiveis, primeiroReal]);

  useEffect(() => {
    const el = itemRefs.current[highlightIdx];
    if (el) {
      el.scrollIntoView({ block: 'nearest' });
    }
  }, [highlightIdx]);

  /* ⚠ FECHAR AO CLICAR FORA agora é do Radix (`onOpenChange(false)` pelo `DismissableLayer`), e não mais um
     `mousedown` no `document`: com o painel em portal, "dentro" deixou de ser `containerRef.contains`, e o Radix
     sabe o que é camada de quem — inclusive dentro de um Dialog. */
  const fecharPeloRadix = useCallback((aberto: boolean) => {
    if (aberto) return;
    setOpen(false);
    esquecerAoFechar();
  }, [esquecerAoFechar]);

  const handleSelect = useCallback((val: string) => {
    onValueChange(val);
    setOpen(false);
    esquecerAoFechar();
  }, [onValueChange, esquecerAoFechar]);

  /* LISTAS-DIGITAVEIS-01 — criar com o texto digitado. Devolveu um valor = escolhe e fecha; `null` = fica aberto (a faixa diz o porquê). */
  const criarDoTexto = useCallback(async (mesmoAssim: boolean) => {
    if (!criarComTexto || criando || !textoDoCriar) return;
    setCriando(true);
    try {
      const v = await criarComTexto.aoCriar(textoDoCriar, mesmoAssim);
      if (montado.current && v) handleSelect(v);
    } finally {
      if (montado.current) setCriando(false);
    }
  }, [criarComTexto, criando, textoDoCriar, handleSelect]);

  /* Abrir para cima quando não cabe embaixo é do Radix agora (`avoidCollisions` vira o lado). O foco na busca vai
     no `onOpenAutoFocus` do painel — o `setTimeout` continua como reforço para o gatilho por teclado. */
  const handleTriggerClick = () => {
    if (disabled) return;
    setOpen(true);
    setHighlightIdx(primeiroReal);
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onValueChange(allValue);
    /* ⚠ O X ESQUECE SEMPRE, com memória ou sem: é o gesto de "recomeçar". */
    alterarBusca('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setOpen(false);
      esquecerAoFechar();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIdx(prev => Math.min(prev + 1, selectableItems.length - 1));
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIdx(prev => Math.max(prev - 1, 0));
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      /* sem nenhuma opção achada, Enter cria (LISTAS-DIGITAVEIS-01); com opção, escolhe a realçada, como sempre */
      if (mostraCriar && !faixaAtual && filteredVisiveis.length === 0) {
        void criarDoTexto(false);
        return;
      }
      if (selectableItems[highlightIdx]) {
        handleSelect(selectableItems[highlightIdx].value);
      }
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      if (selectableItems[highlightIdx]) {
        handleSelect(selectableItems[highlightIdx].value);
      } else {
        setOpen(false);
        esquecerAoFechar();
      }
      setTimeout(() => {
        const trigger = containerRef.current?.querySelector('button') as HTMLButtonElement | null;
        if (trigger) {
          trigger.focus();
        }
      }, 0);
    }
  };

  itemRefs.current = [];

  return (
    <Popover open={open} onOpenChange={fecharPeloRadix}>
    <PopoverPrimitive.Anchor asChild>
    <div ref={containerRef} className={cn('relative min-w-0', className)}>
      <button
        type="button"
        tabIndex={disabled ? -1 : (tabIndex ?? 0)}
        onClick={handleTriggerClick}
        onKeyDown={(e) => {
          if (!open && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            handleTriggerClick();
          }
          // Printable key → open dropdown and seed search with that char
          if (!open && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
            e.preventDefault();
            alterarBusca(e.key);
            handleTriggerClick();
          }
        }}
        disabled={disabled}
        className={cn(
          'flex w-full items-center justify-between rounded-md border border-input bg-background ring-offset-background',
          /* ⚠ O TRIGGER DO PADRÃO SÓ NO MODO DENSO — A23. O modo padrão é 24px/10px porque
             veste as grades A18 de Abate, Venda, Mapa e Financeiro; levá-las a 32px/12px
             tiraria linhas da tela em telas que foram medidas para caber sem rolar. Está
             reportado como frente própria, não esquecido. */
          /* ⚠ `px-2.5` NO MODO PADRÃO — FIN-LISTA-ESTAVEL-A23-01, e o número não é escolha: é o
             MESMO padding do `SelectTrigger` primitivo (`ui/select.tsx`, `px-2.5`). Os dois
             convivem lado a lado no cabeçalho de filtros do Financeiro — Cultura é `Select` e
             Macro é este — e 6px contra 10px desalinhava o texto de campos vizinhos em 4px.
             O operador leu isso como "o campo com valor recua"; o que recuava era o outro.
             ⚠ NO MODO DENSO NADA MUDA (`px-2`): lá o gatilho veste as grades A18, que foram
             medidas para caber sem rolar. */
          dense ? 'h-8 px-2 text-[12px] font-normal' : 'h-6 px-2.5 text-[10px]',
          'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1',
          disabled && 'opacity-50 cursor-not-allowed',
          triggerClassName,
          inexistente && CLASSE_DO_INEXISTENTE,
        )}
      >
        {inexistente && !open
          ? <span data-testid="valor-inexistente" className="uma-linha-que-rola min-w-0 flex-1 text-left">{FRASE_VALOR_INEXISTENTE}</span>
          : (
            <span className={nomeInteiro ? 'uma-linha-que-rola min-w-0 text-left flex-1' : 'truncate text-left flex-1'}>
              {open ? '' : selectedLabel}
              {!open && foraDasOpcoes && gravadoForaDasOpcoes && (
                <span className="ml-1 inline-block rounded-[3px] bg-muted px-1 align-middle text-[9px] leading-[14px] text-muted-foreground" data-testid="selo-fora-das-opcoes">
                  {gravadoForaDasOpcoes.selo}</span>
              )}
            </span>
          )}
        <span className="flex items-center gap-0">
          {/* ⚠ O "X" OCUPA O LUGAR DELE SEMPRE — A23. Antes ele só existia com valor
              escolhido, e aparecer roubava ~14px do texto: o rótulo truncava no ato de
              selecionar, e o campo parecia encolher sozinho. Agora o espaço é reservado e
              só a VISIBILIDADE muda — nada se move ao escolher.
              ⚠ `invisible`, não `opacity-0`: além de sumir, ele para de receber clique
              (`pointer-events-none`), senão haveria um botão de limpar invisível e clicável
              num campo que não tem o que limpar. */}
          <span
            onClick={value !== allValue && !disabled ? handleClear : undefined}
            className={cn(
              'p-0.5',
              value !== allValue && !disabled
                ? 'cursor-pointer hover:text-destructive'
                : 'invisible pointer-events-none',
            )}
          >
            <X className="h-2.5 w-2.5" />
          </span>
          <ChevronsUpDown className="h-2.5 w-2.5 opacity-50 shrink-0" />
        </span>
      </button>
    </div>
    </PopoverPrimitive.Anchor>

      {/* ⚠ PAINEL NO PADRAO DO SISTEMA (PR-UI-SELECT-05). Era `bg-popover` — branco — ao
          lado do "Data por", que abre o dark-glass do primitivo. A paleta vem de
          `COMBOBOX_PALETA` para nao virar uma terceira copia da string.
          ⚠ LARGURA: `min-w-full` prende o PISO no gatilho, `w-auto` deixa crescer ate' o
          item mais longo e `max-w-[28rem]` para antes do absurdo — a mesma regra que o
          SelectContent e o COMBOBOX_CONTENT ganharam no SELECT-04. Era `w-full`, e por isso
          nome longo era cortado num campo estreito. */}
      {/* ⚠ EM PORTAL, SOBRE RADIX POPOVER — PR-FIN-FILTRO-DROPDOWN-LARGURA-01. A lista era um `div absolute` DENTRO do
          componente: na última coluna da barra de filtros (Fornecedor) ela passava da borda e o container que rola
          ganhava rolagem horizontal — a página "andava" (medido: painel de 301px terminando a 22px da borda numa
          janela de 1.130). Agora é o `PopoverContent` da casa, igual ao `FavorecidoSelect`: portal, alinhado ao
          campo, virando de lado quando não cabe (`avoidCollisions`, `collisionPadding` 8) e nunca empurrando layout.
          ⚠ DENTRO DE DIALOG FUNCIONA porque é camada Radix: um portal feito à mão ficaria sob o `pointer-events: none`
          que o Dialog modal põe no resto da página.
          ⚠ LARGURA: mínimo = o campo (`--radix-popover-trigger-width`, que aqui é a âncora), máximo 320px (era 28rem =
          448, e crescia com o nome mais longo). Nome maior trunca, com o texto inteiro no `title`. Paleta: o vidro
          escuro de `COMBOBOX_CONTENT` (PR-UI-SELECT-05), a mesma do `FavorecidoSelect`. */}
      {open && (
        <PopoverContent
          align="start" sideOffset={2} collisionPadding={8} avoidCollisions
          onOpenAutoFocus={(e) => { e.preventDefault(); inputRef.current?.focus(); }}
          /* Clicar no próprio campo não fecha: é o gesto de "abrir", e o gatilho já reabre. */
          onInteractOutside={(e) => { if (containerRef.current?.contains(e.target as Node)) e.preventDefault(); }}
          data-testid="searchable-select-painel"
          /* ⚠ A LISTA ROLA DENTRO DE MODAL (SEARCHABLE-SELECT-ROLAGEM, medido no MAPA-IMPORT-01b-fix1): o painel vai num portal no <body>,
             FORA do conteúdo do Dialog, e o bloqueio de rolagem do Dialog (ouvinte de `wheel`/`touchmove` no document) cancelava a roda —
             lista longa (mais itens que a altura) ficava presa nos primeiros. A roda e o toque sobre o painel não sobem até o bloqueio.
             Fora de modal não muda nada: ninguém acima cancelava. */
          onWheel={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
          /* a paleta é `MENU_PALETA` (o dono, `menuPadrao.ts`), que chega pelo `COMBOBOX_CONTENT` do command.tsx —
             UI-DROPDOWN-PADRAO-01: opaca, a mesma do Select e do DropdownMenu */
          className={cn(COMBOBOX_CONTENT, 'max-w-[320px] rounded-md border shadow-md', contentClassName)}>
          <div className={cn('px-1 pt-1 pb-1', dense && 'sticky top-0 z-10 bg-zinc-600')}>
            <input
              ref={inputRef}
              value={search}
              onChange={e => alterarBusca(e.target.value)}
              placeholder={placeholder}
              /* ⚠ O MESMO CAMPO DO `CommandInput` (PR-UI-SELECT-05), NOS DOIS MODOS. O modo
                 padrao estava em `h-4 text-[9px]` — abaixo do piso de 10px da casa, e
                 ilegivel sobre o painel escuro. O denso estava em 12px, a regua ANTES do
                 SELECT-03. Agora e' um so': 28px de altura, 10px de texto, fundo
                 `zinc-900/60`. Os 12px que o comentario antigo defendia eram do tempo em
                 que o item tambem era 12px; hoje o sistema inteiro e' 10. */
              /* fix1: o campo de busca é `MENU_BUSCA` (zinc-700, texto branco, placeholder zinc-300, 9,5px) */
              className={cn(
                'w-full rounded border border-zinc-500/40 px-2 h-6 outline-none focus:ring-1 focus:ring-zinc-300',
                MENU_BUSCA,
              )}
              onKeyDown={handleKeyDown}
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
            />
          </div>
          {/* A23 — 224px no modo denso: com 300px a lista passava da dobra em tela baixa. */}
          {/* UI-DROPDOWN-PADRAO-02 — os DOIS modos com a mesma lista: ≥ 12 itens (era 120px no padrão = ~5 itens: a Morte › Categoria) */}
          <div ref={listRef} className={cn('overflow-y-auto', ALTURA_DA_LISTA_SO_BUSCA, dense ? 'px-1 pb-1' : 'px-0.5 pb-0.5')}>
            {selectableItems.map((o, idx) => (
              <React.Fragment key={o.value}>
              {'grupo' in o && o.grupo && (idx === 0 || !('grupo' in selectableItems[idx - 1]) || selectableItems[idx - 1].grupo !== o.grupo) ? (
                /* MAPA-AREA-TIPOS-02: o cabeçalho do grupo (não é item: o teclado e o realce pulam por ele) */
                <div className={cn('px-2 pb-0.5 pt-1.5 text-[9.5px] font-semibold', MENU_SECUNDARIO)} role="presentation" data-grupo={o.grupo}>{o.grupo}</div>
              ) : null}
              <button
                type="button"
                ref={el => { itemRefs.current[idx] = el; }}
                onClick={() => handleSelect(o.value)}
                onMouseEnter={() => setHighlightIdx(idx)}
                /* ⚠ UMA REGUA SO' PARA OS DOIS MODOS (PR-UI-SELECT-05): 10px/14px, 22px de
                   altura, `py-1` — a mesma do `SelectItem` e do `CommandItem` desde o
                   SELECT-04. Antes o denso era 12px/26px (a regua ANTES do SELECT-03) e o
                   padrao era 9px/1.5px, abaixo do piso da casa. O que distingue `dense`
                   continua sendo o GATILHO e a altura da lista, nao o item.
                   ⚠ REALCE ESCURO: `bg-accent` e' claro e sumia sobre o painel novo. */
                className={cn(
                  'w-full text-left rounded-sm cursor-pointer',
                  MENU_ITEM,
                  /* o realce vem do dono (`MENU_REALCE`, fix1): zinc-700 sobre o painel zinc-600 */
                  idx === highlightIdx && MENU_REALCE,
                  idx !== highlightIdx && MENU_REALCE_HOVER,
                  value === o.value && 'font-semibold',
                )}
              >
                {/* ⚠ O NOME ENCOLHE, A CONTAGEM NAO: com `truncate` no conjunto, o
                    numero seria a primeira coisa a sumir — e ele e' o motivo do
                    operador estar olhando. */}
                <span className="flex items-center gap-1 min-w-0">
                  {/* ⚠ O TEXTO INTEIRO NO `title` — A23. `truncate` sem ele esconde a
                      identidade do item e o operador não tem como recuperá-la. */}
                  <span className="truncate" title={o.label}>{o.label}</span>
                  {o.hint ? <span className="shrink-0 opacity-60">· {o.hint}</span> : null}
                  {'apelidos' in o && apelidoQueCasou(o) ? (
                    <span className={cn('ml-auto shrink-0 pl-2', MENU_SECUNDARIO)} data-testid="ss-apelido">{apelidoQueCasou(o)}</span>
                  ) : null}
                </span>
                {o.sub ? (
                  /* fix1: no painel cinza o amber-500 e o zinc-400 sumiam — amber-100 (6,94:1) e zinc-200 (6,09:1) sobre zinc-600 */
                  <span className={cn('block text-[9.5px]', subInteiro ? 'whitespace-normal break-words' : 'truncate',
                    o.subAlerta ? 'text-amber-100' : MENU_SECUNDARIO)} title={o.sub}>
                    {o.sub}
                  </span>
                ) : null}
              </button>
              </React.Fragment>
            ))}
            {filtered.length === 0 && (
              <div className={cn('px-2 py-3 text-center', MENU_VAZIO)}>Nenhum resultado</div>
            )}
            {/* LISTAS-DIGITAVEIS-01 — o "+ Criar" com o texto já escrito como vai ser gravado; a faixa do parecido/recusa no lugar dele */}
            {mostraCriar && criarComTexto && !faixaAtual && (
              <button type="button" data-testid="ss-criar" disabled={criando} onMouseDown={e => e.preventDefault()}
                onClick={() => { void criarDoTexto(false); }}
                className={cn('w-full truncate text-left rounded-sm text-sky-100 border-t border-zinc-500/40', MENU_REALCE_HOVER, MENU_ITEM,
                  criando && 'opacity-60')}
                title={`Criar "${criarComTexto.frase(textoDoCriar)}"`}>
                {criando ? 'Criando…' : `+ Criar "${criarComTexto.frase(textoDoCriar)}"`}
              </button>
            )}
            {faixaAtual && (
              <div data-testid="ss-faixa" className={cn('mt-0.5 rounded-sm border-t border-zinc-500/40 px-2 py-1.5 text-[9.5px] leading-[14px] text-white', MENU_REALCE)}>
                <div className="mb-1">{faixaAtual.mensagem}</div>
                <div className="flex flex-wrap gap-1">
                  {faixaAtual.opcoes.map((op) => (
                    <button key={op.value} type="button" data-testid="ss-usar" onMouseDown={e => e.preventDefault()}
                      onClick={() => handleSelect(op.value)}
                      className="max-w-full truncate rounded border border-white bg-white px-1.5 font-semibold text-[#1B2A44]" title={op.label}>
                      Usar "{op.label}"
                    </button>
                  ))}
                  {faixaAtual.mesmoAssim && (
                    <button type="button" data-testid="ss-mesmo-assim" disabled={criando} onMouseDown={e => e.preventDefault()}
                      onClick={() => { void criarDoTexto(true); }}
                      className={cn('rounded border border-zinc-400 px-1.5 text-white', criando && 'opacity-60')}>
                      {criando ? 'Criando…' : 'Criar mesmo assim'}
                    </button>
                  )}
                </div>
              </div>
            )}
            {excedente > 0 && (
              <div className={cn('px-2 py-1 border-t border-zinc-500/40', MENU_VAZIO)}>
                +{excedente} resultado{excedente === 1 ? '' : 's'} — refine a busca
              </div>
            )}
            {/* ⚠ A AÇÃO MORA NO FIM DA LISTA, não num botão ao lado do campo: quem procurou
                e não achou está OLHANDO A LISTA — é ali que "não está aqui, cadastre" tem
                de aparecer. Fica sempre visível, mesmo com a busca vazia, porque o operador
                muitas vezes já sabe que o comprador é novo. */}
            {acaoFinal && (
              <button type="button" onMouseDown={e => e.preventDefault()}
                onClick={() => { setOpen(false); acaoFinal.onSelect(); }}
                className={cn('w-full text-left rounded-sm text-sky-100 border-t border-zinc-500/40', MENU_REALCE_HOVER, MENU_ITEM)}>
                {acaoFinal.label}
              </button>
            )}
          </div>
        </PopoverContent>
      )}
    </Popover>
  );
}
