#!/usr/bin/env node
/**
 * check-regua-compacta — UI-FONTE-REGUA-GATE-01 F1 (Gabriel 30/11 08:45, "já briguei muito sobre isso"; Chat 08:48): a RÉGUA COMPACTA
 * (D1 de 07:12: texto 10 · linha 20 · cabeçalho 9,5 · campo/botão 22 · título 12) vale para TODA tela, modal e painel. Este check lê o
 * CÓDIGO de todo `src/` (não só o diff) e conta, por arquivo, as classes acima da régua:
 *   · TEXTO  — `text-[Npx]` com N > 10 e `text-xs/sm/base/lg/xl…` (12/14/16/18/20 px); num TÍTULO (DialogTitle, h1–h3, "titulo") vale até 12;
 *   · CONTROLE — botão, campo, gatilho de seletor (`<Button`, `<Input`, `<Textarea`, `SelectTrigger`, `triggerClassName`) com altura > 22
 *     (`h-[Npx]` N > 22 ou `h-6`… = 24 px e acima);
 *   · LINHA DE TABELA — `<tr`/`<td`/`<th` com altura > 24 (a linha da régua é 20; a com seletor, 24).
 * ⚠ BASELINE POR ARQUIVO QUE SÓ CAI (o molde do check-ui-nativo / check:ordem-colunas): `scripts/regua-compacta.baseline.json` guarda quantas
 *   classes cada arquivo tinha em 30/11. Reprova: arquivo com MAIS do que a baseline, e arquivo NOVO com qualquer uma. Consertar baixa a
 *   baseline: `--baixar` reescreve SÓ para baixo (nunca sobe); `--inicial` grava a de partida (uma vez).
 * ⚠ É ESTÁTICO: classe montada em tempo de execução escapa, e a régua do `check-ui-cortes` (a medida de verdade, computedStyle) é a F2.
 * ⚠ AUTO-TESTE antes de varrer: se o contador parar de achar o caso conhecido (ou achar o que não é), sai com 2.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ARQ_BASELINE = path.join(RAIZ, 'scripts/regua-compacta.baseline.json');

export const LIMITE = { texto: 10, titulo: 12, controle: 22, linha: 24 };
/* os tamanhos do Tailwind por nome (o `text-xs` é 12 px: acima da régua fora de título) */
const TAMANHO_DO_NOME = { xs: 12, sm: 14, base: 16, lg: 18, xl: 20, '2xl': 24, '3xl': 30, '4xl': 36 };
/* `h-6` = 24 px … (só os que passam de 22) */
const ALTURA_DO_NOME = (n) => Number(n) * 4;

/* EXCEÇÃO DECLARADA (Chat 30/11 09:03): o celular (`src/v2/bolso/`) segue a RÉGUA DO TOQUE (alvo ≥ 44 px, o gate de cenas bolso* do Code 4) — a
   régua compacta é a da mesa; lá ela deixaria o dedo sem alvo */
export const FORA_DA_REGUA = [/^src\/v2\/bolso\//];

const EH_TITULO = /DialogTitle|AlertDialogTitle|SheetTitle|<h[1-3][\s>]|titulo|Titulo|TITULO/;
const EH_CONTROLE = /<Button\b|<Input\b|<Textarea\b|SelectTrigger|triggerClassName/;
const EH_LINHA = /<tr\b|<td\b|<th\b/;

/** as classes acima da régua num arquivo: `{ linha, classe, regra }[]` */
export function excessosDoTexto(fonte) {
  const out = [];
  const linhas = fonte.split('\n');
  for (let i = 0; i < linhas.length; i++) {
    const l = linhas[i];
    const t = l.trim();
    if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) continue;
    const titulo = EH_TITULO.test(l);
    const teto = titulo ? LIMITE.titulo : LIMITE.texto;
    for (const m of l.matchAll(/(?<![\w-])text-\[(\d+(?:\.\d+)?)px\]/g)) {
      if (Number(m[1]) > teto) out.push({ linha: i + 1, classe: m[0], regra: titulo ? 'título > 12' : 'texto > 10' });
    }
    for (const m of l.matchAll(/(?<![\w\-[:])text-(xs|sm|base|lg|xl|2xl|3xl|4xl)(?![\w-])/g)) {
      if (TAMANHO_DO_NOME[m[1]] > teto) out.push({ linha: i + 1, classe: m[0], regra: titulo ? 'título > 12' : 'texto > 10' });
    }
    if (EH_CONTROLE.test(l)) {
      for (const m of l.matchAll(/(?<![\w-])h-\[(\d+)px\]/g)) if (Number(m[1]) > LIMITE.controle) out.push({ linha: i + 1, classe: m[0], regra: 'controle > 22' });
      for (const m of l.matchAll(/(?<![\w\-[:])h-(\d+)(?![\w.\-[])/g)) if (ALTURA_DO_NOME(m[1]) > LIMITE.controle) out.push({ linha: i + 1, classe: m[0], regra: 'controle > 22' });
    }
    if (EH_LINHA.test(l)) {
      for (const m of l.matchAll(/(?<![\w-])h-\[(\d+)px\]/g)) if (Number(m[1]) > LIMITE.linha) out.push({ linha: i + 1, classe: m[0], regra: 'linha > 24' });
    }
  }
  return out;
}

function arquivosDeSrc() {
  const out = [];
  const andar = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) { if (e.name !== '__fixtures__' && e.name !== 'node_modules') andar(p); continue; }
      const rel = path.relative(RAIZ, p).split(path.sep).join('/');
      if (/\.tsx$/.test(e.name) && !/\.test\.tsx$/.test(e.name) && !FORA_DA_REGUA.some((re) => re.test(rel))) out.push(rel);
    }
  };
  andar(path.join(RAIZ, 'src'));
  return out.sort();
}

/* ── AUTO-TESTE: o contador acha o conhecido e não acha o que está dentro da régua ── */
function autoTeste() {
  const fixture = [
    '<td className="h-[32px] text-[11px]">',                 // linha > 24 + texto > 10
    '<DialogTitle className="text-[12px]">T</DialogTitle>',   // título a 12: dentro
    '<DialogTitle className="text-[14px]">T</DialogTitle>',   // título > 12
    '<Button className="h-[26px] text-[10px]">',             // controle > 22 (o texto 10 está dentro)
    '<Input className="h-8 text-xs" />',                      // h-8 = 32 > 22 + text-xs = 12 > 10
    '<span className="text-[9.5px] h-[40px]">',              // fora de controle/linha: a altura não conta; o texto está dentro
    '// <td className="h-[40px] text-[20px]"> comentário não conta',
    '<td className="h-[24px] text-[10px]">',                  // a linha com seletor (24): dentro
    '<div className="hover:text-sm md:text-[14px]">',         // variantes: `md:text-[14px]` conta (texto acima) — `hover:text-sm` não casa o nome solto
  ].join('\n');
  const achou = excessosDoTexto(fixture).map((x) => `${x.linha}:${x.classe}:${x.regra}`);
  const esperado = ['1:text-[11px]:texto > 10', '1:h-[32px]:linha > 24', '3:text-[14px]:título > 12', '4:h-[26px]:controle > 22',
    '5:text-xs:texto > 10', '5:h-8:controle > 22', '9:text-[14px]:texto > 10'];
  const ordenar = (a) => [...a].sort();
  if (JSON.stringify(ordenar(achou)) !== JSON.stringify(ordenar(esperado))) {
    console.error('check-regua-compacta: AUTO-TESTE FALHOU — o contador não acha o conhecido (ou acha o que está dentro da régua).');
    console.error('  esperado:', ordenar(esperado).join(' | '));
    console.error('  achou:   ', ordenar(achou).join(' | '));
    process.exit(2);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  autoTeste();
  const contagem = {};
  const detalhe = {};
  for (const arq of arquivosDeSrc()) {
    const ex = excessosDoTexto(fs.readFileSync(path.join(RAIZ, arq), 'utf8'));
    if (ex.length) { contagem[arq] = ex.length; detalhe[arq] = ex; }
  }
  const total = Object.values(contagem).reduce((s, n) => s + n, 0);
  if (process.argv.includes('--inicial')) {
    if (fs.existsSync(ARQ_BASELINE)) { console.error('check-regua-compacta: a baseline já existe — use --baixar (só cai).'); process.exit(1); }
    fs.writeFileSync(ARQ_BASELINE, `${JSON.stringify(contagem, null, 1)}\n`);
    console.log(`check-regua-compacta: baseline de partida gravada — ${total} classes acima da régua em ${Object.keys(contagem).length} arquivos.`);
    process.exit(0);
  }
  const base = JSON.parse(fs.readFileSync(ARQ_BASELINE, 'utf8'));
  if (process.argv.includes('--baixar')) {
    const nova = {};
    for (const [arq, n] of Object.entries(base)) { const agora = contagem[arq] ?? 0; if (agora > 0) nova[arq] = Math.min(n, agora); }
    fs.writeFileSync(ARQ_BASELINE, `${JSON.stringify(nova, null, 1)}\n`);
    const antes = Object.values(base).reduce((s, n) => s + n, 0); const depois = Object.values(nova).reduce((s, n) => s + n, 0);
    console.log(`check-regua-compacta: baseline baixada de ${antes} para ${depois} (nunca sobe).`);
    process.exit(0);
  }
  const subiu = Object.keys(contagem).filter((arq) => contagem[arq] > (base[arq] ?? 0));
  if (process.argv.includes('--relatorio')) {
    const porArquivo = Object.entries(contagem).sort((a, b) => b[1] - a[1]);
    console.log(`check-regua-compacta: ${total} classes acima da régua em ${porArquivo.length} arquivos (baseline ${Object.values(base).reduce((s, n) => s + n, 0)}).`);
    for (const [arq, n] of porArquivo.slice(0, 40)) console.log(`  ${String(n).padStart(4)}  ${arq}`);
  }
  if (subiu.length) {
    console.error(`check-regua-compacta: ${subiu.length} arquivo(s) acima da baseline da RÉGUA COMPACTA (texto 10 · título 12 · campo/botão 22 · linha 24):`);
    for (const arq of subiu) {
      console.error(`  ${arq}: ${base[arq] ?? 0} → ${contagem[arq]}`);
      for (const x of detalhe[arq].slice(0, 12)) console.error(`    linha ${x.linha}: ${x.classe} (${x.regra})`);
    }
    console.error('  Conserte para a régua compacta; consertou a mais? `node scripts/check-regua-compacta.mjs --baixar` (a baseline só cai).');
    process.exit(1);
  }
  const caiu = Object.keys(base).filter((arq) => (contagem[arq] ?? 0) < base[arq]);
  console.log(`check-regua-compacta: nenhum arquivo acima da baseline (${total} classes acima da régua em ${Object.keys(contagem).length} arquivos; só cai)`
    + (caiu.length ? ` · ${caiu.length} arquivo(s) abaixo da baseline: rode --baixar para travar o ganho.` : '.'));
}
