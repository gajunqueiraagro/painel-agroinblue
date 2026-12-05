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
 * CARTAO-FATURA-04 (mock v2 aprovado 01/12 16:00, ui-validar/cartao-fatura-04-mock-v2.html) — a fatura num MODAL GRANDE (95% da janela):
 *  · uma tabela de LINHA ÚNICA (26 px): Data · Descrição da fatura · Parc. · Valor fatura │ Lançamento no sistema · NF · Valor sistema │ Δ ·
 *    Sit. (o ícone; a legenda no ⓘ do cabeçalho) · 1 botão (Ajustar…/Mover…/Lançar…); o que falta fazer primeiro;
 *  · clicar na linha = o DETALHE por cima (Campo · Fatura · Sistema · ✓/≠; "Escolher outro…", "Abrir no modal padrão", "Ajustar para X");
 *  · "Aplicar os N ajustes…" = a lista antes de gravar (lançamento · campo · hoje · fica · por quê) + a prévia do banco; |Δ| > 10% do valor
 *    NUNCA entra (vai como "confira"); grava pelo `fn_fatura_cartao_gravar` (trilha + "Desfazer gravação").
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { TD_REGUA, TD_REGUA_NUM, TD_REGUA_TEXTO, TH_REGUA, TextoReservado } from '@/components/ui/regua-tabela';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { formatarNF } from '@/lib/calculos/formatters';
import type { FaturaLida } from '@/lib/financeiro/cartao/lerFaturaOurocard';
import { usePreviaDaFatura, type EstadoDaPrevia } from '@/hooks/usePreviaDaFatura';
import { useGravarDaFatura, type FaseDoGravar } from '@/hooks/useGravarDaFatura';
import { faturaApiDoBanco, type FaturaApi } from '@/lib/financeiro/cartao/faturaApi';
import { fraseDoDesfazer, itensDoLote, respostaDoGravar } from '@/lib/financeiro/cartao/gravarDaFatura';
import type { LinhaDoGrupo } from '@/lib/financeiro/cartao/gruposDaFatura';
import { parcelaDaDescricao, type LancamentoNoCartao } from '@/lib/financeiro/cartao/linhasDaFatura';
import {
  ICONE, ORDEM_DAS_ACOES, ROTULO_DA_ACAO, acaoDaLinha, camposDoDetalhe, contaQueFecha, contagemDasAcoes, descricaoCurta, duplicataProvavel, emOrdemDeFazer,
  loteDaFatura, outrosCandidatos, pagoNoVencimento, pedidoDaAcao, pedidoDoModal, rodapeDaTabela, totalDoPortador, type AcaoDaLinha, type AjusteDoLote, type LoteDeAjustes,
  type PedidoDoModal, type Situacao,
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
export const FRASE_DO_MODAL = 'clique na linha: o detalhe (fatura × sistema)';

const ROTULO = 'text-[10px]';
const BOTAO = 'h-[22px] whitespace-nowrap rounded border px-2 text-[10px] disabled:cursor-not-allowed disabled:opacity-50';
const CLARO = 'border-[#cfd8e3] bg-white text-[#1E3A5F]';
/** a caixa dos botões da barra: largura FIXA (o rótulo muda com a fase; nada se desloca) */
const LARGURA_BOTOES = 170;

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
/** CARTAO-FATURA-04 (mock v2): toda linha da tabela com a MESMA altura */
const TD26 = 'h-[26px]';
const COR_DO_ICONE: Record<Situacao, string> = {
  ja_lancado: 'text-[#15803d]', ajustar: 'text-[#b45309]', mover: 'text-[#7c3aed]', lancar: 'text-[#1d4ed8]', anulam: 'text-[#64748b]', pagamento: 'text-[#64748b]',
};
const CHIPS_DA_ACAO: ReadonlyArray<AcaoDaLinha | 'todas'> = ['todas', ...ORDEM_DAS_ACOES];
/** os campos da lista "Aplicar" que são TEXTO (nome de conta/cartão), não número nem data */
const CAMPO_DE_TEXTO: ReadonlySet<string> = new Set(['conta', 'status']);
const ROTULO_DO_CAMPO: Record<AjusteDoLote['campo'], string> = { valor: 'Valor', conta: 'Conta', vencimento: 'Vencimento', status: 'Status', pagamento: 'Data de pagamento' };
const LEGENDA_DA_ACAO = 'A ação de cada linha: o quê · de → para (a frase inteira no title). Trocar conta/cartão e mudar vencimento/valor vão no "Aplicar"; marcar pago e lançar abrem o modal padrão já preenchido.';
const COR_DA_ACAO: Record<AcaoDaLinha, string> = { conta: 'text-[#7c3aed]', cartao: 'text-[#7c3aed]', venc: 'text-[#b45309]', valor: 'text-[#b45309]', pago: 'text-[#15803d]', lancar: 'text-[#1d4ed8]', nada: 'text-[#64748b]' };
/* as cores e os nomes do status como no Financeiro */
const COR_DO_STATUS: Record<string, string> = { realizado: '#15803d', conciliado: '#0f766e', previsto: '#64748b', programado: '#1d4ed8', agendado: '#7c3aed' };
const ROTULO_DO_STATUS_FIN: Record<string, string> = { realizado: 'Realizado', conciliado: 'Conciliado', previsto: 'Previsto', programado: 'Programado', agendado: 'Agendado' };
const semParcelaNoFim = (d: string) => d.replace(/\s+\d{1,2}\/\d{1,2}\s*$/, '');
const parcelaDoLancamento = (e: LancamentoNoCartao) => { const q = e.parcela ?? parcelaDaDescricao(e.descricao); return q ? `${q.k}/${q.n}` : ''; };
const LEGENDA = '✓ já lançado · Δ ajustar · ⇄ mover · + lançar · − se anulam · ⇢ pagamento';
const ROTULO_DO_BOTAO: Partial<Record<Situacao, string>> = { ajustar: 'Ajustar…', mover: 'Mover…', lancar: 'Lançar…' };
const FUNDO_FATURA = 'bg-[#fffdf5]'; const FUNDO_SISTEMA = 'bg-[#f6f8fc]';

/** o DETALHE (clicar na linha): Campo · Fatura · Sistema · ✓/≠, os avisos e os 3 gestos */
function DetalheDaLinha({ x, f, nomes, aoFechar, aoAbrirNoModal, aoAjustar, candidatos, aoEscolher }: {
  x: LinhaDoGrupo; f: FaturaLida; nomes: Parameters<typeof camposDoDetalhe>[2]; aoFechar: () => void; aoAbrirNoModal?: () => void;
  aoAjustar?: () => void; candidatos: LancamentoNoCartao[]; aoEscolher?: (e: LancamentoNoCartao) => void;
}) {
  const [escolhendo, setEscolhendo] = useState(false);
  const campos = camposDoDetalhe(x, f, nomes);
  const valor = campos.find((c) => c.campo === 'Valor');
  return (
    <Dialog open onOpenChange={(o) => { if (!o) aoFechar(); }}>
      <DialogContent className="flex max-h-[calc(100dvh-32px)] w-[min(1100px,calc(100vw-32px))] max-w-none flex-col gap-0 overflow-hidden p-0 [&>button.absolute]:right-3 [&>button.absolute]:top-[9px]"
        data-testid="fatura-detalhe">
        <div className="flex h-[34px] flex-none items-center bg-primary pl-3 pr-10 text-primary-foreground">
          <DialogTitle className="min-w-0 truncate text-[12px] font-semibold" title={x.linha.descricao}>{x.linha.descricao}</DialogTitle>
        </div>
        <DialogDescription className="sr-only">A linha da fatura e o lançamento do sistema, campo a campo.</DialogDescription>
        <div className="min-h-0 overflow-auto">
          <table className="w-full table-fixed border-collapse" data-testid="fatura-detalhe-tabela">
            <colgroup><col style={{ width: 130 }} /><col /><col /><col style={{ width: 90 }} /></colgroup>
            <thead className="bg-primary"><tr><th className={TH_REGUA}>Campo</th><th className={TH_REGUA}>Fatura</th><th className={TH_REGUA}>Sistema</th>
              <th className={cn(TH_REGUA, 'text-center')}>✓/≠</th></tr></thead>
            <tbody>
              {campos.map((c) => (
                <tr key={c.campo} className="border-b border-[#edf0f4]" data-testid="fatura-detalhe-campo" data-campo={c.campo} data-marca={c.marca}>
                  <td className={cn(TD_REGUA, TD26, 'text-[#64748b]')}>{c.campo}</td>
                  <td className={cn(TD_REGUA_TEXTO, TD26, FUNDO_FATURA)} title={c.fatura}>{c.fatura}</td>
                  <td className={cn(TD_REGUA_TEXTO, TD26, FUNDO_SISTEMA)} title={c.sistema}>{c.sistema}</td>
                  <td className={cn(TD_REGUA, TD26, 'whitespace-nowrap text-center tabular-nums')}>
                    {c.marca === 'igual' ? <span className="text-[#15803d]">✓</span> : c.marca === 'difere'
                      ? <b className="text-[#b45309]">≠{c.nota ? ` ${c.nota}` : ''}</b> : <span className="text-[#64748b]">—</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {/* os avisos (R2/R4) e o porquê: fora da tabela, quebram (nada de "…") */}
          {(x.avisos?.length ?? 0) > 0 && (
            <p className="px-3 pt-1.5 text-[10px] text-[#b45309]" data-testid="fatura-detalhe-avisos">Aviso: {x.avisos?.join(' · ')}</p>
          )}
          {escolhendo && (
            <div className="px-3 pt-1.5" data-testid="fatura-detalhe-candidatos">
              {candidatos.length === 0 ? <p className="text-[10px] text-[#64748b]">Nenhum outro lançamento com o mesmo valor ou a mesma compra na janela da fatura.</p> : (
                <table className="w-full table-fixed border-collapse">
                  <colgroup><col /><col style={{ width: 180 }} /><col style={{ width: 84 }} /><col style={{ width: 84 }} /><col style={{ width: 70 }} /></colgroup>
                  <thead className="bg-primary"><tr><th className={TH_REGUA}>Lançamento</th><th className={TH_REGUA}>Conta</th><th className={cn(TH_REGUA, 'text-right')}>Venc.</th>
                    <th className={cn(TH_REGUA, 'text-right')}>Valor</th><th className={TH_REGUA} /></tr></thead>
                  <tbody>{candidatos.map((e) => (
                    <tr key={e.id} className="border-b border-[#edf0f4]" data-testid="fatura-candidato">
                      <td className={cn(TD_REGUA_TEXTO, TD26)} title={e.descricao}>{descricaoCurta(e.descricao)}</td>
                      <td className={cn(TD_REGUA_TEXTO, TD26)} title={nomes.nomeDaConta(e.contaId)}>{nomes.nomeDaConta(e.contaId)}</td>
                      <td className={cn(TD_REGUA_NUM, TD26)}>{dma(e.vencimento)}</td>
                      <td className={cn(TD_REGUA_NUM, TD26)}>{reais(e.valorCent)}</td>
                      <td className={cn(TD_REGUA, TD26, 'text-right')}>{aoEscolher && <button type="button" className={cn(BOTAO, CLARO)} onClick={() => aoEscolher(e)}
                        data-testid="fatura-candidato-escolher">Escolher</button>}</td>
                    </tr>))}</tbody>
                </table>
              )}
            </div>
          )}
        </div>
        <div className="flex h-[40px] flex-none items-center gap-1.5 border-t border-[#e2e8f0] px-3">
          <button type="button" className={cn(BOTAO, CLARO)} onClick={() => setEscolhendo((v) => !v)} data-testid="fatura-detalhe-escolher">Escolher outro…</button>
          {aoAbrirNoModal && <button type="button" className={cn(BOTAO, CLARO)} onClick={aoAbrirNoModal} data-testid="fatura-detalhe-modal">Abrir no modal padrão</button>}
          <span className="flex-1" />
          {aoAjustar && <button type="button" className={cn(BOTAO, 'border-primary bg-primary text-primary-foreground')} onClick={aoAjustar}
            data-testid="fatura-detalhe-ajustar">{valor?.marca === 'difere' ? `Ajustar para ${valor.fatura}` : `Ajustar o venc. para ${dma(f.vencimento)}`}</button>}
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** o "Aplicar os N ajustes": a LISTA antes de gravar (lançamento · campo · hoje · fica · por quê), a prévia do banco e o Gravar */
function AplicarAjustes({ lote, linhas, aoFechar, aoGravar }: {
  lote: LoteDeAjustes; linhas: readonly LinhaDoGrupo[]; aoFechar: () => void; aoGravar: (simular: boolean) => Promise<RespostaDoAplicar>;
}) {
  const [fase, setFase] = useState<{ k: 'previa' } | { k: 'pronta'; r: RespostaDoAplicar } | { k: 'gravando' } | { k: 'feito'; r: RespostaDoAplicar }>({ k: 'previa' });
  useEffect(() => { let vivo = true; void aoGravar(true).then((r) => { if (vivo) setFase({ k: 'pronta', r }); }); return () => { vivo = false; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const desc = (ordem: number) => linhas.find((x) => x.linha.ordem === ordem);
  const r = fase.k === 'pronta' || fase.k === 'feito' ? fase.r : null;
  const recusada = (ordem: number) => r?.recusas.get(ordem)?.frase ?? null;
  const podeGravar = fase.k === 'pronta' && r?.ok === true && lote.vao.length > 0;
  return (
    <Dialog open onOpenChange={(o) => { if (!o && fase.k !== 'gravando') aoFechar(); }}>
      <DialogContent className="flex max-h-[calc(100dvh-32px)] w-[min(1000px,calc(100vw-32px))] max-w-none flex-col gap-0 overflow-hidden p-0 [&>button.absolute]:right-3 [&>button.absolute]:top-[9px]"
        data-testid="fatura-aplicar">
        <div className="flex h-[34px] flex-none items-center bg-primary pl-3 pr-10 text-primary-foreground">
          <DialogTitle className="text-[12px] font-semibold">Aplicar os {lote.vao.length} ajustes</DialogTitle>
        </div>
        <DialogDescription className="sr-only">O que muda em cada lançamento, antes de gravar.</DialogDescription>
        <div className="min-h-0 overflow-auto">
          <table className="w-full table-fixed border-collapse" data-testid="fatura-aplicar-tabela">
            <colgroup><col /><col style={{ width: 90 }} /><col style={{ width: 90 }} /><col style={{ width: 90 }} /><col style={{ width: 170 }} /><col style={{ width: 230 }} /></colgroup>
            <thead className="bg-primary"><tr><th className={TH_REGUA}>Lançamento</th><th className={TH_REGUA}>Campo</th><th className={cn(TH_REGUA, 'text-right')}>Hoje</th>
              <th className={cn(TH_REGUA, 'text-right')}>Fica</th><th className={TH_REGUA}>Por quê</th><th className={TH_REGUA}>Banco</th></tr></thead>
            <tbody>{lote.vao.map((a) => {
              const x = desc(a.ordem); const rec = recusada(a.ordem);
              return (
                <tr key={`${a.ordem}-${a.campo}`} className="border-b border-[#edf0f4]" data-testid="fatura-aplicar-linha" data-campo={a.campo}>
                  <td className={cn(TD_REGUA_TEXTO, TD26)} title={x?.existente?.descricao ?? ''}>{descricaoCurta(x?.existente?.descricao ?? '')}</td>
                  <td className={cn(TD_REGUA, TD26)}>{ROTULO_DO_CAMPO[a.campo]}</td>
                  {/* gate 03/12: a CONTA (nome) cortava seco na célula de número — texto vai com "…" e o inteiro no title */}
                  <td className={cn(CAMPO_DE_TEXTO.has(a.campo) ? TD_REGUA_TEXTO : TD_REGUA_NUM, TD26)} title={CAMPO_DE_TEXTO.has(a.campo) ? String(a.hoje ?? '') : undefined}>{a.hoje}</td>
                  <td className={cn(CAMPO_DE_TEXTO.has(a.campo) ? TD_REGUA_TEXTO : TD_REGUA_NUM, TD26, 'font-semibold')} title={CAMPO_DE_TEXTO.has(a.campo) ? String(a.fica ?? '') : undefined}>{a.fica}</td>
                  <td className={cn(TD_REGUA_TEXTO, TD26)} title={a.porque}>{a.porque}</td>
                  <td className={cn(TD_REGUA_TEXTO, TD26, rec ? 'text-destructive' : 'text-[#15803d]')} title={rec ?? ''} data-testid="fatura-aplicar-banco">
                    {fase.k === 'previa' ? 'conferindo…' : rec ?? (fase.k === 'feito' ? 'gravado' : 'ok')}</td>
                </tr>);
            })}</tbody>
          </table>
          {lote.confira.length > 0 && (
            <div className="px-3 pt-1.5 text-[10px]" data-testid="fatura-aplicar-confira">
              <p className="font-semibold text-[#b45309]">Ficam de fora (confira no detalhe da linha):</p>
              {lote.confira.map((c) => <p key={c.ordem} className="text-[#334155]">{desc(c.ordem)?.linha.descricao ?? c.ordem}: {c.porque}</p>)}
            </div>
          )}
          {r?.recusa && <p className="px-3 pt-1.5 text-[10px] text-destructive" role="alert" data-testid="fatura-aplicar-recusa">{r.recusa.frase}</p>}
        </div>
        <div className="flex h-[40px] flex-none items-center gap-1.5 border-t border-[#e2e8f0] px-3">
          <span className="min-w-0 flex-1 text-[10px] text-[#64748b]">{fase.k === 'feito' ? 'Gravado (com trilha; "Desfazer gravação" desfaz).' : 'Cada ajuste grava com trilha; a gravação se desfaz inteira.'}</span>
          <button type="button" className={cn(BOTAO, CLARO)} onClick={aoFechar} disabled={fase.k === 'gravando'} data-testid="fatura-aplicar-voltar">{fase.k === 'feito' ? 'Fechar' : 'Voltar'}</button>
          {fase.k !== 'feito' && <button type="button" className={cn(BOTAO, 'border-primary bg-primary text-primary-foreground')} disabled={!podeGravar}
            title={podeGravar ? undefined : r && !r.ok ? 'o banco recusou uma linha: veja a coluna Banco' : 'conferindo com o banco'}
            onClick={() => { setFase({ k: 'gravando' }); void aoGravar(false).then((x) => setFase({ k: 'feito', r: x })); }}
            data-testid="fatura-aplicar-gravar">{fase.k === 'gravando' ? 'Gravando…' : `Gravar os ${lote.vao.length}`}</button>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
export interface RespostaDoAplicar { ok: boolean; recusa: { frase: string } | null; recusas: Map<number, { frase: string }> }

/** a vista (sem leitura): a bancada e o teste a montam com o estado pronta. CARTAO-FATURA-04: o MODAL GRANDE (95% da janela) */
export function PreviaDaFaturaVista({ estado, aoVoltar, aoTentarDeNovo, clienteId, contaId, fazendas, api = faturaApiDoBanco, nomeDaConta = (id) => id,
  abrirNoModal }: {
  estado: EstadoDaPrevia; aoVoltar: () => void; aoTentarDeNovo: () => void; clienteId: string; contaId: string; fazendas: Fazenda[]; api?: FaturaApi;
  nomeDaConta?: (id: string) => string;
  /** + lançar / ⇄ mover / "Abrir no modal padrão": o pedido ao MODAL PADRÃO (sem ele, nada abre) */
  abrirNoModal?: (p: PedidoDoModal) => void;
}) {
  const pronta = estado.fase === 'pronta' ? estado : null;
  const [chip, setChip] = useState<AcaoDaLinha | 'todas'>('todas');
  const [portador, setPortador] = useState<string | null>(null);
  const [busca, setBusca] = useState('');
  const [aberta, setAberta] = useState<number | null>(null);
  const [aplicando, setAplicando] = useState<number[] | null>(null);
  const classificacoes: ClassificacaoItem[] = useMemo(() => pronta?.classificacoes ?? [], [pronta]);
  const nomeDoPlano = useCallback((id: string) => classificacoes.find((c) => c.id === id)?.subcentro ?? null, [classificacoes]);
  const nomeDaFazenda = useCallback((id: string) => fazendas.find((f) => f.id === id)?.nome ?? null, [fazendas]);
  const g = useGravarDaFatura({ clienteId, contaId, api, aoMudou: aoTentarDeNovo, pronta, escolhas: SEM_ESCOLHAS, fazendaDaConta: semFazendaForcada });
  const todas = useMemo(() => emOrdemDeFazer(pronta?.grupos.linhas ?? []), [pronta]);
  const vencDaFatura = pronta?.fatura.vencimento ?? null;
  /* CARTAO-FATURA-06 (mock v4): a AÇÃO de cada linha em frase, os chips no mesmo vocabulário, o portador (final) e a duplicata */
  const acoes = useMemo(() => new Map(todas.map((x) => [x.linha.ordem, acaoDaLinha(x, contaId, vencDaFatura, nomeDaConta)])), [todas, contaId, vencDaFatura, nomeDaConta]);
  const contagem = useMemo(() => contagemDasAcoes([...acoes.values()]), [acoes]);
  const usados = useMemo(() => new Set(todas.flatMap((x) => (x.existente ? [x.existente.id] : []))), [todas]);
  const duplicatas = useMemo(() => new Map(todas.map((x) => [x.linha.ordem, duplicataProvavel(x, pronta?.existentes ?? [], usados)])), [todas, pronta, usados]);
  const finais = useMemo(() => [...new Set(todas.map((x) => x.linha.finalCartao).filter((f): f is string => !!f))], [todas]);
  const linhas = todas.filter((x) => (chip === 'todas' || acoes.get(x.linha.ordem)?.acao === chip) && (!portador || x.linha.finalCartao === portador)
    && (!busca.trim() || casaNaBusca(`${x.linha.descricao} ${x.existente?.descricao ?? ''}`, busca)));
  const pago = pronta ? pagoNoVencimento(pronta.existentes ?? [], contaId, vencDaFatura) : 0;
  const totalFatura = pronta?.fatura.totalCent ?? null;
  const fecha = pronta ? contaQueFecha(pronta.fatura) : null;
  const vencimento = pronta?.fatura.vencimento ?? null;
  const lote = useMemo(() => loteDaFatura(todas, contaId, vencimento, nomeDaConta), [todas, contaId, vencimento, nomeDaConta]);
  const nVao = new Set([...lote.vao.map((a) => a.ordem), ...lote.soPagar]).size;
  const nomes = { nomeDaConta, nomeDoPlano, nomeDaFazenda, nf: formatarNF };
  const linhaAberta = aberta == null ? null : todas.find((x) => x.linha.ordem === aberta) ?? null;
  /* CARTAO-FATURA-06 (lote 119510 no ar): "Marcar pago" vai no lote — o Aplicar mostra Status e Data de pagamento antes × depois */
  const pagoComoCampos = (ordens: readonly number[]) => ordens.flatMap((o) => {
    const e = todas.find((x) => x.linha.ordem === o)?.existente;
    const status: AjusteDoLote = { ordem: o, lancamentoId: e?.id ?? '', campo: 'status', hoje: e ? ROTULO_DO_STATUS_FIN[e.status] ?? e.status : '', fica: 'Realizado', porque: 'a fatura foi paga' };
    const pagamento: AjusteDoLote = { ordem: o, lancamentoId: e?.id ?? '', campo: 'pagamento', hoje: dma(null), fica: dma(vencimento), porque: 'o vencimento desta fatura' };
    return e ? [status, pagamento] : [];
  });
  const loteDe = (ordens: number[] | null) => {
    const so = ordens ? lote.soPagar.filter((o) => ordens.includes(o)) : lote.soPagar;
    return { vao: [...(ordens ? lote.vao.filter((a) => ordens.includes(a.ordem)) : lote.vao), ...pagoComoCampos(so)], confira: ordens ? [] : lote.confira, soPagar: so };
  };
  const gravarLote = async (ordens: number[] | null, simular: boolean): Promise<RespostaDoAplicar> => {
    if (!pronta) return { ok: false, recusa: { frase: 'a fatura não está lida' }, recusas: new Map() };
    const { itens } = itensDoLote(loteDe(ordens), todas);
    const f = pronta.fatura;
    const r = await api.gravar(clienteId, contaId, { hash: pronta.hash, arquivo: pronta.arquivo, final: f.finalCartao, fechamento: f.fechamento,
      vencimento: f.vencimento, total: f.totalCent == null ? null : f.totalCent / 100, motivo: 'ajustes da fatura (Compras da fatura)' }, itens, simular);
    if (r.ok === false) return { ok: false, recusa: { frase: r.frase }, recusas: new Map() };
    const d = respostaDoGravar(r.dados);
    if (!d) return { ok: false, recusa: { frase: 'Não entendi a resposta do banco. Nada foi gravado.' }, recusas: new Map() };
    if (!simular && d.ok) aoTentarDeNovo();
    return { ok: d.ok, recusa: d.recusa, recusas: d.recusas };
  };

  return (
    <Dialog open onOpenChange={(o) => { if (!o) aoVoltar(); }}>
      <DialogContent className="flex h-[95dvh] w-[95vw] max-w-none flex-col gap-0 overflow-hidden p-0 [&>button.absolute]:right-3 [&>button.absolute]:top-[9px]"
        data-testid="fatura-previa">
        <div className="flex h-[34px] flex-none items-center bg-primary pl-3 pr-10 text-primary-foreground">
          <DialogTitle className="min-w-0 whitespace-nowrap text-[12px] font-semibold" data-testid="fatura-titulo">
            Compras da fatura · {nomeDaConta(contaId)}{pronta?.fatura.finalCartao ? ` final ${pronta.fatura.finalCartao}` : ''}{vencimento ? ` · venc. ${dma(vencimento)}` : ''}
          </DialogTitle>
        </div>
        <DialogDescription className="sr-only">A fatura do cartão linha a linha, com o lançamento do sistema ao lado.</DialogDescription>

        {estado.fase === 'lendo' && <p className="px-3 pt-2 text-[10px] text-muted-foreground" data-testid="fatura-lendo">Lendo a fatura e o que já está no sistema…</p>}
        {estado.fase === 'nao_li' && <p className="px-3 pt-2 text-[10px]" data-testid="fatura-nao-li">{estado.motivo}</p>}
        {estado.fase === 'erro' && (
          <p className="px-3 pt-2 text-[10px] text-destructive" role="alert" data-testid="fatura-erro">{estado.frase}{' '}
            <button type="button" className="text-[#1f5fbf] underline" onClick={aoTentarDeNovo} data-testid="fatura-tentar">Tentar de novo</button></p>
        )}
        {pronta && fecha && (
          <>
            {/* CARTAO-FATURA-06 (mock v4) — a faixa × o SISTEMA em CAMPOS rótulo │ valor (nunca texto e número juntos): o total da fatura × o
                PAGO neste vencimento no sistema (a conta da Conciliação) = a diferença; verde só com diferença zero */}
            <div className="flex h-[22px] flex-none items-center gap-1.5 whitespace-nowrap border-b border-[#e2e8f0] px-3 text-[10.5px] tabular-nums"
              title={`${cabecalhoDaFatura(pronta.fatura)} · A conta do PDF: ${fecha.texto}`} data-testid="fatura-conta-fecha"
              data-fecha={totalFatura == null ? 'sem-total' : totalFatura === pago ? 'sim' : 'nao'}>
              <span className="text-[#64748b]">Vencimento</span><span className="mr-2.5 font-semibold" data-testid="fatura-faixa-venc">{dma(vencimento)}</span>
              <span className="text-[#64748b]">Total da fatura</span><span className="mr-2.5 min-w-[64px] text-right font-semibold" data-testid="fatura-faixa-total">{reais(totalFatura)}</span>
              <span className="text-[#64748b]">Pago neste vencimento no sistema</span><span className="mr-2.5 min-w-[64px] text-right font-semibold" data-testid="fatura-faixa-pago">{reais(pago)}</span>
              <span className="text-[#64748b]">Diferença</span>
              <span className={cn('min-w-[64px] text-right font-semibold', totalFatura != null && totalFatura - pago === 0 ? 'text-[#15803d]' : 'text-destructive')}
                data-testid="fatura-faixa-dif">{totalFatura == null ? '—' : reais(totalFatura - pago)}</span>
            </div>
            {pronta.avisos.length > 0 && <p className="flex-none px-3 pt-1 text-[10px] text-amber-700" data-testid="fatura-avisos">{pronta.avisos.join(' ')}</p>}
            {/* os chips no vocabulário da AÇÃO (contagem com lugar reservado: nada se desloca) e a busca */}
            <div className="flex h-[30px] flex-none items-center gap-1 px-3" data-testid="fatura-grupos">
              {CHIPS_DA_ACAO.map((k) => (
                <button key={k} type="button" onClick={() => setChip(k)} title={`${k === 'todas' ? 'Todas' : ROTULO_DA_ACAO[k]} · ${contagem[k]}`}
                  className={cn('h-[20px] whitespace-nowrap rounded-[10px] border px-2 text-[10px] tabular-nums',
                    k === chip ? 'border-primary bg-primary text-primary-foreground' : 'border-[#c5cdd9] bg-white text-[#0f172a]')}
                  data-testid={`fatura-grupo-${k}`} data-ligado={k === chip ? 'sim' : 'nao'}>
                  {k === 'todas' ? 'Todas' : ROTULO_DA_ACAO[k]} <b><TextoReservado texto={String(contagem[k])} reserva="99" /></b>
                </button>
              ))}
              <span className="flex-1" />
              <Input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar…" aria-label="Buscar na fatura"
                className="h-[22px] w-[200px] flex-none bg-card px-2 text-[10px]" data-testid="fatura-busca" />
            </div>
            {/* o PORTADOR (o final na fatura): filtro + o subtotal do bloco do PDF em campos (uma linha por portador no cadastro) */}
            <div className="flex h-[22px] flex-none items-center gap-1.5 whitespace-nowrap px-3 text-[10px] tabular-nums" data-testid="fatura-portador">
              <span className="text-[#64748b]">Portador</span>
              {[null, ...finais].map((f) => (
                <button key={f ?? 'todos'} type="button" onClick={() => setPortador(f)}
                  className={cn('h-[18px] rounded-[9px] border px-2', portador === f ? 'border-primary bg-primary text-primary-foreground' : 'border-[#c5cdd9] bg-white')}
                  data-testid={`fatura-portador-${f ?? 'todos'}`}>{f ?? 'Todos'}</button>
              ))}
              {portador && <>
                <span className="ml-2 text-[#64748b]">Total do portador na fatura</span>
                <span className="min-w-[64px] text-right font-semibold" data-testid="fatura-portador-total">{reais(totalDoPortador(todas, portador))}</span>
              </>}
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overflow-x-auto px-3" data-testid="fatura-quadro">
              {/* gate 03/12: as 12 colunas fixas somam 900 px — abaixo de ~1126 a Descrição e o Lançamento ficavam com 12 px (corte); a tabela tem
                  largura MÍNIMA e, só na janela estreita, o quadro rola de lado (nada encolhe a ponto de cortar) */}
              <table className="w-full min-w-[1080px] table-fixed border-collapse" data-testid="fatura-tabela">
                <colgroup><col style={{ width: 34 }} /><col style={{ width: 70 }} /><col /><col style={{ width: 30 }} /><col style={{ width: 66 }} />
                  <col /><col style={{ width: 30 }} /><col style={{ width: 72 }} /><col style={{ width: 108 }} /><col style={{ width: 70 }} /><col style={{ width: 70 }} />
                  <col style={{ width: 68 }} /><col style={{ width: 66 }} /><col style={{ width: 216 }} /></colgroup>
                <thead className="sticky top-0 z-[1] bg-primary">
                  <tr><th className={cn(TH_REGUA, 'text-center')}>Final</th><th className={cn(TH_REGUA, 'text-right')}>Data compra</th><th className={TH_REGUA}>Descrição (fatura)</th>
                    <th className={cn(TH_REGUA, 'text-center')}>Parc.</th><th className={cn(TH_REGUA, 'text-right')}>Valor fatura</th>
                    <th className={TH_REGUA}>Lançamento</th><th className={cn(TH_REGUA, 'text-center')}>Parc.</th><th className={cn(TH_REGUA, 'text-right')}>NF</th>
                    <th className={TH_REGUA}>Conta onde está</th><th className={cn(TH_REGUA, 'text-right')}>Comp.</th><th className={cn(TH_REGUA, 'text-right')}>Venc.</th>
                    <th className={TH_REGUA}>Status</th><th className={cn(TH_REGUA, 'text-right')}>Valor sist.</th>
                    <th className={TH_REGUA}><span title={LEGENDA_DA_ACAO} data-testid="fatura-legenda">O que fazer ⓘ</span></th></tr>
                </thead>
                <tbody>
                  {linhas.map((x) => {
                    const e = x.existente; const ac = acoes.get(x.linha.ordem); const dup = duplicatas.get(x.linha.ordem) ?? null;
                    const pedido = abrirNoModal ? pedidoDaAcao(x, contaId, vencimento, ac?.acao ?? 'nada') : null;
                    const onde = e ? (e.contaId === contaId ? 'este cartão' : nomeDaConta(e.contaId)) : '';
                    const sistema = e ? descricaoCurta(semParcelaNoFim(e.descricao)) : x.linha.tipo === 'pagamento' ? 'Transferência' : 'não está no sistema';
                    const kn = e ? parcelaDoLancamento(e) : '';
                    const curta = dup ? `Duplicado: também em ${nomeDaConta(dup.contaId)}` : ac?.curta ?? '';
                    const inteira = dup ? `Duplicado: o mesmo lançamento também está em ${nomeDaConta(dup.contaId)} (${descricaoCurta(dup.descricao)}, ${reais(dup.valorCent)}, ${dup.status}). Juntar: fica o com NF, nesta conta (a função do Juntar vem do LANC-DUPLICATA-01)`
                      : ac?.inteira ?? '';
                    return (
                      <tr key={x.linha.ordem} className="cursor-pointer border-b border-[#edf0f4] hover:bg-[#f5f8fc]" onClick={() => setAberta(x.linha.ordem)}
                        data-testid="fatura-linha" data-acao={ac?.acao} data-duplicado={dup ? 'sim' : 'nao'} data-ordem={x.linha.ordem}>
                        <td className={cn(TD_REGUA, TD26, 'text-center tabular-nums')}>{x.linha.finalCartao ?? ''}</td>
                        <td className={cn(TD_REGUA_NUM, TD26)}>{dma(x.linha.dataCompra)}</td>
                        <td className={cn(TD_REGUA_TEXTO, TD26)} title={x.linha.descricao}>{x.linha.descricao}</td>
                        <td className={cn(TD_REGUA, TD26, 'text-center tabular-nums')}>{x.linha.parcela ? `${x.linha.parcela.k}/${x.linha.parcela.n}` : ''}</td>
                        <td className={cn(TD_REGUA_NUM, TD26, FUNDO_FATURA)}>{reais(x.linha.valorCent)}</td>
                        <td className={cn(TD_REGUA_TEXTO, TD26, FUNDO_SISTEMA, !e && 'text-[#64748b]')} title={e?.descricao ?? sistema} data-testid="fatura-linha-sistema">{sistema}</td>
                        <td className={cn(TD_REGUA, TD26, FUNDO_SISTEMA, 'text-center tabular-nums')}>{kn}</td>
                        <td className={cn(TD_REGUA_NUM, TD26, FUNDO_SISTEMA)} data-testid="fatura-linha-nf">{e?.nf ? formatarNF(e.nf) : ''}</td>
                        <td className={cn(TD_REGUA_TEXTO, TD26, FUNDO_SISTEMA)} title={onde} data-testid="fatura-linha-onde">{onde}</td>
                        <td className={cn(TD_REGUA_NUM, TD26, FUNDO_SISTEMA)}>{e ? dma(e.competencia) : ''}</td>
                        <td className={cn(TD_REGUA_NUM, TD26, FUNDO_SISTEMA, e && vencimento && e.vencimento !== vencimento && 'font-semibold text-[#b45309]')}
                          data-testid="fatura-linha-venc">{e ? dma(e.vencimento) : ''}</td>
                        <td className={cn(TD_REGUA, TD26, FUNDO_SISTEMA)} style={{ color: e ? COR_DO_STATUS[e.status] ?? '#334155' : undefined }} data-testid="fatura-linha-status">
                          {e ? ROTULO_DO_STATUS_FIN[e.status] ?? e.status : ''}</td>
                        <td className={cn(TD_REGUA_NUM, TD26, FUNDO_SISTEMA)}>{e ? reais(e.valorCent) : ''}</td>
                        <td className={cn(TD_REGUA_TEXTO, TD26, 'font-semibold', dup ? 'text-destructive' : COR_DA_ACAO[ac?.acao ?? 'nada'])} title={inteira} data-testid="fatura-linha-acao">
                          {pedido && !dup && ac && ac.acao !== 'nada'
                            ? <button type="button" className="max-w-full truncate text-left hover:underline" onClick={(ev) => { ev.stopPropagation(); abrirNoModal?.(pedido); }}
                                data-testid="fatura-linha-abrir">{curta}</button>
                            : curta}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        <div className="grid h-[40px] flex-none items-center gap-2 border-t border-[#e2e8f0] px-3" style={{ gridTemplateColumns: `minmax(0,1fr) auto` }} data-testid="fatura-barra">
          {pronta && g.fase.k !== 'parado' ? (
            <Barra fase={g.fase} rodape={rodapeDaTabela(todas)} aoVoltar={g.voltar} aoPreverDesfazer={(m) => void g.preverDesfazer(m)} aoDesfazer={() => void g.desfazer()} />
          ) : pronta ? (
            <>
              <span className="min-w-0 truncate text-[10.5px] tabular-nums text-[#0f172a]" title={rodapeDaTabela(todas)} data-testid="fatura-rodape">{rodapeDaTabela(todas)}
                {pronta.gravacao && <> · <span className="text-[#64748b]" data-testid="fatura-gravada">gravada em {dma(pronta.gravacao.feitaEm.slice(0, 10))}</span>{' '}
                  <button type="button" className="text-[#c0392b] hover:underline" onClick={g.abrirDesfazer} data-testid="fatura-desfazer">Desfazer gravação</button></>}
              </span>
              <span className="flex items-center gap-1.5">
                <button type="button" className={cn(BOTAO, CLARO)} onClick={aoVoltar} data-testid="fatura-voltar">Fechar</button>
                <button type="button" className={cn(BOTAO, 'border-primary bg-primary text-primary-foreground')} disabled={nVao === 0}
                  title={nVao === 0 ? 'nenhum ajuste seguro para aplicar em lote' : undefined} onClick={() => setAplicando([])}
                  data-testid="fatura-aplicar-abrir">{`Aplicar os ${nVao} ajustes…`}</button>
              </span>
            </>
          ) : (
            <><span /><button type="button" className={cn(BOTAO, CLARO)} onClick={aoVoltar} data-testid="fatura-voltar">Fechar</button></>
          )}
        </div>
      </DialogContent>
      {pronta && linhaAberta && (
        <DetalheDaLinha x={linhaAberta} f={pronta.fatura} nomes={nomes} aoFechar={() => setAberta(null)}
          candidatos={outrosCandidatos(linhaAberta, pronta.existentes ?? [], contaId, vencimento)}
          aoAbrirNoModal={abrirNoModal && pedidoDoModal(linhaAberta, contaId, vencimento) ? () => {
            const p = pedidoDoModal(linhaAberta, contaId, vencimento); setAberta(null); if (p) abrirNoModal(p);
          } : undefined}
          aoEscolher={abrirNoModal ? (e) => { setAberta(null); abrirNoModal({ k: 'editar', id: e.id, mudar: { conta_bancaria_id: contaId,
            ...(vencimento ? { data_vencimento: vencimento } : {}), valor: Math.abs(linhaAberta.linha.valorCent) / 100 } }); } : undefined}
          aoAjustar={lote.vao.some((a) => a.ordem === linhaAberta.linha.ordem) ? () => { const o = linhaAberta.linha.ordem; setAberta(null); setAplicando([o]); } : undefined} />
      )}
      {pronta && aplicando && (
        <AplicarAjustes lote={loteDe(aplicando.length ? aplicando : null)} linhas={todas} aoFechar={() => setAplicando(null)}
          aoGravar={(simular) => gravarLote(aplicando.length ? aplicando : null, simular)} />
      )}
    </Dialog>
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
