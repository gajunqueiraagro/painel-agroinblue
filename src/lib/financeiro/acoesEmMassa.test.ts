/** LANC-ACOES-MASSA-01 fatia 1 — a leitura das respostas do banco e as linhas da prévia (dados SINTÉTICOS). */
import { describe, it, expect } from 'vitest';
import { GRUPOS_DO_MENU, lerRespostaDoCancelar, lerRespostaDoRealizar, linhasDaPrevia, resumoDaPrevia } from './acoesEmMassa';

const SEL = [
  { id: 'a', data_competencia: '2026-10-09', data_vencimento: '2026-10-30', descricao: 'Óleo sintético', valor: -1750 },
  { id: 'b', data_competencia: '2026-10-13', data_vencimento: '2026-11-03', descricao: 'Diesel sintético', valor: -190 },
  { id: 'c', data_competencia: '2026-11-13', data_vencimento: '2026-12-04', descricao: 'Aditivo sintético', valor: '-20850.00' },
];

describe('acoesEmMassa — a prévia é o banco', () => {
  it('realizar: o que muda primeiro, depois quem fica de fora com a frase do banco; a contagem agrupa os motivos', () => {
    const r = lerRespostaDoRealizar({ simulado: true, mudam: [{ id: 'c', antes: {}, depois: {} }],
      recusas: [{ id: 'a', codigo: 'ja_realizado', frase: 'Já realizado.' }, { id: 'b', codigo: 'ja_realizado', frase: 'Já realizado.' }], gesto: null });
    const l = linhasDaPrevia(r, SEL);
    expect(l.map((x) => [x.id, x.situacao, x.motivo])).toEqual([['c', 'muda', null], ['a', 'fora', 'Já realizado.'], ['b', 'fora', 'Já realizado.']]);
    expect(l[0].valor).toBe(-20850);
    expect(resumoDaPrevia(l)).toEqual({ mudam: 1, fora: 2, motivos: [{ motivo: 'Já realizado.', n: 2 }] });
  });
  it('cancelar (a porta decidida fn_lancamentos_cancelar): as linhas com recusa ficam de fora; pago que muda pede "Entendi"; id sem resposta nunca some', () => {
    const r = lerRespostaDoCancelar({ ok: true, simulado: true, precisa_entendi: true, cancelados: 0, linhas: [
      { id: 'a', pago: true, recusa: null }, { id: 'b', pago: false, recusa: null }, { id: 'x', pago: true, recusa: { motivo: 'titulo_oc', frase: 'Título de OC' } }] });
    expect(r).toEqual({ simulado: true, mudam: ['a', 'b'], recusas: [{ id: 'x', codigo: 'titulo_oc', frase: 'Título de OC' }], gesto: null, precisaEntendi: true, pagos: ['a'] });
    expect(linhasDaPrevia(r, SEL)[2]).toMatchObject({ id: 'c', situacao: 'fora', motivo: 'o banco não respondeu por este' });
    expect(lerRespostaDoRealizar(null)).toEqual({ simulado: true, mudam: [], recusas: [], gesto: null });
  });
  it('o menu do mock v2: 5 grupos na ordem; nesta fatia só Trocar fornecedor e Excluir ligados', () => {
    expect(GRUPOS_DO_MENU.map((g) => g.titulo)).toEqual(['Classificar', 'Datas', 'Pagamento', 'Cadastro e ligar', 'Exportar · excluir']);
    expect(GRUPOS_DO_MENU.flatMap((g) => g.itens).filter((i) => !i.desligado).map((i) => i.chave)).toEqual(['fornecedor', 'excluir']);
  });
});
