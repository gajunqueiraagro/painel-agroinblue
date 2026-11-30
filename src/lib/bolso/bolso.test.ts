/**
 * MOBILE-01 · 1ª entrega — a regra pura do bolso (dados SINTÉTICOS):
 *   B1 quem vai pro bolso: dono, gestor e consultor; financeiro, campo e leitura não (2ª entrega)
 *   B2 o pedido à lista: vencimento, em aberto, o tipo e o período; página 0
 *   B3 as 3 páginas → a semana (valor absoluto, contagem do banco, o vencido mais antigo); resposta torta = nulo
 *   B4 vencimentos por dia, em ordem, somando pagar e receber
 *   B5 o resumo do lado no MÊS ATUAL da tela (o banco manda o % e o x-média) e a rosca (3 + Outras)
 *   B6 a chuva: média entre fazendas; média do mesmo mês nos anos anteriores; sem registro = nulo
 */
import { describe, expect, it } from 'vitest';
import {
  chuvaDoMes, fatiasDaRosca, pedidoPorVencimento, resumoDoLado, semanaDasPaginas, somarDias, vaiProBolso, vencimentosPorDia,
} from './bolso';
import { lerPaginaV2 } from '@/lib/financeiro/listaPaginaV2';
import type { TelaVG } from '@/lib/financeiro/visaoGeral';

const linha = (o: Record<string, unknown>) => ({ id: `l${Math.random()}`, cliente_id: 'c', valor: 100, tipo_operacao: '2-Saídas', data_vencimento: '2026-11-30', descricao: 'X', ...o });
const pag = (linhas: unknown[], total: number, entradas: number, saidas: number) => ({
  total_linhas: total, linhas, totais: { entradas, saidas, transferencias: 0, entradas_sem_caixa: 0, saidas_sem_caixa: 0 },
  sem_caixa: { linhas: 0, total: 0 }, fornecedores: {},
});

describe('MOBILE-01 — bolso', () => {
  it('B1 quem vai pro bolso', () => {
    expect([vaiProBolso('proprietario', false), vaiProBolso('gestor_cliente', false), vaiProBolso(null, true)]).toEqual([true, true, true]);
    expect([vaiProBolso('financeiro', false), vaiProBolso('campo', false), vaiProBolso('leitura', false), vaiProBolso(null, false)])
      .toEqual([false, false, false, false]);
  });
  it('B2 o pedido à lista', () => {
    const p = pedidoPorVencimento('2026-11-29', '2026-12-05', '2-Saídas', 1);
    expect(p.p_pagina).toBe(0);
    expect(p.p_por_pagina).toBe(1);
    expect(p.p_filtros).toMatchObject({ dimensao: 'vencimento', de: '2026-11-29', ate: '2026-12-05', tipo_operacao: '2-Saídas',
      status: ['previsto', 'programado', 'agendado'] });
    expect(pedidoPorVencimento('2026-11-29', '2026-12-05', null, 1).p_filtros).not.toHaveProperty('tipo_operacao');
    expect(somarDias('2026-11-29', 6)).toBe('2026-12-05');
  });
  it('B3 as 3 páginas → a semana; torta = nulo', () => {
    const s = semanaDasPaginas(pag([], 12, 0, -186402.9), pag([], 2, 412000, 0), pag([linha({ data_vencimento: '2026-11-26' })], 1, 0, -3180));
    expect(s).toEqual({ pagar: { valor: 186402.9, n: 12 }, receber: { valor: 412000, n: 2 }, vencidos: { valor: 3180, n: 1, maisAntigo: '2026-11-26' } });
    expect(semanaDasPaginas({ x: 1 }, pag([], 0, 0, 0), pag([], 0, 0, 0))).toBeNull();
  });
  it('B4 vencimentos por dia', () => {
    const p = lerPaginaV2(pag([linha({ data_vencimento: '2026-12-02', valor: 50 }), linha({ data_vencimento: '2026-11-30', valor: 100 }),
      linha({ data_vencimento: '2026-11-30', valor: 20, tipo_operacao: '1-Entradas' })], 3, 20, -150));
    if (!p) throw new Error('página');
    const d = vencimentosPorDia(p);
    expect(d.map((x) => [x.data, x.linhas.length, x.pagar, x.receber])).toEqual([['2026-11-30', 2, 100, 20], ['2026-12-02', 1, 50, 0]]);
  });
  it('B5 o resumo do mês atual e a rosca', () => {
    const tela: TelaVG = {
      mes_atual: '2026-11', meses: [{ am: '2026-10', previsto: false, vigente: false }, { am: '2026-11', previsto: false, vigente: true }],
      linhas: [
        { chave: 't', tipo: 'total', lado: 'saida', rotulo: 'Saídas', valores: [-1, -1000] },
        { chave: 'a', tipo: 'grupo', lado: 'saida', rotulo: 'Nutrição', valores: [0, -400], pct_mes: [0, 40], vs_media: [0, 94] },
        { chave: 'b', tipo: 'grupo', lado: 'saida', rotulo: 'Folha', valores: [0, -300], pct_mes: [0, 30], vs_media: [0, 101] },
        { chave: 'c', tipo: 'grupo', lado: 'saida', rotulo: 'Sanidade', valores: [0, -200] },
        { chave: 'd', tipo: 'grupo', lado: 'saida', rotulo: 'Frete', valores: [0, -100] },
        { chave: 'e', tipo: 'grupo', lado: 'saida', rotulo: 'Zerado', valores: [0, 0] },
        { chave: 'f', tipo: 'grupo', lado: 'entrada', rotulo: 'Venda', valores: [0, 5000] },
      ],
      grafico: null, conciliado_ate: null, contas_sem_ancora: [],
    };
    const r = resumoDoLado(tela, 'saida');
    expect(r?.total).toBe(1000);
    expect(r?.grupos.map((g) => g.rotulo)).toEqual(['Nutrição', 'Folha', 'Sanidade', 'Frete']);
    expect(r?.grupos[0]).toEqual({ rotulo: 'Nutrição', valor: 400, pct: 40, vsMedia: 94 });
    expect(r ? fatiasDaRosca(r).map((f) => [f.rotulo, f.pct]) : null).toEqual([['Nutrição', 40], ['Folha', 30], ['Sanidade', 20], ['Outras', 10]]);
    expect(resumoDoLado({ ...tela, mes_atual: '2027-01' }, 'saida')).toBeNull();
  });
  it('B6 a chuva', () => {
    const c = (fazendaId: string, data: string, milimetros: number) => ({ fazendaId, data, milimetros });
    const ch = chuvaDoMes([c('a', '2026-11-03', 40), c('a', '2026-11-20', 60), c('b', '2026-11-05', 50),
      c('a', '2025-11-10', 120), c('a', '2024-11-10', 200), c('a', '2025-10-10', 999)], '2026-11');
    expect(ch).toEqual({ mm: 75, media: 160, anos: 2 });
    expect(chuvaDoMes([c('a', '2025-11-10', 10)], '2026-11')).toBeNull();
  });
});
