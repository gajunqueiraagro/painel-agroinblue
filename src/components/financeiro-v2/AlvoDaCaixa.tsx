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
import { linhasDaConfirmacao, notaDoParcelamento, type Marca } from '@/lib/financeiro/boleto/confirmacaoDaCaixa';
import { especieSugeridaPeloNome } from '@/lib/financeiro/boleto/especiePeloNome';

const MARCA: Record<Exclude<Marca, null>, { texto: string; cls: string }> = { ok: { texto: '✓', cls: 'text-emerald-700' }, difere: { texto: '≠', cls: 'text-amber-600' } };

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
  /** a linha é uma NOTA (a NF manda nas parcelas): a confirmação oferece ligar a todas */
  notaSoberana?: boolean;
  /** ANEXO-DUPLICATA-01: o nome do arquivo — sem leitura, a espécie de partida sai dele (`especieSugeridaPeloNome`: só a cobrança) */
  nomeDoArquivo?: string | null;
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
  /* ANEXO-DUPLICATA-01: sem leitura, a espécie de partida pelo nome — 'duplicata'/'boleto' = Boleto; nunca recibo/comprovante sem ler */
  const [especie, setEspecie] = useState<EspecieDoDocumento>(() => especieSugeridaPeloNome(pedido.nomeDoArquivo));
  /* a NF é o total das N parcelas do alvo (um alvo só): ela fica NA COMPRA e vale para as N (o banco guarda a NF uma vez por compra, P167) */
  const parcelada = alvos.length === 1 && notaDoParcelamento(l, alvos[0]) && !!pedido.notaSoberana;
  const linhasAlinhadas = linhasDaConfirmacao(l, pedido.documento ?? null, alvos);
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
        {/* Chat 11:03 (1) · PADRÃO-UI §4: UMA tabela Campo · No arquivo · No sistema · ✓/≠, as linhas sempre na mesma ordem */}
        <div className="px-3 py-2.5">
          {!semAlvo && !r && <div className="text-[10px] text-muted-foreground">Lendo o lançamento…</div>}
          {!semAlvo && r?.ok === false && <div className="text-[10px] text-red-700">Não consegui ler o lançamento ({r.motivo}): nada será ligado.</div>}
          {(semAlvo || alvos.length > 0) && (
            <table className="w-full table-fixed border-collapse text-[10px] leading-[16px]" data-testid="confirmar-tabela">
              <colgroup><col style={{ width: 112 }} /><col />{alvos.map((a) => [<col key={`${a.id}-t`} />, <col key={`${a.id}-m`} style={{ width: 18 }} />])}</colgroup>
              <thead><tr className="border-b border-border text-muted-foreground">
                <th className="text-left font-medium">Campo</th><th className="text-left font-medium" data-testid="confirmar-lido-titulo">No arquivo</th>
                {alvos.map((a, i) => [
                  <th key={`${a.id}-t`} className="text-left font-medium">
                    {titulos?.[i] ? <span className="font-semibold text-amber-700" data-testid="titulo-do-alvo">{titulos[i]}</span> : `No sistema${alvos.length > 1 ? ` (${i + 1})` : ''}`}
                  </th>, <th key={`${a.id}-m`} />])}
              </tr></thead>
              <tbody>
                {(semAlvo ? linhasDaConfirmacao(l, pedido.documento ?? null, []) : linhasAlinhadas).map((x) => (
                  <tr key={x.campo} className="border-b border-border/50" data-testid="linha-confirmar">
                    <td className="align-top text-muted-foreground">{x.campo}</td>
                    <td className="break-words align-top" data-testid="confirmar-lido">{x.arquivo}</td>
                    {x.sistema.map((c, i) => [
                      <td key={`${i}-t`} className={cn('break-words align-top', c.marca === 'difere' && 'font-semibold text-amber-700')} title={c.titulo} data-testid="confirmar-sistema">{c.texto}</td>,
                      <td key={`${i}-m`} className={cn('text-center align-top font-semibold', c.marca && MARCA[c.marca].cls)} title={c.titulo} data-testid="marca">{c.marca ? MARCA[c.marca].texto : ''}</td>])}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {alvos.some((a) => a.documentos.length > 0) && !parcelada && (
            <div className="mt-1 text-[10px] font-semibold text-amber-700" data-testid="alvo-ja-tem-anexo">
              {alvos.length === 1 ? 'Este lançamento' : 'Um dos lançamentos'} já tem documento ({alvos.flatMap((a) => a.documentos).join(' · ')}): é o mesmo arquivo?
            </div>
          )}
          {parcelada && alvos[0].parcelamento && (
            <div className="mt-1 text-[10px] font-semibold text-emerald-700" data-testid="nota-parcelada">
              A NF é o total da compra ({alvos[0].parcelamento.n} parcelas; esta é a {alvos[0].parcelamento.k}/{alvos[0].parcelamento.n}): ela fica na compra e vale para as {alvos[0].parcelamento.n}.
            </div>
          )}
          {alvos.length === 1 && !notaDoParcelamento(l, alvos[0]) && alvos[0].parcelamento && l.valor != null && Math.abs(alvos[0].parcelamento.soma - l.valor) > 0.01 && pedido.notaSoberana && (
            <div className="mt-1 text-[10px] font-semibold text-amber-700" data-testid="parcelas-nao-fecham">
              A soma das {alvos[0].parcelamento.n} parcelas ({valorBR(alvos[0].parcelamento.soma)}) não é a NF ({valorBR(l.valor)}): falta ou sobra parcela no sistema — confira no cadastro da compra.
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
            data-testid="confirmar">{gravando ? 'Gravando…' : parcelada && alvos[0].parcelamento ? 'Ligar à compra' : rotuloConfirmar}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
