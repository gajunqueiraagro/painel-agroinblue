/**
 * FIN-PRONTO-PAGAR-02 D2c (Gabriel 28/11 07:59) — "Sem NF": a conta a pagar que de fato não tem nota (conveniência, comércio, gasto
 * pessoal) passa a contar como DOCUMENTO OK no pronto para pagar. Nunca automático: quem marca + o motivo, gravados pela RPC
 * `fn_lancamento_sem_nf` (lote 119010; a auditoria da tabela registra). O diálogo diz o que vai acontecer antes do gesto (muda um campo
 * de UM lançamento, sem valor); a recusa do banco e o erro ficam ESCRITOS nele (UX-TOAST-01). Desmarcar é o mesmo diálogo com `marcar = false`.
 */
import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { notificarLancamentosMudaram } from '@/hooks/useFinanceiroV2';

export const MOTIVO_SEM_NF_MIN = 3;
export const MOTIVO_SEM_NF_MAX = 200;
const FRASE_FALHOU = 'Não consegui gravar agora. Nada foi gravado; tente de novo.';

/** O motivo serve? `null` = serve; o texto = o que dizer embaixo do campo (a mesma regra do banco). */
export function problemaDoMotivo(motivo: string): string | null {
  const m = motivo.trim();
  if (m.length < MOTIVO_SEM_NF_MIN) return `Escreva o motivo (ao menos ${MOTIVO_SEM_NF_MIN} letras).`;
  if (m.length > MOTIVO_SEM_NF_MAX) return `No máximo ${MOTIVO_SEM_NF_MAX} letras.`;
  return null;
}
/** A recusa do banco vem pronta ("Sem NF: …"); qualquer outro erro vira a frase da casa. */
export function fraseDoErroSemNf(e: unknown): string {
  const m = typeof e === 'object' && e !== null ? Reflect.get(e, 'message') : null;
  return typeof m === 'string' && m.startsWith('Sem NF: ') ? m.slice(8) : FRASE_FALHOU;
}

export function SemNfDialog({ aberto, onFechar, clienteId, lancamentoId, descricao, marcar, motivoAtual }: {
  aberto: boolean; onFechar: () => void; clienteId: string; lancamentoId: string; descricao: string;
  /** true = marcar "Sem NF"; false = desfazer a marca */
  marcar: boolean;
  /** o motivo gravado (no desfazer, para mostrar) */
  motivoAtual?: string | null;
}) {
  const [motivo, setMotivo] = useState('');
  const [tocou, setTocou] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => { if (aberto) { setMotivo(''); setTocou(false); setErro(null); setOcupado(false); } }, [aberto]);

  const problema = marcar ? problemaDoMotivo(motivo) : null;
  const gravar = async () => {
    setTocou(true);
    if (problema) return;
    setOcupado(true); setErro(null);
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- idioma documentado: a RPC do lote 119010 não está no types.ts
      const { error } = await (supabase as any).rpc('fn_lancamento_sem_nf', {
        p_lancamento: lancamentoId, p_marcar: marcar, p_motivo: marcar ? motivo.trim() : null, p_simular: false });
      if (error) { setErro(fraseDoErroSemNf(error)); return; }
      /* P73: a lista relê SÓ esta linha (o ponto e o clipe mudam de cor) */
      notificarLancamentosMudaram(clienteId, null, [lancamentoId]);
      onFechar();
    } catch (e) { setErro(fraseDoErroSemNf(e)); } finally { setOcupado(false); }
  };

  return (
    <Dialog open={aberto} onOpenChange={(o) => { if (!o) onFechar(); }}>
      <DialogContent className="max-w-[480px] gap-3" aria-describedby={undefined} data-testid="sem-nf-dialogo" onClick={(e) => e.stopPropagation()}>
        <DialogTitle className="text-[14px]">{marcar ? 'Sem NF' : 'Desfazer "Sem NF"'}</DialogTitle>
        <p className="truncate text-[12px] text-muted-foreground" title={descricao}>{descricao}</p>
        {marcar ? (
          <>
            <p className="text-[12px]">Esta conta não tem nota fiscal. Ela passa a contar como documento em ordem no "pronto para pagar", e
              fica registrado quem marcou e o motivo.</p>
            <div className="flex flex-col gap-1">
              <label htmlFor="sem-nf-motivo" className="text-[11px] font-medium">Motivo</label>
              <Input id="sem-nf-motivo" value={motivo} maxLength={MOTIVO_SEM_NF_MAX} autoFocus data-testid="sem-nf-motivo"
                placeholder="ex.: compra no comércio sem nota" className={tocou && problema ? 'h-8 border-destructive text-[12px]' : 'h-8 text-[12px]'}
                onChange={(e) => setMotivo(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void gravar(); }} />
              <span className="h-4 text-[11px] text-destructive" data-testid="sem-nf-problema">{tocou && problema ? problema : ''}</span>
            </div>
          </>
        ) : (
          <p className="text-[12px]">A conta volta a pedir a nota fiscal.{motivoAtual ? ` Motivo gravado: "${motivoAtual}".` : ''}</p>
        )}
        <p className="h-4 text-[12px] text-destructive" data-testid="sem-nf-erro">{erro ?? ''}</p>
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" className="h-8 w-[92px]" onClick={onFechar}>Cancelar</Button>
          <Button size="sm" className="h-8 w-[112px]" disabled={ocupado} onClick={() => void gravar()} data-testid="sem-nf-confirmar">
            {ocupado ? 'Gravando…' : marcar ? 'Marcar Sem NF' : 'Desfazer'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
