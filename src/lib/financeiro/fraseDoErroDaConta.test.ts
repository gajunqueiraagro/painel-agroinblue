/** CONTA-INATIVAR-PERM-01 — o cadastro da conta nunca mostra erro técnico; a frase de negócio do banco passa como veio. */
import { describe, expect, it, vi } from 'vitest';
import { FRASE_ERRO_DA_CONTA, fraseDoErroDaConta } from './fraseDoErroDaConta';

describe('a frase do erro do cadastro da conta', () => {
  it('E1 o erro técnico de permissão (o caso de 05/12) vira a frase pronta; o técnico vai ao console', () => {
    const c = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(fraseDoErroDaConta({ code: '42501', message: 'permission denied for function _fn_conta_inativar_conferencia' })).toBe(FRASE_ERRO_DA_CONTA);
    expect(c).toHaveBeenCalled();
    expect(fraseDoErroDaConta({ code: '', message: 'TypeError: Failed to fetch' })).toBe(FRASE_ERRO_DA_CONTA);
    expect(fraseDoErroDaConta(null)).toBe(FRASE_ERRO_DA_CONTA);
    c.mockRestore();
  });
  it('E2 a recusa de negócio do banco (22023) aparece como veio: diz o que impede', () => {
    const m = 'A conta tem 12 lançamento(s) a partir de 01/09/2026 (3 em aberto, 9 realizado(s)): mova-os antes de inativar. Nada foi gravado.';
    expect(fraseDoErroDaConta({ code: '22023', message: m })).toBe(m);
    expect(fraseDoErroDaConta({ code: '42501', message: 'Sem acesso a esta conta.' })).toBe('Sem acesso a esta conta.');
  });
  it('E3 código de frase mas texto técnico (coluna, relação, violates…) também não passa', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(fraseDoErroDaConta({ code: '23514', message: 'new row for relation "x" violates check constraint "y"' })).toBe(FRASE_ERRO_DA_CONTA);
  });
});
