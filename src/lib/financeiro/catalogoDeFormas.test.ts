/** FORMA-PAGAMENTO-PADRAO-01 — a regra pura do catálogo (o MESMO catálogo do lote 114640, aqui como dado de teste). */
import { describe, it, expect } from 'vitest';
import { formaDoTexto, nomeCanonico, formaDoTpag, emOrdem, formaDaLinha, type FormaDoCatalogo } from './catalogoDeFormas';

const f = (codigo: string, nome: string, sigla: string, ordem: number, tpag: string[], grafias: string[]): FormaDoCatalogo =>
  ({ codigo, nome, sigla, ordem, cor: '#000000', tpagNfe: tpag, grafias });
const CAT = [
  f('transferencia', 'Transferência', 'TED', 6, ['18'], ['TED', 'DOC', 'DOC/TED', 'Transferência Bancária']),
  f('pix', 'PIX', 'Pix', 1, ['17'], ['PIX/Transferência Bancária']),
  f('debito_conta', 'Débito em conta', 'Déb.', 5, ['04'], ['Débito', 'Debito', 'Debito em Conta', 'Cartão de Débito']),
  f('debito_automatico', 'Débito automático', 'DA', 4, [], ['Debito Auto']),
  f('cartao_credito', 'Cartão de crédito', 'Cartão', 3, ['03'], ['Cartão', 'Cartão de Credito']),
];

describe('catálogo das formas (regra do banco: nome ou grafia, sem caixa)', () => {
  it('grafia antiga → a forma do catálogo; sem caixa e sem espaço nas pontas', () => {
    expect(formaDoTexto(CAT, ' ted ')?.nome).toBe('Transferência');
    expect(formaDoTexto(CAT, 'Débito')?.nome).toBe('Débito em conta');
    expect(formaDoTexto(CAT, 'Débito em Conta')?.nome).toBe('Débito em conta');
    expect(formaDoTexto(CAT, 'Débito Automático')?.nome).toBe('Débito automático');
    expect(formaDoTexto(CAT, 'PIX/Transferência Bancária')?.nome).toBe('PIX');
  });
  it('o que gravar: o nome; vazio = null; desconhecido volta como veio (o gatilho recusa)', () => {
    expect(nomeCanonico(CAT, 'Cartão')).toBe('Cartão de crédito');
    expect(nomeCanonico(CAT, '  ')).toBeNull();
    expect(nomeCanonico(CAT, 'Bitcoin')).toBe('Bitcoin');
  });
  it('tPag da NF-e e a ordem das listas', () => {
    expect(formaDoTpag(CAT, '04')?.nome).toBe('Débito em conta');
    expect(formaDoTpag(CAT, '99')).toBeNull();
    expect(emOrdem(CAT).map((x) => x.sigla)).toEqual(['Pix', 'Cartão', 'DA', 'Déb.', 'TED']);
  });
  it('a linha crua do banco é lida campo a campo; inativa ou incompleta fica de fora', () => {
    expect(formaDaLinha({ codigo: 'pix', nome: 'PIX', sigla: 'Pix', ordem: 1, cor: '#0d9488', ativo: true, tpag_nfe: ['17'], grafias: [] })?.tpagNfe).toEqual(['17']);
    expect(formaDaLinha({ codigo: 'x', nome: 'X', sigla: 'X', ordem: 9, cor: '#000000', ativo: false })).toBeNull();
    expect(formaDaLinha({ codigo: 'x', nome: 'X' })).toBeNull();
  });
});
