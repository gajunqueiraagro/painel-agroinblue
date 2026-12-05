/**
 * ABAS-PADRAO-01 (Gabriel 03/12 14:34, opção A — "aba de pasta") — AS ABAS DA CASA: NAVEGAÇÃO, trocam o conteúdo da tela/modal.
 *   - cada aba é uma CAIXA com borda (cara de aba), 26 px, texto 10; a ativa é BRANCA, em negrito 600, com o filete navy em cima e "aberta"
 *     para o conteúdo (sem a borda de baixo); a inativa é cinza-azulada com contraste ≥ 6 (o Segmentado dava 4,1); passar o mouse clareia;
 *   - CONTADOR opcional em selo (navy na ativa);
 *   - acessível: `role=tablist`/`tab`, `aria-selected`, setas ← → / Home / End movem e escolhem;
 *   - NADA SE DESLOCA: a largura de cada aba é a do rótulo em NEGRITO (cópia invisível), então trocar de aba não mexe nas vizinhas;
 *   - SEM LUGAR, ROLA NO LUGAR (o gate a 918–1440: as 9 abas da Receita e o bloco do meio da VG não cabiam): a fileira encolhe até o espaço
 *     dela e rola na horizontal, a aba nunca encolhe nem corta; a escolhida vem para a vista (UI-SEM-CORTE-02, como o contrato). A linha de
 *     baixo é uma sombra interna da fileira (não borda): fica parada enquanto rola e a aba aberta, branca por cima, a cobre.
 * ⚠ O `Segmentado` segue SÓ como ALTERNADOR (Mensal/Anual, Cabeças/@/R$): mesmo conteúdo, outra leitura. Aba feita à mão, `TabsList` cru ou
 *   `Segmentado` com estado de aba reprovam no `check:ui-abas` (baseline só cai).
 */
import type { KeyboardEvent, ReactNode } from 'react';
import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { CLASSE_REGUA, REGUA } from '@/lib/ui/regua';

export interface OpcaoDeAba<T extends string> {
  valor: T;
  rotulo: string;
  /** o selo depois do rótulo; nulo/ausente = sem selo (0 é número e aparece) */
  contador?: number | null;
  title?: string;
  desabilitada?: boolean;
}

/** Quanto a fileira rola na horizontal para a aba ficar à vista (0 = já está). Só a fileira: nunca a página. PURA. */
export function deslocamentoParaVer(fileira: { left: number; right: number }, aba: { left: number; right: number }): number {
  if (aba.left < fileira.left) return aba.left - fileira.left;
  if (aba.right > fileira.right) return Math.min(aba.right - fileira.right, aba.left - fileira.left);
  return 0;
}

/** a altura e a fonte vêm da RÉGUA ÚNICA (`regua.json`: aba 26, texto 10) — o check:regua lê o mesmo número */
export const ALTURA_DAS_ABAS = REGUA.aba;

export function Abas<T extends string>({ valor, onEscolher, opcoes, className, testId = 'abas', rotuloDaLista }: {
  valor: T;
  onEscolher: (v: NoInfer<T>) => void;
  opcoes: ReadonlyArray<OpcaoDeAba<NoInfer<T>>>;
  className?: string;
  testId?: string;
  /** o nome da barra para leitor de tela ("Abas do contrato") */
  rotuloDaLista?: string;
}): ReactNode {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const ativas = opcoes.filter((o) => !o.desabilitada);
  /* a fileira que rola abre com a escolhida à vista (só na ABERTURA: o clique é numa aba que já se vê, e rolar ali deslocaria as vizinhas —
     o check:ui-desloca a 918 pegou; no teclado o próprio foco traz a aba). Só na horizontal: nunca puxa a página. */
  const iInicial = useRef(opcoes.findIndex((o) => o.valor === valor));
  /* ⚠ VG-AREA-FONTE-UNICA-01 (04/12): era `scrollIntoView({ block: 'nearest' })` — com a fileira abaixo da dobra (a VG a 1000×600, 814×530,
     750×483) o navegador ROLAVA A PÁGINA para trazê-la e a tela inteira descia (+114 a +410 px; 276 deslocamentos no check:ui-desloca de
     visao-geral-02). Agora só o `scrollLeft` da própria fileira: a página nunca se mexe. */
  const lista = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const l = lista.current; const b = refs.current[iInicial.current];
    if (l && b) l.scrollLeft += deslocamentoParaVer(l.getBoundingClientRect(), b.getBoundingClientRect());
  }, []);
  const teclas = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = ativas.findIndex((o) => o.valor === valor);
    const alvo = e.key === 'ArrowRight' ? ativas[(i + 1) % ativas.length] : e.key === 'ArrowLeft' ? ativas[(i - 1 + ativas.length) % ativas.length]
      : e.key === 'Home' ? ativas[0] : e.key === 'End' ? ativas[ativas.length - 1] : null;
    if (!alvo) return;
    e.preventDefault();
    onEscolher(alvo.valor);
    refs.current[opcoes.indexOf(alvo)]?.focus();
  };
  return (
    <div ref={lista} role="tablist" aria-label={rotuloDaLista} data-testid={testId} onKeyDown={teclas}
      className={cn('flex min-w-0 shrink items-end gap-0.5 overflow-x-auto overflow-y-hidden pl-1 shadow-[inset_0_-1px_0_#94a3b8] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden', className)} style={{ height: ALTURA_DAS_ABAS }}>
      {opcoes.map((o, i) => {
        const ativa = o.valor === valor;
        return (
          <button key={o.valor} ref={(el) => { refs.current[i] = el; }} type="button" role="tab" aria-selected={ativa} tabIndex={ativa ? 0 : -1}
            disabled={o.desabilitada} title={o.title} data-testid={`${testId}-${o.valor}`}
            /* o foco do clique NÃO rola a fileira (o navegador traria a aba meio escondida e deslocaria as vizinhas): foca sem rolar */
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => { e.currentTarget.focus({ preventScroll: true }); if (!o.desabilitada && !ativa) onEscolher(o.valor); }}
            className={cn('inline-flex shrink-0 items-center gap-[5px] whitespace-nowrap rounded-t-md border px-3 leading-[12px]', CLASSE_REGUA.aba,
              'focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-navy',
              ativa ? 'cursor-default border-slate-400 border-b-white bg-white font-semibold text-navy shadow-[inset_0_2px_0_#1e3a5f]'
                : 'cursor-pointer border-slate-300 border-b-slate-400 bg-[#e8edf3] font-medium text-slate-600 hover:bg-slate-50 hover:text-navy',
              o.desabilitada && 'cursor-default opacity-50 hover:bg-[#e8edf3] hover:text-slate-600')}>
            {/* a largura é a do rótulo em negrito: a aba não cresce ao ser escolhida (UI-SEM-DESLOCAR-01) */}
            <span className="inline-grid">
              <span className="col-start-1 row-start-1">{o.rotulo}</span>
              <span aria-hidden className="invisible col-start-1 row-start-1 font-semibold">{o.rotulo}</span>
            </span>
            {o.contador != null && (
              <span className={cn('inline-flex h-[14px] min-w-[16px] items-center justify-center rounded-full px-1 text-[9.5px] font-semibold tabular-nums',
                ativa ? 'bg-navy text-white' : 'bg-slate-300 text-slate-800')} data-testid={`${testId}-${o.valor}-contador`}>{o.contador}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
