/**
 * CAIXA-IMAGEM-01 — a foto (PNG/JPG) vira PDF de 1 página e o leitor da Caixa a vê como "PDF é imagem" (o caminho que chama o OCR que já
 * existe); a imagem que não abre é recusada com a frase; o resto passa como veio. Imagem SINTÉTICA (1×1 px).
 */
import { describe, expect, it } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { ehFoto, fotoComoPdf, nomeDoPdfDaFoto, paraACaixa } from './fotoComoPdf';
import { FRASE_PDF_IMAGEM, lerDaCaixaCom } from '@/lib/financeiro/boleto/lerDaCaixa';
import type { PdfjsMinimo } from '@/lib/financeiro/nfe/lerNotaPdf';

/* um PNG de 1×1 px (branco) */
const PNG = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0));

/* jsdom não implementa File.arrayBuffer — o shim de sempre (parserLancamentosCabecalho.test.ts), só do que a lib usa */
const arquivo = (conteudo: Uint8Array | string, nome: string, type: string): File => {
  const bytes = typeof conteudo === 'string' ? new TextEncoder().encode(conteudo) : conteudo;
  const f = new File([bytes], nome, { type });
  Object.defineProperty(f, 'arrayBuffer', { value: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) });
  return f;
};

describe('a foto na Caixa', () => {
  it('ehFoto / o nome: "<nome> (foto).pdf"', () => {
    expect(ehFoto('Energia-pur.PNG')).toBe('png');
    expect(ehFoto('boleto.jpeg')).toBe('jpg');
    expect(ehFoto('nota.pdf')).toBeNull();
    expect(nomeDoPdfDaFoto('Energia-pur.png')).toBe('Energia-pur (foto).pdf');
  });
  it('o PNG vira um PDF de 1 página do tamanho da imagem', async () => {
    const pdf = await fotoComoPdf(PNG.buffer.slice(0), 'png');
    expect(pdf).not.toBeNull();
    const doc = await PDFDocument.load(pdf ?? new Uint8Array());
    expect(doc.getPageCount()).toBe(1);
    expect(doc.getPage(0).getSize()).toEqual({ width: 1, height: 1 });
  });
  it('o leitor da Caixa vê o PDF da foto como "PDF é imagem" (o que chama o OCR) — nunca "sem linha digitável nem chave"', async () => {
    const pdf = await fotoComoPdf(PNG.buffer.slice(0), 'png');
    const pdfjs: PdfjsMinimo = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const b = pdf ?? new Uint8Array();
    const r = await lerDaCaixaCom(pdfjs)(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), 'pdf');
    expect(r).toEqual({ k: 'nada', frase: FRASE_PDF_IMAGEM });
  });
  it('paraACaixa: a foto entra como PDF; a imagem quebrada é recusada com a frase; o PDF passa como veio', async () => {
    const r = await paraACaixa([arquivo(PNG, 'conta.png', 'image/png'), arquivo('%PDF-1.4', 'boleto.pdf', 'application/pdf'),
      arquivo('nao e imagem', 'quebrada.jpg', 'image/jpeg')]);
    expect(r.aceitos.map((a) => a.name)).toEqual(['conta (foto).pdf', 'boleto.pdf']);
    expect(r.aceitos[0].type).toBe('application/pdf');
    expect(r.recusada).toBe('quebrada.jpg: a imagem não abriu (arquivo corrompido ou não é JPG).');
  });
});
