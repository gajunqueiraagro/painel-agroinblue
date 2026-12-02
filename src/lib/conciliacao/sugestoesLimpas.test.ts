/**
 * CASAR-SUGESTOES-LIMPAS-01 — a regra dos "Possíveis" (Chat 30/11 17:18). O caso do print (BB, débito 03/11/2026 de 3.484,38 com o nome de uma
 * pessoa) refeito com dado SINTÉTICO: 5 parcelas de financiamento longe, uma CPR de outro banco, uma mensalidade de outro banco, a folha e o
 * 13º da mesma pessoa e os de outra pessoa.
 */
import { describe, it, expect } from 'vitest';
import { limparPossiveis, nomeNoBanco, palavraDoFornecedor, diasAteODebito, somaVemMarcada, type EntradaPossivel } from './sugestoesLimpas';

const MOV = { data: '2026-11-03', valor: -3484.38 };
const E = (chave: string, venc: string | null, valor: number, mais: Partial<EntradaPossivel<string>> = {}): EntradaPossivel<string> => ({
  item: chave, chave, venc, valor, outraConta: false, parcela: false, nomeBate: false, fornecedor: null, marcavel: true, ...mais });

const CASO = [
  E('pronaf-4', '2027-03-01', 39069.68, { parcela: true, fornecedor: 'Banco Sintetico' }),
  E('vagao-3', '2027-08-15', 51572.57, { parcela: true, fornecedor: 'Banco Sintetico' }),
  E('pronaf-5', '2028-03-01', 37526.34, { parcela: true, fornecedor: 'Banco Sintetico' }),
  E('cpr', '2027-02-05', 3250.00, { parcela: true, outraConta: true, fornecedor: 'Outro Banco Sintetico' }),
  E('folha-fulano', '2026-11-02', 1560.00, { nomeBate: true, fornecedor: 'Fulano Sintetico Peres' }),
  E('folha-beltrana', '2026-11-05', 518.00, { fornecedor: 'Beltrana Sintetica Lima' }),
  E('13-fulano', '2026-11-30', 270.17, { nomeBate: true, fornecedor: 'Fulano Sintetico Peres' }),
  E('13-beltrana', '2026-11-30', 462.71, { fornecedor: 'Beltrana Sintetica Lima' }),
  E('mensalidade', '2026-11-03', 3826.03, { outraConta: true, fornecedor: 'Escola Sintetica' }),
];

describe('CASAR-SUGESTOES-LIMPAS-01 · limparPossiveis', () => {
  it('o caso do print: as parcelas longe e de valor longe saem, o de outro banco recolhe à parte, a pessoa do banco vem primeiro', () => {
    const r = limparPossiveis(CASO, MOV);
    expect(r.visiveis.map((e) => e.chave)).toEqual(['folha-fulano', '13-fulano', 'folha-beltrana', '13-beltrana']);
    expect(r.ocultos.map((e) => e.chave).sort()).toEqual(['pronaf-4', 'pronaf-5', 'vagao-3']);
    expect(r.outrosBancos.map((e) => e.chave)).toEqual(['cpr', 'mensalidade']);  // |Δ valor| 234 antes de 342
  });
  it('(3) a combinação: os 2 da pessoa do banco no mês, soma × extrato e a diferença', () => {
    const c = limparPossiveis(CASO, MOV).combinacao;
    expect(c?.entradas.map((e) => e.chave)).toEqual(['folha-fulano', '13-fulano']);
    expect([c?.soma, c?.diferenca]).toEqual([1830.17, 1654.21]);
  });
  it('a combinação pede ≥ 2 do MESMO fornecedor no mês, marcáveis; parcela e já conciliado não entram', () => {
    expect(limparPossiveis([E('a', '2026-11-02', 10, { nomeBate: true, fornecedor: 'Fulano' })], MOV).combinacao).toBeNull();
    expect(limparPossiveis([E('a', '2026-11-02', 10, { nomeBate: true, fornecedor: 'Fulano' }),
      E('b', '2026-11-20', 10, { nomeBate: true, fornecedor: 'Fulano', marcavel: false })], MOV).combinacao).toBeNull();
    expect(limparPossiveis([E('a', '2026-11-02', 10, { nomeBate: true, fornecedor: 'Fulano' }),
      E('b', '2026-12-02', 10, { nomeBate: true, fornecedor: 'Fulano' })], MOV).combinacao).toBeNull();
  });
  it('(1) 45 dias: 45 fica, 46 sai; o mesmo fornecedor fica a qualquer distância; sem vencimento nunca sai por data', () => {
    const r = limparPossiveis([E('d45', '2026-12-18', 100), E('d46', '2026-12-19', 100), E('longe-mesmo', '2027-06-01', 100, { nomeBate: true }),
      E('sem-venc', null, 100)], MOV);
    expect(r.visiveis.map((e) => e.chave).sort()).toEqual(['d45', 'longe-mesmo', 'sem-venc']);
    expect(r.ocultos.map((e) => e.chave)).toEqual(['d46']);
  });
  it('(1) parcela: até 10% do extrato fica, acima sai (mesmo do fornecedor e perto da data)', () => {
    const r = limparPossiveis([E('p10', '2026-11-05', 3484.38 * 1.1, { parcela: true, nomeBate: true }),
      E('p11', '2026-11-05', 3484.38 * 1.11, { parcela: true, nomeBate: true })], MOV);
    expect(r.visiveis.map((e) => e.chave)).toEqual(['p10']);
    expect(r.ocultos.map((e) => e.chave)).toEqual(['p11']);
  });
  it('(2) ordem: fornecedor → |Δ valor| → |Δ dias| → o passado antes do futuro', () => {
    const r = limparPossiveis([E('futuro', '2026-11-05', 3000), E('passado', '2026-11-01', 3000), E('perto-do-valor', '2026-11-20', 3480),
      E('do-fornecedor', '2026-11-25', 100, { nomeBate: true })], MOV);
    expect(r.visiveis.map((e) => e.chave)).toEqual(['do-fornecedor', 'perto-do-valor', 'passado', 'futuro']);
  });
  it('a SOMA da lista de hoje anda junta e se mede pelo total (2 parcelas que somam o extrato vêm antes de um valor ≠ sozinho)', () => {
    const g = { id: 'g1', valor: 3484.38 };
    const r = limparPossiveis([E('so', '2026-11-03', 3000), E('s1', '2026-11-20', 3000, { grupo: g }), E('meio', '2026-11-04', 2000),
      E('s2', '2027-06-01', 484.38, { grupo: g })], MOV);
    expect(r.visiveis.map((e) => e.chave)).toEqual(['s1', 's2', 'so', 'meio']);
    expect(r.ocultos).toEqual([]);
  });
  it('diasAteODebito: positivo = o vencimento já passou', () => {
    expect([diasAteODebito('2026-11-01', '2026-11-03'), diasAteODebito('2026-11-05', '2026-11-03'), diasAteODebito(null, '2026-11-03')]).toEqual([2, -2, null]);
  });
});

describe('CASAR-SUGESTOES-LIMPAS-01 · o nome do fornecedor no texto do banco', () => {
  it('a 1ª palavra que identifica, inteira, sem acento: confere com grafia diferente do resto do nome', () => {
    expect(nomeNoBanco('Fulano Sintetico Peres', 'PIX ENVIADO FULANO SINTETICOS PERES')).toBe(true);
    expect(nomeNoBanco('Gabriela Sintetica', 'PIX GABRIEL SINTETICO')).toBe(false);
    expect(nomeNoBanco('Gabriel Sintetico', 'PIX GABRIELA SINTETICA')).toBe(false);  // o pedaço não confere
    expect(nomeNoBanco('Ândrea Sintética', 'PIX ANDREA')).toBe(true);
  });
  it('palavra genérica (banco, comercial, posto…) e curta não identificam', () => {
    expect(palavraDoFornecedor('Banco Sintetico S.A.')).toBe('sintetico');
    expect(palavraDoFornecedor('Comercial Ana')).toBeNull();
    expect(nomeNoBanco(null, 'PIX')).toBe(false);
  });
});

/* FOLHA × CONCILIAÇÃO (Chat 02/12 09:58, caso do print: extrato 03/11 −2.045,43 de uma funcionária) — o PREVISTO de 518,00 (venc. ~05/11,
   "valor ≠") nunca vem pré-marcado quando há o "mesmo valor" do mesmo favorecido (o líquido do holerite, venc. ~05/12, 32 dias depois).
   Dado sintético. */
describe('FOLHA × CONCILIAÇÃO · a pré-marcação nunca escolhe o "valor ≠" havendo o "mesmo valor"', () => {
  const MOV_FOLHA = { data: '2026-11-03', valor: -2045.43 };
  const PREVISTO = E('previsto-out', '2026-11-05', 518.00, { nomeBate: true, fornecedor: 'Fulana Sintetica de Souza' });
  const HOLERITE = E('holerite', '2026-12-05', 2045.43, { nomeBate: true, fornecedor: 'Fulana Sintetica de Souza' });
  it('o mesmo valor vem em 1º (mesmo 32 dias depois: o nome está no banco, não recolhe) e nada vem marcado', () => {
    const r = limparPossiveis([PREVISTO, HOLERITE], MOV_FOLHA);
    expect(r.visiveis.map((e) => e.chave)).toEqual(['holerite', 'previsto-out']);
    expect(somaVemMarcada(r.combinacao, true, 0)).toBe(false);
  });
  it('os dois no mesmo mês: a soma (2.563,43) não bate com o extrato → é dica, nada marcado', () => {
    const r = limparPossiveis([PREVISTO, { ...HOLERITE, venc: '2026-11-05' }], MOV_FOLHA);
    expect(r.combinacao?.soma).toBe(2563.43);
    expect(somaVemMarcada(r.combinacao, true, 0)).toBe(false);
  });
});
