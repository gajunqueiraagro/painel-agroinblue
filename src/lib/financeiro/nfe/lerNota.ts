/**
 * A NOTA DO ARQUIVO, SEJA XML OU PDF — FIN-NOTA-PDF-01. UMA porta: o "+ Da nota" entrega o arquivo aqui e recebe a MESMA `NotaLida`.
 *   XML -> `lerNFe` (o leitor de sempre, intocado); PDF -> `itensDoPdf` + `notaDoDanfe`.
 *   P174: o PDF que e' um DANFSe (a NFS-e nacional, pelo titulo) -> `notaDoDanfse`, na MESMA `NotaLida` (`modelo = 'nfse'`).
 * ⚠ QUEM DECIDE O QUE E' O ARQUIVO SAO OS BYTES ("%PDF" no comeco), nao a extensao nem o tipo que o navegador diz.
 * ⚠ So' o PDF traz `marcas` (o amarelo da previa) e `divergencias` (a conferencia pela chave); no XML a chave vem do protocolo.
 */
import { lerNFe } from './lerNFe';
import { ehDanfse, ehNfseMunicipal, notaDaNfseMunicipal, notaDoDanfse } from './danfse';
import { chaveDasPaginas, notaDoDanfe, type CampoConferido, type MarcaNoPdf, type TotaisExtrasDoDanfe } from './danfe';
import { itensDoPdf, type PaginasDoPdf, type PdfjsMinimo } from './lerNotaPdf';
import type { AvisoNFe, NotaLida } from './tipos';

export type NotaDoArquivo =
  | { ok: true; origem: 'xml' | 'pdf'; nota: NotaLida; avisos: AvisoNFe[]; marcas: MarcaNoPdf[]; divergencias: CampoConferido[];
      tamanhos: PaginasDoPdf['tamanhos'];
      /** ITENS-NOTA-01 — so' o PDF: os totais do quadro do imposto (seguro, outras, IPI, ST, tributos aprox.) */
      extras?: TotaisExtrasDoDanfe | null;
      /** P95 — a nota veio da CHAVE DIGITADA (o arquivo nao a deu): o resto em branco, a previa pede o valor e a emissao */
      pelaChave?: boolean;
      /** XML-PRIMEIRO-LOCAL — o arquivo era o PDF, mas a nota veio do XML QUE JÁ TEMOS (achado pela chave do PDF): `xml` são os bytes do XML
       *  (quem chama lê os itens e anexa ESTES), `pdf` os do PDF original (vira o anexo do DANFE, no lugar do gerado) */
      doXmlLocal?: { xml: ArrayBuffer; pdf: ArrayBuffer } }
  | { ok: false; origem: 'xml' | 'pdf'; frase: string };

export const FRASE_PDF_ILEGIVEL = 'Não foi possível abrir o PDF (arquivo danificado ou protegido). Nada foi lido.';

/** Os bytes comecam por "%PDF"? */
export function ehPdf(bytes: ArrayBuffer): boolean {
  const b = new Uint8Array(bytes, 0, Math.min(4, bytes.byteLength));
  return b.length === 4 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46;
}

/** XML-PRIMEIRO-LOCAL — quem procura o XML pela chave (o banco do cliente: Receita, notas importadas); `null` = não temos */
export type XmlLocalDaChave = (chave: string) => Promise<ArrayBuffer | null>;

/**
 * XML-PRIMEIRO-LOCAL (Gabriel 02/12 17:15: "o sistema tem que arrumar") — o PDF com a chave de uma nota cujo XML JÁ TEMOS vira essa nota pelo
 * XML, em silêncio (o leitor do PDF nem entra). Só vale com o XML da MESMA chave; qualquer falha (não achou, a consulta caiu, o XML não lê,
 * a chave não confere) segue pelo leitor do PDF de sempre — nunca pior que antes.
 */
async function pelaChaveDoPdf(paginas: PaginasDoPdf, pdf: ArrayBuffer, xmlLocal: XmlLocalDaChave): Promise<NotaDoArquivo | null> {
  const chave = chaveDasPaginas(paginas.paginas);
  if (!chave) return null;
  let xml: ArrayBuffer | null = null;
  /* a lib é pura (sem console): quem busca (`xmlLocalDaChave`) já registra a falha; aqui só segue pelo PDF */
  try { xml = await xmlLocal(chave); } catch { return null; }
  if (!xml) return null;
  const r = lerNFe(xml);
  if (r.ok === false || r.nota.chave.replace(/\D/g, '') !== chave) return null;
  return { ok: true, origem: 'xml', nota: r.nota, avisos: r.avisos, marcas: [], divergencias: [], tamanhos: [], doXmlLocal: { xml, pdf } };
}

export async function lerNota(bytes: ArrayBuffer, opcoes: { pdfjs?: PdfjsMinimo; xmlLocal?: XmlLocalDaChave } = {}): Promise<NotaDoArquivo> {
  if (!ehPdf(bytes)) {
    const r = lerNFe(bytes);
    if (r.ok === false) return { ok: false, origem: 'xml', frase: r.frase };
    return { ok: true, origem: 'xml', nota: r.nota, avisos: r.avisos, marcas: [], divergencias: [], tamanhos: [] };
  }
  let lido: PaginasDoPdf;
  try {
    lido = await itensDoPdf(bytes, opcoes.pdfjs);
  } catch {
    return { ok: false, origem: 'pdf', frase: FRASE_PDF_ILEGIVEL };
  }
  if (opcoes.xmlLocal) { const local = await pelaChaveDoPdf(lido, bytes, opcoes.xmlLocal); if (local) return local; }
  /* NFSE-MUNICIPAL-01 — a NFS-e da prefeitura (SP com o Identificador Nacional; PP sem chave) pelo titulo e pelos quadros */
  const r = ehDanfse(lido.paginas) ? notaDoDanfse(lido.paginas)
    : ehNfseMunicipal(lido.paginas) ? notaDaNfseMunicipal(lido.paginas) : notaDoDanfe(lido.paginas);
  if (r.ok === false) return { ok: false, origem: 'pdf', frase: r.frase };
  return { ok: true, origem: 'pdf', nota: r.nota, avisos: r.avisos, marcas: r.marcas, divergencias: r.divergencias, tamanhos: lido.tamanhos, extras: r.extras };
}
