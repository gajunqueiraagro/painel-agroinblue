/**
 * FIN-EXPORT-PDF-02 v2 (Chat 03/12 08:02; v1 NÃO aprovado, Gabriel 07:41) — o PDF do Exportar de Lançamentos, A4 PAISAGEM.
 * Gera o documento a partir de linhas JÁ RESOLVIDAS (nomes, apelido da conta, código da fazenda, forma efetiva, a cor do ponto do banco):
 * a tela/o exportador resolve, este módulo só desenha — a mesma entrada serve ao botão e à bancada do mock.
 *   (1) as colunas na REGRA do Financeiro, com as 3 datas (Comp. · Venc. · Pgto., a 6,8 < o texto 7,5) e depois Descrição · Fornecedor ·
 *       Subcentro · Conta (apelido) · Faz. (código) · Valor · Doc. ("NF 000.000.000", com o NF) · Forma (ponto de cor + sigla) · Status;
 *   (2) o LOGO pequeno no cabeçalho, os filtros e as CONTAS filtradas numa linha;
 *   (3) os GRÁFICOS numa faixa no topo (GRAFICOS-PADRAO-01: entrada azul, saída vermelha): Entradas × Saídas por mês (só com 2+ meses) e
 *       Saídas por subcentro (barras, top 8);
 *   (4) subtotal pelo mês da data escolhida ("Data por") ou, com `subtotalPorConta`, por conta; o Total no fim;
 *   (5) o RODAPÉ com a legenda das cores do ponto da Forma (a regra do banco `_fn_pronto_cor`) e a contagem do que falta.
 * Descrição longa corta com "…" (D2 do v1): uma linha por lançamento.
 */
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { PALETA } from '@/lib/pdf/pdfChassi';

type RGB = [number, number, number];
export type CorDoPonto = 'verde' | 'ambar' | 'vermelho' | 'cinza' | null;

export interface LinhaDoPdf {
  comp: string | null; venc: string | null; pgto: string | null;   // 'aaaa-mm-dd'
  descricao: string; fornecedor: string; subcentro: string;
  conta: string; contaNome: string; faz: string;
  /** com sinal: + entrada, − saída */
  valor: number;
  doc: string; forma: string; cor: CorDoPonto;
  /** o código do que falta (`falta_boleto`, `falta_forma`…), da regra do banco; nulo = nada */
  falta: string | null;
  status: string;
}
export interface CabecalhoDoPdf { cliente: string; periodo: string; dataPor: string; filtros: string; contas: string; emitido: string }
export interface OpcoesDoPdf { dimensao: 'comp' | 'venc' | 'pgto'; subtotalPorConta?: boolean }

const W = 297, H = 210, M = 10;
const AZUL: RGB = [30, 58, 95];
const VERMELHO: RGB = [192, 38, 38];
const VERDE: RGB = [22, 128, 61];
const COR_PONTO: Record<Exclude<CorDoPonto, null>, RGB> = { verde: [22, 163, 74], ambar: [217, 119, 6], vermelho: [220, 38, 38], cinza: [148, 163, 184] };
const COR_STATUS: Record<string, RGB> = { previsto: [100, 116, 139], programado: [37, 99, 235], agendado: [124, 58, 237], realizado: [22, 128, 61] };
const ROTULO_STATUS: Record<string, string> = { previsto: 'Previsto', programado: 'Programado', agendado: 'Agendado', realizado: 'Realizado', conciliado: 'Conciliado' };
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const FALTA: Record<string, [string, string]> = { falta_boleto: ['boleto', 'boletos'], falta_forma: ['forma', 'formas'], falta_holerite: ['holerite', 'holerites'],
  falta_chave: ['chave Pix', 'chaves Pix'], falta_dados_bancarios: ['dado bancário', 'dados bancários'], falta_nota: ['nota', 'notas'], falta_outro: ['outro', 'outros'] };

export const dataCurta = (d: string | null) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(2, 4)}` : '—');
export const brl = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/* o hífen ASCII: o '−' (U+2212) não existe na Helvetica do jsPDF e saía como aspas */
export const comSinal = (v: number) => `${v < 0 ? '-' : '+'}${brl(Math.abs(v))}`;
const mesDe = (d: string | null) => (d ? `${MESES[Number(d.slice(5, 7)) - 1]}/${d.slice(0, 4)}` : 'sem data');
const chaveMes = (d: string | null) => (d ? d.slice(0, 7) : '9999-99');

/** As faltas contadas por tipo, para o rodapé ("faltam 23 boletos · 6 formas"). PURA. */
export function contagemDasFaltas(linhas: readonly LinhaDoPdf[]): string {
  const n = new Map<string, number>();
  for (const l of linhas) if (l.falta) n.set(l.falta, (n.get(l.falta) ?? 0) + 1);
  const partes = [...n.entries()].sort((a, b) => b[1] - a[1]).map(([k, q]) => `${q} ${(FALTA[k] ?? [k.replace('falta_', ''), k.replace('falta_', '')])[q === 1 ? 0 : 1]}`);
  const total = [...n.values()].reduce((a, b) => a + b, 0);
  return partes.length ? `${total === 1 ? 'falta' : 'faltam'} ${partes.join(' · ')}` : 'nada faltando';
}

/** Entradas e saídas por mês da data escolhida (para o gráfico). PURA. */
export function porMes(linhas: readonly LinhaDoPdf[], dim: OpcoesDoPdf['dimensao']): { mes: string; ent: number; sai: number }[] {
  const m = new Map<string, { mes: string; ent: number; sai: number }>();
  for (const l of linhas) {
    const d = l[dim];
    const k = chaveMes(d);
    const g = m.get(k) ?? { mes: mesDe(d), ent: 0, sai: 0 };
    if (l.valor >= 0) g.ent += l.valor; else g.sai += -l.valor;
    m.set(k, g);
  }
  return [...m.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, g]) => g);
}

/** As saídas por subcentro, as 8 maiores (o resto em "outros"). PURA. */
export function saidasPorSubcentro(linhas: readonly LinhaDoPdf[]): { nome: string; valor: number }[] {
  const m = new Map<string, number>();
  for (const l of linhas) if (l.valor < 0) m.set(l.subcentro || '—', (m.get(l.subcentro || '—') ?? 0) - l.valor);
  const ord = [...m.entries()].sort((a, b) => b[1] - a[1]);
  const top = ord.slice(0, 8).map(([nome, valor]) => ({ nome, valor }));
  const resto = ord.slice(8).reduce((s, [, v]) => s + v, 0);
  return resto > 0 ? [...top, { nome: `outros (${ord.length - 8})`, valor: resto }] : top;
}

function cortar(doc: jsPDF, texto: string, largura: number): string {
  if (doc.getTextWidth(texto) <= largura) return texto;
  let t = texto;
  while (t.length > 1 && doc.getTextWidth(`${t}…`) > largura) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

function cabecalho(doc: jsPDF, cab: CabecalhoDoPdf, logo: { data: string; w: number; h: number } | null): number {
  let x = M;
  if (logo) { doc.addImage(logo.data, 'PNG', M, 7, logo.w, logo.h); x = M + logo.w + 4; }
  doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor(...AZUL);
  doc.text(`Lançamentos · ${cab.cliente}`, x, 11.5);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(...PALETA.CINZA_TEXTO);
  doc.text(`${cab.periodo} · Data por: ${cab.dataPor}`, x, 16);
  doc.setFontSize(7); doc.setTextColor(...PALETA.CINZA_MEDIO);
  doc.text(cortar(doc, `Filtros: ${cab.filtros} · Contas: ${cab.contas}`, W - M - x - 60), x, 20);
  doc.text(cab.emitido, W - M, 11.5, { align: 'right' });
  doc.setDrawColor(176, 138, 58); doc.setLineWidth(0.5); doc.line(M, 23, W - M, 23);
  return 26;
}

function resumo(doc: jsPDF, linhas: readonly LinhaDoPdf[], y: number): number {
  const ent = linhas.filter((l) => l.valor >= 0).reduce((s, l) => s + l.valor, 0);
  const sai = linhas.filter((l) => l.valor < 0).reduce((s, l) => s - l.valor, 0);
  const porSt = new Map<string, number>();
  for (const l of linhas) porSt.set(l.status, (porSt.get(l.status) ?? 0) + 1);
  doc.setFillColor(...PALETA.CARD_KPI_BG); doc.setDrawColor(...PALETA.LINHA_SEPARADORA); doc.setLineWidth(0.1);
  doc.rect(M, y, W - 2 * M, 11, 'FD');
  const itens: [string, string, RGB][] = [
    ['Entradas', `+${brl(ent)}`, VERDE], ['Saídas', `-${brl(sai)}`, VERMELHO], ['Resultado', comSinal(ent - sai), ent - sai >= 0 ? VERDE : VERMELHO],
    ['Lançamentos', String(linhas.length), AZUL],
  ];
  let x = M + 4;
  for (const [r, v, c] of itens) {
    doc.setFont('helvetica', 'normal'); doc.setFontSize(6.8); doc.setTextColor(...PALETA.CINZA_MEDIO); doc.text(r, x, y + 4);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(...c); doc.text(v, x, y + 9);
    x += 44;
  }
  for (const st of ['previsto', 'programado', 'agendado', 'realizado']) {
    const q = porSt.get(st); if (!q) continue;
    doc.setFillColor(...(COR_STATUS[st] ?? AZUL)); doc.circle(x + 1, y + 6.5, 1, 'F');
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(...PALETA.CINZA_TEXTO);
    doc.text(`${ROTULO_STATUS[st]} ${q}`, x + 3.5, y + 7.5);
    x += 26;
  }
  return y + 13;
}

function graficos(doc: jsPDF, linhas: readonly LinhaDoPdf[], dim: OpcoesDoPdf['dimensao'], y: number): number {
  const meses = porMes(linhas, dim);
  const subs = saidasPorSubcentro(linhas);
  const altura = 40;
  const comMeses = meses.length >= 2;
  const larg1 = comMeses ? 118 : 0;
  const x2 = comMeses ? M + larg1 + 6 : M;
  const larg2 = W - M - x2;
  doc.setDrawColor(...PALETA.LINHA_SEPARADORA); doc.setLineWidth(0.1);
  if (comMeses) {
    doc.rect(M, y, larg1, altura);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5); doc.setTextColor(...AZUL); doc.text('Entradas × Saídas por mês', M + 2, y + 4);
    const maior = Math.max(1, ...meses.flatMap((m) => [m.ent, m.sai]));
    const base = y + altura - 6, alto = altura - 14;
    const passo = (larg1 - 8) / meses.length;
    meses.forEach((m, i) => {
      const cx = M + 4 + i * passo;
      const bw = Math.min(9, passo / 3);
      const he = (m.ent / maior) * alto, hs = (m.sai / maior) * alto;
      doc.setFillColor(37, 99, 235); if (he > 0) doc.rect(cx + passo / 2 - bw - 0.5, base - he, bw, he, 'F');
      doc.setFillColor(...VERMELHO); if (hs > 0) doc.rect(cx + passo / 2 + 0.5, base - hs, bw, hs, 'F');
      doc.setFont('helvetica', 'normal'); doc.setFontSize(6.5); doc.setTextColor(...PALETA.CINZA_TEXTO);
      doc.text(m.mes, cx + passo / 2, base + 3.5, { align: 'center' });
      doc.setFontSize(5.8);
      if (m.sai > 0) doc.text(brl(m.sai).replace(/,\d\d$/, ''), cx + passo / 2 + 0.5 + bw / 2, base - hs - 1, { align: 'center' });
      if (m.ent > 0) doc.text(brl(m.ent).replace(/,\d\d$/, ''), cx + passo / 2 - 0.5 - bw / 2, base - he - 1, { align: 'center' });
    });
    doc.setDrawColor(...PALETA.CINZA_MEDIO); doc.line(M + 3, base, M + larg1 - 3, base);
    doc.setFillColor(37, 99, 235); doc.rect(M + larg1 - 42, y + 2, 2.5, 2.5, 'F');
    doc.setFontSize(6.5); doc.text('entradas', M + larg1 - 38.5, y + 4.2);
    doc.setFillColor(...VERMELHO); doc.rect(M + larg1 - 22, y + 2, 2.5, 2.5, 'F'); doc.text('saídas', M + larg1 - 18.5, y + 4.2);
  }
  doc.setDrawColor(...PALETA.LINHA_SEPARADORA); doc.rect(x2, y, larg2, altura);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5); doc.setTextColor(...AZUL);
  doc.text(comMeses ? 'Saídas por subcentro (as 8 maiores)' : 'Saídas por subcentro (as 8 maiores) · um mês só: sem o gráfico por mês', x2 + 2, y + 4);
  const maior = Math.max(1, ...subs.map((s) => s.valor));
  const linhaH = (altura - 8) / Math.max(subs.length, 1);
  const rotW = 62, valW = 22, barW = larg2 - rotW - valW - 8;
  subs.forEach((s, i) => {
    const ly = y + 6.5 + i * linhaH;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(6.5); doc.setTextColor(...PALETA.CINZA_TEXTO);
    doc.text(cortar(doc, s.nome, rotW - 2), x2 + 2, ly + linhaH * 0.65);
    doc.setFillColor(...VERMELHO); doc.rect(x2 + 2 + rotW, ly + linhaH * 0.15, Math.max(0.5, (s.valor / maior) * barW), linhaH * 0.7, 'F');
    doc.text(brl(s.valor), x2 + larg2 - 2, ly + linhaH * 0.65, { align: 'right' });
  });
  return y + altura + 3;
}

function rodape(doc: jsPDF, faltas: string): void {
  const n = doc.getNumberOfPages();
  for (let p = 1; p <= n; p++) {
    doc.setPage(p);
    const y = H - 8.5;   // 1ª linha: a legenda; 2ª: o que falta e a página
    doc.setDrawColor(...PALETA.LINHA_SEPARADORA); doc.setLineWidth(0.1); doc.line(M, y - 4, W - M, y - 4);
    let x = M;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(6.5); doc.setTextColor(...PALETA.CINZA_TEXTO);
    doc.text('O ponto da Forma:', x, y); x += 21;
    doc.setFont('helvetica', 'normal');
    for (const [c, t] of [['verde', 'pronto para pagar'], ['ambar', 'falta algo (boleto, nota/recibo, forma, chave Pix, holerite)'],
      ['vermelho', 'falta e vence em até 2 dias ou já venceu'], ['cinza', 'previsão'], [null, 'sem ponto = pago']] as [CorDoPonto, string][]) {
      if (c) { doc.setFillColor(...COR_PONTO[c]); doc.circle(x + 0.9, y - 0.9, 0.9, 'F'); x += 2.6; }
      doc.text(t, x, y); x += doc.getTextWidth(t) + 4;
    }
    doc.setFont('helvetica', 'bold'); doc.text(faltas, M, y + 3.6);
    doc.setFont('helvetica', 'normal'); doc.setTextColor(...PALETA.CINZA_RODAPE);
    doc.text(`AGROinBLUE · Lançamentos · pág. ${p}/${n}`, W - M, y + 3.6, { align: 'right' });
  }
}

/** O PDF dos lançamentos (A4 paisagem). `logo`: o PNG do logo compacto em base64 e a medida em mm. */
export function pdfDosLancamentos(linhas: readonly LinhaDoPdf[], cab: CabecalhoDoPdf, opts: OpcoesDoPdf,
  logo: { data: string; w: number; h: number } | null = null): jsPDF {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  let y = cabecalho(doc, cab, logo);
  y = resumo(doc, linhas, y);
  y = graficos(doc, linhas, opts.dimensao, y);

  /* os grupos: por mês da data escolhida, ou por conta */
  const grupos = new Map<string, { titulo: string; linhas: LinhaDoPdf[] }>();
  const ord = [...linhas].sort((a, b) => (a[opts.dimensao] ?? '9').localeCompare(b[opts.dimensao] ?? '9'));
  for (const l of ord) {
    const k = opts.subtotalPorConta ? `${l.conta}|${l.contaNome}` : chaveMes(l[opts.dimensao]);
    const titulo = opts.subtotalPorConta ? `${l.contaNome || 'sem conta'}` : mesDe(l[opts.dimensao]);
    const g = grupos.get(k) ?? { titulo, linhas: [] };
    g.linhas.push(l); grupos.set(k, g);
  }
  const chaves = [...grupos.keys()].sort();
  const body: (string | { content: string; colSpan?: number; styles?: Record<string, unknown> })[][] = [];
  const meta: ({ tipo: 'linha'; l: LinhaDoPdf } | { tipo: 'sub' } | { tipo: 'total' })[] = [];
  for (const k of chaves) {
    const g = grupos.get(k);
    if (!g) continue;
    for (const l of g.linhas) {
      body.push([dataCurta(l.comp), dataCurta(l.venc), dataCurta(l.pgto), l.descricao, l.fornecedor || '—', l.subcentro || '—', l.conta || '—',
        l.faz || '—', comSinal(l.valor), l.doc || '—', l.forma || '—', ROTULO_STATUS[l.status] ?? l.status]);
      meta.push({ tipo: 'linha', l });
    }
    if (chaves.length > 1) {
      const s = g.linhas.reduce((t, l) => t + l.valor, 0);
      body.push([{ content: `Subtotal · ${g.titulo} · ${g.linhas.length} lanç.`, colSpan: 8 }, comSinal(s), { content: '', colSpan: 3 }]);
      meta.push({ tipo: 'sub' });
    }
  }
  const total = linhas.reduce((t, l) => t + l.valor, 0);
  body.push([{ content: `Total · ${linhas.length} lançamentos`, colSpan: 8 }, comSinal(total), { content: '', colSpan: 3 }]);
  meta.push({ tipo: 'total' });

  const larg = [13, 13, 13, 54, 43, 37, 18, 10, 22, 21, 15, 18];   // = 277 mm (Status 18: "Programado" inteiro)
  autoTable(doc, {
    startY: y, margin: { left: M, right: M, top: 14, bottom: 16 },
    head: [['Comp.', 'Venc.', 'Pgto.', 'Descrição', 'Fornecedor', 'Subcentro', 'Conta', 'Faz.', 'Valor', 'Doc.', 'Forma', 'Status']],
    body, theme: 'plain', rowPageBreak: 'avoid',
    styles: { fontSize: 7.5, cellPadding: { top: 1.1, bottom: 1.1, left: 1.2, right: 1.2 }, overflow: 'ellipsize', textColor: [40, 40, 40], minCellHeight: 5 },
    headStyles: { fillColor: AZUL, textColor: PALETA.BRANCO, fontStyle: 'bold', fontSize: 7.2 },
    columnStyles: Object.fromEntries(larg.map((w, i) => [i, { cellWidth: w }])),
    didParseCell: (d) => {
      if (d.section !== 'body') { if (d.column.index === 8) d.cell.styles.halign = 'right'; return; }
      const m = meta[d.row.index];
      if (!m) return;
      if (m.tipo !== 'linha') {
        d.cell.styles.fontStyle = 'bold';
        d.cell.styles.fillColor = m.tipo === 'total' ? AZUL : [232, 238, 246];
        d.cell.styles.textColor = m.tipo === 'total' ? PALETA.BRANCO : AZUL;
        if (d.column.index === 8) d.cell.styles.halign = 'right';
        return;
      }
      if (d.row.index % 2 === 1) d.cell.styles.fillColor = PALETA.ZEBRA_CLARA;
      if (d.column.index <= 2 || d.column.index === 5 || d.column.index === 6 || d.column.index === 7 || d.column.index === 9) {
        d.cell.styles.fontSize = 6.8; d.cell.styles.textColor = [100, 100, 100];
      }
      if (d.column.index === 8) { d.cell.styles.halign = 'right'; d.cell.styles.fontStyle = 'bold'; d.cell.styles.textColor = m.l.valor < 0 ? VERMELHO : VERDE; }
      if (d.column.index === 10) d.cell.styles.cellPadding = { top: 1.1, bottom: 1.1, left: 4, right: 1.2 };
      if (d.column.index === 11) { d.cell.styles.textColor = COR_STATUS[m.l.status] ?? AZUL; d.cell.styles.fontSize = 6.8; }
    },
    didDrawCell: (d) => {
      if (d.section !== 'body' || d.column.index !== 10) return;
      const m = meta[d.row.index];
      if (!m || m.tipo !== 'linha' || !m.l.cor) return;
      doc.setFillColor(...COR_PONTO[m.l.cor]);
      doc.circle(d.cell.x + 2.1, d.cell.y + d.cell.height / 2, 0.95, 'F');
    },
    didDrawPage: () => {
      /* da 2ª página em diante, o nome do relatório no alto (o cabeçalho da tabela repete sozinho) */
      if (doc.getCurrentPageInfo().pageNumber > 1) {
        doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(...AZUL);
        doc.text(`Lançamentos · ${cab.cliente} · ${cab.periodo}`, M, 9);
      }
    },
  });
  rodape(doc, contagemDasFaltas(linhas));
  return doc;
}
