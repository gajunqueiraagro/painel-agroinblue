/**
 * OF-TERMO-01 — o TEXTO do termo de autorização, desenhado dos blocos (`blocosDoTermo`, a mesma regra do PDF). O texto é o do DOC (versão
 * vigente, preenchida pelo cadastro): nunca um resumo nosso (Chat 13:48). Dois tamanhos: "mesa" (régua do sistema, 10px) e "celular" (14px,
 * a página do titular). Rola por dentro; a altura é de quem usa.
 */
import { blocosDoTermo, type Trecho } from '../../../supabase/functions/_shared/of/termo';
import { cn } from '@/lib/utils';

function Trechos({ trechos }: { trechos: Trecho[] }) {
  return <>{trechos.map((t, i) => (t.negrito ? <b key={i}>{t.texto}</b> : <span key={i}>{t.texto}</span>))}</>;
}

export function TextoDoTermo({ texto, tamanho, className, testId = 'termo-texto' }: { texto: string; tamanho: 'mesa' | 'celular'; className?: string; testId?: string }) {
  const cel = tamanho === 'celular';
  return (
    <div className={cn('overflow-y-auto rounded-md border bg-white text-slate-900', cel ? 'p-3 text-[14px] leading-[21px]' : 'px-2.5 py-2 text-[10px] leading-[15px]', className)}
      data-testid={testId}>
      {blocosDoTermo(texto).map((b, i) => {
        if (b.tipo === 'titulo') return b.nivel === 1
          ? <h3 key={i} className={cn('font-semibold text-primary', cel ? 'mb-2 text-[16px] leading-[22px]' : 'mb-1.5 text-[12px] leading-[16px]')}><Trechos trechos={b.trechos} /></h3>
          : <h4 key={i} className={cn('font-semibold text-primary', cel ? 'mb-1 mt-3 text-[15px]' : 'mb-0.5 mt-2 text-[10.5px]')}><Trechos trechos={b.trechos} /></h4>;
        if (b.tipo === 'item') return <p key={i} className={cn('pl-3 -indent-2', cel ? 'mb-1' : 'mb-0.5')}>• <Trechos trechos={b.trechos} /></p>;
        if (b.tipo === 'paragrafo') return <p key={i} className={cn(b.italico && 'italic text-muted-foreground', cel ? 'mb-2' : 'mb-1.5')}><Trechos trechos={b.trechos} /></p>;
        return (
          <div key={i} className={cn('overflow-x-auto', cel ? 'mb-2' : 'mb-1.5')}>
            {cel ? (
              /* no celular a tabela vira uma ficha por conta (nada rola de lado) */
              <div className="flex flex-col gap-1.5" data-testid="termo-contas">
                {b.linhas.map((l, j) => (
                  <div key={j} className="rounded border bg-slate-50 px-2 py-1 text-[13px] leading-[19px]">
                    {b.cabecalho.map((c, k) => <div key={k}><span className="text-muted-foreground">{c}: </span>{l[k] ?? '—'}</div>)}
                  </div>
                ))}
              </div>
            ) : (
              <table className="w-full table-fixed border-collapse text-[9.5px]" data-testid="termo-contas">
                <thead><tr className="h-[22px] bg-primary text-left font-medium text-primary-foreground">{b.cabecalho.map((c, k) => <th key={k} className="truncate px-1" title={c}>{c}</th>)}</tr></thead>
                <tbody>{b.linhas.map((l, j) => <tr key={j} className="h-[22px] border-b">{l.map((c, k) => <td key={k} className="truncate px-1" title={c}>{c}</td>)}</tr>)}</tbody>
              </table>
            )}
          </div>
        );
      })}
    </div>
  );
}
