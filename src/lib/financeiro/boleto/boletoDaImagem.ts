/**
 * OCR-BOLETO-IMAGEM-01 (Chat 29/11 11:14; o caso real: o boleto escaneado da Berrante na Caixa da Santa Rita, PDF de UMA figura e
 * nenhum texto) — o boleto em PDF-IMAGEM lido pelo MESMO OCR da NPR (`reconhecerLocal`, tesseract.js 'por', no navegador).
 * Um leitor só: nada de segundo motor.
 *
 * - Cada página do PDF (até 3) é desenhada pelo pdfjs num canvas → PNG → OCR, primeiro a 100 dpi e, sem linha com DV, a 200 dpi.
 *   ⚠ NÃO a 300 dpi: medido no boleto real (a figura dentro do PDF tem 95 ppi), o canvas a 300 dpi borra a ampliação e o OCR erra a
 *   linha (0 de 2); a 100 dpi leu a linha, o CNPJ e o vencimento nas 2 vias; a 200 dpi, a linha. Quem decide é o DV, nunca o OCR.
 * - Do texto, SÓ o que tem DV vale: a linha digitável (`acharBoletosNoTexto`; o valor e o vencimento saem da PRÓPRIA linha) e o
 *   CPF/CNPJ do beneficiário/pagador (`documentosDoTexto`, inclusive o CNPJ impresso com 15 dígitos e zero na frente).
 * - O NOME do beneficiário é o texto da linha do documento antes do "|"/"CPF"/"CNPJ"; o OCR nunca decide sozinho: o beneficiário
 *   vem SEMPRE com `confira`. Documento que aparece nos dois rótulos é de nenhum; mais de um = ambíguo (null + confira), a regra do
 *   `lerBoleto`.
 * - Nenhuma linha com DV certo = `{ k: 'nada' }` com a frase do PDF-imagem: nunca inventa número.
 * Só no NAVEGADOR (canvas + worker do OCR). A Lambda da entrada segue com o "O PDF é uma imagem" (lá não há canvas).
 */
import { importarDoApp } from '@/lib/app/falhaDeVersao';
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { acharBoletosNoTexto, type BoletoNormalizado } from '@/lib/financeiro/linhaDigitavel';
import { documentosDoTexto, type ParteDoBoleto } from '@/lib/financeiro/boleto/lerBoleto';
import type { LeituraDaCaixa } from '@/lib/financeiro/boleto/lerDaCaixa';
import { reconhecerLocal } from '@/lib/ocr/ocrLocal';

export const FRASE_OCR_SEM_LINHA = 'Li a imagem do PDF, mas não achei uma linha digitável com DV certo. Digite a linha digitável.';
export const FRASE_OCR_FALHOU = 'Não consegui ler a imagem deste PDF. Digite a linha digitável.';
/** Até quantas páginas o OCR lê (o boleto escaneado tem 1; a 4ª em diante não é boleto). */
export const PAGINAS_DO_OCR = 3;
/** As resoluções tentadas, em ordem (dpi): para na primeira que dá uma linha com DV certo. */
export const DPI_DO_OCR = [100, 200] as const;

const ROTULO_BENEFICIARIO = /benefici[aá]rio|cedente/i;
/** "Beneficiário final", "Sacador/Avalista" e "Agência/Código do Beneficiário" sozinhos não são o beneficiário do título. */
const ROTULO_FORA = /benefici[aá]rio\s+final|sacador|avalista/i;
const ROTULO_PAGADOR = /(?:^|\s)(?:pagador|sacado(?!r))\b/i;
/** Onde o nome acaba na linha do documento: "BERRANTE COMERCIO | CPF/CNPJ: 0…" → "BERRANTE COMERCIO". */
const FIM_DO_NOME = /\s*(?:\||\bCPF\b|\bCNPJ\b|\bCNPI\b)/i;

function nomeDaLinha(linha: string, rotulo: RegExp): string | null {
  let t = linha;
  const r = rotulo.exec(t);
  if (r) t = t.slice((r.index ?? 0) + r[0].length).replace(/^\s*:?\s*/, '');
  const fim = FIM_DO_NOME.exec(t);
  const nome = (fim ? t.slice(0, fim.index) : t).trim();
  if (nome.length < 3 || ROTULO_BENEFICIARIO.test(nome) || /^[\d\s./-]+$/.test(nome)) return null;
  return nome;
}

/** Os documentos (com DV) e o nome achados junto de um rótulo: a própria linha e as 2 de baixo (no boleto, o valor fica abaixo). */
function parteDoRotulo(linhas: string[], ehRotulo: (l: string) => boolean, rotuloDoNome: RegExp): { docs: string[]; nome: string | null } {
  const docs: string[] = [];
  let nome: string | null = null;
  linhas.forEach((l, i) => {
    if (!ehRotulo(l)) return;
    for (const alvo of linhas.slice(i, i + 3)) {
      const achados = documentosDoTexto(alvo);
      if (achados.length === 0) continue;
      docs.push(...achados);
      nome ??= nomeDaLinha(alvo, rotuloDoNome);
      break;
    }
  });
  return { docs: [...new Set(docs)], nome };
}

/** O que o texto do OCR de UMA ou mais páginas diz do boleto: só o que tem DV. Puro (o teste passa o texto). */
export function lerBoletoDoTextoOcr(textos: string[]): LeituraDaCaixa {
  const boletos: BoletoNormalizado[] = [];
  const paginaDeCada: number[] = [];
  textos.forEach((t, p) => {
    for (const b of acharBoletosNoTexto(t)) {
      if (boletos.some((x) => x.codigo_barras === b.codigo_barras)) continue;
      boletos.push(b);
      paginaDeCada.push(p + 1);
    }
  });
  if (boletos.length === 0) return { k: 'nada', frase: FRASE_OCR_SEM_LINHA };

  const linhas = textos.join('\n').split('\n');
  const ben = parteDoRotulo(linhas, (l) => ROTULO_BENEFICIARIO.test(l) && !ROTULO_FORA.test(l), ROTULO_BENEFICIARIO);
  const pag = parteDoRotulo(linhas, (l) => ROTULO_PAGADOR.test(l), ROTULO_PAGADOR);
  const docsBen = ben.docs.filter((d) => !pag.docs.includes(d));
  const docsPag = pag.docs.filter((d) => !ben.docs.includes(d));
  const beneficiario: ParteDoBoleto = { documento: docsBen.length === 1 ? docsBen[0] : null, nome: ben.nome, confira: true };
  const pagador: ParteDoBoleto = { documento: docsPag.length === 1 ? docsPag[0] : null, nome: pag.nome, confira: docsPag.length !== 1 };
  return { k: 'boletos', boletos, beneficiario, pagador, paginaDeCada, totalDePaginas: textos.length };
}

export interface DependenciasDoOcr {
  /** As páginas do PDF como imagem, na resolução pedida (no app: o pdfjs num canvas). */
  paginas: (bytes: ArrayBuffer, dpi: number) => Promise<Blob[]>;
  /** O OCR de uma imagem (no app: `reconhecerLocal`). */
  reconhecer: (imagem: Blob) => Promise<string>;
}

/** A leitura com as dependências injetadas (o teste roda sem canvas nem tesseract). Falhou o desenho/OCR = a frase, nunca um erro cru. */
export const lerBoletoDaImagemCom = (dep: DependenciasDoOcr) => async (bytes: ArrayBuffer): Promise<LeituraDaCaixa> => {
  try {
    let lida: LeituraDaCaixa = { k: 'nada', frase: FRASE_OCR_SEM_LINHA };
    for (const dpi of DPI_DO_OCR) {
      const imagens = await dep.paginas(bytes.slice(0), dpi);
      const textos: string[] = [];
      for (const img of imagens.slice(0, PAGINAS_DO_OCR)) textos.push(await dep.reconhecer(img));
      lida = lerBoletoDoTextoOcr(textos);
      if (lida.k === 'boletos') return lida;
    }
    return lida;
  } catch (e) {
    console.warn('[ocr-boleto] a imagem do PDF não foi lida:', e);
    return { k: 'nada', frase: FRASE_OCR_FALHOU };
  }
};

/** As páginas do PDF desenhadas na resolução pedida (o pdfjs do app, o mesmo do `VisualizadorDeDocumento`), cada uma em PNG. Só no navegador. */
export async function paginasDoPdfComoImagem(bytes: ArrayBuffer, dpi: number): Promise<Blob[]> {
  const pdfjs = await importarDoApp(() => import('pdfjs-dist'));
  pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)) }).promise;
  const imagens: Blob[] = [];
  for (let n = 1; n <= Math.min(pdf.numPages, PAGINAS_DO_OCR); n++) {
    const pg = await pdf.getPage(n);
    const vp = pg.getViewport({ scale: dpi / 72 });
    const c = document.createElement('canvas');
    c.width = Math.ceil(vp.width);
    c.height = Math.ceil(vp.height);
    const ctx = c.getContext('2d');
    if (!ctx) throw new Error('canvas sem contexto 2d');
    await pg.render({ canvasContext: ctx, viewport: vp, canvas: c }).promise;
    const png = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/png'));
    if (!png) throw new Error('a página não virou imagem');
    imagens.push(png);
  }
  await pdf.destroy();
  return imagens;
}

/** O boleto do PDF-imagem, no navegador: chame quando a Caixa disser "O PDF é uma imagem" (`FRASE_PDF_IMAGEM` do `lerDaCaixa`). */
export const lerBoletoDaImagem = lerBoletoDaImagemCom({ paginas: paginasDoPdfComoImagem, reconhecer: reconhecerLocal });
