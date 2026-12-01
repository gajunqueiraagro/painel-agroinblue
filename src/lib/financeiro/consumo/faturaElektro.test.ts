/**
 * Energia (Chat 01/12 08:38, Gabriel: "Não consegui ler este boleto" na fatura da Elektro e 0 prováveis entre as 6 contas Elektro do mês) —
 * o layout da Elektro (DANFELEKB): a referência em "Mês/AAAA | R$ valor | vencimento" (o R$ ANTES da data), a UC no bloco "Seu Código" e a
 * instalação sem rótulo ao lado do vencimento; e o casar PELA UC: o lançamento cita a UC (ou a instalação) na DESCRIÇÃO.
 * ⚠ Dado INVENTADO no formato do layout (titular, unidades, valores; a chave é a do teste de sempre, modelo 66 com DV certo).
 */
import { describe, expect, it } from 'vitest';
import { lerFaturaConsumo } from './lerFaturaConsumo';
import { ordenarCandidatos, motivosDoCandidato, ucNaDescricao, type LancamentoParaVincular, type LidoParaVincular } from '@/lib/financeiro/boleto/vincularDaCaixa';

const ELEKTRO: string[] = [
  'R Exemplo, 100 - Centro', 'CEP: 79000-000 - Cidade Exemplo (Ms) - MS', 'CNPJ 11.222.333/0001-81',
  'NOTA FISCAL No. 12345 - SÉRIE 1 DATA DE EMISSÃO: 12/11/2026', 'Consulte Chave de Acesso em:', 'PRODUTOR EXEMPLO',
  '9.876.543.210-12 | Chave de Acesso', '5026 1111 2223 3300 0181 6600 1000 0123 4511 2345 6780',
  'Novembro/2026 | R$1.150,03 | 16/12/2026',
  '09/10/2026 | 10/11/2026 | 33 | 11/12/2026',
  'R$1.150,03', '87654321 | 16/12/2026', 'Novembro/2026',
  'Seu Código | Controle Nº | Vencimento | Total R$',
  '9.876.543.210-12 | 01-000000000000000-00 | 16/12/2026 | R$ 1.150,03',
  'NÃO RECEBER - DÉBITO AUTOMÁTICO - BANCO - 001', 'DANFELEKB (V1.00)',
];

describe('a fatura da Elektro', () => {
  it('lê referência, vencimento e valor (o R$ antes da data), a UC do "Seu Código" e a instalação ao lado do vencimento', () => {
    const r = lerFaturaConsumo([ELEKTRO]);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.fatura).toMatchObject({ referencia: '2026-11', vencimento: '2026-12-16', valor: 1150.03, uc: '9.876.543.210-12', instalacao: '87654321' });
  });
});

const lanc = (id: string, descricao: string, valor: number, vencimento: string): LancamentoParaVincular =>
  ({ id, descricao, fornecedor: 'Concessionária Exemplo S.A.', documento: null, valor, vencimento, pagamento: null, status: 'previsto', conta: 'Banco' });
const SEIS = [
  lanc('a', 'Energia Eletrica UC 11111111 - PUR', 5000, '2026-12-07'),
  lanc('b', 'Energia UC-2.222.222.222-22', 669.56, '2026-12-11'),
  lanc('c', 'Energia Eletrica UC 33333333 - EXP', 1000, '2026-12-13'),
  lanc('d', 'Energia - UC 87654321', 1000, '2026-12-16'),
  lanc('e', 'Energia UC-9.876.543.210-12', 1150.03, '2026-12-16'),
];
const lido: LidoParaVincular = { valor: 1150.03, vencimento: '2026-12-16', documento: '11222333000181', nome: null, uc: ['9.876.543.210-12', '87654321'] };

describe('casar pela UC (antes: 0 prováveis entre as contas de energia do mês)', () => {
  it('a UC na descrição, de qualquer jeito escrita (com pontos ou só dígitos); outra UC não', () => {
    expect(ucNaDescricao(lido, SEIS[4])).toBe('9.876.543.210-12');
    expect(ucNaDescricao(lido, SEIS[3])).toBe('87654321');
    expect(ucNaDescricao(lido, SEIS[1])).toBeNull();
    /* a UC no MEIO de outros números da descrição (o mês antes) também casa */
    expect(ucNaDescricao(lido, lanc('m', 'Energia 11/2026 UC 87654321', 1000, '2026-12-16'))).toBe('87654321');
    expect(ucNaDescricao({ uc: ['12345'] }, lanc('x', 'Energia 12345', 1, '2026-12-01'))).toBeNull();   // < 6 dígitos não casa
  });
  it('Mais prováveis = SÓ os que citam a UC/instalação; o de valor exato primeiro; o motivo diz "UC … na descrição"', () => {
    const { maisProvaveis, outros } = ordenarCandidatos(lido, SEIS);
    expect(maisProvaveis.map((c) => c.id)).toEqual(['e', 'd']);
    expect(outros.map((c) => c.id)).toEqual(['a', 'b', 'c']);
    expect(maisProvaveis[0].exato).toBe(true);
    expect(motivosDoCandidato(maisProvaveis[0], lido).map((m) => m.frase)).toContain('UC 9.876.543.210-12 na descrição do lançamento');
  });
});
