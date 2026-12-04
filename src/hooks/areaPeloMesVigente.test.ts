/* VG-AREA-FONTE-UNICA-01 — a pecuária do bloco "Área no mês" pela área VIGENTE no mês, nunca a de hoje (o caso real da NJ, out/26) */
import { describe, it, expect } from 'vitest';
import { lerLinhasDoPasto, somarPeloMesVigente, type LinhaDoPastoNoFechamento } from './useFechamentoArea';
import { areaDeDaLista } from '@/lib/pastos/areaDoPastoNoMes';

const L = (pasto_id: string, ano_mes: string, tipo: string, fazenda_id = 'PUR'): LinhaDoPastoNoFechamento =>
  ({ fazenda_id, ano_mes, tipo_uso_mes: tipo, pasto_id, pasto: { tipo_uso: 'cria' } });
/* o mapa do banco: P11 72,80 em outubro e 66,50 a partir de 01/11; P12A / P12 B/C/D trocaram de cerca em 01/11 */
const AREA = areaDeDaLista([
  { pastoId: 'P11', anoMes: '2026-10', area: 72.8, fonte: 'fechado' }, { pastoId: 'P11', anoMes: '2026-11', area: 66.5, fonte: 'vigencia' },
  { pastoId: 'P12A', anoMes: '2026-10', area: 126.4, fonte: 'fechado' }, { pastoId: 'P12A', anoMes: '2026-11', area: 54.36, fonte: 'vigencia' },
  { pastoId: 'P12BCD', anoMes: '2026-10', area: 56, fonte: 'fechado' }, { pastoId: 'P12BCD', anoMes: '2026-11', area: 124.2, fonte: 'vigencia' },
  { pastoId: 'P5', anoMes: '2026-10', area: 187.1, fonte: 'fechado' },
]);

describe('VG-AREA-FONTE-UNICA-01 — somarPeloMesVigente', () => {
  it('outubro soma a área de OUTUBRO (255,20), não a de hoje (245,06); novembro, a nova', () => {
    const linhas = ['P11', 'P12A', 'P12BCD'].flatMap((p) => [L(p, '2026-10', 'cria'), L(p, '2026-11', 'cria')]);
    const { pec } = somarPeloMesVigente(linhas, AREA);
    expect(pec.get('PUR|2026-10')).toBeCloseTo(255.2, 2);
    expect(pec.get('PUR|2026-11')).toBeCloseTo(245.06, 2);
  });
  it('agricultura do mês vai ao destino, não à pecuária', () => {
    const { pec, destinos } = somarPeloMesVigente([L('P5', '2026-10', 'agricultura'), L('P11', '2026-10', 'cria')], AREA);
    expect(pec.get('PUR|2026-10')).toBeCloseTo(72.8, 2);
    expect(destinos.get('PUR|2026-10')?.agricultura).toBeCloseTo(187.1, 2);
  });
  it('pasto sem área no mapa: o (fazenda, mês) inteiro sai do recálculo (o chamador usa o snapshot), nunca a área de hoje', () => {
    const { pec, destinos, semArea } = somarPeloMesVigente([L('P11', '2026-10', 'cria'), L('DESCONHECIDO', '2026-10', 'cria')], AREA);
    expect(semArea.has('PUR|2026-10')).toBe(true);
    expect(pec.has('PUR|2026-10')).toBe(false);
    expect(destinos.has('PUR|2026-10')).toBe(false);
  });
  it('lerLinhasDoPasto: a linha do PostgREST vira a linha do fechamento; sem pasto_id fica fora', () => {
    expect(lerLinhasDoPasto([{ fazenda_id: 'F', ano_mes: '2026-10', tipo_uso_mes: null, pasto_id: 'P', pasto: { tipo_uso: 'cria' } },
      { fazenda_id: 'F', ano_mes: '2026-10', tipo_uso_mes: 'cria' }])).toEqual([{ fazenda_id: 'F', ano_mes: '2026-10', tipo_uso_mes: null, pasto_id: 'P', pasto: { tipo_uso: 'cria' } }]);
  });
});
