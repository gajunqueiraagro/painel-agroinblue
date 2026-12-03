/**
 * NF-CARTAO-SUGERE-02 (Gabriel 13:41 regra · 13:56 print no modal real aprovado) — os CHIPS das últimas compras do fornecedor, NO MODAL
 * PADRÃO, numa linha de 26 px logo abaixo de "Conta origem *" (nada muda de lugar). Cada chip = uma conta em que o fornecedor (e os
 * cadastros irmãos: mesma raiz de CNPJ ou a mesma loja sem o número) foi pago, na ordem de mais vezes: nome · vezes · última compra, cada
 * um no seu segmento de largura fixa (o NOME cede com "…", nunca a data; o title tem tudo). Um clique = a conta. O ⓘ abre as 10 últimas (só quando o banco as manda: sem o lote 119550 ele não aparece).
 * Só mostra o que o banco devolveu (`fn_conta_sugerida_historico`); sem compra nenhuma, a linha não aparece.
 */
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import type { HistoricoDeContas } from '@/lib/financeiro/contaSugerida';

export interface ContaDoChip { id: string; nome_conta: string; nome_exibicao: string | null; tipo_conta: string | null }

/** no máximo 3 chips (a linha tem 728 px a 1168) */
export const MAX_CHIPS = 3;

const dataBr = (iso: string): string => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso); return m ? `${m[3]}/${m[2]}/${m[1]}` : '—'; };
const valorBr = (v: number): string => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nomeDa = (c: ContaDoChip | undefined): string => (c ? c.nome_exibicao || c.nome_conta : 'Conta removida');
const ROTULO_DO_STATUS: Readonly<Record<string, string>> = {
  previsto: 'Previsto', programado: 'Programado', agendado: 'Agendado', realizado: 'Realizado', conciliado: 'Conciliado',
};

/** Os chips (puro; testado): as contas do histórico do fornecedor que existem na lista, na ordem do banco, até `MAX_CHIPS`. */
export function chipsDoHistorico(hist: HistoricoDeContas | null | undefined, contas: readonly ContaDoChip[]):
  { contaId: string; nome: string; cartao: boolean; n: number; ultimo: string }[] {
  if (!hist) return [];
  const porId = new Map(contas.map((c) => [c.id, c]));
  return hist.fornecedor.filter((f) => porId.has(f.contaId)).slice(0, MAX_CHIPS)
    .map((f) => { const c = porId.get(f.contaId); return { contaId: f.contaId, nome: nomeDa(c), cartao: c?.tipo_conta === 'cartao', n: f.n, ultimo: f.ultimo }; });
}

export function UltimasComprasDoFornecedor({ historico, contas, contaId, onEscolher, disabled }: {
  historico: HistoricoDeContas | null | undefined; contas: readonly ContaDoChip[]; contaId: string;
  onEscolher: (contaId: string) => void; disabled?: boolean;
}) {
  const chips = chipsDoHistorico(historico, contas);
  if (!chips.length) return null;
  const meses = historico?.meses ?? 12;
  const porId = new Map(contas.map((c) => [c.id, c]));
  const ultimas = historico?.ultimas ?? [];
  return (
    <div className="flex h-[26px] items-center gap-1 overflow-hidden whitespace-nowrap" data-testid="ultimas-compras">
      <span className="w-[92px] flex-none text-[9.5px] text-muted-foreground"
        title={`Contas em que este fornecedor foi pago nos últimos ${meses} meses (as lojas irmãs juntas)`}>Últimas compras</span>
      {chips.map((c) => {
        const on = c.contaId === contaId;
        return (
          <button key={c.contaId} type="button" disabled={disabled} onClick={() => onEscolher(c.contaId)}
            title={`${c.nome} · ${c.n} ${c.n === 1 ? 'compra' : 'compras'} em ${meses} meses · última ${dataBr(c.ultimo)}`}
            data-testid={`ultimas-compras-chip-${c.contaId}`} aria-pressed={on}
            className={cn('inline-flex h-5 flex-none overflow-hidden rounded-full border text-[10px] disabled:opacity-60',
              on ? 'border-[#1a2742] bg-[#1a2742] text-white' : 'border-[#9cb3e6] bg-white text-[#1a2742]')}>
            <span className="flex w-[100px] items-center overflow-hidden px-[5px]"><span className="truncate">{c.cartao ? '💳' : '🏦'} {c.nome}</span></span>
            <span className={cn('flex w-[28px] items-center justify-end border-l px-[5px] tabular-nums', on ? 'border-white/25' : 'border-[#d6e0f5]')}>{c.n}×</span>
            <span className={cn('flex w-[66px] items-center justify-center border-l px-[5px] tabular-nums', on ? 'border-white/25' : 'border-[#d6e0f5]')}>{dataBr(c.ultimo)}</span>
          </button>
        );
      })}
      {ultimas.length > 0 && <Popover>
        <PopoverTrigger asChild>
          <button type="button" className="inline-flex h-[18px] w-[18px] flex-none items-center justify-center rounded-full border border-[#9cb3e6] text-[10px] text-[#1a2742]"
            title="as últimas compras deste fornecedor" data-testid="ultimas-compras-info">ⓘ</button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-[580px] p-2 text-[10px]" data-testid="ultimas-compras-tabela">
          <p className="mb-1 text-[10px] font-semibold">Últimas compras deste fornecedor (as lojas irmãs juntas)</p>
          <table className="w-full table-fixed border-collapse text-[10px]">
            <colgroup><col className="w-[74px]" /><col className="w-[46px]" /><col className="w-[82px]" /><col /><col className="w-[72px]" /><col className="w-[74px]" /></colgroup>
            <thead><tr className="h-[22px] bg-[#1a2742] text-[9.5px] text-white">
              <th className="font-medium">Data compra</th><th className="font-medium">Loja nº</th><th className="font-medium">NF</th>
              <th className="px-1 text-left font-medium">Conta</th><th className="px-1 text-right font-medium">Valor</th><th className="font-medium">Status</th>
            </tr></thead>
            <tbody>
              {ultimas.map((u) => (
                <tr key={u.id} className="h-[26px] border-b border-[#e6eaf0]">
                  <td className="text-center tabular-nums">{dataBr(u.data)}</td>
                  <td className="text-center tabular-nums">{u.loja ?? '—'}</td>
                  <td className="text-center tabular-nums">{u.nf ?? '—'}</td>
                  <td className="truncate px-1" title={nomeDa(u.contaId ? porId.get(u.contaId) : undefined)}>{nomeDa(u.contaId ? porId.get(u.contaId) : undefined)}</td>
                  <td className="px-1 text-right tabular-nums">{valorBr(u.valor)}</td>
                  <td className="text-center">{ROTULO_DO_STATUS[u.status] ?? u.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </PopoverContent>
      </Popover>}
    </div>
  );
}
