/**
 * OCR-UM-LEITOR-01 (Chat 29/11 11:14) — O MOTOR DE OCR DA CASA, UM SÓ: o tesseract.js que nasceu no OCR da NPR em foto (IMPORTAR-ABATE-LOTES-01)
 * e agora também lê o boleto PDF-IMAGEM da Caixa (`boletoDaImagem`). Nada de segundo motor.
 *
 *  - o motor, o núcleo (wasm embutido no .wasm.js) e o idioma 'por' saem dos assets do próprio build (`?url` do node_modules),
 *    nunca do CDN (o padrão do tesseract.js é o jsdelivr: por isso todo caminho é passado à mão);
 *  - o tesseract.js entra por `import()` dinâmico: fica fora do pacote principal.
 * Movido VERBATIM de `src/lib/oc/importar/nprOcr.ts` (só o `export` na frente do `reconhecerLocal`).
 */
import { importarDoApp } from '@/lib/app/falhaDeVersao';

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
export async function reconhecerLocal(arquivo: Blob): Promise<string> {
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
