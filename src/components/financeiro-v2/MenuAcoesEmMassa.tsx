/**
 * LANC-ACOES-MASSA-01 fatia 1 — o menu "Ações ▾" da barra dos marcados (mock v2 aprovado 15:42; A1): os grupos do mock no menu ESCURO da casa
 * (`menuPadrao`), com o TÍTULO DE GRUPO em cinza MAIS ESCURO que o fundo (regra do Gabriel 12:32, corrige a R5). O menu inteiro aparece; o que
 * não está nesta fatia fica desligado com o porquê no title. "Marcar realizado" e "Excluir" seguem também visíveis na barra (A1).
 */
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { MENU_ITEM, MENU_PALETA, MENU_REALCE_FOCO, MENU_SECUNDARIO } from '@/components/ui/menuPadrao';
import { GRUPOS_DO_MENU } from '@/lib/financeiro/acoesEmMassa';
import { cn } from '@/lib/utils';

/** o título de grupo: zinc-800 sobre o zinc-600 do menu, letra zinc-200 (o "cinza mais escuro" da regra de 12:32) */
export const TITULO_DE_GRUPO = 'bg-zinc-800 px-2 py-[3px] text-[9.5px] font-bold uppercase tracking-[0.06em] text-zinc-200';

export function MenuAcoesEmMassa({ onAcao, desligarTodas }: {
  onAcao: (chave: string) => void;
  /** com "todos do filtro" marcado, só o Trocar fornecedor vale (as outras são da página) */
  desligarTodas?: (chave: string) => string | null;
}) {
  return (
    /* modal={false}: o menu não trava a rolagem da página (com a trava, a lista de baixo perdia o cabeçalho preso a 1366 — o gate pegou) */
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button size="sm" variant="outline" className="h-6 gap-1 px-2 text-[10px]" data-testid="lote-acoes">Ações ▾</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className={cn('w-[250px] p-0 pb-1', MENU_PALETA)} data-testid="lote-acoes-menu">
        {GRUPOS_DO_MENU.map((g, i) => (
          <div key={g.titulo}>
            <DropdownMenuLabel className={cn(TITULO_DE_GRUPO, i > 0 && 'mt-1')} data-testid="lote-acoes-grupo">{g.titulo}</DropdownMenuLabel>
            {g.itens.map((it) => {
              const fora = it.desligado ?? desligarTodas?.(it.chave) ?? null;
              return (
                <DropdownMenuItem key={it.chave} disabled={!!fora} title={fora ?? undefined} onSelect={() => onAcao(it.chave)}
                  className={cn(MENU_ITEM, MENU_REALCE_FOCO, 'flex rounded-none text-white data-[disabled]:opacity-50')} data-testid={`lote-acao-${it.chave}`}>
                  <span className="min-w-0 flex-1">{it.rotulo}</span>
                  {it.dica && <span className={cn('ml-2 flex-none text-[9.5px]', MENU_SECUNDARIO)}>{it.dica}</span>}
                </DropdownMenuItem>
              );
            })}
          </div>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
