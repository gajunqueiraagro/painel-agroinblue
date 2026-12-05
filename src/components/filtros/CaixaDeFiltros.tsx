/**
 * A CAIXA DE FILTROS da casa — OC-LISTA-LAYOUT-01 (Chat 01/12 10:40: "Reutilizar os componentes do FinanceiroV2Tab, sem 2ª implementação").
 * Nasceu da caixa de Lançamentos (LANC-FILTROS-02a, Gabriel 25/11, mock lancamentos-filtros-ref/mock-aprovado.html): branca, cantos de 10px,
 * o cabeçalho "Filtros · N ativos · Limpar" (26px) e, embaixo, a GRADE de campos de quem usa. O meio do cabeçalho (avisos, chips) e as
 * ações da direita são de quem usa. A régua dos campos também mora aqui: rótulo 9,5 (`LBL_DO_FILTRO`) e campo de 24px a 10
 * (`campoDoFiltro`): no padrão cinza, ativo azul claro (UI-FONTES-REGUA-01).
 * Hoje: Lançamentos (FinanceiroV2Tab) e Operações Comerciais (CentralOperacoesComerciais).
 */
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { textoDosAtivos } from '@/lib/financeiro/filtrosAtivosDaLista';

/* LANC-FILTROS-02a — a régua da caixa de filtros (UI-FONTES-REGUA-01): rótulo 9,5 · campo 24px a 10 (FIN-FILTROS-03, a régua do CPR); no padrão cinza, ativo azul claro */
export const LBL_DO_FILTRO = 'mb-px block text-[9.5px] leading-[11px] text-[#5b6577]';
export const campoDoFiltro = (ativo: boolean) => cn('h-6 w-full rounded-md border px-[7px] text-[10px] font-normal',
  ativo ? 'border-[#9fb3d6] bg-[#eef3fb] text-[#1a2742]' : 'border-[#c5cdd9] bg-[#eef1f6]');

export interface CaixaDeFiltrosProps {
  ativos: number;
  onLimpar: () => void;
  /** o meio do cabeçalho (avisos, chips); sem ele, um espaço que empurra as ações para a direita */
  meio?: ReactNode;
  /** as ações da direita do cabeçalho */
  acoes?: ReactNode;
  recolhida?: boolean;
  testid?: string;
  children?: ReactNode;
}

export function CaixaDeFiltros({ ativos, onLimpar, meio, acoes, recolhida = false, testid = 'filtros-da-lista', children }: CaixaDeFiltrosProps) {
  return (
    <div data-testid={testid} data-recolhida={recolhida ? 'sim' : 'nao'}
      className="shrink-0 rounded-[10px] border border-[#c5cdd9] bg-white px-2.5 pb-1.5 pt-1">
      <div className="flex h-[26px] min-w-0 items-center gap-2" data-testid="cabecalho-dos-filtros">
        <b className="flex-none text-[10px] font-semibold text-[#1a2742]">Filtros</b>
        <span className="w-[52px] flex-none rounded-[9px] bg-[#eef3fb] text-center text-[10px] leading-[15px] text-[#2d5fb8] tabular-nums" data-testid="filtros-ativos">
          {textoDosAtivos(ativos)}
        </span>
        <button type="button" onClick={onLimpar} data-testid="btn-limpar"
          className={cn('flex-none text-[10px] hover:underline', ativos > 0 ? 'text-[#2d5fb8]' : 'text-[#8b96aa]')}>Limpar</button>
        {meio ?? <span className="min-w-0 flex-1" />}
        {acoes}
      </div>
      {children}
    </div>
  );
}
