/**
 * LANC-ACOES-MASSA-01 fatia 1 (mock v2 aprovado 15:42) — a PRÉVIA de uma ação em massa, no padrão do Trocar fornecedor: ao abrir, pede ao
 * BANCO a simulação (a própria RPC com `p_simular`) e desenha linha a linha quem muda e quem fica de fora com a frase do banco; "Aplicar nos N"
 * grava num gesto só (uma transação). A tela não decide nada: só desenha a resposta (`linhasDaPrevia`).
 * Régua da casa: cabeçalho da tabela no navy da régua (o azul próprio das tabelas vem com a UI-CLEAN-01), linha 18px a 10, datas DD/MM/AA, valor pela natureza (R4), nada corta fora do "…".
 */
import { useEffect, useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { QUADRO_REGUA, TH_REGUA } from '@/components/ui/regua-tabela';
import { linhasDaPrevia, resumoDaPrevia, type LancamentoDaPagina, type RespostaDoLote } from '@/lib/financeiro/acoesEmMassa';
import { cn } from '@/lib/utils';

/* o vencimento em dd/mm/aaaa (a regra de data do check:ui-cortes em <table>; a regra de lista das 13:21 pede DD/MM/AA — conflito levado ao Chat) */
const dataCurta = (iso: string | null) => (iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '—');
const mesCurto = (iso: string | null) => (iso && /^\d{4}-\d{2}/.test(iso) ? `${iso.slice(5, 7)}/${iso.slice(2, 4)}` : '—');
const brl = (v: number) => Math.abs(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function PreviaDoLoteDialog({ titulo, rotuloDoBotao, destrutivo, pedeMotivo, selecionados, executar, onFeito, onClose, testId = 'previa-lote' }: {
  titulo: string;
  /** "Marcar realizado" / "Excluir" — o botão diz "<rótulo> (N)" */
  rotuloDoBotao: string;
  destrutivo?: boolean;
  /** o motivo é obrigatório para APLICAR (um para o lote) */
  pedeMotivo?: boolean;
  selecionados: readonly LancamentoDaPagina[];
  /** `entendi`: o "Entendi" marcado (pago/conciliado entre os que mudam: o banco exige) */
  executar: (simular: boolean, motivo: string, entendi: boolean) => Promise<RespostaDoLote>;
  onFeito: (r: RespostaDoLote) => void;
  onClose: () => void;
  testId?: string;
}) {
  const [resp, setResp] = useState<RespostaDoLote | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [motivo, setMotivo] = useState('');
  const [gravando, setGravando] = useState(false);
  const [entendi, setEntendi] = useState(false);
  useEffect(() => {
    let vivo = true;
    executar(true, '', false).then((r) => { if (vivo) setResp(r); }).catch((e: unknown) => {
      console.warn('[ações em massa] prévia', e);
      if (vivo) setErro('Não consegui ler a prévia do banco. Feche e tente de novo.');
    });
    return () => { vivo = false; };
    /* a prévia é lida UMA vez ao abrir (a seleção não muda com o diálogo aberto) */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const linhas = useMemo(() => (resp ? linhasDaPrevia(resp, selecionados) : []), [resp, selecionados]);
  const resumo = resumoDaPrevia(linhas);
  const pode = !!resp && resumo.mudam > 0 && !gravando && (!pedeMotivo || motivo.trim() !== '') && (!resp.precisaEntendi || entendi);
  const aplicar = async () => {
    setGravando(true); setErro(null);
    try {
      const r = await executar(false, motivo.trim(), entendi);
      onFeito(r);
    } catch (e: unknown) {
      console.warn('[ações em massa] aplicar', e);
      setErro('O banco recusou: nada foi gravado. Confira e tente de novo.');
      setGravando(false);
    }
  };
  return (
    <Dialog open onOpenChange={(o) => { if (!o && !gravando) onClose(); }}>
      <DialogContent className="flex h-[min(520px,95vh)] w-[min(860px,97vw)] max-w-none flex-col gap-0 overflow-hidden p-0" data-testid={testId} data-painel-por-cima>
        <div className="flex h-9 shrink-0 items-center bg-primary px-3.5 pr-10">
          <DialogTitle className="text-[13px] font-semibold leading-[16px] text-primary-foreground">{titulo}</DialogTitle>
          <DialogDescription className="sr-only">A prévia do banco: quem muda e quem fica de fora, antes de gravar.</DialogDescription>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-1.5 bg-muted p-2 text-[10px]">
          <div className="flex h-6 shrink-0 items-center gap-2 rounded-md border bg-card px-2.5 tabular-nums" data-testid={`${testId}-resumo`}>
            {resp ? <>
              <span className="rounded-[7px] bg-[#e3f4e8] px-1.5 text-[#1e6b3a]"><b>{resumo.mudam}</b> mudam</span>
              <span className="rounded-[7px] bg-muted px-1.5 text-muted-foreground"><b>{resumo.fora}</b> ficam de fora</span>
              {resumo.motivos.slice(0, 2).map((m) => <span key={m.motivo} className="text-muted-foreground" title={m.motivo}>{m.n} · {m.motivo}</span>)}
            </> : <span className="text-muted-foreground">{erro ?? 'Lendo a prévia do banco…'}</span>}
          </div>
          <div className={cn(QUADRO_REGUA, 'min-h-0 flex-1')}>
            <div className="min-h-0 flex-1 overflow-auto">
              <table className="w-full table-fixed border-collapse">
                <colgroup><col className="w-[40px]" /><col className="w-[60px]" /><col /><col className="w-[96px]" /><col className="w-[230px]" /></colgroup>
                <thead className="sticky top-0 z-[1] bg-primary"><tr>
                  <th className={cn(TH_REGUA, 'text-left')}>Comp.</th><th className={cn(TH_REGUA, 'text-left')}>Venc.</th>
                  <th className={cn(TH_REGUA, 'text-left')}>Descrição</th><th className={cn(TH_REGUA, 'text-right')}>Valor</th>
                  <th className={cn(TH_REGUA, 'text-left')}>Prévia</th>
                </tr></thead>
                <tbody>{linhas.map((l) => (
                  <tr key={l.id} className={cn('h-[18px] border-b border-[#eef0f3] text-[10px]', l.situacao === 'fora' && 'text-muted-foreground')} data-situacao={l.situacao}>
                    <td className="px-1 text-[9px] tabular-nums">{mesCurto(l.competencia)}</td>
                    <td className="px-1 text-[9px] tabular-nums">{dataCurta(l.vencimento)}</td>
                    <td className="truncate px-1" title={l.descricao}>{l.descricao || '—'}</td>
                    <td className={cn('px-1 text-right tabular-nums', l.situacao === 'muda' && (l.valor < 0 ? 'text-destructive' : 'text-[#15803d]'))}>
                      {l.valor < 0 ? '−' : '+'}{brl(l.valor)}</td>
                    <td className="truncate px-1" title={l.situacao === 'muda' ? (resp?.pagos?.includes(l.id) ? 'muda · pago: desfaz o pagamento' : 'muda') : `fica de fora: ${l.motivo}`}>
                      {l.situacao === 'muda' ? <><b className="text-[#1e6b3a]">muda</b>{resp?.pagos?.includes(l.id) && <span className="text-destructive"> · pago</span>}</> : `fica de fora: ${l.motivo}`}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </div>
          {pedeMotivo && (
            <Textarea value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Motivo (obrigatório — um para o lote)"
              className="h-[40px] min-h-0 shrink-0 resize-none text-[10px]" data-testid={`${testId}-motivo`} />
          )}
          {resp?.precisaEntendi && (
            <label className="flex h-5 shrink-0 cursor-pointer items-center gap-1.5 text-[10px] text-destructive" data-testid={`${testId}-entendi`}>
              <input type="checkbox" className="h-3 w-3" checked={entendi} onChange={(e) => setEntendi(e.target.checked)} />
              Entendi: {resp.pagos?.length ?? 0} já pago(s)/conciliado(s) — o cancelamento desfaz o pagamento e a conciliação deles.
            </label>
          )}
          {erro && resp && <p className="shrink-0 text-[10px] text-destructive" data-testid={`${testId}-erro`}>{erro}</p>}
        </div>
        <div className="flex h-10 shrink-0 items-center gap-2 border-t bg-card px-3">
          <span className="text-[10px] text-muted-foreground">1 gesto · 1 registro na Auditoria · desfaz pelo Reverter</span>
          <span className="flex-1" />
          <Button type="button" size="sm" variant="outline" className="h-[24px] px-2.5 text-[10px]" disabled={gravando} onClick={onClose}>Cancelar</Button>
          <Button type="button" size="sm" variant={destrutivo ? 'destructive' : 'default'} className="h-[24px] px-2.5 text-[10px]" disabled={!pode}
            onClick={() => { void aplicar(); }} data-testid={`${testId}-aplicar`}>
            {gravando ? 'Gravando…' : `${rotuloDoBotao} (${resumo.mudam})`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
