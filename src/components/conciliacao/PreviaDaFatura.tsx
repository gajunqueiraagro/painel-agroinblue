/**
 * CARTAO-FATURA-03 (mock aprovado 30/11, ui-validar/cartao-fatura-03-aprovado.html; Chat 08:46/08:48/17:12) — a fatura do cartão NUMA TABELA
 * SÓ, no lado direito do painel do CARTÃO (os 3 lugares da moldura: cabeçalho · conteúdo · barra):
 *  · o cabeçalho da fatura e A CONTA QUE FECHA (saldo anterior − pagamentos + compras = total ✓/✗) — `situacaoDaFatura.ts`;
 *  · os CHIPS com a contagem (Todas · ✓ já lançado · ⇄ mover · Δ ajustar · + lançar · encargos · pagamento; caixa de altura FIXA) e a busca;
 *  · TODAS as linhas lidas, na régua da casa (`regua-tabela`: cabeçalho 22 · 9,5, linha 19 · 10): Data · Descrição (inteira no title) ·
 *    Parc. · Conta · Fazenda · Valor · Situação (o ícone e a frase no ⓘ). ✓ ⇄ Δ mostram a conta e a fazenda REAIS do lançamento; + a
 *    sugestão do histórico (azul itálico) ou "escolher no modal";
 *  · + lançar / Δ ajustar / ⇄ mover abrem o MODAL PADRÃO (o `LancamentoV2Dialog`) preenchido pela linha — NADA na linha, NADA em lote
 *    (Chat 08:46). Quem grava é o Salvar do modal; salvo, a fatura é relida.
 *  · a gravação viva antiga (CARTAO-FATURA-GRAVAR, lote 118540) continua desfazível ("Desfazer gravação": motivo → prévia → Desfazer).
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { TD_REGUA, TD_REGUA_NUM, TD_REGUA_TEXTO, TH_REGUA, TextoReservado } from '@/components/ui/regua-tabela';
import { Input } from '@/components/ui/input';
import type { FaturaLida } from '@/lib/financeiro/cartao/lerFaturaOurocard';
import { usePreviaDaFatura, type EstadoDaPrevia } from '@/hooks/usePreviaDaFatura';
import { useGravarDaFatura, type FaseDoGravar } from '@/hooks/useGravarDaFatura';
import { faturaApiDoBanco, type FaturaApi } from '@/lib/financeiro/cartao/faturaApi';
import { fraseDoDesfazer } from '@/lib/financeiro/cartao/gravarDaFatura';
import {
  GESTO_DO_MODAL, ICONE, ORDEM_DOS_CHIPS, ROTULO_DO_CHIP, contaDaLinha, contaQueFecha, contagemDosChips, fraseDaLinha, passaNoChip, pedidoDoModal,
  rodapeDaTabela, situacaoDaLinha, type Chip, type PedidoDoModal, type Situacao,
} from '@/lib/financeiro/cartao/situacaoDaFatura';
import type { LinhasDoPdf } from '@/lib/oc/leitura/linhasDoPdf';
import type { ClassificacaoItem } from '@/hooks/useFinanceiroV2';
import { useFinanceiroV2, notificarLancamentosMudaram, type LancamentoV2 } from '@/hooks/useFinanceiroV2';
import { LancamentoV2Dialog } from '@/components/financeiro-v2/LancamentoV2Dialog';
import { casaNaBusca } from '@/lib/texto/busca';
import { useFazenda, type Fazenda } from '@/contexts/FazendaContext';

const reais = (cent: number | null) => (cent == null ? '—' : (cent / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const dma = (iso: string | null) => (iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '—');

export function cabecalhoDaFatura(f: FaturaLida): string {
  return [f.finalCartao ? `final ${f.finalCartao}` : null, `fechou ${dma(f.fechamento)}`, `vence ${dma(f.vencimento)}`, `total R$ ${reais(f.totalCent)}`]
    .filter(Boolean).join(' · ');
}
/** a frase da barra: nada se grava aqui — cada linha grava pelo Salvar do modal padrão */
export const FRASE_DO_MODAL = 'clique na linha: abre o modal padrão (nada grava aqui)';

const ROTULO = 'text-[10px]';
const BOTAO = 'h-[22px] whitespace-nowrap rounded border px-2 text-[10px] disabled:cursor-not-allowed disabled:opacity-50';
const CLARO = 'border-[#cfd8e3] bg-white text-[#1E3A5F]';
/** a caixa dos botões da barra: largura FIXA (o rótulo muda com a fase; nada se desloca) */
const LARGURA_BOTOES = 170;
const COR_DA_SITUACAO: Record<Situacao, string> = {
  ja_lancado: 'text-[#1e8449]', mover: 'text-[#9a6b00]', ajustar: 'text-[#9a6b00]', lancar: 'text-[#1f56b8]', anulam: 'text-[#5A6A80]', pagamento: 'text-[#5A6A80]',
};

/** a barra de baixo: o que falta (idle) ou o Desfazer da gravação antiga */
function Barra({ fase, rodape, aoVoltar, aoPreverDesfazer, aoDesfazer }: {
  fase: FaseDoGravar; rodape: string; aoVoltar: () => void; aoPreverDesfazer: (motivo: string) => void; aoDesfazer: () => void;
}) {
  const [motivo, setMotivo] = useState('');
  let l1 = rodape; let l2 = FRASE_DO_MODAL; let tom2 = 'text-[#6b7a8f]';
  let botoes: JSX.Element | null = null;
  if (fase.k === 'motivo' || fase.k === 'desfazer_conferindo') {
    return (
      <>
        <input value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Motivo para desfazer (obrigatório)"
          className={cn(ROTULO, 'h-[22px] w-full min-w-0 rounded border border-[#cfd8e3] px-2')} data-testid="fatura-motivo-desfazer" />
        <span className="flex justify-end gap-1" style={{ width: LARGURA_BOTOES }}>
          <button type="button" className={cn(BOTAO, CLARO)} onClick={aoVoltar} data-testid="fatura-voltar-gravar">voltar</button>
          <button type="button" className={cn(BOTAO, 'border-[#1f56b8] bg-[#1f56b8] text-white')} disabled={!motivo.trim() || fase.k === 'desfazer_conferindo'}
            title={motivo.trim() ? undefined : 'escreva o motivo'} onClick={() => aoPreverDesfazer(motivo.trim())}
            data-testid="fatura-prever-desfazer">{fase.k === 'desfazer_conferindo' ? 'Conferindo…' : 'Prever desfazer'}</button>
        </span>
      </>
    );
  }
  if (fase.k === 'desfazer_confirmar' || fase.k === 'desfazendo') {
    l1 = fase.k === 'desfazer_confirmar' ? `Desfazer: ${fraseDoDesfazer(fase.resposta)}` : 'Desfazendo…';
    l2 = fase.k === 'desfazer_confirmar' ? `motivo: ${fase.motivo}` : '';
    botoes = (<>
      <button type="button" className={cn(BOTAO, CLARO)} onClick={aoVoltar} disabled={fase.k === 'desfazendo'} data-testid="fatura-voltar-gravar">voltar</button>
      <button type="button" className={cn(BOTAO, 'border-[#c0392b] bg-[#c0392b] text-white')} onClick={aoDesfazer} disabled={fase.k === 'desfazendo'}
        data-testid="fatura-confirmar-desfazer">Desfazer</button>
    </>);
  } else if (fase.k === 'desfeita') {
    l1 = `Desfeita: ${fraseDoDesfazer(fase.resposta)}`; tom2 = 'text-[#1e8449]'; l2 = 'a fatura foi relida';
  } else if (fase.k === 'erro') {
    l2 = fase.frase; tom2 = 'text-destructive';
  }
  return (
    <>
      <span className="min-w-0 leading-[13px]">
        <span className={cn('block truncate text-[#1E3A5F] tabular-nums', ROTULO)} title={l1} data-testid="fatura-rodape">{l1}</span>
        <span className={cn('block truncate', ROTULO, tom2)} title={l2} data-testid="fatura-motivo">{l2}</span>
      </span>
      <span className="flex justify-end gap-1" style={{ width: LARGURA_BOTOES }}>{botoes}</span>
    </>
  );
}

const SEM_ESCOLHAS: ReadonlyMap<number, { planoContaId: string | null; fazendaId: string | null }> = new Map();
const semFazendaForcada = () => null;

/** a vista (sem leitura): a bancada e o teste a montam com o estado pronto */
export function PreviaDaFaturaVista({ estado, aoVoltar, aoTentarDeNovo, clienteId, contaId, fazendas, api = faturaApiDoBanco, nomeDaConta = (id) => id,
  abrirNoModal }: {
  estado: EstadoDaPrevia; aoVoltar: () => void; aoTentarDeNovo: () => void; clienteId: string; contaId: string; fazendas: Fazenda[]; api?: FaturaApi;
  nomeDaConta?: (id: string) => string;
  /** + lançar / Δ ajustar / ⇄ mover: o pedido ao MODAL PADRÃO (sem ele, a linha não abre nada) */
  abrirNoModal?: (p: PedidoDoModal) => void;
}) {
  const pronta = estado.fase === 'pronta' ? estado : null;
  const [chip, setChip] = useState<Chip>('todas');
  const [busca, setBusca] = useState('');
  const classificacoes: ClassificacaoItem[] = useMemo(() => pronta?.classificacoes ?? [], [pronta]);
  const nomeDoPlano = useCallback((id: string) => classificacoes.find((c) => c.id === id)?.subcentro ?? null, [classificacoes]);
  const nomeDaFazenda = useCallback((id: string) => fazendas.find((f) => f.id === id)?.nome ?? null, [fazendas]);
  const g = useGravarDaFatura({ clienteId, contaId, api, aoMudou: aoTentarDeNovo, pronta, escolhas: SEM_ESCOLHAS, fazendaDaConta: semFazendaForcada });
  const todas = useMemo(() => pronta?.grupos.linhas ?? [], [pronta]);
  const contagem = useMemo(() => contagemDosChips(todas), [todas]);
  const linhas = todas.filter((x) => passaNoChip(x, chip) && (!busca.trim() || casaNaBusca(x.linha.descricao, busca)));
  const fecha = pronta ? contaQueFecha(pronta.fatura) : null;
  const ocupado = ['desfazer_conferindo', 'desfazendo'].includes(g.fase.k);
  const vencimento = pronta?.fatura.vencimento ?? null;

  return (
    <>
      <div className="flex min-w-0 items-center justify-between gap-2 border-b border-[#e3e8ef] px-4" data-testid="fatura-previa">
        <span className="min-w-0 truncate whitespace-nowrap text-[12px] font-semibold">Compras da fatura
          {pronta?.gravacao ? (
            <small className={cn('ml-1.5 font-normal text-[#6b7a8f]', ROTULO)} data-testid="fatura-gravada">gravada em {dma(pronta.gravacao.feitaEm.slice(0, 10))} ·{' '}
              <button type="button" className="text-[#c0392b] hover:underline disabled:opacity-50" disabled={ocupado} onClick={g.abrirDesfazer}
                data-testid="fatura-desfazer">Desfazer gravação</button></small>
          ) : <small className={cn('ml-1.5 font-normal text-[#6b7a8f]', ROTULO)}>cada linha pelo modal padrão</small>}</span>
        <button type="button" className={cn('shrink-0 whitespace-nowrap text-[#1f5fbf] hover:underline', ROTULO)} onClick={aoVoltar} data-testid="fatura-voltar">cancelar</button>
      </div>

      <div className="flex min-h-0 min-w-0 flex-col overflow-hidden px-3 pt-1.5 text-[10px]">
        {estado.fase === 'lendo' && <p className="pt-2 text-muted-foreground" data-testid="fatura-lendo">Lendo a fatura e o que já está no sistema…</p>}
        {estado.fase === 'nao_li' && <p className="pt-2" data-testid="fatura-nao-li">{estado.motivo}</p>}
        {estado.fase === 'erro' && (
          <p className="pt-2 text-destructive" role="alert" data-testid="fatura-erro">{estado.frase}{' '}
            <button type="button" className="text-[#1f5fbf] underline" onClick={aoTentarDeNovo} data-testid="fatura-tentar">Tentar de novo</button></p>
        )}
        {pronta && fecha && (
          <>
            <p className={cn('h-[14px] shrink-0 truncate text-[#55657a] tabular-nums', ROTULO)} title={cabecalhoDaFatura(pronta.fatura)}
              data-testid="fatura-cabecalho">{cabecalhoDaFatura(pronta.fatura)}</p>
            {/* A CONTA QUE FECHA (o mock A): DUAS linhas de altura fixa, quebra (fora de tabela nada de "…") */}
            <p className={cn('h-[26px] shrink-0 overflow-hidden leading-[13px] tabular-nums', ROTULO, fecha.fecha === false ? 'text-destructive' : fecha.fecha ? 'text-[#1e8449]' : 'text-[#55657a]')}
              title={`A conta que fecha: ${fecha.texto}`} data-testid="fatura-conta-fecha" data-fecha={fecha.fecha === null ? 'sem-total' : fecha.fecha ? 'sim' : 'nao'}>
              A conta que fecha: {fecha.texto}</p>
            <p className={cn('h-[14px] shrink-0 truncate text-amber-700', ROTULO)} data-testid="fatura-avisos" title={pronta.avisos.join(' ')}>{pronta.avisos[0] ?? ''}</p>
            {/* os chips e a busca: caixa de altura FIXA (2 linhas; a contagem com lugar reservado — nada se desloca ao escolher) */}
            <div className="flex h-[48px] shrink-0 flex-wrap content-start items-center gap-1 pt-0.5" data-testid="fatura-grupos">
              {ORDEM_DOS_CHIPS.map((k) => (
                <button key={k} type="button" onClick={() => setChip(k)} title={`${ROTULO_DO_CHIP[k]} · ${contagem[k]}`}
                  className={cn('h-[20px] whitespace-nowrap rounded-[10px] px-2 text-[10px] font-semibold tabular-nums',
                    k === chip ? 'bg-[#1E3A5F] text-white' : 'bg-[#eceff3] text-[#1E3A5F]')}
                  data-testid={`fatura-grupo-${k}`} data-ligado={k === chip ? 'sim' : 'nao'}>
                  {ROTULO_DO_CHIP[k]} <TextoReservado texto={String(contagem[k])} reserva="99" />
                </button>
              ))}
              <Input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar na fatura…" aria-label="Buscar na fatura"
                className="h-[20px] w-[130px] flex-none bg-card px-1.5 text-[10px]" data-testid="fatura-busca" />
            </div>
            <div className="min-h-0 flex-1 overflow-auto rounded border border-[#e3e8ef] bg-card" data-testid="fatura-quadro">
              <table className="w-full table-fixed border-collapse" data-testid="fatura-tabela">
                <colgroup><col style={{ width: 64 }} /><col /><col style={{ width: 30 }} /><col style={{ width: 92 }} /><col style={{ width: 74 }} />
                  <col style={{ width: 76 }} /><col style={{ width: 74 }} /></colgroup>
                <thead className="sticky top-0 z-[1] bg-primary">
                  <tr><th className={TH_REGUA}>Data</th><th className={TH_REGUA}>Descrição</th><th className={TH_REGUA}>Parc.</th><th className={TH_REGUA}>Conta</th>
                    <th className={TH_REGUA}>Fazenda</th><th className={cn(TH_REGUA, 'text-right')}>Valor</th><th className={TH_REGUA}>Situação</th></tr>
                </thead>
                <tbody>
                  {linhas.map((x) => {
                    const s = situacaoDaLinha(x);
                    const cf = contaDaLinha(x, nomeDoPlano, nomeDaFazenda);
                    const frase = fraseDaLinha(x, vencimento, nomeDaConta);
                    const pedido = abrirNoModal ? pedidoDoModal(x, contaId, vencimento) : null;
                    const abrir = pedido && abrirNoModal ? () => abrirNoModal(pedido) : undefined;
                    const gesto = GESTO_DO_MODAL[s];
                    const desc = [x.linha.descricao, x.linha.finalCartao ? `final ${x.linha.finalCartao}` : null].filter(Boolean).join(' · ');
                    /* a sugestão em AZUL (sem itálico: o itálico cortado sai da caixa — regra do gate), o "sugestão" no title */
                    const tomConta = cf.tom === 'sugestao' ? 'text-[#1f56b8]' : cf.tom === 'falta' ? 'text-destructive' : undefined;
                    const dica = (t: string) => (cf.tom === 'sugestao' && t !== '—' ? `${t} (sugestão do histórico: confirme no modal)` : t);
                    return (
                      <tr key={x.linha.ordem} className={cn('border-b border-[#f0f2f6]', abrir && 'cursor-pointer hover:bg-[#f5f8fc]')} onClick={abrir}
                        data-testid="fatura-linha" data-situacao={s} data-ordem={x.linha.ordem}>
                        <td className={cn(TD_REGUA, 'tabular-nums')}>{dma(x.linha.dataCompra)}</td>
                        <td className={TD_REGUA_TEXTO} title={desc}>{x.linha.descricao}</td>
                        <td className={cn(TD_REGUA, 'tabular-nums')}>{x.linha.parcela ? `${x.linha.parcela.k}/${x.linha.parcela.n}` : '—'}</td>
                        <td className={cn(TD_REGUA_TEXTO, tomConta)} title={dica(cf.conta)} data-testid="fatura-linha-conta">{cf.conta}</td>
                        <td className={cn(TD_REGUA_TEXTO, cf.tom === 'sugestao' && 'text-[#1f56b8]')} title={dica(cf.fazenda)} data-testid="fatura-linha-fazenda">{cf.fazenda}</td>
                        <td className={cn(TD_REGUA_NUM, x.linha.valorCent < 0 ? 'text-[#1e8449]' : 'text-[#c0392b]')}>{reais(x.linha.valorCent)}</td>
                        <td className={cn(TD_REGUA, 'whitespace-nowrap')} data-testid="fatura-linha-faz">
                          <span className="flex items-center gap-1">
                            {gesto && abrir ? (
                              <button type="button" className={cn('h-[16px] w-[58px] rounded border border-current px-0.5 text-[9.5px] font-semibold leading-none', COR_DA_SITUACAO[s])}
                                onClick={(e) => { e.stopPropagation(); abrir(); }} data-testid="fatura-linha-abrir">{gesto}</button>
                            ) : <span className={cn('inline-block w-[58px] text-center font-semibold', COR_DA_SITUACAO[s])} aria-label={s}>{ICONE[s]}</span>}
                            <span className="cursor-help text-[#6b7a8f]" title={frase} aria-label={frase} data-testid="fatura-linha-info">ⓘ</span>
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <div className="grid min-w-0 items-center gap-2 border-t border-[#e3e8ef] px-4" style={{ gridTemplateColumns: `minmax(0,1fr) ${LARGURA_BOTOES}px` }} data-testid="fatura-barra">
        {pronta ? (
          <Barra fase={g.fase} rodape={rodapeDaTabela(todas)} aoVoltar={g.voltar} aoPreverDesfazer={(m) => void g.preverDesfazer(m)} aoDesfazer={() => void g.desfazer()} />
        ) : <><span /><span /></>}
      </div>
    </>
  );
}

/** o MODAL PADRÃO pedido pela linha: o Novo preenchido, ou o lançamento existente com o cartão e o vencimento da fatura. Montado só quando
 *  pedido (os catálogos não carregam à toa); quem grava é o Salvar dele; salvo, a fatura é relida. */
function ModalDaLinha({ pedido, clienteId, aoFechar, aoSalvo }: { pedido: PedidoDoModal; clienteId: string; aoFechar: () => void; aoSalvo: () => void }) {
  const fin = useFinanceiroV2();
  const { fazendas } = useFazenda();
  const [editando, setEditando] = useState<LancamentoV2 | null>(null);
  useEffect(() => {
    void fin.loadContas(); void fin.loadClassificacoes(); void fin.loadFornecedores(); void fin.loadSafras();
  }, [fin.loadContas, fin.loadClassificacoes, fin.loadFornecedores, fin.loadSafras]);
  const idDoPedido = pedido.k === 'editar' ? pedido.id : null;
  useEffect(() => {
    if (pedido.k !== 'editar') return;
    let vivo = true;
    const mudar = pedido.mudar;
    void fin.buscarLancamentoPorId(pedido.id).then((l) => { if (vivo && l) setEditando({ ...l, ...mudar }); });
    return () => { vivo = false; };
  }, [idDoPedido]); // eslint-disable-line react-hooks/exhaustive-deps
  const prontos = fin.contasBancarias.length > 0 && fin.classificacoes.length > 0;
  return (
    <LancamentoV2Dialog open={pedido.k === 'novo' || !!editando} carregando={!prontos} lancamento={pedido.k === 'editar' ? editando : null}
      prefill={pedido.k === 'novo' ? pedido.prefill : undefined} fazendas={fazendas} contas={fin.contasBancarias} classificacoes={fin.classificacoes}
      fornecedores={fin.fornecedores} safras={fin.safras} onCriarFornecedor={fin.criarFornecedor} onClose={aoFechar}
      onSave={async (form, lid) => {
        const ok = lid ? await fin.editarLancamento(lid, form) : await fin.criarLancamento(form);
        if (ok) { notificarLancamentosMudaram(clienteId); aoSalvo(); }
        return ok;
      }} />
  );
}

/** o painel: lê a fatura solta e mostra a vista; a linha abre o modal padrão */
export function PreviaDaFatura(p: {
  clienteId: string; contaId: string; arquivo: File; nomeDaConta: (id: string) => string; aoVoltar: () => void; lerLinhas?: (f: File) => Promise<LinhasDoPdf>;
  api?: FaturaApi;
}) {
  const { estado, tentarDeNovo } = usePreviaDaFatura(p);
  const { fazendas } = useFazenda();
  const [pedido, setPedido] = useState<PedidoDoModal | null>(null);
  return (
    <>
      <PreviaDaFaturaVista estado={estado} aoVoltar={p.aoVoltar} aoTentarDeNovo={tentarDeNovo} clienteId={p.clienteId} contaId={p.contaId}
        fazendas={fazendas} api={p.api} nomeDaConta={p.nomeDaConta} abrirNoModal={setPedido} />
      {pedido && <ModalDaLinha pedido={pedido} clienteId={p.clienteId} aoFechar={() => setPedido(null)}
        aoSalvo={() => { setPedido(null); tentarDeNovo(); }} />}
    </>
  );
}
