/** SUGESTAO-CNPJ-FAZENDA-01 — a origem do subcentro na tela: a frase do banco vai como veio; só o "último · data" local diz de quem é. */
import { describe, it, expect } from 'vitest';
import { origemDoSubcentro } from './proporLancamento';

describe('origemDoSubcentro', () => {
  it('a frase do banco vai inteira, SEM o "deste fornecedor" fixo (em "nesta fazenda" ele mentia)', () => {
    expect(origemDoSubcentro('21× nesta fazenda')).toBe('21× nesta fazenda');
    expect(origemDoSubcentro('NCM 2710 · 5× no cliente')).toBe('NCM 2710 · 5× no cliente');
    expect(origemDoSubcentro('último deste fornecedor')).toBe('último deste fornecedor');
  });
  it('o "último · data" que nasce na tela (sem sugestão do banco) diz de quem é; vazio = vazio', () => {
    expect(origemDoSubcentro('último · 25/11/26')).toBe('último deste fornecedor · 25/11/26');
    expect(origemDoSubcentro(undefined)).toBe('');
  });
});
