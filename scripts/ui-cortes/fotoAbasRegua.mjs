/* ABAS-PADRAO-01 (Gabriel 03/12 14:34, opção A) — o PRINT a 1168 × 680 de cada tela migrada para o componente `Abas` e a TABELA DE MEDIÇÃO
 * (getComputedStyle) de cada aba × a régua única (`src/lib/ui/regua.json`: aba 26, texto 10), mais o que vaza: a fileira mais larga que o
 * espaço dela, aba fora da janela, aba em duas linhas. Bancada SINTÉTICA.
 * Uso: `node scripts/ui-cortes/fotoAbasRegua.mjs <pasta>` — grava <tela>-1168.png e medicao.md. */
import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const REGUA = JSON.parse(fs.readFileSync(path.join(AQUI, '../../src/lib/ui/regua.json'), 'utf8'));
const [PASTA] = process.argv.slice(2);
if (!PASTA) { console.error('uso: node scripts/ui-cortes/fotoAbasRegua.mjs <pasta>'); process.exit(1); }
fs.mkdirSync(PASTA, { recursive: true });

const clicar = (sel) => async (p) => { await p.locator(sel).first().click(); };
const TELAS = [
  { nome: 'parcelamentos', url: 'tela=parcelamentos&aba=parcelas' },
  { nome: 'notas-receita', url: 'tela=notas-receita' },
  { nome: 'conciliacao-barra', url: 'tela=conciliacao',
    antes: async (p) => { await p.locator('[data-testid="linha-saldo-conta"]').first().waitFor();
      await p.getByRole('button', { name: /^Casar lançamentos$/ }).first().click(); await p.locator('[data-testid="barra-casar"]').waitFor(); } },
  { nome: 'visao-geral-meio', url: 'tela=visao-geral-02' },
  { nome: 'funcionario-modal', url: 'tela=folha', antes: clicar('[data-testid="folha-novo"]') },
  { nome: 'ficha-do-lote', url: 'tela=lotes', antes: clicar('[data-testid="linha-lote"]') },
];

const servidor = await createServer({ configFile: path.join(AQUI, 'vite.config.mts'), server: { port: 0, host: '127.0.0.1' } });
await servidor.listen();
const base = `http://127.0.0.1:${servidor.httpServer.address().port}`;
const navegador = await chromium.launch();
const linhas = [`# ABAS-PADRAO-01 — medição a 1168 × 680 (régua: aba ${REGUA.aba}px, texto ${REGUA.texto}px)`, ''];
let falhas = 0;
try {
  for (const t of TELAS) {
    const p = await navegador.newPage({ viewport: { width: 1168, height: 680 } });
    try {
      await p.goto(`${base}/index.html?${t.url}`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(1500);
      if (t.antes) { await t.antes(p); await p.waitForTimeout(800); }
      await p.locator('[role="tablist"][data-testid] [role="tab"]').first().waitFor({ timeout: 8000 });
      const m = await p.evaluate(() => /* só o componente da casa (a fileira tem o testId; a faixa navy do CabecalhoDaTela é outra coisa, exceção declarada) */
        [...document.querySelectorAll('[role="tablist"][data-testid]')].filter((l) => l.getBoundingClientRect().width > 0 && l.querySelector('[role="tab"] > span.inline-grid')).map((l) => {
        const r = l.getBoundingClientRect();
        const abas = [...l.querySelectorAll('[role="tab"]')].map((a) => {
          const ra = a.getBoundingClientRect(); const cs = getComputedStyle(a);
          return { rotulo: (a.querySelector('span.inline-grid > span')?.textContent ?? a.textContent).trim() + (a.querySelector('[data-testid$="-contador"]') ? ` (${a.querySelector('[data-testid$="-contador"]').textContent})` : ''), altura: Math.round(ra.height * 10) / 10, fonte: cs.fontSize, linhas: a.getClientRects().length,
            foraDaJanela: ra.right > window.innerWidth + 0.5, ativa: a.getAttribute('aria-selected') === 'true' };
        });
        /* a fileira não passa do espaço do pai; sem lugar, ROLA no lugar (o componente: overflow-x auto) — isso não é vazar */
        const rp = l.parentElement.getBoundingClientRect();
        return { testid: l.getAttribute('data-testid'), altura: Math.round(r.height * 10) / 10, largura: Math.round(r.width), cabe: r.right <= rp.right + 0.5 && r.left >= rp.left - 0.5,
          rola: l.scrollWidth > l.clientWidth + 1, abas };
      }));
      await p.screenshot({ path: path.join(PASTA, `${t.nome}-1168.png`) });
      linhas.push(`## ${t.nome} (\`${t.url}\`)`, '', '| fileira | aba | altura | fonte | régua | vaza? |', '|---|---|---|---|---|---|');
      for (const l of m) {
        for (const a of l.abas) {
          const ok = a.altura === REGUA.aba && a.fonte === `${REGUA.texto}px` && a.linhas === 1 && l.cabe;
          if (!ok) falhas += 1;
          linhas.push(`| ${l.testid} (${l.largura}px${l.rola ? ', rola no lugar' : ''}) | ${a.rotulo}${a.ativa ? ' ◀' : ''} | ${a.altura}px | ${a.fonte} | ${REGUA.aba}px / ${REGUA.texto}px | ${ok ? '✓' : `✗${l.cabe ? '' : ' fileira não cabe'}${a.foraDaJanela ? ' fora da janela' : ''}${a.linhas > 1 ? ' 2 linhas' : ''}`} |`);
        }
      }
      linhas.push('');
    } catch (e) {
      falhas += 1; linhas.push(`## ${t.nome}: NÃO MEDIDA — ${String(e.message).split('\n')[0]}`, '');
      await p.screenshot({ path: path.join(PASTA, `${t.nome}-1168-erro.png`) }).catch(() => {});
    }
    await p.close();
  }
} finally {
  await navegador.close(); await servidor.close();
}
linhas.push(falhas ? `**${falhas} aba(s) fora da régua ou que vazam.**` : '**Todas as abas na régua; nenhuma vaza.**');
fs.writeFileSync(path.join(PASTA, 'medicao.md'), `${linhas.join('\n')}\n`);
console.log(linhas.join('\n'));
process.exit(falhas ? 1 : 0);
