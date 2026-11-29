/** REBANHO-ORGAO-01 (119240) — as regras do órgão por UF: o índice de mortes + consumo AVISA (nunca bloqueia). Dados FICTÍCIOS. */
import { describe, expect, it } from 'vitest';
import { acimaDoIndice, regrasDoBanco } from './regrasDoOrgao';

const R = regrasDoBanco({ uf: 'MS', orgao: 'IAGRO', guia_texto: 'x', guia_fonte: null, indice_morte_ate12: '5.00', indice_morte_adulto: 3 });

describe('as regras do órgão', () => {
  it('a linha do banco (numeric vem como texto) → as regras; sem a forma = null', () => {
    expect(R).toEqual({ uf: 'MS', orgao: 'IAGRO', guiaTexto: 'x', guiaFonte: null, indiceAte12: 5, indiceAdulto: 3, evolucaoPct: 50 });   // sem a coluna (antes do 119310) = 50
    expect(regrasDoBanco({ uf: 'MS', orgao: 'IAGRO', guia_texto: 'x', indice_morte_ate12: 5, indice_morte_adulto: 3, evolucao_pct_semestre: '40.00' })?.evolucaoPct).toBe(40);
    expect(regrasDoBanco({ uf: 'MS' })).toBeNull();
    expect(regrasDoBanco(null)).toBeNull();
  });
  it('acima do índice: mortes + consumo ÷ (órgão + nascimentos) da faixa; 0-12 usa o índice dos jovens, as outras o dos adultos', () => {
    expect(acimaDoIndice({ faixa: 3, iagro: 100, nascimentos: null, mortesConsumo: 4 }, R)).toEqual({ taxa: 4, indice: 3 });
    expect(acimaDoIndice({ faixa: 3, iagro: 100, nascimentos: null, mortesConsumo: 3 }, R)).toBeNull();      // no limite não avisa
    expect(acimaDoIndice({ faixa: 0, iagro: 10, nascimentos: 90, mortesConsumo: 4 }, R)).toBeNull();          // 4% < 5% dos jovens
    expect(acimaDoIndice({ faixa: 0, iagro: 10, nascimentos: 90, mortesConsumo: 6 }, R)).toEqual({ taxa: 6, indice: 5 });
  });
  it('sem regra, sem base ou sem morte = nenhum aviso (nunca inventado)', () => {
    expect(acimaDoIndice({ faixa: 3, iagro: 100, nascimentos: null, mortesConsumo: 50 }, null)).toBeNull();
    expect(acimaDoIndice({ faixa: 3, iagro: null, nascimentos: null, mortesConsumo: 5 }, R)).toBeNull();
    expect(acimaDoIndice({ faixa: 3, iagro: 0, nascimentos: 0, mortesConsumo: 5 }, R)).toBeNull();
  });
});
