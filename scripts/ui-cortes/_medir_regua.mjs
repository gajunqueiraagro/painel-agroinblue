import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const AQUI = path.dirname(fileURLToPath(import.meta.url));
const [URL_, REG] = process.argv.slice(2);
const servidor = await createServer({ configFile: path.join(AQUI, 'vite.config.mts'), server: { port: 0, host: '127.0.0.1' }, logLevel: 'silent' });
await servidor.listen();
const nav = await chromium.launch();
try {
  const p = await nav.newPage({ viewport: { width: 1168, height: 760 } });
  await p.goto(`http://127.0.0.1:${servidor.httpServer.address().port}/index.html?${URL_}`, { timeout: 120000 }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(3500);
  const r = await p.evaluate((reg) => {
    const raiz = reg ? document.querySelector(reg) : document.querySelector('[data-casca]') ?? document.body;
    const out = {};
    const add = (k, el) => { const t = el.textContent.trim().replace(/\s+/g, ' ').slice(0, 30); (out[k] ??= []).push(t); };
    for (const el of raiz.querySelectorAll('*')) {
      const b = el.getBoundingClientRect(); if (!b.width || !b.height) continue;
      const c = getComputedStyle(el); if (c.visibility === 'hidden') continue;
      const temTexto = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      const fs = parseFloat(c.fontSize);
      const tag = el.tagName.toLowerCase();
      const titulo = /^h[1-3]$/.test(tag) || el.getAttribute('role') === 'heading';
      if (temTexto && fs > (titulo ? 14 : 10)) add(`fonte ${fs}px${titulo ? ' (título)' : ''} <${tag}>`, el);
      if (tag === 'tr' && b.height > 24.5) add(`linha ${Math.round(b.height)}px`, el);
      if ((tag === 'button' || tag === 'input' || el.getAttribute('role') === 'combobox') && b.height > 24.5) add(`controle ${Math.round(b.height)}px <${tag}>`, el);
    }
    return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, `${v.length}× ex.: ${[...new Set(v)].slice(0, 3).join(' | ')}`]));
  }, REG ?? null);
  console.log(JSON.stringify(r, null, 1));
} finally { await nav.close(); await servidor.close(); }
