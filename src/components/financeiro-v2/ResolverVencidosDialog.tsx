/**
 * VENCIDOS-RESOLVER-01 (mock v1 aprovado, Gabriel 11:39) — "Resolver vencidos": UMA lista para os três lugares (o chip "Vencidos" da CPR e dos Lançamentos,
 * o "Vencidos de meses anteriores" da Conferência). A proposta de cada vencido é do banco (`fn_vencidos_proposta`, lote 117700); a tela só mostra e chama
 * os gravadores que JÁ existem:
 *   · Casar com o extrato  → `vincularSelecao` (o vínculo da conciliação dá a baixa; a data do banco manda), com a prévia lado a lado antes;
 *   · Juntar (duplicado)   → o `JuntarLancamentosDialog` (fn_lancamentos_juntar, lote 117690: fica um, o outro cancelado "juntado com…", desfazer);
 *   · Cartão / Pago direto / Saldo do contrato / Sem pista → abre o lançamento (as ações de hoje). A frase do cartão vem da função do Code 5
 *     (`fn_vencido_cartao_proposta`) quando ela existir; sem ela, "a proposta da fatura ainda não chegou".
 * "Resolver selecionadas (N)" roda SÓ casar/juntar, um a um, depois de UMA prévia; "Sem pista" nunca entra. Nada grava sem clique. A recusa do banco
 * fica na lista (nunca toast). ALTURA FIXA, régua da casa, cabeçalho e rodapé presos, só o corpo rola.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { STATUS_FILTRO_COR, STATUS_FILTRO_LABEL } from '@/lib/financeiro/statusFinanceiro';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Segmentado } from '@/components/ui/segmentado';
import { supabase } from '@/integrations/supabase/client';
import { vincularSelecao } from '@/hooks/useConciliacaoDoMes';
import { notificarLancamentosMudaram } from '@/hooks/useFinanceiroV2';
import { JuntarLancamentosDialog } from '@/components/financeiro-v2/JuntarLancamentosDialog';
import { formatMoeda } from '@/lib/calculos/formatters';
import {
  SELO_DO_CASO, acaoDoVencido, lerVencidos, ordenarVencidos, resolveEmLote, type CasoVencido, type VencidoProposto,
} from '@/lib/financeiro/vencidos';

type Filtro = 'todos' | 'extrato' | 'duplicado' | 'cartao' | 'contrato' | 'sem_pista';
const FILTROS: { valor: Filtro; rotulo: string }[] = [
  { valor: 'todos', rotulo: 'Todos' }, { valor: 'extrato', rotulo: 'Pago no extrato' }, { valor: 'duplicado', rotulo: 'Duplicado' },
  { valor: 'cartao', rotulo: 'Cartão' }, { valor: 'contrato', rotulo: 'Contrato' }, { valor: 'sem_pista', rotulo: 'Sem pista' },
];
const noFiltro = (v: VencidoProposto, f: Filtro) => f === 'todos' || (f === 'contrato' ? v.caso === 'pago_direto' || v.caso === 'saldo_contrato' : v.caso === f);
const dataBR = (iso: string | null) => (iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '—');
const mesAno = (iso: string | null) => (iso && /^\d{4}-\d{2}/.test(iso) ? `${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '—');
/** a prova SEM a data (o banco escreve "16/11 · histórico" ou "… · 16/11/2026"): a data vai à coluna Data do par */
export const textoDaProva = (prova: string | null): string | null => {
  if (!prova) return prova;
  const t = prova.replace(/^\d{2}\/\d{2}(\/\d{4})?\s*·\s*/, '').replace(/\s*·\s*\d{2}\/\d{2}(\/\d{4})?$/, '').trim();
  return t || null;
};
/** o title da Prova: o texto VISÍVEL inteiro primeiro (a regra de corte), a explicação depois */
const tituloDaProva = (v: VencidoProposto, recusa: string | undefined) => {
  const visivel = [v.mesVizinhoPago ? 'mês vizinho pago' : null, recusa ?? textoDaProva(v.prova) ?? (v.mesVizinhoPago ? v.vizinho : '—'), v.nomeDifere && !recusa ? '≠ nome' : null]
    .filter(Boolean).join(' ');
  const extra = [v.mesVizinhoPago && v.vizinho ? `mês vizinho pago: ${v.vizinho}` : null, v.nomeDifere ? 'o nome do banco não é o do fornecedor: confira' : null].filter(Boolean).join(' · ');
  return extra ? `${visivel} — ${extra}` : visivel;
};
const semMoeda = (v: number) => formatMoeda(v).replace(/^R\$\s?/, '');
/** as larguras da régua fixa (soma 1168, o mock): o Produto e o Fornecedor cedem ("…" + title); valor, data, status, selo e ação nunca cortam */
/* P159c (ALINHAMENTO SOBERANO): a data do par na coluna DELA (dd/mm/aaaa, de `par_data`), nunca na frase da prova — a largura total não muda */
const COLS: readonly number[] = [22, 68, 50, 132, 120, 92, 76, 74, 100, 68, 170, 196];
const MOTIVO_EXTRATO = 'vencido resolvido: pago no extrato (VENCIDOS-RESOLVER-01)';
const MOTIVO_JUNTAR = 'vencido resolvido: o mesmo já pago em outra conta (VENCIDOS-RESOLVER-01)';

function fraseDoErro(e: { code?: string; message?: string } | null | string): string {
  if (typeof e === 'string') return e;
  if (e?.code && ['P0001', 'P0002', '22023', '40001'].includes(e.code) && e.message) return e.message;
  if (e?.code === '42501') return 'Sem acesso a este lançamento.';
  return 'Não consegui agora. Tente de novo.';
}

export function ResolverVencidosDialog({ clienteId, aberto, aoFechar, nomeDaConta = () => null, abrirLancamento }: {
  clienteId: string | null; aberto: boolean; aoFechar: () => void;
  /** o nome da conta do movimento (sem ele, a conta do próprio vencido — 73 dos 76 casos do NJ são na mesma conta) */
  nomeDaConta?: (id: string) => string | null | undefined;
  /** abre o lançamento no modal de sempre (as ações de hoje: pagar, reprogramar, cancelar) */
  abrirLancamento: (id: string) => void;
}) {
  const [lista, setLista] = useState<VencidoProposto[] | null>(null);
  const [falhou, setFalhou] = useState(false);
  const [frasesCartao, setFrasesCartao] = useState<ReadonlyMap<string, string>>(new Map());
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [marcados, setMarcados] = useState<ReadonlySet<string>>(new Set());
  const [recusas, setRecusas] = useState<ReadonlyMap<string, string>>(new Map());
  const [casando, setCasando] = useState<VencidoProposto | null>(null);
  const [juntando, setJuntando] = useState<{ v: VencidoProposto; par: { descricao: string | null; contaId: string | null; status: string | null; vencimento: string | null; documento: string | null } } | null>(null);
  const [previaLote, setPreviaLote] = useState(false);
  const [gravando, setGravando] = useState(false);

  const carregar = useCallback(async () => {
    if (!clienteId) return;
    setFalhou(false);
    const { data, error } = await (supabase as any).rpc('fn_vencidos_proposta', { p_cliente: clienteId, p_ids: null });
    if (error) { console.error('[vencidos] proposta', error); setFalhou(true); return; }
    const l = lerVencidos(data);
    setLista(l);
    setMarcados(new Set());
    /* a frase do cartão: a função do Code 5 (quando existir); sem ela, a linha diz que a proposta da fatura ainda não chegou */
    const ids = l.filter((v) => v.caso === 'cartao').map((v) => v.id);
    if (ids.length === 0) { setFrasesCartao(new Map()); return; }
    const r = await (supabase as any).rpc('fn_vencido_cartao_proposta', { p_cliente: clienteId, p_ids: ids });
    if (r.error) { setFrasesCartao(new Map()); return; }
    const m = new Map<string, string>();
    for (const x of Array.isArray(r.data) ? r.data : []) {
      const id = typeof x === 'object' && x !== null ? Reflect.get(x, 'lancamento_id') : null;
      const frase = typeof x === 'object' && x !== null ? Reflect.get(x, 'frase') : null;
      if (typeof id === 'string' && typeof frase === 'string') m.set(id, frase);
    }
    setFrasesCartao(m);
  }, [clienteId]);
  useEffect(() => { if (aberto) void carregar(); else { setLista(null); setRecusas(new Map()); setFiltro('todos'); } }, [aberto, carregar]);

  const ordenada = useMemo(() => ordenarVencidos(lista ?? []), [lista]);
  const visiveis = useMemo(() => ordenada.filter((v) => noFiltro(v, filtro)), [ordenada, filtro]);
  const conta = (f: Filtro) => ordenada.filter((v) => noFiltro(v, f)).length;
  const total = useMemo(() => ordenada.reduce((s, v) => s + v.valor, 0), [ordenada]);
  const selecionados = ordenada.filter((v) => marcados.has(v.id));
  const somaSel = selecionados.reduce((s, v) => s + v.valor, 0);

  const resolvido = () => { if (clienteId) notificarLancamentosMudaram(clienteId); void carregar(); };

  const casar = async (v: VencidoProposto): Promise<string | null> => {
    if (!v.parExtratoId) return 'Sem o movimento do extrato.';
    const r = await vincularSelecao(v.parExtratoId, [{ lancamentoId: v.id, valor: v.valor }], MOTIVO_EXTRATO);
    return r.ok ? null : fraseDoErro(r.erro);
  };
  /** o juntar do lote: fica o VENCIDO (recebe a conta e o pagamento do par); se o par é quem tem o documento, o banco recusa e fica o par */
  const juntar = async (v: VencidoProposto): Promise<string | null> => {
    if (!v.parLancamentoId) return 'Sem o par.';
    const vai = (fica: string, sai: string) => (supabase as any).rpc('fn_lancamentos_juntar', { p_fica: fica, p_sai: sai, p_motivo: MOTIVO_JUNTAR, p_simular: false });
    let r = await vai(v.id, v.parLancamentoId);
    if (r.error?.code === 'P0001' && String(r.error.message ?? '').startsWith('Fica o que tem o documento')) r = await vai(v.parLancamentoId, v.id);
    return r.error ? fraseDoErro(r.error) : null;
  };

  const resolverLote = async () => {
    if (gravando) return;
    setGravando(true);
    const novas = new Map(recusas);
    try {
      for (const v of selecionados.filter(resolveEmLote)) {
        const erro = v.caso === 'extrato' ? await casar(v) : await juntar(v);
        if (erro) novas.set(v.id, erro); else novas.delete(v.id);
      }
    } finally {
      setRecusas(novas); setGravando(false); setPreviaLote(false); resolvido();
    }
  };

  const abrirJuntar = async (v: VencidoProposto) => {
    if (!v.parLancamentoId) return;
    const { data } = await (supabase as any).from('financeiro_lancamentos_v2')
      .select('descricao, conta_bancaria_id, status_transacao, data_vencimento, numero_documento').eq('cliente_id', clienteId).eq('id', v.parLancamentoId).maybeSingle();
    const g = (k: string) => (data && typeof data === 'object' ? Reflect.get(data, k) : null);
    const s = (x: unknown) => (typeof x === 'string' && x.trim() ? x : null);
    setJuntando({ v, par: { descricao: s(g('descricao')), contaId: s(g('conta_bancaria_id')), status: s(g('status_transacao')), vencimento: s(g('data_vencimento')),
      documento: s(g('numero_documento')) } });
  };

  const acaoDaLinha = (v: VencidoProposto) => {
    if (v.caso === 'extrato') setCasando(v);
    else if (v.caso === 'duplicado') void abrirJuntar(v);
    else abrirLancamento(v.id);
  };

  const opcoes = FILTROS.map(({ valor, rotulo }) => ({ valor, rotulo: <span className="whitespace-nowrap">{rotulo}<b className="ml-1 font-semibold tabular-nums">{lista ? conta(valor) : '—'}</b></span> }));

  let grupoAnterior: CasoVencido | null = null;
  return (
    <Dialog open={aberto} onOpenChange={(o) => { if (!o && !gravando) aoFechar(); }}>
      <DialogContent className="flex h-[min(640px,92vh)] max-w-[1200px] flex-col gap-2 p-3 [&>button]:hidden" data-testid="vencidos-dialogo">
        <DialogHeader className="flex-none space-y-0.5">
          <DialogTitle className="text-[13px] font-semibold">Resolver vencidos</DialogTitle>
          <DialogDescription className="text-[11px]">O sistema propõe, com a prova; nada grava sem o seu clique. Cada ação usa o gravador de sempre e se desfaz.</DialogDescription>
        </DialogHeader>
        <div className="flex h-[30px] flex-none items-center gap-2">
          <Segmentado<Filtro> valor={filtro} onEscolher={setFiltro} altura={22} fonte={10} opcoes={opcoes} />
          <span className="flex-1" />
          <span className="w-[200px] text-right text-[10px] tabular-nums text-muted-foreground" data-testid="vencidos-selecao">
            {selecionados.length > 0 ? `${selecionados.length} ${selecionados.length === 1 ? 'selecionada' : 'selecionadas'} · ${formatMoeda(somaSel)}` : ''}
          </span>
          <Button size="sm" className="h-[22px] w-[170px] px-2 text-[9.5px]" disabled={selecionados.length === 0 || gravando}
            onClick={() => setPreviaLote(true)} data-testid="vencidos-resolver-lote">Resolver selecionadas ({selecionados.length})</Button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border border-border bg-card">
          <div className="min-h-0 flex-1 overflow-auto" data-testid="vencidos-corpo">
            <table className="table-fixed border-collapse" style={{ width: COLS.reduce((s, c) => s + c, 0) }} data-testid="vencidos-tabela">
              <colgroup>{COLS.map((w, i) => <col key={i} style={{ width: w }} />)}</colgroup>
              <thead className="sticky top-0 z-10 bg-primary"><tr className="h-[22px] bg-primary text-left text-[9.5px] font-medium text-primary-foreground">
                <th className="px-1" /><th className="px-1">Venc.</th><th className="px-1">Comp.</th><th className="px-1">Produto</th><th className="px-1">Fornecedor</th>
                <th className="px-1">Conta</th><th className="px-1 text-right">Valor</th><th className="px-1">Status</th><th className="px-1">Proposta</th>
                <th className="px-1">Data do par</th><th className="px-1">Prova (o par)</th><th className="px-1">Ação</th></tr></thead>
              <tbody className="text-[10px]">
                {lista === null && !falhou && <tr><td colSpan={12} className="h-[24px] px-2 text-muted-foreground">Lendo os vencidos…</td></tr>}
                {falhou && <tr><td colSpan={12} className="h-[24px] px-2 text-destructive">Não consegui ler os vencidos. <button type="button" className="underline" onClick={() => void carregar()}>Tentar de novo</button></td></tr>}
                {lista !== null && visiveis.length === 0 && <tr><td colSpan={12} className="h-[24px] px-2 text-muted-foreground">Nenhum vencido aqui.</td></tr>}
                {visiveis.map((v) => {
                  const selo = SELO_DO_CASO[v.caso];
                  const sep = v.caso !== grupoAnterior ? (() => {
                    grupoAnterior = v.caso;
                    const doGrupo = ordenada.filter((x) => x.caso === v.caso);
                    const soma = doGrupo.reduce((s, x) => s + x.valor, 0);
                    const viz = v.caso === 'sem_pista' ? doGrupo.filter((x) => x.mesVizinhoPago).length : 0;
                    return (
                      <tr key={`g-${v.caso}`} className="h-[22px] bg-muted/60" data-testid={`vencidos-grupo-${v.caso}`}>
                        <td colSpan={12} className="truncate px-2 text-[10px] font-semibold"
                          title={`${selo.rotulo} · ${doGrupo.length} · ${formatMoeda(soma)} — ${selo.grupo}${viz > 0 ? ` · ${viz} com a parcela/mês vizinho pago` : ''}`}>
                          {selo.rotulo} · {doGrupo.length} · {formatMoeda(soma)}<span className="font-normal text-muted-foreground"> — {selo.grupo}{viz > 0 ? ` · ${viz} com a parcela/mês vizinho pago` : ''}</span>
                        </td>
                      </tr>
                    );
                  })() : null;
                  const recusa = recusas.get(v.id);
                  const acao = acaoDoVencido(v, nomeDaConta, frasesCartao.get(v.id));
                  return [sep, (
                    <tr key={v.id} className="h-[24px] [&>td]:shadow-[inset_0_-1px_0_hsl(var(--border)/0.5)]" data-testid="vencidos-linha" data-caso={v.caso}>
                      <td className="px-1"><Checkbox checked={marcados.has(v.id)} disabled={!resolveEmLote(v) || gravando} aria-label="Selecionar"
                        title={resolveEmLote(v) ? 'Entra no "Resolver selecionadas"' : 'Este caso se resolve um a um'}
                        onCheckedChange={(c) => setMarcados((m) => { const n = new Set(m); if (c === true) n.add(v.id); else n.delete(v.id); return n; })} /></td>
                      <td className="whitespace-nowrap px-1 text-[9px] tabular-nums text-muted-foreground" data-celula-data>{dataBR(v.vencimento)}</td>
                      <td className="whitespace-nowrap px-1 text-[9px] tabular-nums text-muted-foreground" data-celula-data>{mesAno(v.competencia)}</td>
                      <td className="truncate px-1" title={v.descricao ?? '—'}>{v.descricao ?? '—'}</td>
                      <td className="truncate px-1" title={v.fornecedor ?? '—'}>{v.fornecedor ?? '—'}</td>
                      <td className="truncate px-1" title={v.conta ?? '—'}>{v.conta ?? '—'}</td>
                      <td className="whitespace-nowrap px-1 text-right tabular-nums">{semMoeda(v.valor)}</td>
                      <td className={`whitespace-nowrap px-1 text-[9.5px] ${STATUS_FILTRO_COR[v.status ?? ''] ?? 'text-muted-foreground'}`} data-testid="vencidos-status">● {STATUS_FILTRO_LABEL[v.status ?? ''] ?? v.status ?? '—'}</td>
                      <td className="px-1"><span className={`inline-block h-4 whitespace-nowrap rounded-[3px] px-1 text-[9.5px] font-bold leading-4 ${selo.classe}`}>{selo.rotulo}</span></td>
                      <td className="whitespace-nowrap px-1 text-[9px] tabular-nums text-muted-foreground" data-celula-data data-testid="vencidos-data-par">{dataBR(v.parData)}</td>
                      <td className="truncate px-1 text-muted-foreground" title={tituloDaProva(v, recusa)}>
                        {v.mesVizinhoPago && <><span className="inline-block h-[14px] rounded-[3px] bg-[#fff1d6] px-1 text-[9px] font-semibold leading-[14px] text-[#8a5a00]">mês vizinho pago</span>{' '}</>}
                        {recusa ? <span className="font-medium text-destructive" data-testid="vencidos-recusa">{recusa}</span> : (textoDaProva(v.prova) ?? (v.mesVizinhoPago ? v.vizinho : '—'))}
                        {v.nomeDifere && !recusa && <>{' '}<b className="text-[#8a5a00]" data-testid="vencidos-nome-difere">≠ nome</b></>}
                      </td>
                      <td className="px-1">
                        <Button size="sm" variant="outline" className="h-[22px] w-full min-w-0 justify-start px-1.5 text-[9.5px]" disabled={gravando} title={acao}
                          onClick={() => acaoDaLinha(v)} data-testid="vencidos-acao"><span className="min-w-0 truncate">{acao}</span></Button>
                      </td>
                    </tr>
                  )];
                })}
              </tbody>
            </table>
          </div>
          <div className="flex h-[23px] flex-none items-center gap-4 bg-primary px-2 text-[10px] text-primary-foreground tabular-nums" data-testid="vencidos-rodape">
            <span>{lista ? `${ordenada.length} vencidos` : '—'}</span><span>{lista ? formatMoeda(total) : ''}</span>
            <span className="flex-1" /><span>Nada grava sem clique · cada ação abre a prévia</span>
          </div>
        </div>
        <DialogFooter className="flex-none"><Button variant="outline" size="sm" className="h-[22px] px-2 text-[9.5px]" disabled={gravando} onClick={aoFechar}>Fechar</Button></DialogFooter>

        {/* a prévia do Casar: o vencido × o movimento do banco, lado a lado */}
        {casando && (
          <Dialog open onOpenChange={(o) => { if (!o && !gravando) setCasando(null); }}>
            <DialogContent className="flex h-[min(300px,90vh)] max-w-[640px] flex-col [&>button]:hidden" data-testid="vencidos-casar">
              <DialogHeader className="flex-none"><DialogTitle className="text-[13px] font-semibold">Casar o vencido com o movimento do banco</DialogTitle>
                <DialogDescription className="text-[11px]">O vínculo dá a baixa: o lançamento fica realizado na data do banco e conciliado.</DialogDescription></DialogHeader>
              <table className="w-full table-fixed border-collapse text-[10px]">
                <colgroup><col style={{ width: 90 }} /><col /><col /></colgroup>
                <thead className="bg-primary"><tr className="h-[22px] bg-primary text-left text-[9.5px] font-medium text-primary-foreground"><th className="px-1.5" /><th className="px-1.5">Lançamento (vencido)</th><th className="px-1.5">Extrato do banco (livre)</th></tr></thead>
                <tbody>
                  <tr className="h-[20px]"><td className="px-1.5 text-muted-foreground">Data</td><td className="px-1.5">venc. {dataBR(casando.vencimento)}</td><td className="px-1.5">{dataBR(casando.parData)}</td></tr>
                  <tr className="h-[20px]"><td className="px-1.5 text-muted-foreground">Valor</td><td className="px-1.5 tabular-nums">{formatMoeda(casando.valor)}</td><td className="px-1.5">o mesmo (até R$ 0,05)</td></tr>
                  <tr className="h-[20px]"><td className="px-1.5 text-muted-foreground">Quem</td><td className="truncate px-1.5" title={casando.fornecedor ?? '—'}>{casando.fornecedor ?? '—'}</td>
                    <td className="truncate px-1.5" title={`${textoDaProva(casando.prova) ?? '—'}${casando.nomeDifere ? ' ≠ nome — o nome do banco não é o do fornecedor: confira' : ''}`}>{textoDaProva(casando.prova) ?? '—'}{casando.nomeDifere && <>{' '}<b className="text-[#8a5a00]">≠ nome</b></>}</td></tr>
                  <tr className="h-[20px]"><td className="px-1.5 text-muted-foreground">Conta</td><td className="truncate px-1.5" title={casando.conta ?? '—'}>{casando.conta ?? '—'}</td>
                    <td className="truncate px-1.5" title={(casando.parContaId && nomeDaConta(casando.parContaId)) || '—'}>{(casando.parContaId && nomeDaConta(casando.parContaId)) || '—'}</td></tr>
                </tbody>
              </table>
              {recusas.get(casando.id) && <p className="text-[11px] font-medium text-destructive" data-testid="vencidos-casar-recusa">{recusas.get(casando.id)}</p>}
              <DialogFooter className="mt-auto flex-none">
                <Button variant="outline" size="sm" className="h-[22px] px-2 text-[9.5px]" disabled={gravando} onClick={() => setCasando(null)}>Voltar</Button>
                <Button size="sm" className="h-[22px] px-2 text-[9.5px]" disabled={gravando} data-testid="vencidos-casar-confirmar" onClick={async () => {
                  setGravando(true);
                  try {
                    const erro = await casar(casando);
                    setRecusas((m) => { const n = new Map(m); if (erro) n.set(casando.id, erro); else n.delete(casando.id); return n; });
                    if (!erro) { setCasando(null); resolvido(); }
                  } finally { setGravando(false); }
                }}>{gravando ? 'Casando…' : 'Casar'}</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}

        {/* a prévia do lote: o que cada selecionada vai fazer */}
        {previaLote && (
          <Dialog open onOpenChange={(o) => { if (!o && !gravando) setPreviaLote(false); }}>
            <DialogContent className="flex h-[min(360px,90vh)] max-w-[640px] flex-col [&>button]:hidden" data-testid="vencidos-lote">
              <DialogHeader className="flex-none"><DialogTitle className="text-[13px] font-semibold">Resolver {selecionados.length} {selecionados.length === 1 ? 'vencido' : 'vencidos'}</DialogTitle>
                <DialogDescription className="text-[11px]">Um a um, pelo gravador de sempre; o que o banco recusar fica marcado na lista com a frase dele.</DialogDescription></DialogHeader>
              <div className="min-h-0 flex-1 overflow-auto rounded border border-border">
                <table className="w-full table-fixed border-collapse text-[10px]">
                  <colgroup><col /><col style={{ width: 96 }} /><col style={{ width: 230 }} /></colgroup>
                  <thead className="sticky top-0 bg-primary"><tr className="h-[22px] bg-primary text-left text-[9.5px] font-medium text-primary-foreground"><th className="px-1.5">Produto</th><th className="px-1.5 text-right">Valor</th><th className="px-1.5">Ação</th></tr></thead>
                  <tbody>{selecionados.map((v) => (
                    <tr key={v.id} className="h-[20px] border-b border-border/50"><td className="truncate px-1.5" title={v.descricao ?? '—'}>{v.descricao ?? '—'}</td>
                      <td className="whitespace-nowrap px-1.5 text-right tabular-nums">{semMoeda(v.valor)}</td><td className="truncate px-1.5" title={acaoDoVencido(v, nomeDaConta)}>{acaoDoVencido(v, nomeDaConta)}</td></tr>
                  ))}</tbody>
                </table>
              </div>
              <DialogFooter className="flex-none">
                <Button variant="outline" size="sm" className="h-[22px] px-2 text-[9.5px]" disabled={gravando} onClick={() => setPreviaLote(false)}>Voltar</Button>
                <Button size="sm" className="h-[22px] px-2 text-[9.5px]" disabled={gravando} onClick={() => void resolverLote()} data-testid="vencidos-lote-confirmar">{gravando ? 'Resolvendo…' : `Resolver ${selecionados.length}`}</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}

        {juntando && juntando.v.parLancamentoId && (
          <JuntarLancamentosDialog
            fica={{ id: juntando.v.id, descricao: juntando.v.descricao, fornecedor: juntando.v.fornecedor, valor: juntando.v.valor, documento: null,
              contaId: juntando.v.contaId, status: juntando.v.status, vencimento: juntando.v.vencimento }}
            sai={{ id: juntando.v.parLancamentoId, descricao: juntando.par.descricao, fornecedor: juntando.v.fornecedor, valor: juntando.v.valor,
              documento: juntando.par.documento ? `NF ${juntando.par.documento}` : null, contaId: juntando.par.contaId, status: juntando.par.status, vencimento: juntando.par.vencimento }}
            nomeDaConta={nomeDaConta} aoFechar={() => setJuntando(null)} aoJuntou={() => { setJuntando(null); resolvido(); }} />
        )}
      </DialogContent>
    </Dialog>
  );
}

