/** REBANHO-ORGAO-01 (F3) — a planilha é a MESMA conta da tela, no formato das planilhas do Gabriel. Dado FICTÍCIO. */
import { describe, it, expect } from 'vitest';
import { CABECALHO_PLANILHA, linhasDaPlanilha } from './planilhaDaDeclaracao';
import { propostaDaDeclaracao } from './propostaDaDeclaracao';

const conta = propostaDaDeclaracao({
  referencia: '2026-11-30', desde: '2026-05-04',
  fazendas: [{ id: 'A', iagro: { F: [15, 20, 30, 40], M: [11, 2, 3, 4] }, jaDeclarado: null,
    rebanhoHoje: [{ categoria: 'mamotes_f', cab: 21 }, { categoria: 'vacas', cab: 90 }, { categoria: 'mamotes_m', cab: 16 }, { categoria: 'touros', cab: 4 }] }],
  nascimentos: [{ fazendaId: 'A', data: '2026-07-01', categoria: 'mamotes_f', cab: 6 }, { fazendaId: 'A', data: '2026-07-01', categoria: 'mamotes_m', cab: 5 }],
  reclassificacoes: [], mortesConsumo: [{ fazendaId: 'A', data: '2026-06-10', tipo: 'morte', categoria: 'vacas', cab: 2 }], ajustes: [],
}).fazendas[0];

describe('a planilha da declaração', () => {
  const { linhas, mesclas, tipos } = linhasDaPlanilha('Fazenda Alfa', 'nov/26', conta);
  it('o cabeçalho e as linhas no formato do Gabriel (Fazenda, Data, a tabela, o Total)', () => {
    expect(linhas[1]).toEqual([null, 'Fazenda:', 'Fazenda Alfa']);
    expect(linhas[2]).toEqual([null, 'Data', 'nov/26']);
    expect(linhas[4]).toEqual([null, ...CABECALHO_PLANILHA]);
    expect(linhas.slice(5, 13).map((l) => [l[1], l[2]])).toEqual([['F', '00-12'], [null, '13-24'], [null, '25-36'], [null, '37-acima'],
      ['M', '00-12'], [null, '13-24'], [null, '25-36'], [null, '37-acima']]);
    expect(linhas[13][2]).toBe('Total');
  });
  it('o modelo do Gabriel (mock v3): Consumo/Mortes zerados em BRANCO como na planilha dele; troca de faixa sem número = "?" (nunca zero); 37-acima sem Transf. Era; cinza onde não cabe', () => {
    const f012 = linhas[5]; const f37 = linhas[8];
    expect([f012[3], f012[4], f012[5], f012[6]]).toEqual([15, 6, null, null]);   // Saldo anterior · Nascimentos · Consumo (0) · Mortes (0)
    expect([f37[5], f37[6]]).toEqual([null, 2]);        // a morte da vaca na coluna Mortes; Consumo separado (Gabriel 28/11)
    /* R8 (Gabriel 29/11): a troca sem nascimento registrado não fica mais "?" — é ESTIMADA (a faixa fecha com o mapa) e marcada */
    expect(conta.linhas.F[0].estimado).toBe('mapa');
    expect(f012[7]).toBe(conta.linhas.F[0].passa ? -(conta.linhas.F[0].passa ?? 0) : null);
    expect(f37[7]).toBeNull();                          // 37-acima não tem Transf. Era (cinza)
    expect(tipos[8][7]).toBe('cinza');
    expect(tipos[6][4]).toBe('cinza');                  // Nascimentos só na 00-12
    expect([tipos[5][11], tipos[5][12]]).toEqual(['real', 'dif']);
    expect(f012[8]).toBe(conta.linhas.F[0].proposto);
    expect(linhas[13][3]).toBe(125);                    // o total do IAGRO
    expect(linhas[13][7]).toBeNull();                   // o total da Transf. Era não vai (como na planilha dele)
    expect(mesclas).toContainEqual({ linha: 5, coluna: 1, linhas: 4 });   // F mesclado
  });
  it('o "Saldo Real" das fêmeas: a fazenda sem novilhas no mapa (só vacas) = fêmeas 13+ UM bloco (mescla de 3), como na tela', () => {
    expect(mesclas).toContainEqual({ linha: 6, coluna: 11, linhas: 3 });
    expect([linhas[6][11], linhas[7][11], linhas[8][11]]).toEqual([90, null, null]);
  });
});
