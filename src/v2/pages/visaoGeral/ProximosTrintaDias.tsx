/**
 * VISAO-GERAL-3-BLOCOS-01 — o 3º bloco do dono/gestor: "Próximos 30 dias".
 * VG-AJUSTES-02 item 3 (mock v3 aprovado, Gabriel 04/12 10:07; D1–D4):
 *   - sem "prontos (verde)/faltando (âmbar)" (controle interno; o cliente não precisa);
 *   - a FAIXA: Caixa hoje · A receber · A pagar · Saldo projetado (D1, a regra da CPR); cada um com a linha do vencido embaixo;
 *   - as LISTAS de tamanho FIXO (D3: 3 maiores vencidos em aberto · 5 maiores a pagar · 3 maiores a receber; linha que falta fica vazia, a
 *     altura não muda), cada linha abre o lançamento no modal padrão; "e mais N" e o rodapé levam à Contas a pagar e receber;
 *   - os vencidos JÁ PAGOS (o caso do banco: extrato · cartão · pago direto · duplicado) numa linha cinza que leva ao "Resolver vencidos" —
 *     nunca listados como dívida (o Coimma que o BRDE pagou direto, Chat 10:05);
 *   - REGRA SOBERANA DE COR (Gabriel 10:06/10:28): o VALOR pela natureza — saída vermelha, entrada verde, totais idem; o "vencido" SÓ na DATA
 *     (vencimento antes de hoje = data vermelha). Nunca a cor do valor para dizer vencido;
 *   - LARGO (≥ 560 px) mostra Fornecedor · Descrição · Conta; ESTREITO (o bloco de 1/3 da linha) só Fornecedor, o resto no `title`.
 * Sem dado (`dados` nulo): todo número diz "—" com o porquê no `title` — nunca zero.
 */
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { DESCONTA_JA_PAGOS, QUANTOS, SELO_EXPLICADO, type DadosProximos30, type LinhaP30 } from './leitorProximos30';

export type { DadosProximos30 } from './leitorProximos30';

export const PORQUE_SEM_PROXIMOS_30 = 'não consegui ler as contas dos próximos 30 dias agora (a mesma leitura da Contas a pagar e receber)';
export const PORQUE_SEM_CAIXA_NA_FAZENDA = 'o caixa é do cliente inteiro (a Contas a pagar e receber não tem caixa por fazenda): veja no Global';
export const LARGURA_LARGA = 560;

const ROTULO_DO_CASO: Record<string, string> = { extrato: 'extrato', cartao: 'cartão', pago_direto: 'pago direto pelo financiamento', duplicado: 'duplicado' };

const inteiro = (v: number) => Math.round(Math.abs(v)).toLocaleString('pt-BR');
/** o valor com o sinal da NATUREZA: saída "−", entrada "+"; nulo = "—". PURA. */
export const fmtNatureza = (v: number | null | undefined, entrada: boolean): string => (v == null || !Number.isFinite(v) ? '—' : `${entrada ? '+' : '−'}${inteiro(v)}`);
/** o saldo (pode ser negativo): "−1.234" / "1.234"; nulo = "—". PURA. */
export const fmtSaldo = (v: number | null | undefined): string => (v == null || !Number.isFinite(v) ? '—' : `${v < 0 ? '−' : ''}${inteiro(v)}`);
/** 'aaaa-mm-dd' → 'dd/mm/aaaa'. PURA. */
export const dma = (iso: string | null | undefined): string => (iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '—');
/** a cor do VALOR é a da natureza (saída vermelha, entrada verde) — nunca diz vencido. PURA. */
export const corDoValor = (entrada: boolean) => (entrada ? 'text-emerald-600' : 'text-red-600');
/** o vencido aparece SÓ na data: vencimento antes de hoje = data vermelha. PURA. */
export const corDaData = (vencimento: string, hoje: string) => (vencimento && vencimento < hoje ? 'text-red-600' : '');

function useLargura<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [largura, setLargura] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const medir = () => setLargura(el.getBoundingClientRect().width);
    medir();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, largura };
}

function Numero({ rotulo, valor, nota, cor, porque, testid }: { rotulo: string; valor: string; nota: string; cor?: string; porque?: string; testid: string }) {
  return (
    <div className="min-w-0 px-2 py-1" title={porque} data-testid={testid}>
      <div className="truncate whitespace-nowrap text-[9.5px] text-muted-foreground" title={rotulo}>{rotulo}</div>
      <div className={cn('whitespace-nowrap text-[14px] font-semibold leading-[18px] tabular-nums', cor)} data-testid={`${testid}-valor`}>{valor}</div>
      <div className="truncate whitespace-nowrap text-[9px] text-muted-foreground" title={nota}>{nota || ' '}</div>
    </div>
  );
}

export function LinhasProximos30({ dados, hoje, onAbrir, onIrCpr }: {
  dados: DadosProximos30 | null; hoje: string;
  /** abre o lançamento no modal padrão */
  onAbrir?: (id: string) => void;
  /** leva à Contas a pagar e receber (onde mora o "Resolver vencidos") */
  onIrCpr?: () => void;
}) {
  const { ref, largura } = useLargura<HTMLDivElement>();
  const largo = largura >= LARGURA_LARGA;
  const porque = dados ? undefined : PORQUE_SEM_PROXIMOS_30;
  const colunas = largo ? 5 : 3;
  const semCaixa = !!dados && dados.caixaHoje == null;

  const linha = (l: LinhaP30 | undefined, i: number, grupo: string) => {
    if (!l) return <tr key={`${grupo}-vazia-${i}`} className="h-[20px]" aria-hidden><td colSpan={colunas} /></tr>;
    const tudo = [dma(l.vencimento), l.fornecedor ?? 'sem fornecedor', l.selo ? (SELO_EXPLICADO[l.selo] ?? l.selo) : null, l.descricao, l.conta ?? 'sem conta', fmtNatureza(l.valor, l.entrada)].filter(Boolean).join(' · ');
    return (
      <tr key={l.id} className="h-[20px] cursor-pointer border-t border-border/50 hover:bg-muted/40" onClick={() => onAbrir?.(l.id)} title={tudo}
        data-testid={`vg-p30-linha-${grupo}`}>
        <td className={cn('whitespace-nowrap px-1 text-[9px] tabular-nums', corDaData(l.vencimento, hoje))} data-testid="vg-p30-data">{dma(l.vencimento)}</td>
        <td className="px-1">
          {/* o nome cede ("…" com ele inteiro no title); o selo fica inteiro ao lado, fora do corte */}
          <div className="flex min-w-0 items-center">
            <span className="min-w-0 truncate whitespace-nowrap" title={l.fornecedor ?? 'sem fornecedor'}>{l.fornecedor ?? 'sem fornecedor'}</span>
            {l.selo && <span className="ml-1 flex-none whitespace-nowrap rounded bg-slate-200 px-1 text-[9px] text-slate-700" title={SELO_EXPLICADO[l.selo] ?? l.selo}
              data-testid="vg-p30-selo">{l.selo}</span>}
          </div>
        </td>
        {largo && <td className="truncate whitespace-nowrap px-1" title={l.descricao ?? ''}>{l.descricao ?? ''}</td>}
        {largo && <td className={cn('truncate whitespace-nowrap px-1', !l.conta && 'text-muted-foreground')} title={l.conta ?? 'sem conta'}>{l.conta ?? 'sem conta'}</td>}
        <td className={cn('whitespace-nowrap px-1 text-right tabular-nums', corDoValor(l.entrada))} data-testid="vg-p30-valor">{fmtNatureza(l.valor, l.entrada)}</td>
      </tr>
    );
  };
  const cabecaDoGrupo = (texto: string, valor: string, entrada: boolean, testid: string) => (
    <tr className="h-[20px] border-t border-border/50 bg-muted/30 font-semibold" data-testid={testid}>
      <td colSpan={colunas - 1} className="truncate whitespace-nowrap px-1" title={texto}>{texto}</td>
      <td className={cn('whitespace-nowrap px-1 text-right tabular-nums', corDoValor(entrada))}>{valor}</td>
    </tr>
  );
  const mais = (n: number, texto: string, testid: string) => (
    <tr className="h-[20px] border-t border-border/50" data-testid={testid}>
      <td colSpan={colunas} className="truncate whitespace-nowrap px-1 text-[9.5px]">
        {n > 0 ? <button type="button" className="text-primary hover:underline" onClick={onIrCpr}>{texto} ›</button> : ' '}
      </td>
    </tr>
  );
  const fixo = <T,>(l: readonly T[], n: number): (T | undefined)[] => Array.from({ length: n }, (_, i) => l[i]);

  const jp = dados?.jaPagos;
  const casosJp = jp ? Object.entries(jp.porCaso).map(([c, n]) => `${ROTULO_DO_CASO[c] ?? c} ${n}`).join(' · ') : '';
  /* régua 04/12 15:08: o rótulo nunca corta — na linha só o CURTO ("Já pagos sem baixa · N"), os casos no title */
  const fraseJp = jp ? `Já pagos sem baixa · ${jp.n}` : '';
  const detalheJp = jp ? `Já pagos, falta a baixa · ${jp.n}${casosJp ? ` (${casosJp})` : ''}` : '';
  const porqueJp = DESCONTA_JA_PAGOS ? 'não contam no saldo projetado' : 'contam no saldo projetado (a regra da Contas a pagar e receber) até a baixa';

  return (
    <div ref={ref} className="col-span-2 -mt-1 text-[10px]" data-testid="vg-proximos-30-linhas">
      <div className={cn('grid border-b border-border/60', largo ? 'grid-cols-4' : 'grid-cols-2')} data-testid="vg-p30-faixa">
        <Numero rotulo="Caixa hoje" valor={fmtSaldo(dados?.caixaHoje)} porque={semCaixa ? PORQUE_SEM_CAIXA_NA_FAZENDA : porque}
          nota={dados?.conciliadoAte ? `conciliado até ${dma(dados.conciliadoAte)}` : ''} testid="vg-p30-caixa" />
        <Numero rotulo={dados ? `A receber · ${dados.aReceber.n}` : 'A receber'} valor={fmtNatureza(dados?.aReceber.valor, true)} cor={corDoValor(true)} porque={porque}
          nota={dados && dados.vencidoReceber.n > 0 ? `${fmtNatureza(dados.vencidoReceber.valor, true)} vencido (${dados.vencidoReceber.n})` : ''} testid="vg-p30-a-receber" />
        <Numero rotulo={dados ? `A pagar · ${dados.aPagar.n}` : 'A pagar'} valor={fmtNatureza(dados?.aPagar.valor, false)} cor={corDoValor(false)} porque={porque}
          nota={dados && dados.vencidoPagar.n > 0 ? `${fmtNatureza(dados.vencidoPagar.valor, false)} vencido (${dados.vencidoPagar.n})` : ''} testid="vg-p30-a-pagar" />
        <Numero rotulo={dados ? `Saldo em ${dma(dados.janela.ate).slice(0, 5)}` : 'Saldo projetado'} valor={fmtSaldo(dados?.saldoProjetado)}
          cor={dados?.saldoProjetado == null ? undefined : dados.saldoProjetado < 0 ? 'text-red-600' : 'text-emerald-600'}
          porque={semCaixa ? PORQUE_SEM_CAIXA_NA_FAZENDA : porque ?? 'caixa de hoje + a receber − a pagar, com os vencidos (a regra da Contas a pagar e receber)'}
          nota={dados ? 'vencidos inclusive' : ''} testid="vg-p30-saldo" />
      </div>
      <table className="w-full table-fixed border-collapse" data-testid="vg-p30-tabela">
        <colgroup>
          <col style={{ width: 64 }} /><col />{largo && <col />}{largo && <col style={{ width: 96 }} />}<col style={{ width: 78 }} />
        </colgroup>
        <tbody>
          {cabecaDoGrupo(dados ? `Vencidos a pagar · ${dados.vencidoPagar.n} em aberto` : 'Vencidos a pagar', fmtNatureza(dados?.vencidoPagar.valor, false), false, 'vg-p30-grupo-vencidos')}
          {fixo(dados?.maioresVencidos ?? [], QUANTOS.vencidos).map((l, i) => linha(l, i, 'vencido'))}
          {mais(Math.max(0, (dados?.vencidoPagar.n ?? 0) - QUANTOS.vencidos), `e mais ${Math.max(0, (dados?.vencidoPagar.n ?? 0) - QUANTOS.vencidos)} em aberto`, 'vg-p30-mais-vencidos')}
          <tr className="h-[20px] border-t border-border/50 text-muted-foreground" data-testid="vg-p30-ja-pagos">
            <td colSpan={colunas - 1} className="whitespace-nowrap px-1" title={jp ? `${detalheJp} — o banco mostra como pagos; ${porqueJp}. Resolver ›` : ''}>
              {jp && jp.n > 0 ? <button type="button" className="hover:underline" onClick={onIrCpr}>{fraseJp} › Resolver</button> : ' '}
            </td>
            <td className={cn('whitespace-nowrap px-1 text-right tabular-nums', jp && jp.n > 0 && corDoValor(false))}>{jp && jp.n > 0 ? fmtNatureza(jp.valor, false) : ''}</td>
          </tr>
          {cabecaDoGrupo(dados ? `Maiores a pagar · ${dados.aPagar.n}` : 'Maiores a pagar', fmtNatureza(dados?.aPagar.valor, false), false, 'vg-p30-grupo-pagar')}
          {fixo(dados?.maioresAPagar ?? [], QUANTOS.aPagar).map((l, i) => linha(l, i, 'pagar'))}
          {mais(Math.max(0, (dados?.aPagar.n ?? 0) - QUANTOS.aPagar), `e mais ${Math.max(0, (dados?.aPagar.n ?? 0) - QUANTOS.aPagar)} a pagar`, 'vg-p30-mais-pagar')}
          {cabecaDoGrupo(dados ? `A receber · ${dados.aReceber.n}${dados.vencidoReceber.n ? ` (+ ${dados.vencidoReceber.n} vencidos)` : ''}` : 'A receber',
            fmtNatureza(dados?.aReceber.valor, true), true, 'vg-p30-grupo-receber')}
          {fixo(dados?.maioresAReceber ?? [], QUANTOS.aReceber).map((l, i) => linha(l, i, 'receber'))}
        </tbody>
      </table>
      <div className="flex h-[24px] items-center justify-end gap-3 border-t border-border/60 px-1" data-testid="vg-p30-rodape">
        {/* os dois levavam à MESMA tela e quebravam em 2 linhas no bloco estreito (30px > 24 a 1000) — um só, numa linha */}
        <button type="button" className="whitespace-nowrap text-primary hover:underline" onClick={onIrCpr}>Ver em Contas a pagar e receber ›</button>
      </div>
    </div>
  );
}
