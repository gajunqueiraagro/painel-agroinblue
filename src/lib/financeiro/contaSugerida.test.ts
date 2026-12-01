/** NF-CARTAO-SUGERE-01 — a conta sugerida de uma nota. Dados FICTÍCIOS (a forma do caso da NJ, sem nomes reais). */
import { describe, expect, it } from 'vitest';
import { bandeiraDaConta, sugerirContaDaNota, type ContaParaSugerir, type NotaParaSugerir } from './contaSugerida';

const C = (id: string, nome: string, extra: Partial<ContaParaSugerir> = {}): ContaParaSugerir =>
  ({ id, nome_conta: nome, nome_exibicao: null, tipo_conta: 'cartao', ativa: true, bandeira: null, titular_documento: '11122233344', ...extra });
const CARTOES = [C('ouro', 'Cartão Banco X - Ouro Visa'), C('infinite', 'Cartão Banco X - Visa Premium'), C('lav', 'Cartão Coop Lavoura')];
const CC = { id: 'cc', nome_conta: 'Banco X - Conta Movimento', nome_exibicao: null, tipo_conta: 'conta_corrente', ativa: true };
const NOTA: NotaParaSugerir = { forma: 'Cartão de crédito', bandeiras: ['01'], destinatarioDocumento: '111.222.333-44', favorecidoId: 'novo', escopo: 'pecuaria' };
const HIST = { fornecedor: [], atividade: [{ contaId: 'ouro', escopo: 'pecuaria', n: 255 }, { contaId: 'infinite', escopo: 'pecuaria', n: 27 },
  { contaId: 'lav', escopo: 'pecuaria', n: 74 }, { contaId: 'lav', escopo: 'agricultura', n: 52 }] };

describe('a conta sugerida da nota (NF-CARTAO-SUGERE-01)', () => {
  it('a bandeira do cartão: o cadastro manda; vazio, lida do NOME (D1); nenhuma = null', () => {
    expect(bandeiraDaConta(C('a', 'Cartão Ouro Visa'))).toEqual({ bandeira: 'visa', pelo: 'nome' });
    expect(bandeiraDaConta(C('a', 'Cartão Ouro Visa', { bandeira: 'mastercard' }))).toEqual({ bandeira: 'mastercard', pelo: 'cadastro' });
    expect(bandeiraDaConta(C('a', 'Cartão Coop Lavoura'))).toBeNull();
    expect(bandeiraDaConta(C('a', 'Televisão'))).toBeNull();                 // "visa" só como palavra
  });
  it('O CASO DO PRINT: Visa tira o cartão sem bandeira Visa; fornecedor novo; a atividade (Pecuária) decide entre os dois Visa', () => {
    const s = sugerirContaDaNota(NOTA, [...CARTOES, CC], HIST);
    expect(s.contaId).toBe('ouro');
    expect(s.motivos).toEqual(['bandeira', 'titular', 'atividade']);
    expect(s.ordem).toEqual(['ouro', 'infinite', 'lav']);
    expect(s.linhas[0]).toMatchObject({ bandeira: { confere: 'sim', texto: 'Visa (pelo nome)' }, atividade: { n: 255, total: 356 } });
    expect(s.linhas[2].bandeira.confere).toBe('sem');                          // o sem bandeira no nome: "sem", não "não"
  });
  it('o MESMO FORNECEDOR pesa antes da atividade; empate no fornecedor = o mais recente', () => {
    const h = { ...HIST, fornecedor: [{ contaId: 'infinite', n: 4, ultimo: '2026-10-01' }, { contaId: 'ouro', n: 4, ultimo: '2026-09-01' }] };
    expect(sugerirContaDaNota(NOTA, CARTOES, h).contaId).toBe('infinite');
  });
  it('o titular com UM cartão só: é esse (sem ranking); bandeira que NÃO confere derruba', () => {
    const outros = [C('meu', 'Cartão do Fulano', { titular_documento: '99988877766' }), C('x', 'Cartão Y Visa'), C('y', 'Cartão Z Visa')];
    const n = { ...NOTA, destinatarioDocumento: '99988877766', bandeiras: [] };
    expect(sugerirContaDaNota(n, outros, null)).toMatchObject({ contaId: 'meu', motivos: ['unico-do-titular'] });
    /* a nota é Mastercard e o único cartão do titular é Visa: o "único do titular" cai; ganha o Mastercard (bandeira antes do titular) */
    const s2 = sugerirContaDaNota({ ...n, bandeiras: ['02'] }, [C('meu', 'Cartão do Fulano Visa', { titular_documento: '99988877766' }),
      C('mc', 'Cartão W Mastercard'), C('y', 'Cartão Z Visa')], null);
    expect([s2.contaId, s2.motivos]).toEqual(['mc', ['bandeira']]);
  });
  it('empate em tudo = NADA pré-preenchido (a lista vem ordenada); sem cartão = nada', () => {
    const s = sugerirContaDaNota({ ...NOTA, bandeiras: [], escopo: null }, CARTOES, null);
    expect([s.contaId, s.ordem.length]).toEqual([null, 3]);
    expect(sugerirContaDaNota(NOTA, [CC], HIST).contaId).toBeNull();
  });
  it('boleto/PIX: só o histórico CLARO do fornecedor (≥ 3 e ≥ 80% numa conta); cartão nunca entra', () => {
    const b = { ...NOTA, forma: 'Boleto' };
    const claro = { fornecedor: [{ contaId: 'cc', n: 9, ultimo: '2026-11-01' }, { contaId: 'ouro', n: 5, ultimo: '2026-11-02' }], atividade: [] };
    expect(sugerirContaDaNota(b, [...CARTOES, CC], claro)).toMatchObject({ contaId: 'cc', motivos: ['fornecedor'] });
    expect(sugerirContaDaNota(b, [...CARTOES, CC], { fornecedor: [{ contaId: 'cc', n: 2, ultimo: '2026-11-01' }], atividade: [] }).contaId).toBeNull();
    expect(sugerirContaDaNota({ ...b, forma: '' }, [CC], claro).contaId).toBeNull();
  });
  it('conta inativa nunca é sugerida', () => {
    expect(sugerirContaDaNota(NOTA, [C('ouro', 'Cartão Ouro Visa', { ativa: false }), C('lav', 'Cartão Coop Lavoura')], HIST).contaId).toBe('lav');
  });
});
