/** CONTADOR-CONTATOS-01 — as linhas do banco → a tela e o envio. Dados FICTÍCIOS. */
import { describe, expect, it } from 'vitest';
import { contatosDoBanco, contatosDoEnvio, escritorioDoBanco, foneParaLer } from './contabil';

describe('o escritório e os contatos', () => {
  it('o escritório sem CNPJ (D1) lê com "—" (null), nunca string vazia', () => {
    expect(escritorioDoBanco({ nome: 'Escritório Teste', documento: null, crc: '', email: null, fone: null, cidade: 'Cidade', uf: 'MS' }))
      .toEqual({ nome: 'Escritório Teste', documento: null, crc: null, email: null, fone: null, cidade: 'Cidade', uf: 'MS' });
    expect(escritorioDoBanco(null)).toBeNull();
  });
  it('os contatos: ativos primeiro, por nome; o inativo fica (nunca some)', () => {
    const cs = contatosDoBanco([{ id: '2', nome: 'Zé', email: null, fone: null, areas: ['folha'], ativo: true },
      { id: '1', nome: 'Ana', email: 'a@x.test', fone: '67999990000', areas: ['rebanho'], ativo: false },
      { id: '3', nome: 'Bia', email: 'b@x.test', fone: null, areas: ['fiscal', 'x'], ativo: true }]);
    expect(cs.map((c) => [c.nome, c.ativo])).toEqual([['Bia', true], ['Zé', true], ['Ana', false]]);
  });
  it('para o ENVIO: só os ativos, só as áreas que o envio conhece', () => {
    const cs = contatosDoBanco([{ id: '1', nome: 'Ana', email: 'a@x.test', areas: ['rebanho'], ativo: false },
      { id: '3', nome: 'Bia', email: 'b@x.test', areas: ['fiscal', 'marketing'], ativo: true }]);
    expect(contatosDoEnvio(cs)).toEqual([{ nome: 'Bia', email: 'b@x.test', areas: ['fiscal'] }]);
  });
  it('o telefone para ler', () => {
    expect([foneParaLer('67999990000'), foneParaLer('6733334444'), foneParaLer(null)]).toEqual(['(67) 99999-0000', '(67) 3333-4444', '—']);
  });
});
