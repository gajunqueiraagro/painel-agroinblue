/** NF-121332 (Chat 30/11 07:18, NJ) — a 3/3 da compra da NF 119.238 (2.100,00, 10/12/2026) NUNCA é "É esta" da NF 121.332 (3 × 2.100,00:
 *  10/12, 10/01, 10/02): as 3 parcelas da nota nascem com "Criar" e a compra da 119.238 fica de fora, dita com o nº. As linhas como a
 *  `fn_nota_ja_lancada` devolveu no proto (só leitura, 30/11). */
import { describe, expect, it } from 'vitest';
import { casarJaLancados, comprasDeOutraNota, type LancamentoJaLancado } from './jaLancada';

const F = '88e76148';
const l = (o: Partial<LancamentoJaLancado>): LancamentoJaLancado => ({ id: 'x', vencimento: null, pagamento: null, competencia: '2026-09-03', descricao: null,
  valorCent: 210000, status: 'programado', conciliado: false, financiamentoId: F, numeroDocumento: null, fornecedorId: 'uniao', fornecedorNome: 'União',
  fornecedorPor: 'cnpj', parcelas: [], por: ['soma'], cancelado: false, ...o });
const COMPRA_119238 = [
  l({ id: 'p1', descricao: 'Adensado 30 BS 1/3', vencimento: '2026-10-10', status: 'realizado', conciliado: true, numeroDocumento: '119238' }),
  l({ id: 'p2', descricao: 'Adensado 30 BS 2/3', vencimento: '2026-11-10' }),
  l({ id: 'p3', descricao: 'Adensado 30 BS 3/3', vencimento: '2026-12-10', por: ['valor', 'soma'], parcelas: [{ n: 1, difCent: 0, difDias: 0 }] }),
];
const NOTA = [{ n: 1, vencimento: '2026-12-10', valorCent: 210000 }, { n: 2, vencimento: '2027-01-10', valorCent: 210000 }, { n: 3, vencimento: '2027-02-10', valorCent: 210000 }];

describe('a compra de OUTRA nota (NF 121.332 × compra da NF 119.238)', () => {
  it('O1 a compra é da 119.238 (o nº vive só na 1/3) → nenhuma parcela da nota casa com ela; as 3 faltam (Criar); a frase diz o nº', () => {
    const j = casarJaLancados(NOTA, COMPRA_119238, 630000, '121332');
    expect(j?.porParcela.map((x) => x.lancamento?.id ?? null)).toEqual([null, null, null]);
    expect(j?.alvos ?? []).toEqual([]);
    expect(j?.outraCompra.map((x) => x.id)).toEqual(['p1', 'p2', 'p3']);
    expect([...(j?.nfDaOutraCompra ?? new Map())]).toEqual([[F, '119.238']]);
  });
  it('O2 (mutação: sem o nº da nota, o defeito de hoje) a 3/3 vira a parcela 1 da nota', () => {
    expect(casarJaLancados(NOTA, COMPRA_119238, 630000)?.porParcela[0].lancamento?.id).toBe('p3');
  });
  it('O3 a compra com o nº DESTA nota (ou a chave, ou o escolhido à mão) segue sendo dela', () => {
    expect(comprasDeOutraNota([...COMPRA_119238, l({ id: 'p4', numeroDocumento: '000.121.332' })], '121332').size).toBe(0);
    expect(comprasDeOutraNota([l({ id: 'q', numeroDocumento: '119238', por: ['escolhido'] })], '121332').size).toBe(0);
    expect(comprasDeOutraNota(COMPRA_119238, null).size).toBe(0);
  });
});
