/* VALOR-TERRA-01 — o MOCK na TELA REAL: a aba Valor da terra da ficha da fazenda (`&abrir=<código>`, padrão PUR); antes CAD-FAZENDAS-02: Cadastros › Fazendas e pastos (Global) na bancada, com um caso REAL injetado SÓ na
 * hora da foto (arquivo fora do repositório), a 1168 com a barra lateral aberta; mede getComputedStyle dos elementos e o mesmo no CPR.
 * Uso: `node scripts/ui-cortes/fotoCadFazendas.mjs <pasta> <caso1.json> [caso2.json …]` — grava <rotulo>-1168.png e medicao.json. */
import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const [PASTA, ...CASOS] = process.argv.slice(2);
fs.mkdirSync(PASTA, { recursive: true });
const W = 1168, H = 657;
const MEDIR = (pares) => {
  const out = [];
  for (const [rotulo, sel] of pares) {
    const e = sel.startsWith('texto:') ? [...document.querySelectorAll('body *')].reverse().find((x) => x.textContent.replace(/\s+/g, ' ').trim() === sel.slice(6) && x.getClientRects().length)
      : document.querySelector(sel);
    if (!e) { out.push({ rotulo, sel, falta: true }); continue; }
    const s = getComputedStyle(e); const caixa = e.closest('td,th') ?? e; const r = caixa.getBoundingClientRect(); let lin = e.closest('tr'); if (!lin) { let x = e.parentElement; while (x && x.getBoundingClientRect().width < 600) x = x.parentElement; lin = x; }
    out.push({ rotulo, fonte: s.fontSize, peso: s.fontWeight, altura: Math.round(r.height * 10) / 10, linha: lin ? Math.round(lin.getBoundingClientRect().height * 10) / 10 : null, largura: Math.round(r.width), padding: (() => { const c = getComputedStyle(caixa); return `${c.paddingTop} ${c.paddingRight} ${c.paddingBottom} ${c.paddingLeft}`; })(), fundo: s.backgroundColor });
  }
  const cortes = [];
  for (const e of document.querySelectorAll('[data-testid="lista-de-fazendas"], [data-testid="lista-de-fazendas"] *')) {
    const s = getComputedStyle(e);
    if (!e.getClientRects().length || s.overflowX === 'visible' || /(auto|scroll)/.test(s.overflowX)) continue;
    /* "…" com title só vale para TEXTO (nome, município, atividades); número, CAR, IE, cabeçalho e card nunca cortam (Gabriel 07:44) */
    const td = e.closest('td'); const col = td ? [...td.parentElement.children].indexOf(td) : -1;
    const reticencia = s.textOverflow === 'ellipsis' && !!e.closest('[title]') && !!td && !!e.closest('[data-testid="fazenda-linha"]') && [0, 2, 4].includes(col);
    if (!reticencia && e.clientWidth > 1 && e.scrollWidth > e.clientWidth + 1) cortes.push(`${e.tagName.toLowerCase()} "${(e.textContent ?? '').trim().slice(0, 50)}" ${e.scrollWidth}>${e.clientWidth}`);
  }
  const ths = [...document.querySelectorAll('[data-testid="tabela-fazendas"] thead th')].map((t) => `${t.textContent.trim()} ${Math.round(t.getBoundingClientRect().width)}`);
  return { medidas: out, cortes, colunas: ths };
};
const ABRIR = process.env.ABRIR ?? 'PUR';
const TERRA = [
  ['número · rótulo', '[data-testid="terra-hoje"] p:nth-child(1)'], ['número · valor', '[data-testid="terra-hoje-valor"]'], ['número · nota', '[data-testid="terra-hoje"] p:last-child'],
  ['tabela · cabeçalho', '[data-testid="terra-tabela"] thead th'], ['tabela · linha', '[data-testid="terra-linha"]'], ['tabela · data', '[data-testid="terra-linha"] td:nth-child(1)'],
  ['tabela · valor', '[data-testid="terra-linha"] td:nth-child(2)'], ['rodapé', '[data-testid="terra-rodape"] td'], ['botão Nova avaliação', '[data-testid="terra-nova"]'],
  ['gráfico · título', '[data-testid="terra-moldura"] p:nth-child(1)'], ['gráfico · legenda', '[data-testid="terra-legenda"]'], ['aba ativa', '[data-testid="cadastro-aba-terra"]'],
];
const FAZ = [
  ['card · rótulo', '[data-testid="kpi-matricula"] p:nth-child(1)'], ['card · valor', '[data-testid="kpi-matricula-valor"]'],
  ['card · nota', '[data-testid="kpi-matricula"] p:last-child'], ['card · caixa', '[data-testid="kpi-matricula"]'],
  ['tabela · cabeçalho (th)', '[data-testid="tabela-fazendas"] thead th'], ['tabela · linha (tr)', '[data-testid="fazenda-linha"]'],
  ['tabela · célula texto (Fazenda)', '[data-testid="fazenda-linha"] td:nth-child(1)'], ['tabela · célula número (Matrícula)', '[data-testid="fazenda-linha"] td:nth-child(6)'],
  ['tabela · chip de pendência', '[data-testid="fazenda-pendencias"] span span'], ['tabela · CAR', '[data-testid="fazenda-car"]'], ['rodapé · total', '[data-testid="fazendas-rodape"] td'],
  ['botão Exportar', '[data-testid="fazendas-exportar"]'],
];
const CPR = [
  ['CPR · cabeçalho', 'texto:Descrição'], ['CPR · célula texto', 'texto:Internet Fazenda Exemplo'], ['CPR · célula data', 'texto:05/12/26'],
  ['CPR · valor', 'texto:−435,75'], ['CPR · status', 'texto:Programado'], ['CPR · botão Exportar', 'texto:Exportar'], ['CPR · card rótulo', 'texto:Caixa'],
  ['CPR · card valor', 'texto:R$ 21.000,00'], ['CPR · rodapé', 'texto:Fim do período · 31/12/2026 · 8 contas'],
];
const servidor = await createServer({ configFile: path.join(AQUI, 'vite.config.mts'), server: { port: 0, host: '127.0.0.1' } });
await servidor.listen();
const base = `http://127.0.0.1:${servidor.httpServer.address().port}`;
const navegador = await chromium.launch();
const medicao = {};
try {
  for (const arq of CASOS) {
    /* `sintetico` = a bancada de sempre (nomes de exemplo, CAR inventado de 43 caracteres) */
    const caso = arq === 'sintetico' ? null : JSON.parse(fs.readFileSync(arq, 'utf8'));
    const rotulo = arq === 'sintetico' ? 'sintetico' : path.basename(arq, '.json');
    const p = await navegador.newPage({ viewport: { width: W, height: H } });
    if (caso) await p.addInitScript((c) => { globalThis.__casoFazendas = c; }, caso);
    await p.goto(`${base}/index.html?tela=fazendas&f=lista&lateral=1&barra=32`); await p.evaluate(() => document.fonts.ready);
    await p.waitForSelector('[data-testid="fazenda-linha"]', { timeout: 20000 }); await p.waitForTimeout(1500);
    await p.screenshot({ path: path.join(PASTA, `${rotulo}-${W}.png`) });
    medicao[rotulo] = await p.evaluate(MEDIR, FAZ);
    await p.close();
    if (!caso) continue;
    /* a ficha da fazenda, aba Valor da terra */
    const f = await navegador.newPage({ viewport: { width: W, height: H } });
    await f.addInitScript((c) => { globalThis.__casoFazendas = c; }, caso);
    await f.goto(`${base}/index.html?tela=fazendas&f=cadastro&abrir=${ABRIR}&lateral=1&barra=32`); await f.evaluate(() => document.fonts.ready);
    await f.waitForSelector('[data-testid="cadastro-aba-terra"]', { timeout: 20000 }); await f.click('[data-testid="cadastro-aba-terra"]');
    await f.waitForSelector('[data-testid="terra-linha"]', { timeout: 20000 }); await f.waitForTimeout(800);
    await f.screenshot({ path: path.join(PASTA, `terra-${rotulo}-${ABRIR}-${W}.png`) });
    medicao[`terra-${rotulo}`] = await f.evaluate(MEDIR, TERRA);
    medicao[`terra-${rotulo}`].cortesFicha = await f.evaluate(() => [...document.querySelectorAll('[data-testid="cadastro-valor-da-terra"] *')].filter((e) => {
      const s = getComputedStyle(e); if (!e.getClientRects().length || s.overflowX === 'visible' || /(auto|scroll)/.test(s.overflowX)) return false;
      const ok = s.textOverflow === 'ellipsis' && !!e.closest('[title]') && !!e.closest('td');
      return !ok && e.clientWidth > 1 && e.scrollWidth > e.clientWidth + 1; }).map((e) => `${e.tagName} "${e.textContent.trim().slice(0, 40)}" ${e.scrollWidth}>${e.clientWidth}`));
    await f.close();
  }
  const p = await navegador.newPage({ viewport: { width: W, height: H } });
  await p.goto(`${base}/index.html?tela=cpr&lateral=1&barra=32`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(2500);
  await p.screenshot({ path: path.join(PASTA, `cpr-referencia-${W}.png`) });
  medicao.cpr = await p.evaluate(MEDIR, CPR);
  await p.close();
} finally { await navegador.close(); await servidor.close(); }
fs.writeFileSync(path.join(PASTA, 'medicao.json'), JSON.stringify(medicao, null, 1));
console.log(JSON.stringify(medicao, null, 1));
