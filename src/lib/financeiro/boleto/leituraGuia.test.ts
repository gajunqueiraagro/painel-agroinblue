/**
 * CAIXA-LEITURA-GUIA-01 (Gabriel 28/11; pré-requisito do CAIXA-VINCULAR-01b) — da GUIA (DARF, GFD, fatura de energia) guarda-se o que casa
 * com o lançamento previsto: valor, vencimento, competência, quem paga, Pix/código e, da energia, a unidade consumidora. Nada de
 * trabalhador, rubrica, endereço ou consumo. ⚠ Dado INVENTADO (CPF 111.222.333-96, "TERCEIRO EXEMPLO").
 */
import { describe, it, expect } from 'vitest';
import { daGravada, gravadaAtual, guiaDaLeitura, LEITOR_VERSAO, paraGravar } from './leituraGravada';
import type { LeituraDaCaixa } from './lerDaCaixa';
import type { FaturaLida } from '@/lib/financeiro/consumo/lerFaturaConsumo';
import type { GfdLida } from '@/lib/folha/lerGuiasDaFolha';

const DARF: LeituraDaCaixa = {
  k: 'boletos', boletos: [{ ok: true, codigo_barras: '8'.repeat(44), linha: '8'.repeat(48), tipo: 'arrecadacao', banco: null, valor: 1500, vencimento: '2026-12-18' }],
  beneficiario: { documento: null, nome: 'Receita Federal', confira: true }, pagador: { documento: '111.222.333-96', nome: 'TERCEIRO EXEMPLO', confira: false },
  periodo: '2026-11',
};
const GFD: GfdLida = {
  competencia: '2026-11', vencimento: '2026-12-18', valor: 900, identificador: 'GFD-EXEMPLO-1', trabalhadores: 3, mensal: 900, rescisorio: 0, indenizacao: 0,
  encargos: 0, total: 900, pix: '00020126EXEMPLO6304ABCD', empregador: { documento: '11122233396', nome: 'TERCEIRO EXEMPLO' }, confere: true, naoConfere: [],
};
const FATURA: FaturaLida = {
  tipo: 'energia', chave: '5'.repeat(44), concessionaria: { nome: 'ENERGIA EXEMPLO', cnpj: '00.000.000/0001-91' }, numero: '123', serie: '1',
  referencia: '2026-11', vencimento: '2026-12-10', valor: 432.1, uc: '0012345', medidor: 'M-9', titular: 'FAZENDA EXEMPLO', endereco: 'RUA EXEMPLO, 1',
  consumoKwh: 500, leitura: { anterior: '2026-10-10', atual: '2026-11-10', dias: 31 }, debitoAutomatico: null, linhaDigitavel: '83620000004-3 32100000000-1',
};

describe('a guia da leitura', () => {
  it('DARF: valor, vencimento, competência = o período, o contribuinte (só dígitos) e o código de barras', () => {
    expect(guiaDaLeitura(DARF)).toEqual({ especie: 'darf', valor: 1500, vencimento: '2026-12-18', competencia: '2026-11', documento: '11122233396',
      nome: 'TERCEIRO EXEMPLO', pix: null, codigo: '8'.repeat(44), uc: null, chave: null, emissor: null });
  });
  it('boleto comum (sem período) não é guia', () => {
    const { periodo: _p, ...boleto } = { ...DARF };
    expect(guiaDaLeitura(boleto)).toBeNull();
  });
  it('GFD: o empregador e o Pix; nada de trabalhador', () => {
    expect(guiaDaLeitura({ k: 'gfd', gfd: GFD })).toEqual({ especie: 'gfd', valor: 900, vencimento: '2026-12-18', competencia: '2026-11',
      documento: '11122233396', nome: 'TERCEIRO EXEMPLO', pix: '00020126EXEMPLO6304ABCD', codigo: 'GFD-EXEMPLO-1', uc: null, chave: null, emissor: null });
  });
  it('energia (NF3e): a referência, a unidade consumidora, a chave, o CNPJ da concessionária; sem endereço nem consumo', () => {
    const g = guiaDaLeitura({ k: 'fatura', fatura: FATURA });
    expect(g).toEqual({ especie: 'nf3e', valor: 432.1, vencimento: '2026-12-10', competencia: '2026-11', documento: null, nome: 'FAZENDA EXEMPLO',
      pix: null, codigo: '836200000043321000000001', uc: '0012345', chave: '5'.repeat(44), emissor: '00000000000191' });
    expect(JSON.stringify(paraGravar({ k: 'fatura', fatura: FATURA }))).not.toContain('RUA EXEMPLO');
  });
});

describe('o que se guarda e o que volta', () => {
  it('o DARF guarda os boletos + a guia; volta com o período', () => {
    const g = paraGravar(DARF);
    expect(g).toMatchObject({ v: LEITOR_VERSAO, k: 'boletos', guia: { especie: 'darf', competencia: '2026-11' } });
    expect(daGravada(JSON.parse(JSON.stringify(g)))).toMatchObject({ k: 'boletos', periodo: '2026-11' });
  });
  it('GFD e fatura guardam SÓ a guia (v, k, guia); voltam null (a caixa lê o arquivo para mostrar) e contam como atuais', () => {
    const gfd = paraGravar({ k: 'gfd', gfd: GFD });
    const fat = paraGravar({ k: 'fatura', fatura: FATURA });
    expect(Object.keys(gfd ?? {}).sort()).toEqual(['guia', 'k', 'v']);
    expect(Object.keys(fat ?? {}).sort()).toEqual(['guia', 'k', 'v']);
    expect(daGravada(gfd)).toBeNull();
    expect(gravadaAtual(gfd)).toBe(true);
    expect(gravadaAtual({ v: 'caixa-3', k: 'gfd', guia: {} })).toBe(false);
  });
});
