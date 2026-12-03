/**
 * VALOR-TERRA-01 (Gabriel 03/12 07:59; D1–D4 08:05) — a aba "Valor da terra" da ficha da fazenda: os números de hoje, a SÉRIE das avaliações
 * (data · R$/ha · área da matrícula gravada · total · base · fonte · observação) e o gráfico dos últimos 5 e dos próximos 5 anos (histórico em
 * linha cheia, projeção pontilhada pelo % da fazenda). Tudo vem do banco (`fn_terra_da_fazenda`); a tela só mostra. Régua do CPR.
 * Gravar (Nova avaliação / Definir %) entra com o lote: as RPCs com prévia (`fn_terra_avaliacao_gravar`, `fn_terra_projecao_definir`).
 */
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAlturaAteOFim } from '@/hooks/useAlturaAteOFim';
import { QUADRO_REGUA, RODAPE_REGUA, TD_REGUA, TD_REGUA_NUM, TD_REGUA_TEXTO, TH_REGUA } from '@/components/ui/regua-tabela';
import { curvaMonotona, type Ponto } from '@/lib/financeiro/graficoAnaliseVG';
import { formatNum } from '@/lib/calculos/formatters';
import { matriculaMudou, rotuloDaBase, rotuloDaFonte, vigente, type AnoDaTerra, type TerraDaFazenda } from '@/lib/fazendas/valorDaTerra';
import { cn } from '@/lib/utils';

const brl = (v: number | null) => (v == null ? '—' : `R$ ${formatNum(v, 2)}`);
const milhoes = (v: number | null) => (v == null ? '—' : v >= 1e6 ? `R$ ${formatNum(v / 1e6, 2)} mi` : brl(v));
const dataBR = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
const pct = (v: number | null) => (v == null ? '—' : `${formatNum(v, 1)}% a.a.`);

function Numero({ rotulo, valor, nota, testid }: { rotulo: string; valor: string; nota: string; testid: string }) {
  return (
    <div className="flex h-[58px] flex-col rounded-md border border-border bg-card px-2 py-1" data-testid={testid}>
      <p className="text-[9.5px] leading-[12px] text-muted-foreground">{rotulo}</p>
      <p className="text-[15px] font-semibold leading-[20px] tabular-nums whitespace-nowrap" data-testid={`${testid}-valor`}>{valor}</p>
      <p className="mt-auto truncate text-[9.5px] leading-[13px] text-muted-foreground" title={nota}>{nota}</p>
    </div>
  );
}

/** o gráfico (SVG à mão, o jeito do GraficoVG): R$/ha por ano; histórico cheio, projeção pontilhada a partir do último histórico */
function GraficoDaTerra({ anos, anoAtual }: { anos: AnoDaTerra[]; anoAtual: number }) {
  const W = 372, H = 190, M = { e: 52, d: 12, t: 14, b: 22 };
  const comValor = anos.filter(a => a.valorHa != null);
  if (comValor.length === 0) {
    return <div className="flex h-[190px] items-center justify-center text-[10px] text-muted-foreground" data-testid="terra-grafico-vazio">— sem avaliação para desenhar</div>;
  }
  const xs = anos.map(a => a.ano); const x0 = Math.min(...xs); const x1 = Math.max(...xs);
  const vs = comValor.map(a => a.valorHa ?? 0); const vmax = Math.max(...vs) * 1.08; const vmin = Math.min(...vs) * 0.9;
  const X = (ano: number) => M.e + ((ano - x0) / Math.max(1, x1 - x0)) * (W - M.e - M.d);
  const Y = (v: number) => M.t + (1 - (v - vmin) / Math.max(1, vmax - vmin)) * (H - M.t - M.b);
  const hist: Ponto[] = anos.filter(a => a.tipo === 'historico' && a.valorHa != null).map(a => [X(a.ano), Y(a.valorHa ?? 0)]);
  const ultimoHist = anos.filter(a => a.tipo === 'historico' && a.valorHa != null).slice(-1)[0];
  const proj: Ponto[] = [...(ultimoHist ? [[X(ultimoHist.ano), Y(ultimoHist.valorHa ?? 0)] as Ponto] : []),
    ...anos.filter(a => a.tipo === 'projecao' && a.valorHa != null).map((a): Ponto => [X(a.ano), Y(a.valorHa ?? 0)])];
  const ticks = [vmin, (vmin + vmax) / 2, vmax];
  const fim = anos.filter(a => a.valorHa != null).slice(-1)[0];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} className="block" data-testid="terra-grafico" role="img"
      aria-label="valor da terra por ano, R$/ha: histórico e projeção">
      {ticks.map((t, i) => (
        <g key={i}>
          <line x1={M.e} x2={W - M.d} y1={Y(t)} y2={Y(t)} stroke="hsl(var(--border))" strokeWidth={1} />
          <text x={M.e - 4} y={Y(t) + 3} textAnchor="end" fontSize={9.5} fill="hsl(var(--muted-foreground))">{formatNum(t, 0)}</text>
        </g>
      ))}
      {xs.map(a => (
        <text key={a} x={X(a)} y={H - 6} textAnchor="middle" fontSize={9.5} fill={a === anoAtual ? 'hsl(var(--foreground))' : 'hsl(var(--muted-foreground))'}
          fontWeight={a === anoAtual ? 600 : 400}>{a}</text>
      ))}
      <line x1={X(anoAtual)} x2={X(anoAtual)} y1={M.t} y2={H - M.b} stroke="hsl(var(--muted-foreground))" strokeDasharray="2 3" strokeWidth={1} />
      {hist.length > 1 && <path d={curvaMonotona(hist)} fill="none" stroke="hsl(var(--primary))" strokeWidth={2} data-testid="terra-linha-historico" />}
      {proj.length > 1 && <path d={curvaMonotona(proj)} fill="none" stroke="hsl(var(--primary))" strokeWidth={2} strokeDasharray="5 4" data-testid="terra-linha-projecao" />}
      {hist.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={2.5} fill="hsl(var(--primary))" />)}
      {fim?.valorHa != null && (
        <text x={X(fim.ano)} y={Y(fim.valorHa) - 6} textAnchor="end" fontSize={9.5} fill="hsl(var(--foreground))">{formatNum(fim.valorHa, 0)}/ha</text>
      )}
    </svg>
  );
}

export function AbaValorDaTerra({ terra, carregando, erro }: { terra: TerraDaFazenda | null; carregando: boolean; erro: string | null }) {
  /* TABELA-ALTURA-FIXA-01: o quadro vai até o fim da janela, qualquer que seja o número de avaliações */
  const quadro = useAlturaAteOFim({ folga: 16, minimo: 160 });
  const v = terra ? vigente(terra) : null;
  const mudou = terra ? matriculaMudou(terra) : null;
  const em5 = terra?.anos.filter(a => a.tipo === 'projecao').slice(-1)[0] ?? null;
  const ordenadas = terra ? [...terra.avaliacoes].sort((a, b) => (a.data < b.data ? 1 : -1)) : [];
  return (
    <div className="space-y-2" data-testid="cadastro-valor-da-terra" data-aba-miolo="">
      <div className="grid grid-cols-4 gap-2">
        <Numero testid="terra-hoje" rotulo="Valor da terra hoje" valor={milhoes(v?.valorTotal ?? null)}
          nota={v ? `${brl(v.valorHa)}/ha × ${formatNum(v.areaHa ?? 0, 2)} ha da matrícula` : 'nenhuma avaliação'} />
        <Numero testid="terra-ultima" rotulo="Última avaliação" valor={v ? dataBR(v.data) : '—'}
          nota={v ? `${rotuloDaFonte(v.fonteTipo)} · ${rotuloDaBase(v.base)}${v.fonte ? ` · ${v.fonte}` : ''}` : '—'} />
        <Numero testid="terra-valorizacao" rotulo="Valorização projetada" valor={pct(terra?.valorizacaoPct ?? null)}
          nota={terra?.valorizacaoDefinidaEm ? `referência do consultor · definida em ${dataBR(terra.valorizacaoDefinidaEm)}` : 'referência do consultor · não definida'} />
        <Numero testid="terra-em-5" rotulo={`Em ${em5?.ano ?? '—'} (projeção)`} valor={milhoes(em5?.valorTotal ?? null)}
          nota={em5?.valorHa != null ? `${brl(em5.valorHa)}/ha · estimado, não é avaliação` : 'sem % definido'} />
      </div>

      <div className="flex h-5 items-center justify-between gap-2">
        <span className={cn('min-w-0 flex-1 truncate text-[10px]', erro ? 'text-red-700' : mudou != null ? 'text-amber-700' : 'text-muted-foreground')}
          title={erro ?? (mudou != null ? `a matrícula de hoje (${formatNum(terra?.matriculaHa ?? 0, 2)} ha) difere da gravada na última avaliação` : undefined)}
          data-testid="terra-aviso">
          {erro ?? (carregando ? 'Lendo…' : mudou != null
            ? `A matrícula mudou ${mudou > 0 ? '+' : ''}${formatNum(mudou, 2)} ha desde a última avaliação — o histórico fica como foi gravado`
            : 'O total é a área da matrícula gravada em cada avaliação × R$/ha')}
        </span>
        <Button variant="outline" size="sm" className="h-[22px] flex-none px-2 text-[10px]" disabled title="entra com o lote (a prévia antes de gravar)"
          data-testid="terra-definir-pct">Definir % a.a.</Button>
        <Button size="sm" className="h-[22px] flex-none px-2 text-[10px]" disabled title="entra com o lote (a prévia antes de gravar)" data-testid="terra-nova">
          <Plus className="mr-1 h-3 w-3" /> Nova avaliação
        </Button>
      </div>

      <div className="grid grid-cols-[1fr_390px] items-start gap-3">
        <div ref={quadro.ref} className={QUADRO_REGUA} style={{ height: quadro.altura }} data-testid="terra-quadro">
          <div className="min-h-0 flex-1 overflow-auto" style={{ scrollbarGutter: 'stable' }}>
            <table className="w-full table-fixed border-collapse" data-testid="terra-tabela">
              <colgroup><col style={{ width: 66 }} /><col style={{ width: 70 }} /><col style={{ width: 74 }} /><col style={{ width: 92 }} />
                <col style={{ width: 78 }} /><col style={{ width: 106 }} /><col /></colgroup>
              <thead><tr>
                {['Data', 'R$/ha', 'Matrícula ha', 'Total', 'Base', 'Fonte', 'Observação'].map((c, i) => (
                  <th key={c} className={cn(TH_REGUA, 'sticky top-0 z-10 bg-primary font-semibold', i >= 1 && i <= 3 ? 'text-right' : 'text-left')}>{c}</th>
                ))}
              </tr></thead>
              <tbody>
                {ordenadas.map((a, i) => (
                  <tr key={a.id} className={cn('h-[22px] border-b last:border-b-0', i % 2 ? 'bg-muted/30' : '')} data-testid="terra-linha">
                    <td className={cn(TD_REGUA, 'whitespace-nowrap text-[9px] tabular-nums')}>{dataBR(a.data)}</td>
                    <td className={TD_REGUA_NUM}>{a.valorHa == null ? '—' : formatNum(a.valorHa, 2)}</td>
                    <td className={TD_REGUA_NUM}>{a.areaHa == null ? '—' : formatNum(a.areaHa, 2)}</td>
                    <td className={TD_REGUA_NUM}>{a.valorTotal == null ? '—' : formatNum(a.valorTotal, 2)}</td>
                    <td className={TD_REGUA_TEXTO} title={rotuloDaBase(a.base)}>{rotuloDaBase(a.base)}</td>
                    <td className={TD_REGUA_TEXTO} title={[rotuloDaFonte(a.fonteTipo), a.fonte].filter(Boolean).join(' · ')}>{rotuloDaFonte(a.fonteTipo)}</td>
                    <td className={TD_REGUA_TEXTO} title={a.observacao ?? undefined}>{a.observacao ?? '—'}</td>
                  </tr>
                ))}
                {ordenadas.length === 0 && (
                  <tr><td colSpan={7} className={cn(TD_REGUA, 'h-8 text-center text-muted-foreground')}>Nenhuma avaliação. A 1ª cria a terra desta fazenda no patrimônio.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <div className={RODAPE_REGUA} style={{ scrollbarGutter: 'stable' }}>
            <table className="w-full table-fixed border-collapse"><tbody>
              <tr className="h-[24px] [&>td]:text-[11px] [&>td]:font-bold" data-testid="terra-rodape">
                <td className={TD_REGUA_TEXTO}>{ordenadas.length} avaliaç{ordenadas.length === 1 ? 'ão' : 'ões'} · vigente: {v ? dataBR(v.data) : '—'}</td>
              </tr>
            </tbody></table>
          </div>
        </div>
        <div className="rounded-md border border-border bg-card px-2 pt-1" data-testid="terra-moldura">
          <p className="text-[11px] font-semibold leading-[15px]">Valorização da terra</p>
          <p className="text-[9.5px] leading-[13px] text-muted-foreground">R$/ha por ano · últimos 5 e próximos 5</p>
          <GraficoDaTerra anos={terra?.anos ?? []} anoAtual={terra?.anoAtual ?? new Date().getFullYear()} />
          <div className="flex h-[16px] items-center gap-3 whitespace-nowrap text-[9.5px] text-muted-foreground" data-testid="terra-legenda">
            <span className="flex items-center gap-1"><svg width="18" height="4"><line x1="0" x2="18" y1="2" y2="2" stroke="hsl(var(--primary))" strokeWidth="2" /></svg>avaliado</span>
            <span className="flex items-center gap-1"><svg width="18" height="4"><line x1="0" x2="18" y1="2" y2="2" stroke="hsl(var(--primary))" strokeWidth="2" strokeDasharray="5 4" /></svg>
              projeção {pct(terra?.valorizacaoPct ?? null)}</span>
          </div>
          <p className="h-[16px] whitespace-nowrap text-right text-[9.5px] leading-[16px] text-muted-foreground" data-testid="terra-fonte">Fonte: avaliações da fazenda · AGROinBLUE</p>
        </div>
      </div>
    </div>
  );
}
