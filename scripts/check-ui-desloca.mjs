#!/usr/bin/env node
/**
 * UI-SEM-DESLOCAR-01 (FORN-01b, Gabriel 21/10/2026) — `npm run check:ui-desloca`: as telas reais na bancada do `check:ui-cortes`
 * (scripts/ui-cortes, banco simulado), no Chromium do Playwright. Em cada tela, troca os ESTADOS — tamanho de pagina, pagina, filtros e
 * segmentos, abas, busca com e sem resultado, a faixa de aviso aparecendo — e reprova se x, y ou largura de qualquer CONTROLE (botao, aba,
 * campo, seletor), TITULO ou CABECALHO DE TABELA mudar em relacao ao estado inicial (mais de 0,5px). E' a LEI DE ESTABILIDADE VISUAL
 * (13/09) e o espaco reservado (09/10) virando gate: o texto que muda com a selecao tem largura reservada para o maior valor possivel.
 *   - Medidos: `button, [role=tab], [role=button], [role=combobox], input, select, textarea, h1-h4, th, [data-desloca]` visiveis, fora
 *     de `tbody` e da area que rola (as linhas sao o conteudo que muda; o cabecalho `th` e o que esta' preso contam) e fora de
 *     `[data-desloca-livre]` (o miolo que troca de proposito). A identidade de cada um e' o `data-testid` (com a ordem, se repete) ou o
 *     caminho no DOM.
 *   - `auto`: troca cada opcao de cada `Segmentado` (pelas classes do componente) e cada aba (`role=tab`) da tela, uma por vez.
 *   - So' comparam os que existem nos dois estados (o que aparece ou some e' conteudo); o que ESTAVA e mudou de lugar ou de largura,
 *     reprova.
 * Antes de varrer, o detector se prova num fixture (um rotulo que cresce empurra o vizinho): se nao achar, sai com codigo 2.
 * P100 — `presos` (opcional, seletor): o que tem de ficar PRESO e A VISTA em todo estado (as linhas congeladas da grade, o "Resultado"
 * e o "Saldo final" do card) e' medido SEMPRE — mesmo dentro de area que rola ou `data-desloca-livre` — e, alem de nao mudar de lugar,
 * tem de estar inteiro dentro da caixa visivel de todo ancestral que corta (rolou para fora ou sumiu = achado).
 * `--so NOME` mede so' os cenarios que comecam com NOME; `--tamanhos 1126x579,...` troca os tamanhos.
 */
import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { filtroRapido, telaDoCenario } from './ui-gate-rapido.mjs';
import { lerOpcoesDaRodada, planoDaRodada, comTeto, deveParar, textoDoTeto, linhaDaMedicao, fraseDoParcial, codigoDaRodada, criarRegistro,
  paginasDaMedicao } from './ui-cortes/teto.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const SO = arg('--so');
/* UI-MESES-PADRAO-01 (decisão do Gabriel 18/11: publicar com o gate das telas ALCANÇADAS, o completo à noite) — `--telas a,b,c`: só os
   cenários dessas telas da bancada (o `tela=` da url, a MESMA regra do modo rápido). Não substitui o completo: é o gate parcial declarado. */
const TELAS = arg('--telas') ? new Set(arg('--telas').split(',')) : null;
/* PIQUETE-VIGENCIA-01 (gate a 918): quando a barra do polígono não cabe inteira, os gestos vão para o "⋯" (`editar-mais`) com os MESMOS
   testids — o clique no gesto abre o menu antes, se preciso; `temGesto` confere o gesto à vista OU no menu (e fecha o menu) */
async function cliqueNoGesto(p, t) {
  if (!(await p.locator(`[data-testid="validacao-painel-poligono"] [data-testid="${t}"]`).count()) && (await p.locator('[data-testid="editar-mais"]').count())) {
    await p.locator('[data-testid="editar-mais"]').click(); await p.locator(`[role="menuitem"][data-testid="${t}"]`).waitFor({ timeout: 3000 });
  }
  await p.locator(`[data-testid="${t}"]`).first().click();
}
async function temGesto(p, t) {
  if (await p.locator(`[data-testid="validacao-painel-poligono"] [data-testid="${t}"]`).count()) return true;
  if (!(await p.locator('[data-testid="editar-mais"]').count())) return false;
  await p.locator('[data-testid="editar-mais"]').click(); await p.waitForTimeout(200);
  const ha = (await p.locator(`[role="menuitem"][data-testid="${t}"]`).count()) > 0;
  /* o Esc devolve o foco ao "⋯" e o foco abre a dica dele (no meio da animação de entrada ela cruza a barra): tira o foco e espera fechar */
  await p.keyboard.press('Escape'); await p.evaluate(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); });
  await p.waitForTimeout(500);
  return ha;
}
const TAMANHOS = arg('--tamanhos') ? arg('--tamanhos').split(',').map((t) => t.split('x').map(Number))
  : [[750, 483], [814, 530], [1000, 600], [1126, 579], [1300, 704], [1440, 800]];

/* P92 — os nove tamanhos do Negociar lote (os sete do consórcio + 750x483 e 900x600) e o 1024x600, a fronteira em que o resumo de 400px aparece */
const TAMANHOS_DO_P92 = [[750, 483], [750, 520], [750, 600], [814, 530], [900, 600], [1000, 600], [1024, 600], [1126, 579], [1300, 704], [1440, 800]];
const espera = (p, ms = 450) => p.waitForTimeout(ms);
/* FECH-TOPO-02 — a troca Cards ↔ Mapa pelo seletor da linha da vista (o "Mapa" do topo é outro botão, o que vai ao Mapa de pastos) */
const clicarNoSeletor = (rotulo) => async (p) => {
  await p.locator('[data-testid="lugar-seletor-cards-mapa"] button', { hasText: new RegExp(`^${rotulo}$`) }).first().click(); await espera(p, 900); };
/* LOTES-03 F1 — os três oficiais + 1240×800 e 1024×600 + o zoom de 135% de 1280×800 (948×593) e de 1440×900 (1067×667) */
const TAMANHOS_DO_LOTES = [[1000, 600], [1126, 579], [1440, 800], [1240, 800], [1024, 600], [948, 593], [1067, 667]];
/* P109 — a faixa em volta do rótulo do regime da meta (o pai dele) */
const REGIAO_DO_ROTULO = '*:has(> [data-testid="meta-regime"])';
const botao = (re) => async (p) => { await p.getByRole('button', { name: re }).first().click(); await espera(p); };
const clicar = (sel) => async (p) => { await p.locator(sel).first().click(); await espera(p); };
const noLugar = (sel) => async (p) => { await p.locator(sel).first().dispatchEvent('click'); await espera(p); };
/* UI-MESES-PADRAO-01 — os botões de mês da Visão Geral financeira (o SeletorPeriodo da casa não tem testid por mês) */
const MES_DA_VG = '[data-testid="vg-meses"] [data-testid="seletor-periodo-meses"] > button';
/* o gesto e, depois, a casca da bancada de volta ao topo (o clique rola a PAGINA para trazer o botao a vista; o que se mede e' a tela) */
/* LANC-FILTROS-02a — Class./Sem caixa/Pagamento no "Exibir ▾" do desktop: abre, clica, fecha (Esc); no celular o clique é direto */
const naExibir = (g) => async (p) => {
  const exibir = p.locator('[data-testid="btn-exibir"]');
  const comExibir = await exibir.count() > 0 && await exibir.first().isVisible();
  if (comExibir) { await exibir.first().click(); await espera(p, 300); }
  await g(p);
  if (comExibir) { await p.keyboard.press('Escape'); await espera(p, 300); }
};
/* o atalho do Período (desktop; no celular, abaixo de 768, o campo não existe e o estado não faz nada) */
const noPeriodo = (atalho) => async (p) => {
  const campo = p.locator('[data-testid="lanc-periodo"]');
  if (await campo.count() === 0 || !await campo.first().isVisible()) return;
  await campo.first().click(); await espera(p, 300);
  await p.locator(`[data-atalho="${atalho}"]`).first().click(); await espera(p, 200);
  await p.locator('[data-testid="lanc-periodo-aplicar"]').first().click(); await espera(p, 600);
};
const noTopo = (g) => async (p) => { await g(p); await p.evaluate(() => { window.scrollTo(0, 0); document.querySelectorAll('[data-casca]').forEach((c) => { c.scrollTop = 0; }); }); await espera(p, 150); };
const ampliar = async (p) => { await p.locator('[data-testid="rodape-lancamentos"]').waitFor(); await espera(p, 900); await p.getByRole('button', { name: /^Ampliar$/ }).first().click(); await espera(p, 700); };
const digitar = (sel, txt) => async (p) => { await p.locator(sel).first().fill(txt); await espera(p, 800); };

/* Cada estado e' um gesto aplicado em sequencia; cada um e' comparado com o estado INICIAL da tela. `url` = outra pagina inteira
   comparada com a inicial (a faixa de aviso aparecendo). */
/* MAPA-02a — os gestos do mapa de pastos em tela cheia (`tela=mapa-geo`): camada pelo menu, mês pelo seletor, pasto pela busca */
const mapaCamada = (nome) => async (p) => {
  await p.locator('[data-testid="mapa-barra"] button', { hasText: 'Camadas' }).first().click(); await p.waitForTimeout(250);
  await p.getByRole('menuitem', { name: nome, exact: true }).first().click(); await p.waitForTimeout(500);
};
const mapaMes = (rotulo) => async (p) => {
  await p.locator('[data-testid="mapa-mes"]').first().click(); await p.waitForTimeout(250);
  await p.getByRole('option', { name: rotulo, exact: true }).first().click(); await p.waitForTimeout(700);
};
const mapaPasto = (nome) => async (p) => {
  /* fix1: a busca de pasto (antes o 1º combobox da barra, que era o seletor de ANO: o painel nunca abria) */
  await p.locator('[data-testid="mapa-busca"] button').first().click(); await p.waitForTimeout(250);
  await p.keyboard.type(nome); await p.waitForTimeout(150); await p.keyboard.press('Enter'); await p.waitForTimeout(700);
  await p.locator('[data-testid="mapa-painel"]').waitFor({ timeout: 4000 }); // o painel abriu de verdade (senão o cenário falha)
};
const MAPA_TAMANHOS = [[1126, 579], [1300, 704], [1366, 768], [1440, 800]];
const CENARIOS = [
  { nome: 'fornecedores', url: 'tela=fornecedores&barra=32&n=2356', estados: [
    ['por pagina 50', botao(/^50$/)], ['por pagina 200', botao(/^200$/)], ['por pagina 100', botao(/^100$/)],
    ['proxima pagina', botao(/^Próxima/)], ['proxima de novo', botao(/^Próxima/)], ['pagina anterior', botao(/^← Anterior/)],
    ['Inativos', botao(/^Inativos /)], ['Mesclados', botao(/^Mesclados /)], ['Todos', botao(/^Todos /)], ['Ativos', botao(/^Ativos /)],
    ['Sem CPF/CNPJ ligado', clicar('[data-testid="filtro-sem-documento"]')], ['Sem CPF/CNPJ desligado', clicar('[data-testid="filtro-sem-documento"]')],
    ['busca com resultado', digitar('[data-testid="busca-fornecedores"]', 'Exemplo')],
    ['busca sem resultado', digitar('[data-testid="busca-fornecedores"]', 'zzzzzz nada')],
    ['busca limpa', digitar('[data-testid="busca-fornecedores"]', '')],
    ['aba Sem cadastro', clicar('[data-testid="aba-sem-cadastro"]')], ['aba Cadastro', clicar('[data-testid="aba-cadastro"]')],
    ['faixa do inativo aparecendo', { url: 'tela=fornecedores&barra=32&n=2356&aviso=1' }],
  ] },
  /* as outras telas do `check:ui-cortes` que tem escolhas: `auto` troca cada opcao de cada `Segmentado` (pelas classes do componente) e cada aba
     (`role=tab`) visivel, uma por vez a partir da tela recem-aberta, e compara com a inicial; `antes` prepara a tela */
  /* FIN-V2-DESEMPENHO-01b — Lançamentos Financeiros paginado no servidor: trocar "por página", página e os seletores da faixa não move
     nada (o intervalo, a página e os totais têm largura reservada; a faixa cresce para baixo só pela largura da janela) */
  { nome: 'financeiro', url: 'tela=financeiro&v=volume&n=450', antes: async (p) => { await p.locator('[data-testid="rodape-lancamentos"]').waitFor(); await espera(p, 900); },
    estados: [
      ['por pagina 50', noTopo(botao(/^50$/))], ['por pagina 100', noTopo(botao(/^100$/))], ['por pagina 200', noTopo(botao(/^200$/))],
      ['proxima pagina', noTopo(clicar('[data-testid="pagina-proxima"]'))], ['proxima de novo', noTopo(clicar('[data-testid="pagina-proxima"]'))],
      ['pagina anterior', noTopo(clicar('[data-testid="pagina-anterior"]'))],
      ['Classificação Macro', noTopo(naExibir(botao(/^Macro$/)))], ['Classificação Subcentro', noTopo(naExibir(botao(/^Subcentro$/)))], ['Classificação Centro', noTopo(naExibir(botao(/^Centro$/)))],
      ['Sem caixa Só c/ DRE', noTopo(naExibir(botao(/^Só c\/ DRE$/)))], ['Sem caixa Ocultar', noTopo(naExibir(botao(/^Ocultar$/)))],
      /* LANC-FILTROS-02a — o Período (atalhos do seletor) e o resumo: trocar o período não move a caixa, o resumo nem a tabela */
      ['Período Este mês', noTopo(noPeriodo('este-mes'))],
      ['Período Próx. ano', noTopo(noPeriodo('proximo-ano'))],   /* FIN-FILTROS-LAYOUT-01: o "12 meses" saiu */
      ['resumo com 9 dígitos', { url: 'tela=financeiro&v=volume&n=450&estresse=1' }],
      /* TABELA-ALTURA-FIXA-01 — filtrar de muitos para poucos (6), um ou nenhum lançamento: o quadro não encolhe e a barra da página
         (Anterior/Próxima, "Por pág.") fica no mesmo lugar */
      ...[6, 1, 0].map((n) => [`filtro com ${n} lancamento(s)`, { url: `tela=financeiro&v=volume&n=450&linhas=${n}` }]),
    ] },
  /* LIVRO CAIXA F1 (L1 = (a), Gabriel 25/11) — o seletor "Livro caixa" (Entra · Fora · Pendente · Todos) não move nada: a coluna LC tem
     22px fixos e as larguras não dependem do que o filtro acha */
  { nome: 'financeiro-livro-caixa', url: 'tela=financeiro&v=volume&n=450&livro=1', antes: async (p) => {
      await p.locator('[data-testid="celula-livro-caixa"]').first().waitFor(); await p.locator('[data-testid="rodape-lancamentos"]').waitFor(); await espera(p, 900); },
    /* sobre o LANC-FILTROS-02a (D6): no desktop o seletor mora no "Exibir ▾" (abre, clica, fecha) */
    estados: ['Entra', 'Fora', 'Pendente', 'Todos'].map((rot) => [`Livro caixa ${rot}`, noTopo(naExibir(async (p) => {
      await p.locator('[data-testid="filtro-livro-caixa"]').getByRole('button', { name: new RegExp(`^${rot}$`) }).click(); await espera(p, 700); }))]) },
  /* P94 — os avisos da conferência e os chips do que veio da OC têm LUGAR RESERVADO na faixa dos totais: fechar um aviso, tirar um chip e
     a tela sem aviso nenhum (o mesmo recorte) não movem a barra, os totais nem a tabela */
  { nome: 'financeiro-fantasma', url: 'tela=financeiro&fantasma=1', antes: async (p) => { await p.locator('[data-testid="aviso-do-filtro"]').first().waitFor(); await espera(p, 600); },
    estados: [
      ['fecha um aviso', noTopo(clicar('[aria-label="Fechar o aviso"]'))],
      ['tira o chip da OC', noTopo(clicar('[data-testid="chip-vindo-da-oc"]'))],
      ['sem aviso nenhum (a tela limpa)', { url: 'tela=financeiro' }],
    ] },
  /* FORN-CAMPO-01 — a linha "CNPJ · Cidade/UF" sob o Fornecedor do filtro existe SEMPRE (vazia com "Todos"): escolher, trocar de
     fornecedor e voltar a "Todos" não movem a barra, os totais nem a tabela (o +6px do card é o mesmo nos três) */
  ...(() => {
    const escolher = (texto) => async (p) => {
      /* FIN-FILTROS-02: o SelectMultiplo — Limpar, marcar UM (sem texto = volta a Todos) e o Esc fecha */
      await p.locator('[data-testid="filtro-fornecedor-gatilho"]').click(); await espera(p, 300);
      await p.locator('[data-testid="filtro-fornecedor-limpar"]').click(); await espera(p, 300);
      if (texto) { await p.locator('[data-testid="filtro-fornecedor-lista"] [role="option"]').filter({ hasText: texto }).first().click(); await espera(p, 300); }
      await p.keyboard.press('Escape'); await espera(p, 600);
    };
    /* os tamanhos da barra de DESKTOP (Gabriel 30/10: 1024/1126/1366/1920); abaixo de 1000 a tela mostra a barra do celular, sem este campo */
    return [{ nome: 'financeiro-filtro-fornecedor-linha', url: 'tela=financeiro', tamanhos: [[1024, 640], [1126, 579], [1366, 768], [1920, 1080]], estados: [
      ['escolhe um fornecedor com CNPJ e cidade', escolher('Agro')],
      ['troca por um com CPF e sem cidade', escolher('Cooperativa')],
      ['volta a Todos', escolher(null)],
    ] }];
  })(),
  /* TABELA-ALTURA-FIXA-01 — o mesmo no Ampliado (como no app: a tela da barra de 32px) */
  { nome: 'financeiro-ampliado', url: 'tela=financeiro&v=volume&n=450&barra=32', antes: ampliar,
    estados: [6, 1, 0].map((n) => [`filtro com ${n} lancamento(s)`, async (p) => {
      await p.goto(p.url().replace(/&linhas=\d+/, '') + `&linhas=${n}`); await p.evaluate(() => document.fonts.ready); await espera(p, 1300); await ampliar(p);
    }]) },
  /* FIN-VALOR-CALC-01b — abrir o modo conta num campo de valor não desloca nada, no Negociar lote do caso do Gabriel (dado sintético):
     a conta aberta (balão sob o campo), o Esc, a conta que não fecha e a recusa depois de sair do campo. Nenhum estado aplica valor.
     ⚠ APLICAR um bônus faz o modal crescer 13px nas janelas até 1000 (a leitura "R$/@ · R$/cab" que o modal escreve sob o campo
     preenchido, a MESMA de digitar o número direto): por isso o aplicar se mede no segundo cenário, a partir do bônus já preenchido. */
  ...(() => {
    const campo = (r) => `xpath=//label[normalize-space()="${r}"]/following-sibling::div[1]//input`;
    const conta = (r, t) => async (p) => { const c = p.locator(campo(r)).first(); await c.click(); await c.fill(t); await espera(p, 300); };
    const tecla = (k) => async (p) => { await p.keyboard.press(k); await espera(p, 300); };
    const aba = botao(/^Bônus, descontos e impostos$/);
    return [
      { nome: 'negociar-lote-conta', url: 'tela=negociar-lote', antes: aba, estados: [
        ['conta aberta no Precoce', conta('Precoce', '988.224-976.224')], ['Esc com a conta aberta (o modal fica)', tecla('Escape')],
        ['conta que nao fecha, aberta', conta('Lista / trace', '5/0')], ['recusa depois de sair do campo', tecla('Tab')],
      ] },
      { nome: 'negociar-lote-conta-aplicada', url: 'tela=negociar-lote',
        antes: async (p) => { await aba(p); await conta('Precoce', '12.000')(p); await tecla('Tab')(p); }, estados: [
        ['conta aberta sobre o bonus preenchido', conta('Precoce', '988.224-976.224')], ['conta aplicada (Enter)', tecla('Enter')],
      ] },
      /* P91 — a conta no campo de NUMERO (a carcaca em kg, aba Desempenho; o caso das Novilhas, "445,97*0,50"): aberta, aplicada,
         a que nao fecha e a recusa depois de sair. ⚠ MEDIDO A PARTIR DA CARCACA JA' COM O RESULTADO (como o bonus acima): trocar o
         NUMERO da carcaca (40.676 kg -> 8.696,61) muda a largura das colunas do "Resultado do lote" nas janelas de 1126+ — o mesmo
         de digitar o numero direto, sem conta (a tabela do resumo nao tem largura fixa: fila P92). Aqui se mede so' o gesto. */
      /* P92 — TROCAR A CARCACA nao move nada: o "Resultado do lote" tem colunas de largura fixa (antes, 40.676 -> 8.696,61 kg mudava a
         largura das colunas de 1126px para cima). Do caso real ao numero pequeno, ao grande e de volta. */
      { nome: 'negociar-lote-troca-carcaca', url: 'tela=negociar-lote', tamanhos: TAMANHOS_DO_P92, estados: [
        ['carcaça 8.696,61 kg', async (p) => { await conta('Carcaça', '8.696,61')(p); await tecla('Tab')(p); }],
        ['carcaça 15 kg', async (p) => { await conta('Carcaça', '15')(p); await tecla('Tab')(p); }],
        ['carcaça 999.999.999,99 kg', async (p) => { await conta('Carcaça', '999.999.999,99')(p); await tecla('Tab')(p); }],
        ['de volta a 40.676 kg', async (p) => { await conta('Carcaça', '40.676')(p); await tecla('Tab')(p); }],
      ] },
      { nome: 'negociar-lote-carcaca-conta', url: 'tela=negociar-lote',
        antes: async (p) => { await conta('Carcaça', '222,99')(p); await tecla('Tab')(p); }, estados: [
        ['conta aberta na Carcaça', conta('Carcaça', '445,97*0,50')], ['conta aplicada (Enter)', tecla('Enter')],
        ['conta que nao fecha, aberta', conta('Carcaça', '445,97*')], ['recusa depois de sair do campo', tecla('Tab')],
      ] },
    ];
  })(),
  /* P143 — a lista das parcelas tem ALTURA FIXA: com 4, 10 ou 14 parcelas o bloco, o Resumo e o rodapé do modal não se movem (só o corpo da
     lista rola) */
  { nome: 'lancamento-parcelas', url: 'tela=lancamento&m=editar&v=salparcela&pp=4', tamanhos: TAMANHOS_DO_P92,
    antes: async (p) => { await p.getByText('Pagamento', { exact: true }).first().click(); await p.locator('[data-testid="parcelas-no-pagamento"]').waitFor(); await espera(p, 600); },
    estados: [10, 14].map((n) => [`${n} parcelas`, { url: `tela=lancamento&m=editar&v=salparcela&pp=${n}` }]) },
  { nome: 'fornecedores-sem-cadastro', url: 'tela=fornecedores&barra=32&n=2356', antes: clicar('[data-testid="aba-sem-cadastro"]'), auto: true },
  /* MAPA-02a — o mapa de pastos: trocar a camada, o mês e o pasto não move a barra, os KPIs, os filtros, o painel nem a legenda */
  /* MAPA-CONTROLES-01 (Gabriel 31/10, D2): o zoom e os creditos do Google (o canto do Leaflet) se MOVEM ao abrir/fechar o pasto — excecao
     declarada no MapaGestorView; o lugar deles e' medido pelo `medirCantoDoMapa` do check-ui-cortes */
  { nome: 'mapa-geo', url: 'tela=mapa-geo', tamanhos: [[1126, 579], [1366, 768], [1440, 800]], naoMede: '.leaflet-control-container', estados: [
    ['painel P_01', mapaPasto('P_01')], ['painel P_03 sem fechamento', mapaPasto('P_03')], ['painel nome longo', mapaPasto('Retiro')],
    ['camada kg/ha', mapaCamada('Lotação (kg/ha)')], ['camada atividade', mapaCamada('Atividade')], ['camada cabeças', mapaCamada('Cabeças')],
    ['camada tipo de área', mapaCamada('Tipo de área')], ['mês agosto', mapaMes('Ago')], ['mês setembro', mapaMes('Set')],
    /* MAPA-02b — trocar o fundo não move nada (os créditos têm lugar e altura fixos) */
    ['fundo mapa', mapaCamada('Mapa')], ['fundo satélite', mapaCamada('Satélite')],
  ] },
  /* MAPA-IMPRESSAO-01 — no diálogo "Imprimir mapa", trocar o tamanho e a imagem não move nada (as áreas de mensagem têm altura fixa) */
  /* RATEIO-HIGINO-01 — o "Conferir rateio": digitar o valor da relação e a NF numa linha (a parte, a situação e o rodapé mudam) e puxar um dos
     outros do mês não move o cabeçalho, as colunas nem o rodapé (larguras fixas; a situação corta com "…" e o title) */
  { nome: 'conferir-rateio', url: 'tela=conferir-rateio', tamanhos: [[1126, 579], [1366, 768]], regiao: '[role="dialog"]',
    antes: async (p) => { await p.locator('[data-testid="rateio-linha"]').first().waitFor({ timeout: 5000 }); await espera(p, 500); },
    estados: [
      ['valor da relação na 1ª linha', async (p) => { const i = p.locator('[data-testid="rateio-linha"]').first().locator('input[placeholder="0,00"]');
        await i.click(); await i.fill('24691,34'); await i.blur(); await espera(p, 500); }],
      ['NF na 1ª linha', digitar('[data-testid="rateio-nf"]', '885860')],
      ['NF apagada', digitar('[data-testid="rateio-nf"]', '')],
      ['puxar um dos outros', clicar('[data-testid="rateio-puxar"]')],
    ] },
  /* DRE-VARIACAO-SIMPLES-01 — o modal da variação: trocar de aba (Resumo ↔ Por categoria) e de gráfico (Valor · Arrobas · Preço médio) não move
     o cabeçalho, as abas, os cards nem o segmentado (as duas abas ficam montadas; o gráfico tem altura fixa). O desenho do gráfico muda: não conta. */
  { nome: 'dre-pec-variacao', url: 'tela=dre&barra=32&f_de=2026-01&f_ate=2026-09', tamanhos: [[1126, 579], [1366, 768]], regiao: '[role="dialog"]',
    naoMede: '.recharts-wrapper',
    antes: async (p) => { await p.getByRole('button', { name: /^Tudo aberto$/ }).first().click(); await espera(p, 300);
      await p.locator('tr', { hasText: 'Variação por produção' }).first().locator('td').nth(1).click();
      await p.locator('[data-testid="variacao-resumo"]').waitFor({ timeout: 5000 }); await espera(p, 2000); },
    estados: [
      ['gráfico Arrobas', async (p) => { await p.locator('[data-testid="variacao-grafico"] button', { hasText: /^Arrobas$/ }).click(); await espera(p, 2000); }],
      ['gráfico Preço médio', async (p) => { await p.locator('[data-testid="variacao-grafico"] button', { hasText: /^Preço médio da @$/ }).click(); await espera(p, 2000); }],
      ['gráfico Valor', async (p) => { await p.locator('[data-testid="variacao-grafico"] button', { hasText: /^Valor do rebanho$/ }).click(); await espera(p, 2000); }],
      ['aba Por categoria', async (p) => { await p.locator('[role="dialog"] [data-aba="categoria"]').click(); await espera(p, 400); }],
      ['aba Resumo', async (p) => { await p.locator('[role="dialog"] [data-aba="resumo"]').click(); await espera(p, 400); }],
    ] },
  { nome: 'mapa-imprimir', url: 'tela=mapa-geo', tamanhos: [[1126, 579], [1366, 768]], regiao: '[role="dialog"]',
    antes: async (p) => { await p.locator('[data-testid="mapa-imprimir"]').click(); await p.locator('[data-testid="imprimir-baixar"]').waitFor(); await espera(p, 400); },
    estados: [
      ['tamanho A1', async (p) => { await p.locator('[data-testid="imprimir-tamanho"] button', { hasText: 'A1' }).click(); await espera(p, 300); }],
      ['tamanho A0', async (p) => { await p.locator('[data-testid="imprimir-tamanho"] button', { hasText: 'A0' }).click(); await espera(p, 300); }],
      ['sem satélite', async (p) => { await p.locator('[data-testid="imprimir-imagem"] button', { hasText: 'Sem satélite' }).click(); await espera(p, 300); }],
    ] },
  /* PIQUETE-VIGENCIA-01 — no "Mudar mês de início" (o pai P_09 da unidade), trocar o mês e ir ao "Desfazer a última mudança" não move o motivo, a
     tabela, a frase, a recusa nem os botões (a linha do mês fica no lugar com a frase; o Gravar tem largura fixa). O mini-mapa muda de desenho: não conta. */
  { nome: 'mapa-mudar-inicio', url: 'tela=mapa-geo&unidade=1', tamanhos: [[1126, 579], [1366, 768]], regiao: '[data-testid="mudar-inicio-dialogo"]',
    naoMede: '[data-testid="previa-com-mapa"]',
    antes: async (p) => {
      await p.locator('button', { hasText: 'Validação' }).first().click(); await p.locator('[data-testid="validacao-lista"]').waitFor(); await espera(p, 500);
      await p.locator('[data-testid="validacao-nome"]', { hasText: 'P_09 Retiro' }).first().click();
      await p.locator('[data-testid="validacao-painel-poligono"]').waitFor({ timeout: 3000 }); await espera(p, 800);
      await cliqueNoGesto(p, 'editar-mudar-inicio');
      await p.waitForFunction(() => !!document.querySelector('[data-testid="volta-frase"]')?.textContent?.trim(), null, { timeout: 5000 }); await espera(p, 500);
    },
    estados: [
      ['mês 10/2026', async (p) => { await p.locator('[data-testid="mudar-inicio-dialogo"] button', { hasText: '10/2026' }).click(); await espera(p, 700); }],
      ['desfazer a última mudança', async (p) => { await p.getByRole('button', { name: 'Desfazer a última mudança' }).click(); await espera(p, 700); }],
    ] },
  /* MAPA-GLOBAL-01 — trocar a visão, o filtro, a aba do gráfico e a ordenação não desloca a barra, os cards nem as colunas */
  { nome: 'mapa-global', url: 'tela=mapa-global&n=5', tamanhos: [[1126, 579], [1366, 768], [1440, 800]], estados: [
    ['ordena por kg/ha', async (p) => { await p.locator('[data-testid="global-tabela-fazendas"] th', { hasText: 'kg/ha' }).first().click(); await espera(p, 300); }],
    ['gráfico área', async (p) => { await p.locator('[data-testid="global-grafico"] button', { hasText: 'Área por situação' }).first().click(); await espera(p, 300); }],
    ['gráfico atividade', async (p) => { await p.locator('[data-testid="global-grafico"] button', { hasText: 'Atividade' }).first().click(); await espera(p, 300); }],
    ['gráfico lotação', async (p) => { await p.locator('[data-testid="global-grafico"] button', { hasText: 'Lotação' }).first().click(); await espera(p, 300); }],
  ] },
  { nome: 'mapa-global-pastos', url: 'tela=mapa-global&n=5', tamanhos: [[1126, 579], [1366, 768]],
    antes: async (p) => { await p.locator('[data-testid="global-barra"] button', { hasText: 'Pastos' }).first().click(); await espera(p, 400); }, estados: [
    ['filtro carga alta', async (p) => { await p.locator('[data-testid="global-chips"] button', { hasText: 'Carga alta' }).first().click(); await espera(p, 300); }],
    ['filtro sem fech.', async (p) => { await p.locator('[data-testid="global-chips"] button', { hasText: 'Sem fech.' }).first().click(); await espera(p, 300); }],
    ['filtro todos', async (p) => { await p.locator('[data-testid="global-chips"] button', { hasText: 'Todos' }).first().click(); await espera(p, 300); }],
  ] },
  { nome: 'recorrencias', url: 'tela=recorrencias&barra=32', auto: true },
  /* GESTAO-VISTA-01 — trocar Calendário/Lista, andar o mês e voltar a hoje não move as faixas, a barra dos filtros nem os cards */
  { nome: 'gestao-vista', url: 'tela=gestao-vista', tamanhos: [[1168, 640], [1440, 900]], estados: [
    ['lista', botao(/^Lista$/)], ['calendário', botao(/^Calendário$/)], ['mês seguinte', clicar('[aria-label="Próximo mês"]')],
    ['mês anterior', clicar('[aria-label="Mês anterior"]')], ['hoje', botao(/^hoje$/)]] },
  /* P172 — Cadastros › Plano de Contas: ligar/desligar os inativos e buscar para 4/1/0 contas não move o cabeçalho, a busca, o interruptor
     nem a barra do pé (a contagem tem lugar reservado); o mesmo no perfil do cliente (sem a coluna das ações) */
  /* PROD-EVOLUCAO-01a — trocar unidade, período e a meta não desloca a barra, os cards nem as colunas (larguras fixas pelo maior valor) */
  { nome: 'evolucao-ano', url: 'tela=evolucao-ano&barra=32', tamanhos: [[1126, 579], [1366, 768]], estados: [
    ['@', botao(/^@$/)], ['t', botao(/^t$/)], ['cabeças', botao(/^Cabeças$/)], ['ano', botao(/^Ano/)], ['mês', botao(/^Mês/)], ['ano de novo', botao(/^Ano/)],
    ['sem meta', clicar('[data-testid="evolucao-com-meta"]')], ['com meta', clicar('[data-testid="evolucao-com-meta"]')]] },
  /* DRE-LEVE-01 — as duas faixas de filtro do DRE não andam ao trocar o modo, a comparação, o Δ, o "por fazenda", o rateio, as unidades e
     a atividade (os lugares são reservados); a grade é o conteúdo que muda (`data-desloca-livre` no cartão). */
  { nome: 'dre', url: 'tela=dre&barra=32&f_de=2026-01&f_ate=2026-09&safra=s1', tamanhos: [[1126, 579], [1366, 768]], estados: [
    /* DRE-PAINEL-01: "Detalhado" virou "O que mudou" (padrão) · "Tudo aberto"; os anos 2–5 no "Mais ▾" */
    ['tudo aberto', botao(/^Tudo aberto$/)], ['fechar tudo', botao(/^fechar tudo$/)], ['o que mudou', botao(/^O que mudou$/)],
    ['3 anos', async (p) => { await clicar('[data-testid="dre-mais"]')(p); await p.getByRole('button', { name: '3', exact: true }).first().click(); await p.keyboard.press('Escape'); await espera(p); }],
    /* a "Média 12 meses" fica desabilitada aqui (período de 9 meses, com o motivo no title): o cenário dela é o `dre-pec-media12` do cortes */
    ['meta', botao(/^Meta$/)],
    ['1 ano', async (p) => { await clicar('[data-testid="dre-mais"]')(p); await p.getByRole('button', { name: '1', exact: true }).first().click(); await p.keyboard.press('Escape'); await espera(p); }], ['Δ R$', async (p) => { await clicar('[data-testid="dre-mais"]')(p); await p.getByRole('menuitemcheckbox', { name: 'Δ R$' }).click(); await p.keyboard.press('Escape'); await espera(p); }],
    ['por fazenda', async (p) => { await clicar('[data-testid="dre-mais"]')(p); await p.getByRole('menuitemcheckbox', { name: /^Ver por fazenda/ }).click(); await p.keyboard.press('Escape'); await espera(p); }],
    ['R$/ha fora', botao(/^R\$\/ha$/)], ['resumido', botao(/^Resumido$/)], ['lavoura', botao(/^Lavoura$/)], ['pecuária', botao(/^Pecuária$/)]] },
  /* PROD-EVOLUCAO-01b — as setas do mês, o cenário e as abas do painel não deslocam a barra, os cards nem a tabela */
  { nome: 'evolucao-mes', url: 'tela=evolucao-mes&barra=32', tamanhos: [[1126, 579], [1366, 768]], estados: [
    ['mês anterior', clicar('[aria-label="mês anterior"]')], ['mês seguinte', clicar('[aria-label="mês seguinte"]')],
    ['meta', botao(/^Meta$/)], ['realizado', botao(/^Realizado$/)], ['pesos abre', botao(/^Conferir pesos/)], ['pesos fecha', clicar('[aria-label="Fechar o Conferir pesos"]')],
    /* EVOLUCAO-CATEGORIA-01: "Conferir pesos" é botão no cabeçalho e o painel abre POR CIMA (`data-painel-por-cima`); o botão de novo também fecha */
    ['pesos pelo botão', botao(/^Conferir pesos/)], ['fecha pelo botão', botao(/^Conferir pesos/)]] },
  { nome: 'plano-contas', url: 'tela=plano-contas', tamanhos: TAMANHOS_DO_P92, estados: [
    ['inativos ligado', clicar('[data-testid="mostrar-inativos"]')], ['inativos desligado', clicar('[data-testid="mostrar-inativos"]')],
    ['busca 4 contas', digitar('[data-testid="busca-plano"]', 'Outras Saídas')], ['busca 1 conta', digitar('[data-testid="busca-plano"]', 'Pagamento Estornado')],
    ['busca sem resultado', digitar('[data-testid="busca-plano"]', 'zzzz nada')], ['busca limpa', digitar('[data-testid="busca-plano"]', '')],
  ] },
  { nome: 'plano-contas-cliente', url: 'tela=plano-contas&perfil=cliente', tamanhos: TAMANHOS_DO_P92, estados: [
    ['inativos ligado', clicar('[data-testid="mostrar-inativos"]')], ['busca 1 conta', digitar('[data-testid="busca-plano"]', 'Pagamento Estornado')],
    ['busca limpa', digitar('[data-testid="busca-plano"]', '')],
  ] },
  /* FISCAL onda 1 (a) — Cadastros › Produtores: ir de aba em aba (as seis ficam no lugar) e de titular em titular não move a lista, o
     cabeçalho da ficha, as abas nem o rodapé (o miolo da aba é `data-desloca-livre`) */
  { nome: 'produtores', url: 'tela=produtores&barra=32', estados: [
    ['aba Fazendas', botao(/^Fazendas/)], ['aba Fiscal', botao(/^Fiscal( e Reforma)?$/)], ['aba Contas', botao(/^Contas/)],
    ['aba Contabilidade', botao(/^Contab(ilidade|\.)$/)],   // CONTADOR-CONTATOS-01: a 7ª aba
    ['aba Certificado', botao(/^Certif(icado( digital)?|\.)$/)], ['aba Grupo', botao(/^Grupo/)], ['aba Identificação', botao(/^Ident(ificação|\.)$/)],
    ['o terceiro', botao(/Terceiro Exemplo/)], ['a PJ', botao(/Agropecuária Exemplo/)], ['o inativo', botao(/Produtor Antigo Exemplo/)],
    ['de volta à produtora', botao(/Produtora Sintética/)],
  ] },
  /* REBANHO-ORGAO-01 F3 v3 — a "Declaração ao órgão": trocar de fazenda (pelo seletor com busca: uma com o comprovante lido, outra sem, a
     sem rebanho), trocar a etapa (maio encerrada · novembro) e soltar o PDF não movem o cabeçalho, a linha da etapa/fazenda, os passos, a
     faixa do arquivo, o quadro nem o lado direito (colunas em px, cards e faixas de altura fixa, o chip e o seletor com largura reservada) */
  { nome: 'declaracao-orgao', url: 'tela=declaracao-orgao', regiao: '[data-testid="declaracao-orgao"]', antes: (p) => espera(p, 1200), estados: (() => {
    const fazenda = (re) => async (p) => {
      await p.locator('[data-testid="seletor-fazenda"] button').first().click(); await espera(p, 300);
      await p.getByText(re).last().click(); await espera(p, 900);
    };
    return [
      ['a outra fazenda', fazenda(/^Fazenda Sintética Dois/)], ['soltar o comprovante', async (p) => {
        await p.locator('[data-testid="input-pdf-orgao"]').setInputFiles([{ name: 'saldo.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF saldo') }]);
        await espera(p, 1200); }],
      ['a sem rebanho', fazenda(/^Fazenda Sem Gado$/)],
      ['de volta à primeira', fazenda(/^Fazenda Sintética Um/)],
      ['etapa de maio (encerrada)', botao(/^maio$/)], ['etapa de novembro', botao(/^novembro$/)],
    ];
  })() },
  /* BOLETO D3d — a caixa por e-mail v2: trocar a aba (A resolver · Resolvidos · Ignorados), soltar arquivos, abrir a senha e clicar numa
     linha não movem a faixa das abas, a área de soltar, o cabeçalho nem o rodapé (o quadro da tabela é `data-desloca-livre`; os contadores
     das abas têm lugar reservado; o painel do arquivo ao lado tem largura fixa) */
  { nome: 'caixa-boletos', url: 'tela=caixa-boletos', regiao: '[data-testid="caixa-de-boletos"]', antes: (p) => espera(p, 900), estados: [
    ['aba Resolvidos', botao(/^Resolvidos/)], ['aba Ignorados', botao(/^Ignorados/)], ['aba A resolver', botao(/^A resolver/)],
    ['soltar os arquivos', async (p) => {
      const nomes = ['boleto-0031283.pdf', 'boleto_dez_G.pdf', 'Boleto_Unimed.pdf', 'nota-4410.xml'];
      await p.locator('[data-testid="input-da-caixa"]').setInputFiles(nomes.map((n) => ({ name: n, mimeType: n.endsWith('.xml') ? 'text/xml' : 'application/pdf', buffer: Buffer.from(`%PDF ${n}`) })));
      await espera(p, 900); }],
    ['abrir a senha', clicar('[data-testid="sugestao-de-senha"]')], ['aba Ignorados de novo', botao(/^Ignorados/)], ['aba A resolver de novo', botao(/^A resolver/)],
  ] },
  /* FOLHA-NA-CAIXA-01 — a prévia do recibo do contador: marcar/desmarcar o "Criar" e aprovar não movem a faixa do documento, o
     cabeçalho da tabela, a faixa do "sem recibo" nem o rodapé (o quadro da tabela é `data-desloca-livre`) */
  { nome: 'folha-da-caixa', url: 'tela=caixa-boletos', regiao: '[data-testid="folha-da-caixa"]',
    antes: async (p) => { await espera(p, 900); await clicar('[data-testid="acao-abrir_folha"]')(p); await espera(p, 800); }, estados: [
    ['marcar Criar', clicar('[data-testid="criar-2"]')], ['desmarcar Criar', clicar('[data-testid="criar-2"]')], ['marcar de novo', clicar('[data-testid="criar-2"]')],
    ['ver quem está sem recibo', clicar('[data-testid="ver-sem-recibo"]')], ['esconder', clicar('[data-testid="ver-sem-recibo"]')],
    ['aprovar', clicar('[data-testid="aprovar-folha"]')],
  ] },
  /* FOLHA-RESUMO-CONTADOR-01 — a prévia do resumo do contador: Prever, abrir o Desfazer e ver o que volta não movem a faixa do documento,
     o cabeçalho da tabela, a faixa da descrição nem o rodapé (o quadro da tabela é `data-desloca-livre`) */
  { nome: 'resumo-da-caixa', url: 'tela=caixa-boletos&caso=resumo_ok', regiao: '[data-testid="resumo-do-contador"]',
    antes: async (p) => {
      await espera(p, 900);
      await p.locator('[data-testid="input-da-caixa"]').setInputFiles([{ name: 'extrato.pdf', mimeType: 'application/pdf',
        buffer: Buffer.from('%PDF Extrato Mensal 13 ficticio com nome de arquivo comprido de exemplo.pdf') }]);
      await espera(p, 900); await clicar('[data-testid="acao-abrir_resumo"]')(p); await espera(p, 800);
    }, estados: [
    ['prever', clicar('[data-testid="prever-fgts"]')], ['abrir o desfazer', clicar('[data-testid="desfazer-resumo"]')],
    ['motivo + ver o que volta', async (p) => { await p.locator('[data-testid="motivo-desfazer-resumo"]').fill('o contador mandou de novo'); await clicar('[data-testid="prever-desfazer-resumo"]')(p); }],
  ] },
  /* BOLETO D3c — o endereço de boletos: trocar de modo (ver → trocar → prévia → cancelar → revogar) e de provedor não move o bloco do
     endereço, o da ação, as abas do passo a passo nem o rodapé (os blocos têm altura fixa; a lista dos passos é `data-desloca-livre`) */
  { nome: 'endereco-boletos', url: 'tela=caixa-boletos', regiao: '[data-testid="endereco-de-boletos"]',
    antes: clicar('[data-testid="abrir-endereco-de-boletos"]'), estados: [
    ['trocar', clicar('[data-testid="trocar-endereco"]')], ['prévia sem motivo', clicar('[data-testid="previa-do-endereco"]')],
    ['motivo + prévia', async (p) => { await p.locator('[data-testid="motivo-do-endereco"]').fill('o endereço foi divulgado'); await clicar('[data-testid="previa-do-endereco"]')(p); }],
    ['cancelar', botao(/^Cancelar$/)], ['revogar', clicar('[data-testid="revogar-endereco"]')],
    ['Hotmail / Outlook.com', botao(/^Hotmail/)], ['Microsoft 365', botao(/^Microsoft 365/)], ['Gmail', botao(/^Gmail$/)],
  ] },
  /* BPO-GUIA-01 (23/11) — Aprovar pagamentos (a forma da fila da Vera, `v=vera`): marcar itens (a barra "Aprovar N · R$ X" tem lugar fixo) e trocar
     de aba não movem o cabeçalho, as abas nem a barra; no guia "Como funciona", andar os 6 passos não move a lista dos passos, o título nem o
     rodapé (Voltar · Próximo) — no celular e no computador (o miolo do passo é o conteúdo que troca) */
  { nome: 'aprovar-pagamentos', url: 'tela=aprovar-pagamentos&v=vera', tamanhos: [[390, 844], [1280, 800], [1920, 1080]],
    antes: async (p) => { await p.locator('[data-testid="guia-aprovacao"]').waitFor({ timeout: 8000 }); await p.keyboard.press('Escape');
      await p.locator('[data-testid="guia-aprovacao"]').waitFor({ state: 'detached' }); await p.locator('[data-testid="aprovar-item"]').first().waitFor(); await espera(p, 500); },
    estados: [
      ['marca 1', async (p) => { await p.locator('[data-testid="aprovar-item"] button[role="checkbox"]').nth(0).click(); await espera(p, 300); }],
      ['marca 3', async (p) => { for (const n of [1, 2]) await p.locator('[data-testid="aprovar-item"] button[role="checkbox"]').nth(n).click(); await espera(p, 300); }],
      ['aba Aprovados', botao(/^Aprovados$/)], ['aba Recusados', botao(/^Recusados$/)], ['aba Alertas', botao(/^Alertas$/)], ['aba Fila', botao(/^Fila/)],
    ] },
  { nome: 'aprovar-guia', url: 'tela=aprovar-pagamentos&v=desligado', regiao: '[data-testid="guia-aprovacao"]', tamanhos: [[390, 844], [1280, 800], [1920, 1080]],
    antes: async (p) => { await p.locator('[data-testid="guia-passo-1"]').waitFor({ timeout: 8000 }); await espera(p, 400); },
    estados: [2, 3, 4, 5, 6].map((n) => [`passo ${n}`, async (p) => { await p.click('[data-testid="guia-avancar"]');
      await p.locator(`[data-testid="guia-passo-${n}"]`).waitFor(); await espera(p, 300); }]) },
  /* LANC-PATRIMONIO-VINCULO-01 — o minimodal do "Patrimônio": trocar a aba, escolher o bem e buscar não move as abas, a prévia nem o rodapé
     (a lista e o formulário são `data-desloca-livre`, a prévia e o motivo têm lugar fixo) */
  { nome: 'patrimonio-lancamento', url: 'tela=patrimonio-lancamento&caso=sem_bem&aba=ligar', regiao: '[data-testid="patrimonio-do-lancamento-dialog"]', estados: [
    ['escolher o bem', clicar('[data-testid="bem-para-ligar"]')], ['aba Criar o bem', botao(/^Criar o bem$/)], ['aba Ligar a um bem', botao(/^Ligar a um bem$/)],
  ] },
  /* FOLHA-01 · PR B (telas) — Financeiro › Folha de pagamento: trocar o filtro, buscar 1/0, abrir e fechar a ficha, trocar a aba da ficha e
     as abas da tela não movem o cabeçalho, os filtros, a ficha (340px sempre) nem o rodapé; no Histórico, o tipo e o período; nas Pendências, o
     tipo; no modal do cadastro, ir de aba em aba (o Salvar fica no lugar, invisível fora do Cadastro) */
  ...['nj', 'vera'].map((v) => ({ nome: `folha-${v}`, url: `tela=folha&v=${v}&barra=32`, estados: [
    ['Desligados', clicar('[data-testid="folha-filtros"] button:has-text("Desligados")')], ['A confirmar', clicar('[data-testid="folha-filtros"] button:has-text("A confirmar")')],
    ['Todos', clicar('[data-testid="folha-filtros"] button:has-text("Todos")')],
    ['busca 1', digitar('[data-testid="folha-busca"]', 'Antônio Exemplo Prado')], ['abre a ficha', clicar('[data-testid="folha-linha"]')],
    ['ficha Documentos', clicar('[data-testid="folha-ficha"] button:has-text("Documentos")')], ['ficha Cadastro', clicar('[data-testid="folha-ficha"] button:has-text("Cadastro")')],
    ['busca 0', digitar('[data-testid="folha-busca"]', 'zzzz nada')], ['busca limpa', digitar('[data-testid="folha-busca"]', '')],
    ['fecha a ficha', clicar('[aria-label="Fechar a ficha"]')], ['Ativos', clicar('[data-testid="folha-filtros"] button:has-text("Ativos")')],
  ] })),
  /* a troca de aba muda o CONTEÚDO por desenho; o que não se desloca é a barra das abas (e o cabeçalho dela) */
  { nome: 'folha-abas', url: 'tela=folha&v=nj&barra=32&func=f00', regiao: '[role="tablist"]', estados: [
    ['aba Histórico', async (p) => { await p.getByRole('tab', { name: /^Histórico/ }).click(); await espera(p, 700); }],
    ['aba Pendências', async (p) => { await p.getByRole('tab', { name: /^Pendências/ }).click(); await espera(p, 700); }],
    ['aba Folha do mês', async (p) => { await p.getByRole('tab', { name: /^Folha do mês/ }).click(); await espera(p, 500); }],
    ['aba Férias', async (p) => { await p.getByRole('tab', { name: /^Férias/ }).click(); await espera(p, 500); }],
    ['aba Funcionários', async (p) => { await p.getByRole('tab', { name: /^Funcionários/ }).click(); await espera(p, 700); }],
  ] },
  ...['nj', 'vera'].map((v) => ({ nome: `folha-${v}-historico`, url: `tela=folha&v=${v}&barra=32&aba=historico&func=f00`, estados: [
    ...['Salário', '13º', 'Férias', 'Rescisão', 'Benefícios', 'Tudo'].map((t) => [`tipo ${t}`, clicar(`[data-testid="folha-historico-faixa"] button:has-text("${t}")`)]),
    /* no modo ano-mês o ano é uma caixa de seleção (não há botão "2025"): o recorte é um MÊS da fita */
    ['período março', clicar('[data-testid="folha-historico-faixa"] [data-testid="seletor-periodo-meses"] > button:nth-child(3)')],
    ['todo o período', clicar('[data-testid="folha-historico-todo"]')],
  ] })),
  /* FOLHA-TELAS-03: a faixa da Folha do mês não se desloca ao trocar o tipo nem o mês (os 4 documentos, o arrastar e o Confirmar têm lugar fixo) */
  ...['nj', 'vera'].map((v) => ({ nome: `folha-${v}-mes`, url: `tela=folha&v=${v}&barra=32&aba=mes`, regiao: '[data-testid="folha-mes-faixa"]', estados: [
    ...['13º · 1ª parcela', '13º · 2ª parcela', 'Mensal'].map((t) => [`tipo ${t}`, clicar(`[data-testid="folha-mes-faixa"] button:has-text("${t}")`)]),
    ['mês março', clicar('[data-testid="folha-mes-faixa"] [data-testid="seletor-periodo-meses"] > button:nth-child(3)')],
  ] })),
  /* a prévia do Confirmar abre na 3ª linha (26px fixos): a faixa não cresce nem empurra a tabela */
  { nome: 'folha-vera-mes-confirmar', url: 'tela=folha&v=vera&barra=32&aba=mes&mes=confere', regiao: '[data-testid="folha-mes-faixa"]', estados: [
    ['prévia do Confirmar', clicar('[data-testid="folha-mes-confirmar"]')],
  ] },
  ...['nj', 'vera'].map((v) => ({ nome: `folha-${v}-pendencias`, url: `tela=folha&v=${v}&barra=32&aba=pendencias`, estados: [
    ...['Sem cadastro', 'Rescisão a conferir', 'Sugestão (descrição)', 'Sem recibo', 'Documento vence', 'Todas'].map((t) => [t, clicar(`[data-testid="folha-pendencias-filtros"] button:has-text("${t}")`)]),
  ] })),
  { nome: 'folha-funcionario', url: 'tela=folha&v=nj&barra=32', regiao: '[role="dialog"]',
    antes: async (p) => {
      await p.locator('[data-testid="folha-filtros"] button:has-text("Todos")').click(); await espera(p, 300);
      await p.locator('[data-testid="folha-busca"]').fill('Antônio Exemplo Prado'); await espera(p, 400);
      await p.locator('[data-testid="folha-linha"]').first().click(); await espera(p, 500);
      await p.locator('[data-testid="folha-ficha-editar"]').click(); await p.locator('[data-testid="funcionario-dialog"]').waitFor(); await espera(p, 700);
    },
    estados: ['Salário e atuação', 'Situação', 'Cadastro'].map((a) => [`aba ${a}`, async (p) => {
      await p.locator('[data-testid="funcionario-dialog"] button', { hasText: new RegExp(`^${a}`) }).first().click(); await espera(p, 500); }]) },
  /* PATR-01 PR B — Cadastros › Patrimônio: trocar a aba da tela, o chip e a busca (1/0 bens) não move os cartões, os filtros, o cabeçalho
     nem o rodapé; no modal do bem, ir de aba em aba (as seis ficam no lugar; a apagada não se clica) não move nada — o trator, a
     pastagem e o bem NOVO (Dados ↔ Lançamentos, a terra num passo) */
  { nome: 'patrimonio', url: 'tela=patrimonio&barra=32', estados: [
    ['aba Investimentos sem bem', botao(/^Investimentos sem bem/)], ['aba Depreciação', botao(/^Depreciação mês a mês$/)], ['aba Bens', botao(/^Bens$/)],
    ['chip Máquinas', botao(/^Máquinas$/)], ['chip Todos', botao(/^Todos$/)],
    ['categoria pelo Mais', async (p) => { const m = p.locator('[data-testid="patrimonio-chips-mais"]'); if (!(await m.count())) return;
      await m.click(); await espera(p, 300); await p.getByRole('menuitem', { name: /Terra/ }).click(); await espera(p); }],
    ['chip Todos de novo', botao(/^Todos$/)],
    ['busca 1 bem', digitar('[data-testid="patrimonio-busca"]', 'Valtra')], ['busca sem resultado', digitar('[data-testid="patrimonio-busca"]', 'zzzz nada')],
    ['busca limpa', digitar('[data-testid="patrimonio-busca"]', '')],
  ] },
  /* PATR-01c: na aba Depreciação do trator, trocar Mudança de estimativa ↔ Corrigir cadastro não move nada fora do miolo */
  { nome: 'patrimonio-bem-trator-depreciacao', url: 'tela=patrimonio&barra=32', regiao: '[role="dialog"]',
    antes: async (p) => {
      await p.locator('[data-testid="patrimonio-linha"]', { hasText: 'Trator Valtra' }).first().click();
      await p.locator('[data-testid="bem-dialog"]').waitFor(); await espera(p, 700);
      await p.locator('[data-testid="bem-dialog"] button', { hasText: /^Depreciação/ }).first().click(); await espera(p, 600);
    },
    estados: [['Corrigir cadastro', async (p) => { await p.locator('[data-testid="bem-dep-mudar"] button', { hasText: /^Corrigir cadastro$/ }).first().click(); await espera(p, 300); }],
      ['Mudança de estimativa', async (p) => { await p.locator('[data-testid="bem-dep-mudar"] button', { hasText: /^Mudança de estimativa$/ }).first().click(); await espera(p, 300); }]] },
  ...[['trator', 'Trator Valtra', ['Lançamentos', 'Depreciação', 'Valor de mercado', 'Documentos', 'Dados']],
      ['pastagem', 'Reforma de pastagem', ['Lançamentos', 'Pastos', 'Depreciação', 'Documentos', 'Dados']],
      ['novo', null, ['Lançamentos', 'Dados']],
      /* B2: o veículo (Placa/Renavam à vista) e a máquina com a identificação antiga — as mesmas abas, nada se move */
      ['veiculo', 'Caminhonete Hilux', ['Lançamentos', 'Depreciação', 'Dados']], ['antiga', 'Grade aradora', ['Lançamentos', 'Dados']]].map(([n, bem, abas]) => ({
    nome: `patrimonio-bem-${n}`, url: 'tela=patrimonio&barra=32', regiao: '[role="dialog"]',
    antes: async (p) => {
      if (bem) await p.locator('[data-testid="patrimonio-linha"]', { hasText: bem }).first().click(); else await p.locator('[data-testid="patrimonio-novo"]').click();
      await p.locator('[data-testid="bem-dialog"]').waitFor(); await espera(p, 700);
    },
    estados: abas.map((a) => [`aba ${a}`, async (p) => { await p.locator('[data-testid="bem-dialog"] button', { hasText: new RegExp(`^${a}`) }).first().click(); await espera(p, 600); }]),
  })),
  /* MAPA-REBANHO-02 — o Mapa do rebanho: abrir e fechar o modal do pasto pelo nome não move o cabeçalho, as faixas presas nem as colunas */
  { nome: 'mapa-pastos', url: 'tela=mapa-pastos', tamanhos: [[1240, 700], [1024, 600], [919, 519]],
    antes: async (p) => { await p.locator('[data-testid="programa-do-pasto"]').first().waitFor(); await espera(p, 800); },
    estados: [['abrir A-01', async (p) => { await p.locator('[data-testid="abrir-pasto"]').first().click(); await espera(p, 900); }],
      ['fechar', async (p) => { await p.keyboard.press('Escape'); await espera(p, 600); }]] },
  /* FECH-TOPO-COMPACTO-01 → FECH-TOPO-02 — o topo do Fechamento (`v=topo`, todos os botões): trocar de mês e abrir/fechar o Ajustar não
     movem os meses (com o ano à esquerda), os botões em 2 colunas à direita da tabela, o aviso, o "Fechar Mês" nem a tabela de conferência */
  /* UI-ATUALIZANDO-01 fatia 1 — carregando (o pedido segurado por `&lendo=`, o véu da marca na área) → carregado: nada se desloca */
  { nome: 'carregando-lancamentos', url: 'tela=financeiro&lendo=fn_fin_v2_lista_pagina', tamanhos: [[1126, 579], [1366, 768]],
    antes: async (p) => { await p.locator('[data-testid="veu-lancamentos"]').waitFor(); },
    estados: [['carregado', { url: 'tela=financeiro' }]] },
  { nome: 'carregando-dre', url: 'tela=dre&barra=32&f_de=2026-01&f_ate=2026-09&safra=s1&lendo=fn_dre_pecuaria', tamanhos: [[1126, 579], [1366, 768]],
    antes: async (p) => { await p.locator('[data-testid="veu-dre-pec"]').waitFor(); },
    estados: [['carregado', { url: 'tela=dre&barra=32&f_de=2026-01&f_ate=2026-09&safra=s1' }]] },
  { nome: 'carregando-fechamento', url: 'tela=fechamento-grupo&v=topo&barra=32&lendo=fechamento_pastos', tamanhos: [[1240, 700], [1024, 600]],
    antes: async (p) => { await p.locator('[data-testid="veu-fechamento"]').waitFor(); },
    estados: [['carregado', { url: 'tela=fechamento-grupo&v=topo&barra=32' }]] },
  { nome: 'fechamento-topo', url: 'tela=fechamento-grupo&v=topo&barra=32', tamanhos: [[1240, 700], [1024, 600], [919, 519]],
    regiao: '.sticky.top-0', antes: async (p) => { await p.locator('[data-testid="botoes-do-topo"]').waitFor(); await espera(p, 900); },
    estados: [['mês Set', botao(/^Set/)], ['mês Out', botao(/^Out/)],
      ['abrir Ajustar', botao(/^Ajustar$/)], ['fechar Ajustar', async (p) => { await p.keyboard.press('Escape'); await espera(p, 500); }]] },
  /* MAPA-LOTES-01 (C2) — trocar Cards ↔ Mapa e trocar de mês na vista Mapa não movem os meses nem os botões do topo; a grade some e o
     mapa entra no MESMO lugar. FECH-TOPO-02: o seletor mora na linha de 24px acima da grade e do mapa (`fechamento-mapa-linha`: o MESMO
     lugar nas duas vistas). "Mapa" agora casa dois botões (o do topo, que vai ao Mapa de pastos, e o do seletor): a vista se troca pelo
     seletor. */
  { nome: 'fechamento-mapa', url: 'tela=fechamento-grupo&v=topo&barra=32', tamanhos: [[1240, 700], [1024, 600], [919, 519]],
    regiao: '.sticky.top-0', antes: async (p) => { await p.locator('[data-testid="botoes-do-topo"]').waitFor(); await espera(p, 900); },
    estados: [['vista Mapa', clicarNoSeletor('Mapa')], ['mês Set', botao(/^Set/)], ['mês Out', botao(/^Out/)], ['vista Cards', clicarNoSeletor('Cards')]] },
  { nome: 'fechamento-mapa-linha', url: 'tela=fechamento-grupo&v=topo&barra=32', tamanhos: [[1240, 700], [1024, 600], [919, 519]],
    regiao: '[data-testid="linha-da-vista"]', antes: async (p) => { await p.locator('[data-testid="linha-da-vista"]').waitFor(); await espera(p, 900); },
    estados: [['vista Mapa', clicarNoSeletor('Mapa')], ['vista Cards', clicarNoSeletor('Cards')]] },
  /* REVALIDAR-BG-SET26 — Valor do Rebanho (SINTÉTICO): trocar entre o mês validado (jul), o da cadeia quebrada (ago), o invalidado e
     aberto (set) e o sem snapshot (out) não move a régua, a tabela nem os gráficos — o aviso do snapshot é estado da faixa de 22px */
  { nome: 'valor-rebanho-snapshot', url: 'tela=valor-rebanho&barra=32',
    antes: async (p) => { await p.locator('[data-testid="faixa-snapshot"]').waitFor(); await espera(p, 600); },
    estados: [['jul validado', botao(/^Jul$/)], ['ago cadeia quebrada', botao(/^⚠?Ago$/)], ['set invalidado', botao(/^⚠?Set$/)], ['out sem snapshot', botao(/^Out$/)]] },
  /* FECH-DOCS-02 — o topo do "Documentos do mês" é preso: trocar de mês (25 → 0 → 3 → 25 documentos) não move o título, as setas, o mês
     nem a área de soltar (só o rodapé desce ou sobe com a lista, de propósito: D1b a) */
  { nome: 'documentos-do-mes-topo', url: 'tela=documentos-do-mes&n=25', tamanhos: [[1240, 700], [1024, 600], [919, 519]],
    regiao: '[data-testid="titulo-documentos-do-mes"], [data-testid="area-documento-do-mes"]',
    antes: async (p) => { await p.locator('[data-testid="documentos-do-mes"]').waitFor(); await espera(p, 900); },
    estados: [['nov (0)', clicar('[data-testid="mes-seguinte"]')], ['out (25)', clicar('[data-testid="mes-anterior"]')],
      ['set (3)', clicar('[data-testid="mes-anterior"]')], ['out de novo', clicar('[data-testid="mes-seguinte"]')]] },
  /* FECH-ROTACAO-01 fatia 3 — no quadro "Onde o lote esteve" do P10A: parte do grupo, marcar um piquete, voltar ao grupo inteiro e pôr um
     pasto em "também esteve em" não movem o botão, os títulos dos blocos nem o rodapé do modal */
  { nome: 'fechamento-grupo-lote', url: 'tela=fechamento-grupo&barra=32', regiao: '[data-testid="lote-quadro"]',
    antes: async (p) => {
      await p.locator('[data-testid="grupo-no-fechamento"]').waitFor(); await espera(p, 600);
      await p.locator('button', { hasText: /^P10A/ }).first().click(); await p.locator('[data-testid="modal-do-pasto"]').waitFor(); await espera(p, 700);
      await p.locator('[data-testid="lote-onde"]').click(); await p.locator('[data-testid="lote-quadro"]').waitFor(); await espera(p, 400);
    },
    estados: [
      ['parte do grupo', clicar('[data-testid="lote-grupo-parte"]')],
      ['marcar o P10B', async (p) => { await p.locator('[data-testid="lote-membro"]').nth(1).click(); await espera(p); }],
      ['grupo inteiro', clicar('[data-testid="lote-grupo-inteiro"]')],
      ['também esteve em', async (p) => { await p.locator('[data-testid="lote-quadro"] button', { hasText: /^Adicionar pasto/ }).click(); await espera(p, 200);
        await p.getByPlaceholder('Buscar pasto').fill('P11'); await espera(p, 200); await p.keyboard.press('Enter'); await espera(p); }],
    ] },
  /* FECH-PASTO-UNIDADE-01 F2 — o modal do P7 por piquetes (`&v=piquetes7`): trocar de aba (7B, Total, 7D, 7A) não move a linha das abas, a
     grade, o cabeçalho nem o rodapé; no P5 (card vazio), Pasto inteiro ↔ Por piquetes também não (a linha tem a mesma altura nos dois modos) */
  { nome: 'fechamento-grupo-modal-piquetes', url: 'tela=fechamento-grupo&v=piquetes7&barra=32', regiao: '[data-testid="modal-do-pasto"]',
    tamanhos: [[1240, 800], [1126, 579], [948, 593]],
    antes: async (p) => {
      await p.locator('[data-testid="grupo-no-fechamento"]').waitFor(); await espera(p, 600);
      await p.locator('button', { hasText: /^P7/ }).first().click(); await p.locator('[data-testid="abas-dos-piquetes"]').waitFor(); await espera(p, 700);
    },
    estados: ['7B', 'Total', '7D', '7A'].map((aba) => [`aba ${aba}`, async (p) => {
      await p.locator('[data-testid="abas-dos-piquetes"] button', { hasText: new RegExp(`^${aba}$`) }).click(); await espera(p); }]) },
  { nome: 'fechamento-grupo-modal-piquetes-modo', url: 'tela=fechamento-grupo&v=piquetes7&barra=32', regiao: '[data-testid="modal-do-pasto"]',
    tamanhos: [[1240, 800], [1126, 579], [948, 593]],
    antes: async (p) => {
      await p.locator('[data-testid="grupo-no-fechamento"]').waitFor(); await espera(p, 600);
      await p.locator('button', { hasText: /^P5/ }).first().click(); await p.locator('[data-testid="abas-dos-piquetes"]').waitFor(); await espera(p, 700);
    },
    estados: [['Por piquetes', 'Por piquetes'], ['aba P5-B', 'P5-B'], ['Total', 'Total'], ['Pasto inteiro', 'Pasto inteiro']].map(([n, b]) => [n, async (p) => {
      await p.locator('[data-testid="abas-dos-piquetes"] button', { hasText: new RegExp(`^${b}$`) }).click(); await espera(p); }]) },
  /* LOTES-03 F1 — Produção › Lotes (`tela=lotes`, SINTÉTICO): na lista, trocar a atividade, Ativos/Encerrados e buscar não movem a barra,
     os filtros nem o "+ Novo lote"; no assistente, andar pelos 5 passos (e abrir o "Cadastrar nova") não move o trilho, o código nem os
     botões do rodapé; na ficha, trocar Resumo/Histórico não move o cabeçalho nem as ações */
  { nome: 'lotes-lista-filtros', url: 'tela=lotes&barra=32', tamanhos: TAMANHOS_DO_LOTES,
    antes: async (p) => { await p.locator('[data-testid="tabela-lotes"]').waitFor(); await espera(p, 600); }, estados: [
      ['atividade Recria', botao(/^Recria$/)], ['atividade Todas', botao(/^Todas$/)], ['Encerrados', botao(/^Encerrados$/)], ['Ativos', botao(/^Ativos$/)],
      ['busca sem achado', digitar('[data-testid="lotes-busca"]', 'nenhum lote com este nome')], ['busca DF', digitar('[data-testid="lotes-busca"]', 'DF')],
    ] },
  { nome: 'lotes-assistente-passos', url: 'tela=lotes&barra=32', tamanhos: TAMANHOS_DO_LOTES, regiao: '[data-testid="assistente-do-lote"]',
    antes: async (p) => { await p.locator('[data-testid="tabela-lotes"]').waitFor(); await espera(p, 600);
      /* LOTE-PADRAO-V3 — o assistente de antes abre pela ficha de um lote de antes (o "+ Novo lote" é o v3) */
      await p.locator('[data-testid="linha-lote"]', { hasText: 'REC-DF-NE-05' }).first().click(); await p.locator('[data-testid="ficha-do-lote"]').waitFor(); await espera(p, 500);
      await p.locator('[data-testid="ficha-editar-identidade"]').click(); await p.locator('[data-testid="assistente-do-lote"]:not([data-versao])').waitFor(); await espera(p, 500); },
    estados: [
      ['escolher REC', async (p) => { await p.locator('[data-testid="assistente-cartao"]', { hasText: /^REC/ }).first().click(); await espera(p); }],
      /* a atividade é lista fixa (Chat 12/11 14:05): o "Cadastrar nova" abre no passo 2 (categoria) */
      ['passo 2', clicar('[data-testid="assistente-avancar"]')],
      ['Cadastrar nova', clicar('[data-testid="assistente-cadastrar-nova"]')], ['cancelar o formulário', clicar('[data-testid="assistente-form-cancelar"]')],
      ['escolher DF', async (p) => { await p.locator('[data-testid="assistente-cartao"]', { hasText: /^DF/ }).first().click(); await espera(p); }],
      /* LOTE-ETAPAS-01 — programa e sistema (recria), raça, nome com apelido e anotação */
      ['passo 3', clicar('[data-testid="assistente-avancar"]')],
      ['programa', async (p) => { await p.locator('[data-testid="assistente-opcoes-programa"] button', { hasText: 'Superprecoce' }).first().click(); await espera(p); }],
      ['sistema', async (p) => { await p.locator('[data-testid="assistente-opcoes-sistema"] button', { hasText: 'Confinamento' }).first().click(); await espera(p); }],
      ['passo 4', clicar('[data-testid="assistente-avancar"]')],
      ['escolher NE', async (p) => { await p.locator('[data-testid="assistente-cartao"]', { hasText: /^NE/ }).first().click(); await espera(p); }],
      ['passo 5', clicar('[data-testid="assistente-avancar"]')],
      ['apelido', async (p) => { await p.locator('[data-testid="assistente-nome-campeiro"]').fill('Retiro de baixo'); await espera(p); }],
      ['anotação', async (p) => { await p.locator('[data-testid="assistente-anotacao"]').fill('veio da 3M, brinco amarelo'); await espera(p); }],
      ['voltar', clicar('[data-testid="assistente-voltar"]')],
    ] },
  /* FAZENDA-CADASTRO-01 · F1b — o cadastro sem modo Editar: digitar acende Salvar/Cancelar no LUGAR deles (a frase ao lado tem largura
     reservada), Cancelar volta, marcar a matrícula como conferida e trocar a situação não movem os blocos nem o topo */
  /* LIMPEZA-TELAS-01 C5 (Gabriel 16/11) — trocar Cadastro ↔ Pastos ↔ Rebanho inicial não move o cabeçalho nem as abas (a barra dos Pastos
     entra pelo portal numa faixa de altura fixa, `data-desloca-livre`), e o miolo das 3 abas começa na MESMA régua (esquerda e topo) */
  { nome: 'fazenda-abas', url: 'tela=fazendas&f=cadastro', tamanhos: [[918, 516], [1126, 579], [1366, 768]], regiao: 'div.sticky',
    antes: noTopo(async (p) => { await p.locator('[data-testid="cadastro-tres-medidas"]').waitFor(); await espera(p, 600); }),
    estados: (() => {
      const regua = async (p) => p.locator('[data-aba-miolo]').first().evaluate((e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.left)},${Math.round(r.top + window.scrollY)}`; });
      let daCadastro = null;
      const aba = (k) => noTopo(async (p) => {
        await clicar(`[data-testid="cadastro-aba-${k}"]`)(p); await espera(p, 500);
        const r = await regua(p);
        if (k === 'resumo') daCadastro = r; else if (daCadastro && r !== daCadastro) throw new Error(`o miolo da aba ${k} começa em ${r}; o do Resumo em ${daCadastro}`);
      });
      /* UI-PADRAO-01 piloto — as 6 abas da ficha: trocar não move o cabeçalho nem as abas, e todo miolo começa na mesma régua */
      return [['Resumo', aba('resumo')], ['Identificação', aba('identificacao')], ['Áreas e uso', aba('areas')], ['Pastos', aba('pastos')],
        ['Rebanho inicial', aba('rebanho')], ['Localização', aba('localizacao')], ['Resumo de volta', aba('resumo')]];
    })() },
  { nome: 'fazenda-cadastro-salvar', url: 'tela=fazendas&f=cadastro', tamanhos: [[1126, 579], [1366, 768]], regiao: '#root',
    antes: noTopo(async (p) => { await p.locator('[data-testid="cadastro-tres-medidas"]').waitFor(); await clicar('[data-testid="cadastro-aba-identificacao"]')(p);
      await p.locator('[data-testid="cadastro-ccir"]').waitFor(); await espera(p, 600); }),
    estados: (() => {
      /* a página do cadastro rola (é mais alta que a janela): o foco no campo rola até ele — mede-se o LUGAR das coisas, com a rolagem no topo */
      const digitar = (sel, t) => noTopo(async (p) => { await p.locator(sel).fill(t); await espera(p); });
      return [
        ['CCIR digitado', digitar('[data-testid="cadastro-ccir"]', '950.123.456.789-0')], ['Cancelar', noTopo(clicar('[data-testid="cadastro-cancelar"]'))],
        ['nome vazio', digitar('[data-testid="cadastro-nome"]', '')], ['Salvar com erro', noTopo(clicar('[data-testid="cadastro-salvar"]'))],
        ['nome de volta', digitar('[data-testid="cadastro-nome"]', 'Santa Clara')],
      ];
    })() },
  /* LOTE-PADRAO-V3 · L2 — o assistente v3: andar pelos passos, trocar parida/solteira, prenha/vazia, pôr e tirar carimbo e marcador não
     move o trilho, o código nem os botões do rodapé (o que não vale fica apagado no lugar dele) */
  { nome: 'lotes-assistente-v3-passos', url: 'tela=lotes&barra=32', tamanhos: TAMANHOS_DO_LOTES, regiao: '[data-testid="assistente-do-lote"]',
    antes: async (p) => { await p.locator('[data-testid="tabela-lotes"]').waitFor(); await espera(p, 600);
      await p.locator('[data-testid="lotes-novo"]').click(); await p.locator('[data-testid="assistente-do-lote"][data-versao="v3"]').waitFor(); await espera(p, 500); },
    estados: (() => {
      const op = (testid, texto) => async (p) => { await p.locator(`[data-testid="${testid}"] button`, { hasText: texto }).first().click(); await espera(p); };
      const av = clicar('[data-testid="assistente-avancar"]');
      const digitarEnter = (sel, t) => async (p) => { await p.locator(sel).fill(t); await p.locator(sel).press('Enter'); await espera(p); };
      return [
        ['Cria', op('assistente-atividades', 'Cria')], ['passo 2', av], ['Vacas', op('assistente-categorias', 'Vacas')], ['passo 3', av],
        ['Nelore', op('assistente-racas', 'Nelore')], ['composição Angus', op('assistente-composicao', 'Angus')], ['passo 4', av],
        ['parida', op('assistente-cria-ao-pe', 'Parida')], ['carimbo 7.1', digitarEnter('[data-testid="assistente-carimbo"]', '7.1')],
        ['carimbo 8.1', digitarEnter('[data-testid="assistente-carimbo"]', '8.1')], ['prenha', op('assistente-prenhez', 'Prenha')],
        ['vazia', op('assistente-prenhez', 'Vazia')], ['solteira', op('assistente-cria-ao-pe', 'Solteira')], ['parida de novo', op('assistente-cria-ao-pe', 'Parida')],
        ['passo 5', av], ['passo 6', av], ['reprodução', op('assistente-programa', 'Reprodução')], ['passo 7', av], ['passo 8', av],
        ['marcador', digitarEnter('[data-testid="assistente-marcador"]', 'Gêmeos')], ['voltar', clicar('[data-testid="assistente-voltar"]')],
      ];
    })() },
  /* LOTES-05 + LOTE-ETAPAS-01 — a raça da parida: o carimbo (digitado, ressinc., errado, vazio = "Falta o carimbo dos mamotes" no rodapé)
     e a genética dos mamotes não mexem em nada */
  { nome: 'lotes-assistente-carimbo', url: 'tela=lotes&barra=32', tamanhos: TAMANHOS_DO_LOTES, regiao: '[data-testid="assistente-do-lote"]',
    antes: async (p) => { await p.locator('[data-testid="tabela-lotes"]').waitFor(); await espera(p, 600);
      await p.locator('[data-testid="linha-lote"]', { hasText: 'REC-DF-NE-05' }).first().click(); await p.locator('[data-testid="ficha-do-lote"]').waitFor(); await espera(p, 500);
      await p.locator('[data-testid="ficha-editar-identidade"]').click(); await p.locator('[data-testid="assistente-do-lote"]:not([data-versao])').waitFor(); await espera(p, 500);
      for (const re of [/^CRI/, /^PP/]) { await p.locator('[data-testid="assistente-cartao"]', { hasText: re }).first().click(); await espera(p);
        await p.locator('[data-testid="assistente-avancar"]').click(); await espera(p, 450); }
      await p.locator('[data-testid="assistente-situacao-cria"] button', { hasText: 'Parida com bezerro' }).first().click(); await espera(p);
      await p.locator('[data-testid="assistente-avancar"]').click(); await espera(p, 450);
      await p.locator('[data-testid="assistente-cartao"]', { hasText: /^NE/ }).first().click(); await p.locator('[data-testid="assistente-mamotes"]').waitFor(); },
    estados: [
      ['carimbo 7.1', async (p) => { await p.locator('[data-testid="assistente-carimbo"]').fill('7.1'); await espera(p); }],
      ['carimbo 7R', async (p) => { await p.locator('[data-testid="assistente-carimbo"]').fill('7R'); await espera(p); }],
      ['carimbo errado', async (p) => { await p.locator('[data-testid="assistente-carimbo"]').fill('7X'); await espera(p); }],
      ['sem carimbo', async (p) => { await p.locator('[data-testid="assistente-carimbo"]').fill(''); await espera(p); }],
      ['sexo misto', async (p) => { await p.locator('[data-testid="assistente-mamotes-sexo"] button', { hasText: 'Misto' }).first().click(); await espera(p); }],
      ['cruzamento', async (p) => { await p.locator('[data-testid="assistente-mamotes-cruzamento"] button', { hasText: 'F1 Angus' }).first().click(); await espera(p); }],
    ] },
  /* LOTES-05 — "Usar o lote" ↔ "Voltar o texto" no cabeçalho do modal: a linha do caderno não muda de altura nem empurra os campos */
  { nome: 'fechamento-caderno-usar-o-lote', url: 'tela=fechamento-grupo&v=lotes&barra=32', regiao: '[data-testid="modal-do-pasto"]', tamanhos: TAMANHOS_DO_LOTES,
    antes: async (p) => { await p.locator('button', { hasText: /^P10A/ }).first().waitFor(); await espera(p, 600);
      await p.locator('button', { hasText: /^P10A/ }).first().click(); await p.locator('[data-testid="modal-do-pasto"]').waitFor(); await espera(p, 700); },
    estados: [
      ['usar o lote', clicar('[data-testid="caderno-usar-o-lote"]')],
      ['voltar o texto', clicar('[data-testid="caderno-voltar-texto"]')],
    ] },
  { nome: 'lotes-ficha-abas', url: 'tela=lotes&barra=32', tamanhos: TAMANHOS_DO_LOTES, regiao: '[data-testid="ficha-do-lote"]',
    antes: async (p) => { await p.locator('[data-testid="tabela-lotes"]').waitFor(); await espera(p, 600);
      await p.locator('[data-testid="linha-lote"]', { hasText: 'REC-DF-NE-05' }).first().click(); await p.locator('[data-testid="ficha-do-lote"]').waitFor(); await espera(p, 600); },
    estados: [
      ['Histórico', async (p) => { await p.locator('[data-testid="ficha-do-lote"]').getByRole('button', { name: /^Histórico$/ }).click(); await espera(p, 600); }],
      ['Resumo', async (p) => { await p.locator('[data-testid="ficha-do-lote"]').getByRole('button', { name: /^Resumo$/ }).click(); await espera(p); }],
    ] },
  /* FECH-ROTACAO-01 fatia 2 — Cadastros › Pastos (`tela=pastos`, SINTÉTICO): trocar o modo (Grupos, Áreas, Lista; a ordem de campo — o "Ordem manual" saiu no S2) e
     ligar os inativos não move a barra; no modal do grupo, tirar e pôr pasto, a prévia que troca e a desativação (com a frase que
     quebra a linha) não movem o nome, o seletor, os títulos nem o rodapé */
  { nome: 'pastos', url: 'tela=pastos&barra=32', antes: async (p) => { await p.locator('[data-testid="pastos-modo-grupos"]').waitFor(); await espera(p, 600); }, estados: [
    ['modo Grupos', clicar('[data-testid="pastos-modo-grupos"]')], ['modo Áreas', clicar('[data-testid="pastos-modo-areas"]')],
    ['inativos', async (p) => { await p.getByText('Inativos', { exact: true }).click(); await espera(p); }],
    ['modo Lista', clicar('[data-testid="pastos-modo-lista"]')], ['ordem de campo', clicar('[data-testid="ordem-de-campo"]')],
  ] },
  /* PASTO-FICHA-01 PR B — na LISTA, abrir/fechar os piquetes, ordenar por outra coluna e buscar não movem o cabeçalho, o rodapé preso nem
     a largura das colunas (a do Pasto é a do maior nome da FAZENDA, não a das linhas à vista) */
  /* PASTO-FICHA-01 PR B — na FICHA, trocar de aba e abrir a prévia não movem o cabeçalho, a faixa, as abas nem o rodapé (tamanho fixo) */
  { nome: 'pastos-ficha', url: 'tela=pastos&barra=32', regiao: '[data-testid="ficha-do-pasto"]',
    antes: async (p) => { await p.locator('[data-testid="editar-pasto"]').first().click(); await p.locator('[data-testid="ficha-do-pasto"]').waitFor(); await espera(p, 800); },
    estados: [
      ...['infra', 'avaliacoes', 'reformas', 'lotacao', 'documentos', 'cadastro'].map((aba) => [`aba ${aba}`, clicar(`[data-testid="ficha-aba-${aba}"]`)]),
      ['manejo contínuo', async (p) => { await p.getByRole('button', { name: 'Contínuo' }).first().click(); await espera(p); }],
      ['prévia', clicar('[data-testid="ficha-salvar"]')],
    ] },
  { nome: 'pastos-lista', url: 'tela=pastos&barra=32', regiao: '[data-testid="quadro-pastos"]',
    antes: async (p) => { await p.locator('[data-testid="lista-pastos"]').waitFor(); await espera(p, 600); },
    estados: [
      ['abrir piquetes', clicar('[data-testid="abrir-piquetes"]')], ['fechar piquetes', clicar('[data-testid="abrir-piquetes"]')],
      ['ordenar por lotação', async (p) => { await p.locator('th', { hasText: /^Lot\./ }).first().click(); await espera(p); }],
      ['buscar', async (p) => { await p.locator('[data-testid="busca-pastos"]').fill('P1'); await espera(p); }],
    ] },
  /* PASTO-AREA-OFICIAL-01 — no modo "Áreas", marcar um, marcar todos e trocar o mês não movem a faixa (mês · frase · botão de largura
     fixa), o cabeçalho nem o rodapé dos totais; no modal da prévia, digitar o motivo e gravar sem motivo (o aviso) não movem nada */
  { nome: 'pastos-areas', url: 'tela=pastos&barra=32',
    antes: async (p) => { await p.locator('[data-testid="pastos-modo-areas"]').click(); await p.locator('[data-testid="areas-linha"]').first().waitFor(); await espera(p, 600); },
    estados: [
      ['marcar um', async (p) => { await p.locator('[data-testid="areas-linha"]', { hasText: 'P10A' }).first().locator('[data-testid="areas-marcar"]').click(); await espera(p); }],
      ['marcar todos', clicar('[data-testid="areas-marcar-todos"]')],
      ['desmarcar todos', clicar('[data-testid="areas-marcar-todos"]')],
      ['mês anterior', async (p) => { await p.locator('[data-testid="areas-dos-pastos"] button').first().click(); await espera(p, 600); }],
    ] },
  { nome: 'pastos-areas-previa', url: 'tela=pastos&barra=32', regiao: '[role="dialog"]',
    antes: async (p) => {
      await p.locator('[data-testid="pastos-modo-areas"]').click(); await p.locator('[data-testid="areas-linha"]').first().waitFor();
      /* só o P10A: o "marcar todos" leva o P11, que a prévia recusa — o gravar fica apagado e não há o que clicar */
      await p.locator('[data-testid="areas-linha"]', { hasText: 'P10A' }).first().locator('[data-testid="areas-marcar"]').click(); await p.locator('[data-testid="areas-usar-mapa"]').click();
      await p.locator('[data-testid="areas-previa-linha"]').first().waitFor(); await espera(p, 600);
    },
    estados: [
      ['gravar sem motivo', clicar('[data-testid="areas-gravar"]')],
      ['motivo', async (p) => { await p.locator('[data-testid="areas-motivo"]').fill('o mapa foi medido com GPS'); await espera(p); }],
    ] },
  { nome: 'pastos-grupo', url: 'tela=pastos&barra=32', regiao: '[role="dialog"]',
    antes: async (p) => {
      await p.locator('[data-testid="pastos-modo-grupos"]').click(); await p.locator('[data-testid="grupo-linha"]', { hasText: 'Terminação' }).first().click();
      await p.locator('[data-testid="grupo-dialog"]').waitFor(); await espera(p, 800);
    },
    estados: [
      ['tirar um pasto', async (p) => { await p.locator('[data-testid="grupo-tirar"]').first().click(); await espera(p, 800); }],
      ['pôr um pasto', async (p) => { await p.locator('[data-testid="grupo-bloco-pastos"] button', { hasText: /^Adicionar pasto/ }).click(); await espera(p, 200);
        await p.getByPlaceholder('Buscar pasto').fill('P13'); await espera(p, 200); await p.keyboard.press('Enter'); await espera(p, 800); }],
      ['desativar', async (p) => { await p.locator('[data-testid="grupo-desativar"]').click(); await espera(p, 600); }],
    ] },
  /* CAD-CONTAS-BANCARIAS-01 — a lista (segmentos, busca com e sem resultado, inativas) e o modal (abas, tipo, formato), editando e criando */
  /* P109 — as 4 telas da meta (o caso real do NJ 2026): o rótulo do regime fica PRESO no lugar dele (`presos`: medido sempre, à vista)
     ao trocar a fazenda e ao passar aos valores ×400; no PC-100 o Realizado ↔ Meta (`auto`) não move nada — o rótulo tem o lugar
     reservado no Realizado (escondido, por isso não é `preso` lá). SÓ EM VOLTA DO RÓTULO (`regiao`: a faixa que o contém, Gabriel
     27/10): os 93 deslocamentos antigos do resto destas telas são o P137 (lista no histórico); tirar a `regiao` mede a tela inteira. */
  ...['fluxo', 'vgplan', 'fech'].map((t) => ({ nome: `meta-${t}`, url: `tela=meta&t=${t}`, presos: '[data-testid="meta-regime"]', regiao: REGIAO_DO_ROTULO,
    antes: (p) => espera(p, 1500),
    estados: [['uma fazenda', { url: `tela=meta&t=${t}&fz=f5` }], ['valores x400', { url: `tela=meta&t=${t}&v=grande` }]] })),
  { nome: 'meta-pc100', url: 'tela=meta&t=pc100', auto: true, regiao: REGIAO_DO_ROTULO, antes: (p) => espera(p, 1500),
    estados: [['Meta com valores x400', async (p) => { await p.goto(p.url().replace('t=pc100', 't=pc100&v=grande')); await espera(p, 1500); await botao(/^Meta$/)(p); }]] },
  /* FIN-VISAO-GERAL-01 PR 3 — nada muda de altura ou posição ao trocar modo, mês, contas, atividade ou período: os QUADROS (card, gráfico,
     grade — `data-desloca`) e todos os controles ficam; o miolo deles é `data-desloca-livre` (o conteúdo que muda de propósito) */
  { nome: 'visao-geral', url: 'tela=visao-geral&barra=0', auto: true, estados: [
    /* UI-MESES-PADRAO-01 — o ‹ano› e os meses viraram o SeletorPeriodo da casa: o mês pela posição na fita; o ano anterior é a opção
       logo abaixo da escolhida no seletor de ano (a lista é decrescente) */
    ['mês de março', clicar(`${MES_DA_VG}:nth-child(3)`)], ['mês de dezembro (previsto)', clicar(`${MES_DA_VG}:nth-child(12)`)],
    ['ano anterior', async (p) => { await clicar('[data-testid="vg-meses"] button[title="Ano"]')(p); await p.locator('[role="option"][data-state="checked"] + [role="option"]').first().click(); await espera(p); }],
    ['Últ. 12', botao(/^Últ\. 12$/)], ['6 + 6', botao(/^6 \+ 6$/)],
    /* abaixo de 768px os filtros da barra somem (`hidden md:flex`, a regra do atalho da barra): ali o gesto não existe e é pulado */
    ['só uma conta', async (p) => { if (!(await p.locator('[data-testid="vg-contas"]').isVisible())) return; await clicar('[data-testid="vg-contas"]')(p); await p.locator('button', { hasText: 'só esta' }).first().click({ force: true }); await espera(p); await p.keyboard.press('Escape'); await espera(p); }],
    ['atividade agricultura', async (p) => { if (!(await p.locator('[data-testid="vg-atividade"]').isVisible())) return; await clicar('[data-testid="vg-atividade"]')(p); await clicar('[data-testid="vg-atividade-agricultura"]')(p); }],
    ['coluna do gráfico', async (p) => { await p.locator('[data-testid="coluna-2026-05"]').click({ force: true }); await espera(p); }],
    /* P83 — fazenda escolhida: o saldo some (só por conta) e o aviso fica no lugar dele; a altura de nada muda */
    ['fazenda escolhida (sem saldo)', async (p) => { if (!(await p.locator('[data-testid="vg-fazenda"]').isVisible())) return;
      await p.locator('[data-testid="vg-fazenda"] button').first().click(); await espera(p, 300);
      await p.getByText('Faz. Exemplo Dois', { exact: true }).last().click(); await espera(p); await p.keyboard.press('Escape'); await espera(p, 300); }],
    /* P71 — a fazenda de nome mais longo (43 letras): o seletor tem largura fixa — nada na barra se desloca */
    ['fazenda de nome longo', async (p) => { if (!(await p.locator('[data-testid="vg-fazenda"]').isVisible())) return;
      await p.locator('[data-testid="vg-fazenda"] button').first().click(); await espera(p, 300);
      await p.getByText('Fazenda Exemplo Nome Muito Longo Retiro Sul', { exact: true }).last().click(); await espera(p); await p.keyboard.press('Escape'); await espera(p, 300); }],
    /* P79 — os chips: desligar Programado, Previsto e Agendado (nenhum: o aviso aparece) e Vencidos; o aviso tem lugar próprio */
    ['sem Programado', clicar('[data-testid="vg-status-programado"]')], ['sem Previsto', clicar('[data-testid="vg-status-previsto"]')],
    ['nenhum status', clicar('[data-testid="vg-status-agendado"]')], ['sem Vencidos', clicar('[data-testid="vg-status-vencidos"]')],
    ['Programado de volta', clicar('[data-testid="vg-status-programado"]')],
    /* P90 — o critério (mês · média · acumulado): trocar não desloca nada (card, grade e o próprio seletor) */
    ['critério média', async (p) => { await p.locator('[data-testid="vg-criterio"]').getByText('Média', { exact: true }).click(); await espera(p, 300); }],
    ['critério acumulado', async (p) => { await p.locator('[data-testid="vg-criterio"]').getByText('Acumulado', { exact: true }).click(); await espera(p, 300); }],
    ['critério de volta ao mês', async (p) => { await p.locator('[data-testid="vg-criterio"]').getByText('Mês', { exact: true }).click(); await espera(p, 300); }],
    /* P83 — abrir e fechar o "ampliar" de cada bloco não desloca nada. O clique vai ao botão onde ele está (sem o "rolar até ele" do
       Playwright): abaixo de 1000px a VG rola de lado (não tem desenho ali) e o rolar do robô seria lido como deslocamento do modal */
    ...['card', 'grafico', 'grade'].map((b) => [`ampliar o ${b} e fechar`, async (p) => {
      await p.locator(`[data-testid="ampliar-${b}"]`).dispatchEvent('click'); await espera(p, 400); await p.keyboard.press('Escape'); await espera(p, 400); }])] },
  /* PR 4 — o MODAL DE ANÁLISE: nada muda de altura ou posição ao trocar aba, linha, item, ‹ ›, critério, unidade, nível, caminho e mês.
     O clique vai ao elemento onde ele está (`noLugar`, sem o "rolar até ele" do Playwright): abaixo de 1000px o modal rola de lado
     (largura mínima, como a Visão Geral) e o rolar do robô seria lido como deslocamento */
  { nome: 'visao-geral-analise', url: 'tela=visao-geral&barra=0', antes: async (p) => {
      await p.locator('[data-testid^="grade-linha-saida:grupo:Custeio"]').dispatchEvent('click'); await p.locator('[data-testid="modal-analise"]').waitFor(); await espera(p, 700); },
    estados: [
      ['aba da raiz', noLugar('[data-testid="analise-aba-raiz"]')], ['aba Juros', noLugar('[data-testid="analise-aba-Juros"]')],
      ['aba Custeio', noLugar('[data-testid="analise-aba-Custeio"]')], ['linha da esquerda', noLugar('[data-testid="analise-tabela-linha-0"]')],
      ['item do gráfico', noLugar('[data-testid="analise-foco-linha-1"]')], ['próximo irmão', noLugar('[data-testid="analise-proximo"]')],
      ['irmão anterior', noLugar('[data-testid="analise-anterior"]')],
      ['média do período', async (p) => { await p.locator('[data-testid="analise-tabela"]').getByText('Média', { exact: true }).dispatchEvent('click'); await espera(p); }],
      ['acumulado', async (p) => { await p.locator('[data-testid="analise-tabela"]').getByText('Acum.', { exact: true }).dispatchEvent('click'); await espera(p); }],
      ['unidade R$/cab', async (p) => { await p.locator('[data-testid="analise-unidade"]').dispatchEvent('click'); await espera(p, 200); await p.locator('[data-testid="analise-unidade-rs_cab"]').dispatchEvent('click'); await espera(p); }],
      /* P100 — um subcentro da tabela no gráfico (o caminho ganha a cadeia inteira) e, pelo caminho, o centro dele */
      ['subcentro no gráfico', noLugar('[data-testid="analise-foco-linha-2"]')], ['caminho até o centro', noLugar('[data-testid="analise-caminho-3"]')],
      ['caminho até o grupo', noLugar('[data-testid="analise-caminho-1"]')],
      ['outro mês na coluna', async (p) => { await p.locator('[data-testid="analise-coluna-2026-03"]').dispatchEvent('click'); await espera(p); }]] },
  /* PR 5 — a GAVETA de lançamentos (no modal): estrutura FIXA — nada da gaveta (cabeçalho, indicadores, resumo, tabela, total, rodapé)
     nem do modal muda de altura ou posição ao descer de nível, trocar de irmão, subir pelo caminho, chegar ao subcentro com 523
     lançamentos (e pedir a página seguinte), ao de texto longo e ao vazio, nem ao trocar o critério do modal */
  { nome: 'visao-geral-gaveta', url: 'tela=visao-geral&barra=0', antes: async (p) => {
      await p.locator('[data-testid^="grade-linha-saida:grupo:Custeio"]').dispatchEvent('click'); await p.locator('[data-testid="modal-analise"]').waitFor(); await espera(p, 700);
      await p.locator('[data-testid="analise-lanc-total"]').dispatchEvent('click'); await p.locator('[data-testid="gaveta"]').waitFor(); await espera(p, 500); },
    estados: [
      ['desce: atividade', noLugar('[data-testid="gaveta-linha-0"]')], ['desce: centro', noLugar('[data-testid="gaveta-linha-0"]')],
      ['desce: subcentro com 523', noLugar('[data-testid="gaveta-linha-0"]')], ['mais 23', noLugar('[data-testid="gaveta-mais"]')],
      ['irmão com texto longo', noLugar('[data-testid="gaveta-irmao-1"]')], ['irmão vazio', noLugar('[data-testid="gaveta-irmao-3"]')],
      ['sobe pelo caminho', noLugar('[data-testid="gaveta-caminho-2"]')],
      ['acumulado no modal', async (p) => { await p.locator('[data-testid="analise-tabela"]').getByText('Acum.', { exact: true }).dispatchEvent('click'); await espera(p); }],
      ['irmão de grupo', noLugar('[data-testid="gaveta-caminho-1"]')]] },
  /* P103 — a gaveta no subcentro com TODOS os status ("Ração…": datas, chip de status, "Pagos · Em aberto"): ligar e desligar os
     CHIPS da tela com a gaveta aberta (o clique vai ao chip onde ele está, por baixo do modal) — os não pagos entram e saem da lista, o
     "Pagos · Em aberto" some quando não sobra nenhum (o lugar dele é reservado) e nada se desloca */
  { nome: 'visao-geral-gaveta-chips', url: 'tela=visao-geral&barra=0', antes: async (p) => {
      await p.locator('[data-testid^="grade-linha-saida:grupo:Custeio"]').dispatchEvent('click'); await p.locator('[data-testid="modal-analise"]').waitFor(); await espera(p, 700);
      await p.locator('[data-testid="analise-lanc-total"]').dispatchEvent('click'); await p.locator('[data-testid="gaveta"]').waitFor(); await espera(p, 500);
      for (const i of [0, 0, 1]) { await p.locator(`[data-testid="gaveta-linha-${i}"]`).dispatchEvent('click'); await espera(p, 400); } },
    estados: [
      ['sem Previsto', noLugar('[data-testid="vg-status-previsto"]')], ['sem Programado', noLugar('[data-testid="vg-status-programado"]')],
      ['sem Agendado (só os pagos e o vencido)', noLugar('[data-testid="vg-status-agendado"]')],
      ['sem Vencidos (só os pagos)', noLugar('[data-testid="vg-status-vencidos"]')],
      ['Previsto de volta', noLugar('[data-testid="vg-status-previsto"]')], ['Vencidos de volta', noLugar('[data-testid="vg-status-vencidos"]')]] },
  /* P119 — ORDENAR a gaveta (no subcentro "Ração…", o pior caso de largura): cada coluna crescente, a mesma de novo decrescente, e trocar de
     nó volta à ordem de sempre. O cabeçalho é miolo livre (as colunas trocam entre filhos e lançamentos), por isso os 8 botões e as 8
     setas são `presos`: medidos SEMPRE — a seta tem lugar reservado, nenhum rótulo anda nem muda de largura quando ela aparece */
  { nome: 'visao-geral-gaveta-ordem', url: 'tela=visao-geral&barra=0', presos: '[data-testid^="gaveta-ordem-"], [data-testid^="gaveta-seta-"]', antes: async (p) => {
      await p.locator('[data-testid^="grade-linha-saida:grupo:Custeio"]').dispatchEvent('click'); await p.locator('[data-testid="modal-analise"]').waitFor(); await espera(p, 700);
      await p.locator('[data-testid="analise-lanc-total"]').dispatchEvent('click'); await p.locator('[data-testid="gaveta"]').waitFor(); await espera(p, 500);
      for (const i of [0, 0, 1]) { await p.locator(`[data-testid="gaveta-linha-${i}"]`).dispatchEvent('click'); await espera(p, 400); } },
    estados: [
      ...['competencia', 'vencimento', 'pagamento', 'status', 'favorecido', 'descricao', 'conta', 'valor'].map((c) => [`por ${c} ▲`, noLugar(`[data-testid="gaveta-ordem-${c}"]`)]),
      ['por valor ▼', noLugar('[data-testid="gaveta-ordem-valor"]')], ['por favorecido ▲', noLugar('[data-testid="gaveta-ordem-favorecido"]')],
      ['por favorecido ▼', noLugar('[data-testid="gaveta-ordem-favorecido"]')], ['irmão (volta à ordem de sempre)', noLugar('[data-testid="gaveta-irmao-0"]')]] },
  /* PR 5 — o AVISO do rodapé com duas contas escolhidas: a frase das contas entra e sai ao descer e subir — o lugar é reservado */
  { nome: 'visao-geral-gaveta-contas', url: 'tela=visao-geral&barra=0&contas=2', antes: async (p) => {
      await p.locator('[data-testid^="grade-linha-saida:grupo:Custeio"]').dispatchEvent('click'); await p.locator('[data-testid="modal-analise"]').waitFor(); await espera(p, 700);
      await p.locator('[data-testid="analise-lanc-total"]').dispatchEvent('click'); await p.locator('[data-testid="gaveta"]').waitFor(); await espera(p, 500); },
    estados: [
      ['desce: atividade', noLugar('[data-testid="gaveta-linha-0"]')], ['desce: centro', noLugar('[data-testid="gaveta-linha-0"]')],
      ['desce: subcentro (aviso das contas)', noLugar('[data-testid="gaveta-linha-0"]')], ['irmão longo', noLugar('[data-testid="gaveta-irmao-1"]')],
      ['sobe pelo caminho (sem aviso)', noLugar('[data-testid="gaveta-caminho-2"]')]] },
  /* PR 5b — a VIRADA DO ANO (período nov/25–out/26, acumulado no modal): a frase da virada entra no subcentro, troca pela dos vencidos
     no "Sal…" e sai ao subir — o lugar é reservado */
  { nome: 'visao-geral-gaveta-virada', url: 'tela=visao-geral&barra=0&faixa=per&de=2025-11&ate=2026-10', antes: async (p) => {
      await p.locator('[data-testid^="grade-linha-saida:grupo:Custeio"]').dispatchEvent('click'); await p.locator('[data-testid="modal-analise"]').waitFor(); await espera(p, 700);
      await p.locator('[data-testid="analise-tabela"]').getByText('Acum.', { exact: true }).dispatchEvent('click'); await espera(p, 600);
      await p.locator('[data-testid="analise-lanc-total"]').dispatchEvent('click'); await p.locator('[data-testid="gaveta"]').waitFor(); await espera(p, 500); },
    estados: [
      ['desce: atividade', noLugar('[data-testid="gaveta-linha-0"]')], ['desce: centro', noLugar('[data-testid="gaveta-linha-0"]')],
      ['desce: subcentro (vencidos + virada)', noLugar('[data-testid="gaveta-linha-0"]')], ['irmão vazio (só a virada)', noLugar('[data-testid="gaveta-irmao-3"]')],
      ['sobe pelo caminho (sem aviso)', noLugar('[data-testid="gaveta-caminho-2"]')]] },
  /* PR 5b — a FATURA DO CARTÃO (`&fatura=1`, a 5ª frase, a mais longa): entra no subcentro, troca pela dos vencidos no "Sal…" e sai ao
     subir — o lugar é reservado */
  { nome: 'visao-geral-gaveta-fatura', url: 'tela=visao-geral&barra=0&fatura=1', antes: async (p) => {
      await p.locator('[data-testid^="grade-linha-saida:grupo:Custeio"]').dispatchEvent('click'); await p.locator('[data-testid="modal-analise"]').waitFor(); await espera(p, 700);
      await p.locator('[data-testid="analise-lanc-total"]').dispatchEvent('click'); await p.locator('[data-testid="gaveta"]').waitFor(); await espera(p, 500); },
    estados: [
      ['desce: atividade', noLugar('[data-testid="gaveta-linha-0"]')], ['desce: centro', noLugar('[data-testid="gaveta-linha-0"]')],
      ['desce: subcentro (vencidos + fatura)', noLugar('[data-testid="gaveta-linha-0"]')], ['irmão vazio (só a fatura)', noLugar('[data-testid="gaveta-irmao-3"]')],
      ['sobe pelo caminho (sem aviso)', noLugar('[data-testid="gaveta-caminho-2"]')]] },
  /* P100 item 6 + 8 — trocar o MÊS (o período vai até ele) não desloca os blocos; o card com 1 a 8 grupos de saída (`&vg_grupos=varia`:
     jan 1 … ago 8) não move "Resultado" nem "Saldo final" */
  { nome: 'visao-geral-mes-grupos', url: 'tela=visao-geral&barra=0&vg_grupos=varia&mes=2026-01',
    presos: '[data-testid="card-linha-resultado"], [data-testid="card-linha-saldo-final"]',
    estados: [1, 2, 4, 8, 3, 12, 10].map((m) => [`mês ${m}`, noLugar(`${MES_DA_VG}:nth-child(${m})`)]) },
  /* P100 item 7 — rolar a grade até o fim e de volta: o cabeçalho e as linhas do rodapé (Resultado, Saldo final) não saem do lugar */
  { nome: 'visao-geral-grade-rola', url: 'tela=visao-geral&barra=0',
    presos: '[data-testid="grade-linha-resultado"], [data-testid="grade-linha-saldo_final"]',
    estados: [['grade no fim', async (p) => { await p.locator('[data-testid="grade-vg-rolagem"]').evaluate((e) => { e.scrollTop = e.scrollHeight; }); await espera(p, 200); }],
              ['grade no topo', async (p) => { await p.locator('[data-testid="grade-vg-rolagem"]').evaluate((e) => { e.scrollTop = 0; }); await espera(p, 200); }]] },
  /* P100 v4 — a esquerda do modal desce e volta ("‹"), o centro selecionado e o subcentro no gráfico: nada se desloca (o cabeçalho
     da tabela da direita é livre: a coluna "Centro" some de propósito) */
  { nome: 'visao-geral-analise-nivel', url: 'tela=visao-geral&barra=0', antes: async (p) => {
      await p.locator('[data-testid^="grade-linha-saida:grupo:Custeio"]').dispatchEvent('click'); await p.locator('[data-testid="modal-analise"]').waitFor(); await espera(p, 700); },
    estados: [
      ['desce à atividade', noLugar('[data-testid="analise-tabela-linha-0"]')], ['centro selecionado', noLugar('[data-testid="analise-tabela-linha-1"]')],
      ['subcentro no gráfico', noLugar('[data-testid="analise-foco-linha-0"]')], ['volta (‹)', noLugar('[data-testid="analise-tabela-subir"]')],
      ['outra atividade', noLugar('[data-testid="analise-tabela-linha-1"]')]] },
  { nome: 'visao-geral-24m', url: 'tela=visao-geral&barra=0&faixa=per&de=2025-01&ate=2026-12', auto: true },
  /* VISAO-GERAL-02 — escolher uma atividade nas pílulas (e voltar a "Todas") e abrir a distribuição por fazenda não move nada acima */
  /* UI-PERIODO-01 — com o popup aberto, nada do popup se desloca ao escolher atalho, dia, mês do calendário ou a grade de anos (a grade
     abre POR CIMA dos calendários, na mesma altura) */
  { nome: 'periodo', url: 'tela=periodo&abrir=1&modo=datas&ativ=duas', antes: async (p) => { await p.locator('[data-testid="seletor-de-periodo-popup"]').waitFor(); await espera(p, 300); }, estados: [
    ['clique num dia (início)', clicar('[data-testid="seletor-de-periodo-cal-inicio"] [data-dia="2026-10-10"]')],
    ['mês seguinte no calendário', clicar('[data-testid="seletor-de-periodo-cal-fim"] [aria-label="próximo mês"]')],
    ['atalho Safra · Lavoura', clicar('[data-atalho="esta-safra-agricultura"]')],
    ['atalho Próximo ano', clicar('[data-atalho="proximo-ano"]')],   /* FIN-FILTROS-LAYOUT-01: o "12 meses" saiu */
    /* PERIODO-MESES-ANOS-01 — trocar de vista não move nada (o corpo tem altura fixa) */
    ['vista Meses', clicar('[data-vista="meses"]')],
    ['vista Anos', clicar('[data-vista="anos"]')],
    ['vista Safras', clicar('[data-vista="safras"]')],
    ['vista Dias', clicar('[data-vista="dias"]')]] },
  /* PERIODO-MESES-ANOS-01 — o compacto do Financeiro (420 px, 8 atalhos numa linha, o "Todos"): nada se desloca entre as vistas e os atalhos */
  { nome: 'periodo-fin', url: 'tela=periodo&abrir=1&modo=datas&ativ=duas&fin=1', antes: async (p) => { await p.locator('[data-testid="seletor-de-periodo-popup"]').waitFor(); await espera(p, 300); }, estados: [
    ['vista Meses + 2 meses', async (p) => { await clicar('[data-vista="meses"]')(p); await clicar('[data-mes="2026-3"]')(p); await clicar('[data-mes="2026-9"]')(p); }],
    ['vista Anos', clicar('[data-vista="anos"]')],
    ['vista Safras + 1 safra', async (p) => { await clicar('[data-vista="safras"]')(p); await clicar('[data-safra="24/25"]')(p); }],
    ['atalho Todos', clicar('[data-atalho="todos"]')],
    ['atalho Próximo mês', clicar('[data-atalho="proximo-mes"]')],
    ['vista Dias', clicar('[data-vista="dias"]')]] },
  { nome: 'visao-geral-02', url: 'tela=visao-geral-02', antes: (p) => espera(p, 2500), estados: [
    /* `noTopo`: as pílulas e o link ficam abaixo da dobra e o clique rola a página até eles; a medida volta ao topo para comparar
       o LUGAR das coisas, não a rolagem (a área dos blocos guarda a altura de "Todas": filtrar não encolhe a página) */
    ['pílula Lavoura', noTopo(clicar('[data-testid="vg-atividades"] button:has-text("Lavoura")'))],
    ['pílula Todas', noTopo(clicar('[data-testid="vg-atividades"] button:has-text("Todas")'))],
    ['ver por fazenda (diálogo)', noTopo(clicar('[data-testid="vg-ver-por-fazenda"]'))]] },
  { nome: 'contas-lista', url: 'tela=contas&barra=32&n=longo', auto: true, estados: [
    ['busca com resultado', digitar('[data-testid="busca-contas"]', 'bradesco')], ['busca sem resultado', digitar('[data-testid="busca-contas"]', 'zzzz')],
    ['mostrar inativas', clicar('[data-testid="mostrar-inativas"]')]] },
  { nome: 'contas-modal', url: 'tela=contas&barra=32&v=editar', auto: true },
  { nome: 'contas-nova', url: 'tela=contas&barra=32&v=nova', auto: true },
  /* CARTAO-LANCAMENTO-01 (mock v2: "mesmo lugar, mesmo tamanho: o modal não muda de altura") — a conta corrente × o cartão (fecha/vence no lugar
     de Agência/Conta e a explicação embaixo) */
  { nome: 'contas-modal-cartao', url: 'tela=contas&barra=32&n=longo&v=editar', antes: async (p) => { await p.locator('[data-testid="modal-conta-bancaria"]').waitFor(); await espera(p, 700); },
    estados: [['o cartão', { url: 'tela=contas&barra=32&n=longo&v=editar&cartao=1' }]] },
  { nome: 'cpr', url: 'tela=cpr', auto: true },
  /* APROVAR-PAGAMENTOS-V3 — abas, filtro (os números do filtro têm lugar reservado), o mês e a seleção (a barra fica sempre; o total muda no lugar dele) */
  /* abaixo de 900 px a lista é de CARTÕES (750/814): a cena espera e marca linha OU cartão */
  { nome: 'aprovar-v3', url: 'tela=aprovar-v3', antes: async (p) => { await p.locator('[data-testid="v3-linha"], [data-testid="v3-cartao"]').first().waitFor({ timeout: 20000 }); await espera(p, 400); },
    auto: true, estados: [['2 marcados', async (p) => { const c = p.locator(':is([data-testid="v3-linha"], [data-testid="v3-cartao"]) button[role="checkbox"]:not([disabled])'); await c.nth(0).click(); await c.nth(1).click(); }],
      ['mês seguinte', async (p) => { await p.getByRole('button', { name: 'Mês seguinte' }).click(); await espera(p, 300); }]] },
  { nome: 'mesclar', url: 'tela=mesclar', auto: true },
  /* FIN-NOTA-PDF-01 — o modal da nota: nada anda quando o "Falta:" troca pelo aviso de baixo, quando a faixa "Atualizar este" aparece,
     quando a nota e' barrada (ja' registrada, chave que nao confere) ou no pior caso de texto. Cada um contra a nota recem-aberta. */
  /* NOTA-NOVA-MODAL-REAL (Gabriel 30/10) — a nota NOVA abre direto o Novo lançamento: o mesmo modal com o PDF, só a chave digitada, a nota no
     cartão (sem duplicata) e o XML não desloca nada (a tela intermediária saiu; a já lançada segue em `nota-pdf-ja`).
     A nota SÓ PELA CHAVE não tem itens, logo não tem a aba "Itens da nota" — outro conjunto de abas, a mesma regra do D-a abaixo (cada modo
     contra a própria base): fica fora desta comparação e é medida no `check:ui-cortes` (`nota-nova-modal-chave-*`). */
  { nome: 'nota-nova-modal', url: 'tela=lancamento&m=novo&v=notapdf', antes: async (p) => { await p.locator('[role="dialog"]').first().waitFor(); await espera(p, 900); },
    estados: [
      ['nota sem duplicata, conta do cartao', { url: 'tela=lancamento&m=novo&v=notacartao' }],
      ['o XML', { url: 'tela=lancamento&m=novo&v=xml' }],
      /* NOTA-ITENS-SUGESTAO — a faixa com a origem (1 conta) e o aviso pequeno (3 contas + 1 a decidir): a mesma faixa, uma linha */
      ['a sugestão pelos itens, 1 conta', { url: 'tela=lancamento&m=novo&v=xmlsug1' }],
      ['a sugestão pelos itens, 3 contas + a decidir', { url: 'tela=lancamento&m=novo&v=xmlsug3' }],
    ] },
  /* NOTA-ITENS-SUGESTAO (Gabriel 27/11) — Itens › Contas: responder obra × manutenção (e trocar a resposta) não move a tabela, o total por conta
     (as linhas ficam reservadas) nem os botões */
  /* FINANC-VINCULO-OBRIGATORIO-01 — escolher o contrato (a frase da prévia e o botão) não move a lista nem o rodapé */
  { nome: 'contrato-vinculo', url: 'tela=vinculo-contrato&v=lista', estados: [
      ['um contrato escolhido', clicar('[data-testid="vinculo-contrato"]')],
    ] },
  { nome: 'nota-itens-sugestao-contas', url: 'tela=lancamento&m=novo&v=xmlsug3',
    /* SUGESTAO-ITENS-02 — dentro do modal "Classificar itens" (o atalho; o Total por conta tem as linhas reservadas) */
    antes: async (p) => { await p.locator('[data-testid="ver-por-item"]').click(); await p.locator('[data-testid="classificar-itens"]').click(); await p.locator('[data-testid="classificar-itens-modal"]').waitFor(); await espera(p, 600); },
    estados: [
      ['respondido: manutenção', clicar('[data-testid="pergunta-5-manutencao"]')],
      ['respondido: obra/reforma', clicar('[data-testid="pergunta-5-obra"]')],
    ] },
  /* D-a (Gabriel 29/10 08:32) — CADA MODO CONTRA A PRÓPRIA BASE: a nota JÁ LANÇADA tem outro conjunto de abas (5, numeradas) que a NOVA (3) —
     o desenho aprovado; trocar de modo é trocar de tela, não "deslocar". As variantes já lançadas se medem aqui, contra a já lançada recém-aberta;
     a nova, acima, contra a nova. (O "Criar novo (duplica)" do ⋯ volta para a nova: a tela dele é medida no `check:ui-cortes`, `nota-pdf-caminho-criar`.) */
  { nome: 'nota-pdf-ja', url: 'tela=nota-pdf&v=jalancada', estados: [
    ['nota ja lancada em parcela (NOTA-CONTAS-NA-CRIACAO-01 C)', { url: 'tela=nota-pdf&v=emparcela' }],
    ['nota ja lancada com cancelados no fim (D)', { url: 'tela=nota-pdf&v=cancelados' }],
    ['nota em parcelas soltas, "k/4" (P95)', { url: 'tela=nota-pdf&v=irmas' }],
    /* P128a — a tabela sistema × nota com diferença em vermelho e "só no sistema" */
    ['nota no sistema com diferenca (P128a)', { url: 'tela=nota-pdf&v=diferenca' }],
    /* Gabriel 29/10 08:26 — os parcelados do LR (sem "k/N", "Parcela N - None"): o "Juntar" marcado no lugar reservado */
    ['parcelados do LR', { url: 'tela=nota-pdf&v=lr' }], ['parcelados do LR, a 1ª escrita à mão', { url: 'tela=nota-pdf&v=lr2' }],
  ] },
  /* Caso 3 (Gabriel 29/10 11:33) — a nota no cartão em 10: responder a posição (pela descrição) desenha as 10 linhas DENTRO do quadro; a barra das
     abas, o Resultado e o rodapé não andam */
  { nome: 'nota-pdf-m2', url: 'tela=nota-pdf&v=m2', antes: async (p) => {
    await p.locator('[data-testid="nota-abas-ja"] button', { hasText: 'O que já existe' }).first().click(); await espera(p, 400);
  }, estados: [
    ['posição pela descrição', clicar('[data-testid="nota-cartao-pergunta"] button:has-text("pela descrição")')],
  ] },
  /* Gabriel 29/10 08:26 — desmarcar "Juntar as 4" troca o "O que acontece" de cada linha no lugar; a aba Como vai ficar com a prévia do LR */
  { nome: 'nota-pdf-lr', url: 'tela=nota-pdf&v=lr', antes: async (p) => { await p.locator('[data-testid="nota-juntar-caixa"]').waitFor({ timeout: 8000 }); await espera(p, 300); },
    estados: [
    ['desmarca Juntar', noLugar('[data-testid="nota-juntar-caixa"]')],
    ['aba Como vai ficar', clicar('[data-testid="nota-abas-ja"] button:has-text("Como vai ficar")')],
  ] },
  /* P127 + P128c — o Novo documento: soltar a nota (a faixa do lançamento vira a da nota lida, com as divergências) e trocar um campo para o
     do lançamento não deslocam o formulário (o modal tem altura fixa) */
  /* P128b — a prévia campo a campo: desmarcar uma coluna, manter uma célula (✎), trocar o nº (a prévia reconferindo) não deslocam nada */
  /* P163 v4 — a grade (uma linha por parcela): desmarcar uma coluna, editar uma célula, trocar o nº para todas e marcar a coluna opcional
     (a Fazenda, que difere na 3/5): nada se desloca (os campos são da largura da coluna; o azul troca no lugar) */
  { nome: 'previa-completar', url: 'tela=previa-completar&cam=2&v=difere', estados: [
    ['desmarca Descrição', clicar('[data-testid="previa-coluna-descricao"]')],
    ['edita uma célula', async (p) => { await p.locator('[data-testid="previa-linha"] [data-testid="previa-campo-descricao"]').first().fill('Mourões sinteticos'); await espera(p, 700); }],
    ['troca o nº', async (p) => { await p.locator('[data-testid="previa-numero"]').fill('NF 000.004.876'); await espera(p, 700); }],
    ['marca Fazenda', clicar('[data-testid="previa-coluna-fazenda"]')],
  ] },
  /* P167 — abrir e fechar a confirmação do cancelamento no rodapé: o corpo do documento não anda (o rodapé troca no mesmo lugar) */
  { nome: 'documento-nota-cancelar', url: 'tela=documento-nota&v=cancelar', estados: [
    ['abre o cancelar', async (p) => { await p.locator('[data-testid="abrir-cancelar-nota"]').click(); await espera(p, 300); }],
    ['volta', async (p) => { await p.locator('[data-testid="cancelar-nota"] button', { hasText: 'Voltar' }).click(); await espera(p, 300); }],
  ] },
  { nome: 'documento-nota', url: 'tela=documento-nota', estados: [
    ['nota lida', async (p) => {
      const xml = await p.evaluate(() => globalThis.__xmlDaBancada);
      await p.locator('[data-testid="doc-arquivo"]').setInputFiles({ name: 'nota.xml', mimeType: 'application/xml', buffer: Buffer.from(xml) });
      await p.locator('[data-testid="nota-lida"]').waitFor({ timeout: 8000 }); await espera(p, 400);
    }],
    ['usar o valor do lançamento', async (p) => {
      const xml = await p.evaluate(() => globalThis.__xmlDaBancada);
      await p.locator('[data-testid="doc-arquivo"]').setInputFiles({ name: 'nota.xml', mimeType: 'application/xml', buffer: Buffer.from(xml) });
      await p.locator('[data-testid="nota-lida"]').waitFor({ timeout: 8000 });
      await p.locator('[data-trocar="valor"]').first().click(); await espera(p, 400);
    }],
  ] },
  /* P163-2 (os 3 cartões saíram) — a nota JÁ LANÇADA em abas: trocar de aba, marcar "atualizar as não pagas" (aba 3) e escolher o "Criar novo
     (duplica)" no ⋯ não movem a barra das abas nem o rodapé (o conteúdo troca dentro do corpo) */
  { nome: 'nota-pdf-caminhos', url: 'tela=nota-pdf&v=diferenca', antes: async (p) => { await p.locator('[data-testid="nota-abas-ja"]').waitFor({ timeout: 8000 }); await espera(p, 300); },
    estados: [
    ['etapa O que já existe', clicar('[data-testid="nota-abas-ja"] button:has-text("O que já existe")')],
    ['etapa Confirmar', clicar('[data-testid="nota-abas-ja"] button:has-text("Confirmar")')],
    ['aba Como vai ficar', clicar('[data-testid="nota-abas-ja"] button:has-text("Como vai ficar")')],
    ['atualizar as nao pagas', noLugar('[data-testid="nota-atualizar-nao-pagas"] button')],
    ['etapa Itens da nota', clicar('[data-testid="nota-abas-ja"] button:has-text("Itens da nota")')],
    /* D-a — o "Criar novo (duplica)" troca de modo (volta para as 3 abas da nova): não se mede aqui; o ⋯ dele fica no lugar (teste no vitest) */
  ] },
  /* NOTA-ENTREGA-FUTURA-01 (3) — o achado com OUTRA NF: trocar ↔ criar e ir às etapas não movem a barra das etapas, as opções nem o rodapé */
  { nome: 'nota-outra-nf', url: 'tela=nota-pdf&v=outranota', antes: async (p) => { await p.locator('[data-testid="nota-outra-nf"]').waitFor({ timeout: 8000 }); await espera(p, 300); },
    estados: [
    ['escolher criar', noLugar('[data-testid="nota-outra-nf-criar"]')],
    ['escolher trocar', noLugar('[data-testid="nota-outra-nf-trocar"]')],
    ['etapa Confirmar', clicar('[data-testid="nota-abas-ja"] button:has-text("Confirmar")')],
    ['etapa Como vai ficar', clicar('[data-testid="nota-abas-ja"] button:has-text("Como vai ficar")')],
  ] },
  /* P102 — o Editar obrigação da compra parcelada: trocar de aba não move a barra de abas nem o rodapé (o "Voltar para à vista" e o Salvar) */
  { nome: 'obrigacao-editar', url: 'tela=contrato&v=parcelamento&np=18&docs=1', antes: async (p) => {
    await p.locator('[data-testid="botoes-do-contrato"] button', { hasText: 'Editar' }).first().click(); await p.locator('[role="dialog"]').first().waitFor(); await espera(p, 900);
  }, estados: [1, 2, 3].map((i) => [`aba ${i}`, async (p) => { const t = p.locator('[role="dialog"] [role="tab"]').nth(i); if (await t.count()) { await t.click(); await espera(p, 500); } }]) },
  /* FIN-GUARDA-CHUVA G2 — o modal da linha: Revisar (a prévia entra na área FIXA de 96px, o botão vira Salvar) e ordenar os contratos não
     movem os blocos, o cabeçalho nem o rodapé; Cancelar linha troca a Revisão pelo motivo no mesmo lugar */
  /* COMPRAS-PARC-LAYOUT-02 — o modal da compra parcelada na moldura dos 3 (1150 × 720): trocar de aba não move o título, a barra de abas,
     o Resumo nem a linha do Salvar (a contagem da aba tem lugar reservado) */
  { nome: 'compra-parcelada-abas', url: 'tela=compras-parceladas', tamanhos: [[1126, 579], [1280, 720], [1920, 1080]],
    antes: async (p) => { await p.getByRole('tab', { name: /^Compras parceladas$/ }).first().click().catch(() => p.getByText(/^Compras parceladas$/).first().click());
      await p.locator('[data-testid="novo-da-aba"]').click(); await p.locator('[data-testid="modal-da-compra-parcelada"]').waitFor(); await espera(p, 600); }, estados: [
    ...['parcelas', 'classificacao', 'documentos', 'contrato'].map((k) => [`aba ${k}`, async (p) => { await p.locator(`[data-testid="aba-da-compra-${k}"]`).click(); await espera(p, 500); }]),
  ] },
  { nome: 'financiamentos-linha-modal', url: 'tela=linha-credito', tamanhos: [[1126, 579], [1366, 768]],
    antes: async (p) => { await p.locator('[data-testid="tabela-contratos-da-linha"]').waitFor(); await espera(p, 600); }, estados: [
    ['Revisar', async (p) => { await p.locator('[data-testid="revisar-linha"]').click(); await espera(p, 600); }],
    ['ordenar por Saldo', async (p) => { await p.locator('[data-testid="tabela-contratos-da-linha"] th button', { hasText: 'Saldo' }).click(); await espera(p, 400); }],
    ['Cancelar linha', async (p) => { await p.locator('[data-testid="cancelar-linha"]').click(); await espera(p, 500); }],
  ] },
  /* P116 — a aba Auditoria (coluna do autor sempre, 62px): ir e voltar não move a barra de abas, o cabeçalho nem o rodapé; com uma pessoa só, idem */
  ...['', '&aud=um'].map((a) => ({ nome: `lancamento-auditoria${a ? '-um' : ''}`, url: `tela=lancamento&m=editar${a}`, estados: [
    ['aba Auditoria', async (p) => { await p.getByRole('tab', { name: /Auditoria/ }).first().click(); await espera(p, 700); }],
    ['de volta à primeira aba', async (p) => { await p.locator('[role="dialog"] [role="tab"]').first().click(); await espera(p, 500); }],
  ] })),
  /* P117 — a linha fixa sob o Fornecedor: com cidade ("CNPJ · Presidente Prudente/SP") e sem (só o CNPJ) — nada anda */
  { nome: 'lancamento-fornecedor-cidade', url: 'tela=lancamento&m=editar', estados: [['cadastro sem cidade', { url: 'tela=lancamento&m=editar&cidade=sem' }]] },
  /* P121 — o Resumo do lançamento: os nomes longos do mock no lugar dos curtos — nenhum bloco muda de altura, nada abaixo anda */
  /* CARTAO-LANCAMENTO-01 — a mesma compra numa conta comum × no cartão (o vencimento da fatura, a frase embaixo da conta, o 💳 do resumo) e
     a forma "auto" na aba Pagamento: nada se desloca */
  ...['Geral', 'Pagamento'].map((aba) => ({ nome: `lancamento-cartao-${aba}`, url: 'tela=lancamento&m=novo&v=cartaoavista&conta=bb',
    antes: async (p) => { await p.locator('[role="dialog"]').first().waitFor(); await espera(p, 900); await clicar(`text=${aba}`)(p); await espera(p, 500); },
    estados: [['conta do cartão (dias digitados)', { url: 'tela=lancamento&m=novo&v=cartaoavista' }],
      ['conta do cartão (dia das faturas)', { url: 'tela=lancamento&m=novo&v=cartaoavista&dias=sem' }]] })),
  { nome: 'lancamento-resumo-longo', url: 'tela=lancamento&m=editar&v=sal', estados: [['nomes longos', { url: 'tela=lancamento&m=editar&v=sal&resumo=longo' }]] },
  /* P138 — "Usar" a safra da competência: a linha da sugestão sai e o campo se enche — nada abaixo anda */
  /* SAFRA-NAO-PASSA-01 (C) (Gabriel 01/12): na EDIÇÃO sem safra a sugerida já ENTRA no campo (âmbar + selo, grava ao salvar) — o botão "Usar a
     sugestão" saiu e esta troca de estado não existe mais; o estado novo está na cena de cortes `lancamento-safra-sugerida-edicao` */
  /* P117 (Gabriel 27/10) — a linha sob o Fornecedor VAZIA: no Novo lançamento o campo nasce sem fornecedor (o do lançamento não tem "×");
     escolher um enche a linha ("CNPJ · Cidade/UF") sem empurrar nada. ⚠ No modal do lançamento o cartão já reserva o espaço: a mutação que tira o `h-[14px]` NÃO cai aqui
     (gate 27/10; aceito pelo Gabriel — o desloca prova que nada anda nesta tela) */
  { nome: 'lancamento-fornecedor-vazio', url: 'tela=lancamento', estados: [['escolher o fornecedor', async (p) => {
    await p.locator('button[role="combobox"]:has([data-testid="favorecido-gatilho-texto"])').first().click(); await espera(p, 400);
    await p.locator('[data-testid="favorecido-lista"] button', { hasText: 'Agropecuaria Exemplo' }).first().click(); await espera(p, 600);
  }]] },
  /* P74 B — "Parcelar este lançamento": abrir o bloco e escolher 4 não move a aba Pagamento acima dele nem o rodapé */
  { nome: 'lancamento-parcelar', url: 'tela=lancamento&m=editar&v=salcartao', antes: async (p) => { await clicar('text=Pagamento')(p); },
    estados: [['aberto com 4 parcelas', async (p) => { await clicar('[data-testid="parcelar-este-abrir"]')(p); await digitar('[data-testid="parcelar-este-n"]', '4')(p); }]] },
  /* P95 — "Novo a partir da nota": digitar a chave errada troca a frase pelo erro no MESMO lugar; o campo e o "Usar" nao andam. P101: em
     todos os tamanhos (abaixo de 1000px a tabela perde a coluna CNPJ e cabe) */
  { nome: 'nota-novo-da-nota', url: 'tela=novo-da-nota', estados: [
    ['chave errada digitada e "Usar"', async (p) => { await digitar('[data-testid="xml-digitar-chave"]', '5026 0911 2223 3300 0424 5501 0000 0009 3712 1753 8290')(p); await clicar('[data-testid="xml-usar-chave"]')(p); }],
    ['chave curta e "Usar"', async (p) => { await digitar('[data-testid="xml-digitar-chave"]', '5026')(p); await clicar('[data-testid="xml-usar-chave"]')(p); }],
  ] },
  /* ITENS-NOTA-01 — os itens da nota: Valores <-> Fiscal (o `auto` troca o Segmentado) no dialogo da OC; o backfill antes e depois do
     Simular (a contagem e as linhas chegam, os botoes nao andam) */
  { nome: 'itens-nota-oc', url: 'tela=itens-nota', auto: true },
  /* FIN-CLASSIF-DIVIDIDA-01b — a aba Itens do lancamento dividido: Valores / Fiscal / Contas (a tabela troca de proposito, `data-desloca-livre`;
     a barra e o cabecalho da nota nao andam) e a volta para a Geral (as partes) */
  { nome: 'lancamento-dividido', url: 'tela=lancamento&m=editar&v=sal&div=1', antes: async (p) => {
      await p.getByRole('tab', { name: /Itens da nota/ }).first().click(); await espera(p); }, estados: [
    ['vista Contas', botao(/^Contas$/)], ['vista Fiscal', botao(/^Fiscal$/)], ['vista Valores', botao(/^Valores$/)],
  ] },
  /* SELETOR-CONTA-POR-ATIVIDADE-01 — a conta do item aberta (o `EscolherConta`): trocar a atividade na barra nao mexe na barra, na busca
     nem no lugar/tamanho da lista (`data-desloca`); so' os itens dentro dela mudam */
  { nome: 'escolher-conta', url: 'tela=lancamento&m=editar&v=sal&div=1', antes: async (p) => {
      await p.getByRole('tab', { name: /Itens da nota/ }).first().click(); await espera(p); await botao(/^Contas$/)(p);
      await clicar('[data-testid="conta-do-item-1"] [role="combobox"]')(p); }, estados: [
    /* o plano da bancada usa pecuaria e agricultura: a barra tem essas duas */
    ['atividade Lavoura', clicar('[data-testid="conta-barra-atividade"] button:has-text("Lavoura")')],
    ['todas (desmarca)', clicar('[data-testid="conta-barra-atividade"] button:has-text("Lavoura")')],
    ['atividade Pecuária', clicar('[data-testid="conta-barra-atividade"] button:has-text("Pecuária")')],
  ] },
  /* NOTA-FORNECEDOR-COMPARAR-01 — "Atualizar N campos" -> "Confirmar" (a frase aparece no rodape) e o estado "nao parece o certo" */
  /* FORN-ACHAR-CNPJ-01 — o cadastro que É o da nota (o de nome à mão não oferece nada marcado: o Atualizar fica apagado) */
  /* VENCIDOS-RESOLVER-01 — trocar o filtro e marcar uma linha não desloca nada (contagens e a seleção têm largura reservada) */
  { nome: 'resolver-vencidos', url: 'tela=resolver-vencidos&v=', estados: [
    ['filtro pago no extrato', clicar('[data-testid="vencidos-dialogo"] button:has-text("Pago no extrato")')],
    ['uma linha marcada', clicar('[data-testid="vencidos-linha"] button[role="checkbox"]:not([disabled])')],
  ] },
  /* LANC-DUPLICATA-01 — o Juntar: com e sem vínculos do extrato e com a recusa do banco, nada se desloca (altura fixa, a frase no fim do corpo) */
  { nome: 'juntar-lancamentos', url: 'tela=juntar-lancamentos&v=', estados: [
    ['com vinculos do extrato', { url: 'tela=juntar-lancamentos&v=vinculos' }],
    ['recusa do banco', { url: 'tela=juntar-lancamentos&v=recusa' }],
  ] },
  { nome: 'comparar-cadastro', url: 'tela=comparar-cadastro&v=mesmo', estados: [
    ['pedindo a confirmacao', clicar('[data-testid="comparar-atualizar"]')],
    ['cadastro que nao parece o certo', { url: 'tela=comparar-cadastro&v=errado' }],
    /* FORN-NOTA-ATUALIZAR-01 — "provável o mesmo · completar o CNPJ" (a frase e o "Criar novo com os dados da nota" no mesmo lugar) */
    ['provavel o mesmo', { url: 'tela=comparar-cadastro&v=provavel' }],
  ] },
  /* PARC-DOCS-TABELA-01 — Editar obrigação da compra parcelada (18 parcelas, uma nota): trocar de aba e voltar a Documentos não mexe no
     cabeçalho do modal, nas abas, no rodapé nem no cabeçalho da tabela das parcelas; e a densidade é a mesma na volta */
  ...[2, 18].map((np) => ({ nome: `parcelamento-abas-${np}`, url: `tela=contrato&v=parcelamento&np=${np}&docs=1`, antes: async (p) => {
      await p.locator('button[title="Nota fiscal e boletos das parcelas"]').click(); await p.locator('[data-testid="parcelas-da-compra"]').waitFor(); await espera(p, 600); },
    estados: ['Contrato', 'Parcelas', 'Classificação', 'Documentos'].map((aba) => [`aba ${aba}`, async (p) => {
      await p.getByRole('dialog').getByRole('tab', { name: aba, exact: true }).click(); await espera(p, 500); }]) })),
  { nome: 'itens-nota-guardadas', url: 'tela=itens-nota&v=guardadas', estados: [
    ['simulado (30 linhas, contagem)', async (p) => { await p.locator('[data-testid="itens-guardadas-simular"]').click();
      await p.waitForFunction(() => document.querySelectorAll('[data-testid="itens-guardadas-linha"]').length === 30); await espera(p); }],
  ] },
  /* OC-CC-BOTAO-BUSCAR-DESLOCA-01 — os botoes da conta corrente nao andam com o motivo ("Principal já programado…") aparecendo ou
     sumindo, nem as abas com a sub-aba Despesas. So' nos tamanhos em que o modal da OC tem desenho (>= 1000). */
  ...['venda', 'abate'].map((v) => ({ nome: `oc-cc-faixa-${v}`, url: `tela=oc&v=${v}&aba=financeiro&cc=1`, minLargura: 1000, estados: [
    ['sem principal programado (sem o motivo)', { url: `tela=oc&v=${v}&aba=financeiro&cc=1&coberto=0` }],
  ] })),
  /* fatia "casar" (ate' aqui sem cenario: "0 telas"): no 1:1 digitar outro valor e corrigir o valor do lancamento nao mexem no cabecalho, no resumo nem no
     rodape; no bloco trocar a regra nao mexe nas tabelas nem no Conciliar */
  { nome: 'casar-1x1-levado', url: 'tela=casar-1x1&v=levado', antes: async (p) => { await p.locator('[data-testid="levado-linha"]').waitFor(); await espera(p); },
    estados: [
      ['valor do campo diferente do banco', digitar('input[aria-label^="Valor de"]', '0,02')],
      ['corrigir o valor do lancamento', botao(/Corrigir o valor do lançamento/)],
    ] },
  /* CONC-CASAR-1X1-TABELA-01 — o caso Luiz Gustavo (NF 1.404,00 × PIX 3.404,16): abrir a "Outra nota" ou a "taxa" na caixa da NF não mexe na
     tabela nem na faixa do extrato (o modal preso no topo cresce para baixo) */
  { nome: 'casar-1x1-outranota', url: 'tela=casar-1x1&v=outranota', antes: async (p) => { await p.locator('[data-testid="pergunta-nf"]').waitFor(); await espera(p); },
    estados: [
      ['outra nota aberta', botao(/Outra nota \(falta lançar\)/)],
      ['taxa aberta', botao(/Outra despesa sem nota \(taxa\)/)],
    ] },
  /* P139 — no "Criar transferencia": escolher um dos espelhos do empate e confirmar a gemea nao mexem no movimento, na conta, na
     lista nem no rodape (modal de tamanho fixo; o botao principal tem largura fixa) */
  { nome: 'criar-transferencia-empate', url: 'tela=criar-transferencia&v=empate',
    antes: async (p) => { await p.locator('[data-testid="aviso-empate"]').waitFor(); await espera(p); },
    estados: [['escolher o 2o espelho', botao(/16\/08\/2027/)]] },
  { nome: 'criar-transferencia-gemea', url: 'tela=criar-transferencia&v=gemea',
    antes: async (p) => { await p.locator('[data-testid="aviso-gemea"]').waitFor(); await espera(p); },
    estados: [['criar mesmo assim', botao(/Criar mesmo assim/)]] },
  /* P154 — a prévia: carregando -> com a lista -> com a recusa -> vazia; os botões e o título não andam (lugares fixos) */
  { nome: 'fora-da-vigencia', url: 'tela=fora-da-vigencia&v=carregando',
    antes: async (p) => { await p.locator('[data-testid="modal-fora-da-vigencia"]').waitFor(); await espera(p); },
    estados: [['com a lista', { url: 'tela=fora-da-vigencia&v=encurtada' }], ['com a recusa', { url: 'tela=fora-da-vigencia&v=erro' }]] },
  { nome: 'fora-da-vigencia-cancelar', url: 'tela=fora-da-vigencia&v=cancelar',
    antes: async (p) => { await p.locator('[data-testid="modal-fora-da-vigencia"]').waitFor(); await espera(p); },
    estados: [['nada a cancelar', { url: 'tela=fora-da-vigencia&v=vazia' }]] },
  /* P124 — o palco do mês: buscar, marcar todas as exatas, a prévia do lote e voltar — os chips, os botões e o rodapé não andam */
  { nome: 'palco-do-mes', url: 'tela=palco-do-mes', tamanhos: [[1000, 600], [1126, 579], [1300, 704], [1440, 800]],
    antes: async (p) => { await p.locator('[data-testid="linha-palco"]').first().waitFor(); await espera(p); },
    estados: [
      ['buscou as sugestoes', async (p) => { await p.locator('[data-testid="buscar-sugestoes"]').click(); await p.locator('[data-testid="chip-sugestao-exata"]:not([disabled])').waitFor(); await espera(p); }],
      ['filtro exata', clicar('[data-testid="chip-sugestao-exata"]')],
      ['marcar todas as exatas', clicar('[data-testid="marcar-exatas"]')],
      ['previa do lote', clicar('[data-testid="conciliar-selecionados"]')],
      ['voltar', botao(/^Voltar$/)],
    ] },
  /* P141 (CONC-LAYOUT-01) — Saldos por conta: os selos OFX/PDF e o ↗ PRESOS (lugar fixo) entre a página com arquivos e a sem nenhum,
     a conta escolhida e o "← Todas"; o modal do ↗ entre carregando e carregado. A prova: sem a largura fixa do lugar do selo, o PDF anda. */
  { nome: 'conciliacao-saldos', url: 'tela=conciliacao', tamanhos: TAMANHOS_DO_P92,
    presos: '[data-conta="cc1"] [data-testid="slot-ofx"], [data-conta="cc1"] [data-testid="slot-pdf"], [data-conta="cc1"] [data-testid="abrir-extrato-sistema"]',
    antes: async (p) => { await p.locator('[data-testid="linha-saldo-conta"]').first().waitFor(); await espera(p); },
    estados: [['sem nenhum arquivo', { url: 'tela=conciliacao&v=sem' }], ['conta escolhida', clicar('[data-conta="cc2"]')], ['← Todas', botao(/← Todas/)],
      /* P166 — a faixa do status tem altura FIXA: verde, âmbar e cinza não empurram os blocos nem a régua */
      ['faixa conciliado', { url: 'tela=conciliacao&v=ok' }], ['faixa com pendência', { url: 'tela=conciliacao&v=pendencia' }],
      ['faixa pendente', { url: 'tela=conciliacao&v=pendente' }]] },
  { nome: 'conciliacao-extrato-do-sistema', url: 'tela=extrato-do-sistema&v=carregando', tamanhos: TAMANHOS_DO_P92,
    antes: async (p) => { await p.locator('[data-testid="modal-extrato-sistema"]').waitFor(); await espera(p); },
    estados: [['carregado', { url: 'tela=extrato-do-sistema' }]] },
  /* CARTAO-FATURA-IMPORT-01 — a prévia da fatura no painel do cartão: escolher outro grupo troca as linhas da tabela, mas não mexe no
     cabeçalho, nos selos dos grupos, no cabeçalho das colunas, no quadro, no rodapé nem no "Gravar N com prévia" */
  { nome: 'conciliacao-painel-cartao-fatura', url: 'tela=conciliacao&admin=1&v=fatura', tamanhos: [[1000, 600], [1280, 720], [1440, 800], [1920, 1080]],
    presos: '[data-testid="fatura-titulo"], [data-testid="fatura-conta-fecha"], [data-testid^="fatura-grupo-"], [data-testid="fatura-busca"], [data-testid="fatura-tabela"] thead th, [data-testid="fatura-quadro"], [data-testid="fatura-rodape"], [data-testid="fatura-barra"]',
    antes: async (p) => { const lapis = p.locator('[data-testid="linha-saldo-conta"][data-conta="car"] [data-testid="botao-lapis"]');
      await lapis.waitFor(); await lapis.click(); await p.locator('[data-testid="painel-da-conta"]').waitFor();
      await p.locator('[data-testid="painel-arrastar"] input[type="file"]').setInputFiles({ name: 'fatura-bancada-out.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') });
      await p.locator('[data-testid="painel-soltou-ler-fatura"]').click(); await p.locator('[data-testid="fatura-grupos"]').waitFor(); await espera(p); },
    estados: [['+ lançar', clicar('[data-testid="fatura-grupo-lancar"]')], ['Pagamento (1 linha)', clicar('[data-testid="fatura-grupo-pagamento"]')],
      ['✓ já lançado', clicar('[data-testid="fatura-grupo-ja_lancado"]')], ['busca digitada', async (p) => { await p.locator('[data-testid="fatura-busca"]').fill('transporte'); await espera(p); }]] },
  /* CARTAO-FATURA-GRAVAR — abrir a linha na faixa de escolha (altura reservada), o Gravar → a prévia do banco → a recusa na linha, e o
     Desfazer (motivo → prévia): a faixa, o quadro, o cabeçalho das colunas, a barra de baixo e os botões não andam */
  /* CARTAO-FATURA-03: o Gravar e a faixa de escolha saíram (o modal padrão); fica o Desfazer da gravação antiga */
  ...[['fatura-gravada', [['Desfazer: o motivo', async (p) => { await p.locator('[data-testid="fatura-desfazer"]').click(); await p.locator('[data-testid="fatura-motivo-desfazer"]').fill('motivo');
      await espera(p); }], ['Desfazer: a prévia', async (p) => {
      /* CARTAO-FATURA-04: no modal, o "Desfazer gravação" sai do rodapé enquanto o motivo está aberto — só clica se estiver à vista */
      if (await p.locator('[data-testid="fatura-desfazer"]').isVisible()) await p.locator('[data-testid="fatura-desfazer"]').click();
      await p.locator('[data-testid="fatura-motivo-desfazer"]').fill('motivo'); await p.locator('[data-testid="fatura-prever-desfazer"]').click();
      await p.locator('[data-testid="fatura-confirmar-desfazer"]').waitFor(); await espera(p); }]]]].map(([v, estados]) => ({
    nome: `conciliacao-painel-cartao-${v}-gravar`, url: `tela=conciliacao&admin=1&v=${v}`, tamanhos: [[1000, 600], [1126, 579], [1280, 720]],
    presos: '[data-testid="fatura-titulo"], [data-testid^="fatura-grupo-"], [data-testid="fatura-tabela"] thead th, [data-testid="fatura-quadro"], [data-testid="fatura-barra"]',
    antes: async (p) => { const lapis = p.locator('[data-testid="linha-saldo-conta"][data-conta="car"] [data-testid="botao-lapis"]');
      await lapis.waitFor(); await lapis.click(); await p.locator('[data-testid="painel-da-conta"]').waitFor();
      await p.locator('[data-testid="painel-arrastar"] input[type="file"]').setInputFiles({ name: 'fatura-bancada-out.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') });
      await p.locator('[data-testid="painel-soltou-ler-fatura"]').click(); await p.locator('[data-testid="fatura-grupos"]').waitFor(); await espera(p); },
    estados })),
  /* P159a (CONC-TELAS-01) — a Conferência: trocar o chip (Sem par, Casados, Vencidos, Todos) não mexe no cabeçalho do modal, nos chips,
     na faixa nem no cabeçalho das colunas (régua fixa); o Casar lançamentos: trocar de sub-aba não mexe na barra, e o mês curto não mexe
     nas colunas do Extrato. */
  /* NOTA-IGNORAR-01 — trocar de aba na lista da Receita (A lançar → Ignoradas → Todas) não mexe no cabeçalho do modal, nas abas, na
     barra de filtros, no cabeçalho das colunas nem no rodapé (contagens com lugar reservado; régua fixa) */
  /* os MESMOS tamanhos do gate de cortes desta tela (de 918 para cima: a tabela tem 982px de régua fixa e o modal não é medido abaixo) */
  /* ABAS-PADRAO-01: a 918 a fileira das 9 abas ROLA no lugar; o `click()` do Playwright rolaria a aba meio escondida para a vista antes de
     clicar (gesto que a pessoa não faz: ela clica na parte que vê, e o componente não rola no clique) — o clique vai pelo evento, sem rolar */
  { nome: 'notas-receita-abas', url: 'tela=notas-receita', tamanhos: [[918, 600], [1000, 600], [1126, 579], [1366, 768], [1440, 800]],
    presos: '[data-testid="receita-relogio"], [data-testid="receita-so-vencidas"], [data-testid="receita-busca"], [data-testid="quadro-da-receita"] thead th, [data-testid="receita-rodape"]',
    estados: [['a lançar', async (p) => { await p.locator('[data-testid="notas-da-receita"] [role="tab"]', { hasText: /^A lançar/ }).first().dispatchEvent('click'); await espera(p); }],
      ['ignoradas', async (p) => { await p.locator('[data-testid="notas-da-receita"] [role="tab"]', { hasText: /^Ignoradas/ }).first().dispatchEvent('click'); await espera(p); }],
      ['todas', async (p) => { await p.locator('[data-testid="notas-da-receita"] [role="tab"]', { hasText: /^Todas/ }).first().dispatchEvent('click'); await espera(p); }]] },
  /* P153 — procurar no histórico não mexe em nada fora do quadro: o botão, a contagem e a linha do banco ficam onde estão (a frase é linha do quadro) */
  { nome: 'casar-sugestoes-procurar', url: 'tela=sugestoes-casar', tamanhos: TAMANHOS_DO_P92,
    presos: '[data-testid="linha-do-banco"], [data-testid="procurar-historico-botao"], [data-testid="procurar-historico-contagem"]',
    estados: [['procurou', async (p) => { await clicar('[data-testid="procurar-historico-botao"]')(p); await p.locator('[data-testid="procurar-historico-achado"]').first().waitFor(); await espera(p); }]] },
  /* CONC-SUGESTOES-TABELA-01 — marcar e desmarcar as caixinhas (das sugestões e do histórico) não mexe em nada: o rodapé tem as colunas
     reservadas (N · soma · extrato · diferença) e o "Casar selecionados" fica no lugar; o cabeçalho das listas e a faixa do extrato também */
  { nome: 'casar-sugestoes-marcar', url: 'tela=sugestoes-casar&v=rural', tamanhos: TAMANHOS_DO_P92,
    antes: async (p) => { await clicar('[data-testid="procurar-historico-botao"]')(p); await p.locator('[data-testid="procurar-historico-achado"]').first().waitFor(); await espera(p); },
    presos: '[data-testid="linha-do-banco"], [data-testid="sugestoes-rodape"] > *, [data-testid="sugestoes-lista"] thead th, [data-testid="procurar-historico-quadro"] thead th',
    estados: [['uma sugestão', async (p) => { await p.locator('[data-testid="sugestoes-lista"] tbody button[role="checkbox"]').nth(0).click(); await espera(p); }],
      ['e uma do histórico', async (p) => { await p.locator('[data-testid="procurar-historico-quadro"] tbody button[role="checkbox"]').first().click(); await espera(p); }],
      ['desmarcadas', async (p) => { await p.locator('[data-testid="sugestoes-lista"] tbody button[role="checkbox"]').nth(0).click();
        await p.locator('[data-testid="procurar-historico-quadro"] tbody button[role="checkbox"]').first().click(); await espera(p); }]] },
  /* CONC-SUGESTOES-V2 (mock aprovado 25/11) — marcar a EXATA e a possível de outro banco não mexe em nada: a linha do banco, as faixas, o rodapé */
  { nome: 'casar-sugestoes-v2-marcar', url: 'tela=sugestoes-casar&v=trsantana', tamanhos: [...TAMANHOS_DO_P92, [1280, 720]],
    /* CASAR-SUGESTOES-LIMPAS-01: a de outro banco vem recolhida em "N de outros bancos" — abre ANTES de medir (como o operador faz) */
    antes: async (p) => { await p.locator('[data-testid="faixa-exata"]').waitFor(); await p.locator('[data-testid="procurar-historico-achado"]').first().waitFor();
      await p.locator('[data-testid="mostrar-outros-bancos"]').click(); await p.locator('[data-testid="do-motor"]').first().waitFor(); await espera(p); },
    presos: '[data-testid="linha-do-banco"], [data-testid="faixa-exata"], [data-testid="faixa-possiveis"], [data-testid="sugestoes-rodape"] > *, [data-testid="sugestoes-lista"] thead th',
    estados: [['a exata', async (p) => { await p.locator('[data-testid="exata"] button[role="checkbox"]').first().click(); await espera(p); }],
      ['e a de outro banco', async (p) => { await p.locator('[data-testid="do-motor"] button[role="checkbox"]').first().click(); await espera(p); }]] },
  /* P153b — ordenar o histórico não mexe em nada fora do corpo da lista: o cabeçalho (a seta tem lugar reservado), a contagem, o botão */
  { nome: 'casar-sugestoes-guariroba-ordenar', url: 'tela=sugestoes-casar&v=guariroba', tamanhos: TAMANHOS_DO_P92,
    /* ⚠ abaixo do piso o quadro rola de lado: o clique do robô rolaria até o "Valor" e mediria a ROLAGEM dele, não a tela — o "Valor" vem à
       vista ANTES de medir (como o operador faz) */
    antes: async (p) => { await clicar('[data-testid="procurar-historico-botao"]')(p); await p.locator('[data-testid="procurar-historico-achado"]').first().waitFor();
      await p.locator('[data-testid="procurar-ordenar-valor"]').scrollIntoViewIfNeeded(); await espera(p); },
    presos: '[data-testid="linha-do-banco"], [data-testid="procurar-historico-botao"], [data-testid="procurar-historico-contagem"], [data-testid="procurar-ordenar-valor"]',
    estados: [['por valor', async (p) => { await clicar('[data-testid="procurar-ordenar-valor"]')(p); await espera(p); }],
      ['por valor, subindo', async (p) => { await clicar('[data-testid="procurar-ordenar-valor"]')(p); await espera(p); }]] },
  { nome: 'conferencia-chips', url: 'tela=conciliacao', tamanhos: TAMANHOS_DO_P92,
    presos: '[data-testid="chips-conferencia"] button, [data-testid="faixa-conferencia"], [data-testid="mesa-conferencia"] thead th',
    antes: async (p) => { await p.locator('[data-conta="cc1"]').first().waitFor(); await clicar('[data-conta="cc1"]')(p);
      await botao(/^Casar lançamentos$/)(p); await p.locator('[data-testid="barra-casar"]').getByRole('button', { name: 'Conferência' }).click();
      await p.locator('[data-testid="mesa-conferencia"]').waitFor(); await espera(p); },
    estados: [['Sem par', clicar('[data-testid="chip-sem_par"]')], ['Casados', clicar('[data-testid="chip-casados"]')],
      ['Vencidos', clicar('[data-testid="chip-vencidos"]')], ['Todos', clicar('[data-testid="chip-todos"]')]] },
  { nome: 'casar-extrato', url: 'tela=conciliacao', tamanhos: TAMANHOS_DO_P92, minLargura: 1000,
    presos: '[data-testid="barra-casar"], [data-testid="resumo-espelho"]',
    antes: async (p) => { await p.locator('[data-conta="cc1"]').first().waitFor(); await clicar('[data-conta="cc1"]')(p);
      await botao(/^Casar lançamentos$/)(p); await p.locator('[data-testid="extrato-saldo-final"]').waitFor(); await espera(p); },
    estados: [['Sistema', botao(/^Sistema$/)], ['Evolução do saldo', botao(/^Evolução do saldo$/)], ['Extrato (banco)', botao(/^Extrato \(banco\)$/)]] },
  /* P159b — a Evolução: ligar "mostrar dias sem movimento" não mexe nas colunas (régua fixa) nem no rodapé preso */
  { nome: 'casar-evolucao-vazios', url: 'tela=conciliacao', tamanhos: TAMANHOS_DO_P92, minLargura: 1000,
    presos: '[data-testid="evolucao-lista"] thead th, [data-testid="evolucao-rodape"]',
    antes: async (p) => { await p.locator('[data-conta="cc1"]').first().waitFor(); await clicar('[data-conta="cc1"]')(p);
      await botao(/^Casar lançamentos$/)(p); await p.locator('[data-testid="extrato-saldo-final"]').waitFor();
      await botao(/^Evolução do saldo$/)(p); await p.locator('[data-testid="evolucao-lista"]').waitFor(); await espera(p); },
    estados: [['mostrar dias sem movimento', clicar('[data-testid="evolucao-mostrar-vazios"]')], ['esconder de novo', clicar('[data-testid="evolucao-mostrar-vazios"]')]] },
  { nome: 'casar-extrato-mes-curto', url: 'tela=conciliacao', tamanhos: TAMANHOS_DO_P92, minLargura: 1000,
    presos: '[data-testid="extrato-do-mes"] thead th',
    antes: async (p) => { await p.locator('[data-conta="cc1"]').first().waitFor(); await clicar('[data-conta="cc1"]')(p);
      await botao(/^Casar lançamentos$/)(p); await p.locator('[data-testid="extrato-saldo-final"]').waitFor(); await espera(p); },
    estados: [['mês curto', async (p) => { await p.goto(p.url().replace('tela=conciliacao', 'tela=conciliacao&v=poucos'));
      await p.locator('[data-conta="cc1"]').first().waitFor(); await clicar('[data-conta="cc1"]')(p); await botao(/^Casar lançamentos$/)(p);
      await p.locator('[data-testid="extrato-saldo-final"]').waitFor(); await espera(p); }]] },
  /* FIN-REGRA-MODAL-02 — o modal "Fazenda fora da regra da conta": clicar a linha (destaque âmbar), marcar, marcar outra e reescrever o
     motivo não mexem nas colunas, no resumo, na prévia nem no rodapé */
  { nome: 'regra-fazenda', url: 'tela=regra-fazenda', antes: async (p) => { await p.locator('[data-testid="correcao-linha"]').first().waitFor(); await espera(p); },
    estados: [
      ['linha clicada (destaque)', clicar('[data-testid="correcao-linha"][data-id="seg-1"] [data-testid="correcao-regra"]')],
      ['marcar uma', clicar('[data-testid="correcao-linha"][data-id="itr"] [data-testid="correcao-marcar"]')],
      ['marcar outra', clicar('[data-testid="correcao-linha"][data-id="vac-3"] [data-testid="correcao-marcar"]')],
      ['motivo reescrito', digitar('[data-testid="correcao-motivo"]', 'Motivo sintetico reescrito pelo operador com texto bem comprido para ver se empurra')],
    ] },
  { nome: 'casar-bloco', url: 'tela=casar-bloco', antes: async (p) => { await p.locator('[data-testid="conciliar-bloco"]').waitFor(); await espera(p); },
    estados: [
      ['regra mais antigo primeiro', botao(/Mais antigo primeiro/)],
      ['regra soma exata de volta', botao(/Soma exata/)],
    ] },
  /* CONC-SEM-TRAVA-01 (tela) — o modal Conciliar: trocar de cartao, escolher outra sugestao, buscar e tentar sem motivo nao mexem
     nos lados, na caixa da diferenca, nos cartoes, no motivo nem no rodape (tamanho fixo) */
  { nome: 'conciliar-sobra', url: 'tela=conciliar&v=sobra', antes: async (p) => { await p.locator('[data-testid="botao-conciliar"]').waitFor(); await espera(p); },
    estados: [
      ['cartao lancar na OC', clicar('[data-testid="cartao-sobra_na_oc"] input[name="opcao-conciliar"]')],
      ['cartao criar a diferenca', clicar('[data-testid="cartao-criar_diferenca"] input[name="opcao-conciliar"]')],
      ['busca com resultado', digitar('[data-testid="busca-acrescentar"]', 'Novilhas')],
      ['conciliar sem motivo (aviso)', clicar('[data-testid="botao-conciliar"]')],
    ] },
  { nome: 'conciliar-falta', url: 'tela=conciliar&v=falta', antes: async (p) => { await p.locator('[data-testid="botao-conciliar"]').waitFor(); await espera(p); },
    estados: [
      ['cartao deixar em aberto', clicar('[data-testid="cartao-ligar_com_falta"] input[name="opcao-conciliar"]')],
      ['cartao desconto na OC', clicar('[data-testid="cartao-desconto_na_oc"] input[name="opcao-conciliar"]')],
      ['conciliar sem motivo (aviso)', clicar('[data-testid="botao-conciliar"]')],
    ] },
  /* OC-CORRECOES-01 C3 — o "Buscar recebimento no Financeiro": a busca e a escolha nao mexem no campo, no cabecalho nem nos botoes */
  { nome: 'oc-cc-buscar', url: 'tela=oc-cc&v=buscar', antes: async (p) => { await p.locator('[data-testid="busca-recebimento"]').waitFor(); await espera(p); },
    estados: [
      ['busca com resultado', digitar('[data-testid="busca-recebimento"]', '118')],
      ['busca sem resultado', digitar('[data-testid="busca-recebimento"]', 'zzzzzz nada')],
      ['busca limpa', digitar('[data-testid="busca-recebimento"]', '')],
      ['escolher um', clicar('tr[data-lancamento="m1"]')],
      ['vincular sem motivo (aviso)', botao(/^Vincular$/)],
    ] },
];

/* roda NA PAGINA: o retangulo de cada elemento medido, pela identidade */
function medirPosicoes(cfg) {
  /* P109 — `regiao` (opcional, seletor): so' o que esta' dentro dela conta (os `presos` sempre); o argumento e' `[presos, regiao, naoMede]`
     MAPA-CONTROLES-01 — `naoMede` (opcional, seletor): o que esta' dentro dele NAO conta (excecao declarada no codigo da tela, medida por outro gate) */
  const [presos, regiao, naoMede] = Array.isArray(cfg) ? cfg : [cfg, null, null];
  const SEL = 'button, [role="tab"], [role="button"], [role="combobox"], input, select, textarea, h1, h2, h3, h4, th, [data-desloca]';
  const raiz = document.getElementById('root') ?? document.body;
  const caminho = (e) => { const p = []; for (let x = e; x && x !== raiz; x = x.parentElement) { const pai = x.parentElement; p.unshift(`${x.tagName.toLowerCase()}${pai ? `:${[...pai.children].indexOf(x)}` : ''}`); } return p.join('>'); };
  const rolaPorDentro = (e) => {
    /* a lista e' o container que rola DENTRO da tela (o da casca da bancada, `data-casca`, e' a pagina: nao conta) */
    for (let a = e; a && a !== raiz && !a.hasAttribute('data-casca'); a = a.parentElement) {
      const cs = getComputedStyle(a);
      if (cs.position === 'sticky') return false;
      if (a !== e && /(auto|scroll)/.test(cs.overflowY)) return true;
    }
    return false;
  };
  const vistos = new Map(); const out = {};
  for (const e of document.querySelectorAll(SEL)) {
    if (e.closest('tbody') || e.closest('[data-desloca-livre]') || (regiao && !e.closest(regiao)) || (naoMede && e.closest(naoMede))) continue;
    /* dentro da area que ROLA (a lista) mora o conteudo: so' o cabecalho e o que esta' preso (sticky) contam */
    if (e.tagName !== 'TH' && rolaPorDentro(e)) continue;
    const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const r = e.getBoundingClientRect(); if (r.width <= 1 || r.height <= 1) continue;
    const tid = e.getAttribute('data-testid');
    let chave = tid ? `#${tid}` : caminho(e);
    const n = vistos.get(chave) ?? 0; vistos.set(chave, n + 1); if (n) chave += `[${n}]`;
    out[chave] = { x: r.left, y: r.top, w: r.width, rotulo: (e.getAttribute('aria-label') || e.textContent || e.getAttribute('placeholder') || e.tagName).replace(/\s+/g, ' ').trim().slice(0, 40) };
  }
  if (presos) for (const e of document.querySelectorAll(presos)) {
    const r = e.getBoundingClientRect();
    let aVista = r.width > 1 && r.height > 1;
    /* ate' a casca da bancada (`data-casca`): ela e' a PAGINA (rolar a pagina nao conta — a mesma regra do `rolaPorDentro`) */
    for (let a = e.parentElement; a && aVista && !a.hasAttribute('data-casca'); a = a.parentElement) {
      const cs = getComputedStyle(a); if (cs.overflowY === 'visible' && cs.overflowX === 'visible') continue;
      const c = a.getBoundingClientRect();
      const topo = c.top + a.clientTop;   /* a caixa visivel: dentro da borda */
      if (r.top < topo - 0.5 || r.bottom > topo + a.clientHeight + 0.5) aVista = false;
    }
    const tid = e.getAttribute('data-testid') ?? e.tagName;
    out[`!${tid}`] = { x: r.left, y: r.top, w: r.width, preso: true, aVista, rotulo: (e.textContent ?? tid).replace(/\s+/g, ' ').trim().slice(0, 40) };
  }
  return out;
}
const comparar = (a, b, estado) => {
  const achados = [];
  for (const [k, va] of Object.entries(a)) {
    const vb = b[k];
    if (va.preso && (!vb || !vb.aVista)) { achados.push({ estado, texto: `"${va.rotulo}" (preso) ${vb ? 'saiu da vista' : 'sumiu'}` }); continue; }
    if (!vb) continue;
    const d = [['x', vb.x - va.x], ['y', vb.y - va.y], ['largura', vb.w - va.w]].filter(([, v]) => Math.abs(v) > 0.5);
    if (d.length) achados.push({ estado, texto: `"${va.rotulo}"${va.rotulo !== vb.rotulo ? ` -> "${vb.rotulo}"` : ''}: ${d.map(([n, v]) => `${n} ${v > 0 ? '+' : ''}${v.toFixed(1)}`).join(', ')}` });
  }
  return achados;
};

/* UI-GATE-RAPIDO-01 — `--rapido`: so' as telas cuja arvore de imports alcanca o diff contra o origin/proto (`scripts/ui-gate-rapido.mjs`);
   mudanca compartilhada sai com 3 ("rode o completo"); diff sem tela, com 0. */
const RAPIDO = process.argv.includes('--rapido');
const naRapida = RAPIDO ? filtroRapido('check-ui-desloca') : () => true;
/* o modo rapido mede nos MESMOS tamanhos do completo (ver check-ui-cortes) */
const TAMANHOS_DA_VEZ = TAMANHOS;
/* P92 — o cenario pode pedir os PROPRIOS tamanhos (`tamanhos`), como no check-ui-cortes; o `--tamanhos` da linha de comando manda sobre eles */
const tamanhosDe = (c) => (c.tamanhos && !arg('--tamanhos') ? c.tamanhos : TAMANHOS_DA_VEZ);
const ESCOLHIDOS = CENARIOS.filter((c) => (!SO || (SO.endsWith('$') ? c.nome === SO.slice(0, -1) : c.nome.startsWith(SO))) && naRapida(c)
  && (!TELAS || TELAS.has(telaDoCenario(c))));
/* GATE-TELA-TETO-01 — o plano da rodada (fatia, --de; sem os tamanhos abaixo do `minLargura`) e o relógio desde o início do processo */
const INICIO = Date.now() - process.uptime() * 1000;
let OPCOES, PLANO;
try { OPCOES = lerOpcoesDaRodada(process.argv); PLANO = planoDaRodada(ESCOLHIDOS, (c) => tamanhosDe(c).filter(([w]) => w >= (c.minLargura ?? 0)), OPCOES); }
catch (e) { console.error(`check-ui-desloca: ${e.message}`); process.exit(2); }
const registrar = criarRegistro(OPCOES.log);
const servidor = await createServer({ configFile: path.join(AQUI, 'ui-cortes/vite.config.mts'), server: { port: 0, host: '127.0.0.1' } });
await servidor.listen();
const base = `http://127.0.0.1:${servidor.httpServer.address().port}`;
const navegador = await chromium.launch();
let codigo = 0;
try {
  /* AUTO-TESTE: o rotulo que cresce empurra o botao ao lado (achado); o que tem largura reservada nao empurra (sem achado) */
  const p0 = await navegador.newPage({ viewport: { width: 800, height: 300 } });
  await p0.setContent(`<div id="root"><div style="display:flex;gap:8px"><span id="t">1–50</span><button data-testid="vizinho">Próxima</button></div>
    <div style="display:flex;gap:8px"><span id="r" style="display:inline-block;width:120px">1–50</span><button data-testid="reservado">Próxima</button></div></div>`);
  const a0 = await p0.evaluate(medirPosicoes);
  await p0.evaluate(() => { document.getElementById('t').textContent = '1.001–1.050 de 2.356'; document.getElementById('r').textContent = '1.001–1.050'; });
  const prova = comparar(a0, await p0.evaluate(medirPosicoes), 'prova');
  await p0.close();
  if (!prova.some((x) => x.texto.startsWith('"Próxima"')) || prova.length !== 1) { console.error(`check-ui-desloca: AUTO-TESTE FALHOU (${JSON.stringify(prova)})`); process.exit(2); }
  /* P100 — `presos` se prova: numa lista que rola, o rodape preso (sticky) fica; o que nao e' preso sai da vista ao rolar (achado) */
  const pp = await navegador.newPage({ viewport: { width: 400, height: 300 } });
  await pp.setContent(`<div id="root"><div id="rola" style="height:100px;overflow:auto"><table><tbody>${'<tr><td>linha</td></tr>'.repeat(30)}</tbody>
    <tfoot style="position:sticky;bottom:0;background:#fff"><tr data-testid="preso-ok"><td>Resultado</td></tr></tfoot></table>
    <div data-testid="preso-mal">Saldo final solto</div></div></div>`);
  const sel0 = '[data-testid="preso-ok"], [data-testid="preso-mal"]';
  await pp.evaluate(() => { document.getElementById('rola').scrollTop = 0; });
  const q0 = await pp.evaluate(medirPosicoes, sel0);
  await pp.evaluate(() => { document.getElementById('rola').scrollTop = 30; });
  const q1 = comparar(q0, await pp.evaluate(medirPosicoes, sel0), 'prova presos');
  await pp.close();
  if (q1.some((x) => x.texto.startsWith('"Resultado"')) || !q1.some((x) => x.texto.startsWith('"Saldo final solto"'))) {
    console.error(`check-ui-desloca: AUTO-TESTE DOS PRESOS FALHOU (${JSON.stringify(q1)})`); process.exit(2);
  }

  /* a 1a carga da bancada (o Vite empacota as dependências no cacheDir do worktree) fica fora do teto da medição, dentro do da rodada */
  { const pq = await navegador.newPage(); await pq.goto(`${base}/index.html?`, { timeout: 180_000 }); await pq.context().close(); }
  registrar(`check-ui-desloca: ${PLANO.length} medições nesta rodada${OPCOES.fatia ? ` (fatia ${OPCOES.fatia.k}/${OPCOES.fatia.n})` : ''}${OPCOES.de ? ` desde ${OPCOES.de}` : ''}; teto ${OPCOES.tetoMedicaoMs / 1000} s por medição, ${OPCOES.tetoRodadaMs / 60_000} min na rodada`);
  const todos = []; let medicoes = 0; let feitas = 0; let gastoMs = 0; let parcial = null;
  for (const [n, { cen, w, h, chave }] of PLANO.entries()) {
    if (deveParar({ decorridoMs: Date.now() - INICIO, feitas, gastoMs, tetoRodadaMs: OPCOES.tetoRodadaMs })) { parcial = chave; break; }
    const t0 = Date.now(); const rastro = { passo: 'abrir' }; const paginas = paginasDaMedicao(navegador);
    const r = await comTeto(OPCOES.tetoMedicaoMs, async () => { const meus = [];
    const p = await paginas.nova({ viewport: { width: w, height: h } });
    const erros = []; p.on('pageerror', (e) => erros.push(String(e).slice(0, 160)));
    const abrir = async (pg, url) => { await pg.goto(`${base}/index.html?${url}`); await pg.evaluate(() => document.fonts.ready); await espera(pg, 1300); };
    await abrir(p, cen.url);
    /* o gesto inicial quebrado é ACHADO desta medição (antes derrubava a corrida inteira e perdia o já medido) */
    rastro.passo = 'gesto'; try { if (cen.antes) await cen.antes(p); } catch (e) {
      meus.push({ tela: cen.nome, tamanho: `${w}x${h}`, estado: 'erro', texto: `gesto: ${String(e).slice(0, 100)}` }, ...erros.map((x) => ({ tela: cen.nome, tamanho: `${w}x${h}`, estado: 'erro', texto: x })));
      await p.close(); return meus; }
    rastro.passo = 'medir';
    const inicial = await p.evaluate(medirPosicoes, [cen.presos ?? null, cen.regiao ?? null, cen.naoMede ?? null]);
    /* `auto`: as escolhas da tela, por indice (a lista e' relida na tela recem-aberta a cada troca) */
    /* o `Segmentado` da casa: `div.inline-flex.shrink-0.overflow-hidden.rounded-md.border` com os botoes filhos (src/components/ui/segmentado) */
    const ESCOLHAS = 'div.inline-flex.shrink-0.overflow-hidden.rounded-md.border > button:not([disabled]), [role="tab"]:not([disabled])';
    const estados = [...(cen.estados ?? [])];
    if (cen.auto) {
      const rotulos = await p.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => e.getBoundingClientRect().width > 1 && !e.closest('tbody'))
        .map((e) => (e.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 30)), ESCOLHAS);
      rotulos.forEach((rot, i) => estados.push([`escolha "${rot}"`, async (pg) => {
        await abrir(pg, cen.url); if (cen.antes) await cen.antes(pg);
        await pg.evaluate(([sel, k]) => { const v = [...document.querySelectorAll(sel)].filter((e) => e.getBoundingClientRect().width > 1 && !e.closest('tbody')); v[k]?.click(); }, [ESCOLHAS, i]);
        await espera(pg, 600);
      }]));
    }
    for (const [nome, gesto] of estados) {
      medicoes++; rastro.passo = nome;
      if (typeof gesto === 'function') {
        try { await gesto(p); } catch (e) { erros.push(`${nome}: ${String(e).slice(0, 100)}`); continue; }
        meus.push(...comparar(inicial, await p.evaluate(medirPosicoes, [cen.presos ?? null, cen.regiao ?? null, cen.naoMede ?? null]), nome).map((a) => ({ tela: cen.nome, tamanho: `${w}x${h}`, ...a })));
      } else {
        const pu = await paginas.nova({ viewport: { width: w, height: h } }); await abrir(pu, gesto.url);
        meus.push(...comparar(inicial, await pu.evaluate(medirPosicoes, [cen.presos ?? null, cen.regiao ?? null, cen.naoMede ?? null]), nome).map((a) => ({ tela: cen.nome, tamanho: `${w}x${h}`, ...a })));
        await pu.close();
      }
    }
    meus.push(...erros.map((e) => ({ tela: cen.nome, tamanho: `${w}x${h}`, estado: 'erro', texto: e })));
    await p.close();
    return meus; }, () => paginas.fecharTodas());
    /* o teto e o erro solto da medição são ACHADOS (reprovam); nada da medição estourada entra além dele */
    const meus = r.ok ? r.valor : [{ tela: cen.nome, tamanho: `${w}x${h}`, estado: r.estourou ? 'teto' : 'erro',
      texto: r.estourou ? textoDoTeto(OPCOES.tetoMedicaoMs, rastro.passo) : `medição: ${String(r.erro).slice(0, 100)}` }];
    if (!r.ok && !r.estourou) await paginas.fecharTodas();
    todos.push(...meus); feitas++; gastoMs += Date.now() - t0;
    registrar(linhaDaMedicao({ i: n + 1, total: PLANO.length, chave, ms: Date.now() - t0, achados: meus.length, teto: !r.ok && !!r.estourou }));
  }
  const unicos = [...new Map(todos.map((a) => [`${a.tela}|${a.estado}|${a.texto}`, a])).values()];
  const telasFeitas = new Set(PLANO.slice(0, feitas).map((x) => x.cen.nome)).size;
  codigo = codigoDaRodada({ achados: unicos.length, parcial });
  if (unicos.length) {
    console.error(`check-ui-desloca: ${unicos.length} achado(s):`);
    for (const a of unicos) console.error(`  ${a.tela} [${todos.filter((x) => x.tela === a.tela && x.estado === a.estado && x.texto === a.texto).map((x) => x.tamanho).join(' ')}] ${a.estado}: ${a.texto}`);
  }
  if (parcial) console.error(fraseDoParcial('check-ui-desloca', feitas, PLANO.length, parcial));
  else if (!unicos.length) console.log(`check-ui-desloca: ${OPCOES.fatia ? `fatia ${OPCOES.fatia.k}/${OPCOES.fatia.n} — ` : ''}${OPCOES.de ? `desde ${OPCOES.de} — ` : ''}${telasFeitas} telas, ${medicoes} trocas de estado medidas (${new Set(PLANO.map((x) => `${x.w}x${x.h}`)).size} tamanhos): nada se desloca.`);
} finally { await navegador.close(); await servidor.close(); }
process.exit(codigo);
