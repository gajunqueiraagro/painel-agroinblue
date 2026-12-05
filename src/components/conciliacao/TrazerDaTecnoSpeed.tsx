/**
 * OF-TECNOSPEED-F5c — "Trazer do banco" para a conta da TecnoSpeed, no MESMO lugar do da Pluggy (Conciliação › linha do Importar banco), só o
 * admin. O provedor é assíncrono, então o modal tem 3 passos: (1) PEDIR AO BANCO — "Buscar agora" (gasta 1 das 4 buscas do dia; 6 h entre
 * elas; recusada, diz a próxima hora) ou "Ver a última busca" (relê o último protocolo com sucesso: NÃO gasta); (2) ESPERAR O BANCO — relê o
 * resultado a cada 20 s, até 10 min; (3) CONFERIR E GRAVAR — a prévia de sempre (`aoFonte` → `useImportacaoExtrato`), e "Gravar N novas" pela
 * porta de sempre. Nada grava antes. A regra mora em `lib/openfinance/trazerDaTecnoSpeed.ts`; a borda é a `openfinance-tecnospeed`.
 */
import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { TITULO_MODAL } from '@/components/ui/regua-fontes';
import { CLASSE_REGUA } from '@/lib/ui/regua';

/* a RÉGUA DO CPR (F5c, medida a 1168): cabeçalho 9,5 em 22 · texto 10 · data 9 · linha 24 · botão 22 */
const TH = 'h-[22px] px-1 text-[9.5px] font-medium text-primary-foreground';
const TD_TEXTO = 'h-[24px] truncate px-1 text-[10px]';
const TD_DATA = 'h-[24px] whitespace-nowrap px-1 text-[9px] tabular-nums';
const TD_NUM = 'h-[24px] whitespace-nowrap px-1 text-right text-[10px] tabular-nums';
const BTN = 'h-[22px] px-2 text-[10px]';
import { formatMoeda } from '@/lib/calculos/formatters';
import { cn } from '@/lib/utils';
import type { FonteDoExtrato } from '@/lib/financeiro/parser/fonteDoExtrato';
import { ddmmaaaa } from '@/lib/openfinance/extratoDoBanco';
import { contagemDaPrevia, MOTIVO_NADA_NOVO, rotuloDoGravar, situacaoNaPrevia, type MovimentoDaPrevia } from '@/lib/openfinance/trazerDoBanco';
import { bloqueioPelaUltima, fonteDaTecnoSpeed, fraseDaProximaBusca, fraseDaUltimaBusca, fraseDoRecebido, periodoDaBusca, RELER_RESULTADO_MS, RELER_RESULTADO_NO_MAXIMO, SELO_DA_SITUACAO } from '@/lib/openfinance/trazerDaTecnoSpeed';

const hojeEmBrasilia = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
type Ultima = { unique_id: string; criado_em: string; sucesso: boolean | null } | null;

async function borda(corpo: Record<string, unknown>): Promise<{ ok: boolean; frase: string; corpo: Record<string, unknown> }> {
  try {
    const { data, error } = await supabase.functions.invoke('openfinance-tecnospeed', { body: corpo });
    if (error) {
      let frase = 'Não consegui falar com a borda do Open Finance agora.';
      let corpoDaRecusa: Record<string, unknown> = {};
      try { const ctx = Reflect.get(error, 'context'); if (ctx && typeof ctx.json === 'function') { const j = await ctx.json(); if (j && typeof j === 'object') { corpoDaRecusa = j; if (typeof j.frase === 'string') frase = j.frase; } } } catch { /* sem corpo */ }
      return { ok: false, frase, corpo: corpoDaRecusa };
    }
    const c: Record<string, unknown> = data && typeof data === 'object' ? data : {};
    return { ok: c.ok === true, frase: typeof c.frase === 'string' ? c.frase : '', corpo: c };
  } catch { return { ok: false, frase: 'Não consegui falar com a borda do Open Finance agora.', corpo: {} }; }
}

export function TrazerDaTecnoSpeed({ contaId, contaNome, permitidaId, desabilitado, previa, gravando, erroDaGravacao, aoFonte, aoGravar, aoCancelar }: {
  contaId: string; contaNome: string; permitidaId: string; desabilitado: boolean;
  previa: { movimentos: readonly MovimentoDaPrevia[]; novosParaSalvar: number } | null;
  gravando: boolean; erroDaGravacao: string | null;
  aoFonte: (fonte: FonteDoExtrato, nome: string, corte: string) => Promise<string | null>;
  aoGravar: () => Promise<boolean>;
  aoCancelar: () => void;
}) {
  const [aberto, setAberto] = useState(false);
  const [ultima, setUltima] = useState<Ultima>(null);
  const [ultimoDia, setUltimoDia] = useState<string | null>(null);
  const [passo, setPasso] = useState<{ n: 1 | 2 | 3; frase: string; erro?: boolean; recebido?: { repetidas: number } }>({ n: 1, frase: '' });
  /* F5c régua: bloqueado (6 h desde a última com sucesso, ou a recusa da borda com proxima_em) = "Buscar agora" desabilitado + a hora inteira */
  const [bloqueadoAte, setBloqueadoAte] = useState<string | null>(null);
  const [rodando, setRodando] = useState(false);
  const vivo = useRef(true);
  useEffect(() => { vivo.current = true; return () => { vivo.current = false; }; }, []);

  const lerContexto = async () => {
    const [u, p] = await Promise.all([
      supabase.from('extrato_bancario_v2').select('data_movimento').eq('conta_bancaria_id', contaId).is('cancelado_em', null).order('data_movimento', { ascending: false }).limit(1),
      (supabase as any).from('openfinance_protocolos').select('unique_id, criado_em, sucesso').eq('conta_permitida_id', permitidaId).eq('tipo', 'BANK')
        .order('criado_em', { ascending: false }).limit(1),
    ]);
    if (!vivo.current) return;
    setUltimoDia(!u.error && u.data && u.data.length > 0 ? String(u.data[0].data_movimento).slice(0, 10) : null);
    const l = !p.error && Array.isArray(p.data) && p.data.length > 0 ? p.data[0] : null;
    const ul: Ultima = l && typeof l.unique_id === 'string' ? { unique_id: l.unique_id, criado_em: String(l.criado_em), sucesso: typeof l.sucesso === 'boolean' ? l.sucesso : null } : null;
    setUltima(ul);
    setBloqueadoAte(bloqueioPelaUltima(ul, Date.now()));
  };
  useEffect(() => { if (aberto) void lerContexto(); /* eslint-disable-next-line react-hooks/exhaustive-deps -- relê ao abrir */ }, [aberto, contaId, permitidaId]);

  /* (2) esperar o banco: relê o resultado até ficar pronto; pronto = (3) a prévia de sempre */
  const esperar = async (uid: string, periodo: { de: string; ate: string; corte: string | null }) => {
    for (let i = 0; i < RELER_RESULTADO_NO_MAXIMO && vivo.current; i++) {
      const r = await borda({ acao: 'resultado', unique_id: uid });
      if (!vivo.current) return;
      if (!r.ok) { setPasso({ n: 2, frase: r.frase, erro: true }); return; }
      if (r.corpo.pronto === true) {
        const f = fonteDaTecnoSpeed(r.corpo.resposta, { permitidaId, ...periodo, hoje: hojeEmBrasilia() });
        const res = f.resultado;
        if ('frase' in res) { setPasso({ n: 3, frase: res.frase, erro: true }); return; }
        const falha = await aoFonte(res.fonte, `TecnoSpeed · protocolo ${uid}`, periodo.corte ?? periodo.de);
        if (falha) { setPasso({ n: 3, frase: falha, erro: true }); return; }
        setPasso({ n: 3, frase: '', recebido: { repetidas: f.repetidas } });   /* a frase sai na tela da MESMA fonte das contagens (a prévia) */
        return;
      }
      setPasso({ n: 2, frase: `O banco está preparando o extrato… (${Math.round(((i + 1) * RELER_RESULTADO_MS) / 1000)} s)` });
      await new Promise((ok) => setTimeout(ok, RELER_RESULTADO_MS));
    }
    if (vivo.current) setPasso({ n: 2, frase: 'O banco não terminou em 10 minutos. Feche e use "Ver a última busca" mais tarde: não gasta outra busca.', erro: true });
  };

  const buscarAgora = async () => {
    setRodando(true);
    const periodo = periodoDaBusca(ultimoDia, hojeEmBrasilia());
    setPasso({ n: 1, frase: 'Pedindo ao banco…' });
    const r = await borda({ acao: 'buscar', permitida_id: permitidaId, de: periodo.de, ate: periodo.ate });
    if (!r.ok || typeof r.corpo.unique_id !== 'string') {
      const prox = typeof r.corpo.proxima_em === 'string' ? r.corpo.proxima_em : null;
      if (prox) setBloqueadoAte(prox);
      setPasso({ n: 1, frase: fraseDaProximaBusca(prox) ?? r.frase, erro: true }); setRodando(false); return;
    }
    setPasso({ n: 2, frase: 'Busca pedida. O banco está preparando o extrato…' });
    await esperar(r.corpo.unique_id, periodo);
    setRodando(false);
  };
  const verUltima = async () => {
    if (!ultima) return;
    setRodando(true);
    await esperar(ultima.unique_id, periodoDaBusca(ultimoDia, hojeEmBrasilia()));
    setRodando(false);
  };
  const fechar = () => { if (gravando) return; setAberto(false); setPasso({ n: 1, frase: '' }); aoCancelar(); };
  const gravar = async () => { if (await aoGravar()) { setAberto(false); setPasso({ n: 1, frase: '' }); } };

  const conta = previa ? contagemDaPrevia(previa.movimentos, previa.novosParaSalvar) : null;
  const linhas = passo.n === 3 && previa ? previa.movimentos : [];
  const fraseUltima = fraseDaUltimaBusca(ultima);
  const bloqueado = bloqueadoAte !== null && new Date(bloqueadoAte).getTime() > Date.now();
  const fraseDoPasso = passo.recebido && previa ? fraseDoRecebido(previa.movimentos.length, passo.recebido.repetidas)
    : passo.frase || (bloqueado ? fraseDaProximaBusca(bloqueadoAte) : null) || fraseUltima;

  return (
    <>
      <Button type="button" size="sm" className={cn(CLASSE_REGUA.controle, 'shrink-0 px-2')} disabled={desabilitado} onClick={() => setAberto(true)} data-testid="trazer-tecnospeed">Trazer do banco</Button>
      <Dialog open={aberto} onOpenChange={(v) => { if (!v) fechar(); }}>
        {/* F5b/F5c (Chat 04/12 06:25): o modal no PADRÃO da casa — cabeçalho azul 34px e o X ÚNICO (o do Dialog) em BRANCO */}
        <DialogContent className="flex h-[min(520px,90vh)] max-w-[min(720px,95vw)] flex-col gap-0 overflow-hidden p-0 [&>button]:top-2.5 [&>button]:text-primary-foreground focus:outline-none focus-visible:outline-none" data-testid="trazer-tecnospeed-modal">
          <div className="flex h-[34px] shrink-0 items-center bg-primary px-4 pr-10" data-testid="trazer-tecnospeed-cabecalho">
            <DialogTitle className={cn(TITULO_MODAL, 'truncate text-primary-foreground')} title={`Trazer do banco · ${contaNome}`}>Trazer do banco · {contaNome}</DialogTitle>
          </div>
          <DialogDescription className="flex h-[24px] shrink-0 items-center border-b px-4 text-[10px]">Pela TecnoSpeed: até 4 buscas por dia, uma a cada 6 horas. Ver a última busca não gasta.</DialogDescription>
          <div className="flex h-[40px] shrink-0 items-center gap-2 border-b px-4 text-[10px]" data-testid="trazer-tecnospeed-passo">
            <span className="flex-none font-semibold">{passo.n === 1 ? '1 · Pedir ao banco' : passo.n === 2 ? '2 · Esperando o banco' : '3 · Conferir e gravar'}</span>
            <span className={cn('min-w-0 flex-1 truncate', passo.erro ? 'text-destructive' : 'text-muted-foreground')} title={fraseDoPasso || undefined}
              data-testid="trazer-tecnospeed-frase">{fraseDoPasso || (ultimoDia ? `O extrato no sistema vai até ${ddmmaaaa(ultimoDia)}.` : 'Conta sem extrato no sistema: a 1ª busca vai 90 dias para trás.')}</span>
            {passo.n !== 3 && <>
              <Button type="button" variant="outline" size="sm" className={cn(BTN, 'shrink-0')} disabled={rodando || !ultima?.sucesso}
                title={ultima?.sucesso ? 'Relê o último protocolo com sucesso: não gasta uma busca' : 'Ainda não há busca com sucesso nesta conta'}
                onClick={() => void verUltima()} data-testid="trazer-tecnospeed-ultima">Ver a última busca</Button>
              <Button type="button" size="sm" className={cn(BTN, 'shrink-0')} disabled={rodando || bloqueado}
                title={bloqueado ? `${fraseDaProximaBusca(bloqueadoAte)} (a TecnoSpeed permite 4 por dia, uma a cada 6 h). "Ver a última busca" não gasta.` : undefined}
                onClick={() => void buscarAgora()} data-testid="trazer-tecnospeed-buscar">Buscar agora</Button>
            </>}
          </div>
          <div className="grid h-[34px] shrink-0 grid-cols-3 items-center gap-2 border-b px-4 text-[10px] tabular-nums" data-testid="trazer-tecnospeed-contagem">
            <span>Novas: <b>{conta ? conta.novas : '—'}</b></span><span>Já no sistema: <b>{conta ? conta.jaNoSistema : '—'}</b></span><span>Diferentes: <b>{conta ? conta.diferentes : '—'}</b></span>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-4">
            <table className="w-full border-separate border-spacing-0" style={{ tableLayout: 'fixed' }}>
              <colgroup><col style={{ width: '84px' }} /><col /><col style={{ width: '116px' }} /><col style={{ width: '16px' }} /><col style={{ width: '112px' }} /></colgroup>
              <thead className="sticky top-0 z-10 bg-primary"><tr>
                <th className={cn(TH, 'text-left')}>Data</th><th className={cn(TH, 'text-left')}>Nome no banco</th>
                <th className={cn(TH, 'text-right')}>Valor</th><th aria-hidden /><th className={cn(TH, 'text-left')}>Situação</th></tr></thead>
              <tbody>
                {linhas.length === 0
                  ? <tr><td colSpan={5} className={cn(TD_TEXTO, 'text-muted-foreground')} data-testid="trazer-tecnospeed-vazio">{rodando ? 'esperando o banco…' : '—'}</td></tr>
                  : linhas.map((m, i) => {
                    const s = situacaoNaPrevia(m);
                    return (
                      <tr key={`${m.data}-${i}`} data-testid="trazer-tecnospeed-linha" data-situacao={s.tipo}>
                        <td className={cn(TD_DATA, 'border-b border-border/60')}>{ddmmaaaa(m.data)}</td>
                        <td className={cn(TD_TEXTO, 'border-b border-border/60')} title={m.descricao}>{m.descricao || '—'}</td>
                        <td className={cn(TD_NUM, 'border-b border-border/60', m.valor < 0 ? 'text-destructive' : 'text-success')}>{formatMoeda(m.valor)}</td>
                        <td aria-hidden className="border-b border-border/60" />
                        <td className={cn(TD_TEXTO, 'border-b border-border/60')} title={`${s.texto}\n${s.title}`} data-testid="trazer-tecnospeed-situacao">
                          {SELO_DA_SITUACAO[s.tipo]}{s.tipo === 'diferente' && <span className="ml-1 cursor-help text-muted-foreground" aria-label={s.title}>ⓘ</span>}</td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
          <div className="flex h-[40px] shrink-0 items-center gap-2 border-t px-4 text-[10px]">
            <span className="min-w-0 flex-1 truncate text-destructive" role={erroDaGravacao ? 'alert' : undefined} title={erroDaGravacao ?? undefined}>{erroDaGravacao ?? ''}</span>
            <Button type="button" variant="outline" size="sm" className={cn(BTN, 'shrink-0')} disabled={gravando} onClick={fechar}>Cancelar</Button>
            <Button type="button" size="sm" className={cn(BTN, 'shrink-0 bg-success px-4 font-semibold text-white hover:bg-success/90')}
              disabled={!previa || passo.n !== 3 || gravando || previa.novosParaSalvar === 0}
              title={previa && previa.novosParaSalvar === 0 ? MOTIVO_NADA_NOVO : undefined} onClick={() => void gravar()} data-testid="trazer-tecnospeed-gravar">
              {rotuloDoGravar(previa?.novosParaSalvar ?? 0)}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
