/**
 * NF-CARTAO-SUGERE-01 · soma (Gabriel 30/11 07:27) — o atalho "ver N itens ▸" logo abaixo de "Produto / descrição": um MINIMODAL ancorado no
 * campo com os itens da nota (Nº · Descrição · Qtd · Valor · Conta, régua compacta, total no rodapé), SEM trocar de aba. Esc / clique fora só
 * fecha (o operador segue onde estava); "abrir Itens da nota" no rodapé, para quem quer editar. Um componente só (Novo · do XML, + Da nota,
 * Caixa). Descrição em tabela: uma linha com "…" e o texto inteiro no title; número e valor nunca cortam.
 */
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

export interface ItemParaVer { nItem: number; descricao: string; quantidade: string | null; unidade: string | null; liquidoCent: number; conta: string | null }

const brl = (c: number) => (c / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const qtd = (q: string | null, u: string | null) => {
  if (!q) return '—';
  const n = Number(q);
  return `${Number.isFinite(n) ? n.toLocaleString('pt-BR', { maximumFractionDigits: 4 }) : q}${u ? ` ${u}` : ''}`;
};

export function VerItensDaNota({ itens, aoAbrirItens, className }: { itens: readonly ItemParaVer[]; aoAbrirItens?: () => void; className?: string }) {
  if (!itens.length) return null;
  const total = itens.reduce((s, i) => s + i.liquidoCent, 0);
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" className={cn('text-[10px] leading-[13px] text-primary hover:underline', className)} data-testid="ver-itens">
          ver {itens.length} {itens.length === 1 ? 'item' : 'itens'} ▸
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[560px] max-w-[90vw] p-0" data-testid="ver-itens-mini">
        <div className="max-h-[260px] overflow-y-auto">
          <table className="w-full table-fixed border-collapse text-[10px]">
            <colgroup><col style={{ width: 28 }} /><col /><col style={{ width: 70 }} /><col style={{ width: 80 }} /><col style={{ width: 150 }} /></colgroup>
            <thead className="sticky top-0 bg-primary text-primary-foreground"><tr>
              <th className="h-[22px] px-1 text-center text-[9.5px] font-medium">Nº</th>
              <th className="h-[22px] px-1 text-left text-[9.5px] font-medium">Descrição</th>
              <th className="h-[22px] px-1 text-right text-[9.5px] font-medium">Qtd</th>
              <th className="h-[22px] px-1 text-right text-[9.5px] font-medium">Valor</th>
              <th className="h-[22px] px-1 text-left text-[9.5px] font-medium">Conta</th>
            </tr></thead>
            <tbody>
              {itens.map((i) => (
                <tr key={i.nItem} className="h-[19px] border-b border-border/40" data-testid="ver-itens-linha">
                  <td className="px-1 text-center tabular-nums">{i.nItem}</td>
                  <td className="truncate px-1" title={i.descricao}>{i.descricao}</td>
                  <td className="whitespace-nowrap px-1 text-right tabular-nums">{qtd(i.quantidade, i.unidade)}</td>
                  <td className="whitespace-nowrap px-1 text-right tabular-nums">{brl(i.liquidoCent)}</td>
                  <td className="truncate px-1" title={i.conta ?? 'sem conta sugerida'}>{i.conta ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex h-[23px] items-center gap-2 bg-primary px-2 text-[10px] text-primary-foreground">
          <span className="flex-1">{itens.length} {itens.length === 1 ? 'item' : 'itens'}</span>
          <span className="tabular-nums" data-testid="ver-itens-total">Total {brl(total)}</span>
          {aoAbrirItens && (
            <button type="button" className="underline" onClick={aoAbrirItens} data-testid="ver-itens-abrir">abrir Itens da nota</button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
