/** RECORRENCIA-MODAL-02 — a vigência em pedaços puros (atalhos, régua, frase). Dados SINTÉTICOS. */
import { describe, expect, it } from 'vitest';
import { aplicarAtalho, atalhoDe, fraseDaVigencia, mesesDaVigencia, opcoesDeMes } from './vigenciaDaRecorrencia';

describe('a vigência da recorrência', () => {
  it('V1 os atalhos: este ano, 12 meses, fim da safra, sem fim (horizonte de 12 meses a partir de HOJE); sem Início = o mês de hoje', () => {
    const ctx = { inicio: '2027-01-01', hoje: '2026-12-03', fimDaSafra: '2027-06-30' };
    expect(aplicarAtalho('este_ano', ctx)).toEqual({ inicio: '2027-01-01', fim: '2027-12-31', semFim: false });
    expect(aplicarAtalho('doze_meses', ctx)).toEqual({ inicio: '2027-01-01', fim: '2027-12-31', semFim: false });
    expect(aplicarAtalho('doze_meses', { ...ctx, inicio: '2027-03-01' })).toEqual({ inicio: '2027-03-01', fim: '2028-02-29', semFim: false });
    expect(aplicarAtalho('fim_da_safra', ctx)).toEqual({ inicio: '2027-01-01', fim: '2027-06-30', semFim: false });
    expect(aplicarAtalho('fim_da_safra', { ...ctx, fimDaSafra: null })).toBeNull();
    expect(aplicarAtalho('sem_fim', ctx)).toEqual({ inicio: '2027-01-01', fim: '2027-11-30', semFim: true });
    expect(aplicarAtalho('este_ano', { ...ctx, inicio: '' })).toEqual({ inicio: '2026-12-01', fim: '2026-12-31', semFim: false });
    expect(aplicarAtalho('escolher', ctx)).toBeNull();
    expect(atalhoDe('2027-03-01', '2028-02-29', false, null)).toBe('doze_meses');
    expect(atalhoDe('2027-01-01', '2027-06-30', false, '2027-06-30')).toBe('fim_da_safra');
    expect(atalhoDe('2027-01-01', '2027-11-30', true, null)).toBe('sem_fim');
    expect(atalhoDe('2027-01-01', '2027-04-30', false, null)).toBe('escolher');
  });
  it('V2 a régua: um mês por competência, o vencimento pela MESMA conta do primeiro (mês seguinte, dia aparado no fim do mês)', () => {
    const m = mesesDaVigencia('2027-01-01', '2027-12-31', 31, 'anterior');
    expect(m).toHaveLength(12);
    expect(m[0]).toEqual({ competencia: '2027-01-01', vencimento: '2027-02-28', rotulo: 'jan' });
    expect(m[11]).toEqual({ competencia: '2027-12-01', vencimento: '2028-01-31', rotulo: 'dez' });
    expect(mesesDaVigencia('2027-01-01', '2027-03-31', 10, 'proprio').map((x) => x.vencimento)).toEqual(['2027-01-10', '2027-02-10', '2027-03-10']);
    expect(mesesDaVigencia('2027-05-01', '2027-03-31', 10, 'proprio')).toEqual([]);
  });
  it('V3 a frase do mock', () => {
    const m = mesesDaVigencia('2027-01-01', '2027-12-31', 10, 'anterior');
    expect(fraseDaVigencia(m, 10, 'anterior', 389.9, false)?.replace(/ /g, ' '))
      .toBe('Gera 12 previstos mensais · competência jan a dez/2027 · vencem dia 10 do mês seguinte (1º 10/02/2027, último 10/01/2028) · total R$ 4.678,80');
    expect(fraseDaVigencia(m, 10, 'anterior', 389.9, true)).toContain('sem fim: anda 12 meses à frente');
    expect(fraseDaVigencia([], 10, 'anterior', 1, false)).toBeNull();
  });
  it('V4 as opções de mês: o Início no 1º dia, o Fim no último; o escolhido fora da faixa entra', () => {
    const i = opcoesDeMes('2026-12-03', ['2020-05-01'], false);
    expect(i.find((o) => o.value === '2027-02-01')?.label).toBe('fev/2027');
    expect(i.some((o) => o.value === '2020-05-01')).toBe(true);
    expect(opcoesDeMes('2026-12-03', [], true).find((o) => o.label === 'fev/2028')?.value).toBe('2028-02-29');
  });
});
