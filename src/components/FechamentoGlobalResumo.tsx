import { FechamentoFitaMeses } from '@/components/FechamentoFitaMeses';
import { TH_REGUA } from '@/components/ui/regua-tabela';
import { FUNDO_DO_RODAPE } from '@/components/ui/tabela-rola-interna';
import { useAlturaAteOFim } from '@/hooks/useAlturaAteOFim';
import { formatNum } from '@/lib/calculos/formatters';
import {
  mesComAno, mesesDoTotalDeCabecas, totalDoRebanho, type LinhaDoResumoGlobal, type ResumoGlobal, type SituacaoDoMes,
} from '@/lib/pecuaria/fechamentoGlobal';

/**
 * FECH-GLOBAL-RESUMO-01 — o Fechamento Área com o filtro em "Global": uma linha por fazenda e o caminho para os pastos
 * (mock v2 aprovado pelo Gabriel em 12/10/2026). Entra no lugar da frase "Selecione uma fazenda para o fechamento.".
 * FECH-AREA-GLOBAL-LAYOUT-01 (mock aprovado pelo Gabriel 28/11, caso Vera nov/26):
 *   · LARGURA TODA (saiu a coluna central de 838px); a tabela num quadro até o fim da janela (TABELA-ALTURA-FIXA-01), cabeçalho navy
 *     e total presos, o total no cinza dos totais (`FUNDO_DO_RODAPE`, a D1 do ROLA);
 *   · REGRA SOBERANA: uma informação por coluna — Último fechamento (mês, D4 `out/2026`) · Cabeças no fechamento (número) · Situação
 *     (cor) · Pastos a fechar (número) · "Abrir pastos ›"; o total SÓ nas colunas numéricas (D1: cabeças = soma do último fechamento de
 *     cada fazenda, o mês de cada uma no `title`);
 *   · cards no padrão da Visão geral (valor 24px negrito, unidade 12, rótulo 11 embaixo; 58px);
 *   · o rodapé longo saiu: a linha curta "Escolha a fazenda para fechar os pastos" e a LINHA inteira é o clique; a legenda dos meses
 *     virou o ⓘ do seletor (D3 a); D5: fazenda sem pastos = "Sem pastos", sem ação e sem clique.
 *
 * ⚠ SÓ DESENHA. Os números vêm prontos de `fechamentoGlobal.ts` (o mesmo critério da tela por fazenda) e do `useFechamentoGlobal`;
 *   aqui não há soma, filtro nem regra. Campo sem dono = "—".
 */

export interface ColunaDoResumo {
  chave: 'fazenda' | 'area' | 'pastos' | 'ultimo' | 'cabecas' | 'situacao' | 'afechar' | 'acao';
  rotulo: string;
  /** px; sem largura = a coluna que fica com o resto (uma só) */
  largura?: number;
  alinha: 'esquerda' | 'direita';
  /** a regra soberana: só a coluna de número tem total */
  tipo: 'texto' | 'numero';
}
export const COLUNAS_DO_RESUMO: readonly ColunaDoResumo[] = [
  /* a Fazenda é a coluna que fica com o resto (sem largura): o nome longo cabe inteiro de 1168 para cima */
  { chave: 'fazenda', rotulo: 'Fazenda', alinha: 'esquerda', tipo: 'texto' },
  { chave: 'area', rotulo: 'Área (ha)', largura: 84, alinha: 'direita', tipo: 'numero' },
  { chave: 'pastos', rotulo: 'Pastos', largura: 64, alinha: 'direita', tipo: 'numero' },
  { chave: 'ultimo', rotulo: 'Último fechamento', largura: 120, alinha: 'esquerda', tipo: 'texto' },
  { chave: 'cabecas', rotulo: 'Cabeças no fechamento', largura: 140, alinha: 'direita', tipo: 'numero' },
  { chave: 'situacao', rotulo: 'Situação', largura: 96, alinha: 'esquerda', tipo: 'texto' },
  { chave: 'afechar', rotulo: 'Pastos a fechar', largura: 104, alinha: 'direita', tipo: 'numero' },
  { chave: 'acao', rotulo: '', largura: 104, alinha: 'direita', tipo: 'texto' },
];
export const RECADO_DO_RESUMO = 'Escolha a fazenda para fechar os pastos';
export const LEGENDA_DO_RESUMO = 'Meses: verde = todas as fazendas fechadas no mês · âmbar = alguma aberta · contorno = futuro. '
  + 'Cabeças no fechamento = o último mês fechado de cada fazenda. Pastos a fechar = pastos do mês ainda não fechados.';

const CEL = 'h-[22px] px-1.5 text-[10.5px] whitespace-nowrap overflow-hidden border-b border-[#e3e7ee]';
const PE = 'sticky bottom-0 z-[2] h-[23px] px-1.5 text-[10.5px] font-semibold whitespace-nowrap overflow-hidden';
const alinhamento = (a: 'esquerda' | 'direita') => (a === 'direita' ? 'text-right tabular-nums' : 'text-left');

const SITUACAO: Record<SituacaoDoMes, { rotulo: string; cor: string }> = {
  fechado: { rotulo: 'Fechado', cor: '#3B6D11' },
  aberto: { rotulo: 'Aberto', cor: '#854F0B' },
  sem_pastos: { rotulo: 'Sem pastos', cor: '#8A94A6' },
};

export interface FechamentoGlobalResumoProps {
  resumo: ResumoGlobal | null;
  cabecas: ReadonlyMap<string, number>;
  lendo: boolean;
  lendoCabecas: boolean;
  erro: string | null;
  anoFiltro: string;
  setAnoFiltro: (ano: string) => void;
  anosDisp: string[];
  mesFiltro: number;
  setMesFiltro: (mes: number) => void;
  /** Abre a tela por fazenda, no mesmo ano e mês. */
  onAbrirFazenda: (fazendaId: string) => void;
}

/** o maior rótulo de card que cabe numa linha em 1168 (4 cards, ~216px úteis a 11px), medido no gate (fechamento-global-*@1168x640) */
export const ROTULO_MAX = 34;
/** o rótulo do card Rebanho: o mês quando todas fecharam no mesmo; meses diferentes = "últimos fechamentos" (o mês de cada fazenda vai no
 *  `title`, D1) — "último fechamento · meses diferentes" passava da largura e cortava com "…" (preparo da noite 29/11) */
export function rotuloDoRebanho(mes: string): string {
  if (mes === 'nenhum') return 'Rebanho · último fechamento';
  if (mes === 'varios') return 'Rebanho · últimos fechamentos';
  return `Rebanho · fechamento de ${mes}`;
}

function Cartao({ rotulo, valor, unidade, titulo, testId }: { rotulo: string; valor: string; unidade?: string; titulo: string; testId: string }) {
  return (
    <div className="flex h-[58px] min-w-0 flex-col justify-center gap-0.5 rounded-lg border bg-card px-3" data-testid={testId} title={titulo}>
      <span className="whitespace-nowrap text-[24px] font-bold leading-none tabular-nums">
        {valor}{unidade && <small className="ml-[3px] text-[12px] font-medium text-muted-foreground">{unidade}</small>}
      </span>
      {/* fora de tabela nada de "…" (REGRA DE CORTE): rótulo curto que cabe em 1168 (≤ ROTULO_MAX); o detalhe vai no `title` */}
      <span className="whitespace-nowrap text-[11px] text-muted-foreground" data-testid={`${testId}-rotulo`}>{rotulo}</span>
    </div>
  );
}

function textoDasCabecas(l: LinhaDoResumoGlobal, cabecas: ReadonlyMap<string, number>, lendoCabecas: boolean): string {
  if (!l.ultimo) return '—';
  const v = cabecas.get(l.fazendaId);
  if (v === undefined) return lendoCabecas ? '…' : '—';
  return formatNum(v);
}

/** "Pastos a fechar": o número do mês; sem pastos não há o que fechar ("—", nunca um zero inventado). */
const textoAFechar = (l: LinhaDoResumoGlobal): string => (l.mes.situacao === 'sem_pastos' ? '—' : formatNum(l.mes.aFechar));

export function FechamentoGlobalResumo({
  resumo, cabecas, lendo, lendoCabecas, erro, anoFiltro, setAnoFiltro, anosDisp, mesFiltro, setMesFiltro, onAbrirFazenda,
}: FechamentoGlobalResumoProps) {
  const quadro = useAlturaAteOFim();
  const rebanho = resumo ? totalDoRebanho(resumo.linhas, cabecas) : null;
  const textoDoRebanho = !rebanho || rebanho.fazendas === 0 ? '—' : rebanho.total === null ? (lendoCabecas ? '…' : '—') : formatNum(rebanho.total);
  const rotuloRebanho = rotuloDoRebanho(!rebanho || rebanho.fazendas === 0 ? 'nenhum' : rebanho.mes ? mesComAno(rebanho.mes) : 'varios');
  const mesPedido = mesComAno(`${anoFiltro}-${String(mesFiltro).padStart(2, '0')}`);
  const tituloDasCabecas = resumo ? mesesDoTotalDeCabecas(resumo.linhas) : '';

  return (
    <div className="flex min-w-0 flex-col px-3 py-2" data-testid="fechamento-global-resumo">
      <FechamentoFitaMeses anoFiltro={anoFiltro} setAnoFiltro={setAnoFiltro} anosDisp={anosDisp}
        mesFiltro={mesFiltro} setMesFiltro={setMesFiltro} statusPorMes={resumo?.statusPorMes ?? {}} legendaComoDica={LEGENDA_DO_RESUMO} />

      <header className="mt-2 grid flex-none grid-cols-4 gap-2" data-testid="cartoes-do-resumo">
        <Cartao testId="cartao-rebanho" valor={textoDoRebanho} unidade={textoDoRebanho === '—' ? undefined : 'cab'}
          rotulo={rotuloRebanho}
          titulo={tituloDasCabecas ? `Rebanho no último fechamento: ${textoDoRebanho} · ${tituloDasCabecas}` : 'Rebanho no último fechamento'} />
        <Cartao testId="cartao-area" rotulo="Área de pastos" unidade={resumo ? 'ha' : undefined}
          valor={resumo ? formatNum(resumo.totais.areaHa, 1) : lendo ? '…' : '—'} titulo="Área de pastos (ha)" />
        <Cartao testId="cartao-pastos" rotulo="Pastos" valor={resumo ? formatNum(resumo.totais.pastos) : lendo ? '…' : '—'} titulo="Pastos" />
        <Cartao testId="cartao-fechamento" rotulo={`Fechamento do mês · ${mesPedido}`}
          valor={resumo ? formatNum(resumo.fechamentoDoMes.fechadas) : lendo ? '…' : '—'}
          unidade={resumo ? `de ${resumo.fechamentoDoMes.comPastos} fazendas` : undefined}
          titulo={resumo ? `Fechamento de ${mesPedido}: ${resumo.fechamentoDoMes.fechadas} de ${resumo.fechamentoDoMes.comPastos} fazendas` : 'Fechamento do mês'} />
      </header>

      {/* Lugar reservado do recado (18px): existe sempre — o recado curto, a leitura ou o erro. */}
      <div className="flex h-[18px] flex-none items-center text-[11px]" data-testid="recado-do-resumo">
        {erro ? <span className="truncate text-destructive" role="alert" title={erro}>{erro}</span>
          : lendo ? <span className="text-muted-foreground">Lendo os fechamentos…</span>
            : <span className="text-muted-foreground">{RECADO_DO_RESUMO}</span>}
      </div>

      <div ref={quadro.ref} className="min-h-0 overflow-auto rounded-lg border border-border bg-card" style={{ height: quadro.altura }}
        data-testid="quadro-do-resumo">
        <table className="w-full table-fixed border-separate border-spacing-0" data-testid="tabela-do-resumo">
          <colgroup>
            {COLUNAS_DO_RESUMO.map(c => <col key={c.chave} style={c.largura ? { width: c.largura } : undefined} />)}
          </colgroup>
          <thead className="sticky top-0 z-[2]">
            <tr>
              {COLUNAS_DO_RESUMO.map(c => <th key={c.chave} className={`${TH_REGUA} bg-primary px-1.5 ${alinhamento(c.alinha)}`}>{c.rotulo}</th>)}
            </tr>
          </thead>
          <tbody>
            {(resumo?.linhas ?? []).map(l => {
              const sit = SITUACAO[l.mes.situacao];
              const clicavel = l.mes.situacao !== 'sem_pastos';
              const cab = textoDasCabecas(l, cabecas, lendoCabecas);
              return (
                <tr key={l.fazendaId} data-testid="linha-fazenda" data-situacao={l.mes.situacao} data-clicavel={clicavel ? 'sim' : 'nao'}
                  className={clicavel ? 'group cursor-pointer hover:bg-[#f1f5fb]' : undefined}
                  title={clicavel ? `Abrir ${l.nome} — fechar os pastos de ${mesPedido}` : undefined}
                  onClick={clicavel ? () => onAbrirFazenda(l.fazendaId) : undefined}>
                  <td className={`${CEL} text-left font-medium text-ellipsis`} title={l.nome} data-testid="cel-fazenda">{l.nome}</td>
                  <td className={`${CEL} text-right tabular-nums`} data-testid="cel-area">{formatNum(l.areaHa, 1)}</td>
                  <td className={`${CEL} text-right tabular-nums`} data-testid="cel-pastos">{formatNum(l.pastos)}</td>
                  <td className={`${CEL} text-left tabular-nums`} data-testid="cel-ultimo">{l.ultimo ? mesComAno(l.ultimo.anoMes) : '—'}</td>
                  <td className={`${CEL} text-right tabular-nums`} data-testid="cel-cabecas"
                    title={l.ultimo ? `${cab} cab em ${mesComAno(l.ultimo.anoMes)}` : undefined}>{cab}</td>
                  <td className={`${CEL} text-left`} style={{ color: sit.cor }} data-testid="cel-situacao">
                    <span className="inline-flex items-center gap-[5px]">
                      <i aria-hidden className="inline-block h-[7px] w-[7px] rounded-full" style={{ background: sit.cor }} />{sit.rotulo}
                    </span>
                  </td>
                  <td className={`${CEL} text-right tabular-nums`} data-testid="cel-afechar">{textoAFechar(l)}</td>
                  <td className={`${CEL} text-right`} data-testid="cel-acao">
                    {clicavel && (
                      <span className="font-semibold text-primary underline-offset-2 group-hover:underline" data-testid="abrir-fazenda">
                        {l.mes.situacao === 'fechado' ? 'Ver pastos ›' : 'Abrir pastos ›'}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
            {resumo && resumo.linhas.length === 0 && (
              <tr><td colSpan={COLUNAS_DO_RESUMO.length} className={`${CEL} text-left text-muted-foreground`}>Nenhuma fazenda ativa.</td></tr>
            )}
          </tbody>
          {resumo && resumo.linhas.length > 0 && (
            <tfoot data-testid="rodape-do-resumo">
              <tr>
                <td className={`${PE} text-left`} style={{ background: FUNDO_DO_RODAPE }}>
                  Total · {resumo.linhas.length} {resumo.linhas.length === 1 ? 'fazenda' : 'fazendas'}
                </td>
                <td className={`${PE} text-right tabular-nums`} style={{ background: FUNDO_DO_RODAPE }} data-testid="total-area">{formatNum(resumo.totais.areaHa, 1)}</td>
                <td className={`${PE} text-right tabular-nums`} style={{ background: FUNDO_DO_RODAPE }} data-testid="total-pastos">{formatNum(resumo.totais.pastos)}</td>
                <td className={PE} style={{ background: FUNDO_DO_RODAPE }} data-testid="total-ultimo" />
                <td className={`${PE} text-right tabular-nums`} style={{ background: FUNDO_DO_RODAPE }} data-testid="total-cabecas"
                  title={tituloDasCabecas}>{textoDoRebanho}</td>
                <td className={PE} style={{ background: FUNDO_DO_RODAPE }} data-testid="total-situacao" />
                <td className={`${PE} text-right tabular-nums`} style={{ background: FUNDO_DO_RODAPE }} data-testid="total-afechar">{formatNum(resumo.totais.aFechar)}</td>
                <td className={PE} style={{ background: FUNDO_DO_RODAPE }} />
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
