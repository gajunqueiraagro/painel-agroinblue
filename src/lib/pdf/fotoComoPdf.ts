/**
 * CAIXA-IMAGEM-01 (Gabriel 01/12 08:12: "consegue ler .png também?") — a FOTO (PNG/JPG) que entra na Caixa vira um PDF de UMA página do
 * tamanho da imagem, e segue o caminho de sempre: a entrada da Caixa só conhece PDF/XML (o banco recusa outro tipo), o leitor vê o PDF sem
 * texto ("PDF é imagem") e o OCR que já existe (o mesmo do boleto escaneado) lê. Nada de motor novo, nada no banco.
 * ⚠ HEIC (foto do iPhone): o navegador não decodifica — a Caixa recusa com a frase "HEIC: exporte como JPG" (decisão do Chat 01/12 09:02:
 *   sem biblioteca nova por ora; no iPhone o Safari já manda JPG quando o campo não aceita HEIC).
 * O nome: "<nome da foto> (foto).pdf" — quem vê na Caixa sabe que veio de uma foto.
 */
import { PDFDocument } from 'pdf-lib';

export const ehFoto = (nome: string): 'png' | 'jpg' | null => (/\.png$/i.test(nome) ? 'png' : /\.jpe?g$/i.test(nome) ? 'jpg' : null);
export const nomeDoPdfDaFoto = (nome: string): string => `${nome.replace(/\.(png|jpe?g)$/i, '')} (foto).pdf`;
export const FRASE_HEIC = 'HEIC (foto do iPhone): exporte como JPG e arraste de novo.';

/** A foto num PDF de 1 página (do tamanho da imagem). Null = a imagem não abriu (corrompida, formato trocado). */
export async function fotoComoPdf(bytes: ArrayBuffer, tipo: 'png' | 'jpg'): Promise<Uint8Array | null> {
  try {
    const doc = await PDFDocument.create();
    const img = tipo === 'png' ? await doc.embedPng(new Uint8Array(bytes.slice(0))) : await doc.embedJpg(new Uint8Array(bytes.slice(0)));
    const pagina = doc.addPage([img.width, img.height]);
    pagina.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
    return await doc.save({ useObjectStreams: false });
  } catch {
    return null;
  }
}

/** O arquivo que a Caixa recebe: a foto já como PDF; o resto, como veio. A foto que não abre volta como `recusada` (a frase vai ao rodapé). */
export async function paraACaixa(arquivos: readonly File[]): Promise<{ aceitos: File[]; recusada: string | null }> {
  const aceitos: File[] = [];
  let recusada: string | null = null;
  for (const a of arquivos) {
    const tipo = ehFoto(a.name);
    if (!tipo) { aceitos.push(a); continue; }
    const pdf = await fotoComoPdf(await a.arrayBuffer(), tipo);
    if (!pdf) { recusada = `${a.name}: a imagem não abriu (arquivo corrompido ou não é ${tipo.toUpperCase()}).`; continue; }
    aceitos.push(new File([pdf], nomeDoPdfDaFoto(a.name), { type: 'application/pdf' }));
  }
  return { aceitos, recusada };
}
