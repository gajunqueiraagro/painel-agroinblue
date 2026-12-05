/** NOTA-ETAPA1-CANDIDATOS-01 — 1 duplicata × 2 lançamentos de mesmo valor = um rádio por linha (dados SINTÉTICOS no formato do caso Inpasa). */
import { describe, it, expect } from 'vitest';
import { casarJaLancados, linhasSistemaNota, parcelasParaCasar, type LancamentoJaLancado } from './jaLancada';
import { gruposDeEscolha, fraseDaEscolha } from './escolhaPorDuplicata';

const L = (id: string, data: string, valorCent: number, x: Partial<LancamentoJaLancado> = {}): LancamentoJaLancado => ({
  id, vencimento: data, pagamento: data, competencia: data, descricao: 'Pagamento sintético', valorCent, status: 'realizado', conciliado: true,
  financiamentoId: null, numeroDocumento: null, contaBancariaId: 'c1', notaDocumentoId: null, fornecedorId: 'f1', fornecedorNome: 'Fornecedor Sintético',
  fornecedorPor: 'cnpj', parcelas: [{ n: 1, difCent: 0, difDias: Math.abs((Date.parse(data) - Date.parse('2026-04-02')) / 86_400_000) }],
  por: ['valor', 'janela'], fracaoN: null, cancelado: false, ...x,
});

const NOTA = 4983060;
const montar = (achados: LancamentoJaLancado[]) => {
  const j = casarJaLancados(parcelasParaCasar([{ vencimento: '2026-04-02', valorCent: NOTA }], NOTA, '2026-04-02'), achados, NOTA, '86106');
  return j ? linhasSistemaNota(j, NOTA) : [];
};

describe('gruposDeEscolha', () => {
  it('o caso do print: a duplicata de 02/04 casa com o de 02/04; o de 28/05 (mesmo valor) entra no MESMO grupo — o casado primeiro', () => {
    const linhas = montar([L('b', '2026-05-28', NOTA), L('a', '2026-04-02', NOTA)]);
    expect(gruposDeEscolha(linhas)).toEqual([{ chave: 'p1', ids: ['a', 'b'] }]);
  });
  it('o "só no sistema" de outro valor não entra (nada a escolher); 5 centavos entram, 6 não', () => {
    expect(gruposDeEscolha(montar([L('a', '2026-04-02', NOTA), L('c', '2026-05-28', 100000)]))).toEqual([]);
    expect(gruposDeEscolha(montar([L('a', '2026-04-02', NOTA), L('d', '2026-05-28', NOTA + 5)]))[0]?.ids).toEqual(['a', 'd']);
    expect(gruposDeEscolha(montar([L('a', '2026-04-02', NOTA), L('e', '2026-05-28', NOTA + 6)]))).toEqual([]);
  });
});

describe('fraseDaEscolha — diz QUAL', () => {
  const linhas = montar([L('b', '2026-05-28', NOTA), L('a', '2026-04-02', NOTA)]);
  const g = gruposDeEscolha(linhas)[0];
  it('o escolhido e o que fica', () => {
    expect(fraseDaEscolha(g, 'a', linhas, '86.106')).toBe('vincula a NF 86.106 ao lançamento de 02/04/2026 · 49.830,60 · o de 28/05/2026 fica como está');
    expect(fraseDaEscolha(g, 'b', linhas, '86.106')).toBe('vincula a NF 86.106 ao lançamento de 28/05/2026 · 49.830,60 · o de 02/04/2026 fica como está');
    expect(fraseDaEscolha(g, null, linhas, '86.106')).toBe('nenhum dos 2 recebe a NF 86.106');
  });
});
