/**
 * FIN-FILTROS-04 (Gabriel 05/12 08:04) — a 1ª linha dos filtros de Lançamentos: Período · Data por · Atividade · Tipo · Status · Fazenda
 * (o "Data por" é do período, fica ao lado dele) e TODO filtro é múltiplo, menos o "Data por" (escolha única). Lido da fonte da tela.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const tela = readFileSync(resolve(__dirname, 'FinanceiroV2Tab.tsx'), 'utf8');
const grade = tela.slice(tela.indexOf('data-testid="grade-dos-filtros"'), tela.indexOf('data-testid="filtro-fornecedor-largo"'));

describe('FIN-FILTROS-04 — a grade dos filtros', () => {
  it('O1 a 1ª linha na ordem do Gabriel', () => {
    const rotulos = [...grade.matchAll(/<label className=\{LBL\}>([^<]+)<\/label>/g)].map(m => m[1]).slice(0, 6);
    expect(rotulos).toEqual(['Período', 'Data por', 'Atividade', 'Tipo', 'Status', 'Fazenda']);
  });
  it('O2 todo filtro da grade é múltiplo, menos o "Data por"', () => {
    const multiplos = [...grade.matchAll(/<SelectMultiplo testid="(filtro-[a-z-]+)"/g)].map(m => m[1]);
    expect(multiplos).toEqual(expect.arrayContaining(['filtro-atividade', 'filtro-tipo', 'filtro-status', 'filtro-fazenda', 'filtro-safra',
      'filtro-cultura', 'filtro-conta-origem', 'filtro-conta-destino', 'filtro-macro', 'filtro-grupo', 'filtro-centro', 'filtro-subcentro']));
    expect(grade).not.toMatch(/<SearchableSelect/);
    const dataPor = grade.slice(grade.indexOf('data-testid="filtro-data-por"'), grade.indexOf('</Select>', grade.indexOf('data-testid="filtro-data-por"')));
    expect(dataPor).toContain('<Select value={dataPor}');
  });
});
