/**
 * ABAS-PADRAO-01 (Gabriel 03/12 14:34, opção A — "aba de pasta") — AS ABAS DA CASA: NAVEGAÇÃO, trocam o conteúdo da tela/modal.
 *   - cada aba é uma CAIXA com borda (cara de aba), 26 px, texto 10; a ativa é BRANCA, em negrito 600, com o filete navy em cima e "aberta"
 *     para o conteúdo (sem a borda de baixo); a inativa é cinza-azulada com contraste ≥ 6 (o Segmentado dava 4,1); passar o mouse clareia;
 *   - CONTADOR opcional em selo (navy na ativa);
 *   - acessível: `role=tablist`/`tab`, `aria-selected`, setas ← → / Home / End movem e escolhem;
 *   - NADA SE DESLOCA: a largura de cada aba é a do rótulo em NEGRITO (cópia invisível), então trocar de aba não mexe nas vizinhas.
 * ⚠ O `Segmentado` segue SÓ como ALTERNADOR (Mensal/Anual, Cabeças/@/R$): mesmo conteúdo, outra leitura. Aba feita à mão, `TabsList` cru ou
 *   `Segmentado` com estado de aba reprovam no `check:ui-abas` (baseline só cai).
 */
import type { KeyboardEvent, ReactNode } from 'react';
import { useRef } from 'react';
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
    <div role="tablist" aria-label={rotuloDaLista} data-testid={testId} onKeyDown={teclas}
      className={cn('flex shrink-0 items-end gap-0.5 border-b border-slate-400 pl-1', className)} style={{ height: ALTURA_DAS_ABAS }}>
      {opcoes.map((o, i) => {
        const ativa = o.valor === valor;
        return (
          <button key={o.valor} ref={(el) => { refs.current[i] = el; }} type="button" role="tab" aria-selected={ativa} tabIndex={ativa ? 0 : -1}
            disabled={o.desabilitada} title={o.title} data-testid={`${testId}-${o.valor}`}
            onClick={() => { if (!o.desabilitada && !ativa) onEscolher(o.valor); }}
            className={cn('-mb-px inline-flex items-center gap-[5px] whitespace-nowrap rounded-t-md border px-3 leading-[12px]', CLASSE_REGUA.aba,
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
