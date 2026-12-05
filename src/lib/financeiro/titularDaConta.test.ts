/**
 * CONTA-TITULAR-LIVRE (Chat 04/12 14:56) — o titular da conta escolhido livremente (o bug que travava a Santa Rita).
 *   L1 titular A → titular B do mesmo cliente = vincular B (nunca o "padrão") · L2 terceiro do cadastro · L3 outro titular novo = criar o terceiro
 *   e vincular · L4 outro titular com o documento de alguém do cadastro = vincula esse alguém (sem terceiro repetido) · L5 CPF inválido / sem nome
 *   = frase · L6 sem mudança = nada; tirar o titular = vincular nenhum · L7 o salvar da conta NÃO leva o titular (a trava do banco recusava)
 */
import { describe, expect, it } from 'vitest';
import { fraseDoTitular, planoDoTitular, rotuloDaPessoa, titularInicial, type PessoaDoCliente } from './titularDaConta';
import { dadosDoFormulario, formularioDaConta } from './contasBancarias';

const A: PessoaDoCliente = { id: 'pA', nome: 'Produtora A Sintética', documento: '52998224725', papel: 'produtor', ativo: true };
const B: PessoaDoCliente = { id: 'pB', nome: 'Produtor B Sintético', documento: '11144477735', papel: 'produtor', ativo: true };
const T: PessoaDoCliente = { id: 'pT', nome: 'Terceiro Sintético Ltda', documento: '12ABC34501DE35', papel: 'terceiro', ativo: true };
const P = [A, B, T];

describe('CONTA-TITULAR-LIVRE — o titular da conta, livre entre as pessoas do cliente', () => {
  it('L1 a conta de A passa para B (outro produtor do mesmo cliente) = vincular B', () => {
    const antes = titularInicial({ titular_nome: 'Produtora A Sintética', titular_documento: '529.982.247-25' }, P);
    expect(antes).toEqual({ modo: 'cadastro', titularId: 'pA' });
    expect(planoDoTitular(antes, { modo: 'cadastro', titularId: 'pB' }, P)).toEqual({ passo: 'vincular', titularId: 'pB' });
  });
  it('L2 o terceiro do cadastro (rateio, empresa) também é titular possível', () => {
    expect(planoDoTitular({ modo: 'nenhum' }, { modo: 'cadastro', titularId: 'pT' }, P)).toEqual({ passo: 'vincular', titularId: 'pT' });
    expect(rotuloDaPessoa(T)).toBe('Terceiro Sintético Ltda · CNPJ 12.ABC.345/01DE-35 · terceiro');
    expect(rotuloDaPessoa(A)).toBe('Produtora A Sintética · CPF ***.982.247-** · produtor');
  });
  it('L3 outro titular (fora do cadastro) = criar o terceiro e vincular', () => {
    expect(planoDoTitular({ modo: 'nenhum' }, { modo: 'outro', nome: ' Pessoa Nova ', documento: '390.533.447-05' }, P))
      .toEqual({ passo: 'criar_e_vincular', nome: 'Pessoa Nova', documento: '390.533.447-05' });
  });
  it('L4 outro titular com o documento de alguém que JÁ está no cadastro = vincula esse alguém', () => {
    expect(planoDoTitular({ modo: 'nenhum' }, { modo: 'outro', nome: 'B', documento: '111.444.777-35' }, P)).toEqual({ passo: 'vincular', titularId: 'pB' });
  });
  it('L5 o outro titular precisa de nome e de CPF/CNPJ válido (a frase diz o quê)', () => {
    expect(fraseDoTitular({ modo: 'outro', nome: '', documento: '390.533.447-05' })).toBe('Informe o nome do titular.');
    expect(fraseDoTitular({ modo: 'outro', nome: 'X', documento: '' })).toBe('Informe o CPF ou o CNPJ do titular.');
    expect(fraseDoTitular({ modo: 'outro', nome: 'X', documento: '390.533.447-04' })).toContain('dígito verificador');
    expect(fraseDoTitular({ modo: 'outro', nome: 'X', documento: '390.533.447-05' })).toBeNull();
    expect(fraseDoTitular({ modo: 'cadastro', titularId: 'pA' })).toBeNull();
  });
  it('L6 sem mudança = nada; tirar o titular = vincular nenhum; o legado fora do cadastro fica como "outro" e não muda sozinho', () => {
    const antes = titularInicial({ titular_nome: 'Fulano Antigo', titular_documento: '390.533.447-05' }, P);
    expect(antes).toEqual({ modo: 'outro', nome: 'Fulano Antigo', documento: '390.533.447-05' });
    expect(planoDoTitular(antes, antes, P)).toEqual({ passo: 'nada' });
    expect(planoDoTitular({ modo: 'cadastro', titularId: 'pA' }, { modo: 'nenhum' }, P)).toEqual({ passo: 'vincular', titularId: null });
    expect(titularInicial(null, P)).toEqual({ modo: 'nenhum' });
  });
  it('L7 o salvar da CONTA não leva titular_nome/titular_documento (a trava do banco recusava o texto solto)', () => {
    const d = dadosDoFormulario({ ...formularioDaConta(null, 'f1'), titular: 'Qualquer', titularDocumento: '52998224725' });
    expect('titular_nome' in d || 'titular_documento' in d).toBe(false);
  });
});
