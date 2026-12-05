/* RECORRENCIA-MODAL-02 — a TELA REAL do modal (bancada SINTÉTICA) a 1168×760 e 1366×768, Nova e Editar, com a MEDIÇÃO (getComputedStyle):
 * o tamanho do modal, se o corpo/Resumo rolam, a fonte e a altura dos campos, rótulos, título, botões, a régua dos meses (os gerados).
 * Uso: `node scripts/ui-cortes/fotoRecorrenciaModal.mjs <pasta>` */
import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const [PASTA] = process.argv.slice(2);
fs.mkdirSync(PASTA, { recursive: true });
const servidor = await createServer({ configFile: path.join(AQUI, 'vite.config.mts'), server: { port: 0, host: '127.0.0.1' } });
await servidor.listen();
const base = `http://127.0.0.1:${servidor.httpServer.address().port}`;
const navegador = await chromium.launch();
const linhas = ['# RECORRENCIA-MODAL-02 — medição (getComputedStyle, bancada sintética)', ''];
try {
  for (const [w, h] of [[1168, 760], [1366, 768]]) for (const v of ['', 'editar']) {
    const p = await navegador.newPage({ viewport: { width: w, height: h } });
    await p.goto(`${base}/index.html?tela=recorrencia-modal&v=${v}`); await p.waitForTimeout(2500);
    const m = await p.evaluate(() => {
      const d = document.querySelector('[role="dialog"]'); const r = d?.getBoundingClientRect();
      const corpo = document.querySelector('[data-testid="corpo-da-recorrencia"]'); const res = document.querySelector('[data-testid="rec-resumo"]');
      const f = (sel) => { const e = document.querySelector(sel); if (!e) return null; const cs = getComputedStyle(e); return { fonte: parseFloat(cs.fontSize), altura: Math.round(e.getBoundingClientRect().height) }; };
      const meses = [...document.querySelectorAll('[data-testid="rec-mes"]')];
      return {
        modal: r ? `${Math.round(r.width)} × ${Math.round(r.height)}` : '—',
        corpoRola: corpo ? corpo.scrollHeight > corpo.clientHeight + 1 : null, resumoRola: res ? res.scrollHeight > res.clientHeight + 1 : null,
        titulo: f('[role="dialog"] h2'), descricao: f('[data-testid="rec-descricao"]'), rotulo: f('[data-testid="bloco-identificacao"] label'),
        botao: f('[data-testid="rec-salvar"]'), frase: f('[data-testid="rec-frase"]'), mes: f('[data-testid="rec-mes"]'),
        meses: meses.length, gerados: meses.filter((x) => x.hasAttribute('data-gerado')).length,
        frase_texto: (document.querySelector('[data-testid="rec-frase"]')?.textContent ?? '').trim(),
      };
    });
    const nome = `${v || 'nova'}-${w}`;
    await p.screenshot({ path: path.join(PASTA, `${nome}.png`) });
    linhas.push(`## ${v || 'nova'} · ${w}×${h}`, '', `modal ${m.modal} · corpo rola: ${m.corpoRola ? 'SIM ✕' : 'não ✓'} · Resumo rola: ${m.resumoRola ? 'SIM ✕' : 'não ✓'}`, '',
      '| elemento | fonte | altura |', '|---|---|---|',
      ...['titulo', 'descricao', 'rotulo', 'botao', 'frase', 'mes'].map((k) => `| ${k} | ${m[k]?.fonte ?? '—'} px | ${m[k]?.altura ?? '—'} px |`), '',
      `régua: ${m.meses} meses · ${m.gerados} gerados (verde) · frase: "${m.frase_texto}"`, '');
    await p.close();
  }
  fs.writeFileSync(path.join(PASTA, 'medicao.md'), linhas.join('\n'));
  console.log(linhas.join('\n'));
} finally { await navegador.close(); await servidor.close(); }
