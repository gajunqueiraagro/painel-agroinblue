/** LANC-CONTA-COLUNA-01 (mock aprovado 05/12, D1–D3) — a conta do lançamento, uma regra só. Contas SINTÉTICAS. */
import { describe, it, expect } from 'vitest';
import { contaEfetiva, idsDaConta, textoDaConta } from './contaDoLancamento';

const C = new Map([['bb', { nome: 'Banco Sintético', apelido: 'BS 1234' }], ['brad', { nome: 'Bradesco Sintético', apelido: 'BRAD' }],
  ['inv', { nome: 'Invest Fácil Sintético', apelido: 'BBIF' }]]);

describe('contaDoLancamento', () => {
  it('saída = a conta de saída; ENTRADA = a de entrada (o "—" do print da Santa Rita); sem entrada, a de saída (= conta_efetiva_id)', () => {
    expect(textoDaConta({ tipo_operacao: '2-Saídas', conta_bancaria_id: 'bb' }, C)).toMatchObject({ texto: 'BS 1234', transferencia: false });
    expect(textoDaConta({ tipo_operacao: '1-Entradas', conta_bancaria_id: null, conta_destino_id: 'brad' }, C).texto).toBe('BRAD');
    expect(contaEfetiva({ tipo_operacao: '1-Entradas', conta_bancaria_id: 'bb', conta_destino_id: null })).toBe('bb');
    expect(textoDaConta({ tipo_operacao: '1-Entradas', conta_destino_id: 'brad' }, C).titulo).toBe('Bradesco Sintético · conta de entrada');
  });
  it('transferência = as DUAS, "origem → destino", nomes inteiros no title; sem conta = "—" com a frase', () => {
    const t = textoDaConta({ tipo_operacao: '3-Transferências', conta_bancaria_id: 'brad', conta_destino_id: 'inv' }, C);
    expect(t).toEqual({ texto: 'BRAD → BBIF', titulo: 'Bradesco Sintético → Invest Fácil Sintético (transferência: origem → destino)', transferencia: true });
    expect(idsDaConta({ tipo_operacao: '3-Transferências', conta_bancaria_id: 'brad', conta_destino_id: 'inv' })).toEqual(['brad', 'inv']);
    expect(textoDaConta({ tipo_operacao: '1-Entradas' }, C).texto).toBe('—');
  });
});
