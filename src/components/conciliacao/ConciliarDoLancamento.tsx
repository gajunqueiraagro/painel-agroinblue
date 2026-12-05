/**
 * CONC-IDA-VOLTA-01 · A (mock aprovado 02/12; D1 = por cima, D2 = a tabela do Espelho, D3 = A primeiro) — o "Conciliar…" do lançamento:
 * abre POR CIMA da lista do Financeiro a Conferência daquela CONTA e MÊS (o MESMO `EspelhoConciliacaoTab` da Conciliação, conta e mês
 * travados), já no DIA do lançamento. A lista de baixo nunca desmonta: fechar = voltar exatamente onde estava (filtros e rolagem). No rodapé,
 * "◀ Pendente anterior · Próxima pendente ▶" anda pelos lançamentos sem conciliar da mesma conta/mês, na ordem da lista de baixo.
 */
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { EspelhoConciliacaoTab } from '@/components/financeiro-v2/EspelhoConciliacaoTab';
import { rotuloDoMes } from '@/lib/financeiro/fluxoPrevisto';

const brl = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function ConciliarDoLancamento({ aberto, aoFechar, clienteId, contaId, nomeConta, ano, mes, dia, descricao, valor,
  posicao, totalPendentes, aoAnterior, aoProximo }: {
  aberto: boolean;
  aoFechar: () => void;
  clienteId: string;
  contaId: string;
  nomeConta: string;
  ano: string;
  mes: string;
  dia: string;
  descricao: string;
  /** com o sinal (saída negativa) */
  valor: number;
  /** 1-based na lista de pendentes da conta/mês; nulo = o lançamento já está conciliado */
  posicao: number | null;
  totalPendentes: number;
  aoAnterior: (() => void) | null;
  aoProximo: (() => void) | null;
}) {
  const rotuloMes = rotuloDoMes(`${ano}-${mes}`);
  const titulo = `Conciliar · ${nomeConta} · ${rotuloMes} — para: ${descricao} ${brl(valor)}`;
  return (
    <Dialog open={aberto} onOpenChange={(o) => { if (!o) aoFechar(); }}>
      <DialogContent className="flex h-[calc(100vh-32px)] w-[min(1400px,calc(100vw-32px))] max-w-none flex-col gap-0 overflow-hidden p-0 [&>button.absolute]:right-3 [&>button.absolute]:top-2 [&>button.absolute]:text-primary-foreground"
        data-testid="conciliar-do-lancamento">
        <div className="flex h-9 shrink-0 items-center bg-primary pl-3 pr-10 text-primary-foreground">
          <DialogTitle className="min-w-0 flex-1 truncate text-[12px] font-semibold" title={titulo}>{titulo}</DialogTitle>
          <DialogDescription className="sr-only">A Conferência desta conta e mês, por cima da lista de lançamentos.</DialogDescription>
        </div>
        <div className="min-h-0 flex-1 overflow-hidden" data-testid="conciliar-do-lancamento-espelho">
          {aberto && (
            <EspelhoConciliacaoTab clienteId={clienteId} contaId={contaId} ano={ano} mes={mes} aba="conferencia" diaFoco={dia} />
          )}
        </div>
        <div className="flex h-10 shrink-0 items-center gap-2 border-t px-3">
          <Button type="button" variant="outline" size="sm" className="h-[22px] px-2 text-[10px]" disabled={!aoAnterior}
            onClick={() => aoAnterior?.()} data-testid="conciliar-pendente-anterior">◀ Pendente anterior</Button>
          <Button type="button" variant="outline" size="sm" className="h-[22px] px-2 text-[10px]" disabled={!aoProximo}
            onClick={() => aoProximo?.()} data-testid="conciliar-proxima-pendente">Próxima pendente ▶</Button>
          <span className="text-[10px] text-muted-foreground tabular-nums" data-testid="conciliar-posicao">
            {posicao ? `${posicao} de ${totalPendentes} sem conciliar nesta conta/mês` : `já conciliado · ${totalPendentes} sem conciliar nesta conta/mês`}
          </span>
          <span className="ml-auto" />
          <Button type="button" size="sm" className="h-[22px] px-3 text-[10px]" onClick={aoFechar} data-testid="conciliar-fechar">Fechar e voltar à lista</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
