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
  /** o cabeçalho do PDF v4: desde (dd/mm/aaaa), prazo (dd/mm/aaaa) e quem emitiu (opcionais) */
  desde?: string | null; prazo?: string | null; emitidoPor?: string | null;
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

/* ═══ O PDF — mock v4 (Gabriel 29/11 09:37: "logo, fundo branco, o modelo da Folha que já aprovei, melhorar bordas") ═══
   A4 paisagem, fundo branco, logo + título + emitido; 5 cards; AS FAZENDAS numa página; a grade da planilha (Sexo mesclado · Faixa · Saldo
   anterior/órgão cinza · Nascim. hachurado fora de 0-12 · Consumo · Mortes · Mudança de faixa · Saldo atual/a declarar azul · Vacinados |
   Contado/mapa bege, mesclado quando o mapa junta faixas · Dif. verde/vermelha); subtotais e total com cor própria (regra 09:53); legenda,
   3 assinaturas e o rodapé com a página. */
export type TipoDoPdf = 'sexo' | 'faixa' | 'og' | 'num' | 'zero' | 'x' | 'dec' | 'vac' | 'gap' | 'rl' | 'ok' | 'bad';
export type LinhaDoPdf = 'dado' | 'primeira' | 'sub' | 'tot';
export interface CelulaDoPdf { content: string; rowSpan?: number; tipo: TipoDoPdf; linha: LinhaDoPdf;
  /** R8: troca de faixa estimada (o mapa junta as faixas) — sai em itálico */
  estimado?: boolean }

const n0 = (v: number | null) => (v === null ? '—' : v.toLocaleString('pt-BR'));
/* "-" comum: a fonte do PDF (helvetica) não tem o "−" (sai como aspas) */
const sinal = (v: number) => (v > 0 ? `+${v.toLocaleString('pt-BR')}` : v < 0 ? `-${(-v).toLocaleString('pt-BR')}` : '0');
const somaN = (xs: readonly (number | null)[]): number | null => (xs.some((x) => x === null) ? null : xs.reduce<number>((a, x) => a + (x ?? 0), 0));

const celulaDaMudanca = (m: number | null, linha: LinhaDoPdf): CelulaDoPdf =>
  (m === null ? { content: '?', tipo: 'num', linha } : m === 0 ? { content: '—', tipo: 'zero', linha } : { content: sinal(m), tipo: 'num', linha });

/** A grade de UMA fazenda no PDF v4 (pura: testada). Zero em nascimento/consumo/mortes/mudança = "—" claro; troca sem número = "?". */
export function linhasDoPdf(p: PropostaDaFazenda): CelulaDoPdf[][] {
  const out: CelulaDoPdf[][] = [];
  const conta = (v: number | null, linha: LinhaDoPdf): CelulaDoPdf => (v === 0 ? { content: '—', tipo: 'zero', linha } : { content: n0(v), tipo: 'num', linha });
  const mudanca = (l: PropostaDaFazenda['linhas']['F'][number]): number | null => (l.faixa < 3 && l.passa === null ? null : l.entra - (l.faixa < 3 ? l.passa ?? 0 : 0));
  const tot: Record<'og' | 'na' | 'co' | 'mo' | 'de' | 'rl' | 'di', (number | null)[]> = { og: [], na: [], co: [], mo: [], de: [], rl: [], di: [] };
  for (const s of ['F', 'M'] as const) {
    const ls = p.linhas[s];
    const sub = { og: ls.map((l) => l.iagro), na: [ls[0].nascimentos], co: ls.map((l) => l.consumo), mo: ls.map((l) => l.mortes), de: ls.map((l) => l.proposto),
      rl: p.sistema[s].map((g) => g.cab), di: p.sistema[s].map((g) => g.dif) };
    FAIXAS.forEach((k) => {
      const l = ls[k];
      const linha: LinhaDoPdf = k === 0 ? 'primeira' : 'dado';
      const g = p.sistema[s].find((x) => k >= x.de && k <= x.ate);
      const primeira = !!g && g.de === k;
      const alt = g ? g.ate - g.de + 1 : 1;
      const m = mudanca(l);
      const cel: CelulaDoPdf[] = [];
      if (k === 0) cel.push({ content: s === 'F' ? 'Fêmeas' : 'Machos', rowSpan: 4, tipo: 'sexo', linha });
      cel.push({ content: ROTULO_DA_FAIXA[k], tipo: 'faixa', linha }, { content: n0(l.iagro), tipo: 'og', linha },
        k === 0 ? conta(l.nascimentos, linha) : { content: '', tipo: 'x', linha }, conta(l.consumo, linha), conta(l.mortes, linha),
        { ...celulaDaMudanca(m, linha), ...(l.saldoEstimado ? { estimado: true } : {}) },
        { content: n0(l.proposto), tipo: 'dec', linha, ...(l.saldoEstimado ? { estimado: true } : {}) }, { content: '—', tipo: 'zero', linha }, { content: '', tipo: 'gap', linha });
      if (!g || primeira) {
        cel.push({ content: g ? `${n0(g.cab)}${alt > 1 ? `\n${alt} faixas juntas no mapa` : ''}` : '—', rowSpan: alt, tipo: 'rl', linha },
          { content: !g || g.dif === null ? '—' : sinal(g.dif), rowSpan: alt, tipo: !g || g.dif === null || g.dif === 0 ? 'ok' : 'bad', linha });
      }
      out.push(cel);
    });
    const ds = somaN(sub.di);
    out.push([{ content: '', tipo: 'num', linha: 'sub' }, { content: `Total ${s === 'F' ? 'fêmeas' : 'machos'}`, tipo: 'faixa', linha: 'sub' },
      { content: n0(somaN(sub.og)), tipo: 'og', linha: 'sub' }, { content: n0(somaN(sub.na)), tipo: 'num', linha: 'sub' }, { content: n0(somaN(sub.co)), tipo: 'num', linha: 'sub' },
      { content: n0(somaN(sub.mo)), tipo: 'num', linha: 'sub' }, { content: '', tipo: 'num', linha: 'sub' }, { content: n0(somaN(sub.de)), tipo: 'dec', linha: 'sub' },
      { content: '', tipo: 'num', linha: 'sub' }, { content: '', tipo: 'gap', linha: 'sub' }, { content: n0(somaN(sub.rl)), tipo: 'rl', linha: 'sub' },
      { content: ds === null ? '—' : sinal(ds), tipo: ds === 0 ? 'ok' : ds === null ? 'num' : 'bad', linha: 'sub' }]);
    for (const k2 of ['og', 'na', 'co', 'mo', 'de', 'rl', 'di'] as const) tot[k2].push(...sub[k2]);
  }
  const dt = somaN(tot.di);
  out.push([{ content: '', tipo: 'num', linha: 'tot' }, { content: 'Total bovinos', tipo: 'faixa', linha: 'tot' },
    { content: n0(somaN(tot.og)), tipo: 'og', linha: 'tot' }, { content: n0(somaN(tot.na)), tipo: 'num', linha: 'tot' }, { content: n0(somaN(tot.co)), tipo: 'num', linha: 'tot' },
    { content: n0(somaN(tot.mo)), tipo: 'num', linha: 'tot' }, { content: '', tipo: 'num', linha: 'tot' }, { content: n0(somaN(tot.de)), tipo: 'dec', linha: 'tot' },
    { content: '', tipo: 'num', linha: 'tot' }, { content: '', tipo: 'gap', linha: 'tot' }, { content: n0(somaN(tot.rl)), tipo: 'rl', linha: 'tot' },
    { content: dt === null ? '—' : sinal(dt), tipo: dt === 0 ? 'ok' : dt === null ? 'num' : 'bad', linha: 'tot' }]);
  return out;
}

/** Os 5 cards do topo (as fazendas somadas). */
export function cardsDoPdf(r: Relatorio): { rotulo: string; valor: string; tom: 'destaque' | 'ok' | 'aviso' | 'normal' }[] {
  const ps = r.fazendas.flatMap((f) => (f.proposta ? [f.proposta] : []));
  const de = (sel: (l: PropostaDaFazenda['linhas']['F'][number]) => number | null) => somaN(ps.flatMap((p) => [...p.linhas.F, ...p.linhas.M].map(sel)));
  const decl = de((l) => l.proposto);
  const contado = somaN(ps.flatMap((p) => [...p.sistema.F, ...p.sistema.M].map((g) => g.cab)));
  const dif = decl === null || contado === null ? null : contado - decl;
  return [
    { rotulo: `A declarar · ${ps.length} ${ps.length === 1 ? 'fazenda' : 'fazendas'}`, valor: `${n0(decl)} cab`, tom: 'destaque' },
    { rotulo: 'Saldo anterior (órgão)', valor: n0(de((l) => l.iagro)), tom: 'normal' },
    { rotulo: 'Nascimentos', valor: n0(de((l) => (l.faixa === 0 ? l.nascimentos : 0))), tom: 'normal' },
    { rotulo: 'Mortes + consumo', valor: n0(de((l) => l.mortesConsumo)), tom: 'normal' },
    { rotulo: 'Contado × a declarar', valor: dif === null ? '—' : dif === 0 ? '0 de diferença' : `${sinal(dif)} de diferença`, tom: dif === 0 ? 'ok' : 'aviso' },
  ];
}

export async function baixarRelatorioPdf(nomeDoArquivo: string, r: Relatorio): Promise<void> {
  (await montarRelatorioPdf(r)).save(nomeDoArquivo);
}

/** ABRIR o PDF (Registrar evolução: ver sem baixar) — numa aba nova; o navegador bloqueou a aba = baixa. */
export async function abrirRelatorioPdf(nomeDoArquivo: string, r: Relatorio): Promise<void> {
  const doc = await montarRelatorioPdf(r);
  const url = typeof URL.createObjectURL === 'function' ? URL.createObjectURL(doc.output('blob')) : null;
  const aba = url ? window.open(url, '_blank') : null;   // sem 'noopener': com ele o window.open devolve null sempre
  if (!aba) doc.save(nomeDoArquivo);
  if (url) setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

type Rgb = [number, number, number];
const NAVY: Rgb = [26, 39, 66];
const AZUL: Rgb = [31, 86, 184];
const CINZA_TXT: Rgb = [91, 101, 119];
const FUNDO: Record<TipoDoPdf, Rgb | null> = {
  sexo: [247, 249, 252], faixa: null, og: [236, 239, 243], num: null, zero: null, x: [244, 246, 249], dec: [242, 246, 253], vac: null, gap: null,
  rl: [251, 243, 234], ok: null, bad: [253, 243, 242],
};
const FUNDO_SUB: Partial<Record<TipoDoPdf, Rgb>> = { og: [227, 231, 237], dec: [230, 238, 251], rl: [246, 233, 218] };
const FUNDO_TOT: Partial<Record<TipoDoPdf, Rgb>> = { og: [217, 222, 230], dec: [216, 228, 248], rl: [240, 223, 202] };

/** O PDF montado (o baixar só salva; o abrir mostra) — separado para a prova visual. */
export async function montarRelatorioPdf(r: Relatorio) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([importarDoApp(() => import('jspdf')), importarDoApp(() => import('jspdf-autotable'))]);
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const L = 12; const W = 297 - 2 * L;
  /* o logo (as barras da marca) + AGROinBLUE */
  const barras: [number, number, number, Rgb][] = [[0, 4.2, 2.6, [176, 138, 58]], [3.3, 7.1, 2.6, [176, 138, 58]], [6.6, 10.5, 2.6, [176, 138, 58]], [9.9, 14.2, 2.6, AZUL]];
  for (const [dx, h, w, c] of barras) { doc.setFillColor(...c); doc.rect(L + dx, 21 - h, w, h, 'F'); }
  doc.setFillColor(176, 138, 58); doc.rect(L, 21.6, 12.5, 0.7, 'F');
  doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(15, 31, 58); doc.text('AGRO', L + 15, 20.5);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.text('in', L + 28.6, 20.5);
  doc.setTextColor(...AZUL); doc.setFontSize(12); doc.text('BLUE', L + 31.6, 20.5);
  doc.setTextColor(27, 36, 51); doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.text(`Evolução do rebanho · ${r.etapa}`, L + 50, 15.5);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(...CINZA_TXT);
  doc.text([r.cliente, r.orgao, r.desde ? `desde a última declaração (${r.desde})` : null, r.prazo ? `prazo ${r.prazo}` : null].filter(Boolean).join(' · '), L + 50, 20.5);
  doc.setFontSize(7); doc.text([`Emitido em ${r.emitidoEm}`, r.emitidoPor ? `por ${r.emitidoPor}` : ''], 297 - L, 15, { align: 'right' });
  doc.setDrawColor(...NAVY); doc.setLineWidth(0.5); doc.line(L, 24.5, 297 - L, 24.5);
  /* os 5 cards */
  const cards = cardsDoPdf(r); const cw = (W - 4 * 2.5) / 5;
  cards.forEach((c, i) => {
    const x = L + i * (cw + 2.5);
    if (c.tom === 'destaque') { doc.setFillColor(242, 246, 253); doc.setDrawColor(...AZUL); } else { doc.setFillColor(255, 255, 255); doc.setDrawColor(221, 227, 236); }
    doc.setLineWidth(0.25); doc.roundedRect(x, 27.5, cw, 11, 1, 1, 'FD');
    doc.setFont('helvetica', 'normal'); doc.setFontSize(6.8); doc.setTextColor(...CINZA_TXT); doc.text(c.rotulo, x + 2.5, 31.3);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10);
    if (c.tom === 'ok') doc.setTextColor(46, 125, 79); else if (c.tom === 'aviso') doc.setTextColor(168, 106, 0); else doc.setTextColor(27, 36, 51);
    doc.text(c.valor, x + 2.5, 36.5);
  });
  /* as fazendas */
  let y = 43;
  const cab = ['Sexo', 'Faixa etária', 'Saldo anterior\nórgão', 'Nascim.', 'Consumo', 'Mortes', 'Mudança\nde faixa', 'Saldo atual\na declarar', 'Vacinados', '', 'Contado\nmapa', 'Dif.'];
  const corDoCab: Record<number, Rgb> = { 2: [60, 71, 90], 7: AZUL, 10: [138, 90, 30] };
  for (const f of r.fazendas) {
    if (!f.proposta) continue;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5); doc.setTextColor(...NAVY); doc.text(f.nome, L, y + 3);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.setTextColor(...CINZA_TXT);
    doc.text(`mapa de ${r.mesCurto}${f.dataDoSaldo ? ` · órgão em ${f.dataDoSaldo}` : ''}`, L + doc.getTextWidth(f.nome) * (9.5 / 7) + 3, y + 3);
    const corpo = linhasDoPdf(f.proposta);
    let fimDaTabela = y + 70;
    autoTable(doc, {
      startY: y + 4.5, margin: { left: L, right: L }, theme: 'plain',
      head: [cab.map((t, i) => ({ content: t, styles: { fillColor: corDoCab[i] ?? (i === 9 ? [255, 255, 255] : NAVY), halign: i <= 1 ? 'left' : 'center' } }))],
      body: corpo.map((linha) => linha.map((c) => ({ content: c.content, rowSpan: c.rowSpan }))),
      styles: { font: 'helvetica', fontSize: 7.5, textColor: [27, 36, 51], cellPadding: { top: 0.9, bottom: 0.9, left: 1.6, right: 1.6 }, valign: 'middle', halign: 'center', lineColor: [238, 241, 245], lineWidth: { bottom: 0.2 } },
      headStyles: { textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 6.8, lineWidth: 0 },
      columnStyles: { 0: { cellWidth: 17 }, 1: { cellWidth: 30, halign: 'left' }, 9: { cellWidth: 4 } },
      tableLineColor: [197, 205, 217], tableLineWidth: 0.25,
      didDrawPage: (dd) => { fimDaTabela = dd.cursor?.y ?? fimDaTabela; },
      didParseCell: (h) => {
        if (h.section !== 'body') return;
        const linhaDoCorpo = corpo[h.row.index];
        /* o tipo pela POSIÇÃO: nas linhas 13-24…37+ a coluna do Sexo vem do rowSpan de cima (a 1ª célula da linha é a coluna 1) */
        const lin = linhaDoCorpo?.[0]?.linha ?? 'dado';
        const celula = linhaDoCorpo?.[h.column.index - (lin === 'dado' ? 1 : 0)];
        const tipo = celula?.tipo ?? 'num';
        const fundo = lin === 'sub' ? (FUNDO_SUB[tipo] ?? [244, 246, 249]) : lin === 'tot' ? (FUNDO_TOT[tipo] ?? [226, 231, 239]) : FUNDO[tipo];
        if (tipo === 'gap') { h.cell.styles.fillColor = [255, 255, 255]; h.cell.styles.lineWidth = 0; return; }
        if (fundo) h.cell.styles.fillColor = fundo;
        if (tipo === 'faixa') h.cell.styles.halign = 'left';
        if (tipo === 'sexo') { h.cell.styles.fontStyle = 'bold'; h.cell.styles.textColor = NAVY; }
        if (tipo === 'dec') { h.cell.styles.fontStyle = 'bold'; h.cell.styles.textColor = [15, 31, 58]; }
        if (tipo === 'rl') h.cell.styles.fontStyle = 'bold';
        if (tipo === 'zero') h.cell.styles.textColor = [192, 199, 210];
        if (tipo === 'ok') { h.cell.styles.textColor = [46, 125, 79]; h.cell.styles.fontStyle = 'bold'; }
        if (tipo === 'bad') { h.cell.styles.textColor = [180, 35, 24]; h.cell.styles.fontStyle = 'bold'; }
        if (lin === 'sub') { h.cell.styles.fontStyle = 'bold'; h.cell.styles.lineWidth = { top: 0.3, bottom: 0.2 }; h.cell.styles.lineColor = [197, 205, 217]; }
        if (lin === 'tot') { h.cell.styles.fontStyle = 'bold'; h.cell.styles.lineWidth = { top: 0.5 }; h.cell.styles.lineColor = NAVY; }
        if (lin === 'primeira') { h.cell.styles.lineWidth = { top: 0.5 }; h.cell.styles.lineColor = NAVY; }   // a linha grossa entre F e M (só em cima)
        if (celula?.estimado) h.cell.styles.fontStyle = tipo === 'dec' ? 'bolditalic' : 'italic';   // R8: estimado em itálico
      },
    });
    y = fimDaTabela + 5;
  }
  /* a legenda */
  const legenda: [Rgb, string][] = [[[236, 239, 243], 'Saldo anterior = órgão (comprovante de saldo, não se edita)'], [[242, 246, 253], 'Saldo atual = o que vai para o formulário do órgão'],
    [[251, 243, 234], `Contado = mapa do rebanho de ${r.mesCurto}`], [[253, 243, 242], 'Dif. diferente de 0 = conferir antes de declarar']];
  let lx = L;
  doc.setFontSize(6.8); doc.setFont('helvetica', 'normal');
  for (const [c, t] of legenda) {
    doc.setFillColor(...c); doc.setDrawColor(197, 205, 217); doc.setLineWidth(0.2); doc.rect(lx, y - 2.3, 2.6, 2.6, 'FD');
    doc.setTextColor(...CINZA_TXT); doc.text(t, lx + 3.6, y); lx += doc.getTextWidth(t) + 9;
  }
  if (r.fazendas.some((f) => [...(f.proposta?.linhas.F ?? []), ...(f.proposta?.linhas.M ?? [])].some((l) => l.saldoEstimado))) {
    doc.setFont('helvetica', 'italic'); doc.setTextColor(...CINZA_TXT);
    doc.text('Itálico = troca de faixa estimada pelo tempo: o mapa não separa estas faixas (a parte da regra da UF passa só para a faixa seguinte) — confira antes de declarar.', L, y + 4);
    doc.setFont('helvetica', 'normal');
  }
  /* as assinaturas e o rodapé */
  const ys = 193; const sw = (W - 2 * 10) / 3;
  ['Conferido por (consultor)', 'Declarado por (contador / produtor)', 'Data da declaração · nº no e-Saniagro'].forEach((t, i) => {
    const x = L + i * (sw + 10);
    doc.setDrawColor(154, 163, 176); doc.setLineWidth(0.25); doc.line(x, ys, x + sw, ys);
    doc.setFontSize(7); doc.setTextColor(...CINZA_TXT); doc.text(t, x, ys + 3.5);
  });
  const paginas = doc.getNumberOfPages();
  for (let i = 1; i <= paginas; i++) {
    doc.setPage(i);
    doc.setDrawColor(221, 227, 236); doc.setLineWidth(0.2); doc.line(L, 201, 297 - L, 201);
    doc.setFontSize(6.8); doc.setTextColor(139, 150, 170);
    doc.text('AGROinBLUE — Gestão rural inteligente', L, 204.5); doc.text(`Página ${i} de ${paginas}`, 297 - L, 204.5, { align: 'right' });
  }
  return doc;
}
