/* VENCIDOS-RESOLVER-01 × CPR-REGUA (Chat 06:20) — a TABELA DE MEDIÇÃO (getComputedStyle, elemento × px × CPR) e o PRINT LADO A LADO do
 * Resolver vencidos com a lista da CPR, na bancada SINTÉTICA a 1168 (barra lateral aberta).
 * Uso: `node scripts/ui-cortes/fotoResolverRegua.mjs <pasta>` — grava cpr.png, resolver.png, lado-a-lado.png e medicao.md. */
import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const [PASTA] = process.argv.slice(2);
if (!PASTA) { console.error('uso: fotoResolverRegua.mjs <pasta>'); process.exit(2); }
fs.mkdirSync(PASTA, { recursive: true });
const servidor = await createServer({ configFile: path.join(AQUI, 'vite.config.mts'), server: { port: 0, host: '127.0.0.1' } });
await servidor.listen();
const base = `http://127.0.0.1:${servidor.httpServer.address().port}`;
const navegador = await chromium.launch();
const VIEW = { width: 1168, height: 700 };

/* mede: a fonte (px), o peso e a altura da caixa do PRIMEIRO elemento que casa o seletor */
const medir = (sels) => sels.map(([rotulo, sel, alturaDe]) => {
  const e = document.querySelector(sel);
  if (!e) return { rotulo, sel, falta: true };
  const cs = getComputedStyle(e);
  const alvoAltura = alturaDe ? e.closest(alturaDe) ?? e : e;
  return { rotulo, sel, fonte: parseFloat(cs.fontSize), peso: cs.fontWeight, altura: Math.round(alvoAltura.getBoundingClientRect().height * 10) / 10 };
});

try {
  const p1 = await navegador.newPage({ viewport: VIEW });
  await p1.goto(`${base}/index.html?tela=cpr`); await p1.waitForTimeout(2000);
  const cpr = await p1.evaluate(medir, [
    ['texto da linha (Descrição)', '[data-tabela-que-rola] [data-celula-status]', null],
    ['cabeçalho', '[data-tabela-que-rola] [role="columnheader"], [data-tabela-que-rola] [data-cabecalho] button, [data-tabela-que-rola] [data-cabecalho]', null],
    ['data', '[data-tabela-que-rola] [data-celula-data]', null],
    ['status (palavra)', '[data-tabela-que-rola] [data-celula-status] > span', null],
    ['altura da linha', '[data-tabela-que-rola] [data-celula-status]', '[data-linha-cpr], [role="row"]'],
  ]);
  /* o texto da linha da CPR: a fonte do PAI da célula de status (a linha) */
  const linhaCpr = await p1.evaluate(() => { const s = document.querySelector('[data-tabela-que-rola] [data-celula-status]'); const l = s?.parentElement;
    return l ? { fonte: parseFloat(getComputedStyle(l).fontSize), altura: Math.round(l.getBoundingClientRect().height * 10) / 10 } : null; });
  await p1.screenshot({ path: path.join(PASTA, 'cpr.png') });

  const p2 = await navegador.newPage({ viewport: VIEW });
  await p2.goto(`${base}/index.html?tela=resolver-vencidos`); await p2.waitForTimeout(2000);
  const res = await p2.evaluate(medir, [
    ['título do modal', '[role="dialog"] h2', null],
    ['texto da linha (Produto)', '[data-testid="vencidos-linha"] td:nth-child(4)', null],
    ['cabeçalho', '[data-testid="vencidos-tabela"] thead tr', null],
    ['data (Venc.)', '[data-testid="vencidos-linha"] [data-celula-data]', null],
    ['status (ponto + palavra)', '[data-testid="vencidos-status"]', null],
    ['altura da linha', '[data-testid="vencidos-linha"]', null],
    ['botão de ação da linha', '[data-testid="vencidos-acao"]', null],
    ['botão "Resolver selecionadas"', '[data-testid="vencidos-resolver-lote"]', null],
    ['botão "Fechar"', '[role="dialog"] [data-slot="dialog-footer"] button, [role="dialog"] div.flex-none > button', null],
  ]);
  await p2.screenshot({ path: path.join(PASTA, 'resolver.png') });

  /* o lado a lado: as duas fotos numa página só */
  const b64 = (f) => fs.readFileSync(path.join(PASTA, f)).toString('base64');
  const p3 = await navegador.newPage({ viewport: { width: VIEW.width * 2 + 24, height: VIEW.height + 40 } });
  await p3.setContent(`<body style="margin:0;font:12px sans-serif;background:#fff"><div style="display:flex;gap:24px;padding:0">
    <figure style="margin:0"><figcaption style="height:20px;padding:4px">CPR (no ar, 65ed553e) · 1168</figcaption><img src="data:image/png;base64,${b64('cpr.png')}"></figure>
    <figure style="margin:0"><figcaption style="height:20px;padding:4px">Resolver vencidos (vagão) · 1168</figcaption><img src="data:image/png;base64,${b64('resolver.png')}"></figure></div></body>`);
  await p3.screenshot({ path: path.join(PASTA, 'lado-a-lado.png'), fullPage: true });

  const ALVO = { 'título do modal': 13, 'texto da linha (Produto)': 10, 'cabeçalho': 9.5, 'data (Venc.)': 9, 'status (ponto + palavra)': 9.5, 'altura da linha': 24,
    'botão de ação da linha': 9.5, 'botão "Resolver selecionadas"': 9.5, 'botão "Fechar"': 9.5 };
  const ALTURA_BOTAO = 22;
  const linhas = res.map((m) => {
    if (m.falta) return `| ${m.rotulo} | — (não achado: ${m.sel}) | ${ALVO[m.rotulo] ?? '—'} | ✕ |`;
    const ehAltura = m.rotulo === 'altura da linha';
    const ehBotao = m.rotulo.startsWith('botão');
    const valor = ehAltura ? m.altura : m.fonte;
    const okFonte = ehAltura ? m.altura === 24 : m.fonte === ALVO[m.rotulo];
    const okAltura = ehBotao ? m.altura === ALTURA_BOTAO : true;
    const medido = ehBotao ? `${m.fonte} px · altura ${m.altura} px` : ehAltura ? `${m.altura} px` : `${m.fonte} px (peso ${m.peso})`;
    const alvo = ehBotao ? `${ALVO[m.rotulo]} px · altura ${ALTURA_BOTAO} px` : `${ALVO[m.rotulo]} px`;
    return `| ${m.rotulo} | ${medido} | ${alvo} | ${okFonte && okAltura ? '✓' : '✕'} |`;
  });
  const cprLinhas = [...cpr.map((m) => `| ${m.rotulo} | ${m.falta ? `— (não achado)` : m.rotulo === 'altura da linha' ? `${m.altura} px` : `${m.fonte} px`} |`),
    `| linha (fonte do texto · altura) | ${linhaCpr ? `${linhaCpr.fonte} px · ${linhaCpr.altura} px` : '—'} |`];
  const md = [`# Resolver vencidos × régua do CPR — medição (getComputedStyle, bancada sintética, 1168×700)`, '',
    '## Resolver (o vagão) × a régua pedida (Chat 06:20)', '', '| elemento | medido | régua do CPR | |', '|---|---|---|---|', ...linhas, '',
    '## CPR no ar (referência, a mesma bancada)', '', '| elemento | medido |', '|---|---|', ...cprLinhas, ''].join('\n');
  fs.writeFileSync(path.join(PASTA, 'medicao.md'), md);
  console.log(md);
} finally { await navegador.close(); await servidor.close(); }
