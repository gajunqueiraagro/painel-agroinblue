/**
 * FOLHA-EXPORTAR-01 (opção A, Gabriel 28/11 09:28) — o RELATÓRIO da Folha do mês (o "Exportar ▾": PDF e Excel), montado SÓ com o que o
 * banco já devolve: `fn_folha_mes` (o mês e, mês a mês, o ano), `fn_folha_funcionarios_lista` (cargo e fazenda pela atuação) e
 * `fn_folha_ferias_lista`. Uma regra para os dois formatos: o PDF e o Excel desenham ESTAS linhas.
 * ⚠ NADA SE ESTIMA: a divisão salários · adiantamentos · férias · 13º · encargos e a parte de cada lado do rateio NÃO existem em leitura
 *   nenhuma — ficam de fora (entram com o RATEIO-NO-LANCAMENTO-01). Valor ausente = "—", nunca zero.
 * ⚠ OS TOTAIS SÃO OS DO BANCO (`totais` da `fn_folha_mes`); o "por fazenda" só AGRUPA as linhas pelo MESMO rótulo da coluna Fazenda da tela
 *   (`rotuloDaFazenda`), em centavos — e a soma dos grupos é provada igual ao total do banco no teste.
 */
import { situacaoDaLinha, pagoEm, TIPOS_DA_FOLHA, type FolhaDoMes, type TipoDaFolha } from '@/lib/folha/folhaMes';
import { situacaoDeFerias, type FeriasDaFolha } from '@/lib/folha/folhaFerias';
import { competenciaBR, dataBR, n2, type FuncionarioDaLista } from '@/lib/folha/folhaTela';
import { rotuloDaFazenda, type CodigoDaFazenda } from '@/lib/folha/fazendaDaAtuacao';

export const NOTA_DO_QUE_FALTA = 'A divisão por tipo (salários, adiantamentos, férias, 13º, encargos) e a parte de cada lado do rateio entram quando o rateio tiver a regra única (em preparo).';
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

export interface MesDoAno { competencia: string; pessoas: number | null; previsto: number | null; recibo: number | null }
export interface EntradaDoRelatorio {
  cliente: string; folha: FolhaDoMes; funcionarios: readonly FuncionarioDaLista[]; codigo: CodigoDaFazenda;
  meses: readonly MesDoAno[]; ferias: FeriasDaFolha | null; emitidoEm: string;
}
export interface RelatorioDaFolha {
  arquivo: string; titulo: string; subtitulo: string; emitido: string;
  kpis: Array<{ rotulo: string; valor: string }>;
  funcionarios: { cabecalho: string[]; linhas: string[][]; total: string[] };
  fazendas: { cabecalho: string[]; linhas: string[][]; total: string[] };
  ano: { titulo: string; cabecalho: string[]; linhas: string[][]; barras: Array<{ mes: string; valor: number | null; recibo: number | null }> };
  documentos: { cabecalho: string[]; linhas: string[][] };
  ferias: { cabecalho: string[]; linhas: string[][] } | null;
  nota: string;
}

const v = (x: number | null | undefined): string => (x == null ? '—' : n2(x));
const cent = (x: number | null): number => (x == null ? 0 : Math.round(x * 100));
const dosCent = (c: number): number => c / 100;
const rotuloDoTipo = (t: TipoDaFolha): string => TIPOS_DA_FOLHA.find(o => o.valor === t)?.rotulo ?? 'Mensal';
const slug = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').toLowerCase() || 'folha';

export function montarRelatorioDaFolha(e: EntradaDoRelatorio): RelatorioDaFolha {
  const f = e.folha;
  const porId = new Map(e.funcionarios.map(x => [x.id, x]));
  const fazendaDe = (id: string) => rotuloDaFazenda(porId.get(id)?.atuacao ?? [], e.codigo);
  const linhas = [...f.linhas].sort((a, b) => fazendaDe(a.funcionario_id).localeCompare(fazendaDe(b.funcionario_id), 'pt-BR') || a.nome.localeCompare(b.nome, 'pt-BR'));
  const t = f.totais;
  const recibos = f.documentos.recibos;

  /* por fazenda: o MESMO rótulo da coluna Fazenda (uma pessoa em várias = "3M +1", o grupo dela); a soma em centavos */
  const grupos = new Map<string, { n: number; previsto: number; recibo: number; dif: number; temPrevisto: boolean; temRecibo: boolean; temDif: boolean }>();
  for (const l of linhas) {
    const k = fazendaDe(l.funcionario_id);
    const g = grupos.get(k) ?? { n: 0, previsto: 0, recibo: 0, dif: 0, temPrevisto: false, temRecibo: false, temDif: false };
    g.n += 1; g.previsto += cent(l.previsto); g.recibo += cent(l.recibo); g.dif += cent(l.diferenca);
    g.temPrevisto ||= l.previsto != null; g.temRecibo ||= l.recibo != null; g.temDif ||= l.diferenca != null;
    grupos.set(k, g);
  }

  const ano = f.competencia.slice(0, 4);
  return {
    arquivo: `folha_${slug(e.cliente)}_${f.competencia}${f.tipo === 'mensal' ? '' : `_${f.tipo}`}`,
    titulo: `Folha do mês · ${competenciaBR(f.competencia)}${f.tipo === 'mensal' ? '' : ` · ${rotuloDoTipo(f.tipo)}`}`,
    subtitulo: `${e.cliente} · todas as fazendas`,
    emitido: `Emitido em ${e.emitidoEm}`,
    kpis: [
      { rotulo: 'Funcionários', valor: String(t.pessoas) },
      { rotulo: 'Previsto', valor: v(t.previsto) },
      { rotulo: 'Recibos', valor: v(t.recibo) },
      { rotulo: 'Diferença', valor: v(t.diferenca) },
      { rotulo: 'Recibos chegados', valor: recibos.de != null ? `${recibos.n ?? 0} de ${recibos.de}` : '—' },
      { rotulo: 'Confere', valor: `${t.confere} de ${t.pessoas}` },
    ],
    funcionarios: {
      cabecalho: ['Funcionário', 'Faz.', 'Cargo', 'Previsto', 'Recibo', 'Diferença', 'Pago em', 'Situação'],
      linhas: linhas.map(l => {
        const p = porId.get(l.funcionario_id);
        const pago = pagoEm(l);
        return [l.nome, fazendaDe(l.funcionario_id), p?.cargo ?? '—', v(l.previsto), v(l.recibo), v(l.diferenca), pago ? dataBR(pago) : '—', situacaoDaLinha(l).texto];
      }),
      total: [`Total · ${t.pessoas} ${t.pessoas === 1 ? 'funcionário' : 'funcionários'}`, '', '', v(t.previsto), v(t.recibo), v(t.diferenca), '', ''],
    },
    fazendas: {
      cabecalho: ['Fazenda', 'Func.', 'Previsto', 'Recibo', 'Diferença'],
      linhas: [...grupos.entries()].map(([k, g]) => [k, String(g.n), g.temPrevisto ? n2(dosCent(g.previsto)) : '—', g.temRecibo ? n2(dosCent(g.recibo)) : '—', g.temDif ? n2(dosCent(g.dif)) : '—']),
      total: ['Total', String(t.pessoas), v(t.previsto), v(t.recibo), v(t.diferenca)],
    },
    ano: {
      titulo: `Folha por mês · ${ano} · mensal`,
      cabecalho: ['Mês', 'Funcionários', 'Previsto', 'Recibo'],
      linhas: e.meses.map(m => [`${MESES[Number(m.competencia.slice(5, 7)) - 1] ?? m.competencia}/${m.competencia.slice(0, 4)}`, m.pessoas == null ? '—' : String(m.pessoas), v(m.previsto), v(m.recibo)]),
      barras: e.meses.map(m => ({ mes: MESES[Number(m.competencia.slice(5, 7)) - 1] ?? m.competencia, valor: m.previsto, recibo: m.recibo })),
    },
    documentos: {
      cabecalho: ['Documento', 'Situação', 'Vencimento', 'Valor'],
      linhas: [
        ...[{ rotulo: 'Espelho da folha', d: f.documentos.espelho }, { rotulo: 'Guia FGTS', d: f.documentos.guia_fgts }, { rotulo: 'Guia INSS', d: f.documentos.guia_inss }]
          .map(({ rotulo, d }) => [rotulo, d.chegou ? 'Chegou' : 'Falta', dataBR(d.vencimento), v(d.valor)]),
        ['Recibos', recibos.de != null ? `${recibos.n ?? 0} de ${recibos.de}` : (recibos.chegou ? 'Chegou' : 'Falta'), '—', '—'],
      ],
    },
    ferias: e.ferias ? {
      cabecalho: ['Funcionário', 'Período aquisitivo', 'Tirar até', 'Direito', 'Tirou', 'Saldo', 'Situação'],
      linhas: [...e.ferias.linhas].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')).map(l => [
        l.nome, l.aquisitivo_inicio || l.aquisitivo_fim ? `${dataBR(l.aquisitivo_inicio)} a ${dataBR(l.aquisitivo_fim)}` : '—', dataBR(l.tirar_ate),
        l.direito == null ? '—' : String(l.direito), l.tirou == null ? '—' : String(l.tirou), l.saldo == null ? '—' : String(l.saldo), situacaoDeFerias(l).texto]),
    } : null,
    nota: NOTA_DO_QUE_FALTA,
  };
}

/** As competências do ano da folha (jan → a do relatório): o gráfico só vai até o mês escolhido */
export function competenciasDoAno(competencia: string): string[] {
  const ano = competencia.slice(0, 4); const ate = Number(competencia.slice(5, 7));
  return Array.from({ length: ate }, (_x, i) => `${ano}-${String(i + 1).padStart(2, '0')}`);
}

/** O Excel: uma aba por bloco, as MESMAS linhas do PDF */
export function planilhaDoRelatorio(r: RelatorioDaFolha): { filename: string; sheets: Array<{ name: string; mode: 'aoa'; rows: string[][]; cols: Array<{ wch: number }> }> } {
  const aba = (name: string, cab: string[], rows: string[][], larguras: number[]) => ({ name, mode: 'aoa' as const, rows: [cab, ...rows], cols: larguras.map(wch => ({ wch })) });
  const sheets = [
    aba('Funcionários', r.funcionarios.cabecalho, [...r.funcionarios.linhas, r.funcionarios.total], [34, 8, 24, 13, 13, 13, 11, 20]),
    aba('Por fazenda', r.fazendas.cabecalho, [...r.fazendas.linhas, r.fazendas.total], [16, 7, 13, 13, 13]),
    aba('Por mês', r.ano.cabecalho, r.ano.linhas, [10, 13, 13, 13]),
    aba('Documentos', r.documentos.cabecalho, r.documentos.linhas, [20, 12, 12, 13]),
  ];
  if (r.ferias) sheets.push(aba('Férias', r.ferias.cabecalho, r.ferias.linhas, [34, 24, 11, 8, 8, 8, 18]));
  return { filename: `${r.arquivo}.xlsx`, sheets };
}
