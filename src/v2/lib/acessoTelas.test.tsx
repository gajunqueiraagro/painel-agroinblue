/**
 * ACESSOS-02a — o acesso a tela tem UM dono (`nivelDaTela`): a marca `liberadaClientes` do menu + a matriz perfil × grupo.
 * Aqui: a funcao (marca, matriz, admin, perfil nulo), o MENU (lateral, drawer, barra do celular) consultando o dono, a TELA
 * INICIAL de quem nao tem a Visão Geral, a pagina de sem acesso e a guarda da ROTA — esta lida da FONTE do `V2Index`, que nao se
 * monta em teste (o mesmo metodo do `LancamentosTab`).
 * ⚠ O perfil financeiro nao se prova no navegador com o login do admin: fica provado aqui.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { render, screen, fireEvent, within, waitFor } from '@testing-library/react';
import { FolhaApiProvider } from '@/hooks/useFolha';
import { apiDaFolha } from '../../../scripts/ui-cortes/dados/folha';
import { NAV_GRUPOS, HOME_LIBERADA_CLIENTES, OPERACAO_COMERCIAL_LIBERADA_CLIENTES, TELA_OPERACAO_COMERCIAL, type V2Section } from './navGrupos';
import { MATRIZ_ACESSO, NIVEL_POR_TELA, TELAS_SO_COM_BPO, TELAS_DA_EVOLUCAO, TELAS_DO_FINANCEIRO, TELAS_DO_GESTOR, TELA_DE_ENTRADA_PREFERIDA, gruposVisiveis, nivelDaTela, primeiraTelaPermitida, secoesVisiveis } from './acessoTelas';
import { V2Sidebar } from '@/v2/components/V2Sidebar';
import { V2ContextDrawer } from '@/v2/components/V2ContextDrawer';
import { V2MobileNav } from '@/v2/components/V2MobileNav';
import V2SemAcesso from '@/v2/pages/V2SemAcesso';

const quem = vi.hoisted(() => ({ isAdmin: false, perfil: 'financeiro' as string | null }));
vi.mock('@/contexts/ClienteContext', () => ({
  useCliente: () => ({ isAdmin: quem.isAdmin, clienteAtual: quem.perfil === null ? null : { id: 'c1', nome: 'Cliente', perfil: quem.perfil } }),
}));
vi.mock('@/components/AlterarSenhaDialog', () => ({ AlterarSenhaDialog: () => null }));
/* MARCA-PADRAO-01: o logo antigo saiu; o menu usa `LogoAgroinblue` (SVG do kit, resolvido pelo próprio Vite). */

const como = (perfil: string | null, isAdmin = false) => { quem.perfil = perfil; quem.isAdmin = isAdmin; };
beforeEach(() => como('financeiro'));

/* FIN-VISAO-GERAL-01 PR 3 — a Visão Geral do Financeiro entra com o MESMO acesso de Lançamentos Financeiros (a marca, sem linha na lista
   do ACESSOS-FIN-01): fica junto das tres do piloto */
const PILOTO: V2Section[] = ['fin-visao-geral', 'financeiro-lanc', 'conciliacao', 'contas-a-pagar-receber'];
const PERFIS = ['gestor_cliente', 'financeiro', 'campo', 'leitura'] as const;
/* ACESSOS-FIN-01 — o que o gestor e o financeiro veem no menu, na ORDEM do menu (ids e rotulos escritos a' mao, de proposito). */
const PRODUCAO_FIN: V2Section[] = ['lancamentos-zoot', 'fechamento', 'conferencia-lancamentos', 'operacoes-comerciais', 'conferencia-mensal', 'estoque-graos', 'barter-contratos'];
/* FOLHA-01 · PR B: a Folha de pagamento logo depois de Recorrências (no menu ESTÁTICO; o `folha_ok` do banco a tira de quem não tem a marca) */
const FINANCEIRO_FIN: V2Section[] = ['fin-visao-geral', 'financeiro-lanc', 'conciliacao', 'visao-consolidada', 'financiamentos', 'parcelamentos', 'contratos', 'recorrencias',
  'folha-pagamento', 'fluxo-caixa', 'contas-a-pagar-receber', 'painel-financiamentos'];
const EXECUTIVO_FIN: V2Section[] = ['painel-consultor', 'valor-rebanho', 'dre'];
/* PATR-01 (Chat 30/10, ajuste 4): Cadastros › Patrimônio entra para gestor e financeiro */
const CADASTROS_FIN: V2Section[] = ['contas-bancarias', 'fornecedores', 'patrimonio'];
/* UI-VARREDURA-01 L5 — os rótulos do menu em sentence case (Gabriel 03/11/2026, M2) */
const ROTULOS_PRODUCAO_FIN = ['Pecuária', 'Fechamento área', 'Lançamentos', 'Operações comerciais', 'Evolução no ano', 'Estoque de grãos', 'Barter'];
const ROTULOS_FINANCEIRO_FIN = ['Visão geral', 'Lançamentos financeiros', 'Conciliação bancária', 'Visão consolidada', 'Financ. e parcelamentos', 'Parcelamentos', 'Contratos',
  'Recorrências', 'Fluxo de caixa', 'Contas a pagar/receber', 'Painel financiamentos'];
/* ⚠ FOLHA-01 · PR B (D5): no DRAWER MONTADO a Folha só aparece DEPOIS que o banco diz `folha_ok` (enquanto lê, fica fora) — estes rótulos são
   a primeira pintura; o teste "D5 no drawer" abaixo espera a resposta. No menu estático (`secoesVisiveis` sem `ocultas`) ela está nas listas de ids. */
const todosOsItens = NAV_GRUPOS.flatMap((g) => g.drawer.flatMap((s) => s.itens.map((i) => ({ grupo: g.id, item: i }))));
/* PERFIL-GESTOR-01 (Gabriel 16/11/2026: "a Amanda tem que ter acesso a QUASE TUDO") — o menu do GESTOR, na ORDEM do menu (escrito a' mao, de proposito) */
const PRODUCAO_GESTOR: V2Section[] = ['lancamentos-zoot', 'lancamentos-agricultura', 'fechamento', 'rebanho-home', 'conferencia-lancamentos',
  'operacoes-comerciais', 'conferencia-mensal', 'mapa-pastos', 'mapa-geo-pastos', 'lotes', 'chuvas', 'estoque-graos', 'barter-contratos'];
const FINANCEIRO_GESTOR: V2Section[] = ['fin-visao-geral', 'financeiro-lanc', 'conciliacao', 'visao-consolidada', 'financiamentos', 'parcelamentos', 'contratos',
  'recorrencias', 'folha-pagamento', 'fluxo-caixa', 'painel-periodo', 'contas-a-pagar-receber', 'painel-financiamentos'];
/* do Planejamento, só as que respeitam a trava da meta (Gabriel 16/11) */
const PLANEJAMENTO_GESTOR: V2Section[] = ['lancamentos-meta-fin', 'planejamento-home'];
const EXECUTIVO_GESTOR: V2Section[] = ['painel-consultor', 'fechamento-periodo', 'indicadores-zoot', 'valor-rebanho', 'dre'];
const CADASTROS_GESTOR: V2Section[] = ['config-fazendas', 'contas-bancarias', 'fornecedores', 'patrimonio', 'produtores', 'contabilidade', 'safras', 'locais-estoque', 'dividendos'];   // + CONTADOR-CONTATOS-01 (Gabriel 29/11)
const ROTULOS_PRODUCAO_GESTOR = ['Pecuária', 'Agricultura', 'Fechamento área', 'Visão geral', 'Lançamentos', 'Operações comerciais', 'Evolução no ano',
  'Mapa de pastos', 'Geo pastos', 'Lotes', 'Declaração ao órgão', 'Chuvas', 'Estoque de grãos', 'Barter'];   // + REBANHO-ORGAO-01 F3 v3 (D3)
/* a limpeza (esconder antes de apagar): os dois itens sem dado ou repetidos */
const ESCONDIDOS: V2Section[] = ['financeiro-dashboard', 'rateio-adm'];
const semObraNemEscondido = (g: (typeof NAV_GRUPOS)[number]) =>
  g.drawer.map((sec) => ({ ...sec, itens: sec.itens.filter((i) => !i.emConstrucao && !i.escondido) })).filter((sec) => sec.itens.length > 0);

describe('a marca de liberacao (navGrupos)', () => {
  it('as telas liberadas: as do financeiro (piloto, OC, ACESSOS-FIN-01, Evolução) e as do GESTOR (PERFIL-GESTOR-01); a Visão Geral SIM (só o gestor a vê)', () => {
    /* BPO-APROVACAO-01 P1: "Aprovar pagamentos" tem a marca, mas só existe para o cliente com o BPO ligado (`TELAS_SO_COM_BPO`) —
       fica fora das listas do gestor (o menu SEM o BPO) e entra na conta à parte (+1) */
    expect(todosOsItens.filter((x) => x.item.liberadaClientes && !TELAS_SO_COM_BPO.includes(x.item.id)).map((x) => x.item.id))
      .toEqual([...PRODUCAO_GESTOR, ...FINANCEIRO_GESTOR, ...PLANEJAMENTO_GESTOR, ...EXECUTIVO_GESTOR, ...CADASTROS_GESTOR]);
    /* 25 do financeiro (piloto 4 + OC 1 + FIN 19 — PARCELAMENTOS-01 + Evolução 1) + 16 itens de menu do gestor + 1 do BPO */
    expect(todosOsItens.filter((x) => x.item.liberadaClientes).length).toBe(4 + 1 + 19 + 1 + 16 + 1);
    /* nenhuma tela de Auditoria ou Validar tem a marca; do Planejamento, só as 2 do gestor */
    expect(todosOsItens.filter((x) => x.item.liberadaClientes && ['auditoria', 'validar'].includes(x.grupo))).toEqual([]);
    expect(todosOsItens.filter((x) => x.item.liberadaClientes && x.grupo === 'planejamento').map((x) => x.item.id)).toEqual(PLANEJAMENTO_GESTOR);
    /* toda tela marcada fora do piloto tem linha propria no mapa por tela (marca sem linha cairia na matriz do grupo) */
    for (const x of todosOsItens.filter((y) => y.item.liberadaClientes && !PILOTO.includes(y.item.id))) expect(Object.keys(NIVEL_POR_TELA)).toContain(x.item.id);
    /* a tela propria da operacao nao e' item de menu: a marca dela mora ao lado da da home */
    expect(OPERACAO_COMERCIAL_LIBERADA_CLIENTES).toBe(true);
    expect(todosOsItens.some((x) => x.item.id === TELA_OPERACAO_COMERCIAL)).toBe(false);
    expect(HOME_LIBERADA_CLIENTES).toBe(true);
    /* a busca sabe achar: o menu ainda tem dezenas de itens sem a marca (23 depois do PERFIL-GESTOR-01) */
    expect(todosOsItens.filter((x) => !x.item.liberadaClientes).length).toBeGreaterThan(20);
  });
});

describe('a matriz perfil × grupo (aprovada em 16/09/2026)', () => {
  it('a matriz inteira, celula por celula', () => {
    expect(MATRIZ_ACESSO).toEqual({
      home:         { proprietario: 'ver', gestor_cliente: 'ver',    financeiro: 'ver',    campo: 'ver',    leitura: 'ver' },
      rebanho:      { proprietario: 'editar', gestor_cliente: 'editar', financeiro: 'ver',    campo: 'editar', leitura: 'ver' },
      financeiro:   { proprietario: 'editar', gestor_cliente: 'editar', financeiro: 'editar', campo: 'nao',    leitura: 'ver' },
      planejamento: { proprietario: 'editar', gestor_cliente: 'editar', financeiro: 'editar', campo: 'nao',    leitura: 'ver' },
      executivo:    { proprietario: 'ver', gestor_cliente: 'ver',    financeiro: 'ver',    campo: 'nao',    leitura: 'ver' },
      auditoria:    { proprietario: 'ver', gestor_cliente: 'ver',    financeiro: 'ver',    campo: 'nao',    leitura: 'ver' },
      cadastros:    { proprietario: 'editar', gestor_cliente: 'editar', financeiro: 'editar', campo: 'nao',    leitura: 'ver' },
      validar:      { proprietario: 'nao', gestor_cliente: 'nao',    financeiro: 'nao',    campo: 'nao',    leitura: 'nao' },
    });
  });
  it('todo grupo do menu tem linha na matriz (grupo novo sem linha ficaria invisivel calado)', () => {
    for (const g of NAV_GRUPOS) expect(Object.keys(MATRIZ_ACESSO)).toContain(g.id);
  });
});

describe('nivelDaTela', () => {
  it('admin do AGROinBLUE: editar em TUDO — menu inteiro, Validar, home e telas fora do menu', () => {
    for (const { item } of todosOsItens) expect(nivelDaTela('admin_agroinblue', true, item.id)).toBe('editar');
    for (const t of ['home', 'configuracoes', 'config-clientes', 'validar-precos', 'pastos'] as const) expect(nivelDaTela(null, true, t)).toBe('editar');
  });
  it('nao admin: tela SEM a marca e nao, qualquer que seja o perfil', () => {
    const semMarca = todosOsItens.filter((x) => !x.item.liberadaClientes).map((x) => x.item.id);
    for (const p of PERFIS) for (const t of semMarca) expect(nivelDaTela(p, false, t)).toBe('nao');
    /* fora do menu (rota interna, legado, drill) tambem */
    for (const p of PERFIS) for (const t of ['configuracoes', 'config-bancario', 'extrato-gerencial', 'importacao-extratos', 'saldos-mensais'] as const) {
      expect(nivelDaTela(p, false, t)).toBe('nao');
    }
    /* a Visão Geral (fora do menu) é liberada SÓ para o gestor (PERFIL-GESTOR-01) */
    expect(PERFIS.map((p) => nivelDaTela(p, false, 'home'))).toEqual(['editar', 'nao', 'nao', 'nao']);
  });
  it('tela liberada: o nivel e o da matriz para o grupo dela', () => {
    for (const t of PILOTO) {
      expect(nivelDaTela('gestor_cliente', false, t)).toBe('editar');
      expect(nivelDaTela('financeiro', false, t)).toBe('editar');
      expect(nivelDaTela('campo', false, t)).toBe('nao');
      expect(nivelDaTela('leitura', false, t)).toBe('ver');
    }
  });
  it('perfil desconhecido, vazio ou nulo: nao em tudo — inclusive nas liberadas; "admin_agroinblue" sem isAdmin nao e admin', () => {
    for (const p of [null, undefined, '', 'dono', 'admin_agroinblue']) for (const t of PILOTO) expect(nivelDaTela(p, false, t)).toBe('nao');
  });
});

describe('a excecao por tela (NIVEL_POR_TELA) — ACESSOS-OC-01', () => {
  const TELAS_DA_OC: V2Section[] = ['operacoes-comerciais', TELA_OPERACAO_COMERCIAL];
  it('a lista e a tela da operacao: gestor e financeiro editam (ACESSOS-OC-03a); campo e leitura, nao; admin, editar', () => {
    for (const t of TELAS_DA_OC) {
      expect(nivelDaTela('gestor_cliente', false, t)).toBe('editar');
      expect(nivelDaTela('financeiro', false, t)).toBe('editar');
      expect(nivelDaTela('campo', false, t)).toBe('nao');
      expect(nivelDaTela('leitura', false, t)).toBe('nao');
      expect(nivelDaTela('admin_agroinblue', true, t)).toBe('editar');
      for (const p of [null, undefined, '', 'dono']) expect(nivelDaTela(p, false, t)).toBe('nao');
    }
  });
  it('a excecao VENCE a matriz do grupo: no grupo `rebanho` o financeiro veria e o campo editaria', () => {
    expect(MATRIZ_ACESSO.rebanho).toEqual({ proprietario: 'editar', gestor_cliente: 'editar', financeiro: 'ver', campo: 'editar', leitura: 'ver' });
    expect(Object.keys(NIVEL_POR_TELA).sort())
      .toEqual([...TELAS_DA_OC, ...TELAS_DO_FINANCEIRO, ...TELAS_DA_EVOLUCAO, ...TELAS_DO_GESTOR, ...TELAS_SO_COM_BPO].sort());
  });
  /* PEC-ABAS-01 (Gabriel 05/11/2026): "a Evolução no ano é LIBERADA para os perfis de cliente, no menu e na aba" */
  it('a Evolução no ano (item de menu) e o mês dela (Evolução por Categoria, fora do menu): gestor e financeiro editam; campo e leitura, nao', () => {
    expect([...TELAS_DA_EVOLUCAO]).toEqual(['conferencia-mensal', 'evolucao-categoria']);
    for (const t of TELAS_DA_EVOLUCAO) expect(`${t}:${PERFIS.map((p) => nivelDaTela(p, false, t)).join(',')}`).toBe(`${t}:editar,editar,nao,nao`);
    expect(todosOsItens.find((x) => x.item.id === 'conferencia-mensal')?.item.liberadaClientes).toBe(true);
    expect(todosOsItens.some((x) => x.item.id === 'evolucao-categoria')).toBe(false);
  });
  it('o resto do grupo `rebanho` continua fechado: as vizinhas sem a marca seguem "nao" para todo perfil', () => {
    /* PERFIL-GESTOR-01: mapa, visão geral e chuvas passaram a ser do gestor (bloco próprio abaixo); a meta e a tela interna, não */
    for (const p of PERFIS) for (const t of ['pastos', 'lancamentos-meta-zoo'] as const) {
      expect(nivelDaTela(p, false, t)).toBe('nao');
    }
  });
  it('a excecao nao libera tela sem a marca (a marca continua sendo a primeira porta)', () => {
    /* a busca sabe achar: a mesma funcao devolve "editar" para a tela liberada do mesmo mapa */
    expect(nivelDaTela('gestor_cliente', false, 'operacoes-comerciais')).toBe('editar');
    expect(nivelDaTela('gestor_cliente', false, 'lancamentos-meta-zoo')).toBe('nao');
  });
});

/* ═══ ACESSOS-FIN-01 — as telas do trabalho do financeiro (Gabriel, 06/10/2026) ═══════════════════════════════════════════ */
describe('ACESSOS-FIN-01 — perfil × tela', () => {
  const AS_16: Array<[rotulo: string, tela: V2Section]> = [
    ['Financ. e parcelamentos', 'financiamentos'], ['Parcelamentos', 'parcelamentos'], ['Contratos', 'contratos'], ['Recorrências', 'recorrencias'],
    ['Painel financiamentos', 'painel-financiamentos'], ['Pecuária', 'lancamentos-zoot'], ['Lançamentos', 'conferencia-lancamentos'],
    ['Fornecedores', 'fornecedores'], ['Contas bancárias', 'contas-bancarias'], ['Fechamento área', 'fechamento'],
    ['Evolução patrimonial', 'valor-rebanho'], ['DRE', 'dre'], ['PC-100', 'painel-consultor'], ['Estoque de grãos', 'estoque-graos'],
    ['Barter', 'barter-contratos'], ['Visão consolidada', 'visao-consolidada'], ['Fluxo de caixa', 'fluxo-caixa'],
    /* PATR-01 (Chat 30/10, ajuste 4) — a 17ª */
    ['Patrimônio', 'patrimonio'],
    /* FOLHA-01 · PR B — a 18ª (e, por cima, a marca 'folha' do banco: D5) */
    ['Folha de pagamento', 'folha-pagamento'],
  ];
  it('a lista do dono sao as 16 do briefing, e cada id e o item de menu com aquele rotulo (um so)', () => {
    expect(AS_16).toHaveLength(19);   // + PARCELAMENTOS-01
    expect([...TELAS_DO_FINANCEIRO].sort()).toEqual(AS_16.map(([, t]) => t).sort());
    for (const [rotulo, tela] of AS_16) {
      const itens = todosOsItens.filter((x) => x.item.id === tela);
      expect(`${tela}:${itens.length}:${itens[0]?.item.label}:${itens[0]?.item.liberadaClientes}`).toBe(`${tela}:1:${rotulo}:true`);
    }
  });
  it('16 telas × 4 perfis: gestor e financeiro editam; campo e leitura, nao; admin edita; perfil nulo ou desconhecido, nao', () => {
    for (const [, t] of AS_16) {
      expect(`${t}:${PERFIS.map((p) => nivelDaTela(p, false, t)).join(',')}`).toBe(`${t}:editar,editar,nao,nao`);
      expect(nivelDaTela('admin_agroinblue', true, t)).toBe('editar');
      for (const p of [null, undefined, '', 'dono', 'admin_agroinblue']) expect(nivelDaTela(p, false, t)).toBe('nao');
    }
  });
  it('a excecao da TELA vence a matriz nos dois sentidos: da "editar" ao financeiro onde o grupo so mostraria, e tira o campo das cinco de Produção', () => {
    /* a matriz NAO mudou: no rebanho o campo editaria e o financeiro so' veria; no executivo o financeiro so' veria */
    expect(MATRIZ_ACESSO.rebanho.campo).toBe('editar');
    expect(MATRIZ_ACESSO.rebanho.financeiro).toBe('ver');
    expect(MATRIZ_ACESSO.executivo.financeiro).toBe('ver');
    for (const t of ['lancamentos-zoot', 'conferencia-lancamentos', 'fechamento', 'estoque-graos', 'barter-contratos'] as const) {
      expect(nivelDaTela('campo', false, t)).toBe('nao');
      expect(nivelDaTela('financeiro', false, t)).toBe('editar');
    }
    for (const t of EXECUTIVO_FIN) expect(nivelDaTela('financeiro', false, t)).toBe('editar');
  });
  it('CONTINUA FECHADO para o financeiro, tela a tela: todo o Planejamento, toda a Auditoria, todo o Validar e os Cadastros fora de Fornecedores e Contas Bancárias', () => {
    const doGrupo = (g: string) => todosOsItens.filter((x) => x.grupo === g).map((x) => x.item.id);
    /* a busca sabe achar: os grupos tem itens */
    expect(doGrupo('planejamento').length).toBeGreaterThan(3);
    expect(doGrupo('auditoria').length).toBeGreaterThan(3);
    expect(doGrupo('validar').length).toBeGreaterThan(2);
    for (const g of ['planejamento', 'auditoria', 'validar']) for (const t of doGrupo(g)) {
      /* PERFIL-GESTOR-01: o GESTOR abre 2 do Planejamento (bloco próprio abaixo); os outros três perfis, nenhuma */
      for (const p of PERFIS) {
        const esperado = p === 'gestor_cliente' && PLANEJAMENTO_GESTOR.includes(t) ? 'editar' : 'nao';
        expect(`${t}/${p}:${nivelDaTela(p, false, t)}`).toBe(`${t}/${p}:${esperado}`);
      }
    }
    const cadastros = doGrupo('cadastros');
    /* 11: FISCAL onda 1 (09/11) entrou Cadastros › Produtores, SEM a marca `liberadaClientes` (só o admin até o Gabriel liberar) — a linha
       de baixo confere que o financeiro NÃO a abre */
    /* 12: + Cadastros › Contabilidade (CONTADOR-CONTATOS-01, 29/11) — fechada para o financeiro, como Produtores */
    expect(cadastros.length).toBe(12);
    for (const t of cadastros) expect(`${t}:${nivelDaTela('financeiro', false, t)}`).toBe(`${t}:${CADASTROS_FIN.includes(t) ? 'editar' : 'nao'}`);
    /* as telas de META fora do menu tambem */
    for (const t of ['fluxo-caixa-meta', 'lancamentos-meta-fin', 'lancamentos-meta-zoo', 'meta-cenario', 'meta-precos'] as const) expect(nivelDaTela('financeiro', false, t)).toBe('nao');
  });
  it('o CAMPO nao abre tela NENHUMA — do menu inteiro e das telas fora dele', () => {
    for (const { item } of todosOsItens) expect(`${item.id}:${nivelDaTela('campo', false, item.id)}`).toBe(`${item.id}:nao`);
    for (const t of ['home', 'configuracoes', TELA_OPERACAO_COMERCIAL, 'fluxo-caixa-meta'] as const) expect(nivelDaTela('campo', false, t)).toBe('nao');
    expect(gruposVisiveis('campo', false)).toEqual([]);
    expect(primeiraTelaPermitida('campo', false)).toBeNull();
  });
  it('o LEITURA segue so com as tres do piloto, em "ver" — nenhuma das 16 (o efeito de "ver" ainda nao existe)', () => {
    const doLeitura = todosOsItens.filter((x) => nivelDaTela('leitura', false, x.item.id) !== 'nao').map((x) => x.item.id);
    expect(doLeitura).toEqual(PILOTO);
    for (const t of PILOTO) expect(nivelDaTela('leitura', false, t)).toBe('ver');
  });
  it('MENU, DRAWER e ROTA dizem a mesma coisa: o item aparece no drawer exatamente quando a rota abre a tela', () => {
    for (const p of PERFIS) for (const g of NAV_GRUPOS) {
      const noDrawer = secoesVisiveis(p, false, g).flatMap((s) => s.itens.map((i) => i.id));
      const naRota = g.drawer.flatMap((s) => s.itens.map((i) => i.id)).filter((t) => nivelDaTela(p, false, t) !== 'nao');
      expect(noDrawer).toEqual(naRota);
      expect(gruposVisiveis(p, false).some((x) => x.id === g.id)).toBe(naRota.length > 0);
    }
  });
});

describe('o que o menu oferece (gruposVisiveis / secoesVisiveis)', () => {
  it('financeiro (ACESSOS-FIN-01): Produção, Financeiro, Executivo e Cadastros, com exatamente as telas dele — sem Planejamento, Auditoria e Validar', () => {
    const grupos = gruposVisiveis('financeiro', false);
    expect(grupos.map((g) => g.id)).toEqual(['rebanho', 'financeiro', 'executivo', 'cadastros']);
    const itens = (i: number) => secoesVisiveis('financeiro', false, grupos[i]).flatMap((s) => s.itens.map((x) => x.id));
    expect(itens(0)).toEqual(PRODUCAO_FIN);
    expect(itens(1)).toEqual(FINANCEIRO_FIN);
    expect(itens(2)).toEqual(EXECUTIVO_FIN);
    expect(itens(3)).toEqual(CADASTROS_FIN);
  });
  it('leitura ve^ so as tres do piloto; o GESTOR ve^ o menu dele (PERFIL-GESTOR-01); campo e perfil nulo, nenhuma', () => {
    const doLeitura = gruposVisiveis('leitura', false);
    expect(doLeitura.map((g) => g.id)).toEqual(['financeiro']);
    expect(secoesVisiveis('leitura', false, doLeitura[0]).flatMap((s) => s.itens.map((i) => i.id))).toEqual(PILOTO);
    const doGestor = gruposVisiveis('gestor_cliente', false);
    expect(doGestor.map((g) => g.id)).toEqual(['rebanho', 'financeiro', 'planejamento', 'executivo', 'cadastros']);
    const itens = (i: number) => secoesVisiveis('gestor_cliente', false, doGestor[i]).flatMap((s) => s.itens.map((x) => x.id));
    expect(itens(0)).toEqual(PRODUCAO_GESTOR);
    expect(itens(1)).toEqual(FINANCEIRO_GESTOR);
    expect(itens(2)).toEqual(PLANEJAMENTO_GESTOR);
    expect(itens(3)).toEqual(EXECUTIVO_GESTOR);
    expect(itens(4)).toEqual(CADASTROS_GESTOR);
    expect(gruposVisiveis('campo', false)).toEqual([]);
    expect(gruposVisiveis(null, false)).toEqual([]);
  });
  it('admin: todos os grupos e todos os itens, na ordem do NAV_GRUPOS — MENOS os "em construção" (L5) e os ESCONDIDOS (PERFIL-GESTOR-01)', () => {
    const grupos = gruposVisiveis('admin_agroinblue', true);
    expect(grupos).toEqual(NAV_GRUPOS);
    for (const g of NAV_GRUPOS) expect(secoesVisiveis('admin_agroinblue', true, g)).toEqual(semObraNemEscondido(g));
  });
  it('L5: nenhum item "em construção" no menu, nem para o admin; os 7 estão marcados e a seção que fica vazia some', () => {
    const marcados = NAV_GRUPOS.flatMap((g) => g.drawer.flatMap((s) => s.itens)).filter((i) => i.emConstrucao).map((i) => i.id);
    expect(marcados.sort()).toEqual(['agricultura-home', 'divergencias', 'dre-executivo', 'lancamentos-silvicultura', 'logs', 'silvicultura-home', 'validacoes']);
    for (const g of NAV_GRUPOS) {
      for (const sec of secoesVisiveis('admin_agroinblue', true, g)) for (const i of sec.itens) expect(i.emConstrucao, i.id).toBeFalsy();
    }
    const producao = NAV_GRUPOS.find((g) => g.id === 'rebanho');
    expect(producao && secoesVisiveis('admin_agroinblue', true, producao).map((s) => s.titulo)).toEqual(['Lançar', '', 'Pecuária', 'Agricultura']);
    expect(NAV_GRUPOS.flatMap((g) => g.drawer.flatMap((s) => s.itens)).some((i) => /em constru/i.test(i.label))).toBe(false);
  });
  it('a tela inicial: financeiro e leitura caem em Lançamentos Financeiros (a preferida), nao na primeira do menu ("Lançar › Pecuária"); o GESTOR, na Visão Geral (PERFIL-GESTOR-01); campo nao tem nenhuma; admin, a Visão Geral', () => {
    /* a busca sabe achar: a primeira do menu deles e' outra, e so' a preferida os mantem onde estavam */
    expect(PRODUCAO_FIN[0]).toBe('lancamentos-zoot');
    expect(nivelDaTela('financeiro', false, PRODUCAO_FIN[0])).toBe('editar');
    expect(TELA_DE_ENTRADA_PREFERIDA).toBe('financeiro-lanc');
    expect(primeiraTelaPermitida('financeiro', false)).toBe('financeiro-lanc');
    expect(primeiraTelaPermitida('gestor_cliente', false)).toBe('home');
    expect(primeiraTelaPermitida('leitura', false)).toBe('financeiro-lanc');
    expect(primeiraTelaPermitida('campo', false)).toBeNull();
    expect(primeiraTelaPermitida(null, false)).toBeNull();
    expect(primeiraTelaPermitida('admin_agroinblue', true)).toBe('home');
  });
  it('sem a tela preferida, vale a primeira permitida na ordem do menu', () => {
    // prova de que a busca sabe achar: o financeiro NAO tem 'mapa-pastos', e a primeira dele no menu e' "Lançar › Pecuária"
    expect(nivelDaTela('financeiro', false, 'mapa-pastos')).toBe('nao');
    expect(primeiraTelaPermitida('financeiro', false, 'mapa-pastos')).toBe('lancamentos-zoot');
    // o gestor tem a Visão Geral: ela vem antes de qualquer preferida (PERFIL-GESTOR-01)
    expect(primeiraTelaPermitida('gestor_cliente', false, 'mapa-pastos')).toBe('home');
    // FIN-VISAO-GERAL-01 PR 3 — a Visão Geral passou a ser a 1ª do Financeiro no menu (a PREFERIDA de entrada segue Lançamentos)
    expect(primeiraTelaPermitida('leitura', false, 'mapa-pastos')).toBe('fin-visao-geral');
    expect(primeiraTelaPermitida('campo', false, 'mapa-pastos')).toBeNull();
    expect(primeiraTelaPermitida('admin_agroinblue', true, 'mapa-pastos')).toBe('home');
  });
});

const lateral = () => render(<V2Sidebar activeSection="financeiro-lanc" onNavigate={vi.fn()} onDrawerToggle={vi.fn()} />);
const botoesDaLateral = () => within(screen.getByRole('navigation')).getAllByRole('button').map((b) => b.textContent?.trim());
const itensDoDrawer = (grupo: string) => {
  const { container, unmount } = render(<V2ContextDrawer grupoAtivo={grupo} activeSection="financeiro-lanc" onSelect={vi.fn()} onClose={vi.fn()} />);
  const r = { itens: Array.from(container.querySelectorAll('nav button, nav [aria-disabled="true"]')).map((b) => b.querySelector('span')?.textContent ?? ''),
    secoes: Array.from(container.querySelectorAll('nav [role="group"]')).map((s) => s.getAttribute('aria-label') ?? '') };
  unmount();
  return r;
};

describe('a lateral (V2Sidebar)', () => {
  it('financeiro (ACESSOS-FIN-01): Produção, Financeiro, Executivo e Cadastros — sem Visão Geral, sem Configurações, sem Planejamento, Auditoria e Validar', () => {
    lateral();
    expect(botoesDaLateral()).toEqual(['Produção', 'Financeiro', 'Executivo', 'Cadastros']);
    expect(itensDoDrawer('rebanho').itens).toEqual(ROTULOS_PRODUCAO_FIN);
  });
  it('leitura: so o grupo Financeiro', () => {
    como('leitura');
    lateral();
    expect(botoesDaLateral()).toEqual(['Financeiro']);
  });
  it('gestor (PERFIL-GESTOR-01): Visão geral + cinco grupos, com as telas dele — sem Auditoria, Validar e Configurações', () => {
    como('gestor_cliente');
    lateral();
    expect(botoesDaLateral()).toEqual(['Visão geral', 'Produção', 'Financeiro', 'Planejamento', 'Executivo', 'Cadastros']);
    expect(itensDoDrawer('planejamento').itens).toEqual(['Lançamentos META financeiro', 'Visão geral do planejamento']);
    expect(itensDoDrawer('rebanho').itens).toEqual(ROTULOS_PRODUCAO_GESTOR);
    expect(itensDoDrawer('financeiro').itens).toEqual([...ROTULOS_FINANCEIRO_FIN.slice(0, 9), 'Painel por período', ...ROTULOS_FINANCEIRO_FIN.slice(9)]);
    expect(itensDoDrawer('executivo').itens).toEqual(['PC-100', 'Fechamento do período', 'Indicadores', 'Evolução patrimonial', 'DRE']);
    expect(itensDoDrawer('cadastros').itens)
      .toEqual(['Fazendas e pastos', 'Contas bancárias', 'Fornecedores', 'Patrimônio', 'Produtores', 'Contabilidade', 'Safras', 'Locais de estoque', 'Dividendos']);
  });
  it('campo: nenhum item', () => {
    como('campo');
    lateral();
    expect(within(screen.getByRole('navigation')).queryAllByRole('button')).toEqual([]);
  });
  it('admin: tudo como antes — Visão Geral, todos os grupos na ordem, Configurações', () => {
    como('admin_agroinblue', true);
    lateral();
    expect(botoesDaLateral()).toEqual(['Visão geral', ...NAV_GRUPOS.map((g) => g.label), 'Configurações']);
  });
});

describe('o drawer (V2ContextDrawer)', () => {
  it('financeiro, grupo Financeiro: exatamente as nove telas dele; a secao continua com o cabecalho dela', () => {
    const d = itensDoDrawer('financeiro');
    expect(d.itens).toEqual(ROTULOS_FINANCEIRO_FIN);
    expect(d.secoes).toEqual(['Operação', 'Gestão']);
  });
  it('financeiro, Executivo e Cadastros: so as telas dele', () => {
    expect(itensDoDrawer('executivo').itens).toEqual(['PC-100', 'Evolução patrimonial', 'DRE']);
    expect(itensDoDrawer('cadastros').itens).toEqual(['Contas bancárias', 'Fornecedores', 'Patrimônio']);
  });
  it('leitura, grupo Financeiro: as tres do piloto, como antes', () => {
    como('leitura');
    expect(itensDoDrawer('financeiro').itens).toEqual(['Visão geral', 'Lançamentos financeiros', 'Conciliação bancária', 'Contas a pagar/receber']);
  });
  it('financeiro, grupo sem tela liberada (aberto por fora do menu): nenhuma secao, nenhum item', () => {
    for (const g of ['validar', 'planejamento', 'auditoria']) expect(itensDoDrawer(g)).toEqual({ itens: [], secoes: [] });
  });
  it('admin: todo grupo com todos os itens, como no NAV_GRUPOS, menos os "em construção" (L5) e os escondidos (PERFIL-GESTOR-01)', () => {
    como('admin_agroinblue', true);
    for (const g of NAV_GRUPOS) {
      expect(itensDoDrawer(g.id).itens).toEqual(semObraNemEscondido(g).flatMap((s) => s.itens.map((i) => i.label)));
    }
  });
});

describe('D5 no drawer (FOLHA-01 · PR B): a Folha só para quem o banco diz que tem a marca', () => {
  const comFolha = (ok: boolean) => ({ ...apiDaFolha('vera', { folhaOk: ok }) });
  const montarCom = (ok: boolean) => render(<FolhaApiProvider api={comFolha(ok)}>
    <V2ContextDrawer grupoAtivo="financeiro" activeSection="financeiro-lanc" onSelect={vi.fn()} onClose={vi.fn()} /></FolhaApiProvider>);
  it('financeiro com `folha_ok`: aparece depois de Recorrências', async () => {
    const { container } = montarCom(true);
    await waitFor(() => expect(within(container).getByText('Folha de pagamento')).toBeTruthy());
    const rotulos = Array.from(container.querySelectorAll('nav button span')).map((x) => x.textContent);
    expect(rotulos.indexOf('Folha de pagamento')).toBe(rotulos.indexOf('Recorrências') + 1);
  });
  it('financeiro sem `folha_ok`: nunca aparece', async () => {
    const { container } = montarCom(false);
    await new Promise((r) => setTimeout(r, 30));
    expect(within(container).queryByText('Folha de pagamento')).toBeNull();
  });
});

describe('a barra do celular (V2MobileNav)', () => {
  /* UI-VARREDURA-01 L5 (M3) — os três do meio iam para ids SEM tela; agora vão para telas que existem, e o dono do acesso filtra.
     Por isso o financeiro, que antes não tinha aba nenhuma (a barra sumia), passa a ver as duas liberadas para ele. */
  it('financeiro: só as abas de tela liberada para ele — Lançamentos (Lançar › Pecuária) e PC-100', () => {
    const ir = vi.fn();
    render(<V2MobileNav activeSection="financeiro-lanc" onNavigate={ir} />);
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Lançamentos', 'PC-100']);
    fireEvent.click(screen.getByRole('button', { name: 'Lançamentos' }));
    expect(ir).toHaveBeenCalledWith('lancamentos-zoot');
  });
  it('campo: nenhuma aba — a barra some', () => {
    como('campo');
    const { container } = render(<V2MobileNav activeSection="financeiro-lanc" onNavigate={vi.fn()} />);
    expect(container.querySelector('nav')).toBeNull();
  });
  it('admin: as cinco abas, cada uma para uma tela que existe', () => {
    como('admin_agroinblue', true);
    const ir = vi.fn();
    render(<V2MobileNav activeSection="home" onNavigate={ir} />);
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Home', 'Lançamentos', 'Planejamento', 'PC-100', 'Mais']);
    for (const b of screen.getAllByRole('button')) fireEvent.click(b);
    expect(ir.mock.calls.map((c) => c[0])).toEqual(['home', 'lancamentos-zoot', 'planejamento-home', 'painel-consultor', 'configuracoes']);
  });
});

/* ═══ PERFIL-GESTOR-01 — a matriz do gestor (Gabriel 16/11/2026) e a limpeza (esconder antes de apagar) ═══════════════════ */
describe('PERFIL-GESTOR-01 — gestor × tela e os escondidos', () => {
  it('a lista do dono é a da matriz aprovada (escrita à mão)', () => {
    expect([...TELAS_DO_GESTOR]).toEqual(['home', 'rebanho-home', 'mapa-pastos', 'mapa-geo-pastos', 'lotes', 'chuvas', 'chuvas-lancamento',
      'lancamentos-agricultura', 'painel-periodo', 'planejamento-home', 'lancamentos-meta-fin', 'fechamento-periodo', 'indicadores-zoot',
      'config-fazendas', 'produtores', 'contabilidade', 'safras', 'locais-estoque', 'dividendos', 'declaracao-orgao']);   // + REBANHO-ORGAO-01 F3 v3 (D3, Gabriel 27/11)
  });
  it('célula por célula: o gestor vê e edita; financeiro, campo e leitura NÃO abrem; admin edita; perfil nulo ou desconhecido, não', () => {
    for (const t of TELAS_DO_GESTOR) expect(`${t}:${PERFIS.map((p) => nivelDaTela(p, false, t)).join(',')}`).toBe(`${t}:editar,nao,nao,nao`);
    for (const t of TELAS_DO_GESTOR) {
      expect(nivelDaTela('admin_agroinblue', true, t)).toBe('editar');
      for (const p of [null, undefined, '', 'dono', 'admin_agroinblue']) expect(nivelDaTela(p, false, t)).toBe('nao');
    }
  });
  it('o que segue SÓ DO CONSULTOR: Plano de contas, os dois rateios, aliases, Auditoria, Validar, Configurações e as telas de META sem a trava — "nao" para o gestor', () => {
    const doGrupo = (g: string) => todosOsItens.filter((x) => x.grupo === g).map((x) => x.item.id);
    const doConsultor: V2Section[] = [...doGrupo('auditoria'), ...doGrupo('validar'), 'plano-contas', 'rateio-admin', 'rateio-adm', 'subcentro-aliases',
      'financeiro-dashboard', 'configuracoes', 'config-acessos', 'config-clientes', 'meta-gmd', 'meta-precos', 'areas-meta', 'lancamentos-meta-zoo'];
    /* a busca sabe achar: os grupos têm itens */
    expect(doConsultor.length).toBeGreaterThan(15);
    for (const t of doConsultor) expect(`${t}:${nivelDaTela('gestor_cliente', false, t)}`).toBe(`${t}:nao`);
  });
  it('os ESCONDIDOS: exatamente os 2; fora do menu para TODOS (inclusive o admin), mas a rota segue abrindo para o admin', () => {
    expect(todosOsItens.filter((x) => x.item.escondido).map((x) => x.item.id)).toEqual(ESCONDIDOS);
    for (const id of ESCONDIDOS) {
      for (const g of NAV_GRUPOS) for (const s of secoesVisiveis('admin_agroinblue', true, g)) expect(s.itens.some((i) => i.id === id), id).toBe(false);
      expect(nivelDaTela('admin_agroinblue', true, id)).toBe('editar');
      for (const p of PERFIS) expect(nivelDaTela(p, false, id)).toBe('nao');
    }
    /* a busca sabe achar: sem a marca, os dois estariam no drawer do admin */
    const financeiro = NAV_GRUPOS.find((g) => g.id === 'financeiro');
    expect(financeiro?.drawer.flatMap((s) => s.itens.map((i) => i.id))).toEqual(expect.arrayContaining(ESCONDIDOS));
  });
  it('o financeiro e o leitura NÃO mudaram com o PERFIL-GESTOR-01 (o menu deles é o de antes)', () => {
    expect(gruposVisiveis('financeiro', false).flatMap((g) => secoesVisiveis('financeiro', false, g).flatMap((s) => s.itens.map((i) => i.id))))
      .toEqual([...PRODUCAO_FIN, ...FINANCEIRO_FIN, ...EXECUTIVO_FIN, ...CADASTROS_FIN]);
    expect(nivelDaTela('financeiro', false, 'home')).toBe('nao');
    expect(primeiraTelaPermitida('financeiro', false)).toBe('financeiro-lanc');
  });
  it('celular do gestor: Home, Lançamentos, Planejamento e PC-100 — sem "Mais" (Configurações do admin)', () => {
    como('gestor_cliente');
    render(<V2MobileNav activeSection="home" onNavigate={vi.fn()} />);
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Home', 'Lançamentos', 'Planejamento', 'PC-100']);
  });
});

describe('a pagina de sem acesso (V2SemAcesso)', () => {
  it('com tela permitida: diz que nao ha acesso e leva a primeira permitida', () => {
    const ir = vi.fn();
    render(<V2SemAcesso primeira={{ rotulo: 'Lançamentos Financeiros', ir }} />);
    expect(screen.getByText('Você não tem acesso a esta tela')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Ir para Lançamentos Financeiros' }));
    expect(ir).toHaveBeenCalledTimes(1);
  });
  it('sem nenhuma tela permitida: o texto do administrador, e nenhum botao', () => {
    render(<V2SemAcesso primeira={null} />);
    expect(screen.getByText('Nenhuma tela liberada para o seu perfil. Fale com o administrador.')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('a rota (V2Index, lida da FONTE) e a decisao que ela consulta', () => {
  const fonte = readFileSync('src/v2/V2Index.tsx', 'utf8').replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  it('a decisao: secao nao liberada com perfil financeiro = sem acesso; liberada = a tela', () => {
    const semAcesso = (perfil: string | null, isAdmin: boolean, s: V2Section) => nivelDaTela(perfil, isAdmin, s) === 'nao';
    for (const s of ['home', 'mapa-pastos', 'meta-cenario', 'plano-contas', 'auditoria-anual', 'configuracoes', 'validar-precos', 'fluxo-caixa-meta'] as const) {
      expect(semAcesso('financeiro', false, s)).toBe(true);
      expect(semAcesso('admin_agroinblue', true, s)).toBe(false);
    }
    for (const s of [...PILOTO, 'operacoes-comerciais', TELA_OPERACAO_COMERCIAL, ...TELAS_DO_FINANCEIRO] as const) expect(semAcesso('financeiro', false, s)).toBe(false);
    /* para o campo, toda tela do financeiro segue sem acesso */
    for (const s of [...PILOTO, ...TELAS_DO_FINANCEIRO] as const) expect(semAcesso('campo', false, s)).toBe(true);
    for (const s of ['operacoes-comerciais', TELA_OPERACAO_COMERCIAL] as const) expect(semAcesso('leitura', false, s)).toBe(true);
  });
  it('um ponto so de decisao: `renderContent()` e chamada UMA vez, e so no ramo de quem tem acesso', () => {
    expect(fonte.match(/renderContent\(\)/g)).toHaveLength(2);          // a declaracao e a UNICA chamada
    expect(fonte).toContain("const semAcesso = nivelDaTela(perfilAcesso, isAdmin, section, { bpoAtivo }) === 'nao';");
    expect(fonte.replace(/\s+/g, ' ')).toMatch(/\{modoResumo \? painelDoResumo : semAcesso \? \( <V2SemAcesso primeira=\{primeiraPermitida \? \{ rotulo: rotuloDaSecao\(primeiraPermitida\)\.secao, ir: \(\) => navegarPeloMenu\(primeiraPermitida\) \} : null\} \/> \) : renderContent\(\)\}/);
  });
  it('a tela inicial: o efeito leva a primeira permitida quem esta na home (e so quem esta nela), e nao mexe com o admin', () => {
    const f = fonte.replace(/\s+/g, ' ');
    expect(f).toContain("if (isAdmin || !primeiraPermitida || primeiraPermitida === 'home') return;");
    expect(f).toContain("if (sectionRef.current === 'home') setSection(primeiraPermitida);");
    expect(f).toContain('}, [clienteAtual?.id, perfilAcesso, isAdmin, primeiraPermitida]);');
  });
  it('sem acesso, a barra nao oferece o atalho nem a sub-navegacao do Financeiro', () => {
    const f = fonte.replace(/\s+/g, ' ');
    expect(f).toContain('if (semAcesso) return undefined;');
    /* ACESSOS-FIN-01 — a faixa so' oferece as telas que a pessoa abre, e some se sobrar so' a propria */
    expect(f).toContain('{!semAcesso && !modoResumo && SUBNAV_FINANCEIRO.some((o) => o.id === section) && SUBNAV_FINANCEIRO.filter((o) => podeAbrirTela(o.id)).length > 1 && (');
    expect(f).toContain('{SUBNAV_FINANCEIRO.filter((o) => podeAbrirTela(o.id)).map(({ id, label }) => (');
    expect(f).toContain("const podeAbrirTela = (s: V2Section): boolean => nivelDaTela(perfilAcesso, isAdmin, s, { bpoAtivo }) !== 'nao';");
    /* das quatro da faixa o financeiro so' tem o Fluxo Caixa: para ele a faixa some; para o admin, as quatro */
    const DA_FAIXA = ['financeiro-dashboard', 'fluxo-caixa', 'rateio-adm', 'importacao-extratos'] as const;
    for (const id of DA_FAIXA) expect(f).toContain(`{ id: '${id}',`);
    expect(DA_FAIXA.filter((s) => nivelDaTela('financeiro', false, s) !== 'nao')).toEqual(['fluxo-caixa']);
    expect(DA_FAIXA.filter((s) => nivelDaTela(null, true, s) !== 'nao')).toHaveLength(4);
  });
  it('nenhum componente decide por conta propria: menu e rota so importam o dono', () => {
    for (const arq of ['src/v2/components/V2Sidebar.tsx', 'src/v2/components/V2ContextDrawer.tsx', 'src/v2/components/V2MobileNav.tsx', 'src/v2/V2Index.tsx']) {
      /* sem os comentarios: eles NOMEIAM a marca e a matriz para dizer de quem sao */
      const src = readFileSync(arq, 'utf8').replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
      expect(src).toContain("from '@/v2/lib/acessoTelas'");
      expect(src).not.toContain('liberadaClientes');
      expect(src).not.toContain('MATRIZ_ACESSO');
    }
  });
});
