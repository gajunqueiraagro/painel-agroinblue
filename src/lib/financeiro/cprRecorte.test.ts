/**
 * CPR-PERIODO-VENCIDOS-01 — o dono do recorte de Contas a Pagar e Receber.
 * Tabela de casos da função pura + o contrato da tela lido da FONTE (a tela não se monta em teste: a consulta é do hook).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  periodoDoAtalho, baldeDaConta, recortarCpr, ramoDaConsultaCpr, somarDiasIso, diasEntre, liquidoEmAberto, doSegmentoCpr,
  tituloDoGrupoVencidos, centavosDaConta, contaDaConta, daContaCpr, resumoPorContaCpr, contasDaFaixaCpr, SEM_CONTA, type ContaCpr,
  ancorasDoCaixaCpr, vencidoAnteriorAConciliacao, ordenarDoDiaCpr, serieDoSaldoCpr, linhasDoSaldoCpr,
  pontasCpr, chaveDaLinhaCpr, ehPagarCpr, ehReceberCpr, ehTransferenciaCpr, pontaForaDoCaixaCpr,
  resumoPorSemanaCpr, saldoPorContaCpr, rodapeDoPeriodoCpr,
} from '@/lib/financeiro/cprRecorte';

const HOJE = '2026-10-05';
let n = 0;
const conta = (venc: string | null, valor: number, o: Partial<ContaCpr> = {}): ContaCpr => ({
  id: `c${String(++n).padStart(3, '0')}`, data_vencimento: venc, data_pagamento: null, status_transacao: 'programado', tipo_operacao: '2-Saídas', valor, ...o,
});
const MES = periodoDoAtalho('atual', HOJE);
/* P106 — o atalho "30 dias" saiu; a janela hoje → hoje+30 segue como período dos casos (um "Escolher datas") */
const D30 = { de: HOJE, ate: somarDiasIso(HOJE, 30) };

describe('os atalhos — datas locais, em texto', () => {
  it('P106 — Mês anterior / atual / futuro = o mês inteiro; a virada do ano é do calendário', () => {
    expect(MES).toEqual({ de: '2026-10-01', ate: '2026-10-31' });
    expect(D30).toEqual({ de: '2026-10-05', ate: '2026-11-04' });
    /* hoje 26/10 (o print do Gabriel) */
    expect(periodoDoAtalho('anterior', '2026-10-26')).toEqual({ de: '2026-09-01', ate: '2026-09-30' });
    expect(periodoDoAtalho('atual', '2026-10-26')).toEqual({ de: '2026-10-01', ate: '2026-10-31' });
    expect(periodoDoAtalho('futuro', '2026-10-26')).toEqual({ de: '2026-11-01', ate: '2026-11-30' });
    /* virada do ano nos dois sentidos, e fevereiro bissexto */
    expect(periodoDoAtalho('anterior', '2027-01-15')).toEqual({ de: '2026-12-01', ate: '2026-12-31' });
    expect(periodoDoAtalho('futuro', '2026-12-31')).toEqual({ de: '2027-01-01', ate: '2027-01-31' });
    expect(periodoDoAtalho('atual', '2028-02-10')).toEqual({ de: '2028-02-01', ate: '2028-02-29' });
    expect(periodoDoAtalho('anterior', '2028-03-31')).toEqual({ de: '2028-02-01', ate: '2028-02-29' });
    expect(periodoDoAtalho('futuro', '2028-01-31')).toEqual({ de: '2028-02-01', ate: '2028-02-29' });
  });
  it('a aritmética de dias não usa o relógio nem o fuso', () => {
    expect(somarDiasIso('2026-10-31', 1)).toBe('2026-11-01');
    expect(somarDiasIso('2026-03-01', -1)).toBe('2026-02-28');
    expect(diasEntre('2025-08-31', HOJE)).toBe(400);
    expect(readFileSync(resolve(__dirname, 'cprRecorte.ts'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')).not.toContain('toISOString');
  });
});

describe('os baldes — cada conta em exatamente um', () => {
  it('a tabela', () => {
    const casos: [string, ContaCpr, ReturnType<typeof baldeDaConta>][] = [
      ['hoje é do período, não vencida', conta(HOJE, 10), 'periodo'],
      ['ontem é vencida', conta('2026-10-04', 10), 'vencido'],
      ['vencida há 400 dias', conta('2025-08-31', 10), 'vencido'],
      ['último dia do período', conta('2026-11-04', 10), 'periodo'],
      ['um dia depois do período', conta('2026-11-05', 10), 'fora'],
      ['sem vencimento', conta(null, 10), 'sem_vencimento'],
      ['realizada no período', conta('2026-10-10', 10, { status_transacao: 'realizado', data_pagamento: '2026-10-10' }), 'paga'],
      ['realizada e vencida no calendário', conta('2026-09-01', 10, { status_transacao: 'realizado', data_pagamento: '2026-09-01' }), 'paga'],
      ['em aberto no status, mas com data de pagamento', conta('2026-09-01', 10, { data_pagamento: '2026-09-01' }), 'paga'],
      ['previsto e agendado contam como em aberto', conta('2026-10-20', 10, { status_transacao: 'agendado' }), 'periodo'],
    ];
    for (const [nome, c, esperado] of casos) expect(baldeDaConta(c, D30, HOJE), nome).toBe(esperado);
  });
  it('"de" no passado: o que está entre "de" e ontem e em aberto é VENCIDO, uma vez só', () => {
    const c = conta('2026-10-02', 100);
    expect(baldeDaConta(c, MES, HOJE)).toBe('vencido');
    const r = recortarCpr([c, conta('2026-10-20', 50)], { periodo: MES, hoje: HOJE });
    expect(r.vencidos.pagar).toEqual({ valor: 100, contas: 1 });
    expect(r.periodoSoma.pagar).toEqual({ valor: 50, contas: 1 });
    expect(r.total.pagar).toEqual({ valor: 150, contas: 2 });
  });
  it('"de" no futuro: entre hoje e "de" é ANTES DO PERÍODO (passa pelo saldo, não é listada); depois de "até", fora', () => {
    expect(baldeDaConta(conta('2026-10-10', 1), { de: '2026-10-15', ate: '2026-10-31' }, HOJE)).toBe('antes_do_periodo');
    expect(baldeDaConta(conta(HOJE, 1), { de: '2026-10-15', ate: '2026-10-31' }, HOJE)).toBe('antes_do_periodo');
    expect(baldeDaConta(conta('2026-11-01', 1), { de: '2026-10-15', ate: '2026-10-31' }, HOJE)).toBe('fora');
  });
});

describe('cartões e total — uma função, os mesmos dados', () => {
  const linhas = [
    conta('2025-08-31', 1000.10),                                              // vencida há 400 dias, a pagar
    conta('2026-10-04', 200.20, { tipo_operacao: '1-Entradas' }),              // vencida ontem, a receber
    conta(HOJE, 300.30),                                                       // hoje, a pagar
    conta('2026-10-20', 0.1), conta('2026-10-21', 0.2),                        // 0,1 + 0,2 = 0,30 exato
    conta('2026-11-01', 5000, { tipo_operacao: '1-Entradas' }),                // período, a receber
    conta('2026-10-10', 999, { status_transacao: 'realizado', data_pagamento: '2026-10-09' }),   // paga: fora dos totais
    conta(null, 77),                                                           // sem vencimento
    conta('2026-12-25', 4000),                                                 // fora do período
    conta('2026-10-12', 50, { tipo_operacao: '3-Transferências' }),            // transferência sem conta e sem âncora: as pontas ficam fora do caixa e não somam
  ];
  const r = recortarCpr(linhas, { periodo: D30, hoje: HOJE });
  it('vencidos, período, saldo do período (sem vencidos) e total', () => {
    expect(r.vencidos.pagar).toEqual({ valor: 1000.10, contas: 1 });
    expect(r.vencidos.receber).toEqual({ valor: 200.20, contas: 1 });
    expect(r.vencidos.maisAntiga).toBe('2025-08-31');
    expect(r.vencidos.diasDaMaisAntiga).toBe(400);
    expect(r.periodoSoma.pagar).toEqual({ valor: 300.60, contas: 3 });
    expect(r.periodoSoma.receber).toEqual({ valor: 5000, contas: 1 });
    expect(r.periodoSoma.saldo).toBe(4699.40);
    expect(r.total.pagar).toEqual({ valor: 1300.70, contas: 4 });
    expect(r.total.receber).toEqual({ valor: 5200.20, contas: 2 });
    expect(r.total.ambos).toEqual({ valor: 3899.50, contas: 6 });
    expect(r.pagas.length).toBe(1);
    expect(r.semVencimento.pagar).toEqual({ valor: 77, contas: 1 });
  });
  it('CPR-AJUSTES-20-10b: em período que NÃO está encerrado o vencido está na lista e no total; nada vai para "Saem hoje"', () => {
    expect(r.vencidosNaLista).toBe(true);
    expect(r.saemHoje.linhas).toEqual([]);
  });
  it('CPR-AJUSTES-20-10c: no período ENCERRADO o vencido sai do total (sai hoje, depois dele) e o do período vai para "Saem hoje"', () => {
    const enc = recortarCpr(linhas, { periodo: { de: '2026-09-01', ate: '2026-09-30' }, hoje: HOJE });
    expect(enc.vencidosNaLista).toBe(false);
    expect(enc.vencidosNoRodape).toBe(false);
    expect(enc.vencidos.pagar).toEqual(r.vencidos.pagar);              // o cartão segue dizendo o valor
    expect(enc.total.pagar).toEqual({ valor: 0, contas: 0 });
    for (const l of enc.saemHoje.linhas) expect((l.data_vencimento ?? '') >= '2026-09-01' && (l.data_vencimento ?? '') <= '2026-09-30').toBe(true);
  });
  it('a soma dos grupos da lista = o total, ao centavo, nos três segmentos', () => {
    for (const seg of ['pagar', 'receber', 'ambos'] as const) {
      const grupoVencidos = r.vencidos.linhas.filter(l => doSegmentoCpr(l, seg));
      const porDia = new Map<string, ContaCpr[]>();
      for (const l of [...r.periodoSoma.linhas, ...r.pagas].filter(x => doSegmentoCpr(x, seg))) {
        porDia.set(l.data_vencimento ?? '', [...(porDia.get(l.data_vencimento ?? '') ?? []), l]);
      }
      const centavos = (v: number) => Math.round(v * 100);
      const soma = centavos(liquidoEmAberto(grupoVencidos)) + Array.from(porDia.values()).reduce((t, g) => t + centavos(liquidoEmAberto(g)), 0);
      const esperado = seg === 'pagar' ? -centavos(r.total.pagar.valor) : centavos(r.total[seg].valor);
      expect(soma, seg).toBe(esperado);
    }
  });
  it('nunca arredonda: centavos inteiros, e zero é zero', () => {
    expect(centavosDaConta({ valor: '1234567.89' })).toBe(123456789);
    expect(centavosDaConta({ valor: -0.07 })).toBe(7);
    const z = recortarCpr([], { periodo: D30, hoje: HOJE });
    expect(z.periodoSoma.pagar).toEqual({ valor: 0, contas: 0 });
    expect(z.periodoSoma.saldo).toBe(0);
    expect(z.vencidos.maisAntiga).toBeNull();
  });
  it('o resultado não depende da ordem em que as linhas chegam', () => {
    const inv = recortarCpr([...linhas].reverse(), { periodo: D30, hoje: HOJE });
    expect({ ...inv, vencidos: { ...inv.vencidos }, pagas: [], semVencimento: null })
      .toEqual({ ...r, vencidos: { ...r.vencidos }, pagas: [], semVencimento: null });
  });
});

describe('a consulta e as frases', () => {
  it('uma busca: período ∪ vencidos EM ABERTO de qualquer idade ∪ sem vencimento', () => {
    expect(ramoDaConsultaCpr(D30, HOJE)).toBe(
      'and(data_vencimento.gte.2026-10-05,data_vencimento.lte.2026-11-04),'
      + 'and(data_vencimento.lt.2026-10-05,status_transacao.in.(previsto,programado,agendado),data_pagamento.is.null),'
      + 'data_vencimento.is.null,'
      /* P152: a paga NO PERÍODO pelo dia do pagamento (vencimento fora dele) */
      + 'and(data_pagamento.gte.2026-10-05,data_pagamento.lte.2026-11-04)');
    /* "de" no futuro: a busca começa em HOJE (o que vence entre hoje e "de" passa pelo saldo); "de" no passado: em "de" */
    expect(ramoDaConsultaCpr({ de: '2026-10-20', ate: '2026-10-31' }, HOJE)).toContain('and(data_vencimento.gte.2026-10-05,data_vencimento.lte.2026-10-31)');
    expect(ramoDaConsultaCpr(MES, HOJE)).toContain('and(data_vencimento.gte.2026-10-01,data_vencimento.lte.2026-10-31)');
  });
  it('o título do grupo e o rótulo do total', () => {
    expect(tituloDoGrupoVencidos(12, 87)).toBe('Vencidos · 12 contas · a mais antiga há 87 dias');
    expect(tituloDoGrupoVencidos(1, 1)).toBe('Vencidos · 1 conta · a mais antiga há 1 dia');
  });
});

describe('CPR-CONTA-01 — filtro e resumo por conta, no mesmo dono', () => {
  const tela2 = readFileSync(resolve(__dirname, '../../components/financeiro-v2/ContasPagarReceberTab.tsx'), 'utf8');
  const sai = (venc: string | null, valor: number, ct: string | null, o: Partial<ContaCpr> = {}) => conta(venc, valor, { conta_bancaria_id: ct, conta_destino_id: null, ...o });
  const entra = (venc: string | null, valor: number, ct: string | null, o: Partial<ContaCpr> = {}) => conta(venc, valor, { tipo_operacao: '1-Entradas', conta_destino_id: ct, conta_bancaria_id: null, ...o });
  const linhas = [
    sai('2025-08-31', 1000.10, 'A'), sai('2026-10-04', 0.1, 'B'), sai('2026-10-03', 0.2, null),     // vencidos a pagar: A, B e sem conta
    entra('2026-10-01', 200.20, 'A'),                                                              // vencido a receber, conta A (pelo destino)
    sai(HOJE, 300.30, 'A'), sai('2026-10-20', 50, 'B'), sai('2026-10-21', 12000, null),             // período a pagar
    entra('2026-11-01', 5000, 'B'), entra('2026-10-30', 70, null),                                  // período a receber
    sai('2026-10-10', 999, 'A', { status_transacao: 'realizado', data_pagamento: '2026-10-09' }),   // paga
    sai('2026-12-25', 4000, 'C'),                                                                   // fora do período: a conta C não entra no resumo
  ];
  const op = { periodo: D30, hoje: HOJE };
  const todas = recortarCpr(linhas, op);
  const c = (v: number) => Math.round(v * 100);
  it('a conta de cada lançamento é a da DIREÇÃO: entrada pelo destino, saída pela bancária', () => {
    expect(contaDaConta(entra(HOJE, 1, 'X'))).toBe('X');
    expect(contaDaConta(sai(HOJE, 1, 'Y'))).toBe('Y');
    expect(contaDaConta(conta(HOJE, 1, { tipo_operacao: '1-Entradas', conta_bancaria_id: 'Y', conta_destino_id: null }))).toBeNull();
    expect(daContaCpr(sai(HOJE, 1, null), SEM_CONTA)).toBe(true);
    expect(daContaCpr(sai(HOJE, 1, 'Y'), SEM_CONTA)).toBe(false);
    expect(daContaCpr(sai(HOJE, 1, 'Y'), null)).toBe(true);
  });
  it('a soma das contas (com "sem conta") = o total de Todas, ao centavo — vencidos, a pagar e a receber', () => {
    const chaves = ['A', 'B', 'C', SEM_CONTA];
    const por = chaves.map(k => recortarCpr(linhas, { ...op, conta: k }));
    const soma = (f: (r: typeof todas) => number) => por.reduce((t, r) => t + c(f(r)), 0);
    expect(soma(r => r.vencidos.pagar.valor)).toBe(c(todas.vencidos.pagar.valor));
    expect(soma(r => r.vencidos.receber.valor)).toBe(c(todas.vencidos.receber.valor));
    expect(soma(r => r.periodoSoma.pagar.valor)).toBe(c(todas.periodoSoma.pagar.valor));
    expect(soma(r => r.periodoSoma.receber.valor)).toBe(c(todas.periodoSoma.receber.valor));
    expect(soma(r => r.total.pagar.valor)).toBe(c(todas.total.pagar.valor));
    expect(por.reduce((t, r) => t + r.total.pagar.contas + r.total.receber.contas, 0)).toBe(todas.total.ambos.contas);
    /* cada linha em exatamente uma conta */
    for (const l of linhas) expect(chaves.filter(k => daContaCpr(l, k)).length).toBe(1);
  });
  it('conta filtrada devolve só as dela', () => {
    const a = recortarCpr(linhas, { ...op, conta: 'A' });
    expect(a.vencidos.pagar).toEqual({ valor: 1000.10, contas: 1 });
    expect(a.vencidos.receber).toEqual({ valor: 200.20, contas: 1 });
    expect(a.periodoSoma.pagar).toEqual({ valor: 300.30, contas: 1 });
    expect(a.pagas.length).toBe(1);
    expect([...a.vencidos.linhas, ...a.periodoSoma.linhas, ...a.pagas].every(l => contaDaConta(l) === 'A')).toBe(true);
    const sem = recortarCpr(linhas, { ...op, conta: SEM_CONTA });
    expect(sem.total.pagar).toEqual({ valor: 12000.20, contas: 2 });
    expect(sem.periodoSoma.receber).toEqual({ valor: 70, contas: 1 });
  });
  it('o resumo: maior valor a pagar primeiro, "sem conta" NUNCA escondida, e a soma é o total de Todas', () => {
    const r = resumoPorContaCpr(linhas, op);
    expect(r.map(x => x.conta)).toEqual([SEM_CONTA, 'A', 'B']);
    expect(r.map(x => x.pagar)).toEqual([{ valor: 12000.20, contas: 2 }, { valor: 1300.40, contas: 2 }, { valor: 50.10, contas: 2 }]);
    expect(r.reduce((t, x) => t + c(x.pagar.valor), 0)).toBe(c(todas.total.pagar.valor));
    expect(r.reduce((t, x) => t + x.pagar.contas, 0)).toBe(todas.total.pagar.contas);
    expect(r.reduce((t, x) => t + c(x.receber.valor), 0)).toBe(c(todas.total.receber.valor));
  });
  it('a FAIXA não desenha conta com a pagar zero (nem a conta no "+N"); o seletor continua com ela, com R$ 0,00 e a contagem real', () => {
    const soReceber = [...linhas, entra('2026-10-15', 900, 'R')];
    const r = resumoPorContaCpr(soReceber, op);
    expect(r.find(x => x.conta === 'R')).toMatchObject({ pagar: { valor: 0, contas: 0 }, receber: { valor: 900, contas: 1 } });
    expect(contasDaFaixaCpr(r).map(x => x.conta)).toEqual([SEM_CONTA, 'A', 'B']);
    expect(contasDaFaixaCpr(r).every(x => x.pagar.valor > 0)).toBe(true);
    /* CPR-REGUA-04 (1): a faixa "A pagar por conta" SAIU da tela (a regra `contasDaFaixaCpr` fica, sem tela) */
    expect(tela2).not.toContain('contasNaFaixa');
    /* PASSO 8 do FIN-FINANC-28: o seletor e' o da casa COM BUSCA — as opcoes sao o resumo do dono, uma por conta */
    expect(tela2).toContain('...resumoContas.map((c) => ({ value: c.conta, label: nomeConta(c.conta), hint: `${formatMoeda(c.pagar.valor)} · ${c.pagar.contas}` }))');
  });
  it('CPR-AJUSTES-20-10b: o resumo não muda com a caixa num período que inclui hoje; a soma das contas segue o total', () => {
    const r = resumoPorContaCpr(linhas, { ...op });
    expect(r).toEqual(resumoPorContaCpr(linhas, op));
    expect(r.reduce((t, x) => t + c(x.pagar.valor), 0)).toBe(c(recortarCpr(linhas, { ...op }).total.pagar.valor));
    /* conta que só tem VENCIDO: entra no resumo, com a caixa ligada ou desligada (o vencido entra no saldo) */
    const comD = [...linhas, sai('2026-09-01', 7, 'D')];
    expect(resumoPorContaCpr(comD, op).find(x => x.conta === 'D')?.pagar).toEqual({ valor: 7, contas: 1 });
    expect(resumoPorContaCpr(comD, { ...op }).find(x => x.conta === 'D')?.pagar).toEqual({ valor: 7, contas: 1 });
  });
});

describe('a tela só renderiza o dono (lido da fonte)', () => {
  const tela = readFileSync(resolve(__dirname, '../../components/financeiro-v2/ContasPagarReceberTab.tsx'), 'utf8');
  const fluxo = readFileSync(resolve(__dirname, '../../components/financeiro-v2/CprFluxoPrevisto.tsx'), 'utf8');
  it('a consulta e a chave de cache não dependem da visão', () => {
    const chave = /queryKey: \['cpr-lancs',[^\]]*\]/.exec(tela)?.[0] ?? '';
    expect(chave).toContain('periodo.de, periodo.ate');
    expect(chave).not.toContain('visao');
    expect(tela).toContain('const ramo = ramoDaConsultaCpr(periodo, hojeIso);');
    expect(tela).not.toMatch(/ramoDoHorizonte|limiteDoHorizonte/);
  });
  it('os cartões e o total leem `recorte`; nenhuma soma de `linhas` na tela', () => {
    expect(tela).toContain('recortarCpr(linhas, { periodo, hoje: hojeIso, ancoras, estimadas, cartoes })');  // P82: os cartões do banco
    /* CPR-TRANSFERENCIAS-NO-FLUXO-01: os cartões leem `recorte.cartoes` (só contas, sem as pontas de transferência) */
    for (const campo of ['recorte.cartoes.vencidos.pagar.valor', 'recorte.cartoes.periodo.pagar.valor', 'recorte.cartoes.periodo.receber.valor', 'rodapeDoPeriodoCpr(recorte, serie)', 'serie.fim', 'serie.menor']) {
      expect(tela, campo).toContain(campo);
    }
    expect(tela).not.toMatch(/linhas\.filter\([^)]*\)\.reduce\(/);
    expect(tela).not.toMatch(/totalPagar|totalReceber/);
  });
  it('saíram Vencidos, 7 dias, 90 dias e Tudo; "Banco" virou "Conta"; o total é fixo, fora da rolagem', () => {
    expect(tela).not.toMatch(/rotulo: '(Vencidos|7 dias|90 dias|Tudo)'/);
    expect(tela).toContain(">Conta</span>");
    expect(tela).not.toContain(">Banco</span>");
    expect(tela.indexOf('testId="cpr-total"')).toBeGreaterThan(tela.indexOf('overflow-auto rolagem-fina'));
    /* o rodapé é navy, 26px e `sticky bottom-0` DENTRO do scrollport (as colunas de valor alinham com as linhas) */
    /* CPR-LAYOUT-03 (ponto 7): o fim do período a 12px negrito, fundo azul claro e filete navy em cima (a cor do saldo lê nele) */
    expect(tela).toMatch(/testId="cpr-total" regua=\{regua\}\s+className=\{cn\('sticky bottom-0 z-20 h-\[24px\] border-t-2 border-t-primary text-\[10px\] font-bold text-primary', FUNDO_FIM\)\}/);
    /* CPR-SEM-CORTE-01: UM scrollport só — a lista rola nos dois eixos (overflow-auto), nenhum outro rola na vertical */
    expect(Array.from(tela.matchAll(/overflow-y-auto/g)).length).toBe(0);
    expect(Array.from(tela.matchAll(/overflow-auto rolagem-fina/g)).length).toBe(1);
  });
  it('CPR-CONTA-01: o filtro entra no dono e chega a tudo — cartões, lista, total, gráfico, caixa e cabeçalho', () => {
    /* CPR-LAYOUT-04: as linhas chegam ao dono já pelos filtros da tela (Origem · Forma · Pagamento) */
    expect(tela).toContain('recortarCpr(linhasDoRecorte, { periodo, hoje: hojeIso, conta: contaSel, ancoras, estimadas, cartoes })');
    expect(tela).toContain('resumoPorContaCpr(linhas, { periodo, hoje: hojeIso, contaEscolhida: contaSel, comRealizado })');
    /* o gráfico desenha o que sai do MESMO recorte filtrado, e parte do saldo da MESMA conta */
    expect(tela).toContain('const doFluxo = useMemo(() => linhasDoSaldoCpr(recorte), [recorte]);');
    expect(tela).toContain('linhas={doFluxo}');
    expect(tela).toContain("contas: caixaTodas.argumentos.contas.filter((c) => c.id === contaSel)");
    /* o cartão do caixa DIZ de quem é o número: a conta, ou "todas as contas" quando o filtro não é uma conta */
    expect(tela).toContain("rotulo={caixaDeUmaConta ? `Caixa · ${nomeConta(contaSel)}` : contaSel === SEM_CONTA ? 'Caixa · todas as contas' : 'Caixa'}");
    /* o nome da conta no cabeçalho enquanto o filtro está ligado */
    expect(tela).toMatch(/\{contaSel != null && \(\s*<span data-testid="cpr-conta-no-cabecalho"/);
    /* CPR-REGUA-04 (1): a faixa do resumo por conta SAIU (o filtro de conta é o seletor); a coluna Conta lê a conta pela direção */
    expect(tela).not.toContain('data-testid="cpr-resumo-contas"');
    expect(tela).toContain('conta: ${nomeConta(contaDaConta(l))}');   // a Conta saiu da grade: mora no `title` da Descrição
    expect(tela).not.toContain('nomeConta(l.conta_bancaria_id)');
    /* nenhuma consulta nova: a tela continua com as mesmas três chaves de cache */
    /* MOBILE-01: `cpr-caixa` e `cpr-cartoes` foram MOVIDAS (verbatim) para `useCaixaDoCliente` — o Início do celular lê o mesmo; as chaves
       contam a tela + o hook dela, e seguem as mesmas */
    const telaEHook = tela + readFileSync(resolve(__dirname, '../../hooks/useCaixaDoCliente.ts'), 'utf8');
    expect(Array.from(new Set(Array.from(telaEHook.matchAll(/queryKey: \['(cpr-[a-z]+)'/g)).map(m => m[1]))).sort())
      /* REC-VALOR-CERTO-02: entrou UMA leitura por cliente (`cpr-estimadas`, o conjunto dos lançamentos ainda estimados) — a view da
         lista não expõe `recorrencia_id` nem a marca do valor do mês. Continua sem consulta por linha. */
      /* P82: entrou `cpr-cartoes` (os cartões e o saldo deles, do banco: `fn_cpr_cartoes`), uma leitura por cliente */
      /* P152: entrou `cpr-recorrencias` (o `recorrencia_id` dos ids JÁ visíveis, para o selo R — a view não o traz), um `.in()` */
      /* CPR-LAYOUT-04: entrou `cpr-pronto` (a `fn_pronto_para_pagar_dos` dos ids JÁ visíveis, SÓ com o filtro Pagamento ligado) */
      .toEqual(['cpr-anexos', 'cpr-caixa', 'cpr-cartoes', 'cpr-estimadas', 'cpr-lancs', 'cpr-pronto', 'cpr-recorrencias']);
  });
  it('o cartão tem 40px e o valor não corta; o gráfico começa em "de"', () => {
    expect(tela).toContain("'flex min-w-0 h-[40px] items-center gap-1 rounded-md border border-l-[3px] px-1 py-[3px]'");
    /* NENHUM VALOR CORTA NEM FICA SÓ EM `title`: todo valor é `whitespace-nowrap`, sem `truncate`; 12px e a grade são os medidos a
       1.126px com "−R$ 99.999.999,99" nos OITO valores (cinco totais, o "a receber" dos vencidos e as duas linhas do caixa) */
    /* CPR-REGUA-01 (UI-FONTES-REGUA-01): o valor do cartão a 15 (era 12); o gate de tela mede o pior valor a 1.126 */
    expect(tela).toMatch(/data-valor-do-cartao\n\s+className=\{cn\('whitespace-nowrap text-\[15px\] font-semibold leading-\[20px\] tabular-nums', classeValor\)\}/);
    /* UI-CLEAN-01 (8, D2, Gabriel 15:42): os cartões numa LINHA de 26px (o mesmo CardResumo, `emLinha`) */
    expect(tela).toContain('flex min-h-[26px] flex-wrap items-stretch whitespace-nowrap rounded-md border border-border bg-card'); /* quebra, nunca corta (gate 05/12) */
    /* rótulos curtos, que não cortam; o período fica só na barra 1 e o nome completo no `title` */
    for (const r of ['rotulo="Vencidos"', 'rotulo="A pagar"', 'rotulo="A receber"', 'rotulo="Mínimo"']) expect(tela, r).toContain(r);
    expect(tela).not.toMatch(/rotulo="(A pagar no período|A receber no período|Saldo do período|Saldo em caixa)"/);
    const cartao = tela.slice(tela.indexOf('function CardResumo('), tela.indexOf('function CelValor('));
    expect(cartao.match(/data-valor-do-cartao/g)?.length).toBe(4); /* o cartão e a sua versão em linha (UI-CLEAN-01) */
    expect(cartao).toContain("<div key={i} title={l.title} className={cn('whitespace-nowrap', l.classe ?? 'text-muted-foreground')}>");
    /* CPR-SEM-CORTE-01 (CPR-AJUSTES-20-10): nada de "…" — o rótulo que não cabe ROLA dentro do lugar dele */
    expect(cartao).not.toMatch(/truncate/);
    expect(cartao).toContain('<span className="uma-linha-que-rola min-w-0">{rotulo}</span>');
    expect(cartao).toMatch(/\{contagem && <span className=\{cn\('shrink-0 whitespace-pre tabular-nums', classeContagem\)\}/);   // a contagem é número: não corta
    /* o cartão Vencidos mostra os dois lados À VISTA (a receber em verde, só quando > 0); o do caixa, corrente e investido em duas linhas */
    expect(tela).toContain("lado={recorte.cartoes.vencidos.receber.valor > 0");
    expect(tela).toContain("rotulo: n.rotulo === 'Corrente' ? 'corr.' : 'inv.',");
    expect(tela).not.toMatch(/extraTitle|classeExtra/);
    expect(tela).toContain('inicio={periodo.de}');
    expect(fluxo).toContain('const inicioDesenho = inicio < hoje ? inicio : hoje;');
    expect(fluxo).not.toContain('d.setUTCMonth(d.getUTCMonth() - 1)');
  });
});

/* ─── CPR-SALDO-DIA-01 — o vencido que conta no saldo, a série do saldo e o contrato da tela ─────────────────────────── */
describe('CPR-AJUSTES-20-10 — todo vencido em aberto conta no saldo de hoje (substitui a D1/D2 do CPR-SALDO-DIA-01)', () => {
  const ANC = new Map([['A', '2026-09-30'], ['B', '2026-08-31']]);
  const sai = (venc: string, valor: number, c: string | null) => conta(venc, valor, { conta_bancaria_id: c });
  const entra = (venc: string, valor: number, c: string | null) => conta(venc, valor, { tipo_operacao: '1-Entradas', conta_destino_id: c });
  it('a marca "anterior à conciliação" = vencimento NO DIA ou ANTES da âncora da conta DA LINHA (só informa)', () => {
    expect(vencidoAnteriorAConciliacao(sai('2026-10-01', 1, 'A'), ANC)).toBe(false);
    expect(vencidoAnteriorAConciliacao(sai('2026-09-30', 1, 'A'), ANC)).toBe(true);   // no dia da âncora: o extrato já cobria
    expect(vencidoAnteriorAConciliacao(sai('2026-09-15', 1, 'A'), ANC)).toBe(true);
    /* a MESMA data é anterior na conta A (âncora 30/09) e não na B (âncora 31/08): a âncora é por conta */
    expect(vencidoAnteriorAConciliacao(sai('2026-09-15', 1, 'B'), ANC)).toBe(false);
    /* a conta da entrada é a de DESTINO */
    expect(vencidoAnteriorAConciliacao(entra('2026-09-15', 1, 'B'), ANC)).toBe(false);
    expect(vencidoAnteriorAConciliacao(conta('2026-09-15', 1, { tipo_operacao: '1-Entradas', conta_bancaria_id: 'B', conta_destino_id: 'A' }), ANC)).toBe(true);
    /* sem conta, conta sem âncora, sem mapa: não há extrato conciliado a dizer nada */
    expect(vencidoAnteriorAConciliacao(sai('2026-09-15', 1, null), ANC)).toBe(false);
    expect(vencidoAnteriorAConciliacao(sai('2026-09-15', 1, 'CARTAO'), ANC)).toBe(false);
    expect(vencidoAnteriorAConciliacao(sai('2026-09-15', 1, 'A'), undefined)).toBe(false);
  });
  it('TODOS os vencidos contam (o anterior à conciliação inclusive); "anteriores" é só o subconjunto marcado', () => {
    const linhas = [sai('2026-10-02', 100.10, 'A'), sai('2026-09-10', 200.20, 'A'), sai('2026-09-10', 300.30, 'B'), entra('2026-10-03', 50.05, 'A'),
      entra('2026-08-01', 70.07, 'B'), sai('2026-10-01', 9.99, null), sai('2026-10-20', 1000, 'A')];
    const r = recortarCpr(linhas, { periodo: D30, hoje: HOJE, ancoras: ANC });
    expect(r.vencidos.contam.linhas).toEqual(r.vencidos.linhas);
    expect(r.vencidos.contam.pagar).toEqual({ valor: 610.59, contas: 4 });
    expect(r.vencidos.contam.receber).toEqual({ valor: 120.12, contas: 2 });
    /* marcados: o de 10/09 na A (âncora 30/09) e o de 01/08 na B (âncora 31/08); o de 10/09 na B não (31/08 < 10/09) */
    expect(r.vencidos.anteriores.pagar).toEqual({ valor: 200.20, contas: 1 });
    expect(r.vencidos.anteriores.receber).toEqual({ valor: 70.07, contas: 1 });
    expect(r.vencidos.anteriores.ancoras).toEqual(['2026-08-31', '2026-09-30']);
    /* a busca sabe achar: sem âncoras nada é anterior, e todos seguem contando */
    const semAncora = recortarCpr(linhas, { periodo: D30, hoje: HOJE });
    expect(semAncora.vencidos.anteriores.linhas).toHaveLength(0);
    expect(semAncora.vencidos.contam.linhas).toHaveLength(6);
  });
  it('o caso da Vera: a Transf. Aplicação CDB de R$ 290.000,00 vencida em 09/10, conta conciliada até 09/10 — entra no saldo de hoje', () => {
    const hoje = '2026-10-20';
    const cdb = conta('2026-10-09', 290000, { tipo_operacao: '3-Transferências', conta_bancaria_id: 'IP', conta_destino_id: 'CDB', status_transacao: 'programado' });
    const fgts = conta('2026-10-21', 1896.83, { conta_bancaria_id: 'IP', status_transacao: 'agendado' });
    const r = recortarCpr([cdb, fgts], { periodo: { de: '2026-10-01', ate: '2026-11-30' }, hoje, conta: 'IP', ancoras: new Map([['IP', '2026-10-09']]) });
    expect(vencidoAnteriorAConciliacao({ ...cdb, ponta: 'saida' }, new Map([['IP', '2026-10-09']]))).toBe(true);
    const s = serieDoSaldoCpr(r, 293896.08);
    expect(s.partida.saldo).toBe(3896.08);                           // 293.896,08 − 290.000,00
    expect(s.dias.find((d) => d.data === '2026-10-21')?.saldo).toBe(1999.25);   // − 1.896,83 (FGTS + E-Social)
  });
  it('CPR-AJUSTES-20-10b: o vencido que entra no saldo está SEMPRE no total do rodapé — a caixa desligada não o tira', () => {
    const linhas = [sai('2026-09-10', 200.20, 'A'), sai('2026-10-20', 1000, 'A')];
    const lig = recortarCpr(linhas, { periodo: D30, hoje: HOJE, ancoras: ANC });
    const des = recortarCpr(linhas, { periodo: D30, hoje: HOJE, ancoras: ANC });
    expect(serieDoSaldoCpr(des, 1000)).toEqual(serieDoSaldoCpr(lig, 1000));
    expect(serieDoSaldoCpr(des, 1000).partida.saldo).toBe(799.8);
    expect([des.total.pagar.valor, lig.total.pagar.valor]).toEqual([1200.2, 1200.2]);
  });
  it('as âncoras são LIDAS do cartão Caixa (a data que o cálculo dele usou), sem espelho', () => {
    const m = ancorasDoCaixaCpr([{ contaId: 'CC', data: '2026-09-17' }, { contaId: 'INV', data: '2026-08-31' }]);
    expect(m.get('CC')).toBe('2026-09-17');
    expect(m.get('INV')).toBe('2026-08-31');
    expect(ancorasDoCaixaCpr(null).size).toBe(0);
    /* o dono do recorte não refaz a escolha da âncora: não importa nada de saldoEmCaixa */
    const dono = readFileSync(resolve(__dirname, 'cprRecorte.ts'), 'utf8');
    expect(dono).not.toMatch(/from '@\/lib\/financeiro\/saldoEmCaixa'/);
    expect(dono).not.toMatch(/ancoraDaConta|ancoraSemExtrato|grupoDoTipoConta/);
  });
});

describe('CPR-SALDO-DIA-01 — a série do saldo, em centavos', () => {
  const ANC = new Map([['A', '2026-09-30'], ['B', '2026-08-31']]);
  const sai = (venc: string | null, valor: number, c: string | null = 'A', o: Partial<ContaCpr> = {}) => conta(venc, valor, { conta_bancaria_id: c, ...o });
  const entra = (venc: string, valor: number, c: string | null = 'A') => conta(venc, valor, { tipo_operacao: '1-Entradas', conta_destino_id: c });
  const linhas = [
    sai('2026-10-02', 100.10),                       // vencido que conta
    entra('2026-10-03', 50.05),                      // vencido a receber que conta
    sai('2026-09-10', 9999.99),                      // anterior à conciliação: CONTA no saldo de hoje (CPR-AJUSTES-20-10)
    sai('2026-10-01', 777.77, null),                 // sem conta: também conta (todo vencido em aberto sai hoje)
    sai(HOJE, 0.10), sai(HOJE, 0.20),                // hoje: 0,30 (centavos, sem float)
    sai('2026-10-10', 5000), entra('2026-10-10', 1000),
    entra('2026-10-20', 9000),
    sai('2026-10-12', 333.33, 'A', { status_transacao: 'realizado', data_pagamento: '2026-10-04' }),   // PAGA: nunca soma
    sai(null, 123.45),                               // sem vencimento: fora do saldo
    sai('2026-12-31', 1e6),                          // depois de "até": fora
  ];
  const rec = (extra: Partial<Parameters<typeof recortarCpr>[1]> = {}) =>
    recortarCpr(linhas, { periodo: D30, hoje: HOJE, ancoras: ANC, ...extra });
  it('partida = caixa − vencidos a pagar que contam + a receber que contam; cada dia = anterior − a pagar + a receber', () => {
    const s = serieDoSaldoCpr(rec(), 1000);
    expect(s.hoje).toBe(1000);
    expect(s.partida).toEqual({ pagar: { valor: 10877.86, contas: 3 }, receber: { valor: 50.05, contas: 1 }, saldo: -9827.81 });
    expect(s.entreHojeEDe).toBeNull();
    expect(s.dias.map(d => [d.data, d.pagar.valor, d.receber.valor, d.saldo])).toEqual([
      [HOJE, 0.30, 0, -9828.11], ['2026-10-10', 5000, 1000, -13828.11], ['2026-10-20', 0, 9000, -4828.11],
    ]);
    /* o último dia É o saldo no fim; o menor É o mínimo da série, com o dia dele */
    expect(s.fim).toBe(-4828.11);
    expect(s.fim).toBe(s.dias[s.dias.length - 1].saldo);
    expect(s.menor).toEqual({ valor: -13828.11, data: '2026-10-10' });
    expect(s.menor?.valor).toBe(Math.min(s.partida.saldo ?? 0, ...s.dias.map(d => d.saldo ?? 0)));
    expect(s.menor?.valor).not.toBe(s.fim);
  });
  it('o menor saldo pode ser o de partida (data nula = hoje)', () => {
    const s = serieDoSaldoCpr(recortarCpr([sai('2026-10-02', 500), entra('2026-10-10', 100)], { periodo: D30, hoje: HOJE, ancoras: ANC }), 100);
    expect(s.menor).toEqual({ valor: -400, data: null });
    expect(s.fim).toBe(-300);
  });
  it('"de" no futuro: o que vence entre hoje e "de" passa pelo saldo antes do primeiro dia, sem ser listado', () => {
    const r = rec({ periodo: { de: '2026-10-15', ate: '2026-10-31' } });
    const s = serieDoSaldoCpr(r, 1000);
    expect(s.entreHojeEDe).toEqual({ pagar: { valor: 5000.30, contas: 3 }, receber: { valor: 1000, contas: 1 }, saldo: -13828.11 });
    expect(s.dias.map(d => d.data)).toEqual(['2026-10-20']);
    expect(s.fim).toBe(-4828.11);
    expect(r.periodoSoma.pagar.contas).toBe(0);
    /* CPR-AJUSTES-20-10b: nem o intervalo nem os vencidos entram no total do rodapé — vêm antes do Caixa inicial previsto */
    expect(r.vencidosNoRodape).toBe(false);
    expect(r.total.pagar).toEqual({ valor: 0, contas: 0 });
  });
  it('sem saldo em caixa (cartão de crédito, conta sem âncora): os totais do dia existem, os saldos são nulos', () => {
    const s = serieDoSaldoCpr(rec(), null);
    expect([s.hoje, s.partida.saldo, s.fim, s.menor]).toEqual([null, null, null, null]);
    expect(s.dias.every(d => d.saldo === null)).toBe(true);
    expect(s.dias[1].pagar.valor).toBe(5000);
  });
  it('a soma das contas = o total: partida, cada dia e fim (com o caixa de cada uma), ao centavo', () => {
    const duas = [...linhas, sai('2026-09-15', 40.40, 'B'), sai('2026-10-10', 60.60, 'B'), entra('2026-10-25', 5.55, 'B')];
    const de = (c: string | null) => serieDoSaldoCpr(recortarCpr(duas, { periodo: D30, hoje: HOJE, ancoras: ANC, conta: c }), c === 'A' ? 1000 : c === 'B' ? 250.25 : 0);
    const todas = serieDoSaldoCpr(recortarCpr(duas, { periodo: D30, hoje: HOJE, ancoras: ANC }), 1250.25);
    const c = (v: number | null) => Math.round((v ?? 0) * 100);
    expect(c(de('A').partida.saldo) + c(de('B').partida.saldo) + c(de(SEM_CONTA).partida.saldo)).toBe(c(todas.partida.saldo));
    expect(c(de('A').fim) + c(de('B').fim) + c(de(SEM_CONTA).fim)).toBe(c(todas.fim));
    expect(de('B').partida.pagar).toEqual({ valor: 40.40, contas: 1 });   // 15/09 conta na B (âncora 31/08)
    /* o filtro de conta entra no saldo: o fim de A não é o de Todas */
    expect(de('A').fim).not.toBe(todas.fim);
  });
  it('o gráfico recebe EXATAMENTE as contas que a série soma (lista × gráfico pela mesma regra)', () => {
    for (const p of [D30, MES, { de: '2026-10-15', ate: '2026-10-31' }]) {
      const r = rec({ periodo: p });
      const doGrafico = linhasDoSaldoCpr(r);
      const s = serieDoSaldoCpr(r, 1000);
      expect(Math.round(((s.hoje ?? 0) + liquidoEmAberto(doGrafico)) * 100)).toBe(Math.round((s.fim ?? 0) * 100));
      /* CPR-AJUSTES-20-10: o anterior à conciliação CONTA no saldo de hoje — e vai ao gráfico pela mesma regra */
      expect(doGrafico.some(l => l.data_vencimento === '2026-09-10')).toBe(true);
      expect(doGrafico.some(l => l.status_transacao === 'realizado')).toBe(false);
    }
  });
});

describe('CPR-SALDO-DIA-01 — a tela só renderiza (lido da fonte)', () => {
  const tela = readFileSync(resolve(__dirname, '../../components/financeiro-v2/ContasPagarReceberTab.tsx'), 'utf8');
  const fluxo = readFileSync(resolve(__dirname, '../../components/financeiro-v2/CprFluxoPrevisto.tsx'), 'utf8');
  const shell = readFileSync(resolve(__dirname, '../../v2/V2Index.tsx'), 'utf8');
  it('âncoras e série vêm do dono, da mesma entrada do Caixa; lista e gráfico partem do MESMO saldo', () => {
    expect(tela).toContain('ancorasDoCaixaCpr(caixaTodas.ancoraPorConta)');
    /* CPR-PDF-ACABAMENTO-01: a série recebe também o REALIZADO do dono do caixa (o passado do período) */
    /* P82: em "todas as contas" a série soma o saldo dos cartões (do banco), no caixa de hoje e no realizado */
    expect(tela).toContain('serieDoSaldoCpr(recorte, caixa && caixa.ancoradas > 0 ? caixa.total + saldoDosCartoes : null, realizadoComCartoesCpr(realizado, saldoDosCartoes))');
    expect(tela).toContain('saldoInicial={serie.encerrado ? serie.fim : serie.hoje}');
    /* o gráfico não tem regra própria de vencido: desconta todo vencido que RECEBE, sem piso e sem "conciliado até" */
    expect(fluxo).toContain('ajusteVencidoPorDia(linhas, null, hoje, null)');
    expect(fluxo).not.toContain('ajusteVencidoPorDia(linhas, inicioDesenho');
    /* CPR-AJUSTES-20-10c: a caixa dos vencidos saiu — o dono não a conhece mais */
    const dono = readFileSync(resolve(__dirname, 'cprRecorte.ts'), 'utf8');
    expect(dono).not.toContain('incluirVencidos');
  });
  it('cores num lugar só (CPR-LAYOUT-03): Valor "+" verde / "−" vermelho, Saldo verde ≥ 0 / vermelho < 0, sem seta, de COR_SINAL', () => {
    const cel = tela.slice(tela.indexOf('function CelValor('), tela.indexOf('/**\n * CPR-AJUSTES-20-10 — A FAIXA DE CIMA DO DIA'));
    expect(cel).toContain("tipo === 'saldo' ? corDoSaldo(valor) : valor < 0 ? COR_SINAL.neg : COR_SINAL.pos");
    expect(cel).toContain("{tipo === 'saldo' ? saldoSemMoeda(valor) : valorComSinal(valor)}");
    expect(cel).not.toMatch(/▼|▲/);
    expect(tela).toContain('const corDoSaldo = (v: number) => (v < 0 ? COR_SINAL.neg : COR_SINAL.pos);');
    expect(tela).toContain("const moedaComSinal = (v: number) => `${v < 0 ? '−' : ''}${formatMoeda(Math.abs(v))}`;");
    expect(tela).not.toMatch(/#fca5a5|#86efac/);       // o rodapé navy saiu: o fim do período é claro
    expect(tela).not.toMatch(/text-destructive'? : 'text-success|text-success' : 'text-destructive/);
  });
  it('uma régua por modo (do dono, pelo maior valor do período); CPR-LAYOUT-03: UMA coluna Valor e a Saldo, nas linhas, nas faixas e no cabeçalho', () => {
    /* CPR-REGUA-01: a mesma régua do dono; com uma conta só, a coluna Banco some */
    expect(tela).toContain('const r0 = reguaDaCpr(ampliado, maiorValor, aprovacao.ligado);');
    expect(tela).toContain('return contaSel != null ? { ...r, banco: 0 } : r;');
    expect(tela).not.toMatch(/regua\.(pagar|receber)\b/);
    /* valor: cabeçalho, a célula da linha, a linha-resumo dos vencidos e a Faixa · saldo: cabeçalho, linha, linha-resumo e Faixa */
    for (const [col, n] of [['regua.valor', 4], ['regua.saldo', 4]] as const) expect(Array.from(tela.matchAll(new RegExp(`larg(?:ura=\\{|\\()${col.replace('.', '\\.')}`, 'g'))).length, col).toBe(n);
    expect(tela).not.toMatch(/COL\.(banco|origem|doc|valor)/);
    expect(tela).toContain('origem: ${rotuloOrigem(l.origem_lancamento)} · doc: ${doc || \'—\'}');
    /* BPO-FUNCIONAR-01: numa etapa da aprovação o cabeçalho do Saldo diz por que a coluna está vazia */
    expect(tela).toContain("title={semSaldo ? motivoDoSaldoVazio : segmento === 'ambos' ? 'o saldo depois de cada linha, na ordem da lista; fecha no \"Saldo em\" do dia' : MOTIVO_SALDO_DOIS_LADOS}");
    /* CPR-AJUSTES-20-10: o grupo "vencidos anteriores à conciliação · fora do saldo" deixou de existir, e o motivo dele junto */
    expect(tela).not.toContain('MOTIVO_ANTERIORES');
  });
  it('Ampliar é o mecanismo do shell: uma prop, estado local, e sair da tela desliga', () => {
    /* PARC-CADEIA-01: a tela ganhou a ida ao contrato (outra prop); o Ampliar segue sendo a MESMA prop, numa linha */
    expect(shell).toContain("<ContasPagarReceberTab\n        onIntensiveToggle={setIntensivo}\n");
    expect(tela).toContain('useEffect(() => { onIntensiveToggle?.(ampliado); }, [ampliado, onIntensiveToggle]);');
    expect(tela).toContain('useEffect(() => () => { onIntensiveToggle?.(false); }, [onIntensiveToggle]);');
    expect(tela).toContain("!ampliado && 'max-w-[1240px] mx-auto'");   // P152: a régua do mock não cabia em 1.024px
    expect(tela).toContain('data-testid="cpr-faixa-recolhida"');
  });
});

describe('CPR-SALDO-DIA-01 (G/H) — saldo do gráfico sem segmento; Ampliado com os mesmos filtros (lido da fonte)', () => {
  const tela = readFileSync(resolve(__dirname, '../../components/financeiro-v2/ContasPagarReceberTab.tsx'), 'utf8');
  const fluxo = readFileSync(resolve(__dirname, '../../components/financeiro-v2/CprFluxoPrevisto.tsx'), 'utf8');
  it('G: o gráfico recebe os DOIS lados em qualquer segmento; o segmento só escolhe as barras', () => {
    /* as linhas do saldo não passam pelo segmento em lugar nenhum da tela */
    expect(tela).toContain('const doFluxo = useMemo(() => linhasDoSaldoCpr(recorte), [recorte]);');
    expect(tela).not.toMatch(/linhasDoSaldoCpr\(recorte\)\.filter/);
    const montagem = tela.slice(tela.indexOf('<CprFluxoPrevisto'), tela.indexOf('/>', tela.indexOf('<CprFluxoPrevisto')));
    expect(montagem).toContain('linhas={doFluxo}');
    expect(montagem).toContain('saldoInicial={serie.encerrado ? serie.fim : serie.hoje}');
    expect(montagem).toContain('barras={segmento}');
    /* no componente, `barras` só aparece na prop e nas duas <Bar>: nenhuma série de saldo o lê */
    const usos = Array.from(fluxo.matchAll(/\bbarras (?:===|!==)/g)).length;
    expect(fluxo).toContain(`{barras !== 'pagar' && <Bar dataKey="entradas"`);
    expect(fluxo).toContain(`{barras !== 'receber' && <Bar dataKey="saidas"`);
    expect(usos).toBe(2);   // só as duas <Bar> comparam `barras`
    expect(fluxo).toMatch(/montarFluxoPrevisto\(linhas, \(saldoInicial \?\? 0\) \+ ajusteTotal/);
    /* o Fluxo não força mais "Ambos" */
    expect(tela).not.toMatch(/if \(visao === 'fluxo'\) setSegmento\('ambos'\)/);
  });
  it('G: a série do dono não conhece segmento', () => {
    const dono = readFileSync(resolve(__dirname, 'cprRecorte.ts'), 'utf8');
    const serie = dono.slice(dono.indexOf('export function serieDoSaldoCpr'));
    expect(serie).not.toMatch(/segmento|doSegmentoCpr/);   // vale também para os agregados da folha exportada, que vêm depois
  });
  it('H: cada controle é UM nó, posicionado na tela normal OU no Ampliado — um estado só', () => {
    /* UI-CLEAN-01 (3): o ctlAtalho (botões de mês) saiu — o período é só o calendário */
    for (const ctl of ['ctlVisao', 'ctlDatas', 'ctlConta', 'ctlSegmento']) {
      expect(Array.from(tela.matchAll(new RegExp(`const ${ctl} = \\(`, 'g'))).length, ctl).toBe(1);
      expect(Array.from(tela.matchAll(new RegExp(`\\{${ctl}\\}`, 'g'))).length, ctl).toBe(2);   // normal + ampliado
    }
    for (const unico of ['onEscolher={setVisao}', 'onEscolher={setSegmento}', 'data-testid="cpr-conta"', 'data-testid="cpr-datas"', 'data-testid="cpr-intervalo"']) {
      expect(Array.from(tela.matchAll(new RegExp(unico.replace(/[{}()]/g, '\\$&'), 'g'))).length, unico).toBe(1);
    }
    /* os obrigatórios estão na barra do Ampliado, numa linha de 26px, com o Recolher */
    const barra = tela.slice(tela.indexOf('data-testid="cpr-barra-ampliada"'), tela.indexOf('data-testid="cpr-faixa-recolhida"'));
    expect(barra).toContain('className="flex h-[26px] flex-nowrap items-center gap-1.5 whitespace-nowrap"');
    /* UI-CLEAN-01 (3): sem o {ctlAtalho} (botões de mês) */
    for (const ctl of ['{ctlVisao}', '{ctlDatas}', '{ctlConta}', '{ctlSegmento}', 'data-testid="cpr-recolher"']) expect(barra, ctl).toContain(ctl);
    /* tela normal e Ampliado são alternativas: os dois cabeçalhos nunca se montam juntos */
    expect(tela).toMatch(/\{ampliado && \(\s*<div className="shrink-0 space-y-1 px-4 pb-1 pt-1">/);
    /* CPR-REGUA-01: a tela normal abre com o cabeçalho NAVY da casa e, embaixo, o bloco dos controles (mais baixo: pt/pb 1,5 e vão 1,5) */
    /* UI-CLEAN-01 (1, 7): sem a faixa navy de título (o caminho da barra diz a tela) e a 8px da barra lateral */
    expect(tela).not.toContain('<CabecalhoDaTela testId="cpr-cabecalho-navy"');
    expect(tela).toMatch(/\{!ampliado && \(<>\s*\{\/\*[\s\S]*?\*\/\}\s*<div className="shrink-0 space-y-1 px-2 pb-1 pt-1">/);
    /* o corpo (Lista ou Fluxo) é o mesmo nos dois modos: trocar a visão não mexe no Ampliado */
    expect(Array.from(tela.matchAll(/<CprFluxoPrevisto/g)).length).toBe(1);
    expect(tela).not.toMatch(/setVisao\([^)]*\)[^\n]*setAmpliado|setAmpliado\(false\)[^\n]*setVisao/);
  });
});

describe('CPR-EXPORT-01 — agregados da folha exportada, no dono e em centavos', () => {
  const ANC = new Map([['A', '2026-09-30'], ['B', '2026-08-31']]);
  const sai = (venc: string, valor: number, c: string | null = 'A') => conta(venc, valor, { conta_bancaria_id: c });
  const entra = (venc: string, valor: number, c: string | null = 'A') => conta(venc, valor, { tipo_operacao: '1-Entradas', conta_destino_id: c });
  /* 05/10/2026 é segunda-feira */
  const linhas = [
    sai('2026-10-02', 100.10),                                   // vencido que conta
    sai('2026-10-05', 0.10), sai('2026-10-05', 0.20),            // seg — centavos
    entra('2026-10-11', 1000),                                   // dom da 1ª semana
    sai('2026-10-12', 5000),                                     // seg da 2ª
    sai('2026-10-30', 70.07), sai('2026-11-02', 30.03),          // 5ª semana cruza o mês (26/10–01/11); 6ª começa em 02/11
    sai('2026-09-15', 40.40, 'B'), sai('2026-10-20', 60.60, 'B'), sai('2026-10-21', 9.99, null),
  ];
  const rec = (conta?: string | null, periodo = D30) => recortarCpr(linhas, { periodo, hoje: HOJE, ancoras: ANC, conta });
  it('a série diz TUDO o que consome: hoje − a pagar + a receber = fim', () => {
    const s = serieDoSaldoCpr(rec('A'), 1000);
    expect(s.totalPagar).toEqual({ valor: 5200.50, contas: 6 });
    expect(s.totalReceber).toEqual({ valor: 1000, contas: 1 });
    expect(Math.round(((s.hoje ?? 0) - s.totalPagar.valor + s.totalReceber.valor) * 100)).toBe(Math.round((s.fim ?? 0) * 100));
  });
  it('resumo por semana: segunda a domingo, cortado no período; semana sem conta repete o saldo; cruza o mês', () => {
    const s = serieDoSaldoCpr(rec('A'), 1000);
    const w = resumoPorSemanaCpr(s, D30);
    expect(w.map(x => [x.de, x.ate])).toEqual([
      ['2026-10-05', '2026-10-11'], ['2026-10-12', '2026-10-18'], ['2026-10-19', '2026-10-25'], ['2026-10-26', '2026-11-01'], ['2026-11-02', '2026-11-04'],
    ]);
    expect(w[0]).toMatchObject({ pagar: 0.30, receber: 1000, saldo: 1899.60 });      // 1000 − 100,10 − 0,30 + 1000
    expect(w[1]).toMatchObject({ pagar: 5000, receber: 0, saldo: -3100.40 });
    expect(w[2]).toMatchObject({ pagar: 0, receber: 0, saldo: -3100.40 });           // semana sem conta: o saldo anterior
    expect(w[3]).toMatchObject({ pagar: 70.07, receber: 0, saldo: -3170.47 });       // 26/10 a 01/11: cruza o mês
    expect(w[4]).toMatchObject({ pagar: 30.03, receber: 0, saldo: -3200.50 });
    /* a última semana fecha no saldo no fim, e as semanas somam o período da série, ao centavo */
    expect(w[w.length - 1].saldo).toBe(s.fim);
    const c = (v: number) => Math.round(v * 100);
    expect(w.reduce((t, x) => t + c(x.pagar), 0)).toBe(s.dias.reduce((t, d) => t + c(d.pagar.valor), 0));
  });
  it('resumo por semana: período de um dia; período invertido; sem saldo em caixa', () => {
    const umDia = { de: '2026-10-12', ate: '2026-10-12' };
    const w = resumoPorSemanaCpr(serieDoSaldoCpr(rec('A', umDia), 1000), umDia);
    expect(w).toEqual([{ de: '2026-10-12', ate: '2026-10-12', pagar: 5000, receber: 0, saldo: -3100.40 }]);   // 1000 − 100,10, depois "entre hoje e de" (−0,30 + 1000), depois −5000
    expect(resumoPorSemanaCpr(serieDoSaldoCpr(rec('A'), 1000), { de: '2026-10-20', ate: '2026-10-10' })).toEqual([]);
    const semCaixa = resumoPorSemanaCpr(serieDoSaldoCpr(rec('A'), null), D30);
    expect(semCaixa.every(x => x.saldo === null)).toBe(true);
    expect(semCaixa[1].pagar).toBe(5000);
  });
  it('saldo por conta: a soma das contas é o total de "Todas" (a pagar, a receber e caixa); sem caixa o saldo é nulo', () => {
    const caixa: Record<string, number> = { A: 1000, B: 250.25, C: 7, ZERADA: 0 };
    const por = saldoPorContaCpr(linhas, { periodo: D30, hoje: HOJE, ancoras: ANC }, (c) => caixa[c] ?? null, ['A', 'B', 'C', 'ZERADA', 'SEM_ANCORA']);
    /* a conta zerada e sem movimento e a sem caixa e sem movimento NÃO entram; a busca sabe achar (C, só com caixa, entra) */
    expect(por.some(x => x.conta === 'ZERADA' || x.conta === 'SEM_ANCORA')).toBe(false);
    const todas = serieDoSaldoCpr(rec(null), 1257.25);
    const c = (v: number | null) => Math.round((v ?? 0) * 100);
    expect(por.map(x => x.conta).sort()).toEqual(['A', 'B', 'C', SEM_CONTA].sort());
    expect(por.reduce((t, x) => t + c(x.pagar.valor), 0)).toBe(c(todas.totalPagar.valor));
    expect(por.reduce((t, x) => t + c(x.receber.valor), 0)).toBe(c(todas.totalReceber.valor));
    expect(por.reduce((t, x) => t + c(x.caixa), 0)).toBe(c(todas.hoje));
    expect(por.find(x => x.conta === 'B')).toMatchObject({ caixa: 250.25, pagar: { valor: 101, contas: 2 }, fim: 149.25 });   // 15/09 conta na B (âncora 31/08)
    expect(por.find(x => x.conta === SEM_CONTA)).toMatchObject({ caixa: null, fim: null, pagar: { valor: 9.99, contas: 1 } });
    expect(por.find(x => x.conta === 'C')).toMatchObject({ caixa: 7, fim: 7 });          // só tem caixa: entra, para a soma do caixa fechar
    /* cada linha fecha sozinha */
    for (const x of por) if (x.caixa != null) expect(c(x.caixa) - c(x.pagar.valor) + c(x.receber.valor)).toBe(c(x.fim));
  });
});

describe('CPR-SALDO-DIA-02 — pílulas de status no Ampliado: o mesmo nó, o mesmo estado (lido da fonte)', () => {
  const tela = readFileSync(resolve(__dirname, '../../components/financeiro-v2/ContasPagarReceberTab.tsx'), 'utf8');
  it('as pílulas são UM nó (`ctlStatus`), posicionado na tela normal e na 3ª linha do Ampliado', () => {
    expect(Array.from(tela.matchAll(/const ctlStatus = \(/g)).length).toBe(1);
    expect(Array.from(tela.matchAll(/\{ctlStatus\}/g)).length).toBe(2);
    /* a lista de pílulas é desenhada num lugar só — desde o P79, nas pílulas compartilhadas (`ChipsDeStatus`), uma vez na tela */
    expect(Array.from(tela.matchAll(/<ChipsDeStatus /g)).length).toBe(1);
    expect(tela).toContain('const PILULAS_DA_CPR = pilulasDosStatus(STATUS_DISPONIVEIS);');
    /* um estado só: uma declaração, um escritor (o clique da pílula) */
    expect(Array.from(tela.matchAll(/useState<string\[\]>\(/g)).length).toBe(1);
    expect(Array.from(tela.matchAll(/setStatusLigados\(/g)).length).toBe(1);
    /* PARC-CADEIA-01: o estado nasce do instantâneo da ida ao contrato quando ele existe; senão, o padrão de sempre */
    expect(tela).toContain('const [statusLigados, setStatusLigados] = useState<string[]>(retorno?.statusLigados ?? STATUS_INICIAIS);');
  });
  it('no Ampliado a 3ª linha é fixa, de 20px, sempre presente; o texto "status: …" saiu', () => {
    const ampliado = tela.slice(tela.indexOf('{ampliado && ('), tela.indexOf('{!ampliado && ('));
    /* CPR-SEM-CORTE-01: a linha quebra em janela estreita (os totais descem), nunca parte um número */
    expect(ampliado).toContain('<div data-testid="cpr-linha-status" className="flex min-h-[20px] flex-wrap items-center gap-x-2 whitespace-nowrap">');
    expect(ampliado.indexOf('data-testid="cpr-linha-status"')).toBeGreaterThan(ampliado.indexOf('data-testid="cpr-faixa-recolhida"'));
    expect(ampliado).toContain('{ctlStatus}');
    expect(ampliado).not.toMatch(/\{[^}]*&&\s*<div data-testid="cpr-linha-status"/);   // nenhuma condição: a linha existe sempre
    expect(tela).not.toMatch(/cpr-status-ligados|statusLigadosTexto|status: \{/);
    /* no Ampliado a pílula encolhe (16px / 9,5px, o piso) — pela classe do MESMO botão, que desde o P79 mora nas pílulas
       compartilhadas (`ChipsDeStatus`, a mesma da Visão Geral): a CPR liga o compacto pelo Ampliado */
    const chips = readFileSync(resolve(__dirname, '../../components/financeiro-v2/ChipsDeStatus.tsx'), 'utf8');
    expect(chips).toContain("compacto ? 'h-[16px] px-1.5 text-[9.5px] leading-none' : 'h-[22px] px-2 text-[10px]',");
    expect(tela).toContain('<ChipsDeStatus pilulas={PILULAS_DA_CPR} ligados={statusLigados} compacto={ampliado}');
    /* todas desligadas: a MESMA mensagem, num lugar só */
    expect(Array.from(tela.matchAll(/Nenhum status selecionado — ligue ao menos um acima/g)).length).toBe(1);
  });
});

describe('CPR-SALDO-DIA-02 — pílula Realizado ligada não derruba a tela', () => {
  const tela = readFileSync(resolve(__dirname, '../../components/financeiro-v2/ContasPagarReceberTab.tsx'), 'utf8');
  it('o dono põe a paga SEM vencimento no balde das pagas (a busca a traz pelo ramo "sem vencimento")', () => {
    const paga = conta(null, 50, { status_transacao: 'realizado', data_pagamento: '2026-10-01' });
    const r = recortarCpr([paga, conta('2026-10-10', 10)], { periodo: D30, hoje: HOJE });
    expect(r.pagas).toHaveLength(1);
    expect(r.pagas[0].data_vencimento).toBeNull();
    expect(serieDoSaldoCpr(r, 100).fim).toBe(90);           // e ela não soma
  });
  it('a tela não abre grupo de dia sem data: a chave vazia é pulada ANTES de formatar', () => {
    const grupos = tela.slice(tela.indexOf('const grupos = useMemo((): Grupo[] => {'), tela.indexOf('// ── Abrir o lançamento'));
    /* P152: a chave é o dia do dinheiro (`diaDaLinhaCpr`, '' = sem dia) — a guarda da chave vazia continua antes de formatar */
    expect(grupos).toMatch(/const chave = diaDaLinhaCpr\(l\);[\s\S]{0,420}if \(!chave\) continue;\s+const atual = mapa\.get\(chave\);/);
    /* toda chave que chega a `faixaDaData` vem do mapa (já sem a vazia) ou dos dias da série (que têm data) */
    expect(grupos).toContain('const chaves = Array.from(new Set([...mapa.keys(), ...passos.keys(), ...(hojeNoPeriodo ? [hojeIso] : [])])).sort();');
  });
});

describe('CPR-TRANSFERENCIAS-NO-FLUXO-01 — a transferência tem duas pontas, e a regra mora no dono', () => {
  /* A e B entram no caixa (têm âncora); C é cartão / conta sem saldo conferido (sem âncora) */
  const ANC = new Map([['A', '2026-09-30'], ['B', '2026-09-30']]);
  const transf = (venc: string | null, valor: number, de: string | null, para: string | null, o: Partial<ContaCpr> = {}) =>
    conta(venc, valor, { tipo_operacao: '3-Transferências', conta_bancaria_id: de, conta_destino_id: para, ...o });
  const paga = (venc: string, c: string) => conta(venc, 40, { conta_bancaria_id: c });
  const rec = (linhas: ContaCpr[], contaSel: string | null = null, o: Partial<Parameters<typeof recortarCpr>[1]> = {}) =>
    recortarCpr(linhas, { periodo: D30, hoje: HOJE, ancoras: ANC, conta: contaSel, ...o });

  it('abre em duas pontas — saída na origem, entrada no destino —, com chaves diferentes e o MESMO lançamento; é idempotente', () => {
    const t = transf('2026-10-09', 290000, 'A', 'B');
    const p = pontasCpr([t, paga('2026-10-09', 'A')]);
    expect(p.length).toBe(3);
    expect(p.slice(0, 2).map((x) => [x.id, x.ponta, chaveDaLinhaCpr(x), contaDaConta(x), ehPagarCpr(x), ehReceberCpr(x)])).toEqual([
      [t.id, 'saida', `${t.id}:saida`, 'A', true, false],
      [t.id, 'entrada', `${t.id}:entrada`, 'B', false, true],
    ]);
    expect(chaveDaLinhaCpr(p[2])).toBe(p[2].id);
    expect(pontasCpr(p)).toEqual(p);
    expect(new Set(p.map(chaveDaLinhaCpr)).size).toBe(3);
  });
  it('as DUAS grafias do tipo, pelo prefixo', () => {
    for (const tipo of ['3-Transferência', '3-Transferências']) {
      const t = transf('2026-10-09', 10, 'A', 'B', { tipo_operacao: tipo });
      expect(ehTransferenciaCpr(t), tipo).toBe(true);
      expect(rec([t], 'A').periodoSoma.pagar, tipo).toEqual({ valor: 10, contas: 1 });
    }
    /* a transferência que NÃO foi aberta em pontas não é saída nem entrada */
    expect(ehPagarCpr(transf(HOJE, 1, 'A', 'B')) || ehReceberCpr(transf(HOJE, 1, 'A', 'B'))).toBe(false);
  });
  it('UMA conta como ORIGEM: aparece uma vez, como saída, e o saldo cai', () => {
    const r = rec([transf('2026-10-09', 290000, 'A', 'B'), transf('2026-10-21', 4278.19, 'A', 'B')], 'A');
    expect(r.periodoSoma.linhas.map((l) => l.ponta)).toEqual(['saida', 'saida']);
    expect(r.periodoSoma.receber.contas).toBe(0);
    const s = serieDoSaldoCpr(r, 296679.54);
    expect(s.dias.map((d) => [d.data, d.pagar.valor, d.saldo])).toEqual([['2026-10-09', 290000, 6679.54], ['2026-10-21', 4278.19, 2401.35]]);
    expect(s.fim).toBe(2401.35);
    expect(s.menor).toEqual({ valor: 2401.35, data: '2026-10-21' });
  });
  it('UMA conta como DESTINO: aparece uma vez, como entrada, e o saldo sobe', () => {
    const r = rec([transf('2026-10-09', 290000, 'A', 'B')], 'B');
    expect(r.periodoSoma.linhas.map((l) => l.ponta)).toEqual(['entrada']);
    expect(serieDoSaldoCpr(r, 1000).fim).toBe(291000);
    expect(doSegmentoCpr(r.periodoSoma.linhas[0], 'receber')).toBe(true);
    expect(doSegmentoCpr(r.periodoSoma.linhas[0], 'pagar')).toBe(false);
  });
  it('TODAS as contas, as duas no caixa: duas linhas (saída antes da entrada), cada uma com a sua conta, e o saldo NÃO muda', () => {
    const r = rec([transf('2026-10-09', 290000, 'A', 'B'), paga('2026-10-09', 'A')]);
    expect(r.periodoSoma.linhas.map((l) => [l.ponta ?? null, contaDaConta(l)])).toEqual([['saida', 'A'], ['entrada', 'B'], [null, 'A']]);
    expect(r.foraDoCaixa).toEqual([]);
    const s = serieDoSaldoCpr(r, 5000);
    expect(s.dias[0]).toMatchObject({ pagar: { valor: 290040, contas: 2 }, receber: { valor: 290000, contas: 1 }, saldo: 4960 });
    expect(s.fim).toBe(4960);
    /* o total do fim do período inclui as pontas (são os números que explicam o saldo) */
    expect(r.total.pagar).toEqual({ valor: 290040, contas: 2 });
    expect(r.total.receber).toEqual({ valor: 290000, contas: 1 });
  });
  it('TODAS as contas, uma ponta em conta SEM âncora: só a ponta do caixa mexe no saldo; a outra aparece e não soma', () => {
    const r = rec([transf('2026-10-09', 1000, 'A', 'C')]);
    expect(r.periodoSoma.linhas.map((l) => l.ponta)).toEqual(['saida']);
    expect(r.foraDoCaixa.map((l) => [l.ponta, contaDaConta(l)])).toEqual([['entrada', 'C']]);
    expect(serieDoSaldoCpr(r, 5000).fim).toBe(4000);
    expect(r.total.receber).toEqual({ valor: 0, contas: 0 });
    /* o inverso: entra no caixa vindo de fora */
    expect(serieDoSaldoCpr(rec([transf('2026-10-09', 1000, 'C', 'A')]), 5000).fim).toBe(6000);
    /* com a conta sem âncora ESCOLHIDA a ponta é dela e conta como qualquer linha (o saldo é que é nulo) */
    const c = rec([transf('2026-10-09', 1000, 'A', 'C')], 'C');
    expect(c.foraDoCaixa).toEqual([]);
    expect(c.periodoSoma.receber).toEqual({ valor: 1000, contas: 1 });
    expect(pontaForaDoCaixaCpr(c.periodoSoma.linhas[0], 'C', ANC)).toBe(false);
    /* conta a pagar comum NUNCA é "ponta fora do caixa" */
    expect(pontaForaDoCaixaCpr(conta(HOJE, 1, { conta_bancaria_id: 'C' }), null, ANC)).toBe(false);
  });
  it('ponta SEM conta cai em "sem conta": fora do caixa em Todas, e só ela no filtro "sem conta"', () => {
    const t = transf('2026-10-09', 700, 'A', null);
    const todas = rec([t]);
    expect(todas.foraDoCaixa.map((l) => l.ponta)).toEqual(['entrada']);
    expect(serieDoSaldoCpr(todas, 1000).fim).toBe(300);
    const sem = rec([t], SEM_CONTA);
    expect([...sem.periodoSoma.linhas, ...sem.foraDoCaixa].map((l) => l.ponta)).toEqual(['entrada']);
    expect(resumoPorContaCpr([t], { periodo: D30, hoje: HOJE }).map((c) => c.conta).sort()).toEqual(['A', SEM_CONTA]);
  });
  it('transferência REALIZADA não é projetada de novo: vai para as pagas (o caixa já a contém) e não mexe em nada', () => {
    const r = rec([transf('2026-10-06', 13454.48, 'A', 'B', { status_transacao: 'realizado', data_pagamento: '2026-10-05' })], 'A');
    expect(r.pagas.map((l) => l.ponta)).toEqual(['saida']);
    expect(r.periodoSoma.linhas).toEqual([]);
    const s = serieDoSaldoCpr(r, 1000);
    expect([s.fim, s.dias.length, s.totalPagar.valor]).toEqual([1000, 0, 0]);
    expect(linhasDoSaldoCpr(r)).toEqual([]);
  });
  it('VENCIDA em aberto: conta no saldo de hoje (CPR-AJUSTES-20-10), anterior à âncora da conta DA PONTA inclusive — marcada', () => {
    const depois = rec([transf('2026-10-02', 500, 'A', 'B')], 'A');
    expect(depois.vencidos.contam.pagar).toEqual({ valor: 500, contas: 1 });
    expect(depois.vencidos.anteriores.linhas).toEqual([]);
    expect(serieDoSaldoCpr(depois, 1000).partida.saldo).toBe(500);
    const antes = rec([transf('2026-09-15', 500, 'A', 'B')], 'A');
    expect(antes.vencidos.contam.pagar).toEqual({ valor: 500, contas: 1 });
    expect(antes.vencidos.anteriores.pagar).toEqual({ valor: 500, contas: 1 });
    expect(serieDoSaldoCpr(antes, 1000).fim).toBe(500);
    /* em Todas, a ponta numa conta FORA do caixa (C, sem âncora) não passa pelo saldo nem é listada: só a de A conta */
    const misto = rec([transf('2026-10-02', 500, 'A', 'C')]);
    expect(misto.vencidos.contam.linhas.map((l) => l.ponta)).toEqual(['saida']);
    expect(misto.foraDoCaixa).toEqual([]);
    expect(serieDoSaldoCpr(misto, 1000).partida.saldo).toBe(500);
  });
  it('os CARTÕES do topo ficam SÓ com contas, sem as pontas; os totais do dia e do fim as incluem', () => {
    const r = rec([transf('2026-10-09', 290000, 'A', 'B'), paga('2026-10-09', 'A'), transf('2026-10-02', 500, 'A', 'B'), conta('2026-10-03', 7, { conta_bancaria_id: 'A' })], 'A');
    expect(r.cartoes.periodo.pagar).toEqual({ valor: 40, contas: 1 });
    expect(r.cartoes.periodo.receber).toEqual({ valor: 0, contas: 0 });
    expect(r.cartoes.vencidos.pagar).toEqual({ valor: 7, contas: 1 });
    expect(r.periodoSoma.pagar).toEqual({ valor: 290040, contas: 2 });
    expect(r.vencidos.pagar).toEqual({ valor: 507, contas: 2 });
    expect(r.total.pagar).toEqual({ valor: 290547, contas: 4 });
    /* sem transferência nenhuma, cartão = soma de sempre */
    const s = rec([paga('2026-10-09', 'A')]);
    expect(s.cartoes.periodo).toEqual({ pagar: s.periodoSoma.pagar, receber: s.periodoSoma.receber });
  });
  it('saldo por conta: cada ponta na sua conta, e a soma dos saldos é o saldo de Todas', () => {
    const linhas = [transf('2026-10-09', 290000, 'A', 'B'), paga('2026-10-10', 'A')];
    const por = saldoPorContaCpr(linhas, { periodo: D30, hoje: HOJE, ancoras: ANC }, (c) => (c === 'A' ? 300000 : 1000));
    expect(por.map((c) => [c.conta, c.pagar.valor, c.receber.valor, c.fim])).toEqual([['A', 290040, 0, 9960], ['B', 0, 290000, 291000]]);
    expect(serieDoSaldoCpr(rec(linhas), 301000).fim).toBe(9960 + 291000);
  });
  it('lido da fonte: a consulta não corta mais a transferência; tela, gráfico, PDF e Excel leem a regra do dono', () => {
    const src = (p: string) => readFileSync(resolve(__dirname, p), 'utf8');
    const tela = src('../../components/financeiro-v2/ContasPagarReceberTab.tsx');
    expect(tela).not.toContain('tipo_operacao.not.like');
    expect(tela).toContain(".or('sem_movimentacao_caixa.is.null,sem_movimentacao_caixa.eq.false')");
    expect(tela).toContain('key={chaveDaLinhaCpr(l)}');
    expect(tela).toContain('onClick={() => { if (catalogosProntos && !abrindo) abrirNaEtapa(l.id); }}');   // BPO-FUNCIONAR-01: em "Para aprovar" abre o painel; senão, o lançamento   // P152: a linha é div role="button"
    expect(tela).toContain('...recorte.foraDoCaixa]');
    const semComentario = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    /* a direção não se decide por prefixo fora do dono */
    for (const p of ['../../components/financeiro-v2/ContasPagarReceberTab.tsx', './fluxoPrevisto.ts', '../pdf/cpr/modeloCpr.ts', '../pdf/cpr/DocumentoCpr.tsx', './cprExcel.ts']) {
      expect(semComentario(src(p)), p).not.toMatch(/startsWith\('[123]-'\)/);
    }
    /* auto-teste do detector */
    expect("x.startsWith('3-')").toMatch(/startsWith\('[123]-'\)/);
    expect(src('./fluxoPrevisto.ts')).toContain("import { ehPagarCpr, ehReceberCpr, type PontaCpr } from '@/lib/financeiro/cprRecorte';");
  });
});


/* CPR-PDF-ACABAMENTO-01 (commit B) — o período tem CAIXA INICIAL; o passado do período é o REALIZADO que o dono do caixa entrega,
   e o cartão do período abre as contas por status, com as transferências à parte. Dado sintético. */
describe('CPR-PDF-ACABAMENTO-01 — caixa inicial, realizado e cartões por status', () => {
  const ANC = new Map([['A', '2026-09-30'], ['B', '2026-09-30']]);
  const sai = (venc: string, valor: number, status: string) => conta(venc, valor, { conta_bancaria_id: 'A', status_transacao: status });
  const linhas = [
    sai('2026-10-02', 100, 'programado'),                                                         // vencido que conta
    sai('2026-10-10', 500, 'programado'), sai('2026-10-12', 200, 'agendado'), sai('2026-10-15', 50, 'previsto'),
    conta('2026-10-20', 900, { tipo_operacao: '1-Entradas', conta_destino_id: 'A', status_transacao: 'previsto' }),
    conta('2026-10-11', 300, { tipo_operacao: '3-Transferências', conta_bancaria_id: 'A', conta_destino_id: 'B' }),
  ];
  const rec = (periodo: { de: string; ate: string }, contaSel: string | null = null) =>
    recortarCpr(linhas, { periodo, hoje: HOJE, ancoras: ANC, conta: contaSel });
  const dia = (data: string, entradas: number, saidas: number, saldo: number) => ({ data, entradas, saidas, nEntradas: entradas > 0 ? 1 : 0, nSaidas: saidas > 0 ? 1 : 0, saldo });
  const OUT = { de: '2026-10-01', ate: '2026-10-31' };
  /* o realizado de 01/10 a hoje (05/10): 1.000 → 1.500 → −300 → 1.000 → hoje 1.000 */
  const REAL_OUT = { inicial: { data: '2026-09-30', saldo: 1000 }, dias: [dia('2026-10-01', 0, 0, 1000), dia('2026-10-02', 500, 0, 1500), dia('2026-10-03', 0, 1800, -300), dia('2026-10-04', 1300, 0, 1000), dia(HOJE, 0, 0, 1000)] };

  it('período que começa ANTES de hoje: parte do Caixa inicial, anda pelo realizado até ontem e pelo em aberto de hoje em diante', () => {
    const s = serieDoSaldoCpr(rec(OUT), 1000, REAL_OUT);
    expect(s.inicial).toEqual({ data: '2026-09-30', saldo: 1000 });
    expect(s.encerrado).toBe(false);
    expect(s.realizados.map((d) => [d.data, d.saldo])).toEqual([['2026-10-02', 1500], ['2026-10-03', -300], ['2026-10-04', 1000]]);   // dia sem movimento não vira faixa
    expect(s.realizadoHoje).not.toBeNull();
    expect(s.totalRealizado).toEqual({ pagar: { valor: 1800, contas: 1 }, receber: { valor: 1800, contas: 2 } });
    expect(s.partida.saldo).toBe(900);
    expect(s.dias.map((d) => [d.data, d.saldo])).toEqual([['2026-10-10', 400], ['2026-10-11', 400], ['2026-10-12', 200], ['2026-10-15', 150], ['2026-10-20', 1050]]);
    expect(s.fim).toBe(1050);
    /* o MÍNIMO olha o período inteiro: o pior dia foi um dia REALIZADO */
    expect(s.menor).toEqual({ valor: -300, data: '2026-10-03' });
    /* R3 (CPR-CAIXA-INICIAL-SEMPRE-01): a VÉSPERA não concorre — mesmo sendo o pior saldo, o Mínimo é um dia de DENTRO do período */
    const vesperaPior = serieDoSaldoCpr(rec(OUT), 1000, { ...REAL_OUT, inicial: { data: '2026-09-30', saldo: -9999 } });
    expect(vesperaPior.inicial).toEqual({ data: '2026-09-30', saldo: -9999 });
    expect(vesperaPior.menor).toEqual({ valor: -300, data: '2026-10-03' });
    /* antes deste PR (sem o realizado) a série só via de hoje em diante: mínimo 150 em 15/10, sem Caixa inicial */
    const antes = serieDoSaldoCpr(rec(OUT), 1000);
    expect(antes.menor).toEqual({ valor: 150, data: '2026-10-15' });
    expect(antes.inicial).toBeNull();
    expect(antes.fim).toBe(1050);                                                                // o fim NÃO muda
    expect(antes.dias).toEqual(s.dias);
  });
  it('período que começa HOJE: o Caixa inicial é o fim de ontem, e não há dia realizado para trás', () => {
    const s = serieDoSaldoCpr(rec(D30), 1000, { inicial: { data: '2026-10-04', saldo: 1000 }, dias: [dia(HOJE, 0, 0, 1000)] });
    expect(s.inicial).toEqual({ data: '2026-10-04', saldo: 1000 });
    expect(s.realizados).toEqual([]);
    expect(s.fim).toBe(1050);
    expect(s.menor).toEqual({ valor: 150, data: '2026-10-15' });
  });
  it('período que começa DEPOIS de hoje: o Caixa inicial é o saldo PROJETADO até a véspera; o realizado não entra', () => {
    const P = { de: '2026-10-12', ate: '2026-10-31' };
    for (const real of [null, REAL_OUT]) {
      const s = serieDoSaldoCpr(rec(P), 1000, real);
      expect(s.inicial).toEqual({ data: '2026-10-11', saldo: 400 });                             // 1.000 − 100 (vencido) − 500 (10/10) ± 300 (transferência)
      expect(s.realizados).toEqual([]);
      expect(s.totalRealizado.pagar.valor).toBe(0);
      expect(s.dias[0]).toMatchObject({ data: '2026-10-12', saldo: 200 });
      expect(s.fim).toBe(1050);
    }
    /* R3: o que acontece ANTES do período não concorre ao Mínimo. De 16 a 31/10 o Caixa inicial previsto é 150 (em 15/10, o pior
       ponto da série) e o único dia do período fecha em 1.050: o Mínimo é 1.050 em 20/10 — nem a partida de hoje, nem a véspera */
    const tarde = serieDoSaldoCpr(rec({ de: '2026-10-16', ate: '2026-10-31' }), 1000, null);
    expect(tarde.inicial).toEqual({ data: '2026-10-15', saldo: 150 });
    expect(tarde.menor).toEqual({ valor: 1050, data: '2026-10-20' });
    /* período futuro SEM conta nenhuma: o saldo é o do Caixa inicial o período inteiro — o Mínimo é ele, no primeiro dia */
    const vazio = serieDoSaldoCpr(rec({ de: '2026-10-21', ate: '2026-10-31' }), 1000, null);
    expect(vazio.inicial).toEqual({ data: '2026-10-20', saldo: 1050 });
    expect([vazio.dias.length, vazio.fim]).toEqual([0, 1050]);
    expect(vazio.menor).toEqual({ valor: 1050, data: '2026-10-21' });
  });
  it('período INTEIRO NO PASSADO: fim e mínimo são do REALIZADO do período — o caixa de hoje não entra na conta', () => {
    const SET = { de: '2026-09-01', ate: '2026-09-30' };
    const real = { inicial: { data: '2026-08-31', saldo: 700 }, dias: [dia('2026-09-10', 500, 0, 1200), dia('2026-09-20', 0, 1500, -300), dia('2026-09-30', 600, 0, 300)] };
    for (const caixaHoje of [1000, 987654.32]) {
      const s = serieDoSaldoCpr(rec(SET), caixaHoje, real);
      expect(s.encerrado).toBe(true);
      expect(s.inicial).toEqual({ data: '2026-08-31', saldo: 700 });
      expect(s.fim).toBe(300);
      expect(s.menor).toEqual({ valor: -300, data: '2026-09-20' });
      expect(s.dias).toEqual([]);
      expect(s.partida.saldo).toBeNull();
      expect([s.totalPagar.valor, s.totalReceber.valor]).toEqual([0, 0]);
      expect(s.realizados.length).toBe(3);
    }
    /* sem o realizado (o dono não responde naquela data) o fim é "—", nunca o caixa de hoje */
    const sem = serieDoSaldoCpr(rec(SET), 1000, null);
    expect([sem.fim, sem.menor, sem.inicial]).toEqual([null, null, null]);
    /* dia do realizado fora do período não entra */
    const largo = serieDoSaldoCpr(rec(SET), 1000, { ...real, dias: [...real.dias, dia('2026-10-01', 0, 250, 50)] });
    expect(largo.fim).toBe(300);
    /* R3 (CPR-CAIXA-INICIAL-SEMPRE-01): o Caixa inicial NÃO disputa o mínimo — a véspera fica fora, mesmo sendo o pior saldo */
    const subindo = serieDoSaldoCpr(rec(SET), 1000, { inicial: { data: '2026-08-31', saldo: -50 }, dias: [dia('2026-09-10', 500, 0, 450)] });
    expect(subindo.menor).toEqual({ valor: 450, data: '2026-09-10' });
    /* o rodapé do período encerrado tem de onde ler: quantidades e totais do realizado */
    expect(serieDoSaldoCpr(rec(SET), 1000, real).totalRealizado).toEqual({ pagar: { valor: 1500, contas: 1 }, receber: { valor: 1100, contas: 2 } });
    /* e o resumo por semana parte dele: a primeira semana, sem movimento, repete o Caixa inicial */
    expect(resumoPorSemanaCpr(serieDoSaldoCpr(rec(SET), 1000, real), SET)[0]).toMatchObject({ de: '2026-09-01', pagar: 0, receber: 0, saldo: 700 });
  });
  it('sem saldo em caixa (cartão de crédito) nada do realizado é lido', () => {
    const s = serieDoSaldoCpr(rec(OUT), null, REAL_OUT);
    expect([s.inicial, s.fim, s.menor, s.realizados.length]).toEqual([null, null, null, 0]);
  });
  it('o resumo por semana parte do Caixa inicial e fecha no saldo no fim', () => {
    const s = serieDoSaldoCpr(rec(OUT), 1000, REAL_OUT);
    const sem = resumoPorSemanaCpr(s, OUT);
    expect(sem[0]).toMatchObject({ de: '2026-10-01', ate: '2026-10-04', pagar: 1800, receber: 1800, saldo: 1000 });
    expect(sem[sem.length - 1].saldo).toBe(1050);
  });
  it('cartões: o número grande é SÓ conta; por status só o em aberto do período; a transferência fica à parte', () => {
    const todas = rec(OUT).cartoes;
    expect(todas.periodo.pagar).toEqual({ valor: 750, contas: 3 });
    expect(todas.periodo.receber).toEqual({ valor: 900, contas: 1 });
    expect(todas.porStatus.pagar).toEqual({ programado: 500, agendado: 200, previsto: 50 });    // o vencido (programado, 100) NÃO entra
    expect(todas.porStatus.receber).toEqual({ previsto: 900 });
    expect(todas.transferencias).toEqual({ pagar: { valor: 300, contas: 1 }, receber: { valor: 300, contas: 1 } });
    expect(todas.vencidosContam.pagar).toEqual({ valor: 100, contas: 1 });
    /* uma conta: só a ponta dela */
    expect(rec(OUT, 'A').cartoes.transferencias).toEqual({ pagar: { valor: 300, contas: 1 }, receber: { valor: 0, contas: 0 } });
    expect(rec(OUT, 'B').cartoes.transferencias).toEqual({ pagar: { valor: 0, contas: 0 }, receber: { valor: 300, contas: 1 } });
    expect(rec(OUT, 'B').cartoes.periodo.pagar.valor).toBe(0);
    /* transferência VENCIDA que conta no saldo: fica fora do cartão "Vencidos que contam" (só contas) */
    const comVencida = recortarCpr([...linhas, conta('2026-10-03', 80, { tipo_operacao: '3-Transferências', conta_bancaria_id: 'A', conta_destino_id: 'B' })],
      { periodo: OUT, hoje: HOJE, ancoras: ANC, conta: 'A' });
    expect(comVencida.vencidos.contam.pagar.valor).toBe(180);
    expect(comVencida.cartoes.vencidosContam.pagar).toEqual({ valor: 100, contas: 1 });
  });
  it('o dono do recorte continua sem importar o dono do caixa (o realizado chega como objeto)', () => {
    const fonte = readFileSync(resolve(__dirname, 'cprRecorte.ts'), 'utf8');
    expect(fonte).not.toMatch(/from ['"][^'"]*saldoEmCaixa['"]/);
    const tela = readFileSync(resolve(__dirname, '../../components/financeiro-v2/ContasPagarReceberTab.tsx'), 'utf8');
    expect(tela).toContain('realizadoDoCaixa(');
    /* a busca sabe achar */
    expect(tela).toMatch(/from ['"][^'"]*saldoEmCaixa['"]/);
  });
});

/* CPR-CAIXA-INICIAL-SEMPRE-01 — o seletor de conta lista toda conta com QUALQUER linha no período (paga, em aberto, ponta de
   transferência), as dos vencidos com a caixa ligada, e a conta já escolhida. Dado sintético. */
describe('CPR-CAIXA-INICIAL-SEMPRE-01 — quem entra no seletor de conta', () => {
  const AGO = { de: '2026-08-01', ate: '2026-08-31' };
  const paga = (venc: string, valor: number, contaId: string, o: Partial<ContaCpr> = {}) =>
    conta(venc, valor, { conta_bancaria_id: contaId, status_transacao: 'realizado', data_pagamento: venc, ...o });
  const op = (periodo: { de: string; ate: string }, o: { contaEscolhida?: string | null } = {}) =>
    ({ periodo, hoje: HOJE, contaEscolhida: o.contaEscolhida });
  const nomes = (r: { conta: string }[]) => r.map((c) => c.conta).sort();

  it('mês passado SÓ DE PAGAS: a conta aparece, com a pagar e a receber zero (paga nunca soma) — e a faixa não a desenha', () => {
    const linhas = [paga('2026-08-05', 100, 'A'), paga('2026-08-20', 40, 'B', { tipo_operacao: '1-Entradas', conta_bancaria_id: null, conta_destino_id: 'B' })];
    const r = resumoPorContaCpr(linhas, op(AGO));
    expect(nomes(r)).toEqual(['A', 'B']);
    expect(r.every((c) => c.pagar.valor === 0 && c.pagar.contas === 0 && c.receber.valor === 0)).toBe(true);
    expect(contasDaFaixaCpr(r)).toEqual([]);
    /* a paga com vencimento FORA do período não traz a conta */
    expect(resumoPorContaCpr([paga('2026-07-31', 100, 'A'), paga('2026-09-01', 100, 'B')], op(AGO))).toEqual([]);
  });
  it('conta com movimento REALIZADO no período (lida do caixa) entra mesmo sem linha nenhuma — a pílula Realizado desligada', () => {
    const r = resumoPorContaCpr([conta('2026-08-10', 70, { conta_bancaria_id: 'A' })], { ...op(AGO), comRealizado: ['B', 'A'] });
    expect(r.map((c) => [c.conta, c.pagar.valor, c.pagar.contas])).toEqual([['A', 0, 0], ['B', 0, 0]]);   // CPR-AJUSTES-20-10c: o vencido do encerrado não soma (vai para "Saem hoje")
    expect(nomes(resumoPorContaCpr([], { ...op(AGO), comRealizado: ['B'] }))).toEqual(['B']);
    expect(resumoPorContaCpr([], op(AGO))).toEqual([]);
    const tela = readFileSync(resolve(__dirname, '../../components/financeiro-v2/ContasPagarReceberTab.tsx'), 'utf8');
    expect(tela).toContain('contasComRealizadoNoPeriodo(caixaTodas.argumentos, periodo.de, periodo.ate)');
    expect(tela).toContain('contaEscolhida: contaSel, comRealizado })');
  });
  it('só em aberto: como sempre; misto: as duas contas, e só a em aberto tem valor', () => {
    const aberto = [conta('2026-10-10', 70, { conta_bancaria_id: 'A' })];
    expect(resumoPorContaCpr(aberto, op(MES)).map((c) => [c.conta, c.pagar.valor])).toEqual([['A', 70]]);
    const misto = [...aberto, paga('2026-10-02', 500, 'B')];
    expect(resumoPorContaCpr(misto, op(MES)).map((c) => [c.conta, c.pagar.valor, c.pagar.contas])).toEqual([['A', 70, 1], ['B', 0, 0]]);
    expect(contasDaFaixaCpr(resumoPorContaCpr(misto, op(MES))).map((c) => c.conta)).toEqual(['A']);
  });
  it('ponta de transferência PAGA no período traz as DUAS contas; sem conta definida entra como uma conta', () => {
    const t = paga('2026-08-10', 300, 'A', { tipo_operacao: '3-Transferências', conta_destino_id: 'B' });
    expect(nomes(resumoPorContaCpr([t], op(AGO)))).toEqual(['A', 'B']);
    expect(nomes(resumoPorContaCpr([conta('2026-08-10', 9, { status_transacao: 'realizado', data_pagamento: '2026-08-10' })], op(AGO)))).toEqual([SEM_CONTA]);
  });
  it('vencidos: a conta só de vencido entra sempre num período com hoje; no encerrado, só se o vencido é do período ("Saem hoje")', () => {
    const linhas = [conta('2026-09-20', 30, { conta_bancaria_id: 'V' }), conta('2026-10-10', 70, { conta_bancaria_id: 'A' })];
    expect(nomes(resumoPorContaCpr(linhas, op(MES)))).toEqual(['A', 'V']);
    expect(nomes(resumoPorContaCpr(linhas, op({ de: '2026-09-01', ate: '2026-09-30' })))).toContain('V');
    expect(nomes(resumoPorContaCpr(linhas, op({ de: '2026-08-01', ate: '2026-08-31' })))).not.toContain('V');
  });
  it('a conta JÁ ESCOLHIDA continua na lista mesmo sem linha nenhuma no período — uma vez só', () => {
    const linhas = [conta('2026-10-10', 70, { conta_bancaria_id: 'A' })];
    const r = resumoPorContaCpr(linhas, op(MES, { contaEscolhida: 'Z' }));
    expect(r.map((c) => [c.conta, c.pagar.valor, c.pagar.contas])).toEqual([['A', 70, 1], ['Z', 0, 0]]);
    expect(nomes(resumoPorContaCpr(linhas, op(MES, { contaEscolhida: 'A' })))).toEqual(['A']);
    expect(nomes(resumoPorContaCpr(linhas, op(MES, { contaEscolhida: null })))).toEqual(['A']);
  });
  it('a soma das contas continua sendo o total de "Todas", ao centavo (a conta só de pagas soma zero)', () => {
    const linhas = [conta('2026-10-10', 70.1, { conta_bancaria_id: 'A' }), conta('2026-10-11', 0.2, { conta_bancaria_id: 'B' }), paga('2026-10-02', 500, 'C')];
    const r = resumoPorContaCpr(linhas, op(MES));
    const todas = recortarCpr(linhas, { periodo: MES, hoje: HOJE });
    expect(Math.round(r.reduce((s, c) => s + c.pagar.valor * 100, 0))).toBe(Math.round(todas.total.pagar.valor * 100));
    expect(nomes(r)).toEqual(['A', 'B', 'C']);
  });
});

describe('CPR-CAIXA-INICIAL-SEMPRE-01 — a tela parte SEMPRE do Caixa inicial (lido da fonte)', () => {
  const src = (p: string) => readFileSync(resolve(__dirname, p), 'utf8');
  const semComentario = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
  const tela = semComentario(src('../../components/financeiro-v2/ContasPagarReceberTab.tsx'));
  it('a linha fixa do topo é UMA, o Caixa inicial, em todo filtro — o saldo de hoje não é mais a primeira linha', () => {
    expect(Array.from(tela.matchAll(/testId="cpr-caixa-inicial"/g)).length).toBe(1);
    expect(tela).not.toContain('cpr-saldo-hoje');
    expect(tela).not.toContain('titulo={`Saldo hoje');
    expect(tela).toContain("saldo={serie.inicial ? serie.inicial.saldo : null}");
    /* período futuro: a marca de previsto; sem Caixa inicial: "—" com o motivo */
    expect(tela).toContain("quando={serie.inicial && periodo.de > hojeIso ? 'previsto' : undefined}");
    expect(tela).toContain('dica={!serie.inicial ? motivoSemSaldo');
  });
  it('hoje fica marcado NO LUGAR DELE: dias realizados → hoje → vencidos → de hoje em diante', () => {
    /* CPR-AJUSTES-20-10: hoje é um DIA da lista (na ordem das datas, com os vencidos dentro); fora de um período que o contém,
       os vencidos vão num grupo à parte — depois dos dias no encerrado, antes no futuro */
    expect(tela).toContain('...(hojeNoPeriodo ? [hojeIso] : [])');
    expect(tela).toContain('if (serie.encerrado) return [...dias, ...fim, ...depois];');
    expect(tela).toContain('if (futuro) return [...topo, ...dias, ...fim];');
    expect(tela).toContain('return [...dias, ...fim];');
    /* dia antes de hoje sem o Caixa inicial fica SEM saldo — nunca com o saldo de hoje */
    expect(tela).toContain('saldo: chave < hojeIso && !temRealizado ? null : corrente');
    expect(tela).toContain('let corrente: number | null = serie.inicial ? serie.inicial.saldo : null;');
  });
  it('período encerrado: o rodapé mostra as quantidades e os totais do REALIZADO; o gráfico diz "realizado"', () => {
    /* CPR-AJUSTES-20-10b: o rodapé é do dono; no encerrado ele devolve o REALIZADO do período, com a contagem dos lançamentos */
    expect(tela).toContain('const fimDoPeriodo = rodapeDoPeriodoCpr(recorte, serie);');
    const SET = { de: '2026-09-01', ate: '2026-09-30' };
    const r = recortarCpr([conta('2026-09-15', 999, { conta_bancaria_id: 'A' })], { periodo: SET, hoje: HOJE, ancoras: new Map([['A', '2026-09-30']]) });
    const s = serieDoSaldoCpr(r, 1000, { inicial: { data: '2026-08-31', saldo: 700 }, dias: [
      { data: '2026-09-10', entradas: 500, saidas: 0, nEntradas: 1, nSaidas: 0, saldo: 1200 },
      { data: '2026-09-20', entradas: 0, saidas: 1500, nEntradas: 0, nSaidas: 1, saldo: -300 }] });
    expect(rodapeDoPeriodoCpr(r, s)).toEqual({ pagar: { valor: 1500, contas: 1 }, receber: { valor: 500, contas: 1 }, contas: 0, realizados: 2, encerrado: true });
    expect(tela).toContain('valor={rodape.receber - rodape.pagar} saldo={filtroLigado ? undefined : serie.fim}');
    expect(src('../../components/financeiro-v2/CprFluxoPrevisto.tsx')).toContain("{encerradoEm ? 'Fluxo de caixa realizado' : 'Fluxo de caixa previsto'}");
  });
  it('o seletor não tem opção montada à mão na tela: a conta escolhida vem do dono', () => {
    expect(tela).not.toContain('!resumoContas.some((c) => c.conta === contaSel)');
    expect(Array.from(tela.matchAll(/\.\.\.resumoContas\.map\(\(c\) => \(\{ value: c\.conta/g)).length).toBe(1);
  });
});
