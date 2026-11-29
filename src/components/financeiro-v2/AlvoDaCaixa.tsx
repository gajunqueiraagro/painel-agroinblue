/**
 * CAIXA-VINCULAR-01 (Gabriel 29/11 09:04, Caixa do NJ: "e se for errado?") — NADA LIGA SEM VER O ALVO. Todo botão de ligar da Caixa
 * (Anexar · Vincular · Vincular nota · Guardar):
 *   · ao passar o mouse, o MINICARD do lançamento-alvo (vencimento, fornecedor, descrição, valor, status, fazenda, documentos já anexados),
 *     com as diferenças em destaque ("valor difere 5%: arquivo 4.358,13 × lançamento 4.140,22");
 *   · ao clicar, a CONFIRMAÇÃO com o lido do arquivo LADO A LADO com o alvo + [Confirmar] [Escolher outro…] — nada grava antes do Confirmar.
 * Só lê (`lerAlvos`); quem grava é o gesto de sempre da Caixa, chamado pelo Confirmar.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { Consulta } from '@/lib/financeiro/nfeConsultas';
import { lerAlvos, type AlvoDoVinculo } from '@/lib/financeiro/boleto/vincularApi';
import { dataBR, diferencasDoAlvo, type LidoParaVincular } from '@/lib/financeiro/boleto/vincularDaCaixa';
import { Segmentado } from '@/components/ui/segmentado';
import { ROTULO_DA_ESPECIE, mudancasDoDocumento, type DocumentoLido, type EspecieDoDocumento } from '@/lib/financeiro/boleto/documentoLido';

export type LidoDaLinha = LidoParaVincular & { arquivo: string };
const valorBR = (v: number | null | undefined) => (v == null ? '—' : Math.abs(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const STATUS: Record<string, string> = { previsto: 'previsto', programado: 'programado', agendado: 'agendado', realizado: 'pago', conciliado: 'conciliado' };

/** lê os alvos quando `ativo` (o hover abriu / a confirmação abriu); uma leitura por conjunto de ids */
function useAlvos(clienteId: string, ids: readonly string[], ativo: boolean, carregar: typeof lerAlvos) {
  const [r, setR] = useState<Consulta<AlvoDoVinculo[]> | null>(null);
  const chave = ids.join(',');
  useEffect(() => {
    if (!ativo || !chave) return;
    let vivo = true;
    setR(null);
    void carregar(clienteId, chave.split(',')).then((x) => { if (vivo) setR(x); });
    return () => { vivo = false; };
  }, [ativo, chave, clienteId, carregar]);
  return r;
}

function LinhasDoAlvo({ a }: { a: AlvoDoVinculo }) {
  const linhas: [string, string][] = [
    ['Vencimento', dataBR(a.vencimento)], ['Fornecedor', a.fornecedor ?? '—'], ['Descrição', a.descricao ?? '—'], ['Valor', valorBR(a.valor)],
    ['Status', `${STATUS[a.status] ?? a.status}${a.pagamento && (a.status === 'realizado' || a.status === 'conciliado') ? ` em ${dataBR(a.pagamento)}` : ''}`],
    ['Fazenda', a.fazenda ?? '—'], ['Documentos', a.documentos.length ? a.documentos.join(' · ') : 'nenhum'],
  ];
  return (
    <table className="w-full table-fixed border-collapse text-[10px] leading-[15px]">
      <colgroup><col style={{ width: 78 }} /><col /></colgroup>
      <tbody>{linhas.map(([k, v]) => (
        <tr key={k}><td className="align-top text-muted-foreground">{k}</td><td className="break-words">{v}</td></tr>
      ))}</tbody>
    </table>
  );
}

/** o minicard ao passar o mouse no botão (sem ids = o próprio botão, sem card) */
export function MinicardDoAlvo({ clienteId, ids, lido, children, carregar = lerAlvos }: {
  clienteId: string; ids: readonly string[]; lido: LidoDaLinha; children: ReactNode; carregar?: typeof lerAlvos;
}) {
  const [aberto, setAberto] = useState(false);
  const r = useAlvos(clienteId, ids, aberto, carregar);
  if (!ids.length) return <>{children}</>;
  return (
    <HoverCard openDelay={250} closeDelay={80} open={aberto} onOpenChange={setAberto}>
      <HoverCardTrigger asChild>{children}</HoverCardTrigger>
      <HoverCardContent side="left" align="center" className="w-[340px] p-2.5" data-testid="minicard-do-alvo">
        <div className="mb-1 text-[10.5px] font-semibold">Vai ligar a {ids.length > 1 ? `${ids.length} lançamentos` : 'este lançamento'}</div>
        {!r && <div className="text-[10px] text-muted-foreground">Lendo o lançamento…</div>}
        {r?.ok === false && <div className="text-[10px] text-red-700">Não consegui ler o lançamento ({r.motivo}).</div>}
        {r?.ok === true && r.valor.map((a) => (
          <div key={a.id} className="border-t border-border/60 pt-1 first:border-t-0 first:pt-0">
            <LinhasDoAlvo a={a} />
            {diferencasDoAlvo(lido, a).map((d) => <div key={d} className="mt-0.5 text-[10px] font-semibold text-amber-700" data-testid="diferenca-do-alvo">{d}</div>)}
          </div>
        ))}
      </HoverCardContent>
    </HoverCard>
  );
}

export interface PedidoDeConfirmacao {
  rotulo: string; ids: string[]; lido: LidoDaLinha;
  /** Chat 10:33 · o documento manda: o que foi lido (a tabela "o que muda") ou, sem leitura, o que faltou (o operador escolhe o tipo) */
  documento?: DocumentoLido | null; faltou?: string[];
}
export interface OpcoesDoConfirmar { especie?: EspecieDoDocumento; fornecedorSemCnpj?: string | null }

/** a confirmação lado a lado: o lido do arquivo × o alvo; nada grava antes do Confirmar */
export function ConfirmarAlvoDialog({ clienteId, pedido, aoConfirmar, aoEscolherOutro, aoFechar, carregar = lerAlvos, rotuloConfirmar = 'Confirmar', titulos }: {
  clienteId: string; pedido: PedidoDeConfirmacao;
  aoConfirmar: (opcoes: OpcoesDoConfirmar) => Promise<string | null> | void; aoEscolherOutro?: () => void; aoFechar: () => void; carregar?: typeof lerAlvos;
  /** a troca (113670): o botão "Trocar para este" e um título por alvo (o ligado hoje × o escolhido) */
  rotuloConfirmar?: string; titulos?: string[];
}) {
  const r = useAlvos(clienteId, pedido.ids, true, carregar);
  const [gravando, setGravando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const semAlvo = pedido.ids.length === 0;
  const alvos = r?.ok === true ? r.valor : [];
  const pronto = semAlvo || (r?.ok === true && alvos.length === pedido.ids.length);
  const l = pedido.lido;
  const [especie, setEspecie] = useState<EspecieDoDocumento>('outro');
  const semDocumento = !!pedido.faltou?.length;
  const confirmar = async () => {
    setGravando(true); setErro(null);
    const a = alvos[0];
    const f = await aoConfirmar({ especie: semDocumento ? especie : undefined,
      fornecedorSemCnpj: a && !(a.documento ?? '').replace(/\D/g, '') ? a.fornecedorId ?? null : null });
    setGravando(false);
    if (f) setErro(f); else aoFechar();
  };
  return (
    <Dialog open onOpenChange={(v) => { if (!v && !gravando) aoFechar(); }}>
      <DialogContent className="w-[min(720px,calc(100vw-24px))] max-w-none gap-0 overflow-hidden p-0 [&>button:last-child]:hidden" data-testid="confirmar-alvo">
        <div className="flex h-[30px] items-center bg-primary px-3">
          <DialogTitle className="truncate text-[12px] font-semibold leading-none text-primary-foreground">Confirmar: {pedido.rotulo}</DialogTitle>
        </div>
        <DialogDescription className="sr-only">O arquivo lido e o lançamento a que ele vai ser ligado, lado a lado.</DialogDescription>
        <div className={cn('grid gap-3 px-3 py-2.5', semAlvo ? 'grid-cols-1' : 'grid-cols-2')}>
          <div className="min-w-0" data-testid="confirmar-lido">
            <div className="mb-1 text-[10px] font-semibold text-primary">No arquivo</div>
            <table className="w-full table-fixed border-collapse text-[10px] leading-[15px]">
              <colgroup><col style={{ width: 78 }} /><col /></colgroup>
              <tbody>
                <tr><td className="text-muted-foreground">Arquivo</td><td className="break-words">{l.arquivo}</td></tr>
                <tr><td className="text-muted-foreground">Emitente</td><td className="break-words">{l.nome ?? '—'}</td></tr>
                <tr><td className="text-muted-foreground">Vencimento</td><td>{dataBR(l.vencimento)}</td></tr>
                <tr><td className="text-muted-foreground">Valor</td><td>{valorBR(l.valor)}</td></tr>
              </tbody>
            </table>
          </div>
          {!semAlvo && (
            <div className="min-w-0" data-testid="confirmar-sistema">
              <div className="mb-1 text-[10px] font-semibold text-primary">No sistema ({pedido.ids.length > 1 ? `${pedido.ids.length} lançamentos` : 'o lançamento'})</div>
              {!r && <div className="text-[10px] text-muted-foreground">Lendo o lançamento…</div>}
              {r?.ok === false && <div className="text-[10px] text-red-700">Não consegui ler o lançamento ({r.motivo}): nada será ligado.</div>}
              {alvos.map((a, i) => (
                <div key={a.id} className="border-t border-border/60 pt-1 first:border-t-0 first:pt-0">
                  {titulos?.[i] && <div className="text-[10px] font-semibold text-amber-700" data-testid="titulo-do-alvo">{titulos[i]}</div>}
                  <LinhasDoAlvo a={a} />
                  {diferencasDoAlvo(l, a).map((d) => <div key={d} className="mt-0.5 text-[10px] font-semibold text-amber-700" data-testid="diferenca-do-alvo">{d}</div>)}
                  {/* Chat 10:30 (Berrante): o alvo já tem anexo — pode ser o mesmo arquivo */}
                  {a.documentos.length > 0 && (
                    <div className="mt-0.5 text-[10px] font-semibold text-amber-700" data-testid="alvo-ja-tem-anexo">
                      Este lançamento já tem {a.documentos.length === 1 ? '1 anexo' : `${a.documentos.length} anexos`} ({a.documentos.join(' · ')}): é o mesmo arquivo?
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
        {semAlvo && <div className="px-3 pb-2 text-[10.5px] text-muted-foreground">O arquivo fica guardado na Caixa, sem lançamento (desfaz em Resolvidos).</div>}
        {/* Chat 10:33 · O DOCUMENTO MANDA: o que muda no lançamento, lado a lado (hoje × com o documento) */}
        {pedido.documento && alvos.length === 1 && (
          <div className="px-3 pb-2" data-testid="o-que-muda">
            <div className="mb-1 text-[10px] font-semibold text-primary">O que muda no lançamento (o documento manda)</div>
            <table className="w-full table-fixed border-collapse text-[10px] leading-[16px]">
              <colgroup><col style={{ width: 90 }} /><col /><col /></colgroup>
              <thead><tr className="text-muted-foreground"><th className="text-left font-medium">Campo</th><th className="text-left font-medium">Hoje</th><th className="text-left font-medium">Com o documento</th></tr></thead>
              <tbody>{mudancasDoDocumento(pedido.documento, alvos[0]).map((m) => (
                <tr key={m.campo} data-testid="mudanca"><td className="text-muted-foreground">{m.campo}</td><td className="break-words">{m.hoje}</td>
                  <td className={cn('break-words', m.muda && 'font-semibold text-amber-700')}>{m.depois}</td></tr>
              ))}</tbody>
            </table>
          </div>
        )}
        {semDocumento && (
          <div className="flex items-center gap-2 px-3 pb-2" data-testid="nao-lido-escolha">
            <span className="min-w-0 flex-1 text-[10px] font-semibold text-amber-700">Não consegui ler: falta {pedido.faltou?.join(', ')}. Escolha o tipo:</span>
            <Segmentado valor={especie} onEscolher={setEspecie} altura={22} fonte={10}
              opcoes={(['nf', 'boleto', 'guia', 'comprovante', 'recibo', 'outro'] as const).map((v) => ({ valor: v, rotulo: ROTULO_DA_ESPECIE[v] }))} />
          </div>
        )}
        <div className="flex items-center gap-1.5 border-t border-border px-3 py-2">
          <span className={cn('min-w-0 flex-1 truncate text-[10px]', erro ? 'text-red-700' : 'text-muted-foreground')} title={erro ?? undefined}>
            {erro ?? 'Nada é gravado antes do Confirmar.'}
          </span>
          <Button type="button" variant="outline" className="h-[26px] px-3 text-[11px]" onClick={aoFechar} disabled={gravando}>Cancelar</Button>
          {aoEscolherOutro && (
            <Button type="button" variant="outline" className="h-[26px] px-3 text-[11px]" onClick={aoEscolherOutro} disabled={gravando}
              data-testid="escolher-outro">Escolher outro…</Button>
          )}
          <Button type="button" className="h-[26px] px-3 text-[11px]" disabled={!pronto || gravando} onClick={() => void confirmar()}
            data-testid="confirmar">{gravando ? 'Gravando…' : rotuloConfirmar}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
