/**
 * CONC-EXATA-PROGRESSO-01 (Gabriel 02/12 11:44, mock v2 aprovado 11:25) — o COMPONENTE ÚNICO "Etapas": painel de largura FIXA (460) com
 * cabeçalho navy (a peça animada da casa + título + ✕ branco único), uma linha por etapa (✓ verde feito · peça girando na atual, destacada ·
 * peça clara na que anda junto · ○ cinza futura), o número numa coluna fixa de 150 px (não pula) e a barra sob a etapa atual.
 * NÃO PRENDE: o véu é leve e o "Continuar trabalhando" (ou o ✕) fecha — quem chama segue mostrando o progresso noutro lugar.
 * Regras puras em `lib/marca/etapas.ts`.
 */
import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { arquivoDoCarregando } from '@/lib/marca/marca';
import { fracaoDaBarra, type Etapa } from '@/lib/marca/etapas';
import { cn } from '@/lib/utils';

function IconeDaEtapa({ estado }: { estado: Etapa['estado'] }) {
  if (estado === 'feito') return <span className="text-[10px] font-bold leading-4 text-emerald-700" aria-label="feito">✓</span>;
  if (estado === 'futuro') return <span className="text-[10px] leading-4 text-slate-400" aria-label="falta">○</span>;
  return <img src={arquivoDoCarregando('claro')} alt="" aria-hidden style={{ width: 16, height: 16, opacity: estado === 'andando' ? 0.5 : 1 }} />;
}

/** `noQuadro`: dentro de outro modal (DialogContent) o painel cobre SÓ o quadro dele (absolute) — um portal para fora seria "clique fora" do Radix e
 *  fecharia o modal de baixo. */
export function Etapas({ titulo, etapas, aoFechar, acoes, testid = 'etapas', noQuadro = false }: {
  titulo: string; etapas: readonly Etapa[]; aoFechar: () => void; acoes?: ReactNode; testid?: string; noQuadro?: boolean;
}) {
  return (
    <div className={cn(noQuadro ? 'absolute' : 'fixed', 'inset-0 z-50 flex items-start justify-center bg-slate-900/25 pt-[12vh]')} data-testid={`${testid}-veu`}
      onMouseDown={(e) => { if (e.target === e.currentTarget) aoFechar(); }}>
      <div role="dialog" aria-modal="false" aria-label={titulo} data-testid={testid}
        className="w-[460px] overflow-hidden rounded-lg bg-white shadow-xl">
        <div className="flex h-9 items-center gap-2 bg-primary px-3 text-primary-foreground">
          <img src={arquivoDoCarregando('escuro')} alt="" aria-hidden style={{ width: 18, height: 18 }} />
          <span className="min-w-0 flex-1 truncate text-[12px] font-semibold" title={titulo}>{titulo}</span>
          <button type="button" onClick={aoFechar} aria-label="Fechar" data-testid={`${testid}-fechar`}
            className="shrink-0 rounded p-0.5 opacity-90 hover:bg-primary-foreground/10 hover:opacity-100">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
        <ol className="m-0 list-none px-3 py-2">
          {etapas.map((e) => (
            <li key={e.chave} data-testid={`${testid}-${e.chave}`} data-estado={e.estado}>
              <div className={cn('grid h-6 grid-cols-[20px_minmax(0,1fr)_150px] items-center gap-1 text-[10px]',
                e.estado === 'futuro' ? 'text-slate-400' : 'text-slate-800')}>
                <span className="flex justify-center"><IconeDaEtapa estado={e.estado} /></span>
                <span className={cn('truncate', e.estado === 'atual' && 'font-semibold')} title={e.frase}>{e.frase}</span>
                <span className="truncate text-right tabular-nums" title={e.valor}>{e.valor}</span>
              </div>
              {e.progresso && (
                <div className="mb-1 ml-[24px] h-1.5 overflow-hidden rounded-full bg-slate-200" data-testid={`${testid}-barra`}>
                  <div className="h-full rounded-full bg-primary" style={{ width: `${Math.round(fracaoDaBarra(e.progresso) * 100)}%` }} />
                </div>
              )}
            </li>
          ))}
        </ol>
        {acoes && <div className="flex justify-end gap-2 border-t px-3 py-2">{acoes}</div>}
      </div>
    </div>
  );
}
