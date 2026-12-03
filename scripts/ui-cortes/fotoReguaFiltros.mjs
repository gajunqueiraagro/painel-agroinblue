/* FIN-FILTROS-03 + CPR-REGUA-04 — a TABELA DE MEDIÇÃO (getComputedStyle) a 1168 com a barra lateral ABERTA: os filtros de Lançamentos e
 * as listas × a régua do CPR, e as fotos lado a lado (bancada SINTÉTICA).
 * Uso: `node scripts/ui-cortes/fotoReguaFiltros.mjs <pasta>` — grava lanc-1168.png, lanc-lista-1168.png, cpr-1168.png e medidas.md. */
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
const linhas = [];
/* [elemento, seletor, o que medir, o px do CPR (a régua pedida no Chat 06:02)] */
const medir = async (p, itens) => {
  for (const [nome, sel, prop, alvo] of itens) {
    const v = await p.evaluate(([s, pr]) => {
      const e = document.querySelector(s); if (!e) return 'NÃO ACHADO';
      const cs = getComputedStyle(e);
      if (pr === 'font') return cs.fontSize;
      if (pr === 'altura') return `${Math.round(e.getBoundingClientRect().height * 10) / 10}px`;
      if (pr === 'rowGap') return cs.rowGap;
      if (pr === 'columnGap') return cs.columnGap;
      if (pr === 'padL') return cs.paddingLeft;
      if (pr === 'x') return `${Math.round(e.getBoundingClientRect().left * 10) / 10}px`;
      return cs[pr];
    }, [sel, prop]);
    linhas.push(`| ${nome} | \`${prop}\` | ${v} | ${alvo} | ${String(v) === alvo ? '✓' : (alvo === '—' ? '' : '✗')} |`);
  }
};
try {
  const p = await navegador.newPage({ viewport: { width: 1168, height: 680 } });
  await p.goto(`${base}/index.html?tela=financeiro`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(1500);
  linhas.push('### Lançamentos — a caixa de filtros (1168 × 680, barra aberta)', '', '| elemento | medida | px medido | px do CPR | |', '|---|---|---|---|---|');
  const G = '[data-testid="grade-dos-filtros"]';
  await medir(p, [
    ['"Filtros" (cabeçalho)', '[data-testid="cabecalho-dos-filtros"] b', 'font', '10px'],
    ['"N ativos"', '[data-testid="filtros-ativos"]', 'font', '10px'],
    ['"Limpar"', '[data-testid="btn-limpar"]', 'font', '10px'],
    ['"▴ recolher"', '[data-testid="recolher-filtros"]', 'font', '10px'],
    ['botão Exibir', '[data-testid="btn-exibir"]', 'font', '10px'], ['botão Exibir', '[data-testid="btn-exibir"]', 'altura', '24px'],
    ['botão Colunas', '[data-testid="chip-contas"]', 'font', '10px'], ['botão Colunas', '[data-testid="chip-contas"]', 'altura', '24px'],
    ['botão Exportar', '[data-testid="bloco-acoes"] > button:nth-of-type(3), [data-testid="bloco-acoes"] button[aria-haspopup]', 'font', '10px'],
    ['botão Exportar', '[data-testid="bloco-acoes"] button[aria-haspopup]', 'altura', '24px'],
    ['botão Ampliar', '[data-testid="bloco-acoes"] button[title^="Ampliar"]', 'font', '10px'], ['botão Ampliar', '[data-testid="bloco-acoes"] button[title^="Ampliar"]', 'altura', '24px'],
    ['espaço entre linhas de filtro', G, 'rowGap', '4px'], ['espaço entre colunas', G, 'columnGap', '8px'],
    ['rótulo (Período)', `${G} label`, 'font', '9.5px'],
    ['Período', 'button[data-testid="lanc-periodo"]', 'font', '10px'],
    ['Período', 'button[data-testid="lanc-periodo"]', 'altura', '24px'],
    ['Atividade', `${G} > div:nth-child(2) button`, 'font', '10px'], ['Atividade', `${G} > div:nth-child(2) button`, 'altura', '24px'],
    ['Data por', `${G} > div:nth-child(3) button`, 'font', '10px'], ['Data por', `${G} > div:nth-child(3) button`, 'altura', '24px'],
    ['Tipo', `${G} > div:nth-child(4) button`, 'font', '10px'], ['Tipo', `${G} > div:nth-child(4) button`, 'altura', '24px'],
    ['Status', '[data-testid="filtro-status-gatilho"]', 'font', '10px'], ['Status', '[data-testid="filtro-status-gatilho"]', 'altura', '24px'],
    ['Fazenda', `${G} > div:nth-child(6) button`, 'font', '10px'], ['Fazenda', `${G} > div:nth-child(6) button`, 'altura', '24px'],
    ['Safra', `${G} > div:nth-child(7) button`, 'font', '10px'], ['Safra', `${G} > div:nth-child(7) button`, 'altura', '24px'],
    ['Cultura', `${G} > div:nth-child(8) button, ${G} > div:nth-child(8) > div`, 'font', '10px'], ['Cultura', `${G} > div:nth-child(8) button, ${G} > div:nth-child(8) > div`, 'altura', '24px'],
    ['Conta origem', `${G} > div:nth-child(9) button`, 'font', '10px'], ['Conta origem', `${G} > div:nth-child(9) button`, 'altura', '24px'],
    ['Conta destino', `${G} > div:nth-child(10) button`, 'font', '10px'], ['Conta destino', `${G} > div:nth-child(10) button`, 'altura', '24px'],
    ['Documento', 'input[name="filtro-documento"]', 'font', '10px'], ['Documento', 'input[name="filtro-documento"]', 'altura', '24px'],
    ['Produto', 'input[name="filtro-produto"]', 'font', '10px'], ['Produto', 'input[name="filtro-produto"]', 'altura', '24px'],
    ['Macro', `${G} > div:nth-child(13) button`, 'font', '10px'], ['Macro', `${G} > div:nth-child(13) button`, 'altura', '24px'],
    ['Grupo', `${G} > div:nth-child(14) button`, 'font', '10px'], ['Grupo', `${G} > div:nth-child(14) button`, 'altura', '24px'],
    ['Centro', `${G} > div:nth-child(15) button`, 'font', '10px'], ['Centro', `${G} > div:nth-child(15) button`, 'altura', '24px'],
    ['Subcentro', `${G} > div:nth-child(16) button`, 'font', '10px'], ['Subcentro', `${G} > div:nth-child(16) button`, 'altura', '24px'],
    ['Fornecedor', '[data-testid="filtro-fornecedor-gatilho"]', 'font', '10px'], ['Fornecedor', '[data-testid="filtro-fornecedor-gatilho"]', 'altura', '24px'],
  ]);
  await p.screenshot({ path: path.join(PASTA, 'lanc-1168.png') });
  /* a lista do Fornecedor aberta (a mesma de toda lista de filtro) */
  await p.click('[data-testid="filtro-fornecedor-gatilho"]'); await p.waitForTimeout(500);
  linhas.push('', '### Lançamentos — a lista aberta (Fornecedor; o mesmo componente do Status)', '', '| elemento | medida | px medido | px do CPR | |', '|---|---|---|---|---|');
  await medir(p, [
    ['busca da lista', '[data-testid="filtro-fornecedor-busca"]', 'font', '10px'], ['busca da lista', '[data-testid="filtro-fornecedor-busca"]', 'altura', '24px'],
    ['item da lista', '[data-testid="filtro-fornecedor-lista"] [role=option]', 'font', '10px'], ['item da lista', '[data-testid="filtro-fornecedor-lista"] [role=option]', 'altura', '24px'],
    ['"CNPJ · Cidade/UF" na linha (adendo 08:12)', '[data-testid="filtro-fornecedor-detalhe"]', 'font', '9px'],
    ['contagem "N lanç." (à direita)', '[data-testid="filtro-fornecedor-lista"] [role=option] span.tabular-nums', 'font', '9px'],
    ['"Marcar todos · Limpar"', '[data-testid="filtro-fornecedor-marcar-todos"]', 'font', '10px'],
    ['altura máxima da lista', '[data-testid="filtro-fornecedor-lista"]', 'maxHeight', '296px'],
  ]);
  await p.screenshot({ path: path.join(PASTA, 'lanc-lista-1168.png') });
  await p.keyboard.press('Escape');
  /* a lista do Fazenda (SearchableSelect) */
  await p.click(`${G} > div:nth-child(6) button`); await p.waitForTimeout(500);
  linhas.push('', '### Lançamentos — a lista do Fazenda (SearchableSelect: Macro, Grupo, Centro, Subcentro usam a mesma)', '', '| elemento | medida | px medido | px do CPR | |', '|---|---|---|---|---|');
  await medir(p, [
    ['busca da lista', '[role=dialog] input, [data-radix-popper-content-wrapper] input', 'font', '10px'],
    ['busca da lista', '[role=dialog] input, [data-radix-popper-content-wrapper] input', 'altura', '24px'],
    ['item da lista', '[data-testid="searchable-select-painel"] button:not([data-testid])', 'font', '10px'],
    ['item da lista', '[data-testid="searchable-select-painel"] button:not([data-testid])', 'altura', '24px'],
  ]);
  await p.keyboard.press('Escape');
  await p.close();
  /* o CPR: a referência */
  const c = await navegador.newPage({ viewport: { width: 1168, height: 680 } });
  await c.goto(`${base}/index.html?tela=cpr`); await c.evaluate(() => document.fonts.ready); await c.waitForTimeout(1500);
  linhas.push('', '### CPR — a referência (1168 × 680, barra aberta) e o CPR-REGUA-04 (2)(3)', '', '| elemento | medida | px medido | px pedido | |', '|---|---|---|---|---|');
  await medir(c, [
    ['texto da linha', ':has(> [data-celula-status])', 'font', '10px'],
    ['data (Comp.)', '[data-celula-data]', 'font', '9px'],
    ['cabeçalho', 'button[data-ordenar]', 'font', '9.5px'],
    ['faixa do dia', '[data-testid="cpr-faixa-dia"], [data-testid="cpr-faixa-hoje"]', 'font', '11px'],
    ['botão Filtros', '[data-testid="cpr-filtros-botao"]', 'font', '10px'],
    ['botão Ampliar', '[data-testid="cpr-ampliar"]', 'font', '10px'],
    ['selo do Status', '[data-celula-status] > span', 'font', '9px'], ['selo do Status', '[data-celula-status] > span', 'altura', '16px'],
    ['selo do Status', '[data-celula-status] > span', 'padL', '4px'],
    ['faixa "A pagar por conta"', '[data-testid="cpr-resumo-contas"]', 'font', 'NÃO ACHADO'],
  ]);
  /* (2) o recuo: x do texto da faixa do dia × x da data */
  const xs = await c.evaluate(() => {
    const dia = document.querySelector('[data-testid="cpr-faixa-dia"] span span, [data-testid="cpr-faixa-hoje"] span span');
    const data = document.querySelector('[data-celula-data]');
    const r = document.createRange(); r.selectNodeContents(data); const xd = r.getBoundingClientRect().left;
    const r2 = document.createRange(); r2.selectNodeContents(dia); const xdia = r2.getBoundingClientRect().left;
    return { dia: Math.round(xdia * 10) / 10, data: Math.round(xd * 10) / 10 };
  });
  linhas.push(`| recuo da data × o texto da linha do dia | \`x\` | dia ${xs.dia}px · data ${xs.data}px = **${Math.round((xs.data - xs.dia) * 10) / 10}px** | ~8px | ${Math.abs(xs.data - xs.dia - 8) <= 1 ? '✓' : '✗'} |`);
  await c.screenshot({ path: path.join(PASTA, 'cpr-1168.png') });
  await c.goto(`${base}/index.html?tela=cpr&bpo=1`); await c.waitForTimeout(1500);
  const xs2 = await c.evaluate(() => {
    const dia = document.querySelector('[data-testid="cpr-faixa-dia"] span span, [data-testid="cpr-faixa-hoje"] span span');
    const data = document.querySelector('[data-celula-data]'); if (!dia || !data) return null;
    const r = document.createRange(); r.selectNodeContents(data); const r2 = document.createRange(); r2.selectNodeContents(dia);
    return Math.round((r.getBoundingClientRect().left - r2.getBoundingClientRect().left) * 10) / 10;
  });
  linhas.push(`| recuo com a APROVAÇÃO ligada (etapa Tudo; era +24px pela caixa de seleção) | \`x\` | **${xs2}px** | ~8px | ${xs2 != null && Math.abs(xs2 - 8) <= 1 ? '✓' : '✗'} |`);
  await medir(c, [['selo da Aprov. (aprovação ligada)', '[data-celula-aprovacao] > span', 'font', '9px'], ['selo da Aprov.', '[data-celula-aprovacao] > span', 'altura', '16px'],
    ['selo da Aprov.', '[data-celula-aprovacao] > span', 'padL', '4px']]);
  await c.screenshot({ path: path.join(PASTA, 'cpr-aprovacao-1168.png') });
  fs.writeFileSync(path.join(PASTA, 'medidas.md'), linhas.join('\n') + '\n');
  console.log(linhas.join('\n'));
} finally { await navegador.close(); await servidor.close(); }
