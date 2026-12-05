/* FIN-FILTROS-03 (3) — a escolha múltipla nos filtros de Lançamentos (lote 115700 aplicado): o estado é um texto, a lista vai ao banco */
import { describe, it, expect } from 'vitest';
import { casaComOValor, ehLista, listaDoValor, SEP_LISTA, unicoOuTodos, valorDaLista } from '@/lib/filtros/selecaoMultipla';
import { filtrosDaPaginaV2, type FiltrosDaTelaV2 } from '@/lib/financeiro/listaPaginaV2';

const BASE: FiltrosDaTelaV2 = { fazendaId: '__all__', anos: ['2026'], meses: [], dimensao: 'financeira', tipoOperacao: '__all__', status: [], contaOrigem: '__all__',
  contaDestino: '__all__', macro: '__all__', grupo: '__all__', centro: '__all__', subcentro: '__all__', safra: '__all__', cultura: '__all__', atividade: '__all__',
  produto: '', documento: '', fornecedor: '__all__', modoSemCaixa: 'ocultar' };

describe('FIN-FILTROS-03 (3) — o valor da lista', () => {
  it('nenhum = "__all__"; um = o próprio valor; vários = separados pelo U+001F (nunca a vírgula: há subcentro com vírgula)', () => {
    expect(valorDaLista([])).toBe('__all__');
    expect(valorDaLista(['f1'])).toBe('f1');
    expect(valorDaLista(['Rações, sal e minerais', 'Vacinas'])).toBe(`Rações, sal e minerais${SEP_LISTA}Vacinas`);
    expect(listaDoValor(valorDaLista(['Rações, sal e minerais', 'Vacinas']))).toEqual(['Rações, sal e minerais', 'Vacinas']);
    expect(listaDoValor('__all__')).toEqual([]);
    expect(ehLista('f1')).toBe(false);
    expect(unicoOuTodos(`a${SEP_LISTA}b`)).toBe('__all__');
    expect(casaComOValor(`a${SEP_LISTA}b`, 'b')).toBe(true);
    expect(casaComOValor(`a${SEP_LISTA}b`, 'c')).toBe(false);
    expect(casaComOValor('__all__', null)).toBe(true);
  });
  it('o p_filtros: um escolhido vai no campo de sempre (igual a hoje); 2+ vão na LISTA do lote 115700', () => {
    expect(filtrosDaPaginaV2({ ...BASE, fazendaId: 'f1', macro: 'Custeio' })).toMatchObject({ fazenda_id: 'f1', macro: 'Custeio' });
    const out = filtrosDaPaginaV2({ ...BASE, fazendaId: valorDaLista(['f1', 'f2']), tipoOperacao: valorDaLista(['1-Entradas', '3-Transferências']),
      contaOrigem: valorDaLista(['c1', 'c2']), contaDestino: valorDaLista(['c3', 'c4']), macro: valorDaLista(['A', 'B']), grupo: valorDaLista(['G1', 'G2']),
      centro: valorDaLista(['C1', 'C2']), subcentro: valorDaLista(['S, 1', 'S2']), safra: valorDaLista(['s1', '__sem_safra__']),
      cultura: valorDaLista(['milho', '__sem_cultura__']), atividade: valorDaLista(['pecuaria', 'agricultura']) });
    expect(out).toMatchObject({ fazenda_ids: ['f1', 'f2'], tipos: ['1-Entradas', '3-Transferências'], conta_origem_ids: ['c1', 'c2'], conta_destino_ids: ['c3', 'c4'],
      macros: ['A', 'B'], grupos: ['G1', 'G2'], centros: ['C1', 'C2'], subcentros: ['S, 1', 'S2'], safras: ['s1', '__sem_safra__'],
      culturas: ['milho', '__sem_cultura__'], atividades: ['pecuaria', 'agricultura'] });
    for (const k of ['fazenda_id', 'tipo_operacao', 'conta_origem', 'conta_destino', 'macro', 'grupo', 'centro', 'subcentro', 'safra', 'cultura', 'atividade']) {
      expect(out, k).not.toHaveProperty(k);
    }
  });
});

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
describe('FIN-FILTROS-03 (3) — a tela (lida da fonte)', () => {
  const tela = readFileSync(resolve(__dirname, '../../pages/FinanceiroV2Tab.tsx'), 'utf8');
  const grade = tela.slice(tela.indexOf('data-testid="grade-dos-filtros"'), tela.indexOf('</CaixaDeFiltros>'));
  it('os 11 filtros + Status e Fornecedor são o SelectMultiplo; na grade não sobra seletor de um valor só para eles', () => {
    for (const t of ['filtro-atividade', 'filtro-tipo', 'filtro-fazenda', 'filtro-safra', 'filtro-cultura', 'filtro-conta-origem', 'filtro-conta-destino',
      'filtro-macro', 'filtro-grupo', 'filtro-centro', 'filtro-subcentro', 'filtro-status', 'filtro-fornecedor']) {
      expect(grade, t).toContain(`<SelectMultiplo testid="${t}"`);
    }
    expect(grade).not.toContain('<SearchableSelect');
    expect(grade).not.toContain('<ContaBancariaSelect');
    expect(grade.match(/<Select /g) ?? []).toHaveLength(1);   // só o "Data por" (é critério, não filtro)
  });
  it('o ponto de vista da conta só com UMA conta de UM lado (a regra do banco)', () => {
    expect(tela).toContain('const foco = contaEmFoco(unicoOuTodos(contaOrigem), unicoOuTodos(contaDestino));');
  });
});
