/**
 * REBANHO-ORGAO-01 F3 v3 (mock aprovado 27/11) — o "Relatório de sugestão para declaração" (Exportar ▾ Excel / PDF), para o contador
 * ou o declarante. NADA É DECLARADO PELO SISTEMA: o relatório leva a sugestão (a MESMA conta da tela), o que foi editado e cada
 * diferença com a causa que o sistema conhece (sem causa = "sem causa no sistema", nunca inventada).
 *   · Excel: uma aba por fazenda no formato das planilhas do Gabriel (`linhasDaPlanilha`) + a aba "Diferenças";
 *   · PDF: a mesma tabela da tela por fazenda + as diferenças.
 * As linhas são puras (testadas); o arquivo se monta só no gesto (os pacotes da casa, sob demanda pelo `importarDoApp`).
 */
import { importarDoApp } from '@/lib/app/falhaDeVersao';
import { FAIXAS, ROTULO_DA_FAIXA, rotuloDoBloco, type Sexo } from './tipos';
import { linhasDaPlanilha, type Celula, type TipoDaCelula } from './planilhaDaDeclaracao';
import type { Explicacao, PropostaDaFazenda } from './propostaDaDeclaracao';

export interface FazendaDoRelatorio {
  nome: string;
  /** 'dd/mm/aaaa' — a data do saldo do órgão (e do sistema comparado) */
  dataDoSaldo: string | null;
  proposta: PropostaDaFazenda | null;
  explicacoes: Explicacao[];
}
export interface Relatorio { cliente: string; etapa: string; orgao: string; emitidoEm: string; fazendas: FazendaDoRelatorio[];
  /** 'nov/26' — o "Data" da planilha do Gabriel e o mês do mapa (Saldo Real) */
  mesCurto: string }

export const AVISO_DO_RELATORIO = 'Sugestão do sistema AGROinBLUE: quem declara ao órgão é o produtor ou o contador. Confira antes de declarar.';
const SEXO: Record<Sexo, string> = { F: 'Fêmea', M: 'Macho' };
const CLASSE: Record<Explicacao['classe'], string> = {
  a: 'morte/consumo não declarado', b: 'falta lançar no sistema', c: 'saída/entrada sem GTA', d: 'sexo/faixa declarado antes', e: 'GTA/nota ≠ embarque',
};
const comSinal = (v: number) => (v > 0 ? `+${v}` : String(v));

/** As diferenças (sistema − sugerido ≠ 0) de cada fazenda, cada uma com as causas que o sistema conhece para aquele sexo. */
export function linhasDasDiferencas(r: Relatorio): string[][] {
  const out: string[][] = [];
  for (const f of r.fazendas) {
    if (!f.proposta) continue;
    for (const s of ['F', 'M'] as const) {
      for (const g of f.proposta.sistema[s]) {
        if (g.dif === null || g.dif === 0) continue;
        const faixa = rotuloDoBloco(g.de, g.ate);
        const causas = f.explicacoes.filter((x) => x.sexo === s || x.sexo === null);
        out.push([f.nome, `${SEXO[s]} ${faixa}`, comSinal(g.dif),
          causas.length ? causas.map((x) => `(${CLASSE[x.classe]}) ${x.texto}`).join(' · ') : 'sem causa no sistema']);
      }
    }
  }
  return out;
}

/** A tabela da tela (por fazenda), em texto: Sexo · Faixa · Órgão · Nascimentos · Mortes · Consumo · Passa · Entra · Sugerido · Sistema · Diferença. */
export const CABECALHO_DO_PDF = ['Sexo', 'Faixa (órgão)', 'Órgão', 'Nascimentos', 'Mortes', 'Consumo', 'Passa p/ próxima', 'Entra', 'Sugerido', 'Sistema', 'Diferença'];
export function linhasDaTabela(p: PropostaDaFazenda): string[][] {
  const t = (v: number | null) => (v === null ? '—' : v.toLocaleString('pt-BR'));
  const out: string[][] = [];
  for (const s of ['F', 'M'] as const) {
    for (const k of FAIXAS) {
      const l = p.linhas[s][k];
      const g = p.sistema[s].find((x) => k >= x.de && k <= x.ate);
      const primeira = !!g && g.de === k;
      out.push([SEXO[s], ROTULO_DA_FAIXA[k], t(l.iagro), k === 0 ? t(l.nascimentos) : '—', t(l.mortes), t(l.consumo), k === 3 ? '—' : t(l.passa),
        k === 0 ? '—' : t(l.entra), t(l.proposto), g && primeira ? t(g.cab) + (g.ate > g.de ? ' (bloco)' : '') : g ? '' : '—',
        g && primeira ? (g.dif === null ? '—' : comSinal(g.dif)) : g ? '' : '—']);
    }
  }
  return out;
}

const nomeDaAba = (nome: string, usados: Set<string>) => {
  let n = nome.replace(/[\\/?*[\]:]/g, ' ').slice(0, 28) || 'Fazenda';
  for (let i = 2; usados.has(n); i++) n = `${n.slice(0, 26)} ${i}`;
  usados.add(n);
  return n;
};

/** A linha de rodapé (uma só) do PDF e do Excel. */
export function rodapeDoRelatorio(f: FazendaDoRelatorio, r: Relatorio): string {
  /* sem "≠"/"→": a fonte do PDF (helvetica) não tem esses caracteres */
  return `Saldo Anterior = órgão${f.dataDoSaldo ? ` (comprovante de ${f.dataDoSaldo})` : ''} · Saldo Real = mapa de ${r.mesCurto} · Dif. Cab diferente de 0: conferir antes de declarar`
    + ' · ? = troca de faixa a preencher · quem declara é o produtor ou o contador';
}

/* ═══ Gabriel 28/11 12:42: o PDF e o Excel seguem o MODELO DA PLANILHA DELE (mock v3) — a MESMA grade (`linhasDaPlanilha`), por fazenda ═══ */
export async function baixarRelatorioExcel(nomeDoArquivo: string, r: Relatorio): Promise<void> {
  const XLSX = await importarDoApp(() => import('xlsx'));
  const wb = XLSX.utils.book_new();
  const usados = new Set<string>();
  for (const f of r.fazendas) {
    if (!f.proposta) continue;
    const { linhas, mesclas } = linhasDaPlanilha(f.nome, r.mesCurto, f.proposta);
    const ws = XLSX.utils.aoa_to_sheet([...linhas, [], [null, rodapeDoRelatorio(f, r)]]);
    ws['!merges'] = mesclas.map((m) => ({ s: { r: m.linha, c: m.coluna }, e: { r: m.linha + m.linhas - 1, c: m.coluna } }));
    ws['!cols'] = [{ wch: 2 }, { wch: 8 }, { wch: 12 }, ...Array.from({ length: 7 }, () => ({ wch: 12 })), { wch: 3 }, { wch: 14 }, { wch: 10 }];
    XLSX.utils.book_append_sheet(wb, ws, nomeDaAba(f.nome, usados));
  }
  XLSX.writeFile(wb, nomeDoArquivo);
}

type CelulaDoPdf = { content: string; rowSpan?: number; styles?: Record<string, unknown> };
const CINZA_FUNDO: [number, number, number] = [217, 217, 217];
/** A grade (sem a 1ª coluna vazia) em células do autoTable, com as mesclas em rowSpan e o estilo de cada tipo (as cores do Excel dele). */
export function corpoDoPdf(linhas: readonly Celula[][], tipos: readonly TipoDaCelula[][], mesclas: readonly { linha: number; coluna: number; linhas: number }[],
  de: number, ate: number): CelulaDoPdf[][] {
  const coberta = new Set<string>();
  for (const m of mesclas) for (let i = 1; i < m.linhas; i++) coberta.add(`${m.linha + i}:${m.coluna}`);
  const estilo = (t: TipoDaCelula): Record<string, unknown> => {
    switch (t) {
      case 'cabecalho': return { fillColor: [242, 242, 242], halign: 'center', valign: 'middle', fontStyle: 'normal' };
      case 'sexo': return { fillColor: [242, 242, 242], halign: 'center', valign: 'middle', fontStyle: 'bold', fontSize: 14 };
      case 'faixa': return { fillColor: [242, 242, 242], halign: 'left' };
      case 'cinza': return { fillColor: [208, 208, 208] };
      case 'orgao': return { fillColor: [230, 230, 230], halign: 'center' };   // o Saldo Anterior = o órgão, em cinza (Gabriel 29/11)
      case 'real': return { fillColor: [251, 227, 214], halign: 'center' };
      case 'dif': return { fillColor: [231, 231, 231], halign: 'center' };
      case 'total': return { fillColor: CINZA_FUNDO, fontStyle: 'bold', lineWidth: 0, halign: 'center' };
      case 'vazio': return { fillColor: CINZA_FUNDO, lineWidth: 0 };
      default: return { fillColor: [255, 255, 255], halign: 'center' };
    }
  };
  const out: CelulaDoPdf[][] = [];
  for (let r = de; r <= ate; r++) {
    const linha: CelulaDoPdf[] = [];
    for (let c = 1; c < (linhas[r]?.length ?? 0); c++) {
      if (coberta.has(`${r}:${c}`)) continue;
      const v = linhas[r][c];
      const m = mesclas.find((x) => x.linha === r && x.coluna === c);
      const content = v === null ? '' : typeof v === 'number' ? v.toLocaleString('pt-BR') : v;
      const t = tipos[r]?.[c] ?? 'numero';
      /* a LINHA GROSSA entre fêmeas e machos (a 1ª linha do M), como na planilha dele */
      const grossa = linhas[r]?.[1] === 'M' && t !== 'vazio' ? { lineWidth: { top: 0.9, right: 0.2, bottom: 0.2, left: 0.2 } } : {};
      linha.push({ content, ...(m ? { rowSpan: m.linhas } : {}), styles: { ...estilo(t), ...grossa } });
    }
    out.push(linha);
  }
  return out;
}

export async function baixarRelatorioPdf(nomeDoArquivo: string, r: Relatorio): Promise<void> {
  (await montarRelatorioPdf(r)).save(nomeDoArquivo);
}

/** O PDF montado (o baixar só salva) — separado para a prova visual. */
export async function montarRelatorioPdf(r: Relatorio) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([importarDoApp(() => import('jspdf')), importarDoApp(() => import('jspdf-autotable'))]);
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const com = r.fazendas.filter((f) => f.proposta);
  com.forEach((f, i) => {
    if (!f.proposta) return;
    if (i > 0) doc.addPage();
    doc.setFillColor(...CINZA_FUNDO); doc.rect(0, 0, 297, 210, 'F');
    doc.setTextColor(0, 0, 0);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.text(`Evolução do rebanho · ${r.cliente} · ${r.orgao}`, 12, 14);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(11);
    doc.text('Fazenda:', 12, 24); doc.setFont('helvetica', 'bold'); doc.text(f.nome, 40, 24);
    doc.setFont('helvetica', 'normal'); doc.text('Data', 12, 31); doc.setFont('helvetica', 'bold'); doc.text(r.mesCurto, 40, 31);
    const { linhas, mesclas, tipos } = linhasDaPlanilha(f.nome, r.mesCurto, f.proposta);
    const cab = corpoDoPdf(linhas, tipos, mesclas, 4, 4)[0];
    const corpo = corpoDoPdf(linhas, tipos, mesclas, 5, linhas.length - 1);
    autoTable(doc, {
      startY: 37, head: [cab], body: corpo, theme: 'grid', margin: { left: 12, right: 12 },
      styles: { font: 'helvetica', fontSize: 10, textColor: [0, 0, 0], lineColor: [0, 0, 0], lineWidth: 0.2, cellPadding: 1.2, minCellHeight: 6.5, valign: 'middle' },
      headStyles: { textColor: [0, 0, 0], minCellHeight: 13 },
      columnStyles: { 0: { cellWidth: 20 }, 1: { cellWidth: 24 }, 9: { cellWidth: 8 } },
    });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(60, 60, 60);
    doc.text(rodapeDoRelatorio(f, r), 12, 201);
  });
  return doc;
}
