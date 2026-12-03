/**
 * O SELETOR DE ESCOLHA MÚLTIPLA DOS FILTROS — FIN-FILTROS-02 + UI-DROPDOWN-PADRAO-01 (mock v1 aprovado, Gabriel 02/12 13:34; adendo 12:58).
 * O MESMO GATILHO do `SearchableSelect` (24px, ✕ com o lugar reservado, ⇅) e o MESMO painel escuro (`COMBOBOX_CONTENT`, em portal Radix),
 * agora com: caixinha por item, "Marcar todos (N)" · "Limpar", busca de 28px com o cursor já dentro, os MARCADOS NO TOPO (uma linha os
 * separa do resto), item de 12px em linha de 24px e ~12 itens antes de rolar (`MENU_ITEM_LISTA`), largura mínima = o campo.
 * O CAMPO NÃO CRESCE: "Todos" · o nome · "3 fornecedores" (a lista inteira no `title`) — as regras em `@/lib/filtros/selecaoMultipla`.
 * ⚠ COMPONENTE IRMÃO, NÃO UMA PROP DO `SearchableSelect`: as 77 montagens de 1 valor ficam byte a byte como estavam (D1 do mock: só os
 *   filtros de Lançamentos agora; o resto converge depois, com o gate completo).
 * ⚠ VAZIO = TODOS (a convenção do Status e do Mês): nenhuma marca nunca esconde a lista.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronsUpDown, X } from 'lucide-react';
import * as PopoverPrimitive from '@radix-ui/react-popover';
import { Popover, PopoverContent } from '@/components/ui/popover';
import { COMBOBOX_CONTENT } from '@/components/ui/command';
import { ALTURA_DA_LISTA_NO_POPOVER, MENU_BUSCA_LISTA, MENU_ITEM_LISTA, MENU_REALCE, MENU_REALCE_HOVER, MENU_SECUNDARIO, MENU_VAZIO } from '@/components/ui/menuPadrao';
import { CLASSE_DO_INEXISTENTE, FRASE_VALOR_INEXISTENTE } from '@/components/shared/ValorInexistente';
import { casaNaBusca } from '@/lib/texto/busca';
import { alternar, marcadosNoTopo, naOrdemDaFoto, rotuloDoCampoMultiplo, tituloDoCampoMultiplo } from '@/lib/filtros/selecaoMultipla';
import { cn } from '@/lib/utils';

export interface OpcaoDoMultiplo {
  value: string;
  label: string;
  /** à direita, apagado (a contagem "12 lanç.", "inativo"); NÃO entra na busca */
  hint?: string;
  /** o `title` do item (ex.: CNPJ · cidade/UF) */
  titulo?: string;
  /** FIN-FILTROS-03 adendo — o detalhe NA MESMA LINHA, logo depois do nome, a 9px apagado ("CNPJ · Cidade/UF"); corta com "…" junto do nome
   *  (o inteiro no `title`); NÃO entra na busca (quem busca pelo documento é o `casa` do dono) */
  detalhe?: string;
  /** texto que ENTRA NA BUSCA e não aparece (os dígitos do CNPJ) */
  busca?: string;
}

/** acima disto o painel desenha só as primeiras (a busca corre sobre todas) — o mesmo corte do `SearchableSelect` */
const LIMITE_DESENHADO = 100;

export interface SelectMultiploProps {
  valores: string[];
  onValoresChange: (v: string[]) => void;
  opcoes: OpcaoDoMultiplo[];
  /** o rótulo do vazio ("Todos", "Todas") */
  todos?: string;
  /** "fornecedores", "selecionados" */
  plural: string;
  placeholder?: string;
  /** lista curta (o Status): sem o campo de busca */
  semBusca?: boolean;
  triggerClassName?: string;
  className?: string;
  /** P94 — um valor guardado não está nas opções do cliente: o campo diz "valor inexistente (limpar)" */
  valorInexistente?: boolean;
  disabled?: boolean;
  testid?: string;
  /** a regra de busca do DONO da lista (o fornecedor: `casaComABusca`, a busca única — FORN-BUSCA-UNICA-01); sem ela, `casaNaBusca` no
   *  nome e no `busca` da opção */
  casa?: (valor: string, busca: string) => boolean;
}

export function SelectMultiplo({
  valores, onValoresChange, opcoes, todos = 'Todos', plural, placeholder = 'Buscar...', semBusca = false, triggerClassName, className,
  valorInexistente = false, disabled = false, testid = 'select-multiplo', casa,
}: SelectMultiploProps) {
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState('');
  const [realce, setRealce] = useState(0);
  const ancora = useRef<HTMLDivElement>(null);
  const campoBusca = useRef<HTMLInputElement>(null);
  const lista = useRef<HTMLDivElement>(null);

  const rotulo = rotuloDoCampoMultiplo(valores, opcoes, { todos, plural });
  const titulo = tituloDoCampoMultiplo(valores, opcoes);
  const ativo = valores.length > 0;
  const inexistente = valorInexistente && ativo;

  const filtradas = useMemo(() => (busca.trim()
    ? opcoes.filter((o) => (casa ? casa(o.value, busca) : casaNaBusca(o.label, busca) || (!!o.busca && casaNaBusca(o.busca, busca))))
    : opcoes), [opcoes, busca, casa]);
  /* REGRA SOBERANA (Gabriel 03/12 08:23, Chat 09:00) — LISTA ABERTA NÃO SE DESLOCA: marcar/desmarcar não move item nem a rolagem. A ordem
     (os marcados no topo + a posição de cada opção) é a FOTO tirada ao ABRIR; os marcados de agora só sobem na próxima vez que a lista abrir.
     Opção que chegar com a lista aberta vai para o fim (nunca empurra as de cima). */
  const [fotoAoAbrir, setFotoAoAbrir] = useState<{ topo: readonly string[]; posicao: ReadonlyMap<string, number> }>({ topo: [], posicao: new Map() });
  const { marcadas, resto } = useMemo(() => marcadosNoTopo(naOrdemDaFoto(filtradas, fotoAoAbrir.posicao), fotoAoAbrir.topo), [filtradas, fotoAoAbrir]);
  const restoDesenhado = resto.slice(0, Math.max(0, LIMITE_DESENHADO - marcadas.length));
  const itens = [...marcadas, ...restoDesenhado];
  const excedente = resto.length - restoDesenhado.length;

  useEffect(() => { setRealce(0); }, [busca, aberto]);
  useEffect(() => {
    lista.current?.querySelector<HTMLElement>(`[data-idx="${realce}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [realce]);

  const abrir = () => {
    if (disabled) return;
    setFotoAoAbrir({ topo: [...valores], posicao: new Map(opcoes.map((o, i) => [o.value, i])) });
    setAberto(true); setTimeout(() => campoBusca.current?.focus(), 0);
  };
  const fechar = () => { setAberto(false); setBusca(''); };
  const marcar = (v: string) => onValoresChange(alternar(valores, v));
  /* "Marcar todos" = os que a busca achou (com a busca vazia, todas as opções), somados aos já marcados */
  const marcarTodos = () => onValoresChange([...new Set([...valores, ...filtradas.map((o) => o.value)])]);

  const teclado = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); fechar(); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); setRealce((i) => Math.min(i + 1, itens.length - 1)); return; }
    if (e.key === 'ArrowUp') { e.preventDefault(); setRealce((i) => Math.max(i - 1, 0)); return; }
    if (e.key === 'Enter' || (semBusca && e.key === ' ')) { e.preventDefault(); const it = itens[realce]; if (it) marcar(it.value); }
  };

  return (
    <Popover open={aberto} onOpenChange={(a) => { if (!a) fechar(); }}>
      <PopoverPrimitive.Anchor asChild>
        <div ref={ancora} className={cn('relative min-w-0', className)} data-testid={testid}>
          <button type="button" role="combobox" aria-expanded={aberto} disabled={disabled} onClick={abrir} title={titulo}
            onKeyDown={(e) => { if (!aberto && (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown')) { e.preventDefault(); abrir(); } }}
            data-testid={`${testid}-gatilho`}
            className={cn('flex w-full items-center justify-between rounded-md border border-input bg-background h-6 px-2.5 text-[10px]',
              'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1', disabled && 'opacity-50 cursor-not-allowed',
              triggerClassName, inexistente && CLASSE_DO_INEXISTENTE)}>
            {inexistente && !aberto
              ? <span data-testid="valor-inexistente" className="uma-linha-que-rola min-w-0 flex-1 text-left">{FRASE_VALOR_INEXISTENTE}</span>
              : <span className="min-w-0 flex-1 truncate text-left" title={titulo} data-reticencias-com-title="" data-testid={`${testid}-rotulo`}>{rotulo}</span>}
            <span className="flex items-center gap-0">
              {/* o ✕ tem o lugar reservado (A23): aparecer não move o texto */}
              <span onClick={ativo && !disabled ? (e) => { e.stopPropagation(); onValoresChange([]); } : undefined}
                className={cn('p-0.5', ativo && !disabled ? 'cursor-pointer hover:text-destructive' : 'invisible pointer-events-none')}
                data-testid={`${testid}-limpar-campo`} aria-label="Limpar">
                <X className="h-2.5 w-2.5" />
              </span>
              <ChevronsUpDown className="h-2.5 w-2.5 shrink-0 opacity-50" />
            </span>
          </button>
        </div>
      </PopoverPrimitive.Anchor>
      {aberto && (
        <PopoverContent align="start" sideOffset={2} collisionPadding={8} avoidCollisions
          onOpenAutoFocus={(e) => { e.preventDefault(); (semBusca ? lista.current : campoBusca.current)?.focus(); }}
          onInteractOutside={(e) => { if (e.target instanceof Node && ancora.current?.contains(e.target)) e.preventDefault(); }}
          onWheel={(e) => e.stopPropagation()} onTouchMove={(e) => e.stopPropagation()}
          data-testid={`${testid}-painel`}
          className={cn(COMBOBOX_CONTENT, 'max-w-[340px] rounded-md border p-1 shadow-md')}>
          {!semBusca && (
            <input ref={campoBusca} value={busca} onChange={(e) => setBusca(e.target.value)} onKeyDown={teclado} placeholder={placeholder}
              autoCorrect="off" autoCapitalize="none" spellCheck={false} data-testid={`${testid}-busca`}
              className={cn('mb-0.5 h-6 w-full rounded border border-zinc-500/40 px-2 outline-none focus:ring-1 focus:ring-zinc-300', MENU_BUSCA_LISTA)} />
          )}
          <div className="flex h-[22px] items-center justify-between px-1.5 text-[10px] text-sky-100">
            <button type="button" className="hover:underline" onClick={marcarTodos} data-testid={`${testid}-marcar-todos`}>Marcar todos ({filtradas.length})</button>
            <button type="button" className="hover:underline" onClick={() => onValoresChange([])} data-testid={`${testid}-limpar`}>Limpar</button>
          </div>
          <div ref={lista} tabIndex={-1} onKeyDown={teclado} role="listbox" aria-multiselectable
            className={cn('overflow-y-auto outline-none', ALTURA_DA_LISTA_NO_POPOVER)} data-testid={`${testid}-lista`}>
            {itens.map((o, i) => {
              const marcado = valores.includes(o.value);
              return (
                <div key={o.value}>
                  {i === marcadas.length && marcadas.length > 0 && <div className="my-0.5 h-px bg-zinc-500/50" role="separator" data-testid={`${testid}-separador`} />}
                  <button type="button" role="option" aria-selected={marcado} data-idx={i} data-marcado={marcado ? 'sim' : 'nao'}
                    onClick={() => marcar(o.value)} onMouseEnter={() => setRealce(i)}
                    className={cn('flex w-full items-center gap-1.5 rounded-sm text-left', MENU_ITEM_LISTA, i === realce ? MENU_REALCE : MENU_REALCE_HOVER)}>
                    <span className={cn('flex h-3 w-3 flex-none items-center justify-center rounded-[2px] border',
                      marcado ? 'border-white bg-white text-[#1a2742]' : 'border-zinc-300')}>
                      {marcado && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                    </span>
                    <span className="min-w-0 flex-1 truncate" title={o.titulo ?? o.label} data-reticencias-com-title="">{o.label}
                      {o.detalhe && <span className={cn('text-[9px] tabular-nums', MENU_SECUNDARIO)} data-testid={`${testid}-detalhe`}>{` · ${o.detalhe}`}</span>}</span>
                    {o.hint && <span className={cn('flex-none pl-2 text-[9px] tabular-nums', MENU_SECUNDARIO)}>{o.hint}</span>}
                  </button>
                </div>
              );
            })}
            {itens.length === 0 && <div className={cn('px-2 py-3 text-center', MENU_VAZIO)}>Nenhum resultado</div>}
          </div>
          {excedente > 0 && (
            <div className={cn('border-t border-zinc-500/40 px-2 py-1', MENU_VAZIO)} data-testid={`${testid}-excedente`}>
              Mostrando {itens.length} de {filtradas.length} — digite para refinar
            </div>
          )}
        </PopoverContent>
      )}
    </Popover>
  );
}
