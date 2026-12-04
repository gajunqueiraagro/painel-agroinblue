/**
 * PRODUTORES-CONTATOS-01 (Chat 15:31; lote 119940) — os contatos pessoais e o representante na ficha do produtor, e o aviso "falta para…".
 *   K1 a lista do banco vira os contatos do titular; o formulário mascara telefone e CPF (o banco grava só dígitos)
 *   K2 o Gravar leva SÓ o contato que mudou (ausente = o banco mantém; vazio = limpa)
 *   K3 cada pendência diz PARA QUE falta: Open Finance · nota · LCDPR · IBS/CBS · outros (na ordem), com o item curto
 */
import { describe, expect, it } from 'vitest';
import { dadosDoForm, formDoTitular, titularDaLinha } from './produtores';
import { finalidadeDe, itemCurto, resumoPorFinalidade } from './pendenciasDoProdutor';

const LINHA = { id: 't1', nome: 'Produtora Sintética', documento: '52998224725', tipo: 'PF', papel: 'produtor', ativo: true, ies: [], fazendas: [], grupo: [],
  contas: [], acordos: 0, pendencias: [], email_fiscal: 'contador@exemplo.com.br', nome_uso: 'Rita', email_pessoal: 'rita@exemplo.com.br',
  celular: '34998765432', telefone_fixo: '3433334444', contato_preferencia: 'whatsapp', rep_cpf: '39053344705' };

describe('PRODUTORES-CONTATOS-01', () => {
  it('K1 a lista vira os contatos; o formulário mascara telefone e CPF; o e-mail fiscal fica separado', () => {
    const t = titularDaLinha(LINHA);
    expect(t.contatos.email_pessoal).toBe('rita@exemplo.com.br');
    expect(t.contatos.contato_alt_nome).toBeNull();
    const f = formDoTitular(t);
    expect([f.nome_uso, f.email_pessoal, f.celular, f.telefone_fixo, f.contato_preferencia, f.rep_cpf, f.email_fiscal])
      .toEqual(['Rita', 'rita@exemplo.com.br', '(34) 99876-5432', '(34) 3333-4444', 'whatsapp', '390.533.447-05', 'contador@exemplo.com.br']);
  });
  it('K2 o Gravar leva só o contato que mudou; vazio limpa; o novo leva só o preenchido', () => {
    const antes = formDoTitular(titularDaLinha(LINHA));
    expect(dadosDoForm(antes, { ...antes, celular: '(34) 91111-2222' })).toEqual({ celular: '(34) 91111-2222' });
    expect(dadosDoForm(antes, { ...antes, nome_uso: '' })).toEqual({ nome_uso: '' });
    expect(dadosDoForm(antes, antes)).toEqual({});
    const novo = dadosDoForm(null, { ...formDoTitular(null), nome: 'X', documento: '529.982.247-25', email_pessoal: 'x@exemplo.com.br' });
    expect(novo).toMatchObject({ email_pessoal: 'x@exemplo.com.br' });
    expect('celular' in novo).toBe(false);
  });
  it('K3 cada pendência diz para que falta, na ordem Open Finance · nota · LCDPR', () => {
    expect(finalidadeDe('Falta para o Open Finance: e-mail pessoal')).toBe('o Open Finance');
    expect(finalidadeDe('Endereço sem bairro')).toBe('a nota');
    expect(finalidadeDe('Sem fazenda')).toBe('o LCDPR');
    expect(finalidadeDe('Texto novo do banco')).toBe('outros');
    expect(itemCurto('Falta para o Open Finance: representante legal (nome, CPF e e-mail)')).toBe('representante legal (nome, CPF e e-mail)');
    expect(resumoPorFinalidade(['Sem fazenda', 'Endereço sem bairro', 'Falta para o Open Finance: e-mail pessoal', 'Endereço sem CEP']))
      .toBe('falta para o Open Finance: e-mail pessoal · a nota: bairro, CEP · o LCDPR: fazenda');
    expect(resumoPorFinalidade([])).toBe('');
  });
});
