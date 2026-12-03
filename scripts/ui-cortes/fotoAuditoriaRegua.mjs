/* HOTFIX AUDITORIA-REGUA-01 (Chat 14:46, Gabriel 14:43) — a MEDIÇÃO célula a célula (getComputedStyle) da Central de Auditoria, do detalhe
 * dela e da tabela da aba Auditoria do lançamento contra a RÉGUA DO CPR, a 1168×700 com a barra lateral real, + os prints.
 * Uso: `node scripts/ui-cortes/fotoAuditoriaRegua.mjs <pasta>` — grava central-1168.png, central-detalhe-1168.png, aba-1168.png e medicao.md. */
import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const AQUI = path.dirname(fileURLToPath(import.meta.url));
const [PASTA] = process.argv.slice(2);
if (!PASTA) { console.error('uso: fotoAuditoriaRegua.mjs <pasta>'); process.exit(2); }
fs.mkdirSync(PASTA, { recursive: true });
const s = await createServer({ configFile: path.join(AQUI, 'vite.config.mts'), server: { port: 0, host: '127.0.0.1' } }); await s.listen();
const base = `http://127.0.0.1:${s.httpServer.address().port}`; const b = await chromium.launch();
const LAT = '&lateral=1&cli=NJ%20Pecu%C3%A1ria&faz=Global';
/* [rótulo, seletor, fonte máx da régua, altura da régua (null = não mede)] — mede o 1º que casa */
const CENAS = [
  ['central', `tela=central-auditoria&v=${LAT}`, '[data-testid="central-auditoria"]', [
    ['título da tela', '[data-testid="central-auditoria"] h2', 14, null],
    ['subtítulo', '[data-testid="central-auditoria"] h2 + span', 10, null],
    ['faixa dos filtros', '[data-testid="central-filtros"]', null, 24],
    ['rótulo "Período"', '[data-testid="central-filtros"] > span', 10, null],
    ['campo de data (De)', '[data-testid="central-de"] input, input[data-testid="central-de"]', 10, 24],
    ['seletor Usuário', '[data-testid="central-usuario"] button', 10, 24],
    ['seletor Ação', '[data-testid="central-acao"] button', 10, 24],
    ['seletor Tela', '[data-testid="central-tela"] button', 10, 24],
    ['busca', '[data-testid="central-busca"]', 10, 24],
    ['cabeçalho da tabela', '[data-testid="central-quadro"] thead tr', 9.5, 22],
    ['linha da tabela', '[data-testid="central-linha"]', null, 24],
    ['célula Data', '[data-testid="central-linha"] td:nth-child(1)', 9, null],
    ['célula Hora', '[data-testid="central-linha"] td:nth-child(2)', 9, null],
    ['célula Usuário', '[data-testid="central-linha"] td:nth-child(3)', 10, null],
    ['selo da Ação', '[data-testid="central-linha"] td:nth-child(4) span', 9.5, null],
    ['célula Tela', '[data-testid="central-linha"] td:nth-child(5)', 10, null],
    ['célula O quê', '[data-testid="central-oque"]', 10, null],
    ['célula O que mudou', '[data-testid="central-mudou"] span span:last-child', 10, null],
    ['rodapé', '[data-testid="central-rodape"]', 10, 23],
  ]],
  ['central-detalhe', `tela=central-auditoria&v=detalhe${LAT}`, '[role="dialog"]', [
    ['título do modal', '[role="dialog"] h2', 14, null],
    ['descrição', '[role="dialog"] h2 + p', 10, null],
    ['cabeçalho', '[data-testid="central-detalhe"] thead tr', 9.5, 22],
    ['linha Campo·Antes·Depois', '[data-testid="central-detalhe-campo"]', 10, 24],
    ['botão Abrir o lançamento', '[data-testid="central-abrir-lancamento"]', 10, 22],
  ]],
  ['aba', `tela=tabela-auditoria&v=${LAT}`, '[data-testid="tabela-auditoria"]', [
    ['cabeçalho', '[data-testid="tabela-auditoria"] thead tr', 9.5, 22],
    ['linha do evento', '[data-testid="auditoria-linha"]', 10, 24],
    ['célula Data', '[data-testid="auditoria-linha"] td:nth-child(1)', 9, null],
    ['célula Hora', '[data-testid="auditoria-linha"] td:nth-child(2)', 9, null],
    ['célula Usuário', '[data-testid="auditoria-autor"]', 10, null],
    ['selo da Ação', '[data-testid="auditoria-linha"] td:nth-child(4) span', 9.5, null],
    ['sublinha (campo)', '[data-testid="auditoria-sublinha"]', 10, null],
    ['rodapé', '[data-testid="auditoria-rodape"]', 10, 23],
  ]],
];
const md = ['# AUDITORIA-REGUA-01 — medição célula a célula (getComputedStyle, 1168×700, barra lateral real)', '', 'Régua do CPR: título 14 · filtros 24/10 · cabeçalho 9,5/22 · texto 10 · data 9 · linha 24 · botão 22 a 9,5–10.', ''];
let falhas = 0;
try {
  for (const [nome, q, regiao, itens] of CENAS) {
    const p = await b.newPage({ viewport: { width: 1168, height: 700 } });
    await p.goto(`${base}/index.html?${q}`); await p.waitForTimeout(3000);
    const m = await p.evaluate((its) => its.map(([r, sel, fMax, h]) => {
      const e = document.querySelector(sel); if (!e) return { r, falta: true };
      const cs = getComputedStyle(e); return { r, fonte: parseFloat(cs.fontSize), altura: Math.round(e.getBoundingClientRect().height * 10) / 10, fMax, h };
    }), itens);
    md.push(`## ${nome}`, '', '| elemento | fonte | régua | altura | régua | |', '|---|---|---|---|---|---|');
    for (const x of m) {
      if (x.falta) { md.push(`| ${x.r} | — | | — | | AUSENTE |`); continue; }
      const ok = (x.fMax == null || x.fonte <= x.fMax) && (x.h == null || x.altura === x.h);
      if (!ok) falhas++;
      md.push(`| ${x.r} | ${x.fonte}px | ${x.fMax ?? '—'} | ${x.altura}px | ${x.h ?? '—'} | ${ok ? 'confere' : 'PASSA ✕'} |`);
    }
    md.push('');
    await p.screenshot({ path: path.join(PASTA, `${nome}-1168.png`) });
    await p.close();
  }
  md.push(`Resultado: ${falhas ? `${falhas} acima da régua ✕` : 'tudo dentro da régua ✓'}`);
  fs.writeFileSync(path.join(PASTA, 'medicao.md'), md.join('\n')); console.log(md.join('\n'));
} finally { await b.close(); await s.close(); }
