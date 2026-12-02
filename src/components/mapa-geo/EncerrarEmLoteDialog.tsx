/**
 * MAPA-SUBSTITUI-01 (mock v1, parte 3) — "Encerrar em lote a partir de…" na faixa "N pastos sem desenho" da Validação: o último mês de uso
 * de cada escolhido (nada some do histórico; o mês fechado não muda — a recusa vem do banco). UM gravador: `fn_pastos_encerrar_lote`
 * (lote 117650), a prévia é ele com simular. Reserva, APP e benfeitorias nascem DESMARCADAS ("a Reserva Legal e as áreas não entram").
 * ALTURA FIXA: a lista rola por dentro; motivo e rodapé sempre à vista.
 */
import { useEffect, useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { CampoDoMes } from '@/components/mapa-geo/CampoDoMes';
import { supabase } from '@/integrations/supabase/client';
import { hojeLocal } from '@/lib/datas/hojeLocal';
import { numHa2 } from '@/lib/mapa/areaNaValidacao';
import { mesAnterior, mesBR, mesSeguinte } from '@/lib/mapa/substituir';

interface PastoSemDesenho { id: string; nome: string; tipo_uso?: string | null; areaHa?: number | null }
const NAO_ENTRAM: readonly string[] = ['reserva', 'app', 'benfeitorias'];

function fraseDoErro(e: { code?: string; message?: string } | null): string {
  if (e?.code && ['P0001', '22023', '40001'].includes(e.code) && e.message) return e.message;
  if (e?.code === '42501') return 'Sem acesso: só a equipe AGROinBLUE grava no mapa.';
  return 'Não consegui conferir agora. Tente de novo.';
}

export function EncerrarEmLoteDialog({ pastos, aoFechar, aoGravou }: { pastos: readonly PastoSemDesenho[]; aoFechar: () => void; aoGravou: () => void }) {
  const mesDeHoje = hojeLocal().slice(0, 7);
  const [escolhidos, setEscolhidos] = useState<Set<string>>(() => new Set(pastos.filter(p => !NAO_ENTRAM.includes(p.tipo_uso ?? '')).map(p => p.id)));
  const [ultimo, setUltimo] = useState<string | null>(mesAnterior(mesDeHoje));
  const [motivo, setMotivo] = useState('');
  const [conferido, setConferido] = useState(false);
  const [recusa, setRecusa] = useState<string | null>(null);
  const [gravando, setGravando] = useState(false);
  const ids = useMemo(() => [...escolhidos], [escolhidos]);

  useEffect(() => {
    let vivo = true;
    setConferido(false); setRecusa(null);
    if (!ultimo || ids.length === 0) return;
    const t = setTimeout(() => {
      void (supabase as any).rpc('fn_pastos_encerrar_lote', { p_pastos: ids, p_mes: mesSeguinte(ultimo), p_motivo: 'prévia', p_simular: true })
        .then(({ error }: { error: { code?: string; message?: string } | null }) => {
          if (!vivo) return;
          if (error) { console.error('[encerrar em lote] prévia', error); setRecusa(fraseDoErro(error)); return; }
          setConferido(true);
        });
    }, 250);
    return () => { vivo = false; clearTimeout(t); };
  }, [ids, ultimo]);

  const falta = ids.length === 0 ? 'Escolha os pastos.' : !ultimo ? 'Escolha o último mês de uso.' : recusa ? recusa
    : !conferido ? 'Conferindo…' : motivo.trim().length < 3 ? 'Diga o motivo.' : null;

  const gravar = async () => {
    if (falta || gravando || !ultimo) return;
    setGravando(true);
    try {
      const { error } = await (supabase as any).rpc('fn_pastos_encerrar_lote', { p_pastos: ids, p_mes: mesSeguinte(ultimo), p_motivo: motivo.trim(), p_simular: false });
      if (error) { console.error('[encerrar em lote] gravar', error); setRecusa(fraseDoErro(error)); return; }
      aoGravou();
    } finally { setGravando(false); }
  };
  const alternar = (id: string) => setEscolhidos(s => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const anoDeHoje = Number(mesDeHoje.slice(0, 4));
  const anos = Array.from({ length: 6 }, (_, i) => anoDeHoje - 5 + i);

  return (
    <Dialog open onOpenChange={(o) => { if (!o && !gravando) aoFechar(); }}>
      <DialogContent className="flex h-[min(480px,90vh)] max-w-md flex-col [&>button]:hidden" data-testid="encerrar-lote-dialogo">
        <DialogHeader className="flex-none">
          <DialogTitle className="text-[13px]">Encerrar em lote — {pastos.length} {pastos.length === 1 ? 'pasto sem desenho' : 'pastos sem desenho'}</DialogTitle>
          <DialogDescription className="text-[11px]">O pasto fica no histórico até o último mês de uso; mês fechado não muda. Reserva, APP e benfeitorias não entram (desmarcadas).</DialogDescription>
        </DialogHeader>
        <div className="flex flex-none items-center gap-2 text-[11px]">
          <span className="text-muted-foreground">Último mês de uso:</span>
          <CampoDoMes valor={ultimo} onMudar={setUltimo} anos={anos} anoDeReferencia={anoDeHoje} testid="encerrar-lote-mes" />
          {ultimo && <span className="text-muted-foreground">sai do mapa em {mesBR(mesSeguinte(ultimo))}</span>}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto rounded border border-border" data-testid="encerrar-lote-lista">
          <table className="w-full table-fixed text-[10px]"><colgroup><col className="w-[22px]" /><col /><col className="w-[80px]" /><col className="w-[64px]" /></colgroup>
            <tbody>
              {pastos.map(p => (
                <tr key={p.id} className="h-[19px] cursor-pointer" onClick={() => alternar(p.id)}>
                  <td className="pl-1.5" onClick={(ev) => ev.stopPropagation()}>
                    <Checkbox checked={escolhidos.has(p.id)} onCheckedChange={() => alternar(p.id)} data-testid={`encerrar-lote-${p.id}`} />
                  </td>
                  <td className="truncate" title={p.nome}>{p.nome}</td>
                  <td className="truncate text-muted-foreground" title={p.tipo_uso ?? ''}>{p.tipo_uso ?? ''}</td>
                  <td className="pr-1.5 text-right tabular-nums">{p.areaHa != null ? numHa2(p.areaHa) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {recusa && <p className="flex-none text-[11px] font-medium text-red-600" data-testid="encerrar-lote-recusa">{recusa}</p>}
        <Input value={motivo} onChange={ev => setMotivo(ev.target.value)} placeholder="Motivo (obrigatório)" className="h-7 flex-none text-[11px]" data-testid="encerrar-lote-motivo" />
        <DialogFooter className="flex-none items-center">
          {falta && falta !== recusa && <span className="mr-auto text-[10px] text-muted-foreground">{falta}</span>}
          <Button variant="outline" size="sm" disabled={gravando} onClick={aoFechar}>Cancelar</Button>
          <Button size="sm" disabled={!!falta || gravando} onClick={() => void gravar()} data-testid="encerrar-lote-gravar">
            {gravando ? 'Gravando…' : `Encerrar ${ids.length}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
