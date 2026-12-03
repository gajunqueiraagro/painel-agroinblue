#!/usr/bin/env node
/**
 * check-ui-abas — ABAS-PADRAO-01 (Gabriel 03/12 14:34, opção A). As abas de NAVEGAÇÃO são o componente da casa (`src/components/ui/abas.tsx`);
 * o `Segmentado` é só ALTERNADOR (Mensal/Anual, Cabeças/@/R$).
 *
 * ⚠ POR QUE EXISTE: o inventário de 03/12 achou SEIS jeitos de fazer aba (Segmentado, TabsList do Radix, `role="tablist"` à mão, a faixa do
 * CabecalhoDaTela, `ABAS.map` com `<button>`, ToggleGroup), nove alturas e três fontes — e 35 Segmentados fazendo papel de aba ("parece
 * texto solto, ninguém percebe que é clicável", Gabriel 12:22).
 *
 * Conta, por arquivo (.tsx, fora de teste e do próprio componente):
 *   (a) `role="tablist"` — aba feita à mão;
 *   (b) `<TabsList` — a barra do Radix crua;
 *   (c) `<Segmentado` cujo `valor` é estado de navegação (aba, etapa, visão, passo, seção, tab);
 *   (d) `.map(` sobre uma lista de abas (`ABAS`, `abas`, `ABAS_*`) que desenha `<button` logo depois.
 * ⚠ BASELINE, COMO O check:ui-nativo: falha por ocorrência NOVA (arquivo fora da baseline, ou mais do que ela registra). Reduzir é aceito
 * e a baseline se atualiza no mesmo PR (`node scripts/check-ui-abas.mjs --atualizar`). Exceção DECLARADA: `cabecalho-da-tela.tsx` (a faixa
 * navy do topo da tela é outra coisa — fica na baseline com o motivo).
 * ⚠ O detector se AUTO-TESTA antes de varrer: se deixar de achar os casos conhecidos, sai com código 2.
 */
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const RAIZ = 'src';
const ARQ_BASE = 'scripts/check-ui-abas.baseline.json';
const FORA = new Set(['src/components/ui/abas.tsx']);
const NAV = /\b(aba|Aba|tab|Tab|etapa|Etapa|visao|Visao|secao|Secao|passo|Passo)/;

export function contar(texto) {
  const n = { tablist: 0, tabslist: 0, segmentadoNav: 0, abasMao: 0 };
  n.tablist = (texto.match(/role="tablist"/g) ?? []).length;
  n.tabslist = (texto.match(/<TabsList\b/g) ?? []).length;
  for (const m of texto.matchAll(/<Segmentado\b/g)) {
    const v = texto.slice(m.index, m.index + 500).match(/valor=\{([^}]+)\}/);
    if (v && NAV.test(v[1])) n.segmentadoNav += 1;
  }
  for (const m of texto.matchAll(/\b(ABAS(?:_[A-Z_]+)?|abas)\.map\(/g)) {
    if (/<button\b/.test(texto.slice(m.index, m.index + 400))) n.abasMao += 1;
  }
  return n;
}

/* o auto-teste: os quatro casos conhecidos e um alternador que NÃO conta */
const FIXTURE = `<div role="tablist"><TabsList><TabsTrigger/></TabsList>
<Segmentado altura={22} valor={abaAberta} onEscolher={x} opcoes={[]} />
<Segmentado valor={periodo} onEscolher={x} opcoes={[]} />
{ABAS.map(a => (<button key={a}>{a}</button>))}`;
const t = contar(FIXTURE);
if (t.tablist !== 1 || t.tabslist !== 1 || t.segmentadoNav !== 1 || t.abasMao !== 1) {
  console.error('check-ui-abas: o detector parou de achar os casos conhecidos (auto-teste)', t);
  process.exit(2);
}

const arquivos = [];
const andar = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) andar(p); else if (p.endsWith('.tsx') && !/\.test\.tsx$/.test(p) && !FORA.has(p)) arquivos.push(p); } };
andar(RAIZ);
const agora = {};
for (const p of arquivos.sort()) {
  const n = contar(readFileSync(p, 'utf8'));
  if (n.tablist + n.tabslist + n.segmentadoNav + n.abasMao > 0) agora[p] = [n.tablist, n.tabslist, n.segmentadoNav, n.abasMao];
}
const total = (o) => Object.values(o).reduce((s, v) => s.map((x, i) => x + v[i]), [0, 0, 0, 0]);

if (process.argv.includes('--atualizar')) {
  writeFileSync(ARQ_BASE, JSON.stringify({ _legenda: '[role=tablist, <TabsList, Segmentado de navegação, ABAS.map com <button>] — só pode cair',
    _excecao: { 'src/components/ui/cabecalho-da-tela.tsx': 'a faixa navy do topo da tela (CabecalhoDaTela): outra coisa, fica' }, arquivos: agora }, null, 1) + '\n');
  console.log(`check-ui-abas: baseline gravada — ${Object.keys(agora).length} arquivos, ${total(agora).join(' · ')}`);
  process.exit(0);
}
const base = JSON.parse(readFileSync(ARQ_BASE, 'utf8')).arquivos;
const novos = [];
const cairam = [];
for (const [p, v] of Object.entries(agora)) {
  const b = base[p] ?? [0, 0, 0, 0];
  if (v.some((x, i) => x > b[i])) novos.push(`${p}: ${v.join('/')} (baseline ${b.join('/')})`);
}
for (const [p, b] of Object.entries(base)) { const v = agora[p] ?? [0, 0, 0, 0]; if (v.some((x, i) => x < b[i])) cairam.push(`${p}: ${b.join('/')} → ${v.join('/')}`); }
if (novos.length) {
  console.error(`check-ui-abas: ABA FEITA À MÃO NOVA — use o componente \`Abas\` (src/components/ui/abas.tsx); o Segmentado é só alternador:\n  ${novos.join('\n  ')}`);
  process.exit(1);
}
const [a, b, c, d] = total(agora);
console.log(`check-ui-abas: nenhuma aba feita à mão nova (hoje: ${a} role=tablist · ${b} TabsList · ${c} Segmentado de navegação · ${d} ABAS.map, em ${Object.keys(agora).length} arquivos; só pode cair).`
  + (cairam.length ? `\n  ⚠ CAIU — atualize a baseline neste PR (--atualizar):\n  ${cairam.join('\n  ')}` : ''));
