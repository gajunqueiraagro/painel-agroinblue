/**
 * OF-TRAZER-DO-BANCO-01 (mock aprovado pelo Gabriel 26/11 06:24, ui-validar/of-trazer-do-banco-ref/mock-aprovado.html, md5 9410e00c…) —
 * na linha do Importar banco, o trio "Atualizar do banco → Buscar do banco → Conferir com o banco" (que dependia da ordem certa) vira UM
 * botão, "Trazer do banco". Ele mesmo, num modal com três passos:
 *  1. BANCO ATUALIZADO: pede a atualização à Pluggy só se a última leitura tem 1 h ou mais (`precisaAtualizar`); senão "atualizado às
 *     hh:mm" e segue. Enquanto o banco atualiza, relê a situação a cada 10 s (até 3 min). O banco pedindo o titular: a frase + "Reconectar"
 *     (o Widget em modo atualização, pelo `OpenFinanceDoAdmin`) e PARA. Falha ao pedir: avisa e lê o que o banco já tem.
 *  2. LIDO: a borda lê desde o ÚLTIMO dia já importado (relê aquele dia), qualquer que seja o mês aberto na tela.
 *  3. CONFERIR E GRAVAR: a prévia de sempre (`useImportacaoExtrato`, montada pelo `ImportarBancoInline` via `aoFonte`) JÁ conferida —
 *     Novas · Já no sistema · Diferentes · o saldo do banco; "Gravar N novas" pela porta de sempre. Nada grava antes.
 * As funções são as de hoje (um caminho só): 'situacao', 'atualizar', 'buscar' da `openfinance-extrato`. Piloto: só o admin AGROinBLUE e só
 * a conta ligada a uma conta permitida (`useContaLigadaAoBanco`). Sem caixa alta. Nada se desloca: a linha do Open Finance tem largura fixa.
 */
import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useCliente } from '@/contexts/ClienteContext';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CONTROLE, TD_FONTES_DATA, TD_FONTES_NUM, TD_FONTES_TEXTO, TH_FONTES, TITULO_MODAL } from '@/components/ui/regua-fontes';
import { formatMoeda } from '@/lib/calculos/formatters';
import { cn } from '@/lib/utils';
import type { FonteDoExtrato } from '@/lib/financeiro/parser/fonteDoExtrato';
import { lerRespostaDaBordaDetalhada } from '@/lib/openfinance/openfinanceTela';
import {
  ddmmaaaa, diaEHoraEmBrasilia, fonteDaBusca, FRASE_ATUALIZAR_FALHOU, FRASE_BUSCA_FALHOU, fraseDoCorte, fraseSemMovimento, lerBuscaDoBanco,
  lerItemDoBanco, nomeDaBusca, saldoBancoXSistema, textoDoProximoSync, type BuscaDoBanco, type ItemDoBanco,
} from '@/lib/openfinance/extratoDoBanco';
import {
  contagemDaPrevia, entraNaGravacao, frasePasso2, horaDaAtualizacao, MOTIVO_NADA_NOVO, precisaAtualizar, rotuloDoGravar, saldoDepoisDeGravar,
  situacaoNaPrevia, textoDaLinhaDoBanco, type MovimentoDaPrevia,
} from '@/lib/openfinance/trazerDoBanco';

/** OF-ATUALIZAR-DO-BANCO-01: enquanto a Pluggy atualiza, a situação se relê a cada 10 s, até 3 min */
const RELER_A_CADA_MS = 10_000;
const RELER_NO_MAXIMO = 18;
const hojeEmBrasilia = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());

/** A conta do sistema está ligada a uma conta permitida do Open Finance? (só o admin pergunta; RLS tenant_ok) — e o item, para o Reconectar. */
/* OF-TECNOSPEED-F5c — também diz o PROVEDOR da ligação (a TecnoSpeed abre o "Trazer do banco" dela) e o id da conta permitida.
   `select('*')`: a coluna `provedor` nasce no lote 119900; antes dele a linha vem sem ela = 'pluggy' (o de hoje não quebra). */
export interface ContaLigadaAoBanco { ligada: boolean; itemId: string | null; provedor: 'pluggy' | 'tecnospeed'; permitidaId: string | null }
export function useContaLigadaAoBanco(contaId: string): ContaLigadaAoBanco {
  const { isAdmin, clienteAtual } = useCliente();
  const clienteId = clienteAtual?.id ?? null;
  const [r, setR] = useState<ContaLigadaAoBanco>({ ligada: false, itemId: null, provedor: 'pluggy', permitidaId: null });
  useEffect(() => {
    let vivo = true;
    setR({ ligada: false, itemId: null, provedor: 'pluggy', permitidaId: null });
    if (!isAdmin || !clienteId || !contaId) return () => { vivo = false; };
    void (async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- idioma documentado: a tabela nova ainda não está no types.ts
      const { data, error } = await (supabase as any).from('openfinance_contas_permitidas').select('*')
        .eq('cliente_id', clienteId).eq('conta_bancaria_id', contaId).eq('ativo', true).eq('tipo', 'BANK').eq('provedor', 'tecnospeed').limit(1);   // OF-PLUGGY-SAIR-01: só a TecnoSpeed
      const l = !error && Array.isArray(data) && data.length === 1 ? data[0] : null;
      if (vivo) setR({ ligada: !!l, itemId: l && typeof l.item_id === 'string' ? l.item_id : null,
        provedor: l && l.provedor === 'tecnospeed' ? 'tecnospeed' : 'pluggy', permitidaId: l && typeof l.id === 'string' ? l.id : null });
    })();
    return () => { vivo = false; };
  }, [isAdmin, clienteId, contaId]);
  return r;
}

/** O que a prévia de sempre mostra (o `PreviewResult` do `useImportacaoExtrato`), só o que o modal lê. */
export interface PreviaDoBanco { movimentos: readonly MovimentoDaPrevia[]; novosParaSalvar: number }

/** o passo mostra um rótulo CURTO (nunca corta: fora de tabela nada de "…"); a frase inteira, quando há, vai no `detalhe` (a faixa ou a tabela) */
type Passo = { estado: 'espera' | 'rodando' | 'ok' | 'aviso' | 'erro'; texto: string; detalhe?: string };
const PASSO_ESPERA: Passo = { estado: 'espera', texto: '' };

export function TrazerDoBanco({ contaId, contaNome, itemId, desabilitado, previa, gravando, erroDaGravacao, aoFonte, aoGravar, aoCancelar,
  aoFrase, aoReconectar, situacaoExterna }: {
  contaId: string; contaNome: string; itemId: string | null; desabilitado: boolean;
  /** a prévia montada pelo `ImportarBancoInline` depois do `aoFonte` (nula = ainda não) */
  previa: PreviaDoBanco | null;
  gravando: boolean; erroDaGravacao: string | null;
  /** monta a prévia de sempre; devolve a frase da falha (ou nulo) */
  aoFonte: (fonte: FonteDoExtrato, nome: string, corte: string) => Promise<string | null>;
  /** a gravação de sempre; verdadeiro = gravou (o modal fecha e o resultado vai à linha) */
  aoGravar: () => Promise<boolean>;
  aoCancelar: () => void;
  aoFrase: (r: { tipo: 'ok' | 'erro'; texto: string }) => void;
  aoReconectar: (itemId: string) => void;
  /** a situação que outra leitura trouxe (o "Conferir um período") */
  situacaoExterna?: ItemDoBanco | null;
}) {
  const { clienteAtual } = useCliente();
  const clienteId = clienteAtual?.id ?? null;
  const [situacao, setSituacao] = useState<ItemDoBanco | null>(null);
  const [ultimoDia, setUltimoDia] = useState<string | null>(null);
  const [aberto, setAberto] = useState(false);
  const [rodando, setRodando] = useState(false);
  const [p1, setP1] = useState<Passo>(PASSO_ESPERA);
  const [p2, setP2] = useState<Passo>(PASSO_ESPERA);
  const [reconectar, setReconectar] = useState(false);
  const [busca, setBusca] = useState<BuscaDoBanco | null>(null);
  const [saldoSistema, setSaldoSistema] = useState<number | null | 'lendo'>(null);
  const vivoRef = useRef(true);
  useEffect(() => { vivoRef.current = true; return () => { vivoRef.current = false; }; }, []);
  useEffect(() => { if (situacaoExterna) setSituacao(situacaoExterna); }, [situacaoExterna]);

  const pedir = async (acao: 'buscar' | 'atualizar' | 'situacao') =>
    lerRespostaDaBordaDetalhada(await supabase.functions.invoke('openfinance-extrato', {
      body: { acao, cliente_id: clienteId, conta_bancaria_id: contaId },
    }), acao === 'buscar' ? FRASE_BUSCA_FALHOU : FRASE_ATUALIZAR_FALHOU);

  const lerUltimoDia = async (): Promise<string | null> => {
    const { data, error } = await supabase.from('extrato_bancario_v2').select('data_movimento')
      .eq('conta_bancaria_id', contaId).is('cancelado_em', null).order('data_movimento', { ascending: false }).limit(1);
    return !error && data && data.length > 0 ? String(data[0].data_movimento).slice(0, 10) : null;
  };

  /* a linha do Open Finance: o extrato até onde vai e quando o banco foi lido (uma ida à borda por conta) */
  useEffect(() => {
    let vivo = true;
    setSituacao(null); setUltimoDia(null);
    if (!clienteId || !contaId) return () => { vivo = false; };
    void (async () => {
      const [u, s] = await Promise.all([lerUltimoDia(), pedir('situacao').catch(() => null)]);
      if (!vivo) return;
      setUltimoDia(u);
      if (s && s.ok) setSituacao(lerItemDoBanco(s.corpo.item));
    })();
    return () => { vivo = false; };
  }, [clienteId, contaId]); // eslint-disable-line react-hooks/exhaustive-deps

  const hoje = hojeEmBrasilia();

  /* passo 1 — o banco atualizado (ou "atualizado às hh:mm"): devolve falso quando é para PARAR (o banco pede o titular) */
  const passo1 = async (): Promise<boolean> => {
    setP1({ estado: 'rodando', texto: 'pedindo ao banco…' });
    let item = situacao;
    const s0 = await pedir('situacao').catch(() => null);
    if (s0 && s0.ok) { item = lerItemDoBanco(s0.corpo.item); setSituacao(item); }
    if (!precisaAtualizar(item, Date.now()) && item?.status !== 'UPDATING') {
      setP1({ estado: 'ok', texto: `Banco atualizado ${horaDaAtualizacao(item, hoje)}`.trim() });
      return true;
    }
    if (item?.status !== 'UPDATING') {
      const r = await pedir('atualizar');
      if (r.ok === false) {
        if (r.reconectar) { setReconectar(true); setP1({ estado: 'erro', texto: 'O banco pede o titular', detalhe: r.frase }); return false; }
        /* 429 (pedido há menos de 1 h) ou falha: segue com o que o banco já tem — a hora é a da última leitura */
        const h = horaDaAtualizacao(item, hoje);
        setP1(r.status === 429 && h ? { estado: 'ok', texto: `Banco atualizado ${h}` }
          : { estado: 'aviso', texto: 'Banco não atualizado', detalhe: `${r.frase} Leio o que o banco já tem.` });
        return true;
      }
      item = lerItemDoBanco(r.corpo.item); setSituacao(item);
    }
    for (let n = 0; n < RELER_NO_MAXIMO && item?.status === 'UPDATING'; n++) {
      setP1({ estado: 'rodando', texto: 'o banco está atualizando…' });
      await new Promise((ok) => setTimeout(ok, RELER_A_CADA_MS));
      if (!vivoRef.current) return false;
      const s2 = await pedir('situacao').catch(() => null);
      if (!s2 || s2.ok === false) break;
      item = lerItemDoBanco(s2.corpo.item); setSituacao(item);
    }
    setP1(item?.status === 'UPDATING'
      ? { estado: 'aviso', texto: 'Banco atualizando', detalhe: 'O banco ainda está atualizando; leio o que ele já tem.' }
      : { estado: 'ok', texto: `Banco atualizado ${horaDaAtualizacao(item, hoje)}`.trim() });
    return true;
  };

  /* passo 2 — lê desde o último dia já importado; monta a prévia de sempre */
  const passo2 = async () => {
    setP2({ estado: 'rodando', texto: 'lendo o banco…' });
    const r = await pedir('buscar');
    if (r.ok === false) { setP2({ estado: 'erro', texto: 'Não li o banco', detalhe: r.frase }); return; }
    const b = lerBuscaDoBanco(r.corpo);
    if (!b) { setP2({ estado: 'erro', texto: 'Não li o banco', detalhe: FRASE_BUSCA_FALHOU }); return; }
    setBusca(b); setUltimoDia(b.ultimoDia);
    if (b.item) setSituacao(b.item);
    const f = fonteDaBusca(b);
    if (f.ok === false) { setP2({ estado: 'erro', texto: 'Não li o banco', detalhe: f.frase }); return; }
    if (f.fonte.movimentos.length === 0) { setP2({ estado: 'ok', texto: 'Nada novo no banco', detalhe: fraseSemMovimento(b) }); return; }
    const falha = await aoFonte(f.fonte, nomeDaBusca(b.hoje), fraseDoCorte(b));
    setP2(falha ? { estado: 'erro', texto: 'Prévia não montada', detalhe: falha } : { estado: 'ok', texto: frasePasso2(b) });
  };

  const trazer = async () => {
    setAberto(true); setRodando(true); setReconectar(false); setBusca(null); setSaldoSistema(null);
    setP1(PASSO_ESPERA); setP2(PASSO_ESPERA);
    try {
      if (await passo1()) await passo2();
    } catch {
      setP2((x) => (x.estado === 'espera' || x.estado === 'rodando' ? { estado: 'erro', texto: 'Não li o banco', detalhe: FRASE_BUSCA_FALHOU } : x));
    } finally { if (vivoRef.current) setRodando(false); }
  };

  /* o saldo do extrato do sistema no dia do banco DEPOIS de gravar (a abertura do mês + o extrato + as novas até o dia) */
  const diaDoSaldo = diaEHoraEmBrasilia(busca?.conta.saldoEm ?? null)?.dia ?? null;
  const novas = previa ? previa.movimentos.filter(entraNaGravacao) : [];
  const chaveNovas = novas.map((m) => `${m.data}|${m.valor}`).join(',');
  useEffect(() => {
    let vivo = true;
    if (!previa || !diaDoSaldo) { setSaldoSistema(null); return () => { vivo = false; }; }
    setSaldoSistema('lendo');
    void (async () => {
      const mes = diaDoSaldo.slice(0, 7);
      const [ab, ex] = await Promise.all([
        supabase.from('financeiro_saldos_bancarios_v2').select('saldo_inicial').eq('conta_bancaria_id', contaId).eq('ano_mes', mes).limit(1),
        supabase.from('extrato_bancario_v2').select('data_movimento, valor').eq('conta_bancaria_id', contaId).is('cancelado_em', null)
          .is('ignorado_em', null).gte('data_movimento', `${mes}-01`).lte('data_movimento', diaDoSaldo).limit(5000),
      ]);
      if (!vivo) return;
      const abertura = !ab.error && ab.data && ab.data.length > 0 && ab.data[0].saldo_inicial != null ? Number(ab.data[0].saldo_inicial) : null;
      const linhas = !ex.error ? (ex.data ?? []).map((x) => ({ data: String(x.data_movimento), valor: Number(x.valor) })) : null;
      setSaldoSistema(linhas === null ? null : saldoDepoisDeGravar(abertura, diaDoSaldo, linhas, novas));
    })();
    return () => { vivo = false; };
  }, [previa !== null, diaDoSaldo, contaId, chaveNovas]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!clienteId) return null;
  const fechar = () => { if (gravando) return; setAberto(false); if (previa) aoCancelar(); };
  /* OF-VERA-ITAU (Gabriel 30/11 08:10: "extrato até 26/11" com os Pix de 30/11 já no Casar) — depois de GRAVAR, a linha relê o último dia do
     extrato no banco: o que ela mostrava era o da LEITURA (antes das linhas novas). */
  const gravar = async () => {
    if (!(await aoGravar())) return;
    setAberto(false);
    const u = await lerUltimoDia();
    if (vivoRef.current) setUltimoDia(u);
  };

  const linha = textoDaLinhaDoBanco(ultimoDia, situacao, hoje);
  const conta = previa ? contagemDaPrevia(previa.movimentos, previa.novosParaSalvar) : null;
  const saldoBanco = busca?.conta.balance ?? null;
  const cmp = saldoBanco !== null && typeof saldoSistema === 'number' ? saldoBancoXSistema(saldoBanco, saldoSistema) : null;
  const linhas = previa ? [...previa.movimentos].sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : Math.abs(b.valor) - Math.abs(a.valor))) : [];
  const p3: Passo = !previa && p2.estado === 'ok' ? { estado: 'ok', texto: 'Nada a gravar' } : { estado: 'espera', texto: 'Conferir e gravar' };

  return (
    <>
      {/* a situação do Open Finance numa linha só, em lugar FIXO (nada se desloca quando ela chega ou muda) */}
      <span className="flex w-[300px] shrink-0 items-center justify-end gap-1.5 text-[10px] tabular-nums text-muted-foreground" data-testid="openfinance-linha"
        title={textoDoProximoSync(situacao) ?? undefined}>
        <span className="h-[7px] w-[7px] shrink-0 rounded-full bg-success" aria-hidden />
        <span className="min-w-0 truncate" data-testid="openfinance-banco-atualizado">{linha}</span>
      </span>
      <Button type="button" size="sm" className={cn(CONTROLE, 'shrink-0 px-3 font-semibold')} data-testid="openfinance-trazer-do-banco"
        disabled={desabilitado || rodando}
        title="Atualiza o banco (se a última leitura tem 1 h ou mais), lê desde o último dia já importado e mostra a prévia conferida. Nada grava sem o Gravar."
        onClick={() => { void trazer(); }}>
        Trazer do banco
      </Button>

      <Dialog open={aberto} onOpenChange={(v) => { if (!v) fechar(); }}>
        <DialogContent className="flex h-[min(560px,90vh)] max-w-[min(760px,95vw)] flex-col gap-0 overflow-hidden p-0 [&>button.absolute]:hidden" data-testid="trazer-do-banco">
          {/* o ✕ do mock no cabeçalho (o fechar padrão do diálogo sai: fonte fora da régua) */}
          <DialogHeader className="flex shrink-0 flex-row items-center gap-2 space-y-0 border-b px-4 py-2.5">
            <DialogTitle className={cn(TITULO_MODAL, 'min-w-0 flex-1 truncate')} title={`Trazer do banco · ${contaNome}`}>Trazer do banco · {contaNome}</DialogTitle>
            <button type="button" className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted disabled:opacity-50"
              aria-label="Fechar" title="Fechar" disabled={gravando} onClick={fechar} data-testid="trazer-fechar"><X className="h-3.5 w-3.5" /></button>
            <DialogDescription className="sr-only">Atualiza o banco, lê desde o último dia já importado e mostra a prévia antes de gravar.</DialogDescription>
          </DialogHeader>

          {/* os três passos, em lugar fixo (a frase de cada um muda dentro dele) */}
          <div className="grid shrink-0 grid-cols-3 gap-2 border-b px-4 py-2" data-testid="trazer-passos">
            <PassoDoModal n={1} p={p1.estado === 'espera' ? { estado: 'espera', texto: 'Banco atualizado' } : p1} testid="trazer-passo-1" />
            <PassoDoModal n={2} p={p2.estado === 'espera' ? { estado: 'espera', texto: 'Lido do banco' } : p2} testid="trazer-passo-2" />
            <PassoDoModal n={3} p={p3} ativo={!!previa} testid="trazer-passo-3" />
          </div>

          {/* a frase inteira do passo 1 (o banco pede o titular, ou não atualizou): numa faixa, quebrando — nunca cortada */}
          {p1.detalhe && (
            <div className="flex shrink-0 items-center gap-2 border-b bg-warning/10 px-4 py-1.5 text-[11px]" data-testid={reconectar ? 'trazer-reconectar' : 'trazer-aviso-banco'}>
              <span className="min-w-0 flex-1 whitespace-normal">{p1.detalhe}</span>
              {reconectar && itemId && (<>
              <Button type="button" variant="outline" size="sm" className={cn(CONTROLE, 'shrink-0')} data-testid="trazer-botao-reconectar"
                onClick={() => { setAberto(false); aoReconectar(itemId); }}>Reconectar</Button>
              </>)}
            </div>
          )}

          {/* os quatro cartões (sempre no lugar; "—" até a prévia chegar) */}
          <div className="grid shrink-0 grid-cols-4 gap-1.5 px-4 py-2" data-testid="trazer-cartoes">
            <Cartao rotulo="Novas" valor={conta ? String(conta.novas) : '—'} cor="verde" testid="trazer-novas" />
            <Cartao rotulo="Já no sistema" valor={conta ? String(conta.jaNoSistema) : '—'} testid="trazer-ja" />
            <Cartao rotulo="Diferentes" valor={conta ? String(conta.diferentes) : '—'} cor={conta && conta.diferentes > 0 ? 'ambar' : undefined} testid="trazer-diferentes" />
            <Cartao rotulo={`Saldo do banco${diaDoSaldo ? ` ${ddmmaaaa(diaDoSaldo).slice(0, 5)}` : ''}`} valor={saldoBanco === null ? '—' : formatMoeda(saldoBanco)} testid="trazer-saldo-banco" />
          </div>

          {/* a prévia: Data · Nome no banco · Valor · Situação; só o corpo rola, o cabeçalho fica preso */}
          <div className="min-h-0 flex-1 overflow-y-auto px-4" data-testid="trazer-tabela">
            <table className="w-full border-separate border-spacing-0" style={{ tableLayout: 'fixed' }}>
              <colgroup><col style={{ width: '84px' }} /><col /><col style={{ width: '116px' }} /><col style={{ width: '196px' }} /></colgroup>
              <thead className="sticky top-0 z-10 bg-primary">
                <tr>
                  <th className={cn(TH_FONTES, 'text-left')}>Data</th><th className={cn(TH_FONTES, 'text-left')}>Nome no banco</th>
                  <th className={cn(TH_FONTES, 'text-right')}>Valor</th><th className={cn(TH_FONTES, 'text-left')}>Situação</th>
                </tr>
              </thead>
              <tbody>
                {linhas.length === 0
                  ? (() => {
                    const vazio = rodando ? 'lendo o banco…' : p2.detalhe ?? (p2.estado === 'ok' ? p2.texto : p2.estado === 'erro' ? 'nada lido' : '—');
                    return <tr><td colSpan={4} className={cn(TD_FONTES_TEXTO, 'text-muted-foreground')} title={vazio} data-testid="trazer-vazio">{vazio}</td></tr>;
                  })()
                  : linhas.map((m, i) => {
                    const s = situacaoNaPrevia(m);
                    return (
                      <tr key={`${m.data}-${i}`} className="border-b" data-testid="trazer-linha" data-situacao={s.tipo}>
                        <td className={cn(TD_FONTES_DATA, 'border-b border-border/60')}>{ddmmaaaa(m.data)}</td>
                        <td className={cn(TD_FONTES_TEXTO, 'border-b border-border/60')} title={m.descricao}>{m.descricao || '—'}</td>
                        <td className={cn(TD_FONTES_NUM, 'border-b border-border/60', m.valor < 0 ? 'text-destructive' : 'text-success')}>{formatMoeda(m.valor)}</td>
                        <td className={cn(TD_FONTES_TEXTO, 'border-b border-border/60')} title={`${s.texto}\n${s.title}`}>
                          <span className={cn('rounded px-1.5 py-px text-[9.5px]',
                            s.tipo === 'nova' ? 'bg-success/15 text-success' : s.tipo === 'ja' ? 'bg-muted text-muted-foreground' : 'bg-warning/15 text-warning')}>
                            {s.texto}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>

          {/* o rodapé: o saldo no sistema depois de gravar × o do banco · Cancelar · Gravar N novas (o erro da gravação, aqui, ao lado) */}
          <div className="flex shrink-0 items-center gap-2 border-t px-4 py-2 text-[11px]" data-testid="trazer-rodape">
            <span className="min-w-0 flex-1 truncate" data-testid="trazer-saldo-depois"
              title={erroDaGravacao ?? 'O extrato do sistema no fim do dia do banco depois de gravar (a abertura do mês + o extrato + as novas até o dia) × o saldo que o banco informou. Só aviso.'}>
              {erroDaGravacao
                ? <span className="text-destructive" role="alert" data-testid="trazer-erro-gravacao">{erroDaGravacao}</span>
                : <>Saldo no sistema após gravar <b className="tabular-nums">{typeof saldoSistema === 'number' ? formatMoeda(saldoSistema) : '—'}</b>
                    {cmp ? (cmp.diverge
                      ? <span className="text-warning"> · diverge do banco em {formatMoeda(cmp.diferenca ?? 0)}</span>
                      : <span className="text-success"> · confere com o banco</span>) : null}</>}
            </span>
            <Button type="button" variant="outline" size="sm" className={cn(CONTROLE, 'shrink-0')} disabled={gravando} onClick={fechar}
              data-testid="trazer-cancelar">Cancelar</Button>
            <Button type="button" size="sm" className={cn(CONTROLE, 'shrink-0 bg-success px-4 font-semibold text-white hover:bg-success/90')}
              disabled={!previa || gravando || previa.novosParaSalvar === 0}
              title={previa && previa.novosParaSalvar === 0 ? MOTIVO_NADA_NOVO : undefined}
              onClick={() => { void gravar(); }} data-testid="trazer-gravar">
              {rotuloDoGravar(previa?.novosParaSalvar ?? 0)}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function PassoDoModal({ n, p, ativo = false, testid }: { n: number; p: Passo; ativo?: boolean; testid: string }) {
  const marca = p.estado === 'ok' ? '✓' : p.estado === 'erro' ? '!' : p.estado === 'aviso' ? '!' : String(n);
  const cor = p.estado === 'ok' && !ativo ? 'bg-success' : p.estado === 'erro' ? 'bg-destructive' : p.estado === 'aviso' ? 'bg-warning'
    : ativo || p.estado === 'rodando' ? 'bg-[#2d5fb8]' : 'bg-muted-foreground/40';
  return (
    <div className={cn('flex h-[30px] min-w-0 items-center gap-1.5 text-[10.5px]', ativo || p.estado === 'rodando' ? 'font-semibold text-foreground' : 'text-muted-foreground')}
      data-testid={testid} data-estado={p.estado} title={p.texto}>
      <span className={cn('flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full text-[10px] text-white', cor)}>{ativo ? String(n) : marca}</span>
      <span className="line-clamp-2 min-w-0 leading-[13px]">{p.texto}</span>
    </div>
  );
}

function Cartao({ rotulo, valor, cor, testid }: { rotulo: string; valor: string; cor?: 'verde' | 'ambar'; testid: string }) {
  return (
    <div className={cn('rounded-md border px-2 py-1', cor === 'verde' ? 'border-success/40 bg-success/5' : cor === 'ambar' ? 'border-warning/40 bg-warning/10' : 'border-border')}
      data-testid={testid}>
      <span className="block text-[10px] text-muted-foreground">{rotulo}</span>
      <b className="block text-[15px] tabular-nums leading-[20px]">{valor}</b>
    </div>
  );
}
