/* OF-TERMO-V3 — o TEXTO INTEIRO do termo v3 na página do titular a 390 (celular), PF e PJ (bancada SINTÉTICA): o quadro do texto é aberto
 * na altura toda para o print mostrar tudo. Uso: `node scripts/ui-cortes/fotoTermoV3.mjs <pasta>` */
import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const AQUI = path.dirname(fileURLToPath(import.meta.url));
const [PASTA] = process.argv.slice(2);
if (!PASTA) { console.error('uso: fotoTermoV3.mjs <pasta>'); process.exit(2); }
fs.mkdirSync(PASTA, { recursive: true });
const s = await createServer({ configFile: path.join(AQUI, 'vite.config.mts'), server: { port: 0, host: '127.0.0.1' } }); await s.listen();
const base = `http://127.0.0.1:${s.httpServer.address().port}`; const b = await chromium.launch();
try {
  for (const [nome, extra] of [['pf', ''], ['pj', '&pj=1']]) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    await p.goto(`${base}/?tela=termo-of${extra}`);
    await p.locator('[data-testid="termo-texto"]').waitFor({ timeout: 15000 }); await p.waitForTimeout(400);
    await p.screenshot({ path: path.join(PASTA, `termo-v3-${nome}-390-tela.png`) });
    await p.evaluate(() => { const t = document.querySelector('[data-testid="termo-texto"]'); if (t instanceof HTMLElement) { t.style.height = 'auto'; t.style.overflow = 'visible'; } });
    await p.screenshot({ path: path.join(PASTA, `termo-v3-${nome}-390-inteiro.png`), fullPage: true });
    const texto = await p.locator('[data-testid="termo-texto"]').innerText();
    fs.writeFileSync(path.join(PASTA, `termo-v3-${nome}.txt`), texto);
    console.log(nome, 'restos:', JSON.stringify((texto.match(/\[[^\]\n]{0,80}\]?|☐|n[ãa]o se aplica|\{\{|\}\}|conferid[oa] no aceite|preencher/gi) ?? [])));
    await p.close();
  }
} finally { await b.close(); await s.close(); }
