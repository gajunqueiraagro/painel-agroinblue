/* VISAO-GERAL-PERFIS-01 adendo MULTIATIVIDADE (Gabriel 03/12 10:08) + P1 do "Próximos 30 dias" (Chat 03/12 11:15) */
import { describe, it, expect } from 'vitest';
import { cartoesDaFaixa } from './cartoesDaFaixa';
import { filtrosDos30Dias, janelaDos30Dias, lerProximos30 } from './leitorProximos30';
import type { CartaoVG } from './CartoesDoTopo';

const c = (id: string, extra: Partial<CartaoVG> = {}): CartaoVG => ({ id, titulo: id, valor: '1', abrir: '', ...extra });
const BASE = { area: c('area'), rebanho: c('rebanho'), uaha: c('uaha', { valor: '1,25', unidade: 'UA/ha' }), caixa: c('caixa'),
  resultado: c('resultado', { titulo: 'Resultado do ano · pecuária' }) };
const EXTRA = { lavoura: c('lavoura'), silvicultura: c('silvicultura'), proximos30: c('proximos30') };
const ids = (l: CartaoVG[]) => l.map((x) => x.id);

describe('MULTIATIVIDADE — os cartões do topo pelas atividades do cliente', () => {
  it('NJ (pecuária + lavoura + silvicultura): Área · Rebanho (a lotação no detalhe) · Lavoura · Floresta · Caixa · Resultado (6)', () => {
    const l = cartoesDaFaixa(BASE, EXTRA, ['pecuaria', 'agricultura', 'silvicultura']);
    expect(ids(l)).toEqual(['area', 'rebanho', 'lavoura', 'silvicultura', 'caixa', 'resultado']);
    expect(l[1].detalhe).toBe('lotação 1,25 UA/ha');
  });
  it('Vera (só pecuária): o 5º lugar é a Lotação em cartão próprio', () => {
    expect(ids(cartoesDaFaixa(BASE, EXTRA, ['pecuaria']))).toEqual(['area', 'rebanho', 'uaha', 'caixa', 'resultado']);
  });
  it('só lavoura: sem Rebanho nem Lotação; o lugar vago é o "A pagar em 30 dias"; o Resultado não diz "pecuária"', () => {
    const l = cartoesDaFaixa(BASE, EXTRA, ['agricultura']);
    expect(ids(l)).toEqual(['area', 'lavoura', 'proximos30', 'caixa', 'resultado']);
    expect(l[4].titulo).toBe('Resultado do ano');
  });
});

describe('P1 — o "Próximos 30 dias" pela RPC da lista', () => {
  it('a janela: de amanhã a hoje + 30; só o que vai acontecer; por vencimento', () => {
    expect(janelaDos30Dias('2026-12-03')).toEqual({ de: '2026-12-04', ate: '2027-01-02' });
    expect(filtrosDos30Dias('2026-12-03', '2-Saídas', null)).toEqual({ dimensao: 'vencimento', modo_sem_caixa: 'ocultar', de: '2026-12-04', ate: '2027-01-02',
      tipo_operacao: '2-Saídas', status: ['previsto', 'programado', 'agendado'] });
    expect(filtrosDos30Dias('2026-12-03', '1-Entradas', 'f1')).toMatchObject({ fazenda_id: 'f1' });
  });
  it('lê as duas respostas; peça torta = nulo inteiro; o saldo projetado fica nulo (ponto de ligação)', () => {
    const d = lerProximos30({ total_linhas: 23, totais: { saidas: 184320.55 }, pronto_pagar: { prontos: 15, prontos_valor: 120400, faltando: 8, faltando_valor: 63920.55 } },
      { total_linhas: 4, totais: { entradas: 96000 } });
    expect(d).toEqual({ aPagar: { n: 23, valor: 184320.55 }, prontos: { n: 15, valor: 120400 }, faltando: { n: 8, valor: 63920.55 },
      aReceber: { n: 4, valor: 96000 }, saldoProjetado: null });
    expect(lerProximos30(null, {})).toBeNull();
    expect(lerProximos30({ totais: 1 }, { totais: {} })).toBeNull();
  });
});
