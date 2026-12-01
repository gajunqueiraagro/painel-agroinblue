/**
 * MAPA-IMPORT-KMZ-01 etapa 2 (Gabriel 01/12 09:28, mock v1 + D1–D5 = sim) — nome editável, numerar, talhão. Dado SINTÉTICO:
 *   E1 "sem nome" = vazio, "0", "Sem nome", "Polígono sem título" (nunca nome repetido); o resto é nome
 *   E2 o talhão pelo nome (lavoura × eucalipto) e o arquivo de TALHÕES (D1): as linhas sem destino nascem "+ Novo talhão (lavoura)"
 *   E3 a ORDEM do mapa: norte → sul em faixas, oeste → leste dentro da faixa (mesmo com o arquivo fora de ordem)
 *   E4 Numerar (D1–D3): "Talhão 01…" no talhão, "Pasto 01…" no resto, pula o que existe no cadastro/noutra linha; repetidos "X - 2", "X - 3"
 *   E5 o que trava o Salvar: sem nome = "Sem nome" (não "repetido"); talhão e pasto novo dividem os nomes
 *   E6 o que vai ao banco: o talhão como pasto_novo + tipo_uso (lote 117610); a contagem separa pasto e talhão; o nome digitado vale
 *   E7 Numerar ANTES do destino ("Faz. Barra Bonita", Chat 13:25): ao virar talhão, "Pasto 01…" vira "Talhão 01…"; o nome digitado não muda
 */
import { describe, expect, it } from 'vitest';
import {
  FRASE_NOVO_REPETIDO, FRASE_NOVO_SEM_NOME, contarLinhas, contarParaNumerar, destinoDoValor, itensParaGravar, montarLinhas, numerarLinhas,
  ordemNoMapa, problemasDasLinhas, renumerarNumerados, aplicarEmLote, semNome, situacaoDaLinha, talhaoPeloNome, trocarDestino, trocarNome, valorDoDestino, arquivoDeTalhoes,
} from './destinoDoPoligono';

/* quadrado de 0,006° na coluna `col` (oeste → leste) e na linha `lin` (norte → sul) */
const quad = (col: number, lin: number): GeoJSON.Polygon => {
  const x = -54 + col * 0.008; const y = -20 - lin * 0.008;
  return { type: 'Polygon', coordinates: [[[x, y], [x + 0.006, y], [x + 0.006, y - 0.006], [x, y - 0.006], [x, y]]] };
};
const pol = (nome: string, col: number, lin: number) => ({ nome, geojson: quad(col, lin), areaHa: 40 });

describe('MAPA-IMPORT-KMZ-01 etapa 2', () => {
  it('E1 sem nome', () => {
    for (const n of ['', '  ', '0', '00', 'Sem nome', 'Polígono sem título', 'POLIGONO SEM TITULO', 'Untitled Polygon']) expect(semNome(n)).toBe(true);
    for (const n of ['3A', '101', 'P45', 'Pasto 0', 'Talhão 01']) expect(semNome(n)).toBe(false);
  });
  it('E2 talhão pelo nome e o arquivo de talhões', () => {
    expect(talhaoPeloNome('SOJA 25/26 Gleba 2')).toBe('agricultura');
    expect(talhaoPeloNome('Eucalipto II')).toBe('eucalipto');
    expect(talhaoPeloNome('Talhão 3 milho')).toBe('agricultura');
    expect(talhaoPeloNome('Retiro')).toBeNull();
    expect(arquivoDeTalhoes('TALHOES Barra Bonita.kmz')).toBe(true);
    expect(arquivoDeTalhoes('faz-itacolomi.kmz')).toBe(false);
    const comum = montarLinhas([pol('0', 0, 0), pol('SOJA 1', 1, 0), pol('Eucalipto I', 2, 0), pol('Reserva Legal', 3, 0)], []);
    expect(comum.map(l => [l.nomeDoArquivo, valorDoDestino(l.destino)])).toEqual([
      ['0', ''], ['Eucalipto I', 'talhao:eucalipto'], ['SOJA 1', 'talhao:agricultura'], ['Reserva Legal', 'area:reserva_legal']]);
    const talhoes = montarLinhas([pol('0', 0, 0), pol('0', 1, 0)], [], null, true);
    expect(talhoes.every(l => valorDoDestino(l.destino) === 'talhao:agricultura')).toBe(true);
    expect(destinoDoValor('talhao:eucalipto')).toEqual({ tipo: 'talhao', uso: 'eucalipto' });
  });
  it('E3 a ordem do mapa (N→S, O→L)', () => {
    /* o arquivo fora de ordem: 3 linhas × 2 colunas, com uma linha levemente mais alta (mesma faixa) */
    const linhas = montarLinhas([pol('f', 1, 2), pol('a', 0, 0), pol('d', 1, 1), pol('c', 0, 1), pol('b', 1, 0), pol('e', 0, 2)], []);
    expect(ordemNoMapa(linhas).map(l => l.nome)).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
  });
  it('E4 numerar: prefixo pelo destino, pula o que existe, repetidos X - 2', () => {
    let ls = montarLinhas([pol('0', 1, 0), pol('0', 0, 0), pol('0', 0, 1), pol('3A', 1, 1), pol('3A', 0, 2), pol('3A', 1, 2), pol('Pasto 01', 2, 2)], []);
    /* os 3 "0" viram talhão (lavoura); "Pasto 01" já está noutra linha */
    for (const l of ls.filter(x => x.nomeDoArquivo === '0')) ls = trocarDestino(ls, l.i, { tipo: 'talhao', uso: 'agricultura' });
    for (const l of ls.filter(x => x.nomeDoArquivo !== '0')) ls = trocarDestino(ls, l.i, { tipo: 'novo' });
    expect(contarParaNumerar(ls)).toEqual({ semNome: 3, repetidos: 2 });
    const n = numerarLinhas(ls, [{ nome: 'Talhão 02' }]);
    const porPos = (col: number, lin: number) => n.find(l => JSON.stringify(l.geojson) === JSON.stringify(quad(col, lin)));
    /* talhões pela posição: (0,0) → 01, (1,0) → 03 (o 02 existe no cadastro), (0,1) → 04 */
    expect(porPos(0, 0)?.nome).toBe('Talhão 01');
    expect(porPos(1, 0)?.nome).toBe('Talhão 03');
    expect(porPos(0, 1)?.nome).toBe('Talhão 04');
    /* o 1º "3A" pela posição (1,1) fica; os outros (0,2) e (1,2) viram "3A - 2" e "3A - 3" */
    expect(porPos(1, 1)?.nome).toBe('3A');
    expect(porPos(0, 2)?.nome).toBe('3A - 2');
    expect(porPos(1, 2)?.nome).toBe('3A - 3');
    expect(porPos(2, 2)?.nome).toBe('Pasto 01');
    expect(n.filter(l => l.numerado).length).toBe(5);
    expect(problemasDasLinhas(n, [{ nome: 'Talhão 02' }]).size).toBe(0);
    expect(contarParaNumerar(n)).toEqual({ semNome: 0, repetidos: 0 });
  });
  it('E5 o que trava o Salvar', () => {
    let ls = montarLinhas([pol('0', 0, 0), pol('0', 1, 0), pol('X', 2, 0)], []);
    for (const l of ls) ls = trocarDestino(ls, l.i, l.nomeDoArquivo === 'X' ? { tipo: 'novo' } : { tipo: 'talhao', uso: 'agricultura' });
    const p = problemasDasLinhas(ls, []);
    /* os 2 "0" são SEM NOME (nunca "repetido"); o "X" está pronto */
    expect(p.size).toBe(2);
    expect(p.get(ls.find(l => l.nomeDoArquivo === 'X')?.i ?? -1)).toBeUndefined();
    for (const l of ls.filter(x => x.nomeDoArquivo === '0')) {
      expect(p.get(l.i)).toBe(FRASE_NOVO_SEM_NOME);
      expect(situacaoDaLinha(l, p.get(l.i))).toEqual({ texto: 'Sem nome', cor: 'vermelho' });
    }
    /* talhão e pasto novo dividem os nomes */
    const igual = ls.map(l => ({ ...l, nome: 'Gleba' }));
    expect([...problemasDasLinhas(igual, []).values()].every(m => m === FRASE_NOVO_REPETIDO)).toBe(true);
  });
  it('E6 o que vai ao banco e a contagem', () => {
    let ls = montarLinhas([pol('SOJA', 0, 0), pol('Eucalipto I', 1, 0), pol('101', 2, 0)], []);
    ls = trocarDestino(ls, ls.find(l => l.nome === '101')?.i ?? -1, { tipo: 'novo' });
    ls = trocarNome(ls, ls.find(l => l.nome === 'SOJA')?.i ?? -1, 'Gleba Sul');
    const itens = itensParaGravar(ls);
    expect(itens.map(x => [x.tipo, x.nome_original, x.tipo_uso ?? null])).toEqual([
      ['pasto_novo', 'Gleba Sul', 'agricultura'], ['pasto_novo', 'Eucalipto I', 'eucalipto'], ['pasto_novo', '101', null]]);
    const c = contarLinhas(ls, []);
    expect([c.novos, c.talhoes]).toEqual([1, 2]);
    expect(situacaoDaLinha(ls.find(l => l.nome === 'Gleba Sul') ?? ls[0], undefined)).toEqual({ texto: 'Novo talhão', cor: 'ambar' });
  });
  it('E7 Numerar antes do destino: o prefixo segue o destino de agora', () => {
    let ls = montarLinhas([pol('0', 0, 0), pol('0', 1, 0), pol('0', 0, 1)], []);
    ls = numerarLinhas(ls, []);
    expect(ls.map(l => l.nome).sort()).toEqual(['Pasto 01', 'Pasto 02', 'Pasto 03']);
    ls = trocarNome(ls, ls.find(l => l.nome === 'Pasto 03')?.i ?? -1, 'Gleba Sul');
    ls = renumerarNumerados(aplicarEmLote(ls, new Set(ls.map(l => l.i)), { tipo: 'talhao', uso: 'agricultura' }), []);
    expect(ls.map(l => l.nome).sort()).toEqual(['Gleba Sul', 'Talhão 01', 'Talhão 02']);
    expect(problemasDasLinhas(ls, []).size).toBe(0);
  });
});
