/* OF-TECNOSPEED-F5 — a aba TecnoSpeed de "Bancos conectados" a 1168×700 com a barra lateral real: medição (getComputedStyle) contra a RÉGUA
 * DO CPR + os prints (a aba e o formulário da chave aberto). Uso: `node scripts/ui-cortes/fotoTecnoSpeed.mjs <pasta>`. */
import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const AQUI = path.dirname(fileURLToPath(import.meta.url));
const [PASTA] = process.argv.slice(2);
if (!PASTA) { console.error('uso: fotoTecnoSpeed.mjs <pasta>'); process.exit(2); }
fs.mkdirSync(PASTA, { recursive: true });
const s = await createServer({ configFile: path.join(AQUI, 'vite.config.mts'), server: { port: 0, host: '127.0.0.1' } }); await s.listen();
const base = `http://127.0.0.1:${s.httpServer.address().port}`; const b = await chromium.launch();
const LAT = '&lateral=1&cli=NJ%20Pecu%C3%A1ria&faz=Global';
const MEDIR = [
  ['título do modal', '[role="dialog"] h2', 14, null],
  ['cabeçalho azul do modal (F5b)', '[data-testid="openfinance-cabecalho"]', null, 34],
  ['abas Pluggy | TecnoSpeed (Abas da casa)', '[data-testid="openfinance-provedor"]', null, 26],
  ['abas: fonte da aba', '[data-testid="openfinance-provedor-tecnospeed"]', 10, null],
  ['título do bloco', '[data-testid="tecnospeed-pagador"] > div:first-child', 9.5, null],
  ['frase do pagador', '[data-testid="tecnospeed-pagador-frase"]', 10, null],
  ['frase da chave', '[data-testid="tecnospeed-chave-frase"]', 10, null],
  ['botão Trocar', '[data-testid="tecnospeed-trocar-chave"]', 10, 22],
  ['botão + Nova conta', '[data-testid="tecnospeed-nova-conta"]', 10, 22],
  ['cabeçalho da tabela', '[data-testid="tecnospeed-contas"] thead tr', 9.5, 22],
  ['linha da conta', '[data-testid="tecnospeed-conta"]', null, 24],
  ['célula Conta', '[data-testid="tecnospeed-conta"] td:nth-child(1)', 10, null],
  ['célula Estado', '[data-testid="tecnospeed-conta"] td:nth-child(2)', 10, null],
  ['célula Desde (data)', '[data-testid="tecnospeed-conta"] td:nth-child(3)', 9, null],
  ['botão Ver estado', '[data-testid="tecnospeed-ver-estado"]', 10, 22],
  ['aviso', '[data-testid="tecnospeed-aviso"]', 10, null],
];
const MEDIR_FORM = [
  ['campo Client ID', '[data-testid="tecnospeed-client-id"]', 10, 22],
  ['campo Client Secret', '[data-testid="tecnospeed-client-secret"]', 10, 22],
  ['botão Gravar no cofre', '[data-testid="tecnospeed-gravar-chave"]', 10, 22],
];
const linhas = ['| Cena | Item | Fonte (px) | Régua | Altura (px) | Régua | OK |', '|---|---|---|---|---|---|---|'];
let falhas = 0;
const MEDIR_TRAZER = [
  ['título do modal', '[data-testid="trazer-tecnospeed-modal"] h2', 14, null],
  ['faixa do passo', '[data-testid="trazer-tecnospeed-passo"]', 10, 40],
  ['frase do passo', '[data-testid="trazer-tecnospeed-frase"]', 10, null],
  ['contagem', '[data-testid="trazer-tecnospeed-contagem"]', 10, 34],
  ['cabeçalho azul do modal', '[data-testid="trazer-tecnospeed-cabecalho"]', null, 34],
  ['cabeçalho da tabela', '[data-testid="trazer-tecnospeed-modal"] thead th', 9.5, 22],
  ['linha da prévia', '[data-testid="trazer-tecnospeed-linha"] td', null, 24],
  ['célula Data', '[data-testid="trazer-tecnospeed-linha"] td:nth-child(1)', 9, null],
  ['célula Nome', '[data-testid="trazer-tecnospeed-linha"] td:nth-child(2)', 10, null],
  ['célula Valor', '[data-testid="trazer-tecnospeed-linha"] td:nth-child(3)', 10, null],
  ['botão Gravar', '[data-testid="trazer-tecnospeed-gravar"]', 10, 22],
];
const CENAS = [['aba', '?tela=contas&of=tecnospeed', MEDIR, '[data-testid="tecnospeed-do-cliente"]'], ['form-chave', '?tela=contas&of=tecnospeed&form=chave', MEDIR_FORM, '[data-testid="tecnospeed-do-cliente"]'],
  ['trazer', '?tela=trazer-tecnospeed', MEDIR_TRAZER, '[data-testid="trazer-tecnospeed-linha"]'], ['trazer-limite', '?tela=trazer-tecnospeed&v=limite', [], '[data-testid="trazer-tecnospeed-modal"]']];
for (const [rotulo, url, medir, espera] of CENAS) {
  const p = await b.newPage({ viewport: { width: 1168, height: 700 } });
  await p.goto(`${base}/${url}${LAT}`); await p.waitForSelector(espera, { timeout: 20000 });
  await p.waitForTimeout(rotulo === 'aba' ? 500 : 1200);
  for (const [item, sel, fMax, h] of medir) {
    const m = await p.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const cs = getComputedStyle(e); return { f: parseFloat(cs.fontSize), h: e.getBoundingClientRect().height }; }, sel);
    if (!m) { linhas.push(`| ${rotulo} | ${item} | — | ${fMax ?? '—'} | — | ${h ?? '—'} | NÃO ACHADO |`); falhas++; continue; }
    const okF = fMax == null || m.f <= fMax; const okH = h == null || Math.abs(m.h - h) < 0.6;
    if (!okF || !okH) falhas++;
    linhas.push(`| ${rotulo} | ${item} | ${m.f} | ${fMax ?? '—'} | ${m.h.toFixed(1)} | ${h ?? '—'} | ${okF && okH ? 'ok' : 'FORA'} |`);
  }
  if (rotulo !== 'trazer-limite') {
    const pd = await p.evaluate((trazer) => {
      const d = document.querySelector(trazer ? '[data-testid="trazer-tecnospeed-modal"]' : '[data-testid="openfinance-desconectar-dialogo"]'); if (!d) return null;
      const xs = [...d.querySelectorAll('button')].filter((x) => x.querySelector('svg.lucide-x'));
      const fundo = getComputedStyle(document.querySelector(trazer ? '[data-testid="trazer-tecnospeed-cabecalho"]' : '[data-testid="openfinance-cabecalho"]')).backgroundColor;
      const segredo = document.querySelector('[data-testid="tecnospeed-client-secret"]');
      return { xs: xs.length, corX: xs[0] ? getComputedStyle(xs[0]).color : '', fundo, segredo: segredo ? segredo.getAttribute('type') : null };
    }, rotulo.startsWith('trazer'));
    const okX = !!pd && pd.xs === 1 && pd.corX === 'rgb(255, 255, 255)';
    linhas.push(`| ${rotulo} | X do modal: ${pd?.xs ?? 0} · cor ${pd?.corX ?? '—'} · cabeçalho ${pd?.fundo ?? '—'} | — | — | — | — | ${okX ? 'ok' : 'FORA'} |`); if (!okX) falhas++;
    if (rotulo === 'form-chave') { const okS = pd?.segredo === 'password'; linhas.push(`| ${rotulo} | Client Secret type=${pd?.segredo ?? '—'} | — | — | — | — | ${okS ? 'ok' : 'FORA'} |`); if (!okS) falhas++; }
  }
  /* Chat 07:22 — NADA CORTADO onde é informação (a frase, a situação, a conta) + o estado do botão, a folga Valor|Situação e a moldura */
  const ch = await p.evaluate((rotulo) => {
    const cortado = (sel) => [...document.querySelectorAll(sel)].filter((e) => e.scrollWidth > e.clientWidth + 1).length;
    const r = {};
    if (rotulo.startsWith('trazer')) {
      r.fraseCortada = cortado('[data-testid="trazer-tecnospeed-frase"]');
      r.fraseTexto = document.querySelector('[data-testid="trazer-tecnospeed-frase"]')?.textContent ?? '';
      r.situacaoCortada = cortado('[data-testid="trazer-tecnospeed-situacao"]');
      r.buscarDesabilitado = document.querySelector('[data-testid="trazer-tecnospeed-buscar"]')?.disabled ?? null;
      const ths = [...document.querySelectorAll('[data-testid="trazer-tecnospeed-modal"] thead th')];
      const v = ths.find((t) => t.textContent === 'Valor'); const st = ths.find((t) => t.textContent === 'Situação');
      r.folga = v && st ? Math.round(st.getBoundingClientRect().left + parseFloat(getComputedStyle(st).paddingLeft) - (v.getBoundingClientRect().right - parseFloat(getComputedStyle(v).paddingRight))) : null;
      const m = document.querySelector('[data-testid="trazer-tecnospeed-modal"]'); const cs = m ? getComputedStyle(m) : null;
      /* outline VISÍVEL = estilo ≠ none E cor não transparente (o outline-none do Tailwind 3 é '2px solid transparent': invisível) */
      r.moldura = cs ? `${cs.outlineStyle === 'none' || cs.outlineColor === 'rgba(0, 0, 0, 0)' || parseFloat(cs.outlineWidth) === 0 ? 'sem-contorno' : 'contorno ' + cs.outlineColor}/${/rgb\(59, 130, 246\)|rgb\(29, 58, 93\)/.test(cs.boxShadow) ? 'anel-azul' : 'sem-anel'}` : null;
    } else {
      r.contaCortada = cortado('[data-testid="tecnospeed-conta"] td:nth-child(1)');
      r.estadoCortado = cortado('[data-testid="tecnospeed-conta"] td:nth-child(2)');
    }
    return r;
  }, rotulo);
  const okCh = (ch.fraseCortada ?? 0) === 0 && (ch.situacaoCortada ?? 0) === 0 && (ch.contaCortada ?? 0) === 0 && (ch.estadoCortado ?? 0) === 0
    && (rotulo !== 'trazer-limite' || ch.buscarDesabilitado === true) && (ch.folga == null || ch.folga >= 8) && (ch.moldura == null || ch.moldura === 'sem-contorno/sem-anel');
  linhas.push(`| ${rotulo} | cortes/estado: ${JSON.stringify(ch).replace(/\|/g, '/')} | — | — | — | — | ${okCh ? 'ok' : 'FORA'} |`); if (!okCh) falhas++;
  const sem = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  linhas.push(`| ${rotulo} | rolagem lateral da página | — | — | — | — | ${sem ? 'FORA' : 'ok'} |`); if (sem) falhas++;
  await p.screenshot({ path: path.join(PASTA, `${rotulo}-1168.png`) });
  await p.close();
}
fs.writeFileSync(path.join(PASTA, 'medicao.md'), `# OF-TECNOSPEED-F5 — medição a 1168×700 (barra lateral real)\n\n${linhas.join('\n')}\n\nFora da régua: ${falhas}\n`);
console.log(linhas.join('\n')); console.log(`fora: ${falhas}`);
await b.close(); await s.close();
