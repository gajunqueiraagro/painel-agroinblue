/** CONTADOR-CONTATOS-01 — o envio de arquivo (o caminho manual). Dados FICTÍCIOS. */
import { describe, expect, it } from 'vitest';
import { destinatariosDaArea, emailValido, linkDoEmail, quemRecebe, type ContatoDoEnvio } from './envioDeArquivo';

const C: ContatoDoEnvio[] = [
  { nome: 'Fulano', email: 'fulano@escritorio.test', areas: ['rebanho', 'ir'] },
  { nome: 'Beltrano', email: 'beltrano@escritorio.test', areas: ['fiscal'] },
  { nome: 'Sicrano', email: null, areas: ['folha'] },
  { nome: 'Geral', email: 'contato@escritorio.test', areas: ['geral'] },
];

describe('o envio de arquivo (Exportar ▾ › Enviar)', () => {
  it('o "Para" vem pela ÁREA da tela: Rebanho → quem tem Rebanho', () => {
    expect(destinatariosDaArea(C, 'rebanho')).toEqual([{ nome: 'Fulano', email: 'fulano@escritorio.test' }]);
  });
  it('área sem contato com e-mail → o "Geral"; sem Geral → ninguém (nunca inventa)', () => {
    expect(destinatariosDaArea(C, 'folha')).toEqual([{ nome: 'Geral', email: 'contato@escritorio.test' }]);
    expect(destinatariosDaArea(C.slice(0, 3), 'folha')).toEqual([]);
    expect(destinatariosDaArea([], 'rebanho')).toEqual([]);
  });
  it('o link do programa de e-mail: todos no Para, assunto e texto codificados (acento, quebra de linha)', () => {
    const l = linkDoEmail([{ nome: 'A', email: 'a@x.test' }, { nome: null, email: 'b@y.test' }], 'Evolução nov/2026', 'Olá.\nSegue.');
    expect(l).toBe('mailto:a@x.test,b@y.test?subject=Evolu%C3%A7%C3%A3o%20nov%2F2026&body=Ol%C3%A1.%0D%0ASegue.');
  });
  it('e-mail válido e o nome de quem recebe', () => {
    expect([emailValido('a@b.co'), emailValido('a@b'), emailValido('a b@c.d'), emailValido('a@b.c;d@e.f')]).toEqual([true, false, false, false]);
    expect(quemRecebe([{ nome: 'A', email: 'a@x.test' }])).toBe('A');
    expect(quemRecebe([{ nome: null, email: 'a@x.test' }, { nome: 'B', email: 'b@x.test' }, { nome: 'C', email: 'c@x.test' }])).toBe('a@x.test, B e mais 1');
  });
});
