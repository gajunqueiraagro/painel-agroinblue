/**
 * CONC-SALDOS-LAYOUT-01 (3) (Gabriel 03/12 06:48) — os lançamentos do mês que os chips do Resumo abrem (Todos · Entradas · Saídas · Transf.),
 * refeitos no padrão de hoje: cabeçalho navy com o X branco ÚNICO (o do `DialogContent`; a seta de voltar saiu), filtro em `Segmentado`
 * pequeno, tabela na régua da casa (`regua-tabela`: cabeçalho navy 22/9,5, linha 19/10) com colgroup fixo, o TOTAL no rodapé preso (era no
 * topo, embaixo do X) e o valor sem "R$" repetido (o cabeçalho diz Valor; o rodapé leva o "R$").
 * Ordem das colunas = a do Financeiro pelo gate UI-ORDEM-COLUNAS-01: Pgto. · Descrição · Fornecedor · Subcentro · Conta · Valor.
 * Puro: quem filtra, ordena e soma é a tela (as mesmas listas dos chips); aqui só se desenha.
 */
import { Pencil } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Segmentado } from '@/components/ui/segmentado';
import { ThOrdenavel } from '@/components/ui/th-ordenavel';
import { TH_REGUA, TD_REGUA, TD_REGUA_TEXTO, TD_REGUA_NUM } from '@/components/ui/regua-tabela';
import type { DirecaoOrdem } from '@/hooks/useOrdenacaoTabela';
import { cn } from '@/lib/utils';

export type FiltroDosLancamentos = 'todos' | 'entradas' | 'saidas' | 'transf_entrada' | 'transf_saida';
export type ColunaDosLancamentos = 'data' | 'descricao' | 'fornecedor' | 'subcentro' | 'conta' | 'valor';

export interface LinhaDoMes {
  chave: string;
  /** a data de pagamento (sem ela, a competência), ISO */
  data: string | null;
  descricao: string | null;
  fornecedor: string | null;
  subcentro: string | null;
  conta: string | null;
  /** com o sinal: entrada positiva, saída negativa */
  valor: number;
  semConta: boolean;
}

const brl = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dataBr = (iso: string | null) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '—');

/* Pgto. · Descrição · Fornecedor · Subcentro · Conta · Valor · ✎ (a Descrição fica com o resto) */
const LARGURAS: readonly (number | null)[] = [70, null, 190, 170, 150, 92, 26];
const MAX_LINHAS = 200;

export function LancamentosDoMesDialog({
  aberto, aoFechar, titulo, filtro, aoFiltrar, chips, linhas, ordem, aoOrdenar, soma, aoEditar,
}: {
  aberto: boolean;
  aoFechar: () => void;
  /** "Out/2026 · Todas as contas" */
  titulo: string;
  filtro: FiltroDosLancamentos;
  aoFiltrar: (f: FiltroDosLancamentos) => void;
  chips: readonly { valor: FiltroDosLancamentos; rotulo: string }[];
  linhas: readonly LinhaDoMes[];
  ordem: { coluna: ColunaDosLancamentos; direcao: DirecaoOrdem };
  aoOrdenar: (c: ColunaDosLancamentos) => void;
  soma: { ent: number; sai: number; trE: number; trS: number };
  aoEditar: () => void;
}) {
  const total = Math.round(linhas.reduce((s, l) => s + l.valor, 0) * 100) / 100;
  const th = cn(TH_REGUA, 'bg-primary');
  return (
    <Dialog open={aberto} onOpenChange={(o) => { if (!o) aoFechar(); }}>
      <DialogContent
        className="flex h-[min(720px,calc(100vh-32px))] w-[min(1000px,calc(100vw-32px))] max-w-none flex-col gap-0 overflow-hidden p-0 [&>button.absolute]:right-3 [&>button.absolute]:top-2 [&>button.absolute]:text-primary-foreground"
        data-testid="lancamentos-do-mes">
        {/* o título à esquerda; o lado direito fica livre para o X (pr-10): nada embaixo dele */}
        <div className="flex h-9 shrink-0 items-center bg-primary pl-3 pr-10 text-primary-foreground">
          <DialogTitle className="min-w-0 flex-1 truncate text-[12px] font-semibold" title={`Lançamentos · ${titulo}`}>
            Lançamentos · {titulo}
          </DialogTitle>
          <DialogDescription className="sr-only">Os lançamentos realizados do mês, por tipo.</DialogDescription>
        </div>
        <div className="flex h-8 shrink-0 items-center gap-2 border-b px-3" data-testid="lancamentos-do-mes-filtro">
          <Segmentado altura={20} fonte={9.5} valor={filtro} onEscolher={aoFiltrar} opcoes={chips.map((c) => ({ valor: c.valor, rotulo: c.rotulo }))} />
        </div>
        <div className="m-2 min-h-0 flex-1 overflow-y-auto rounded-md border" data-testid="lancamentos-do-mes-rolagem">
          <table className="w-full border-collapse" style={{ tableLayout: 'fixed' }}>
            <colgroup>{LARGURAS.map((w, i) => <col key={i} style={w ? { width: w } : undefined} />)}</colgroup>
            <thead className="sticky top-0 z-10">
              <tr>
                <ThOrdenavel coluna="data" rotulo="Pgto." ordem={ordem} onOrdenar={aoOrdenar} className={th} />
                <ThOrdenavel coluna="descricao" rotulo="Descrição" ordem={ordem} onOrdenar={aoOrdenar} className={th} />
                <ThOrdenavel coluna="fornecedor" rotulo="Fornecedor" ordem={ordem} onOrdenar={aoOrdenar} className={th} />
                <ThOrdenavel coluna="subcentro" rotulo="Subcentro" ordem={ordem} onOrdenar={aoOrdenar} className={th} />
                <ThOrdenavel coluna="conta" rotulo="Conta" ordem={ordem} onOrdenar={aoOrdenar} className={th} />
                <ThOrdenavel coluna="valor" rotulo="Valor" ordem={ordem} onOrdenar={aoOrdenar} className={th} alinhaDireita />
                <th className={th} aria-label="Abrir" />
              </tr>
            </thead>
            <tbody>
              {linhas.slice(0, MAX_LINHAS).map((l) => (
                <tr key={l.chave} className="border-b border-border/50 hover:bg-muted/30" data-testid="lancamento-do-mes">
                  <td className={cn(TD_REGUA_NUM, 'text-left text-[9px] text-muted-foreground')}>{dataBr(l.data)}</td>
                  <td className={TD_REGUA_TEXTO} title={l.descricao ?? ''}>{l.descricao || '—'}</td>
                  <td className={TD_REGUA_TEXTO} title={l.fornecedor ?? ''}>{l.fornecedor || '—'}</td>
                  <td className={TD_REGUA_TEXTO} title={l.subcentro ?? ''}>{l.subcentro || '—'}</td>
                  <td className={cn(TD_REGUA_TEXTO, l.semConta && 'text-warning')} title={l.semConta ? 'Lançamento sem conta bancária vinculada' : (l.conta ?? '')}>
                    {l.semConta ? 'sem conta' : (l.conta || '—')}
                  </td>
                  <td className={cn(TD_REGUA_NUM, 'font-medium', l.valor < 0 ? 'text-destructive' : 'text-success')}>{brl(l.valor)}</td>
                  <td className={cn(TD_REGUA, 'text-center')}>
                    <button type="button" onClick={aoEditar} title="Abrir os lançamentos do mês" aria-label="Abrir os lançamentos do mês"
                      className="inline-flex h-[14px] w-[14px] items-center justify-center rounded-[3px] border border-border hover:bg-muted">
                      <Pencil className="h-[8px] w-[8px]" />
                    </button>
                  </td>
                </tr>
              ))}
              {!linhas.length && (
                <tr><td colSpan={7} className="py-6 text-center text-[10px] text-muted-foreground">Nenhum lançamento neste filtro.</td></tr>
              )}
              {linhas.length > MAX_LINHAS && (
                <tr><td colSpan={7} className="py-1 text-center text-[9.5px] text-muted-foreground">+{linhas.length - MAX_LINHAS} lançamentos (refine o filtro)</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {/* o TOTAL preso no pé (régua da casa: barra navy 23px a 10px); entradas/saídas/transferências do filtro ao lado */}
        <div className="flex h-[23px] shrink-0 items-center gap-3 bg-primary px-3 text-[10px] text-primary-foreground tabular-nums" data-testid="lancamentos-do-mes-total">
          <span className="font-semibold">Total ({linhas.length}) · R$ {brl(total)}</span>
          <span className="ml-auto text-primary-foreground/85">entradas {brl(soma.ent)}</span>
          <span className="text-primary-foreground/85">saídas {brl(soma.sai ? -soma.sai : 0)}</span>
          {(soma.trE > 0 || soma.trS > 0) && (
            <span className="text-primary-foreground/85">transf. {brl(soma.trE)} / {brl(soma.trS ? -soma.trS : 0)}</span>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
