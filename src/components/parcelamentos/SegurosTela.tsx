/**
 * PARCELAMENTOS-01 · a aba "Seguros" da tela Parcelamentos (Gabriel 03/12 11:09). Lê a `fn_seguros_lista` (FIN-SEGUROS S1; os números são do
 * banco) e desenha: o cabeçalho de 4 cards no molde das outras abas (40 px) e a tabela na RÉGUA DO CPR — cabeçalho navy 9,5 · texto 10 ·
 * data 9 (menor que o texto) · linha 24 · valor de saída em vermelho · uma informação por coluna · `table-layout: fixed` com colgroup em px;
 * só a Seguradora estica (e corta com o inteiro no title). Nada muda no banco.
 */
import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { AnexoDoDono, LARGURA_DA_COLUNA_ANEXO, useAnexosDosDonos } from '@/components/parcelamentos/AnexoDoDono';
import type { DonoDosAnexos } from '@/lib/parcelamentos/anexosDoDono';
import {
  apoliceComEndosso, bemSegurado, cabecalhoDosSeguros, pagasDoTotal, pendenciaCurta, ramoCurto, ROTULO_LONGO_DO_RAMO, type SeguroDaLista,
} from '@/lib/seguros/listaDeSeguros';

const fmt = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dataBr = (iso: string | null) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '—');
/* PARCELAMENTOS-01 v3 (Gabriel 13:10, D1 = b / D2): o CORPO na régua de Financeiro › Lançamentos (`table-financeiro`: texto 9, data 8, linha
   19,5), as 3 abas iguais; o CABEÇALHO 9,5/500 sem caixa alta (o `.table-financeiro th` força 8 em caixa alta: a variante sobe a especificidade) */
const TH = 'h-[22px] px-1 [.table-financeiro_&]:!py-0 [.table-financeiro_&]:!text-[9.5px] font-medium !normal-case !tracking-normal text-primary-foreground whitespace-nowrap';
const TD = 'h-[19.5px] px-1 leading-none';
const TD_TEXTO = cn(TD, 'truncate');
const TD_NUM = cn(TD, 'text-right tabular-nums whitespace-nowrap');
const TD_DATA = cn(TD, 'celula-data text-center tabular-nums whitespace-nowrap text-muted-foreground');
/** a régua (px) medida no proto (NJ, 14 apólices; tela real a 1124). v2 (Gabriel 12:04): a SEGURADORA não corta — fica com a sobra; a APÓLICE
 *  (identificador) também não: "0531 20 4510560 · end. item 19" 168. Datas a 9 px "25/08/2026" 50 → 56 · a Seguradora mais longa ("Porto Seguro Companhia de Seguros Gerais") pede ~235 a 10 px · Ramo no nome curto ("Máquinas", "Rural")
 *  76 · o Bem cede (inteiro no title) · "11.811,24" 56 · "apólice não anexada" 104 */
export const REGUA_SEGUROS = { apolice: 172, ramo: 76, bem: 120, inicio: 56, fim: 56, premio: 68, pagas: 36, prox: 56, pendencia: 106 } as const;

export function SegurosTela({ clienteId, ler = lerSeguros, lista: listaDeFora }: { clienteId: string | null; ler?: (cliente: string) => Promise<SeguroDaLista[] | null>;
  /** a lista já lida por quem hospeda (a tela Parcelamentos lê uma vez: a mesma serve para tirar as compras de seguro da aba Compras); ausente = esta lê */
  lista?: SeguroDaLista[] | null | 'erro' }) {
  const [listaLida, setLista] = useState<SeguroDaLista[] | null | 'erro'>(null);
  const deFora = listaDeFora !== undefined;
  useEffect(() => {
    if (!clienteId || deFora) return;
    let vivo = true;
    void ler(clienteId).then((r) => { if (vivo) setLista(r ?? 'erro'); });
    return () => { vivo = false; };
  }, [clienteId, ler, deFora]);
  const lista = deFora ? listaDeFora : listaLida;
  /* PARCELAMENTOS-01 v3: a aba mostra os VIGENTES (os encerrados — a apólice do ano anterior — saem da tela; a compra deles continua fora de Compras) */
  const ok = useMemo(() => (Array.isArray(lista) ? lista.filter((s) => (s.situacao ?? 'vigente') === 'vigente') : []), [lista]);
  const c = cabecalhoDosSeguros(ok);
  /* a coluna Anexo: os documentos do seguro + os da compra dele, numa leitura (o clique relê só aquele) */
  const anexos = useAnexosDosDonos(clienteId, useMemo(() => ok.map((s): DonoDosAnexos => ({ id: s.id, tipo: 'seguro', financiamentoId: s.financiamento_id })), [ok]));
  const cards = [
    { rotulo: 'Prêmio vigente', valor: fmt(c.premio), borda: 'border-l-muted-foreground/40', tom: 'text-[#b91c1c]', titulo: 'soma dos prêmios das apólices vigentes' },
    { rotulo: 'A pagar', valor: fmt(c.aPagar), borda: 'border-l-primary', tom: 'text-[#b91c1c]', titulo: 'parcelas em aberto dos seguros pagos em compra parcelada' },
    { rotulo: 'Parcelas em 12 meses', valor: '—', borda: 'border-l-muted-foreground/40', tom: '',
      titulo: `${c.foraDoSistema} seguros têm as parcelas em recorrências (fora de compra parcelada): a soma em 12 meses entra quando a lista do banco a trouxer` },
    { rotulo: 'Pendências', valor: String(c.pendencias), borda: c.pendencias > 0 ? 'border-l-destructive' : 'border-l-muted-foreground/40', tom: c.pendencias > 0 ? 'text-[#b91c1c]' : '',
      titulo: 'apólice não anexada · parcela vencida · vence em 30 dias' },
  ];
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2" data-testid="seguros-tela">
      <div className="grid grid-cols-4 gap-2" data-testid="cards-seguros">
        {cards.map((k) => (
          <div key={k.rotulo} title={k.titulo} data-testid={`card-${k.rotulo}`} className={cn('h-[40px] rounded-md border border-l-[3px] bg-card px-3 py-1 shadow-[0_1px_2px_0_rgb(0_0_0/0.05)]', k.borda)}>
            <div className="truncate text-[10px] leading-none text-muted-foreground">{k.rotulo}</div>
            <div className={cn('mt-0.5 truncate text-[14px] font-semibold leading-tight tabular-nums', k.tom)}>{k.valor}</div>
          </div>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden rounded-lg border bg-card" data-testid="seguros-quadro">
        <table className="table-financeiro w-full table-fixed border-collapse" data-testid="seguros-tabela">
          <colgroup><col /><col style={{ width: REGUA_SEGUROS.apolice }} /><col style={{ width: REGUA_SEGUROS.ramo }} /><col style={{ width: REGUA_SEGUROS.bem }} />
            <col style={{ width: REGUA_SEGUROS.inicio }} /><col style={{ width: REGUA_SEGUROS.fim }} /><col style={{ width: REGUA_SEGUROS.premio }} /><col style={{ width: LARGURA_DA_COLUNA_ANEXO }} />
            <col style={{ width: REGUA_SEGUROS.pagas }} /><col style={{ width: REGUA_SEGUROS.prox }} /><col style={{ width: REGUA_SEGUROS.pendencia }} /></colgroup>
          <thead className="sticky top-0 z-10 bg-primary"><tr>
            <th className={cn(TH, 'text-left')}>Seguradora</th><th className={cn(TH, 'text-left')}>Apólice</th><th className={cn(TH, 'text-left')}>Ramo</th>
            <th className={cn(TH, 'text-left')}>Bem / pessoas</th><th className={cn(TH, 'text-center')}>Início</th><th className={cn(TH, 'text-center')}>Fim</th>
            <th className={cn(TH, 'text-right')}>Prêmio</th><th className={cn(TH, 'text-center')}>Anexo</th><th className={cn(TH, 'text-center')}>Pagas</th><th className={cn(TH, 'text-center')}>Próx. venc.</th>
            <th className={cn(TH, 'text-left')}>Pendência</th></tr></thead>
          <tbody>
            {lista === 'erro' && <tr><td colSpan={11} className={cn(TD, 'text-destructive')}>Não consegui ler os seguros agora.</td></tr>}
            {Array.isArray(lista) && ok.length === 0 && <tr><td colSpan={11} className={cn(TD, 'text-muted-foreground')}>Nenhum seguro cadastrado.</td></tr>}
            {ok.map((s) => { const b = bemSegurado(s); const pend = pendenciaCurta(s.pendencias); return (
              <tr key={s.id} className="border-b border-[#edf0f4]" data-testid="seguro-linha">
                <td className={TD_TEXTO} title={`${s.seguradora ?? '—'}${s.pessoal ? ' · seguro pessoal' : ''}`}>{s.seguradora ?? '—'}</td>
                <td className={cn(TD, 'whitespace-nowrap tabular-nums')} data-testid="seguro-apolice">{apoliceComEndosso(s)}</td>
                <td className={TD_TEXTO} title={`${s.ramo ? ROTULO_LONGO_DO_RAMO[s.ramo] ?? s.ramo : '—'}${s.pessoal ? ' · pessoal' : ''}`}>{ramoCurto(s.ramo)}</td>
                <td className={TD} data-testid="seguro-bem">
                  <span className="flex min-w-0 items-center gap-1"><span className="min-w-0 truncate" title={b.title}>{b.texto}</span>
                    {b.mais > 0 && <span className="flex-none rounded-full bg-[#eef1f5] px-[5px] text-[9.5px] font-semibold leading-[14px] text-[#41506a]" title={b.title}>+{b.mais}</span>}</span></td>
                <td className={TD_DATA}>{dataBr(s.vigencia_inicio)}</td>
                <td className={TD_DATA}>{dataBr(s.vigencia_fim)}</td>
                <td className={cn(TD_NUM, s.premio != null ? 'text-[#b91c1c]' : 'text-muted-foreground')} title={s.premio == null ? 'a apólice não traz o prêmio (vida em grupo: débito mensal)' : undefined}>{s.premio != null ? fmt(s.premio) : '—'}</td>
                <td className={cn(TD, 'text-center')} data-testid="seguro-anexo">
                  <AnexoDoDono clienteId={clienteId} dono={{ id: s.id, tipo: 'seguro', financiamentoId: s.financiamento_id }} linhas={anexos?.get(s.id)} /></td>
                <td className={cn(TD, 'text-center tabular-nums')}>{pagasDoTotal(s)}</td>
                <td className={TD_DATA}>{dataBr(s.proximo_vencimento)}</td>
                <td className={cn(TD_TEXTO, pend && 'text-[#b45309]')} title={pend}>{pend}</td>
              </tr>); })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export async function lerSeguros(cliente: string): Promise<SeguroDaLista[] | null> {
  const { data, error } = await (supabase as any).rpc('fn_seguros_lista', { p_cliente_id: cliente });
  if (error) { console.error('[seguros] fn_seguros_lista', error.message); return null; }
  return Array.isArray(data) ? data : [];
}
