/**
 * NOTAS-MANIFESTACAO-90D-01 (mock aprovado 28/11 08:57) — a aba "A manifestar" das Notas da Receita: "Quem responde" + as notas com Ciência,
 * Prazo (autorização + 90) · Faltam · Situação, e o "Registrar decisão" (SÓ REGISTRA — nada vai à Receita). Lê e grava pela `ManifestacaoApi`.
 */
import { useCallback, useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Segmentado } from '@/components/ui/segmentado';
import { Ajuda } from '@/components/ui/ajuda';
import { TD_REGUA, TD_REGUA_NUM, TD_REGUA_TEXTO, TH_REGUA } from '@/components/ui/regua-tabela';
import { cn } from '@/lib/utils';
import type { Consulta } from '@/lib/financeiro/nfeConsultas';
import {
  DIAS_DO_AVISO, ROTULO_DA_DECISAO, ROTULO_DE_QUEM, foraDoPrazo, fraseDaSituacao, manifestacaoDoBanco, pedeManifestacao,
  type Decisao, type ManifestacaoApi, type NotaAManifestar, type QuemResponde,
} from '@/lib/fiscal/manifestacao';

const TH = cn(TH_REGUA, 'sticky top-0 z-10 bg-primary text-left');
const TH_NUM = cn(TH, 'text-right');
const TD = cn(TD_REGUA, 'h-[22px]');
const dataBR = (iso: string | null) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '—');
const valorBR = (v: number | null) => (v == null ? '—' : v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const numeroBR = (n: string) => n.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** a lista da aba: as que pedem manifestação (padrão) ou as fora do prazo */
export function useManifestacao(clienteId: string | null, api: ManifestacaoApi = manifestacaoDoBanco) {
  const [r, setR] = useState<Consulta<{ notas: NotaAManifestar[]; quem: QuemResponde | null }> | null>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!clienteId) return;
    let vivo = true;
    void api.ler(clienteId).then((x) => { if (vivo) setR(x); });
    return () => { vivo = false; };
  }, [api, clienteId, n]);
  const reler = useCallback(() => setN((x) => x + 1), []);
  return { r, reler };
}

export function AManifestar({ clienteId, titularId, api = manifestacaoDoBanco, leitura, foraDoPrazoSo = false }: {
  clienteId: string; titularId: string | null; api?: ManifestacaoApi; foraDoPrazoSo?: boolean;
  /** a leitura de quem hospeda (a aba conta as notas com ela) */
  leitura: ReturnType<typeof useManifestacao>;
}) {
  const { r, reler } = leitura;
  const [aberta, setAberta] = useState<NotaAManifestar | null>(null);
  const [frase, setFrase] = useState<string | null>(null);
  const notas = r?.ok === true ? r.valor.notas.filter((x) => (!titularId || x.titularId === titularId) && (foraDoPrazoSo ? foraDoPrazo(x) : pedeManifestacao(x))) : [];
  const quem = r?.ok === true ? r.valor.quem : null;
  const escolherQuem = async (q: QuemResponde) => {
    const f = await api.gravarQuem(clienteId, q);
    setFrase(f); if (!f) reler();
  };
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-1.5" data-testid="a-manifestar">
      <div className="flex h-[24px] shrink-0 items-center gap-2 text-[10px]">
        <span className="text-muted-foreground">Quem responde:</span>
        <Segmentado<QuemResponde> valor={quem ?? 'contador'} onEscolher={(q) => void escolherQuem(q)} altura={22} fonte={10}
          opcoes={(['contador', 'cliente', 'consultor'] as const).map((v) => ({ valor: v, rotulo: ROTULO_DE_QUEM[v] }))} />
        {!quem && r?.ok === true && <span className="text-amber-700" data-testid="quem-nao-definido">ainda não definido</span>}
        <Ajuda titulo="A manifestar" oQueE="As notas em que a Ciência já foi dada na Receita e falta a decisão final: Confirmada, Desconhecida ou Não realizada."
          porQue={`O prazo é a autorização + 90 dias; em vermelho as que vencem em ${DIAS_DO_AVISO} dias.`}
          comoFazer="Quem responde faz a manifestação na Receita; aqui você só registra a decisão. Feita na Receita, a nota sai sozinha." />
        <span className={cn('min-w-0 flex-1 truncate text-right', frase ? 'text-red-700' : 'text-muted-foreground')} title={frase ?? undefined}>
          {frase ?? 'a decisão daqui só registra — nada vai à Receita'}
        </span>
      </div>
      <div className="min-h-0 flex-1 overflow-auto rounded-md border border-border bg-card" data-testid="quadro-a-manifestar">
        <table className="w-full min-w-[820px] table-fixed border-collapse">
          <colgroup>
            <col style={{ width: 70 }} /><col /><col style={{ width: 96 }} /><col style={{ width: 80 }} /><col style={{ width: 80 }} />
            <col style={{ width: 50 }} /><col style={{ width: 210 }} /><col style={{ width: 118 }} />
          </colgroup>
          <thead><tr className="h-[22px]">
            <th className={TH}>NF</th><th className={TH}>Emitente</th><th className={TH_NUM}>Valor</th><th className={TH}>Autorizada</th>
            <th className={TH}>Prazo</th><th className={TH_NUM}>Faltam</th><th className={TH}>Situação</th><th className={cn(TH, 'text-right')}>Ação</th>
          </tr></thead>
          <tbody>
            {!r && <tr><td colSpan={8} className={cn(TD, 'text-center text-muted-foreground')}>Carregando…</td></tr>}
            {r?.ok === false && <tr><td colSpan={8} className={cn(TD, 'text-center text-red-700')}>Não consegui ler as notas ({r.motivo}).</td></tr>}
            {r?.ok === true && notas.length === 0 && (
              <tr><td colSpan={8} className={cn(TD, 'text-center text-muted-foreground')}>{foraDoPrazoSo ? 'Nenhuma nota fora do prazo.' : 'Nada a manifestar.'}</td></tr>
            )}
            {notas.map((x) => {
              const urgente = x.faltam != null && x.faltam <= DIAS_DO_AVISO;
              return (
                <tr key={x.chave} className="h-[22px]" data-testid="manifestar-linha">
                  <td className={cn(TD, 'tabular-nums')}>{numeroBR(x.numero)}</td>
                  <td className={TD_REGUA_TEXTO} title={x.emitente ?? undefined}>{x.emitente ?? '—'}</td>
                  <td className={TD_REGUA_NUM}>{valorBR(x.valor)}</td>
                  <td className={cn(TD, 'tabular-nums')}>{dataBR(x.emissao)}</td>
                  <td className={cn(TD, 'tabular-nums')}>{dataBR(x.prazo)}</td>
                  <td className={cn(TD_REGUA_NUM, urgente && 'font-semibold text-red-700')}>{x.faltam == null ? '—' : `${x.faltam} d`}</td>
                  <td className={cn(TD_REGUA_TEXTO, x.situacao === 'decidida_no_sistema' && 'text-amber-700', x.situacao === 'feita_na_receita' && 'text-emerald-700')}
                    title={x.observacao ? `${fraseDaSituacao(x)} · ${x.observacao}` : fraseDaSituacao(x)}>{fraseDaSituacao(x)}</td>
                  <td className={cn(TD, 'text-right')}>
                    <button type="button" className="h-[18px] rounded-[3px] border border-border bg-card px-1.5 text-[10px] hover:bg-muted"
                      onClick={() => setAberta(x)} data-testid="manifestar-registrar">{x.situacao === 'sem_decisao' ? 'Registrar decisão' : 'Ver'}</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {aberta && <RegistrarDecisaoDialog nota={aberta} aoFechar={() => setAberta(null)}
        aoRegistrar={(d, o) => api.registrar(clienteId, aberta.chave, d, o)} aoDesfazer={(m) => api.desfazer(clienteId, aberta.chave, m)}
        aoGravou={() => { setAberta(null); reler(); }} />}
    </div>
  );
}

function RegistrarDecisaoDialog({ nota, aoFechar, aoRegistrar, aoDesfazer, aoGravou }: {
  nota: NotaAManifestar; aoFechar: () => void; aoGravou: () => void;
  aoRegistrar: (d: Decisao, observacao: string | null) => Promise<string | null>; aoDesfazer: (motivo: string) => Promise<string | null>;
}) {
  const [decisao, setDecisao] = useState<Decisao | null>(nota.decisao);
  const [obs, setObs] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [gravando, setGravando] = useState(false);
  const decidida = nota.situacao === 'decidida_no_sistema';
  const agir = async (f: () => Promise<string | null>) => {
    setGravando(true); setErro(null);
    const e = await f();
    setGravando(false);
    if (e) setErro(e); else aoGravou();
  };
  return (
    <Dialog open onOpenChange={(v) => { if (!v && !gravando) aoFechar(); }}>
      <DialogContent className="w-[min(460px,calc(100vw-24px))] max-w-none gap-0 overflow-hidden p-0 [&>button:last-child]:hidden" data-testid="registrar-decisao">
        <div className="flex h-[30px] items-center bg-primary px-3">
          <DialogTitle className="truncate text-[12px] font-semibold leading-none text-primary-foreground">Registrar a decisão · NF {numeroBR(nota.numero)}</DialogTitle>
        </div>
        <DialogDescription className="sr-only">Só registra no sistema: nada vai à Receita.</DialogDescription>
        <table className="mx-3 mt-2.5 w-[calc(100%-24px)] table-fixed border-collapse text-[10.5px] leading-[18px]">
          <colgroup><col style={{ width: 92 }} /><col /></colgroup>
          <tbody>
            <tr><td className="text-muted-foreground">Emitente</td><td className="truncate" title={nota.emitente ?? undefined}>{nota.emitente ?? '—'}</td></tr>
            <tr><td className="text-muted-foreground">Valor · prazo</td><td className="tabular-nums">{valorBR(nota.valor)} · até {dataBR(nota.prazo)}{nota.faltam != null ? ` (${nota.faltam} d)` : ''}</td></tr>
          </tbody>
        </table>
        <div className="flex items-center gap-2 px-3 pt-2">
          <span className="w-[80px] text-[10.5px] text-muted-foreground">Decisão</span>
          {/* nada escolhido sozinho: sem decisão registrada, nenhuma opção vem marcada */}
          <Segmentado<Decisao | 'nenhuma'> valor={decisao ?? 'nenhuma'} onEscolher={(v) => setDecisao(v === 'nenhuma' ? null : v)} altura={22} fonte={10}
            opcoes={(['confirmada', 'desconhecida', 'nao_realizada'] as const).map((v) => ({ valor: v, rotulo: ROTULO_DA_DECISAO[v] }))} />
        </div>
        <div className="px-3 pt-2">
          <Input value={obs} onChange={(e) => setObs(e.target.value)} name="observacao-da-decisao" placeholder={decidida ? 'Motivo para desfazer' : 'Observação opcional (ex.: contador avisado por e-mail)'}
            className="h-[24px] px-1.5 text-[10.5px]" data-testid="decisao-observacao" />
        </div>
        <div className="flex items-center gap-1.5 px-3 py-2.5">
          <span className={cn('min-w-0 flex-1 truncate text-[10px]', erro ? 'text-red-700' : 'text-muted-foreground')} title={erro ?? undefined}>
            {erro ?? 'Só registra no sistema: a manifestação é feita na Receita por quem responde.'}
          </span>
          <Button type="button" variant="outline" className="h-[26px] px-3 text-[11px]" onClick={aoFechar} disabled={gravando}>Cancelar</Button>
          {decidida ? (
            <Button type="button" variant="outline" className="h-[26px] px-3 text-[11px]" disabled={gravando || !obs.trim()}
              onClick={() => void agir(() => aoDesfazer(obs.trim()))} data-testid="decisao-desfazer">Desfazer</Button>
          ) : (
            <Button type="button" className="h-[26px] px-3 text-[11px]" disabled={gravando || !decisao}
              onClick={() => decisao && void agir(() => aoRegistrar(decisao, obs.trim() || null))} data-testid="decisao-registrar">Registrar</Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
