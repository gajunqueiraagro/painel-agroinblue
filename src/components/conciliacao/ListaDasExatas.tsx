/**
 * CONC-EXATA-LISTA-01 (mock v2 aprovado, Gabriel 02/12 11:25) — a LISTA SÓ DAS EXATAS (o chip "✓ Exatas N" ligado na Conferência): uma linha
 * por par, BANCO | SISTEMA, larguras fixas (colgroup), cabeçalho e total presos, só o corpo rola. Por linha: "Conciliar" e ✕ "Não é esta";
 * no rodapé: marcar todas e "Conciliar selecionadas (N) · R$". Regras soberanas (15:33): uma informação por coluna, data menor que o
 * texto, título alinhado ao dado; fornecedor e subcentro nunca cortam (quebram em 2 linhas). As linhas vêm de `linhasDasExatas` (pura).
 */
import { useMemo, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { TH_REGUA } from '@/components/ui/regua-tabela';
import { totaisDasExatas, type LinhaDaExata } from '@/lib/conciliacao/listaDasExatas';
import { historicoDoBanco } from '@/lib/conciliacao/historicoDoBanco';
import { cn } from '@/lib/utils';

const brl = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dataBr = (iso: string | null) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '—');

/* ☐ · Data · Histórico · Valor | Comp. · Venc. · Descrição · Fornecedor · Subcentro · NF · Status · Por que · Conciliar · ✕ */
const LARGURAS: readonly (number | null)[] = [22, 62, 150, 80, 62, 62, null, 150, 140, 70, 74, 66, 70, 24];
const TD = 'h-[22px] px-1 py-0 text-[10px] leading-[11px] align-middle';
const TD_DATA = cn(TD, 'text-[9.5px] tabular-nums');
const TD_NUM = cn(TD, 'text-right tabular-nums');
const SEP = 'border-r border-primary-foreground/25';

export function ListaDasExatas({ linhas, gravando, erro, onConciliar, onDescartar, seloDoStatus }: {
  linhas: readonly LinhaDaExata[]; gravando: boolean; erro: string | null;
  onConciliar: (linhas: readonly LinhaDaExata[]) => void; onDescartar: (extratoId: string) => void;
  seloDoStatus: (status: string | null) => ReactNode;
}) {
  const [marcadas, setMarcadas] = useState<ReadonlySet<string>>(new Set());
  /* o que já saiu (conciliou / "não é esta") deixa de contar como marcado */
  const vivas = useMemo(() => new Set(linhas.filter((l) => marcadas.has(l.extratoId)).map((l) => l.extratoId)), [linhas, marcadas]);
  const t = totaisDasExatas(linhas, vivas);
  const todas = linhas.length > 0 && vivas.size === linhas.length;
  const alterna = (id: string) => setMarcadas((m) => { const n = new Set(m); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  return (
    <div className="flex min-h-0 flex-1 flex-col" data-testid="lista-exatas">
      <div className="min-h-0 flex-1 overflow-auto border-t">
        <table className="w-full border-collapse" style={{ tableLayout: 'fixed', minWidth: 1000 }}
          data-ordem-excecao="BANCO | SISTEMA lado a lado: o 1º bloco é o extrato do banco (Data · Histórico · Valor), o 2º segue a ordem do Financeiro">
          <colgroup>{LARGURAS.map((w, i) => <col key={i} style={w ? { width: w } : undefined} />)}</colgroup>
          <thead className="sticky top-0 z-10 bg-primary">
            <tr>
              <th colSpan={4} className={cn(TH_REGUA, SEP, 'text-left')}>BANCO</th>
              <th colSpan={10} className={cn(TH_REGUA, 'text-left')}>SISTEMA</th>
            </tr>
            <tr>
              <th className={cn(TH_REGUA, 'text-center')}>
                <Checkbox aria-label="Marcar todas" checked={todas} disabled={!linhas.length} className="h-3 w-3 border-primary-foreground"
                  onCheckedChange={() => setMarcadas(todas ? new Set() : new Set(linhas.map((l) => l.extratoId)))} data-testid="exatas-marcar-todas" />
              </th>
              <th className={cn(TH_REGUA, 'text-left')}>Data</th>
              <th className={cn(TH_REGUA, 'text-left')}>Histórico</th>
              <th className={cn(TH_REGUA, SEP, 'text-right')}>Valor</th>
              <th className={cn(TH_REGUA, 'text-left')}>Comp.</th>
              <th className={cn(TH_REGUA, 'text-left')}>Venc.</th>
              <th className={cn(TH_REGUA, 'text-left')}>Descrição</th>
              <th className={cn(TH_REGUA, 'text-left')}>Fornecedor</th>
              <th className={cn(TH_REGUA, 'text-left')}>Subcentro</th>
              <th className={cn(TH_REGUA, 'text-right')}>NF</th>
              <th className={cn(TH_REGUA, 'text-center')}>Status</th>
              <th className={cn(TH_REGUA, 'text-center')}>Por que</th>
              <th className={cn(TH_REGUA, 'text-center')} aria-label="Conciliar" />
              <th className={cn(TH_REGUA, 'text-center')} aria-label="Não é esta" />
            </tr>
          </thead>
          <tbody>
            {linhas.map((l) => {
              const h = historicoDoBanco(l.historico, l.data).texto;
              return (
                <tr key={l.extratoId} className="border-b border-border/50 hover:bg-muted/30" data-testid="exata-linha" data-extrato={l.extratoId}>
                  <td className={cn(TD, 'text-center')}>
                    <Checkbox aria-label="Marcar" checked={vivas.has(l.extratoId)} onCheckedChange={() => alterna(l.extratoId)} className="h-3 w-3"
                      data-testid="exata-marcar" />
                  </td>
                  <td className={TD_DATA}>{dataBr(l.data)}</td>
                  <td className={cn(TD, 'truncate')} title={l.historico ?? ''}>{h || '—'}</td>
                  <td className={cn(TD_NUM, 'border-r border-border font-medium')}>{brl(l.valorExtrato)}</td>
                  <td className={TD_DATA}>{dataBr(l.competencia)}</td>
                  <td className={TD_DATA}>{dataBr(l.vencimento)}</td>
                  <td className={cn(TD, 'truncate')} title={l.descricao ?? ''}>{l.descricao ?? '—'}</td>
                  <td className={cn(TD, 'whitespace-normal break-words')}>{l.fornecedor ?? '—'}</td>
                  <td className={cn(TD, 'whitespace-normal break-words')}>{l.subcentro ?? '—'}</td>
                  <td className={TD_NUM}>{l.nf ?? '—'}</td>
                  <td className={cn(TD, 'text-center')}>{seloDoStatus(l.status)}</td>
                  <td className={cn(TD, 'text-center')} title={l.porque}>
                    <span className="inline-flex h-[14px] items-center rounded-[3px] bg-emerald-700 px-1 text-[9.5px] font-semibold text-white">EXATA</span>
                  </td>
                  <td className={cn(TD, 'text-center')}>
                    <Button type="button" size="sm" disabled={gravando} className="h-[18px] px-2 text-[10px]"
                      onClick={() => onConciliar([l])} data-testid="exata-conciliar">Conciliar</Button>
                  </td>
                  <td className={cn(TD, 'text-center')}>
                    <button type="button" disabled={gravando} onClick={() => onDescartar(l.extratoId)} aria-label="Não é esta"
                      title="Não é esta — a linha volta para os sem par (nesta abertura)" data-testid="exata-nao-e-esta"
                      className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground">
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
            {!linhas.length && (
              <tr><td colSpan={14} className="py-6 text-center text-[10px] text-muted-foreground">Nenhuma exata a aprovar.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <table className="w-full border-collapse bg-primary text-primary-foreground" style={{ tableLayout: 'fixed', minWidth: 1000 }}>
        <colgroup>{LARGURAS.map((w, i) => <col key={i} style={w ? { width: w } : undefined} />)}</colgroup>
        <tbody>
          <tr data-testid="exatas-total">
            <td className={TD} />
            <td className={cn(TD, 'font-semibold')} colSpan={2}>Total ({linhas.length})</td>
            <td className={cn(TD_NUM, 'font-semibold')}>{brl(t.total)}</td>
            <td className={cn(TD, 'text-primary-foreground/85')} colSpan={4}>marcadas: {t.nMarcadas}</td>
            <td className={cn(TD, 'text-primary-foreground/85')} colSpan={6} />
          </tr>
        </tbody>
      </table>
      <div className="flex h-10 shrink-0 items-center gap-2 border-t px-3">
        {erro && <span className="min-w-0 flex-1 truncate text-[10px] text-destructive" title={erro} data-testid="exatas-erro">{erro}</span>}
        <span className="ml-auto" />
        <Button type="button" size="sm" disabled={gravando || vivas.size === 0} className="h-[22px] px-2 text-[10px] tabular-nums"
          onClick={() => onConciliar(linhas.filter((l) => vivas.has(l.extratoId)))} data-testid="exatas-conciliar-selecionadas">
          Conciliar selecionadas ({t.nMarcadas}) · {brl(t.marcadas)}
        </Button>
      </div>
    </div>
  );
}
