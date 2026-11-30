/**
 * REBANHO-ORGAO-01 F3 v3 — o relatório de sugestão (as linhas puras do Excel/PDF). Dados SINTÉTICOS.
 */
import { describe, it, expect } from 'vitest';
import { AVISO_DO_RELATORIO, cardsDoPdf, linhasDaTabela, linhasDasDiferencas, linhasDoPdf, rodapeDoRelatorio, type Relatorio } from './relatorioDaDeclaracao';
import type { LinhaDaProposta, PropostaDaFazenda } from './propostaDaDeclaracao';

const L = (faixa: 0 | 1 | 2 | 3, iagro: number, proposto: number | null, extra: Partial<LinhaDaProposta> = {}): LinhaDaProposta => ({
  faixa, iagro, nascimentos: faixa === 0 ? 10 : null, mortesConsumo: 0, mortes: 0, consumo: 0, passa: faixa === 3 ? null : 0, entra: 0, proposto,
  sugerido: { nascimentos: null, mortesConsumo: 0, mortes: 0, consumo: 0, passa: null }, ...extra,
});
const P: PropostaDaFazenda = {
  fazendaId: 'fz', recusas: [], avisos: [],
  linhas: { F: [L(0, 7, 17), L(1, 12, 12), L(2, 201, null, { passa: null }), L(3, 364, null)], M: [L(0, 0, 10), L(1, 0, 0), L(2, 0, 0), L(3, 17, 15, { mortesConsumo: 3, mortes: 2, consumo: 1 })] },
  sistema: { F: [{ de: 0, ate: 0, cab: 11, proposto: 17, dif: -6 }, { de: 1, ate: 3, cab: 554, proposto: 575, dif: -21 }],
    M: [{ de: 0, ate: 0, cab: 10, proposto: 10, dif: 0 }, { de: 1, ate: 1, cab: 0, proposto: 0, dif: 0 }, { de: 2, ate: 2, cab: 0, proposto: 0, dif: 0 },
      { de: 3, ate: 3, cab: 14, proposto: 15, dif: -1 }] },
};
const R: Relatorio = { cliente: 'Cliente Sintético', etapa: 'novembro/2026', orgao: 'IAGRO (MS)', emitidoEm: '27/11/2026', mesCurto: 'nov/26', fazendas: [
  { nome: 'Fazenda Sintética', dataDoSaldo: '23/11/2026', proposta: P, explicacoes: [
    { classe: 'e', fazendaId: 'fz', sexo: null, cab: -2, texto: 'Saída de 20 cab × eGTA de 18.' },
    { classe: 'd', fazendaId: 'fz', sexo: 'M', cab: 1, texto: 'Touro declarado como fêmea.' },
  ] },
  { nome: 'Sem Gado', dataDoSaldo: null, proposta: null, explicacoes: [] },
] };

describe('o relatório de sugestão', () => {
  it('as diferenças: só as ≠ 0, com as causas do sexo (e as sem sexo); sem causa diz que não há, nunca inventa', () => {
    const d = linhasDasDiferencas(R);
    expect(d.map((x) => x.slice(0, 3))).toEqual([
      ['Fazenda Sintética', 'Fêmea 0 a 12 meses', '-6'], ['Fazenda Sintética', 'Fêmea 13 meses ou mais', '-21'],
      ['Fazenda Sintética', 'Macho acima de 36 meses', '-1']]);
    expect(d[0][3]).toBe('(GTA/nota ≠ embarque) Saída de 20 cab × eGTA de 18.');
    expect(d[2][3]).toMatch(/\(sexo\/faixa declarado antes\) Touro declarado como fêmea\./);
    const semCausa = linhasDasDiferencas({ ...R, fazendas: [{ ...R.fazendas[0], explicacoes: [] }] });
    expect(semCausa[0][3]).toBe('sem causa no sistema');
  });
  it('a tabela: "—" sem número, o bloco do sistema numa linha só, faixa 36+ sem "passa"', () => {
    const t = linhasDaTabela(P);
    expect(t).toHaveLength(8);
    expect(t[1].slice(9)).toEqual(['554 (bloco)', '-21']);
    expect(t[2].slice(9)).toEqual(['', '']);
    expect(t[2][8]).toBe('—');
    expect(t[3][6]).toBe('—');
    expect(t[7].slice(2)).toEqual(['17', '—', '2', '1', '—', '0', '15', '14', '-1']);   // Mortes 2 · Consumo 1 em colunas separadas (Gabriel 28/11)
  });
  it('o aviso: o sistema sugere, quem declara é o produtor ou o contador', () => {
    expect(AVISO_DO_RELATORIO).toMatch(/quem declara ao órgão é o produtor ou o contador/);
  });

describe('o PDF mock v4 (Gabriel 29/11 09:37: o chassi da Folha, fundo branco)', () => {
  const corpo = linhasDoPdf(P);
  it('Sexo mesclado (Fêmeas/Machos), a 1ª linha de cada sexo marca a linha grossa; o bloco do mapa vai mesclado com "N faixas juntas no mapa"', () => {
    expect(corpo[0][0]).toMatchObject({ content: 'Fêmeas', rowSpan: 4, tipo: 'sexo', linha: 'primeira' });
    expect(corpo[1][0]).toMatchObject({ content: '13 a 24 meses', tipo: 'faixa', linha: 'dado' });   // a linha 2 não repete o Sexo
    const bloco = corpo[1].find((c) => c.tipo === 'rl');
    expect(bloco).toMatchObject({ content: '554\n3 faixas juntas no mapa', rowSpan: 3 });
    expect(corpo[2].some((c) => c.tipo === 'rl')).toBe(false);          // coberta pelo bloco
  });
  it('R8 (Chat 29/11 10:48): a troca estimada sai em ITÁLICO — a Mudança de faixa e o Saldo atual da linha com saldo estimado; o resto não', () => {
    const est = linhasDoPdf({ ...P, linhas: { ...P.linhas, F: [P.linhas.F[0], L(1, 12, 6, { passa: 6, estimado: 'tempo', saldoEstimado: true }), P.linhas.F[2], P.linhas.F[3]] } });
    const linha13 = est[1];
    expect(linha13.filter((c) => c.estimado).map((c) => c.tipo)).toEqual(['num', 'dec']);   // -6 e 6
    expect(linha13.find((c) => c.tipo === 'dec')?.content).toBe('6');
    expect(est[0].some((c) => c.estimado)).toBe(false);
  });
  it('as colunas e as cores: órgão cinza, a declarar azul, contado bege, Nascim. hachurado fora de 0-12, zero = "—" claro, Dif. verde/vermelha', () => {
    expect(corpo[0].map((c) => c.tipo)).toEqual(['sexo', 'faixa', 'og', 'num', 'zero', 'zero', 'zero', 'dec', 'zero', 'gap', 'rl', 'bad']);
    expect(corpo[1][2].tipo).toBe('x');                                 // Nascim. da 13-24
    expect(corpo[0][11].content).toBe('-6');   // '-' comum: a fonte do PDF não tem '−'
  });
  it('subtotais por sexo e o Total bovinos (regra 09:53: linha própria)', () => {
    const sub = corpo.filter((l) => l[0].linha === 'sub');
    expect(sub.map((l) => l[1].content)).toEqual(['Total fêmeas', 'Total machos']);
    const tot = corpo[corpo.length - 1];
    expect(tot[0].linha).toBe('tot');
    expect(tot[1].content).toBe('Total bovinos');
    expect(tot[2].content).toBe('601');
  });
  it('os 5 cards somam as fazendas: A declarar · Saldo anterior · Nascimentos · Mortes + consumo · Contado × a declarar', () => {
    const cards = cardsDoPdf(R);
    expect(cards.map((c) => c.rotulo)).toEqual(['A declarar · 1 fazenda', 'Saldo anterior (órgão)', 'Nascimentos', 'Mortes + consumo', 'Contado × a declarar']);
    expect(cards[1].valor).toBe('601');
  });
  it('o rodapé de uma linha (Excel) segue sem causa e sem ≠/→', () => {
    const r = rodapeDoRelatorio({ nome: 'X', dataDoSaldo: '23/11/2026', proposta: P, explicacoes: [] }, { ...R, mesCurto: 'nov/26' });
    expect(r).not.toMatch(/[≠→]/);
    expect(r).not.toMatch(/causa|sem registro|GTA/);
  });
});
});
