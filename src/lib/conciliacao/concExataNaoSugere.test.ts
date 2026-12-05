/**
 * CONC-EXATA-NAO-SUGERE + CONC-PROCURAR-PERIODO-01 (Chat 01/12 10:58 · 11:02 · 11:06) — as três regras puras do pacote:
 *   1. o chip "Exatas" da Conferência nunca diz 0 sem ter buscado (acima do teto o motor só roda pelo gesto);
 *   2. a soma do fornecedor no mês só vem MARCADA sem exata, com o motor já respondido e a soma batendo com o extrato;
 *   3. o período do "Procurar no histórico" → os parâmetros da busca de sempre (padrão sem fim, Todos sem datas, intervalo).
 */
import { describe, it, expect } from 'vitest';
import { textoDoChipExatas } from './motorAmpliado';
import { somaVemMarcada, SOMA_PRE_MARCA_ATE } from './sugestoesLimpas';
import { parametrosDoPeriodo, rotuloDoPadraoDoHistorico } from './procurarNoHistorico';

describe('CONC-EXATA-NAO-SUGERE · o chip das exatas', () => {
  it('sem busca é "—" (não buscado) e oferece buscar; nunca 0', () => {
    expect(textoDoChipExatas({ buscou: false, buscando: false, feitos: 0, total: 201, exatas: 0 })).toEqual({ texto: '—', podeBuscar: true });
  });
  it('sem movimento sem par, "—" e nada a buscar', () => {
    expect(textoDoChipExatas({ buscou: false, buscando: false, feitos: 0, total: 0, exatas: 0 })).toEqual({ texto: '—', podeBuscar: false });
  });
  it('buscando: só o progresso (CONC-EXATA-PROGRESSO-01: "Exatas · 80/201", o achado vai ao modal); pronto: o número (inclusive 0)', () => {
    expect(textoDoChipExatas({ buscou: true, buscando: true, feitos: 80, total: 201, exatas: 12 })).toEqual({ texto: '· 80/201', podeBuscar: false });
    expect(textoDoChipExatas({ buscou: true, buscando: false, feitos: 201, total: 201, exatas: 77 })).toEqual({ texto: '77', podeBuscar: false });
    expect(textoDoChipExatas({ buscou: true, buscando: false, feitos: 5, total: 5, exatas: 0 })).toEqual({ texto: '0', podeBuscar: false });
  });
});

describe('CONC-EXATA-NAO-SUGERE · a soma do mês só vem marcada sem exata e batendo', () => {
  const bate = { diferenca: 0 };
  it('bate, sem exata, motor respondido: marcada', () => { expect(somaVemMarcada(bate, true, 0)).toBe(true); });
  it('havendo EXATA, nada mais vem marcado (o caso Nova Lineagro 341,34 × soma 3.506,40)', () => {
    expect(somaVemMarcada(bate, true, 1)).toBe(false);
    expect(somaVemMarcada({ diferenca: -3165.06 }, true, 1)).toBe(false);
  });
  it('a soma que não bate é dica, não marca; centavos marcam (a borda inclusiva)', () => {
    expect(somaVemMarcada({ diferenca: -3165.06 }, true, 0)).toBe(false);
    expect(somaVemMarcada({ diferenca: SOMA_PRE_MARCA_ATE }, true, 0)).toBe(true);
    expect(somaVemMarcada({ diferenca: -(SOMA_PRE_MARCA_ATE + 0.01) }, true, 0)).toBe(false);
  });
  it('antes do motor responder (pode vir exata), não marca; sem combinação, nada', () => {
    expect(somaVemMarcada(bate, false, 0)).toBe(false);
    expect(somaVemMarcada(null, true, 0)).toBe(false);
  });
});

describe('CONC-PROCURAR-PERIODO-01 · o período do Procurar no histórico', () => {
  it('padrão: desde 1º de jan do ano do movimento, sem fim (o em aberto inclusive futuros)', () => {
    expect(parametrosDoPeriodo({ tipo: 'padrao' }, 2026)).toEqual({ p_de: '2026-01-01', p_ate: null });
    expect(rotuloDoPadraoDoHistorico(2026)).toBe('desde jan/2026');
  });
  it('Todos: sem data nenhuma; intervalo: as duas pontas', () => {
    expect(parametrosDoPeriodo({ tipo: 'todos' }, 2026)).toEqual({ p_de: null, p_ate: null });
    expect(parametrosDoPeriodo({ tipo: 'intervalo', de: '2025-07-01', ate: '2026-06-30' }, 2026)).toEqual({ p_de: '2025-07-01', p_ate: '2026-06-30' });
  });
});

describe('CONC-EXATA-NAO-SUGERE (11:40) · a NF da compra parcelada na tabela de casar', () => {
  it('sem número próprio, a coluna NF mostra a NF ligada (a mesma regra da coluna Doc. da lista: docDaLinha)', async () => {
    const { docDaLinha } = await import('@/lib/financeiro/documentoHelper');
    const docs = [{ especie: 'nf', numero: '241542', cancelado: false, chave_acesso: null }];
    expect(docDaLinha({ tipo_documento: null, numero_documento: null }, docs).rotulo).toContain('241');
    expect(docDaLinha({ tipo_documento: null, numero_documento: null }, null).rotulo).toBe('');
  });
});
