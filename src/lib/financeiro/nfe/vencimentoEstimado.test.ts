/** NOTA-SEM-DUPLICATA-ESTIMADO-01 + Chat 11:47/11:49 — o caso REAL do print: NF 546.133 Elos, R$ 160,20, emissão sintética 08/11/2026,
 *  Ourocard (fecha dia 5, vence dia 16 — dados de bancada). Cena banco → cartão → banco. */
import { describe, expect, it } from 'vitest';
import { aoTrocarAConta, vencimentoEstimado, type EstimativaDoPagamento } from './vencimentoEstimado';

const OUROCARD = { vencimento: { dia: 16, origem: 'digitado' as const }, fechamento: 5, aviso: null };
const SEM_HIST: EstimativaDoPagamento = { vencimento: '2026-12-08', base: 'emissao_30', dias: 30, compras: 1, contaId: null, contaVezes: 0, contaDe: 0, forma: null, formaVezes: 0 };
const PRAZO: EstimativaDoPagamento = { ...SEM_HIST, base: 'prazo_medio', dias: 15, compras: 5 };

describe('vencimento estimado (nota sem duplicata)', () => {
  it('E1 cartão: a FATURA em que a compra cai (comprou 08/11 depois do fechamento 05 → fatura de dez, 16/12), nunca emissão + 30', () => {
    expect(vencimentoEstimado('2026-11-08', OUROCARD, SEM_HIST)).toMatchObject({ data: '2026-12-16', base: 'fatura', selo: 'estimado · fatura de dez' });
  });
  it('E2 banco: o prazo médio do fornecedor (≥ 3 compras), senão emissão + 30', () => {
    expect(vencimentoEstimado('2026-11-08', null, PRAZO)).toMatchObject({ data: '2026-11-23', base: 'prazo_medio' });
    expect(vencimentoEstimado('2026-11-08', null, SEM_HIST)).toMatchObject({ data: '2026-12-08', base: 'emissao_30' });
  });
  it('E3 a cena banco → cartão → banco: o ESTIMADO se recalcula a cada troca', () => {
    let v = aoTrocarAConta({ data: '', origem: null }, vencimentoEstimado('2026-11-08', null, SEM_HIST));
    expect(v).toMatchObject({ data: '2026-12-08', origem: 'estimado', chip: null });
    v = aoTrocarAConta(v, vencimentoEstimado('2026-11-08', OUROCARD, SEM_HIST));
    expect(v).toMatchObject({ data: '2026-12-16', origem: 'estimado', chip: null });
    v = aoTrocarAConta(v, vencimentoEstimado('2026-11-08', null, SEM_HIST));
    expect(v.data).toBe('2026-12-08');
  });
  it('E4 o DIGITADO nunca é sobrescrito calado: vira o chip "usar o vencimento da fatura: 16/12 ⟲"; o da nota não muda', () => {
    const v = aoTrocarAConta({ data: '2026-11-20', origem: 'manual' }, vencimentoEstimado('2026-11-08', OUROCARD, SEM_HIST));
    expect(v).toMatchObject({ data: '2026-11-20', origem: 'manual', chip: { texto: 'usar o vencimento da fatura: 16/12 ⟲', data: '2026-12-16' } });
    expect(aoTrocarAConta({ data: '2026-11-20', origem: 'nota' }, vencimentoEstimado('2026-11-08', OUROCARD, SEM_HIST)).chip).toBeNull();
  });
});
