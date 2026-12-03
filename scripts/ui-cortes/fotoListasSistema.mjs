/* UI-DROPDOWN-PADRAO (Chat 03/12 10:50) — a TABELA DE MEDIÇÃO das listas do sistema, família × tela, na bancada (dado sintético), 1168 × 680
 * com a barra lateral aberta: item (altura/fonte) · busca (altura/fonte, cursor dentro) · itens visíveis · largura do painel × do campo · cor.
 * Uso: `node scripts/ui-cortes/fotoListasSistema.mjs <pasta>` — grava <caso>.png e medidas.md. */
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
const nav = await chromium.launch();
const porRotulo = (re) => async (p) => p.locator('label', { hasText: re }).first().locator('xpath=..').locator('button, [role=combobox]').first();
const porTestid = (t) => async (p) => p.locator(`[data-testid="${t}"]`).first();
const CASOS = [
  ['Financeiro · Status', 'SelectMultiplo', 'tela=financeiro', porTestid('filtro-status-gatilho')],
  ['Financeiro · Fornecedor', 'SelectMultiplo', 'tela=financeiro', porTestid('filtro-fornecedor-gatilho')],
  ['Financeiro · Fazenda', 'SearchableSelect', 'tela=financeiro', async (p) => p.locator('[data-testid="grade-dos-filtros"] > div:nth-child(6) button').first()],
  ['Financeiro · Macro', 'SearchableSelect', 'tela=financeiro', async (p) => p.locator('[data-testid="grade-dos-filtros"] > div:nth-child(13) button').first()],
  ['Financeiro · Atividade', 'Select', 'tela=financeiro', async (p) => p.locator('[data-testid="grade-dos-filtros"] > div:nth-child(2) button').first()],
  ['Financeiro · Conta origem', 'Select (ContaBancariaSelect)', 'tela=financeiro', async (p) => p.locator('[data-testid="grade-dos-filtros"] > div:nth-child(9) button').first()],
  ['Financeiro · + Novo', 'DropdownMenu', 'tela=financeiro', porTestid('btn-novo')],
  ['CPR · Conta', 'SearchableSelect', 'tela=cpr', async (p) => p.getByText(/^Todas as conta/).first()],
  ['CPR · Exportar', 'DropdownMenu', 'tela=cpr', async (p) => p.locator('button', { hasText: /^Exportar/ }).first()],
  ['Morte · Categoria', 'SearchableSelect', 'tela=morte&v=', porRotulo(/^Categoria/)],
  ['Morte · Motivo', 'SearchableSelect', 'tela=morte&v=', async (p) => p.locator('button', { hasText: 'Selecione o motivo' }).first()],
  ['Lançamento · Plano de contas', 'Command (PlanoSubcentroSelect)', 'tela=lancamento&m=novo', async (p) => p.getByRole('combobox').filter({ hasText: /subcentro/i }).first()],
  ['Lançamento · Fazenda', 'SearchableSelect', 'tela=lancamento&m=novo', porRotulo(/^Fazenda/)],
  ['Lançamento · Fornecedor', 'FavorecidoSelect', 'tela=lancamento&m=novo', porRotulo(/^Fornecedor/)],
  ['Lançamento · Status', 'Select', 'tela=lancamento&m=novo', async (p) => p.getByRole('combobox').filter({ hasText: /^Previsto/ }).first()],
  ['OC · Central (filtro)', 'SearchableSelect/Select', 'tela=central-oc', async (p) => p.getByRole('combobox').nth(1)],
  ['Conciliação · conta', 'Select/SearchableSelect', 'tela=conciliacao', async (p) => p.locator('button[role=combobox]').first()],
];
const linhas = ['| tela · campo | família | item (alt./fonte) | busca (alt./fonte · cursor) | visíveis | painel × campo | cor do painel | |', '|---|---|---|---|---|---|---|---|'];
try {
  let i = 0;
  for (const [nome, familia, url, gatilho] of CASOS) {
    i += 1;
    const p = await nav.newPage({ viewport: { width: 1168, height: 680 } });
    let linha;
    try {
      await p.goto(`${base}/index.html?${url}`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(1300);
      const g = await gatilho(p);
      const largCampo = Math.round((await g.boundingBox({ timeout: 6000 }))?.width ?? 0);
      await g.click({ timeout: 5000 }); await p.waitForTimeout(500);
      const m = await p.evaluate(() => {
        const paineis = [...document.querySelectorAll('[data-radix-popper-content-wrapper] > *')].filter((e) => e.getBoundingClientRect().height > 20);
        const painel = paineis[paineis.length - 1];
        if (!painel) return null;
        let itens = [...painel.querySelectorAll('[role=option], [role=menuitem], [cmdk-item], [role=menuitemcheckbox]')];
        /* o SearchableSelect desenha o item como <button> dentro da lista que rola */
        if (itens.length === 0) itens = [...painel.querySelectorAll('[data-testid="favorecido-opcao"]')];
        if (itens.length === 0) itens = [...painel.querySelectorAll('.overflow-y-auto button')].filter((b) => !b.dataset.testid);
        const lista = itens[0]?.closest('[role=listbox], [cmdk-list], [data-radix-select-viewport], .overflow-y-auto') ?? painel;
        const lr = lista.getBoundingClientRect();
        const visiveis = itens.filter((it) => { const r = it.getBoundingClientRect(); return r.top >= lr.top - 1 && r.bottom <= lr.bottom + 1 && r.height > 0; }).length;
        const busca = painel.querySelector('input');
        const cs = (e) => (e ? getComputedStyle(e) : null);
        return {
          item: itens[0] ? `${Math.round(itens[0].getBoundingClientRect().height)}px / ${cs(itens[0]).fontSize}` : '—',
          busca: busca ? `${Math.round(busca.getBoundingClientRect().height)}px / ${cs(busca).fontSize} · ${document.activeElement === busca ? 'cursor dentro' : 'SEM cursor'}` : 'sem busca',
          visiveis: `${visiveis} de ${itens.length}`, largPainel: Math.round(painel.getBoundingClientRect().width), cor: cs(painel).backgroundColor,
          altItem: itens[0] ? Math.round(itens[0].getBoundingClientRect().height) : 0, fonte: itens[0] ? cs(itens[0]).fontSize : '',
          nItens: itens.length, nVis: visiveis,
        };
      });
      if (!m) linha = `| ${nome} | ${familia} | NÃO ABRIU | | | | | ✗ |`;
      else {
        const ok = m.altItem >= 24 && m.fonte === '10px' && (m.busca === 'sem busca' || (m.busca.startsWith('24px / 10px') && m.busca.endsWith('cursor dentro'))) && (m.nVis >= 12 || m.nVis === m.nItens);
        linha = `| ${nome} | ${familia} | ${m.item} | ${m.busca} | ${m.visiveis} | ${m.largPainel} × ${largCampo} | ${m.cor} | ${ok ? '✓' : '✗'} |`;
        await p.screenshot({ path: path.join(PASTA, `${String(i).padStart(2, '0')}-${nome.replace(/[^\p{L}\d]+/gu, '-')}.png`) });
      }
    } catch (e) { linha = `| ${nome} | ${familia} | ERRO: ${String(e.message).split('\n')[0].slice(0, 80)} | | | | | ✗ |`; }
    linhas.push(linha); console.log(linha);
    await p.close();
  }
  fs.writeFileSync(path.join(PASTA, 'medidas.md'), linhas.join('\n') + '\n');
} finally { await nav.close(); await servidor.close(); }
