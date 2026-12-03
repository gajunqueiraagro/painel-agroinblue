/* FIN-EXPORT-PDF-02 v2 — o PDF pelo CÓDIGO REAL (`pdfDosLancamentos`), com as linhas lidas do proto (arquivo local, fora do repo).
 * Uso: `npx tsx scripts/ui-cortes/fotoPdfLancamentos.ts <dados.json> <pasta>` — grava 1-nj-um-mes.pdf, 2-agnaldo-dois-meses.pdf,
 * 3-nj-por-conta.pdf (e o PNG de cada página com o pdftoppm, fora daqui). */
import fs from 'node:fs';
import path from 'node:path';
import { pdfDosLancamentos, type LinhaDoPdf, type CorDoPonto } from '@/lib/financeiro/pdfLancamentos';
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
salvar('1-nj-um-mes.pdf', pdfDosLancamentos(nj, { cliente: 'NJ Pecuária', periodo: '20/11/2026 a 27/11/2026', dataPor: 'Vencimento',
  filtros: 'Status: todos · Ano 2026', contas: 'todas', emitido }, { dimensao: 'venc' }, logo));
salvar('2-agnaldo-dois-meses.pdf', pdfDosLancamentos(ag, { cliente: 'Agnaldo Cedenho', periodo: '01/09/2026 a 31/12/2026', dataPor: 'Vencimento',
  filtros: 'Status: Programado, Agendado', contas: 'todas', emitido }, { dimensao: 'venc' }, logo));
const duas = nj.filter((l) => l.contaNome === 'Banco do Brasil' || l.contaNome === 'Sicredi Lavoura');
salvar('3-nj-por-conta.pdf', pdfDosLancamentos(duas, { cliente: 'NJ Pecuária', periodo: '20/11/2026 a 27/11/2026', dataPor: 'Vencimento',
  filtros: 'Status: todos · Subtotal por conta', contas: 'Banco do Brasil, Sicredi Lavoura (2 de 5)', emitido }, { dimensao: 'venc', subtotalPorConta: true }, logo));
console.log('NJ', nj.length, '· AG', ag.length, '· NJ 2 contas', duas.length);
