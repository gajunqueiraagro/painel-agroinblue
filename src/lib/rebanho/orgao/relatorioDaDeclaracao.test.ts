/**
 * REBANHO-ORGAO-01 F3 v3 — o relatório de sugestão (as linhas puras do Excel/PDF). Dados SINTÉTICOS.
 */
import { describe, it, expect } from 'vitest';
import { AVISO_DO_RELATORIO, corpoDoPdf, linhasDaTabela, linhasDasDiferencas, rodapeDoRelatorio, type Relatorio } from './relatorioDaDeclaracao';
import { linhasDaPlanilha } from './planilhaDaDeclaracao';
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

describe('o PDF no modelo da planilha do Gabriel (mock v3)', () => {
  const { linhas, mesclas, tipos } = linhasDaPlanilha('Fazenda Sintética', 'nov/26', P);
  const corpo = corpoDoPdf(linhas, tipos, mesclas, 5, linhas.length - 1);
  it('F e M mesclados nas 4 faixas; o bloco do Saldo Real que o sistema não separa vai mesclado (as linhas cobertas não repetem a célula)', () => {
    expect(corpo[0][0]).toMatchObject({ content: 'F', rowSpan: 4 });
    expect(corpo[1][0].content).toBe('13-24');                          // a linha 2 não repete o Sexo
    const real = corpo[1].find((c) => c.rowSpan === 3);                 // F 13+ (o bloco do teste): 554 mesclado em 3
    expect(real?.content).toBe('554');
    expect(corpo[2].length).toBe(corpo[1].length - 2);                  // a 25-36: sem o Saldo Real e a Dif. (cobertas pelo bloco)
  });
  it('as cores do Excel dele: Saldo Real salmão, Dif. cinza, Nascimentos fora da 00-12 e Transf. Era da 37-acima cinza; total sem grade', () => {
    const cor = (c: { styles?: Record<string, unknown> }) => JSON.stringify(c.styles?.fillColor);
    expect(cor(corpo[0].find((c) => c.content === '11') ?? { styles: {} })).toBe(JSON.stringify([251, 227, 214]));   // Saldo Real F 00-12
    expect(cor(corpo[1][2])).toBe(JSON.stringify([208, 208, 208]));     // Nascimentos da 13-24 (sem a célula do Sexo)
    const total = corpo[corpo.length - 1];
    expect(total.every((c) => c.styles?.lineWidth === 0)).toBe(true);
  });
  it('Gabriel 29/11: Saldo Anterior (órgão) cinza; a linha GROSSA entre F e M; tudo centralizado', () => {
    expect(JSON.stringify(corpo[0][2].styles?.fillColor)).toBe(JSON.stringify([230, 230, 230]));   // F 00-12: Saldo Anterior
    const m = corpo.find((l) => l[0]?.content === 'M');
    expect(m?.[0].styles?.lineWidth).toMatchObject({ top: 0.9 });
    expect(corpo[0].every((c) => c.styles?.halign !== 'right')).toBe(true);
  });
  it('uma linha de rodapé, sem causa; diz de onde vem cada coluna', () => {
    const r = rodapeDoRelatorio({ nome: 'X', dataDoSaldo: '23/11/2026', proposta: P, explicacoes: [] }, { ...R, mesCurto: 'nov/26' });
    expect(r).toMatch(/^Saldo Anterior = órgão \(comprovante de 23\/11\/2026\) · Saldo Real = mapa de nov\/26 · Dif\. Cab diferente de 0: conferir antes de declarar/);
    expect(r).not.toMatch(/[≠→]/);   // a fonte do PDF não tem esses caracteres
    expect(r).not.toMatch(/causa|sem registro|GTA/);
  });
});
});
