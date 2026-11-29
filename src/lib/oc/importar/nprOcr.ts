/**
 * NPR-OCR — a NPR (Nota Promissória Rural) em FOTO ou escaneada é lida NO NAVEGADOR (tesseract.js), sem serviço de fora:
 *
 *  - o motor, o núcleo (wasm embutido no .wasm.js) e o idioma 'por' saem dos assets do próprio build (`?url` do node_modules),
 *    nunca do CDN (o padrão do tesseract.js é o jsdelivr: por isso todo caminho é passado à mão);
 *  - o tesseract.js entra por `import()` dinâmico: fica fora do pacote principal;
 *  - a leitura do texto (`lerNprDoTexto`) é pura e tolera o ruído do OCR (espaço quebrado, 'O' no lugar de '0');
 *    o que não é certo vai em `confira` (frase curta), nunca em silêncio.
 */

import { importarDoApp } from '@/lib/app/falhaDeVersao';
export interface NprLida {
  numero: string | null;
  valor: number | null;
  /** 'AAAA-MM-DD' */
  vencimento: string | null;
  confira: string[];
}

/** O OCR lê 'O' por '0' no meio de algarismos: só troca em trechos que começam por algarismo (ou 'O' colado a um). */
function corrigirDigitos(texto: string): string {
  return texto.replace(/(?:[Oo](?=\d)|\d)[\dOo.,/-]*/g, t => t.replace(/[Oo]/g, '0'));
}

function normalizar(texto: string): string {
  return corrigirDigitos(texto.replace(/\r/g, '').replace(/[ \t]/g, ' '));
}

// ── número ──────────────────────────────────────────────────────────────────────────────────────
// "Nº 9362/A", "N° 9362-A", "NPR 9362/A", "NPR Nº 9362/A", "N.º 9362"
const RE_NUMERO = /(?:\bNPR\b\s*(?:N\s*\.?\s*[º°o]\s*\.?)?|\bN\s*\.?\s*[º°]|\bN[o0]\.)\s*[:.]?\s*(\d{1,9})(?:\s?([/-])\s?([A-Z]{1,2})\b)?/i;

function lerNumero(texto: string): string | null {
  const m = RE_NUMERO.exec(texto);
  if (!m) return null;
  return m[2] && m[3] ? `${m[1]}${m[2]}${m[3].toUpperCase()}` : m[1];
}

// ── valor ───────────────────────────────────────────────────────────────────────────────────────
// "173.312,74", "173 . 312 ,74", "173312,74"; o "R$" e o "valor" antes dão o rótulo
const RE_DINHEIRO = /\d{1,3}(?:\s?\.\s?\d{3})+\s?,\s?\d{2}(?!\d)|\d+\s?,\s?\d{2}(?!\d)/g;

interface Dinheiro { valor: number; pos: number; comValor: boolean; comRS: boolean }

function lerDinheiros(texto: string): Dinheiro[] {
  const achados: Dinheiro[] = [];
  for (const m of texto.matchAll(RE_DINHEIRO)) {
    const pos = m.index ?? 0;
    const limpo = m[0].replace(/\s/g, '').replace(/\./g, '').replace(',', '.');
    const valor = Number(limpo);
    if (!Number.isFinite(valor) || valor <= 0) continue;
    const inicioDaLinha = texto.lastIndexOf('\n', pos - 1) + 1;
    const antes = texto.slice(Math.max(inicioDaLinha, pos - 30), pos);
    achados.push({ valor, pos, comValor: /valor/i.test(antes), comRS: /R\s?\$\s*$/i.test(antes) });
  }
  return achados;
}

function escolherValor(dinheiros: Dinheiro[], confira: string[]): number | null {
  if (dinheiros.length === 0) return null;
  const comValor = dinheiros.filter(d => d.comValor);
  const comRS = dinheiros.filter(d => d.comRS);
  let escolhido: Dinheiro;
  if (comValor.length > 0) escolhido = comValor[0]; // o "valor" mais alto na nota
  else if (comRS.length > 0) escolhido = comRS.reduce((a, b) => (b.valor > a.valor ? b : a)); // o maior com "R$"
  else {
    escolhido = dinheiros.reduce((a, b) => (b.valor > a.valor ? b : a));
    confira.push('valor sem rótulo');
  }
  const distintos = new Set(dinheiros.map(d => d.valor));
  if (distintos.size > 1) confira.push('mais de um valor na nota');
  return escolhido.valor;
}

// ── vencimento ──────────────────────────────────────────────────────────────────────────────────
// "Vencimento 27/11/2026", "vencimento: 27.11.2026", "Vencto. em 27-11-26"
const RE_VENCIMENTO = /venc\w*\.?\s*(?:em)?\s*[:.]?\s*(\d{1,2})\s?[/.-]\s?(\d{1,2})\s?[/.-]\s?(\d{4}|\d{2})(?!\d)/i;

function dataIso(dia: number, mes: number, ano: number): string | null {
  const d = new Date(Date.UTC(ano, mes - 1, dia));
  if (d.getUTCFullYear() !== ano || d.getUTCMonth() !== mes - 1 || d.getUTCDate() !== dia) return null;
  return `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

function lerVencimento(texto: string, confira: string[]): string | null {
  const m = RE_VENCIMENTO.exec(texto);
  if (!m) return null;
  const ano = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
  const iso = dataIso(Number(m[1]), Number(m[2]), ano);
  if (!iso) confira.push('vencimento ilegível');
  return iso;
}

/** Lê número, valor e vencimento do texto do OCR. Nada achado = null. */
export function lerNprDoTexto(texto: string): NprLida | null {
  const t = normalizar(texto);
  const confira: string[] = [];
  const numero = lerNumero(t);
  const valor = escolherValor(lerDinheiros(t), confira);
  const vencimento = lerVencimento(t, confira);
  if (numero === null && valor === null && vencimento === null) return null;
  if (numero === null) confira.push('número não encontrado');
  if (valor === null) confira.push('valor não encontrado');
  if (vencimento === null && !confira.includes('vencimento ilegível')) confira.push('vencimento não encontrado');
  return { numero, valor, vencimento, confira };
}

/** A mesma leitura com o OCR injetado (teste sem tesseract). */
export function lerNprDaImagemCom(reconhecer: (b: Blob) => Promise<string>): (arquivo: Blob) => Promise<NprLida | null> {
  return async arquivo => lerNprDoTexto(await reconhecer(arquivo));
}

// O teste de SIMD do wasm (o mesmo módulo mínimo do wasm-feature-detect): com SIMD o núcleo é mais rápido.
const WASM_SIMD = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]);

function temSimd(): boolean {
  try { return WebAssembly.validate(WASM_SIMD); } catch { return false; }
}

/** O motor roda num Worker de blob: o caminho tem de ser absoluto (relativo não resolve dentro do blob). */
function absoluta(url: string): string {
  return new URL(url, window.location.href).href;
}

/** OCR local da imagem: cria o worker 'por', reconhece, encerra. */
async function reconhecerLocal(arquivo: Blob): Promise<string> {
  /* tudo por import() DINÂMICO: o módulo carrega sem o tesseract (teste, outra worktree); os arquivos só se pedem quando o OCR roda */
  /* pelo dono do import() dinâmico (`importarDoApp`: a versão nova do app vira o aviso de recarregar, nunca um erro cru) */
  const [{ createWorker, OEM }, { default: urlDoMotor }, { default: urlDoNucleo }, { default: urlDoNucleoSimd }, { default: urlDoIdioma }] = await Promise.all([
    importarDoApp(() => import('tesseract.js')),
    importarDoApp(() => import('tesseract.js/dist/worker.min.js?url')),
    importarDoApp(() => import('tesseract.js-core/tesseract-core-lstm.wasm.js?url')),
    importarDoApp(() => import('tesseract.js-core/tesseract-core-simd-lstm.wasm.js?url')),
    importarDoApp(() => import('@tesseract.js-data/por/4.0.0_best_int/por.traineddata.gz?url')),
  ]);
  // o idioma vai como DADO ({ code, data }): o tesseract não monta URL nenhuma (o nome com hash do build não casaria)
  const resp = await fetch(absoluta(urlDoIdioma));
  if (!resp.ok) throw new Error(`idioma do OCR indisponível (${resp.status})`);
  const data = new Uint8Array(await resp.arrayBuffer());
  const worker = await createWorker([{ code: 'por', data }], OEM.LSTM_ONLY, {
    workerPath: absoluta(urlDoMotor),
    corePath: absoluta(temSimd() ? urlDoNucleoSimd : urlDoNucleo),
    cacheMethod: 'none',
  });
  try {
    const r = await worker.recognize(arquivo);
    return r.data.text;
  } finally {
    await worker.terminate();
  }
}

/** Lê a NPR da foto/escaneado, no navegador. */
export const lerNprDaImagem: (arquivo: Blob) => Promise<NprLida | null> = lerNprDaImagemCom(reconhecerLocal);
