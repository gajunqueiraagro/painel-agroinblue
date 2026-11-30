#!/usr/bin/env node
/**
 * check-ordem-colunas — UI-ORDEM-COLUNAS-01 (Gabriel 29/11 10:25): no CÓDIGO, toda tabela/modal/lista de LANÇAMENTOS na ordem fixa
 * (Comp. · Venc. · Pgto. · Descrição · Fornecedor · Conta/Fazenda/Plano · NF · Valor · Status). A tradução rótulo → coluna é a do
 * `scripts/ui-cortes/ordemDasColunas.mjs` (a MESMA da regra `ordem-colunas` do check-ui-cortes, que mede a tela).
 *
 * ⚠ BASELINE, COMO O check-ui-nativo: as tabelas fora da ordem de 29/11 ficam listadas (arquivo → quantas); falha arquivo NOVO fora da
 *   ordem ou arquivo com MAIS do que a baseline. Consertar baixa a baseline (atualize no mesmo PR): ela só cai.
 * ⚠ Lê o cabeçalho escrito no código: `<th>Rótulo</th>` dentro de `<thead>`, lista de rótulos `['Data', 'Descrição', …]` e sequência de
 *   `rotulo:`/`label:`/`titulo:`. Cabeçalho montado em tempo de execução escapa — a regra da tela pega esse.
 * ⚠ Exceção só declarada: `data-ordem-excecao` no arquivo, ao lado da tabela (ex.: o extrato do banco, que não é lista do sistema).
 * ⚠ AUTO-TESTE antes de varrer: se parar de achar o caso conhecido, sai com 2.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { quebraDaOrdem, fraseDaQuebra } from './ui-cortes/ordemDasColunas.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** UI-ORDEM-COLUNAS-01 — as fora da ordem em 29/11 (arquivo → quantas). Só cai. */
const BASELINE = {
  'src/components/compra/AbaCompromissosOC.tsx': 1,
  'src/components/conciliacao/EnriquecerProgressoDialog.tsx': 1,
  'src/components/conciliacao/EstacaoConciliar.tsx': 1,
  'src/components/conciliacao/PainelDaConta.tsx': 1,
  'src/components/conciliacao/TabelaDosLevados.tsx': 1,
  'src/components/financeiro-v2/CaixaDeBoletosDialog.tsx': 1,
  'src/components/financeiro-v2/ConferenciaImportacaoDialog.tsx': 1,
  'src/components/financeiro-v2/FinanceiroV2ExportMenu.tsx': 1,
  'src/components/financeiro-v2/ParcelarEsteLancamento.tsx': 1,
  'src/components/financeiro-v2/RematchOnDemandPanel.tsx': 1,
  'src/components/financeiro-v2/aprovar/AprovarPagamentosV3.tsx': 1,
  'src/components/financiamentos/BuscarNoContrato.tsx': 1,
  'src/components/financiamentos/PendenciasDeVinculo.tsx': 1, // a ordem vai com a próxima entrega que roda o gate de tela completo
  'src/components/fiscal/NotasDaReceitaDialog.tsx': 1,
  'src/v2/components/importacao/ImportLancPrevia.tsx': 1,
  'src/v2/components/mesa/enriquecimento/MesaEnriquecimentoTab.tsx': 1,
};

/** os cabeçalhos escritos num arquivo: `{ linha, rotulos }[]` */
export function cabecalhosDoArquivo(s) {
  const blocos = [];
  const linhaDe = (i) => s.slice(0, i).split('\n').length;
  for (const m of s.matchAll(/<thead[\s\S]*?<\/thead>/g)) {
    const rotulos = [...m[0].matchAll(/<th[^>]*>\s*([^<{]+?)\s*<\/th>/g)].map((x) => x[1]);
    if (rotulos.length >= 3) blocos.push({ linha: linhaDe(m.index), rotulos });
  }
  for (const m of s.matchAll(/\[((?:\s*'[^']{1,24}'\s*,){3,}\s*'[^']{1,24}'\s*)\]/g)) {
    blocos.push({ linha: linhaDe(m.index), rotulos: [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]) });
  }
  for (const m of s.matchAll(/((?:rotulo|label|titulo|header):\s*'[^']{1,24}'[\s\S]{0,160}?){4,}/g)) {
    blocos.push({ linha: linhaDe(m.index), rotulos: [...m[0].matchAll(/(?:rotulo|label|titulo|header):\s*'([^']+)'/g)].map((x) => x[1]) });
  }
  /* o mesmo cabeçalho achado por dois caminhos conta uma vez */
  const vistos = new Set();
  return blocos.filter((b) => { const k = b.rotulos.join('|'); if (vistos.has(k)) return false; vistos.add(k); return true; });
}

/** as quebras de um arquivo (o que não tem `data-ordem-excecao`) */
export function quebrasDoArquivo(s) {
  if (s.includes('data-ordem-excecao')) return [];
  return cabecalhosDoArquivo(s).flatMap((b) => { const q = quebraDaOrdem(b.rotulos); return q ? [{ ...b, quebra: q }] : []; });
}

function arquivos(dir) {
  const out = [];
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f); const st = fs.statSync(p);
    if (st.isDirectory()) out.push(...arquivos(p));
    else if (/\.tsx$/.test(f) && !/\.test\./.test(f)) out.push(p);
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  /* AUTO-TESTE: Fornecedor antes de Descrição reprova; a ordem certa passa; tabela que não é de lançamentos não entra; exceção declarada não entra */
  const mau = quebrasDoArquivo("<thead><tr><th>Fornecedor</th><th>Descrição</th><th>Venc.</th><th>Valor</th></tr></thead>");
  const bom = quebrasDoArquivo("<thead><tr><th>Venc.</th><th>Pgto.</th><th>Descrição</th><th>Fornecedor</th><th>NF</th><th>Valor</th><th>Status</th></tr></thead>");
  const pastos = quebrasDoArquivo("<thead><tr><th>Pasto</th><th>Área ha</th><th>Valor</th><th>Grupo</th></tr></thead>");
  const decl = quebrasDoArquivo("data-ordem-excecao <thead><tr><th>Valor</th><th>Data</th><th>Descrição</th></tr></thead>");
  if (mau.length !== 1 || bom.length || pastos.length || decl.length) {
    console.error('check-ordem-colunas: AUTO-TESTE FALHOU (o detector não acha o caso conhecido ou acusa o que está certo)');
    process.exit(2);
  }
  const porArquivo = new Map();
  for (const f of arquivos(path.join(RAIZ, 'src'))) {
    const q = quebrasDoArquivo(fs.readFileSync(f, 'utf8'));
    if (q.length) porArquivo.set(path.relative(RAIZ, f).split(path.sep).join('/'), q);
  }
  const ruins = [];
  for (const [a, q] of porArquivo) if (q.length > (BASELINE[a] ?? 0)) ruins.push([a, q]);
  const caiu = Object.entries(BASELINE).filter(([a, n]) => (porArquivo.get(a)?.length ?? 0) < n).map(([a]) => a);
  if (ruins.length) {
    console.error(`check-ordem-colunas: ${ruins.length} arquivo(s) com tabela de lançamentos FORA DA ORDEM (Comp. · Venc. · Pgto. · Descrição · Fornecedor · Conta/Fazenda/Plano · NF · Valor · Status):`);
    for (const [a, q] of ruins) for (const x of q) console.error(`  ${a}:${x.linha} — ${fraseDaQuebra(x.quebra)} [${x.rotulos.join(' · ')}]`);
    process.exit(1);
  }
  const total = [...porArquivo.values()].reduce((n, q) => n + q.length, 0);
  console.log(`check-ordem-colunas: nenhuma tabela de lançamentos nova fora da ordem (baseline: ${total} herdada(s) em ${porArquivo.size} arquivo(s))${caiu.length ? ` · CAIU: ${caiu.join(', ')} — tire da BASELINE` : ''}.`);
}
