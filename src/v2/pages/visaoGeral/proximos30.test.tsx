/**
 * VG-AJUSTES-02 item 3 (mock v3 aprovado, Gabriel 04/12 10:07; D1–D4) — o "Próximos 30 dias":
 *   - os vencidos pelo CASO do banco: os já pagos sem baixa (o Coimma que o BRDE pagou direto) NUNCA entram nos maiores vencidos;
 *   - D1: o saldo projetado pela regra da CPR (os números do NJ de 04/12, lidos no proto);
 *   - REGRA DE COR: o valor pela natureza, o vencido só na data;
 *   - D3: as listas têm tamanho FIXO (a altura não muda com menos linhas); sem "prontos/faltando".
 */
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { LinhasProximos30, corDaData, corDoValor, fmtNatureza } from './ProximosTrintaDias';
import { QUANTOS, SELO_EXPLICADO, maioresAReceber, ordemDoMaior, saldoProjetado, separarVencidos, vesperaDe, type DadosProximos30 } from './leitorProximos30';
import { PrecisaDeAtencao } from './AtencaoEAtalhos';
import type { VencidoProposto } from '@/lib/financeiro/vencidos';

const v = (id: string, caso: VencidoProposto['caso'], valor: number, vencimento = '2026-11-10', entrada = false): VencidoProposto => ({
  id, caso, entrada, vencimento, competencia: null, descricao: `d-${id}`, fornecedor: `F ${id}`, contaId: null, conta: 'Itau BBA', valor, status: 'programado',
  mesVizinhoPago: false, vizinho: null, parLancamentoId: null, parExtratoId: null, parContaId: null, parData: null, nomeDifere: false, financiamentoId: null, prova: null,
});

describe('os vencidos pelo caso do banco (Chat 10:05: não alardear dívida que o banco já pagou)', () => {
  const lista = [v('semecat', 'saldo_contrato', 250000, '2026-09-02'), v('coimma', 'pago_direto', 108000), v('inpasa', 'sem_pista', 46851),
    v('extr', 'extrato', 9000), v('cart', 'cartao', 500), v('dup', 'duplicado', 400.02), v('iguacu', 'sem_pista', 42075), v('ent', 'sem_pista', 1, '2026-11-01', true)];
  it('os já pagos (extrato · cartão · pago direto · duplicado) saem da dívida e dos maiores; o saldo do contrato fica, com o selo', () => {
    const r = separarVencidos(lista, null);
    expect(r.maiores.map((l) => l.id)).toEqual(['semecat', 'inpasa', 'iguacu']);
    expect(r.maiores[0].selo).toBe('contrato');
    expect(SELO_EXPLICADO.contrato).toMatch(/^saldo do contrato · recurso próprio/);
    expect(r.abertos).toEqual({ n: 3, valor: 338926 });
    expect(r.jaPagos).toEqual({ n: 4, valor: 117900.02, porCaso: { pago_direto: 1, extrato: 1, cartao: 1, duplicado: 1 } });
  });
  it('numa fazenda: só os ids dela (a proposta do banco é do cliente inteiro)', () => {
    const r = separarVencidos(lista, new Set(['coimma', 'inpasa']));
    expect(r.abertos.n).toBe(1);
    expect(r.jaPagos.n).toBe(1);
  });
});

describe('D1 — o saldo projetado pela regra da CPR', () => {
  /* NJ 04/12/2026 (proto): caixa 65.839,11 · vencidos a pagar 939.769,51 em aberto + 249.848,80 já pagos · vencidos a receber 561.678,36 ·
     a pagar 846.094,24 · a receber 114.416,52 */
  const nj = { caixaHoje: 65839.11, vencidoPagar: { n: 241, valor: 939769.51 }, jaPagos: { n: 117, valor: 249848.8, porCaso: {} },
    vencidoReceber: { n: 7, valor: 561678.36 }, aPagar: { n: 284, valor: 846094.24 }, aReceber: { n: 6, valor: 114416.52 } };
  it('a regra ao pé da letra (todo vencido em aberto conta) = −1.293.778,56', () => {
    expect(saldoProjetado(nj, false)).toBe(-1293778.56);
  });
  it('o D5 (pendente): sem os já pagos = −1.043.929,76', () => {
    expect(saldoProjetado(nj, true)).toBe(-1043929.76);
  });
  it('sem o caixa de hoje (numa fazenda) = nulo, nunca um número sem a base', () => {
    expect(saldoProjetado({ ...nj, caixaHoje: null })).toBeNull();
  });
  it('a véspera e a ordem que traz o maior primeiro (o valor da RPC é com sinal)', () => {
    expect(vesperaDe('2026-12-01')).toBe('2026-11-30');
    expect(ordemDoMaior('2-Saídas')).toEqual({ campo: 'valor', dir: 'asc' });
    expect(ordemDoMaior('1-Entradas')).toEqual({ campo: 'valor', dir: 'desc' });
  });
  it('os maiores a receber juntam vencidos e janela, o maior primeiro', () => {
    const l = (id: string, valor: number) => ({ id, vencimento: '2026-12-10', fornecedor: null, descricao: null, conta: null, valor, entrada: true, selo: null });
    expect(maioresAReceber([l('a', 447261.84)], [l('b', 102532.2), l('c', 4210.42), l('d', 2973.9)]).map((x) => x.id)).toEqual(['a', 'b', 'c']);
  });
});

const linha = (id: string, vencimento: string, valor: number, entrada = false) =>
  ({ id, vencimento, fornecedor: `Fornecedor ${id}`, descricao: `Desc ${id}`, conta: 'Banco do Brasil', valor, entrada, selo: null });
const DADOS: DadosProximos30 = {
  janela: { de: '2026-12-04', ate: '2027-01-02' }, caixaHoje: 65839.11, conciliadoAte: '2026-08-31',
  aPagar: { n: 284, valor: 846094.24 }, aReceber: { n: 6, valor: 114416.52 }, vencidoPagar: { n: 241, valor: 939769.51 },
  jaPagos: { n: 117, valor: 249848.8, porCaso: { extrato: 42, cartao: 73, pago_direto: 1, duplicado: 1 } }, vencidoReceber: { n: 7, valor: 561678.36 },
  maioresVencidos: [linha('v1', '2026-09-02', 250000)], maioresAPagar: [linha('p1', '2026-12-04', 44000), linha('p2', '2026-12-15', 42500)],
  maioresAReceber: [linha('r1', '2026-11-16', 447261.84, true), linha('r2', '2026-12-10', 102532.2, true)], saldoProjetado: -1293778.56,
};

describe('a tela (mock v3)', () => {
  it('sem "prontos (verde)" nem "faltando (âmbar)"', () => {
    const { container } = render(<LinhasProximos30 dados={DADOS} hoje="2026-12-04" />);
    expect(container.textContent).not.toMatch(/prontos|faltando/);
  });
  it('a faixa: caixa, a receber, a pagar e o saldo, com o vencido embaixo', () => {
    render(<LinhasProximos30 dados={DADOS} hoje="2026-12-04" />);
    expect(screen.getByTestId('vg-p30-caixa-valor').textContent).toBe('65.839');
    expect(screen.getByTestId('vg-p30-a-receber-valor').textContent).toBe('+114.417');
    expect(screen.getByTestId('vg-p30-a-pagar-valor').textContent).toBe('−846.094');
    expect(screen.getByTestId('vg-p30-saldo-valor').textContent).toBe('−1.293.779');
    expect(screen.getByTestId('vg-p30-a-pagar').textContent).toContain('−939.770 vencido (241)');
    expect(screen.getByTestId('vg-p30-caixa').textContent).toContain('conciliado até 31/08/2026');
  });
  it('REGRA DE COR: valor pela natureza (saída vermelha mesmo a vencer; entrada verde mesmo vencida); vencido só na data', () => {
    render(<LinhasProximos30 dados={DADOS} hoje="2026-12-04" />);
    const pagar = screen.getAllByTestId('vg-p30-linha-pagar');
    expect(within(pagar[1]).getByTestId('vg-p30-valor').className).toContain('text-red-600');
    expect(within(pagar[1]).getByTestId('vg-p30-data').className).not.toContain('text-red-600');
    /* hoje não é vencido */
    expect(within(pagar[0]).getByTestId('vg-p30-data').className).not.toContain('text-red-600');
    const receber = screen.getAllByTestId('vg-p30-linha-receber');
    expect(within(receber[0]).getByTestId('vg-p30-valor').className).toContain('text-emerald-600');
    expect(within(receber[0]).getByTestId('vg-p30-data').className).toContain('text-red-600');
    expect(within(receber[1]).getByTestId('vg-p30-data').className).not.toContain('text-red-600');
    expect(corDoValor(false)).toBe('text-red-600');
    expect(corDaData('2026-12-03', '2026-12-04')).toBe('text-red-600');
    expect(fmtNatureza(10, false)).toBe('−10');
  });
  it('D3: as listas têm tamanho FIXO (3 · 5 · 3): a linha que falta fica vazia e a altura não muda', () => {
    const { container } = render(<LinhasProximos30 dados={DADOS} hoje="2026-12-04" />);
    const n = container.querySelectorAll('[data-testid="vg-p30-tabela"] tbody tr').length;
    const { container: c2 } = render(<LinhasProximos30 dados={{ ...DADOS, maioresVencidos: [], maioresAPagar: [], maioresAReceber: [] }} hoje="2026-12-04" />);
    expect(c2.querySelectorAll('[data-testid="vg-p30-tabela"] tbody tr').length).toBe(n);
    expect(n).toBe(QUANTOS.vencidos + QUANTOS.aPagar + QUANTOS.aReceber + 3 /* cabeças */ + 2 /* "e mais" */ + 1 /* já pagos */);
  });
  it('a linha cinza dos já pagos diz os casos e leva à CPR; a linha abre o lançamento', () => {
    const abrir = vi.fn(); const cpr = vi.fn();
    render(<LinhasProximos30 dados={DADOS} hoje="2026-12-04" onAbrir={abrir} onIrCpr={cpr} />);
    const jp = screen.getByTestId('vg-p30-ja-pagos');
    expect(jp.textContent).toContain('Já pagos sem baixa · 117 › Resolver');
    /* o rótulo curto na linha (nunca corta); os casos no title */
    expect(jp.querySelector('td')?.getAttribute('title')).toContain('Já pagos, falta a baixa · 117 (extrato 42 · cartão 73 · pago direto pelo financiamento 1 · duplicado 1)');
    fireEvent.click(within(jp).getByRole('button'));
    expect(cpr).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getAllByTestId('vg-p30-linha-pagar')[0]);
    expect(abrir).toHaveBeenCalledWith('p1');
  });
});

describe('Pendências do mês — a linha inteira leva à tela certa', () => {
  it('clicar na LINHA chama o destino (uma vez); o botão também, sem dobrar', () => {
    const ir = vi.fn();
    render(<PrecisaDeAtencao itens={[{ id: 'venc-ja-pagos', texto: 'Vencidos já pagos · falta a baixa', numero: 117, acao: 'Resolver', onIr: ir }]} />);
    fireEvent.click(screen.getByTestId('vg-atencao-venc-ja-pagos').firstElementChild!);
    expect(ir).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: /Resolver/ }));
    expect(ir).toHaveBeenCalledTimes(2);
  });
  it('a Visão geral põe os vencidos logo depois da Conciliação (leitura da fonte)', () => {
    const src = readFileSync('src/v2/pages/V2Home.tsx', 'utf8');
    expect(src).toContain("itens={[...atencaoVG.filter(i => i.id.startsWith('conc-')), ...vencidosNaAtencaoVG, ...atencaoVG.filter(i => !i.id.startsWith('conc-'))]}");
  });
});
