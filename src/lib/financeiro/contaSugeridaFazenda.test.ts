/** SUGESTAO-CNPJ-FAZENDA-01 (MOCK) — os degraus da conta sugerida fora do cartão: 1º o fornecedor NESTA FAZENDA (claro: ≥3 e ≥80%), 2º o fornecedor
 *  em todas, 3º nada. As contagens são as do caso NJ · Retiro do Indaiá (FASE 0 04/12), sem nome nem documento. */
import { describe, expect, it } from 'vitest';
import { sugerirContaDaNota, type ContaParaSugerir, type HistoricoDeContas } from './contaSugerida';
import { chipsPorFazenda } from '@/components/financeiro-v2/UltimasComprasDoFornecedor';

const contas: ContaParaSugerir[] = [
  { id: 'bb', nome_conta: 'Banco do Brasil', nome_exibicao: null, tipo_conta: null },
  { id: 'sl', nome_conta: 'Sicredi Lavoura', nome_exibicao: null, tipo_conta: null },
  { id: 'ct', nome_conta: 'Cartão BB', nome_exibicao: null, tipo_conta: 'cartao' },
];
const nota = { forma: 'Boleto', bandeiras: [], destinatarioDocumento: null, favorecidoId: 'f', escopo: null };
const fornecedor = [{ contaId: 'bb', n: 45, ultimo: '2026-11-25' }, { contaId: 'sl', n: 29, ultimo: '2026-12-03' }, { contaId: 'ct', n: 1, ultimo: '2026-03-16' }];
const hist = (fazenda?: HistoricoDeContas['fazenda']): HistoricoDeContas => ({ fornecedor, atividade: [], ...(fazenda ? { fazenda } : {}) });

describe('SUGESTAO-CNPJ-FAZENDA-01 — degraus', () => {
  it('F1: a fazenda clara manda (Sicredi Lavoura 27 de 28) e diz o porquê', () => {
    const s = sugerirContaDaNota(nota, contas, hist({ nome: 'Retiro do Indaiá', contas: [{ contaId: 'sl', n: 27, ultimo: '2026-12-03' }, { contaId: 'bb', n: 1, ultimo: '2026-05-04' }] }));
    expect(s.contaId).toBe('sl');
    expect(s.motivos).toEqual(['fazenda']);
    expect(s.porque).toBe('27× nesta fazenda');
  });
  it('F2: a fazenda sem histórico claro (2 de 3, 67%) desce ao fornecedor — e ele também não é claro (45 de 74): nada', () => {
    const s = sugerirContaDaNota(nota, contas, hist({ nome: 'X', contas: [{ contaId: 'sl', n: 2, ultimo: '2026-12-03' }, { contaId: 'bb', n: 1, ultimo: '2026-05-04' }] }));
    expect(s.contaId).toBeNull();
  });
  it('F3: sem o degrau da fazenda e o fornecedor claro: "N× com este fornecedor"', () => {
    const s = sugerirContaDaNota(nota, contas, { fornecedor: [{ contaId: 'bb', n: 9, ultimo: '2026-11-25' }, { contaId: 'sl', n: 1, ultimo: '2026-10-01' }], atividade: [] });
    expect(s.contaId).toBe('bb');
    expect(s.porque).toBe('9× com este fornecedor');
  });
  it('F4: os chips — 2 desta fazenda e 1 das outras (o fornecedor menos a fazenda: BB 45−1 = 44)', () => {
    const c = chipsPorFazenda(hist({ nome: 'Retiro do Indaiá', contas: [{ contaId: 'sl', n: 27, ultimo: '2026-12-03' }, { contaId: 'bb', n: 1, ultimo: '2026-05-04' }] }), contas);
    expect(c?.nesta.map((x) => `${x.contaId}:${x.n}`)).toEqual(['sl:27', 'bb:1']);
    expect(c?.outras.map((x) => `${x.contaId}:${x.n}`)).toEqual(['bb:44']);
    expect(chipsPorFazenda(hist(), contas)).toBeNull();
  });
});
