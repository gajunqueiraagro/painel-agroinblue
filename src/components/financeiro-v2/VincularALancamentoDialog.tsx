/**
 * CAIXA-VINCULAR-01 (mock aprovado pelo Gabriel 28/11 06:03, `ui-validar/caixa-vincular-01.html`) — "Vincular a um lançamento".
 * O que foi LIDO no arquivo (topo) e PARA ONDE ele vai (a tabela: fornecedor, descrição, vencimento, pago em, valor, Δ valor, situação,
 * conta e o POR QUÊ). "Mais prováveis" no topo, NENHUM escolhido sozinho; "Anexar e mover para Resolvidos" só com um escolhido.
 * O lançamento não muda: só ganha o arquivo (quem grava é o `vincularALancamento` da Caixa). Desfaz pelo Resolvidos.
 * Régua da casa: título 12 px, tabela 10 px / 19 px, cabeçalho 9,5 px / 22 px, botões 11 px / 26 px.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CampoMoeda } from '@/components/ui/campo-moeda';
import { DatePicker } from '@/components/ui/date-picker';
import { Segmentado } from '@/components/ui/segmentado';
import { Ajuda } from '@/components/ui/ajuda';
import { LEGENDA_DOS_MOTIVOS, MotivosEmIcones } from '@/components/shared/MotivosEmIcones';
import { ContaBancariaSelect } from '@/components/shared/ContaBancariaSelect';
import { useContasBancariasLeves } from '@/hooks/useContasBancariasLeves';
import { cn } from '@/lib/utils';
import { formatarNF, formatMoeda } from '@/lib/calculos/formatters';
import { RotuloDoStatus, statusDaLinha } from '@/components/financeiro-v2/TabelaDaLista';
import type { Consulta } from '@/lib/financeiro/nfeConsultas';
import { lancamentosParaVincular } from '@/lib/financeiro/boleto/vincularApi';
import { hojeLocal } from '@/lib/datas/hojeLocal';
import {
  dataBR, filtrarNaTela, filtrosIniciais, ordenarCandidatos, maisPertoDe, motivosDoCandidato, semLeitura, situacaoDe,
  type Candidato, type FiltrosDoVincular, type LancamentoParaVincular, type LidoParaVincular,
} from '@/lib/financeiro/boleto/vincularDaCaixa';

const TH = 'sticky top-0 z-10 h-[22px] bg-primary px-1 text-left text-[9.5px] font-medium text-primary-foreground whitespace-nowrap';
const TD = 'h-[19px] px-1 text-[10px] leading-none whitespace-nowrap overflow-hidden text-ellipsis border-b border-border/40';
const NUM = 'text-right tabular-nums';
/* NF-FORMATO-01: o valor pelo formatador da casa ("R$ 0.000,00"); o nº da NF pelo `formatarNF` */
const valorBR = (v: number | null) => (v == null ? '—' : formatMoeda(v));
/** o CPF/CNPJ na tela: só o meio (LGPD: nunca inteiro) */
export function mascararDocumento(doc: string | null): string {
  const d = (doc ?? '').replace(/\D/g, '');
  if (d.length === 14) return `${d.slice(0, 2)}.${d.slice(2, 5)}.***/${d.slice(8, 12)}-**`;
  if (d.length === 11) return `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**`;
  return '—';
}

export interface ArquivoParaVincular extends LidoParaVincular { arquivo: string;
  /** Chat 10:27: por que o arquivo não foi lido (ex.: "PDF escaneado") — o topo diz e a busca recebe o foco */
  motivoSemLeitura?: string | null }

export function VincularALancamentoDialog({ clienteId, lido, aoFechar, aoEscolher, carregar = lancamentosParaVincular }: {
  clienteId: string;
  lido: ArquivoParaVincular;
  aoFechar: () => void;
  /** anexa e resolve; devolve a frase do erro (null = feito) */
  aoEscolher: (lancamentoId: string) => Promise<string | null>;
  carregar?: typeof lancamentosParaVincular;
}) {
  const [f, setF] = useState<FiltrosDoVincular>(() => filtrosIniciais(lido));
  const [resposta, setResposta] = useState<Consulta<LancamentoParaVincular[]> | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const [gravando, setGravando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const { contas } = useContasBancariasLeves(clienteId);

  /* Chat 10:30: TUDO vai ao banco (período, valor, conta, situação e o TEXTO — busca e fornecedor), no cliente inteiro; o nº do documento
     do arquivo traz o lançamento com o mesmo nº sempre */
  const termo = [f.busca, f.fornecedor].map((x) => x.trim()).filter(Boolean).join(' ').trim();
  useEffect(() => {
    let vivo = true;
    setResposta(null);
    const t = setTimeout(() => {
      void carregar(clienteId, { de: f.de, ate: f.ate, valorDe: f.valorDe, valorAte: f.valorAte, contaId: f.contaId, situacao: f.situacao,
        termo: termo || null, numeroDoc: lido.numeroDoc ?? null }).then((r) => { if (vivo) setResposta(r); });
    }, 300);
    return () => { vivo = false; clearTimeout(t); };
  }, [carregar, clienteId, f.de, f.ate, f.valorDe, f.valorAte, f.contaId, f.situacao, termo, lido.numeroDoc, tentativa]);

  const { maisProvaveis, outros } = useMemo(() => {
    if (!resposta || resposta.ok === false) return { maisProvaveis: [], outros: [] };
    /* o texto já foi ao banco; na tela fica só a situação (o nº do documento casado entra mesmo de outra situação) */
    const o = ordenarCandidatos(lido, resposta.valor.filter((l) => f.situacao === 'todos' || situacaoDe(l.status) === f.situacao
      || (lido.numeroDoc && (l.numeroDocumento ?? '').replace(/\D/g, '').replace(/^0+/, '') === lido.numeroDoc)), termo, hojeLocal());
    return { maisProvaveis: o.maisProvaveis, outros: o.outros };
  }, [resposta, lido, f, termo]);
  /* Chat 11:16 (1): a lista abre rolada até a linha de vencimento mais perto (do documento ou de hoje), destacada */
  const perto = useMemo(() => maisPertoDe(outros, lido.vencimento ?? hojeLocal()), [outros, lido.vencimento]);
  const corpoRef = useRef<HTMLDivElement>(null);
  const rolouPara = useRef<string | null>(null);
  useEffect(() => {
    if (!perto || rolouPara.current === perto) return;
    rolouPara.current = perto;
    const el = corpoRef.current?.querySelector(`[data-id="${perto}"]`);
    if (el && 'scrollIntoView' in el) el.scrollIntoView({ block: 'center' });
  }, [perto]);
  const naoLido = semLeitura(lido);
  const buscaRef = useRef<HTMLInputElement>(null);
  const todos = [...maisProvaveis, ...outros];
  const escolhidoVisivel = escolhido && todos.some((c) => c.id === escolhido) ? escolhido : null;

  const anexar = async () => {
    if (!escolhidoVisivel) return;
    setGravando(true); setErro(null);
    const r = await aoEscolher(escolhidoVisivel);
    setGravando(false);
    if (r) setErro(r); else aoFechar();
  };

  const linha = (c: Candidato) => {
    const marcado = escolhidoVisivel === c.id;
    const pago = situacaoDe(c.status) === 'pago';
    return (
      <tr key={c.id} className={cn('cursor-pointer hover:bg-muted/50', marcado ? 'bg-blue-50' : c.id === perto && 'bg-amber-50')} onClick={() => setEscolhido(c.id)}
        data-perto={c.id === perto || undefined}
        role="radio" aria-checked={marcado} data-testid="vincular-candidato" data-id={c.id}>
        <td className={TD}><span className={cn('inline-block h-[10px] w-[10px] rounded-full border align-middle', marcado ? 'border-[3px] border-primary' : 'border-muted-foreground')} /></td>
        {/* PADRAO-UI §3 (ordem fixa, Chat 30/11 07:37; Faz. 01/12 08:40): Comp. · Venc. · Pgto. · Descrição · Fornecedor · Conta · Faz. · NF · Parc. · Valor · Situação · Δ · Por quê */}
        <td className={cn(TD, 'tabular-nums')}>{dataBR(c.competencia ?? null)}</td>
        <td className={cn(TD, 'tabular-nums')}>{dataBR(c.vencimento)}</td>
        <td className={cn(TD, 'tabular-nums')}>{pago ? dataBR(c.pagamento) : '—'}</td>
        <td className={TD} title={c.descricao ?? undefined}>{c.descricao ?? '—'}</td>
        <td className={TD} title={c.fornecedor ?? undefined}>{c.fornecedor ?? '—'}</td>
        <td className={TD} title={c.conta ?? undefined}>{c.conta ?? '—'}</td>
        <td className={cn(TD, 'text-center font-medium text-muted-foreground')} title={c.fazendaNome ?? undefined} data-testid="vincular-faz">{c.fazendaCodigo ?? '—'}</td>
        <td className={cn(TD, 'tabular-nums', c.porDocumento && 'font-semibold text-emerald-700')} title={c.nf ? `NF ${formatarNF(c.nf)}${c.parcela ? ' (da compra)' : ''}` : 'sem NF'}>{c.nf ? formatarNF(c.nf) : '—'}</td>
        <td className={cn(TD, 'tabular-nums')} title={c.parcela ? `parcela ${c.parcela.k} de ${c.parcela.n} · a compra soma ${valorBR(c.parcela.soma)}` : 'à vista'}>{c.parcela ? `${c.parcela.k}/${c.parcela.n}` : '—'}</td>
        <td className={cn(TD, NUM)}>{valorBR(Math.abs(c.valor))}</td>
        {/* STATUS-COR-UNICA-01 (Chat 01/12 08:38): o status com as CORES do Financeiro — o MESMO rótulo da lista de Lançamentos */}
        <td className={TD} data-testid="vincular-status"><RotuloDoStatus st={statusDaLinha(c.status, c.conciliado === true)} /></td>
        <td className={cn(TD, NUM, c.difValor && Math.abs(c.difValor) > 0.005 ? 'text-amber-700' : '')}>
          {c.difValor == null ? '—' : `${c.difValor > 0.005 ? '+' : ''}${valorBR(c.difValor)}`}
        </td>
        <td className={TD}><MotivosEmIcones motivos={motivosDoCandidato(c, lido)} testid="vincular-porque" /></td>
      </tr>
    );
  };

  return (
    <Dialog open onOpenChange={(v) => { if (!v && !gravando) aoFechar(); }}>
      <DialogContent onOpenAutoFocus={(e) => { if (naoLido) { e.preventDefault(); buscaRef.current?.focus(); } }}
        className="grid h-[min(520px,calc(100vh-16px))] w-[min(1180px,calc(100vw-16px))] max-w-none grid-rows-[30px_44px_56px_1fr_40px] gap-0 overflow-hidden p-0 [&>button:last-child]:hidden"
        data-testid="vincular-a-lancamento">
        <div className="flex items-center justify-between gap-2 bg-primary px-3 text-primary-foreground">
          <DialogTitle className="truncate text-[12px] font-semibold leading-none">Vincular a um lançamento</DialogTitle>
          <Ajuda titulo="Vincular a um lançamento" className="text-primary-foreground"
            oQueE="Anexa este arquivo ao lançamento que você escolher e tira a linha da Caixa (vai para Resolvidos)."
            porQue="O documento fica junto do lançamento certo; os mais prováveis vêm no topo pelo CNPJ, valor e vencimento lidos."
            comoFazer="Escolha UM lançamento na tabela e clique em Anexar. O lançamento não muda. Para voltar, use Desfazer em Resolvidos." />
        </div>
        <DialogDescription className="sr-only">O arquivo lido e os lançamentos para onde ele pode ir.</DialogDescription>
        <div className="grid grid-cols-[minmax(0,1fr)_170px_96px_96px] items-center gap-2 border-b border-border px-3" data-testid="vincular-lido">
          <div className="min-w-0"><div className="text-[9.5px] leading-[12px] text-muted-foreground">Arquivo</div>
            <div className="truncate text-[11px] font-semibold leading-[16px]" title={`${lido.arquivo} · ${lido.nome ?? ''}`}>{lido.arquivo}{lido.nome ? ` · ${lido.nome}` : ''}</div>
            {naoLido && (
              <div className="truncate text-[10px] font-semibold leading-[13px] text-amber-700" data-testid="vincular-nao-lido"
                title={lido.motivoSemLeitura ?? undefined}>
                Não consegui ler este boleto{lido.motivoSemLeitura ? ` (${lido.motivoSemLeitura})` : ''}: digite o valor ou o fornecedor.
              </div>
            )}</div>
          <div><div className="text-[9.5px] leading-[12px] text-muted-foreground">CNPJ do beneficiário</div>
            <div className="text-[10px] font-semibold leading-[16px] tabular-nums">{mascararDocumento(lido.documento)}</div></div>
          <div><div className="text-[9.5px] leading-[12px] text-muted-foreground">Vencimento</div>
            <div className="text-[10px] font-semibold leading-[16px] tabular-nums">{dataBR(lido.vencimento)}</div></div>
          <div><div className="text-[9.5px] leading-[12px] text-muted-foreground">Valor</div>
            <div className="text-[10px] font-semibold leading-[16px] tabular-nums">{valorBR(lido.valor)}</div></div>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_120px_120px] grid-rows-[22px_22px] content-center items-center gap-x-1 gap-y-1 border-b border-border px-3" data-testid="vincular-filtros">
          <Input value={f.busca} onChange={(e) => setF((x) => ({ ...x, busca: e.target.value }))} placeholder="Buscar fornecedor, descrição"
            ref={buscaRef} className="h-[22px] px-1.5 text-[10.5px]" data-testid="vincular-busca" />
          <Input value={f.fornecedor} onChange={(e) => setF((x) => ({ ...x, fornecedor: e.target.value }))} placeholder="Fornecedor"
            className="h-[22px] px-1.5 text-[10.5px]" data-testid="vincular-fornecedor" />
          <CampoMoeda valor={f.valorDe} onChange={(v) => setF((x) => ({ ...x, valorDe: v }))} placeholder="valor de" className="h-[22px] text-[10.5px]" title="valor de" />
          <CampoMoeda valor={f.valorAte} onChange={(v) => setF((x) => ({ ...x, valorAte: v }))} placeholder="até" className="h-[22px] text-[10.5px]" title="valor até" />
          <div className="grid grid-cols-[110px_110px] gap-1">
            <DatePicker value={f.de ?? ''} onChange={(v) => setF((x) => ({ ...x, de: v || null }))} size="compact" placeholder="venc. de" />
            <DatePicker value={f.ate ?? ''} onChange={(v) => setF((x) => ({ ...x, ate: v || null }))} size="compact" placeholder="até" />
          </div>
          <Segmentado valor={f.situacao} onEscolher={(v) => setF((x) => ({ ...x, situacao: v }))} altura={22} fonte={10}
            opcoes={[{ valor: 'todos', rotulo: 'Todos' }, { valor: 'a_pagar', rotulo: 'A pagar' }, { valor: 'pago', rotulo: 'Pagos' }]} />
          <ContaBancariaSelect value={f.contaId} onValueChange={(v) => setF((x) => ({ ...x, contaId: v || null }))} contas={contas} placeholder="Conta: todas"
            size="compact" prependItems={[{ value: '', label: 'Conta: todas' }]} className="col-span-2" />
        </div>
        <div ref={corpoRef} className="min-h-0 overflow-auto px-3 pb-1.5" data-testid="vincular-corpo">
          <table className="w-full min-w-[1040px] table-fixed border-collapse">
            {/* Chat 30/11 07:37 (PADRÃO-UI §3, ordem fixa; Faz. 01/12 08:40): Comp. · Venc. · Pgto. · Descrição · Fornecedor · Conta · Faz. · NF · Parc. · Valor · Situação · Δ · Por quê — NF 64→76 ("000.000.000") */}
            <colgroup><col style={{ width: 22 }} /><col style={{ width: 70 }} /><col style={{ width: 70 }} /><col style={{ width: 70 }} /><col /><col style={{ width: 110 }} />
              <col style={{ width: 84 }} /><col style={{ width: 34 }} /><col style={{ width: 76 }} /><col style={{ width: 38 }} /><col style={{ width: 90 }} /><col style={{ width: 70 }} /><col style={{ width: 104 }} /><col style={{ width: 100 }} /></colgroup>
            <thead><tr>
              <th className={TH} /><th className={TH}>Comp.</th><th className={TH}>Venc.</th><th className={TH}>Pgto.</th><th className={TH}>Descrição</th><th className={TH}>Fornecedor</th>
              <th className={TH}>Conta</th><th className={cn(TH, 'text-center')} title="Fazenda">Faz.</th><th className={TH}>NF</th><th className={TH}>Parc.</th><th className={cn(TH, NUM)}>Valor</th><th className={TH}>Situação</th><th className={cn(TH, NUM)}>Δ valor</th><th className={TH}>Por quê <Ajuda titulo="Por quê (os ícones)" className="ml-0.5 align-middle" oQueE={LEGENDA_DOS_MOTIVOS}
                porQue="Cada ícone é um motivo da linha; a frase inteira aparece ao passar o mouse." comoFazer="Verde bate, âmbar difere: confira os âmbar antes de ligar." /></th>
            </tr></thead>
            <tbody>
              {!resposta && <tr><td colSpan={13} className={cn(TD, 'text-center text-muted-foreground')}>Procurando…</td></tr>}
              {resposta?.ok === false && (
                <tr><td colSpan={13} className={cn(TD, 'text-center text-red-700')} data-testid="vincular-falhou">
                  Não consegui ler os lançamentos ({resposta.motivo}).{' '}
                  <button type="button" className="underline" onClick={() => setTentativa((n) => n + 1)}>Tentar de novo</button>
                </td></tr>
              )}
              {resposta?.ok === true && (
                <>
                  <tr><td colSpan={13} className={cn(TD, 'bg-muted/60 text-[9.5px] font-semibold text-primary')}>
                    Mais prováveis ({maisProvaveis.length})
                    <Ajuda titulo="Mais prováveis" className="ml-1 align-middle"
                      oQueE="Os lançamentos que batem com o arquivo: mesmo fornecedor e valor perto, o nº do documento, ou o valor exato com o fornecedor que você digitou; o vencimento mais perto primeiro."
                      porQue="Para achar rápido o lançamento certo." comoFazer="Clique numa linha e em Continuar: nada é ligado sem o Confirmar." /></td></tr>
                  {maisProvaveis.map(linha)}
                  <tr><td colSpan={13} className={cn(TD, 'bg-muted/60 text-[9.5px] font-semibold text-primary')}>Os outros do filtro ({outros.length})</td></tr>
                  {outros.map(linha)}
                  {todos.length === 0 && <tr><td colSpan={13} className={cn(TD, 'text-center text-muted-foreground')}>Nenhum lançamento no filtro: abra o período ou o valor.</td></tr>}
                </>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center gap-2 border-t border-border px-3">
          <span className={cn('min-w-0 flex-1 truncate text-[10px]', erro ? 'text-red-700' : 'text-muted-foreground')} title={erro ?? undefined} data-testid="vincular-frase">
            {erro ?? 'Escolha o lançamento: a seguir você vê lado a lado o que muda nele (o documento manda) e confirma.'}
          </span>
          <Button type="button" variant="outline" className="h-[26px] px-3 text-[11px]" onClick={aoFechar} disabled={gravando}>Cancelar</Button>
          <Button type="button" className="h-[26px] px-3 text-[11px]" disabled={!escolhidoVisivel || gravando} onClick={() => void anexar()}
            data-testid="vincular-anexar">{gravando ? 'Abrindo…' : 'Continuar'}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
