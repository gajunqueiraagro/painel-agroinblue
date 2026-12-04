/**
 * UI-ATUALIZANDO-01 — o "−null no mês" do cartão "Caixa no fim do mês" (Santa Rita, out/26: saldo de set gravado, o de out não; a série
 * traz NaN no mês sem saldo). Faltando um saldo: "—" com o porquê no ⓘ; nunca "null", "NaN" nem zero.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { render, screen } from '@testing-library/react';
import { saldoOuNulo, variacaoDoCaixa } from './variacaoDoCaixa';
import { CartoesDoTopo } from './CartoesDoTopo';

const fmt = (v: number) => `R$ ${(v / 1e3).toFixed(1).replace('.', ',')}K`;
const base = { isPeriodo: false, rotuloInicio: 'set/26', rotuloFim: 'out/26', formatar: fmt };

describe('saldoOuNulo', () => {
  it('só número finito é saldo; zero é saldo', () => {
    expect([NaN, Infinity, -Infinity, undefined, null].map(saldoOuNulo)).toEqual([null, null, null, null, null]);
    expect(saldoOuNulo(0)).toBe(0);
    expect(saldoOuNulo(-12.5)).toBe(-12.5);
  });
});

describe('variacaoDoCaixa', () => {
  it('o caso da Santa Rita: o fim do mês sem saldo (NaN) → "—" e o porquê diz o mês que falta', () => {
    const r = variacaoDoCaixa({ ...base, saldoInicial: 3287990.32, saldoFinal: NaN });
    expect(r.detalhe).toBe('—');
    expect(r.detalhe).not.toMatch(/null|NaN/);
    expect(r.porque).toContain('Sem o saldo de out/26');
    expect(r.porque).not.toContain('set/26');
  });
  it('sem os dois saldos: o porquê diz os dois meses', () => {
    expect(variacaoDoCaixa({ ...base, saldoInicial: undefined, saldoFinal: null }).porque).toContain('set/26 e out/26');
  });
  it('com os dois: o sinal e o valor; sem porquê', () => {
    expect(variacaoDoCaixa({ ...base, saldoInicial: 1000, saldoFinal: 381000 })).toEqual({ detalhe: '+R$ 380,0K no mês', porque: null });
    expect(variacaoDoCaixa({ ...base, saldoInicial: 381000, saldoFinal: 1000, isPeriodo: true }).detalhe).toBe('−R$ 380,0K no ano');
  });
  it('zero não é ausente: saldo 0 → 0 de variação, com número', () => {
    expect(variacaoDoCaixa({ ...base, saldoInicial: 0, saldoFinal: 0 }).detalhe).toBe('+R$ 0,0K no mês');
  });
  it('o formatador que devolve null nunca vira "null" na tela', () => {
    const r = variacaoDoCaixa({ ...base, saldoInicial: 1, saldoFinal: 2, formatar: () => null });
    expect(r.detalhe).toBe('—');
    expect(r.porque).toBeTruthy();
  });
});

describe('o cartão: "—" com o ⓘ', () => {
  it('o ⓘ aparece com o porquê no title; sem porquê, não aparece', () => {
    const { rerender } = render(<CartoesDoTopo cartoes={[{ id: 'caixa', titulo: 'Caixa no fim do mês', valor: null, detalhe: '—', porque: 'Sem o saldo de out/26', abrir: 'Abrir' }]} />);
    expect(screen.getByTestId('vg-cartao-caixa-porque').getAttribute('title')).toBe('Sem o saldo de out/26');
    expect(screen.getByTestId('vg-cartao-caixa').textContent).not.toMatch(/null|NaN/);
    rerender(<CartoesDoTopo cartoes={[{ id: 'caixa', titulo: 'Caixa no fim do mês', valor: 'R$ 3,3M', detalhe: '+R$ 1,0K no mês', abrir: 'Abrir' }]} />);
    expect(screen.queryByTestId('vg-cartao-caixa-porque')).toBeNull();
  });
});

describe('trava na fonte (V2Home)', () => {
  const src = readFileSync('src/v2/pages/V2Home.tsx', 'utf8');
  it('o saldo da série passa pelo saldoOuNulo (o `?? null` não pega NaN) e o detalhe vem do variacaoDoCaixa', () => {
    /* HOTFIX VG × CONCILIAÇÃO (Chat 16:05): o saldo é o da CONCILIAÇÃO (a mesma consulta, render-only), não mais a série do painel */
    expect(src).toContain('const caixaDono = caixaDaConciliacao(resumosDoCaixa.map((q) => q.data ?? null));');
    expect(src).toContain("consultaDoResumoMes(clienteAtual?.id");
    expect(src).not.toContain('caixaReal.saidas   - totalSaidasExibidas');
    expect(src).not.toMatch(/serieCaixa\[[^\]]+\] \?\? null/);
    expect(src).toContain('detalhe: variacaoCaixa?.detalhe ?? null, porque: variacaoCaixa?.porque ?? null');
    expect(src).not.toContain('fmtRAbreviado(Math.abs(variacaoCaixa))');
  });
  it('as outras interpolações de contagem/área da Visão geral não deixam NaN virar "null"', () => {
    expect(src).toContain("valor == null || !Number.isFinite(valor) ? '—'");
    expect(src).toContain('v == null || !Number.isFinite(v) ? null : `${fmtN(v, 0)} ha`');
  });
});
