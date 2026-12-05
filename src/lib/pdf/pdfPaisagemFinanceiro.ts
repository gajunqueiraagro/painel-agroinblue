/**
 * O CHASSI DOS PDFs FINANCEIROS EM PAISAGEM (A4) — saiu do FIN-EXPORT-PDF-02 (`pdfLancamentos.ts`, Code 3) para os Financiamentos
 * (FINANC-PRO-02 · Exportar PDF, Chat 03/12 12:18: "reusar o motor/estilo") usarem O MESMO: medida da página, as cores, a REGRA DE COR
 * (saída/negativo VERMELHO, entrada VERDE), os números, o corte com "…", o CABEÇALHO (logo · título · 2 linhas · emitido · filete dourado)
 * e o RODAPÉ (filete · legenda de quem chama · o texto da esquerda · "AGROinBLUE · <nome> · pág. N/M").
 * Movido sem mudar o desenho: o PDF dos Lançamentos sai byte a byte igual (impressão digital com data e id fixos, antes × depois).
 */
import type { jsPDF } from 'jspdf';
import { PALETA } from '@/lib/pdf/pdfChassi';

export type RGB = [number, number, number];

export const W = 297, H = 210, M = 10;
export const AZUL: RGB = [30, 58, 95];
export const VERMELHO: RGB = [192, 38, 38];
export const VERDE: RGB = [22, 128, 61];
/** v3 (Chat 03/12 12:00) — a REGRA DE COR: todo valor negativo/saída em VERMELHO, entrada/positivo em VERDE — linhas, subtotais e total. PURA. */
export const corDoValor = (v: number): RGB => (v < 0 ? VERMELHO : VERDE);

export const dataCurta = (d: string | null) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(2, 4)}` : '—');
export const brl = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/* o hífen ASCII: o '−' (U+2212) não existe na Helvetica do jsPDF e saía como aspas */
export const comSinal = (v: number) => `${v < 0 ? '-' : '+'}${brl(Math.abs(v))}`;

export function cortar(doc: jsPDF, texto: string, largura: number): string {
  if (doc.getTextWidth(texto) <= largura) return texto;
  let t = texto;
  while (t.length > 1 && doc.getTextWidth(`${t}…`) > largura) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

export interface CabecalhoPaisagem { titulo: string; linha1: string; linha2: string; emitido: string }
export type LogoDoPdf = { data: string; w: number; h: number } | null;

/** O cabeçalho: logo · título (13, azul) · linha 1 (8) · linha 2 (7, cortada) · emitido à direita · filete dourado. Devolve o y livre. */
export function cabecalhoPaisagem(doc: jsPDF, cab: CabecalhoPaisagem, logo: LogoDoPdf): number {
  let x = M;
  if (logo) { doc.addImage(logo.data, 'PNG', M, 7, logo.w, logo.h); x = M + logo.w + 4; }
  doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor(...AZUL);
  doc.text(cab.titulo, x, 11.5);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(...PALETA.CINZA_TEXTO);
  doc.text(cab.linha1, x, 16);
  doc.setFontSize(7); doc.setTextColor(...PALETA.CINZA_MEDIO);
  doc.text(cortar(doc, cab.linha2, W - M - x - 60), x, 20);
  doc.text(cab.emitido, W - M, 11.5, { align: 'right' });
  doc.setDrawColor(176, 138, 58); doc.setLineWidth(0.5); doc.line(M, 23, W - M, 23);
  return 26;
}

/** O rodapé de TODAS as páginas: filete · a legenda de quem chama (na 1ª linha, `y`) · o texto da esquerda e a página (2ª linha). */
export function rodapePaisagem(doc: jsPDF, r: { nome: string; esquerda: string; legenda?: (doc: jsPDF, y: number) => void }): void {
  const n = doc.getNumberOfPages();
  for (let p = 1; p <= n; p++) {
    doc.setPage(p);
    const y = H - 8.5;   // 1ª linha: a legenda; 2ª: o texto da esquerda e a página
    doc.setDrawColor(...PALETA.LINHA_SEPARADORA); doc.setLineWidth(0.1); doc.line(M, y - 4, W - M, y - 4);
    doc.setFontSize(6.5); doc.setTextColor(...PALETA.CINZA_TEXTO);
    r.legenda?.(doc, y);
    doc.setFont('helvetica', 'bold'); doc.text(r.esquerda, M, y + 3.6);
    doc.setFont('helvetica', 'normal'); doc.setTextColor(...PALETA.CINZA_RODAPE);
    doc.text(`AGROinBLUE · ${r.nome} · pág. ${p}/${n}`, W - M, y + 3.6, { align: 'right' });
  }
}

/* ── os CARTÕES do topo (a MESMA medida dos cards do FIN-EXPORT-PDF-02: altura 17, fundo CARD_KPI_BG, rótulo 6,6 cinza, valor 10,5 negrito na
   cor que quem chama dá, rodapé 6 cinza; com `detalhe`, o valor a 9,5 e uma linha 5,6 embaixo) ── */
export interface CartaoPaisagem { rotulo: string; valor: string; cor: RGB; rodape: string; detalhe?: string }
export function cartoesPaisagem(doc: jsPDF, cards: readonly CartaoPaisagem[], y: number): number {
  const altura = 17, gap = 1.8;
  const largura = (W - 2 * M - gap * (cards.length - 1)) / cards.length;
  cards.forEach((c, i) => {
    const x = M + i * (largura + gap);
    doc.setFillColor(...PALETA.CARD_KPI_BG); doc.setDrawColor(...PALETA.LINHA_SEPARADORA); doc.setLineWidth(0.1);
    doc.rect(x, y, largura, altura, 'FD');
    doc.setFont('helvetica', 'normal'); doc.setFontSize(6.6); doc.setTextColor(...PALETA.CINZA_MEDIO);
    doc.text(c.rotulo, x + 2, y + 3.8);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(c.detalhe ? 9.5 : 10.5); doc.setTextColor(...c.cor);
    doc.text(cortar(doc, c.valor, largura - 3), x + 2, y + (c.detalhe ? 8.6 : 10));
    if (c.detalhe) { doc.setFont('helvetica', 'normal'); doc.setFontSize(5.6); doc.setTextColor(...PALETA.CINZA_TEXTO); doc.text(cortar(doc, c.detalhe, largura - 3), x + 2, y + 12); }
    doc.setFont('helvetica', 'normal'); doc.setFontSize(6); doc.setTextColor(...PALETA.CINZA_MEDIO);
    doc.text(cortar(doc, c.rodape, largura - 3), x + 2, y + altura - 1.6);
  });
  return y + altura + 3;
}
