/**
 * CONC-IDA-VOLTA-01 · B4 (mock aprovado 02/12, D1 = por cima) — da Conferência, "⇄ Ver no Financeiro": a MESMA lista de Lançamentos
 * (`FinanceiroV2Tab`) por cima, já na CONTA e no MÊS da Conferência, pelo `drillFilters` de sempre (com o drill a memória de filtros do
 * cliente não entra nem é gravada: a lista do Financeiro, quando o operador voltar a ela, segue com os filtros dele). A Conciliação atrás
 * nunca desmonta: fechar = voltar à Conferência no mesmo dia e rolagem. Moldura = a do "Conciliar…" (A), o mesmo painel grande.
 */
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { FinanceiroV2Tab, type FinV2DrillFilters } from '@/pages/FinanceiroV2Tab';
import { rotuloDoMes } from '@/lib/financeiro/fluxoPrevisto';

/** Os filtros da lista para a conta e o mês da Conferência (data financeira, todas as fazendas). */
export function filtrosDaConferencia(contaId: string, ano: string, mes: string): FinV2DrillFilters {
  return { anos: [ano], meses: [mes.padStart(2, '0')], contaOrigem: contaId, fazendaId: '__all__' };
}

export function VerNoFinanceiro({ aberto, aoFechar, contaId, nomeConta, ano, mes }: {
  aberto: boolean;
  aoFechar: () => void;
  contaId: string;
  nomeConta: string;
  ano: string;
  mes: string;
}) {
  const titulo = `Lançamentos · ${nomeConta} · ${rotuloDoMes(`${ano}-${mes.padStart(2, '0')}`)}`;
  return (
    <Dialog open={aberto} onOpenChange={(o) => { if (!o) aoFechar(); }}>
      <DialogContent className="flex h-[calc(100vh-32px)] w-[min(1400px,calc(100vw-32px))] max-w-none flex-col gap-0 overflow-hidden p-0 [&>button.absolute]:right-3 [&>button.absolute]:top-2 [&>button.absolute]:text-primary-foreground"
        data-testid="ver-no-financeiro-painel">
        <div className="flex h-9 shrink-0 items-center bg-primary pl-3 pr-10 text-primary-foreground">
          <DialogTitle className="min-w-0 flex-1 truncate text-[12px] font-semibold" title={titulo}>{titulo}</DialogTitle>
          <DialogDescription className="sr-only">A lista de lançamentos desta conta e mês, por cima da Conciliação.</DialogDescription>
        </div>
        <div className="min-h-0 flex-1 overflow-auto" data-testid="ver-no-financeiro-lista">
          {aberto && <FinanceiroV2Tab drillFilters={filtrosDaConferencia(contaId, ano, mes)} />}
        </div>
        <div className="flex h-10 shrink-0 items-center gap-2 border-t px-3">
          <span className="text-[10px] text-muted-foreground">Conta e mês da Conferência; os filtros salvos da sua lista do Financeiro não mudam.</span>
          <span className="ml-auto" />
          <Button type="button" size="sm" className="h-[22px] px-3 text-[10px]" onClick={aoFechar} data-testid="ver-no-financeiro-fechar">Fechar e voltar à Conciliação</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
