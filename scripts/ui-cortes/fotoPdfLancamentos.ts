/* FIN-EXPORT-PDF-02 v2 — o PDF pelo CÓDIGO REAL (`pdfDosLancamentos`), com as linhas lidas do proto (arquivo local, fora do repo).
 * Uso: `npx tsx scripts/ui-cortes/fotoPdfLancamentos.ts <dados.json> <pasta>` — grava 1-nj-um-mes.pdf, 2-agnaldo-dois-meses.pdf,
 * 3-nj-por-conta.pdf (e o PNG de cada página com o pdftoppm, fora daqui). */
import fs from 'node:fs';
import path from 'node:path';
import { pdfDosLancamentos, type LinhaDoPdf, type CorDoPonto, type OpcoesDoPdf } from '@/lib/financeiro/pdfLancamentos';
import { apelidoDaConta } from '@/lib/financeiro/apelidoDaConta';
import { rotuloDoDocumento } from '@/lib/financeiro/documentoHelper';
import { siglaDaForma } from '@/lib/financeiro/prontoParaPagar';

interface Cru { k: string; c: string | null; v: string | null; p: string | null; d: string; f: string | null; sc: string | null; cn: string | null; ct: string | null;
  cbk: string | null; cnum: string | null; fz: string | null; val: number; sn: string; td: string | null; nd: string | null; fe: string | null; pc: string | null; pf: string | null; st: string }
const [ARQ, PASTA] = process.argv.slice(2);
fs.mkdirSync(PASTA, { recursive: true });
const crus: Cru[] = JSON.parse(fs.readFileSync(ARQ, 'utf8'));
const cor = (c: string | null): CorDoPonto => (c === 'verde' || c === 'vermelho' || c === 'cinza' ? c : c === 'ambar' ? 'ambar' : null);
const linha = (r: Cru): LinhaDoPdf => ({
  comp: r.c, venc: r.v, pgto: r.p, descricao: r.d, fornecedor: r.f ?? '', subcentro: r.sc ?? '',
  conta: r.cn ? apelidoDaConta({ nome: r.cn, tipo: r.ct, banco: r.cbk, numero: r.cnum, apelido: null }) : '',
  contaNome: r.cn ?? '', faz: r.fz ?? '',
  valor: (Number(r.sn) < 0 ? -1 : 1) * Math.abs(r.val),
  doc: r.nd ? (r.td === 'Nota Fiscal' ? rotuloDoDocumento('NF', r.nd) : r.nd) : '',
  forma: r.fe ? siglaDaForma(r.fe) : '—', cor: cor(r.pc), falta: r.pf && r.pf.startsWith('falta') ? r.pf : null, status: r.st,
});
const png = fs.readFileSync(path.resolve('src/assets/marca/logo-compacto-fundo-claro.png'));
const lw = png.readUInt32BE(16), lh = png.readUInt32BE(20);
const logo = { data: `data:image/png;base64,${png.toString('base64')}`, h: 9, w: (9 * lw) / lh };
const emitido = 'Emitido em 03/12/2026 11:40 · por Gabriel (bancada)';
const nj = crus.filter((r) => r.k === 'NJ').map(linha);
const ag = crus.filter((r) => r.k === 'AG').map(linha);
const salvar = (nome: string, d: ReturnType<typeof pdfDosLancamentos>) => fs.writeFileSync(path.join(PASTA, nome), Buffer.from(d.output('arraybuffer')));
/* v3 — a MEDIÇÃO da cor de cada célula de valor: negativo tem de sair vermelho, positivo verde (linhas, subtotais, total) */
const medicao: string[] = ['| PDF | tipo | células | negativas em vermelho | positivas em verde | erradas |', '|---|---|---|---|---|---|'];
const medidas: [string, Map<string, { n: number; negV: number; posV: number; err: number }>][] = [];
const medir = (nome: string): OpcoesDoPdf['aoMedir'] => {
  const c = new Map<string, { n: number; negV: number; posV: number; err: number }>();
  medidas.push([nome, c]);
  return ({ tipo, valor, cor }) => {
    const x = c.get(tipo) ?? { n: 0, negV: 0, posV: 0, err: 0 }; x.n += 1;
    const verm = cor[0] > 150 && cor[1] < 80, verde = cor[1] > 100 && cor[0] < 60;
    if (valor < 0 && verm) x.negV += 1; else if (valor >= 0 && verde) x.posV += 1; else x.err += 1;
    c.set(tipo, x);
  };
};

salvar('1-nj-um-mes.pdf', pdfDosLancamentos(nj, { cliente: 'NJ Pecuária', periodo: '20/11/2026 a 27/11/2026', dataPor: 'Vencimento',
  filtros: 'Status: todos · Ano 2026', contas: 'todas', emitido }, { dimensao: 'venc', aoMedir: medir('1-nj') }, logo));
salvar('2-agnaldo-dois-meses.pdf', pdfDosLancamentos(ag, { cliente: 'Agnaldo Cedenho', periodo: '01/09/2026 a 31/12/2026', dataPor: 'Vencimento',
  filtros: 'Status: Programado, Agendado', contas: 'todas', emitido }, { dimensao: 'venc', aoMedir: medir('2-agnaldo') }, logo));
const duas = nj.filter((l) => l.contaNome === 'Banco do Brasil' || l.contaNome === 'Sicredi Lavoura');
salvar('3-nj-por-conta.pdf', pdfDosLancamentos(duas, { cliente: 'NJ Pecuária', periodo: '20/11/2026 a 27/11/2026', dataPor: 'Vencimento',
  filtros: 'Status: todos · Subtotal por conta', contas: 'Banco do Brasil, Sicredi Lavoura (2 de 5)', emitido }, { dimensao: 'venc', subtotalPorConta: true, aoMedir: medir('3-nj-conta') }, logo));
console.log('NJ', nj.length, '· AG', ag.length, '· NJ 2 contas', duas.length);
for (const [nome, c] of medidas) for (const [t, x] of c) medicao.push(`| ${nome} | ${t} | ${x.n} | ${x.negV} | ${x.posV} | ${x.err} |`);
fs.writeFileSync(path.join(PASTA, 'medicao-cores.md'), medicao.join('\n') + '\n');
