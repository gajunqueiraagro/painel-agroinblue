/** Chat 29/11 11:09 — o autopreencher do navegador não entra nos campos da casa (o filtro Produto do NJ abria com um e-mail). */
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { Input, autoCompleteDoCampo } from './input';
import { textoDeFiltroDoOperador } from '@/lib/financeiro/filtrosListaV2';

describe('autopreencher', () => {
  it('A1 senha sem pedido ou com "off" = new-password; texto = off + name próprio; quem pede (a tela de entrar) manda', () => {
    expect(autoCompleteDoCampo('password', undefined)).toBe('new-password');
    expect(autoCompleteDoCampo('password', 'off')).toBe('new-password');
    expect(autoCompleteDoCampo('password', 'current-password')).toBe('current-password');
    expect(autoCompleteDoCampo('text', undefined)).toBe('off');
    expect(autoCompleteDoCampo(undefined, 'email')).toBe('email');
    const { container } = render(<><Input placeholder="Buscar..." /><Input type="password" autoComplete="off" /></>);
    const [texto, senha] = Array.from(container.querySelectorAll('input'));
    expect(texto.getAttribute('autocomplete')).toBe('off');
    expect(texto.getAttribute('name')).toMatch(/^campo/);
    expect(senha.getAttribute('autocomplete')).toBe('new-password');
  });
  it('A2 a memória da lista não restaura um e-mail num filtro de texto (o resto volta igual)', () => {
    expect(textoDeFiltroDoOperador('eurico_x@terra.com.br')).toBe('');
    expect(textoDeFiltroDoOperador('ração')).toBe('ração');
    expect(textoDeFiltroDoOperador('')).toBe('');
    expect(textoDeFiltroDoOperador(undefined)).toBe('');
  });
});
