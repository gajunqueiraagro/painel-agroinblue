/* OF-TELA-ORDEM-01 — os prints do modal único da TecnoSpeed no PIOR CASO (bancada SINTÉTICA), 1168×657 e 1366×768. Uso: `node scripts/ui-cortes/fotoOfOrdem.mjs <pasta>` */
import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const AQUI = path.dirname(fileURLToPath(import.meta.url));
const [PASTA] = process.argv.slice(2);
if (!PASTA) { console.error('uso: fotoOfOrdem.mjs <pasta>'); process.exit(2); }
fs.mkdirSync(PASTA, { recursive: true });
const s = await createServer({ configFile: path.join(AQUI, 'vite.config.mts'), server: { port: 0, host: '127.0.0.1' } }); await s.listen();
const base = `http://127.0.0.1:${s.httpServer.address().port}`; const b = await chromium.launch();
try {
  for (const [w, h] of [[1168, 657], [1366, 768]]) for (const passo of ['1', '2', '3pj', '4', '5']) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.goto(`${base}/?tela=contas&barra=32&of=ordem&passo=${passo}&lateral=1&cli=Santa%20Rita%20Sint%C3%A9tica&faz=Global`);
    await p.locator('[data-testid="of-passo-5"]').waitFor({ timeout: 15000 }); await p.waitForTimeout(500);
    const f = path.join(PASTA, `of-ordem-passo-${passo}-${w}.png`); await p.screenshot({ path: f }); console.log(f); await p.close();
  }
} finally { await b.close(); await s.close(); }
