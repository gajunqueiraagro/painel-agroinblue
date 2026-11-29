/**
 * MOTIVOS EM ÍCONES (PADRÃO-UI §3, Gabriel 29/11 11:18) — a coluna de motivo/explicação curta ("Por quê" do vincular, situação do vínculo,
 * origem…) é uma fila de ÍCONES, nunca frase cortada com "…". O conjunto é ÚNICO no sistema (o mesmo ícone = o mesmo significado):
 *   ✓ valor · # nº do documento · CNPJ/fornecedor · 📅 vencimento · ≠ outro fornecedor · ? não lido no documento · ⧉ parcela de parcelamento.
 * Cinza = neutro, verde = bate, âmbar = difere; cada ícone tem a frase inteira no `title`; a fila inteira também (o leitor de tela lê a frase).
 * A legenda vai no ⓘ do cabeçalho (`LEGENDA_DOS_MOTIVOS`).
 */
import { Building2, CalendarDays, Check, CircleHelp, EqualNot, Hash, Layers } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ChaveDoMotivo = 'valor' | 'numero' | 'fornecedor' | 'vencimento' | 'outro_fornecedor' | 'nao_lido' | 'parcela';
export type TomDoMotivo = 'bate' | 'difere' | 'neutro';
export interface Motivo { chave: ChaveDoMotivo; tom: TomDoMotivo; frase: string }

const ICONE: Record<ChaveDoMotivo, typeof Check> = {
  valor: Check, numero: Hash, fornecedor: Building2, vencimento: CalendarDays, outro_fornecedor: EqualNot, nao_lido: CircleHelp, parcela: Layers,
};
const COR: Record<TomDoMotivo, string> = { bate: 'text-emerald-700', difere: 'text-amber-600', neutro: 'text-muted-foreground' };

export const LEGENDA_DOS_MOTIVOS = '✓ valor · # nº do documento · prédio = CNPJ/fornecedor · calendário = vencimento · ≠ outro fornecedor · '
  + '? não lido no documento · camadas = parcela de um parcelamento. Verde = bate, âmbar = difere, cinza = neutro. Passe o mouse para ler a frase.';

export function MotivosEmIcones({ motivos, className, testid = 'motivos' }: { motivos: readonly Motivo[]; className?: string; testid?: string }) {
  const frase = motivos.map((m) => m.frase).join(' · ');
  return (
    <span className={cn('inline-flex items-center gap-[3px] align-middle', className)} title={frase || undefined} aria-label={frase || undefined} data-testid={testid}>
      {motivos.map((m) => {
        const I = ICONE[m.chave];
        return <I key={`${m.chave}-${m.frase}`} className={cn('h-[11px] w-[11px] flex-none', COR[m.tom])} strokeWidth={2.2} aria-hidden data-motivo={m.chave} data-tom={m.tom}><title>{m.frase}</title></I>;
      })}
    </span>
  );
}
