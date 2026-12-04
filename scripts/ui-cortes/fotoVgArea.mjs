/* VG-AREA-FONTE-UNICA-01 (Gabriel 04/12 07:47) — o PRINT a 1168 × 680 da Visão geral (Global, out/26, bancada SINTÉTICA) e a MEDIÇÃO de que
 * o cartão Lavoura, a linha "Agricultura" do bloco "Área no mês" e a "Área de lavoura" da Safra em andamento dizem o MESMO número, e de que
 * Pecuária + Agricultura + Silvicultura = Área produtiva; mais a fonte de cada um (getComputedStyle) contra a régua (texto 10, destaque ≤ 24).
 * Uso: `node scripts/ui-cortes/fotoVgArea.mjs <pasta>` — grava visao-geral-1168.png, safra-1168.png e medicao.md. */
import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const REGUA = JSON.parse(fs.readFileSync(path.join(AQUI, '../../src/lib/ui/regua.json'), 'utf8'));
const [PASTA] = process.argv.slice(2);
if (!PASTA) { console.error('uso: node scripts/ui-cortes/fotoVgArea.mjs <pasta>'); process.exit(1); }
fs.mkdirSync(PASTA, { recursive: true });

const num = (t) => Number(String(t ?? '').replace(/[^\d,]/g, '').replace(',', '.'));
const servidor = await createServer({ configFile: path.join(AQUI, 'vite.config.mts'), server: { port: 0, host: '127.0.0.1' } });
await servidor.listen();
const base = `http://127.0.0.1:${servidor.httpServer.address().port}`;
const navegador = await chromium.launch();
const linhas = [`# VG-AREA-FONTE-UNICA-01 — Visão geral a 1168 × 680 (Global, out/26, bancada sintética; régua texto ${REGUA.texto}px, destaque ≤ ${REGUA.destaque}px)`, ''];
let falhas = 0;
try {
  const p = await navegador.newPage({ viewport: { width: 1168, height: 680 } });
  await p.goto(`${base}/index.html?tela=visao-geral-02`); await p.evaluate(() => document.fonts.ready);
  await p.locator('[data-testid="vg-cartao-lavoura"]').waitFor({ timeout: 15000 }); await p.locator('[data-testid="vg-area-lista"]').waitFor();
  await p.waitForTimeout(1200);
  const m = await p.evaluate(() => {
    const fonte = (el) => (el ? getComputedStyle(el).fontSize : '—');
    const cartao = document.querySelector('[data-testid="vg-cartao-lavoura"]');
    /* o número do cartão: o elemento cujo TEXTO PRÓPRIO é só o número (a unidade "ha" é um filho), o de fonte maior */
    const textoProprio = (e) => [...e.childNodes].filter((x) => x.nodeType === 3).map((x) => x.textContent).join('').trim();
    const valorCartao = [...cartao.querySelectorAll('*')].filter((e) => /^\d[\d.,]*$/.test(textoProprio(e)))
      .sort((a, b) => parseFloat(getComputedStyle(b).fontSize) - parseFloat(getComputedStyle(a).fontSize))[0];
    const partes = Object.fromEntries([...document.querySelectorAll('[data-testid="vg-area-parte"]')].map((c) => {
      const filhos = [...c.children]; return [filhos[0].textContent.trim(), { valor: filhos[1].textContent.trim(), fonte: fonte(filhos[1]) }];
    }));
    const lista = [...document.querySelectorAll('[data-testid="vg-area-lista"] span')];
    const i = lista.findIndex((s) => s.textContent.trim() === 'Área produtiva');
    return { cartao: { valor: valorCartao ? textoProprio(valorCartao) : null, fonte: fonte(valorCartao),
      porque: document.querySelector('[data-testid="vg-cartao-lavoura-porque"]')?.getAttribute('title') ?? null }, partes,
      produtiva: i >= 0 ? { valor: lista[i + 1].textContent.trim(), fonte: fonte(lista[i + 1]) } : null };
  });
  await p.screenshot({ path: path.join(PASTA, 'visao-geral-1168.png') });
  await p.locator('[data-testid="vg-meio-abas-agricultura"]').click();
  await p.locator('[data-testid="vg-safra-area"]').waitFor(); await p.waitForTimeout(500);
  const safra = await p.evaluate(() => { const l = document.querySelector('[data-testid="vg-safra-area"]'); const s = l.querySelectorAll('span');
    return { rotulo: s[0].textContent.trim(), valor: s[1].textContent.trim(), fonte: getComputedStyle(s[1]).fontSize }; });
  await p.screenshot({ path: path.join(PASTA, 'safra-1168.png') });

  const agri = m.partes.Agricultura; const pec = m.partes['Pecuária']; const silvi = m.partes.Silvicultura;
  const soma = num(pec?.valor) + num(agri?.valor) + num(silvi?.valor);
  const checa = (nome, ok, det) => { if (!ok) falhas += 1; linhas.push(`| ${nome} | ${det} | ${ok ? '✓' : '✗'} |`); };
  linhas.push('| medição | lido | ok? |', '|---|---|---|');
  checa('cartão Lavoura = bloco Agricultura', num(m.cartao.valor) === num(agri?.valor), `cartão ${m.cartao.valor} ha · bloco ${agri?.valor}`);
  checa('Safra "Área de lavoura" = bloco Agricultura', num(safra.valor) === num(agri?.valor) && safra.rotulo === 'Área de lavoura', `${safra.rotulo}: ${safra.valor} · bloco ${agri?.valor}`);
  checa('Pecuária + Agricultura + Silvicultura = Área produtiva', Math.abs(soma - num(m.produtiva?.valor)) < 1, `${pec?.valor} + ${agri?.valor} + ${silvi?.valor ?? '0'} = ${soma} · produtiva ${m.produtiva?.valor}`);
  checa(`fonte do número do cartão ≤ ${REGUA.destaque}px (destaque)`, parseFloat(m.cartao.fonte) <= REGUA.destaque, m.cartao.fonte);
  checa(`fonte das linhas do bloco = ${REGUA.texto}px`, [agri, pec, m.produtiva].every((x) => x?.fonte === `${REGUA.texto}px`), [agri, pec, m.produtiva].map((x) => x?.fonte).join(' · '));
  checa(`fonte da linha da Safra = ${REGUA.texto}px`, safra.fonte === `${REGUA.texto}px`, safra.fonte);
  linhas.push('', `Porquê do cartão (ⓘ): ${m.cartao.porque ?? '—'}`);
  await p.close();
} catch (e) {
  falhas += 1; linhas.push(`NÃO MEDIDA — ${String(e.message).split('\n')[0]}`);
} finally {
  await navegador.close(); await servidor.close();
}
linhas.push('', falhas ? `**${falhas} medição(ões) falharam.**` : '**Cartão = bloco = Safra; a composição fecha com a Área produtiva; fontes na régua.**');
fs.writeFileSync(path.join(PASTA, 'medicao.md'), `${linhas.join('\n')}\n`);
console.log(linhas.join('\n'));
process.exit(falhas ? 1 : 0);
