/**
 * OF-TERMO-01 — a página do titular (sem login). A borda é FALSA; dados SINTÉTICOS.
 *   P1 abre o texto do doc preenchido (o CPF mascarado NÃO vira negrito), as contas e os campos; "Li e concordo" só com nome e CPF válido
 *   P2 CPF inválido = frase embaixo; concordar manda token + nome + CPF; a recusa do banco aparece; aceito = a tela de obrigado
 *   P3 link assinado / vencido / inválido = a frase, sem formulário
 */
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

const borda = vi.hoisted(() => vi.fn());
vi.mock('@/lib/openfinance/bordaDoTermo', () => ({ bordaDoTermo: borda, FRASE_SEM_CONEXAO: 'x' }));
import { TermoOpenFinancePage } from './TermoOpenFinancePage';

const TOK = 'b'.repeat(48);
const TEXTO = '# Termo de Autorização\n\n**Cliente:** Rita Sintética, CPF/CNPJ \\*\\*\\*.982.247-\\*\\*.\n\n| Banco | Agência | Conta |\n|---|---|---|\n| 341 | 0471 | 1234-6 |';
const aberto = { ok: true, frase: '', corpo: { ok: true, situacao: 'aberto', texto: TEXTO, assinante_nome: 'Rita Sintética', pj: false, empresa: null, contas: 1 } };

beforeEach(() => { borda.mockReset(); });

describe('OF-TERMO-01 — a página do titular', () => {
  it('P1 o texto do doc, as contas e os campos; o botão espera nome e CPF', async () => {
    borda.mockResolvedValueOnce(aberto);
    render(<TermoOpenFinancePage token={TOK} />);
    await screen.findByTestId('termo-texto');
    expect(borda).toHaveBeenCalledWith({ acao: 'abrir', token: TOK });
    expect(screen.getByTestId('termo-texto').textContent).toContain('Rita Sintética, CPF/CNPJ ***.982.247-**.');
    expect(screen.getByTestId('termo-contas').textContent).toContain('0471');
    expect(screen.getByTestId('termo-concordo')).toBeDisabled();
  });
  it('P2 CPF inválido = frase; concordar manda token+nome+CPF; recusa aparece; aceito = obrigado', async () => {
    borda.mockResolvedValueOnce(aberto);
    render(<TermoOpenFinancePage token={TOK} />);
    await screen.findByTestId('termo-texto');
    fireEvent.change(screen.getByTestId('termo-nome'), { target: { value: 'Rita Sintética' } });
    const cpf = screen.getByTestId('termo-cpf');
    fireEvent.change(cpf, { target: { value: '52998224724' } }); fireEvent.blur(cpf);
    expect(screen.getByTestId('termo-frase-cpf').textContent).toBe('Este CPF não é válido: confira os números.');
    expect(screen.getByTestId('termo-concordo')).toBeDisabled();
    fireEvent.change(cpf, { target: { value: '52998224725' } });
    expect(cpf).toHaveProperty('value', '529.982.247-25');
    borda.mockResolvedValueOnce({ ok: false, frase: 'O CPF não confere com o cadastro.', corpo: {} });
    fireEvent.click(screen.getByTestId('termo-concordo'));
    await waitFor(() => expect(screen.getByTestId('termo-recusa').textContent).toBe('O CPF não confere com o cadastro.'));
    expect(borda).toHaveBeenLastCalledWith({ acao: 'assinar', token: TOK, nome: 'Rita Sintética', cpf: '529.982.247-25' });
    borda.mockResolvedValueOnce({ ok: true, frase: 'Termo assinado.', corpo: { ok: true, nome_confere: true, pdf: true } });
    fireEvent.click(screen.getByTestId('termo-concordo'));
    await screen.findByTestId('termo-assinado');
    expect(screen.queryByTestId('termo-nome-diferente')).toBeNull();
  });
  it('P3 assinado / vencido / inválido = só a frase', async () => {
    borda.mockResolvedValueOnce({ ok: true, frase: '', corpo: { ok: true, situacao: 'vencido', texto: TEXTO } });
    const v = render(<TermoOpenFinancePage token={TOK} />);
    expect((await screen.findByTestId('termo-fechado')).textContent).toBe('Este link venceu (vale 7 dias). Peça um novo à AGROinBLUE.');
    expect(screen.queryByTestId('termo-nome')).toBeNull();
    v.unmount();
    borda.mockResolvedValueOnce({ ok: false, frase: 'Link inválido.', corpo: {} });
    render(<TermoOpenFinancePage token={TOK} />);
    expect((await screen.findByTestId('termo-fechado')).textContent).toBe('Link inválido.');
  });
});
