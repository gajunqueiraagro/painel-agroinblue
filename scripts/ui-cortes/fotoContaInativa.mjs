/* CONTA-INATIVA-NO-LANCAMENTO-01 — o print 1168 do Editar com a conta inativa (barra lateral real) + a medição do gatilho e do selo.
 * Uso: `node scripts/ui-cortes/fotoContaInativa.mjs <pasta>` */
import { createServer } from 'vite'; import { chromium } from '@playwright/test'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const AQUI = path.dirname(fileURLToPath(import.meta.url)); const [PASTA] = process.argv.slice(2); fs.mkdirSync(PASTA, { recursive: true });
const s = await createServer({ configFile: path.join(AQUI, 'vite.config.mts'), server: { port: 0, host: '127.0.0.1' } }); await s.listen();
const base = `http://127.0.0.1:${s.httpServer.address().port}`; const b = await chromium.launch();
try {
  const p = await b.newPage({ viewport: { width: 1168, height: 700 } });
  await p.goto(`${base}/index.html?tela=lancamento&m=editar&v=sal&inativa=1&lateral=1&cli=NJ%20Pecu%C3%A1ria&faz=Global`); await p.waitForTimeout(3500);
  const m = await p.evaluate(() => {
    const selo = document.querySelector('[data-testid="selo-fora-das-opcoes"]'); const gat = selo?.closest('button');
    const cs = (e) => (e ? { fonte: parseFloat(getComputedStyle(e).fontSize), altura: Math.round(e.getBoundingClientRect().height * 10) / 10 } : null);
    return { gatilho: cs(gat), selo: cs(selo), textoDoGatilho: gat?.textContent?.trim() ?? null, temId: document.body.textContent.includes('b86a4669'),
      resumo: [...document.querySelectorAll('[data-testid="resumo-lancamento"] *')].map((e) => e.textContent?.trim()).find((t) => t?.includes('· inativa')) ?? null };
  });
  await p.screenshot({ path: path.join(PASTA, 'editar-conta-inativa-1168.png') });
  const md = ['# CONTA-INATIVA-NO-LANCAMENTO-01 — medição (1168×700)', '', `gatilho da Conta origem: "${m.textoDoGatilho}" · ${m.gatilho?.fonte}px · ${m.gatilho?.altura}px`,
    `selo "inativa": ${m.selo?.fonte}px · ${m.selo?.altura}px`, `Resumo: "${m.resumo}"`, `o id cru aparece na tela: ${m.temId ? 'SIM ✕' : 'não ✓'}`, ''];
  fs.writeFileSync(path.join(PASTA, 'medicao.md'), md.join('\n')); console.log(md.join('\n'));
} finally { await b.close(); await s.close(); }
