/**
 * LANC-DUPLICATA-01 (mock v1, item 2) — "Juntar os dois lançamentos — fica UM": o par lado a lado com a prévia do banco (antes × depois) e o
 * motivo; um clique grava (`fn_lancamentos_juntar`: fica o com documento e recebe a conta, o vencimento, a situação, o pagamento e os vínculos
 * do extrato do outro; o outro é CANCELADO "juntado com …"). A recusa do banco fica no diálogo (nunca toast). ALTURA FIXA.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';

interface Lado { id: string; descricao: string | null; fornecedor: string | null; valor: number; documento: string | null; contaId: string | null;
  status: string | null; vencimento: string | null }
interface Previa { antes: Record<string, unknown>; depois: Record<string, unknown>; vinculos: number; saiMotivo: string }

const moeda = (v: unknown) => (typeof v === 'number' || (typeof v === 'string' && v !== '') ? Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '—');
const dataBR = (d: unknown) => (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}/.test(d) ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : '—');
const obj = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? Object.fromEntries(Object.entries(v)) : {});
const STATUS: Record<string, string> = { previsto: 'Previsto', programado: 'Programado', agendado: 'Agendado', realizado: 'Realizado' };
const status = (s: unknown) => (typeof s === 'string' ? STATUS[s] ?? s : '—');

function fraseDoErro(e: { code?: string; message?: string } | null): string {
  if (e?.code && ['P0001', 'P0002', '22023', '40001'].includes(e.code) && e.message) return e.message;
  if (e?.code === '42501') return 'Sem acesso a este lançamento.';
  return 'Não consegui juntar agora. Tente de novo.';
}

export function JuntarLancamentosDialog({ fica, sai, nomeDaConta, aoFechar, aoJuntou }: {
  fica: Lado; sai: Lado; nomeDaConta: (id: string) => string | null | undefined; aoFechar: () => void; aoJuntou: (juncaoId: string) => void;
}) {
  const [previa, setPrevia] = useState<Previa | null>(null);
  const [recusa, setRecusa] = useState<string | null>(null);
  const [motivo, setMotivo] = useState('mesma compra lançada pela NF e pela fatura/extrato');
  const [gravando, setGravando] = useState(false);
  const conta = (id: unknown) => (typeof id === 'string' ? nomeDaConta(id) ?? '—' : '—');

  useEffect(() => {
    let vivo = true;
    void (supabase as any).rpc('fn_lancamentos_juntar', { p_fica: fica.id, p_sai: sai.id, p_motivo: 'prévia', p_simular: true })
      .then(({ data, error }: { data: Record<string, unknown> | null; error: { code?: string; message?: string } | null }) => {
        if (!vivo) return;
        if (error) { console.error('[juntar] prévia', error); setRecusa(fraseDoErro(error)); return; }
        setPrevia({ antes: obj(data?.antes), depois: obj(data?.depois),
          vinculos: typeof data?.vinculos === 'number' ? data.vinculos : 0, saiMotivo: typeof data?.sai_motivo === 'string' ? data.sai_motivo : 'juntado' });
      });
    return () => { vivo = false; };
  }, [fica.id, sai.id]);

  const juntar = async () => {
    if (gravando || motivo.trim().length < 3) return;
    setGravando(true); setRecusa(null);
    try {
      const { data, error } = await (supabase as any).rpc('fn_lancamentos_juntar', { p_fica: fica.id, p_sai: sai.id, p_motivo: motivo.trim(), p_simular: false });
      if (error) { console.error('[juntar]', error); setRecusa(fraseDoErro(error)); return; }
      aoJuntou(typeof data?.juncao_id === 'string' ? data.juncao_id : '');
    } finally { setGravando(false); }
  };

  /** a célula que muda: "antes → depois" (o texto inteiro vai no title — a regra de corte) */
  const muda = (antes: unknown, depois: unknown, fmt: (v: unknown) => string): { no: ReactNode; texto: string } => {
    const a = fmt(antes), d = fmt(depois);
    return a === d ? { no: <span>{a}</span>, texto: a }
      : { no: <><span className="text-muted-foreground">{a}</span> → <b className="text-[#1e7a4e]">{d}</b></>, texto: `${a} → ${d}` };
  };
  type Celula = string | { no: ReactNode; texto: string };
  const no = (c: Celula) => (typeof c === 'string' ? c : c.no);
  const texto = (c: Celula) => (typeof c === 'string' ? c : c.texto);
  /* REGRA DE CORTE (gate do trem 1, 02/12 15:51): célula que corta com "…" leva o texto inteiro no title */
  const linha = (rotulo: string, f: Celula, s: Celula, testid?: string) => (
    <tr className="h-[20px]" data-testid={testid}><td className="text-[9.5px] text-muted-foreground" title={rotulo}>{rotulo}</td>
      <td className="truncate bg-[#e3f2ea]/60 px-1.5" title={texto(f)}>{no(f)}</td>
      <td className="truncate px-1.5 text-muted-foreground" title={texto(s)}>{no(s)}</td></tr>
  );
  const a = previa?.antes ?? {}, d = previa?.depois ?? {};

  return (
    <Dialog open onOpenChange={(o) => { if (!o && !gravando) aoFechar(); }}>
      <DialogContent className="flex h-[min(430px,90vh)] max-w-[760px] flex-col [&>button]:hidden" data-testid="juntar-dialogo">
        <DialogHeader className="flex-none">
          <DialogTitle className="text-[13px]">Juntar os dois lançamentos — fica UM</DialogTitle>
          <DialogDescription className="text-[11px]">Fica o que tem a nota; ele recebe a conta e o pagamento do outro. O outro é cancelado (fica na trilha; dá para desfazer).</DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <table className="w-full table-fixed border-collapse text-[10px]" data-testid="juntar-par">
            <colgroup><col style={{ width: 110 }} /><col /><col /></colgroup>
            <thead><tr className="h-[22px] bg-primary text-left text-[9.5px] font-medium text-primary-foreground"><th className="px-1.5" /><th className="px-1.5">Fica (tem a nota)</th><th className="px-1.5">Sai (sem documento)</th></tr></thead>
            <tbody>
              {linha('Descrição', fica.descricao ?? '—', sai.descricao ?? '—')}
              {linha('Fornecedor', fica.fornecedor ?? '—', sai.fornecedor ?? '—')}
              {linha('Valor', muda(a.valor ?? fica.valor, d.valor ?? fica.valor, moeda), moeda(sai.valor), 'juntar-valor')}
              {linha('Documento', fica.documento ?? '—', sai.documento ?? '—')}
              {linha('Conta', muda(a.conta_id ?? fica.contaId, d.conta_id ?? sai.contaId, conta), conta(sai.contaId), 'juntar-conta')}
              {linha('Situação', muda(a.status ?? fica.status, d.status ?? sai.status, status), status(sai.status), 'juntar-situacao')}
              {linha('Vencimento', muda(a.vencimento ?? fica.vencimento, d.vencimento ?? sai.vencimento, dataBR), dataBR(sai.vencimento))}
              {linha('Conciliação', previa && previa.vinculos > 0
                ? { no: <b className="text-[#1e7a4e]">{previa.vinculos} vínculo(s) do extrato passam para este</b>, texto: `${previa.vinculos} vínculo(s) do extrato passam para este` } : '—',
                previa && previa.vinculos > 0 ? 'casado no extrato' : '—')}
              {linha('Depois', { no: <b>fica, com a conta e o pagamento do outro</b>, texto: 'fica, com a conta e o pagamento do outro' },
                `é CANCELADO ("${previa?.saiMotivo ?? 'juntado'}")`)}
            </tbody>
          </table>
          {recusa && <p className="mt-2 text-[11px] font-medium text-destructive" data-testid="juntar-recusa">{recusa}</p>}
        </div>
        <Input value={motivo} onChange={(ev) => setMotivo(ev.target.value)} placeholder="Motivo (obrigatório)" className="h-7 flex-none text-[11px]" data-testid="juntar-motivo" />
        <DialogFooter className="flex-none">
          <Button variant="outline" size="sm" disabled={gravando} onClick={aoFechar}>Voltar</Button>
          <Button size="sm" disabled={!previa || !!recusa || gravando || motivo.trim().length < 3} onClick={() => void juntar()} data-testid="juntar-confirmar">
            {gravando ? 'Juntando…' : 'Juntar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
