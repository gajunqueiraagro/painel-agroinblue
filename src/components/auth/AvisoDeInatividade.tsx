/**
 * SEGURANCA-02 · S2 — o AVISO 2 min antes da saída por inatividade (A do mock v1 aprovado). Régua da casa: cabeçalho navy 22px, corpo
 * 10,5px, botões 22px. O contador tem largura reservada (algarismos tabulares): a frase não anda enquanto ele conta.
 * Não fecha por Esc nem por clique fora — só "Continuar" ou "Sair agora" (fechar sem escolher deixaria a contagem correr escondida).
 */
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { contadorDoAviso } from '@/lib/auth/regraDaSessao';

interface Props {
  restanteMs: number | null;
  onContinuar: () => void;
  onSairAgora: () => void;
}

export function AvisoDeInatividade({ restanteMs, onContinuar, onSairAgora }: Props) {
  return (
    <AlertDialog open={restanteMs !== null}>
      <AlertDialogContent data-testid="aviso-inatividade" className="w-[300px] max-w-[95vw] gap-0 overflow-hidden rounded-md p-0 sm:rounded-md"
        onEscapeKeyDown={(e) => e.preventDefault()}>
        <AlertDialogTitle className="flex h-[22px] items-center bg-[#1e3a5f] px-2 text-[10px] font-semibold text-white">
          Você está sem mexer no sistema
        </AlertDialogTitle>
        <AlertDialogDescription className="px-2.5 pb-1 pt-2.5 text-[10px] text-foreground">
          Por segurança, a sessão fecha em{' '}
          {/* o lugar é o do próprio texto: "m:ss" com algarismos tabulares tem sempre a mesma largura (nada se desloca) e o ponto vem colado */}
          <b data-testid="aviso-inatividade-contador" className={`font-semibold text-amber-700 [font-variant-numeric:tabular-nums] ${restanteMs === null ? 'invisible' : ''}`}>
            {contadorDoAviso(restanteMs ?? 0)}
          </b>
          . O que não foi salvo se perde.
        </AlertDialogDescription>
        <div className="flex justify-end gap-1.5 px-2.5 pb-2.5 pt-2">
          <button type="button" onClick={onSairAgora} data-testid="aviso-inatividade-sair"
            className="h-[22px] rounded border border-border bg-background px-2.5 text-[10px] hover:bg-muted">Sair agora</button>
          <button type="button" onClick={onContinuar} data-testid="aviso-inatividade-continuar"
            className="h-[22px] rounded border border-[#1e3a5f] bg-[#1e3a5f] px-2.5 text-[10px] text-white hover:opacity-90">Continuar</button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
