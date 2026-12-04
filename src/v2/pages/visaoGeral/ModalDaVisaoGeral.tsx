/**
 * VG-AJUSTES-02 item 1 (Gabriel 07:49: o "Receitas" do Caixa abria FORA do padrão — fundo branco, sem cabeçalho azul, o ✕ preto com anel
 * POR CIMA do valor) — o MODAL DE DETALHE da Visão geral, no padrão da casa (o mesmo do CasarComBancoModal e dos 43 modais com faixa):
 * a FAIXA azul (`bg-primary`, 36 px) com o título a 14 (`CLASSE_REGUA.tituloModal`) e UM ✕ branco nela; o ✕ padrão do `DialogContent`
 * (absoluto, preto, com anel) fica escondido; o valor e o recorte vão no CORPO, nunca debaixo do ✕. Todos os modais de detalhe da tela usam este.
 */
import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { CLASSE_REGUA } from '@/lib/ui/regua';
import { cn } from '@/lib/utils';

export function ModalDaVisaoGeral({ aberto, onFechar, titulo, largura = 'w-[640px]', children, testid }: {
  aberto: boolean; onFechar: () => void; titulo: ReactNode;
  /** a largura do modal (o corpo decide: a tabela por fazenda é larga) */
  largura?: string;
  children: ReactNode; testid?: string;
}) {
  return (
    <Dialog open={aberto} onOpenChange={(v) => { if (!v) onFechar(); }}>
      <DialogContent className={cn(largura, 'max-w-[95vw] max-h-[90vh] flex flex-col grid-cols-[minmax(0,1fr)] gap-0 overflow-hidden p-0 [&>button.absolute]:hidden')}
        data-testid={testid}>
        <div className="flex h-9 shrink-0 items-center justify-between gap-2 bg-primary px-3 text-primary-foreground" data-testid="vg-modal-faixa">
          <DialogTitle className={cn('min-w-0 truncate font-semibold leading-[1.3]', CLASSE_REGUA.tituloModal) /* UI-CLEAN-01 (2): truncate + leading-none cortava g/p/q */}>{titulo}</DialogTitle>
          <button type="button" onClick={onFechar} aria-label="Fechar" className="flex-none rounded p-0.5 opacity-80 hover:bg-primary-foreground/10 hover:opacity-100"
            data-testid="vg-modal-fechar">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-3 text-[10px]">{children}</div>
      </DialogContent>
    </Dialog>
  );
}
