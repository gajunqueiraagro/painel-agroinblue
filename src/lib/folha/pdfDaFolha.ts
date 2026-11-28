/**
 * FOLHA-EXPORTAR-01 (opção A) — o PDF da Folha do mês: o CHASSI da casa (`pdfChassi`: cabeçalho da marca, tabela executiva, rodapé com
 * página) desenhando o `RelatorioDaFolha` (toda regra está em `relatorioDaFolha.ts`; aqui só desenho).
 * ⚠ A4 RETRATO, o do chassi (o mock de 26/11 era paisagem): um chassi só para todo PDF da casa.
 * ⚠ NADA CORTA: nome e situação QUEBRAM a linha (`linebreak`), número nunca quebra (coluna larga o bastante, `cellWidth` medido).
 * ⚠ O gráfico do ano: barra = previsto do mês (o do banco); sem previsto = sem barra e "—" (nunca zero).
 */
import type jsPDF from 'jspdf';
import { addCardsKPI, addFooterComPaginacao, addHeader, addTabelaExecutiva, addTituloSecao, garantirEspaco, PALETA, yRealAposDesenho } from '@/lib/pdf/pdfChassi';
import type { RelatorioDaFolha } from './relatorioDaFolha';

const MARGEM = 10; const LARGURA = 190;
const NUM = { halign: 'right' as const, cellWidth: 22 };

function graficoDoAno(doc: jsPDF, r: RelatorioDaFolha, y0: number): number {
  const altura = 46;
  let y = garantirEspaco(doc, y0, altura + 4);
  const valores = r.ano.barras.map(b => b.valor ?? 0);
  const max = Math.max(1, ...valores);
  const area = { x: MARGEM + 14, y: y + 4, w: LARGURA - 18, h: altura - 14 };
  doc.setDrawColor(...PALETA.LINHA_SEPARADORA); doc.setLineWidth(0.1);
  doc.setFontSize(6.5); doc.setTextColor(...PALETA.CINZA_MEDIO);
  for (let k = 0; k <= 2; k++) {
    const yy = area.y + area.h - (area.h * k) / 2;
    doc.line(area.x, yy, area.x + area.w, yy);
    doc.text(`${((max * k) / 2 / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil`, area.x - 1.5, yy + 1, { align: 'right' });
  }
  const passo = area.w / Math.max(1, r.ano.barras.length);
  r.ano.barras.forEach((b, i) => {
    const cx = area.x + passo * i + passo / 2;
    if (b.valor != null) {
      const h = (area.h * b.valor) / max;
      doc.setFillColor(...PALETA.AZUL_PRIMARIO);
      doc.rect(cx - passo * 0.3, area.y + area.h - h, passo * 0.6, h, 'F');
      doc.setTextColor(...PALETA.PRETO);
      doc.text((b.valor / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }), cx, area.y + area.h - h - 1, { align: 'center' });
    } else {
      doc.setTextColor(...PALETA.CINZA_MEDIO);
      doc.text('—', cx, area.y + area.h - 1, { align: 'center' });
    }
    doc.setTextColor(...PALETA.CINZA_MEDIO);
    doc.text(b.mes, cx, area.y + area.h + 4, { align: 'center' });
  });
  doc.setTextColor(...PALETA.PRETO);
  y = area.y + area.h + 8;
  return y;
}

/** Desenha o relatório num documento do chassi (o `doc` vem de quem chama: o teste lê o mesmo PDF que a tela baixa) */
export function desenharPdfDaFolha(doc: jsPDF, r: RelatorioDaFolha, logo?: string): jsPDF {
  let y = addHeader(doc, { titulo: r.titulo, subtitulo: r.subtitulo, infoLinha: r.emitido, logoData: logo });
  y = addCardsKPI(doc, r.kpis.map(k => ({ label: k.rotulo, valor: k.valor })), y, { colunas: 3 });

  y = addTituloSecao(doc, r.ano.titulo + ' · previsto (mil R$)', y);
  y = graficoDoAno(doc, r, y);

  y = addTituloSecao(doc, 'Resumo por fazenda', y);
  y = addTabelaExecutiva(doc, { head: [r.fazendas.cabecalho], body: r.fazendas.linhas, startY: y,
    opts: { foot: [r.fazendas.total], fontSize: 8, cellPadding: 1.4, columnStyles: { 1: { halign: 'right' }, 2: NUM, 3: NUM, 4: NUM } } });
  y = yRealAposDesenho(doc, y) + 4;

  y = addTituloSecao(doc, 'Documentos da competência', y);
  y = addTabelaExecutiva(doc, { head: [r.documentos.cabecalho], body: r.documentos.linhas, startY: y,
    opts: { fontSize: 8, cellPadding: 1.4, columnStyles: { 2: { halign: 'center', cellWidth: 24 }, 3: NUM } } });
  y = yRealAposDesenho(doc, y) + 4;

  doc.addPage();
  y = addHeader(doc, { titulo: `${r.titulo} · por funcionário`, subtitulo: r.subtitulo, infoLinha: r.emitido, logoData: logo });
  y = addTabelaExecutiva(doc, { head: [r.funcionarios.cabecalho], body: r.funcionarios.linhas, startY: y,
    opts: { foot: [r.funcionarios.total], fontSize: 7.5, cellPadding: 1.2, overflow: 'linebreak', rowPageBreak: 'avoid',
      columnStyles: { 1: { cellWidth: 12 }, 3: NUM, 4: NUM, 5: NUM, 6: { halign: 'center', cellWidth: 18 }, 7: { cellWidth: 26 } } } });
  y = yRealAposDesenho(doc, y) + 4;

  if (r.ferias) {
    y = addTituloSecao(doc, 'Férias · controle', y);
    y = addTabelaExecutiva(doc, { head: [r.ferias.cabecalho], body: r.ferias.linhas, startY: y,
      opts: { fontSize: 7.5, cellPadding: 1.2, overflow: 'linebreak', rowPageBreak: 'avoid',
        columnStyles: { 1: { cellWidth: 38 }, 2: { halign: 'center', cellWidth: 20 }, 3: { halign: 'right', cellWidth: 13 }, 4: { halign: 'right', cellWidth: 12 }, 5: { halign: 'right', cellWidth: 12 } } } });
    y = yRealAposDesenho(doc, y) + 4;
  }

  y = garantirEspaco(doc, y, 10);
  doc.setFontSize(7.5); doc.setTextColor(...PALETA.CINZA_MEDIO);
  doc.text(doc.splitTextToSize(r.nota, LARGURA), MARGEM, y);
  doc.setTextColor(...PALETA.PRETO);
  addFooterComPaginacao(doc);
  return doc;
}
