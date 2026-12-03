import { describe, it, expect } from 'vitest';
import { conciliacaoDoCaixaInicial } from '@/lib/financeiro/caixaInicialConciliado';

const CONTAS = [{ id: 'a', nome: 'Sicredi Lavoura' }, { id: 'b', nome: 'Banco do Brasil' }];
describe('CPR-REGUA-03 (4) — o caixa inicial diz se está conciliado (a âncora da Conciliação, conta a conta)', () => {
  it('toda conta com a âncora na data ou depois = "✓ conciliado até 30/11/2026"', () => {
    const r = conciliacaoDoCaixaInicial('2026-11-30', '2026-12-01', CONTAS, [{ contaId: 'a', data: '2026-11-30' }, { contaId: 'b', data: '2026-12-01' }], []);
    expect(r.tipo).toBe('conciliado');
    expect(r.frase).toBe('✓ conciliado até 30/11/2026');
    expect(r.dica).toBe('Sicredi Lavoura: conciliado até 30/11/2026\nBanco do Brasil: conciliado até 01/12/2026');
  });
  it('uma conta parada antes da data = âmbar "1 conta sem conciliar", e o ⓘ diz qual e até quando', () => {
    const r = conciliacaoDoCaixaInicial('2026-11-30', '2026-12-01', CONTAS, [{ contaId: 'a', data: '2026-10-31' }, { contaId: 'b', data: '2026-11-30' }], []);
    expect(r.tipo).toBe('pendente');
    expect(r.frase).toBe('1 conta sem conciliar até 30/11/2026');
    expect(r.pendentes).toEqual([{ nome: 'Sicredi Lavoura', ate: '2026-10-31' }]);
  });
  it('conta sem nenhum saldo conferido conta como pendente ("sem saldo conferido"); nenhuma conta = sem dado', () => {
    const r = conciliacaoDoCaixaInicial('2026-11-30', '2026-12-01', CONTAS, [{ contaId: 'b', data: '2026-11-30' }], ['Sicredi Lavoura']);
    expect(r.frase).toBe('1 conta sem conciliar até 30/11/2026');
    expect(r.dica).toContain('Sicredi Lavoura: sem saldo conferido');
    expect(conciliacaoDoCaixaInicial('2026-11-30', '2026-12-01', [], [], []).tipo).toBe('sem_dado');
  });
  it('período futuro: confere na véspera de hoje (o caixa inicial é o de hoje estimado)', () => {
    const r = conciliacaoDoCaixaInicial('2026-12-31', '2026-12-01', CONTAS, [{ contaId: 'a', data: '2026-12-01' }, { contaId: 'b', data: '2026-11-30' }], []);
    expect(r.data).toBe('2026-12-01');
    expect(r.frase).toBe('1 conta sem conciliar até 01/12/2026');
  });
});

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
describe('CPR-REGUA-03 (4) — a tela (lida da fonte)', () => {
  it('a linha do Caixa inicial leva o selo da regra, com as âncoras da MESMA leitura do caixa (nenhuma consulta nova)', () => {
    const tela = readFileSync(resolve(__dirname, '../../components/financeiro-v2/ContasPagarReceberTab.tsx'), 'utf8');
    expect(tela).toContain('caixa.ancoraPorConta, caixa.semAncora) : null;');
    expect(tela).toContain('data-testid="cpr-caixa-inicial-conciliado"');
    const ini = tela.slice(tela.indexOf('const linhaDoCaixaInicial = ('), tela.indexOf('testId="cpr-caixa-inicial" regua'));
    expect(ini).toContain('selo={conciliacaoInicial');
  });
});
