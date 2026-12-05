/** SEGURANCA-02 S5 · D5b — o token do CAPTCHA chega ao Auth nos três pontos (entrar, esqueci, conferir a senha atual) e o widget reinicia. */
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { forwardRef, useEffect, useImperativeHandle } from 'react';

const reiniciar = vi.hoisted(() => vi.fn());
const entrar = vi.hoisted(() => vi.fn());
const auth = vi.hoisted(() => ({ resetPasswordForEmail: vi.fn(), signInWithPassword: vi.fn(), updateUser: vi.fn() }));
vi.mock('@/components/auth/Turnstile', () => ({
  Turnstile: forwardRef<{ reiniciar: () => void }, { onToken: (t: string | null) => void; testId?: string }>(function Falso({ onToken, testId }, ref) {
    useImperativeHandle(ref, () => ({ reiniciar }), []);
    useEffect(() => { onToken('tok-1'); }, [onToken]);
    return <div data-testid={testId} />;
  }),
}));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { auth } }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ signIn: entrar, user: { email: 'pessoa@exemplo.com.br' } }) }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import AuthPage from '@/pages/AuthPage';
import { AlterarSenhaDialog } from '@/components/AlterarSenhaDialog';
import { FRASE_CAPTCHA } from '@/lib/auth/turnstile';

beforeEach(() => { vi.clearAllMocks(); });

describe('o CAPTCHA no login', () => {
  it('C1 entrar leva o token e o widget reinicia depois da tentativa (uso único)', async () => {
    entrar.mockResolvedValue({ error: null });
    render(<AuthPage />);
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'quem@exemplo.com' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'segredo123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    await waitFor(() => expect(entrar).toHaveBeenCalledWith('quem@exemplo.com', 'segredo123', 'tok-1'));
    await waitFor(() => expect(reiniciar).toHaveBeenCalled());
  });
  it('C2 a recusa do CAPTCHA aparece na faixa da tela, nunca em silêncio', async () => {
    entrar.mockResolvedValue({ error: { message: 'captcha verification process failed' } });
    render(<AuthPage />);
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'quem@exemplo.com' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'segredo123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    await waitFor(() => expect(screen.getByTestId('entrada-mensagem').textContent).toBe(FRASE_CAPTCHA));
  });
  it('C3 o "Esqueci minha senha" leva o token (com o CAPTCHA ligado, o Auth também o exige)', async () => {
    auth.resetPasswordForEmail.mockResolvedValue({ error: null });
    render(<AuthPage />);
    fireEvent.click(screen.getByTestId('entrada-trocar-modo'));
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'quem@exemplo.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar o link' }));
    await waitFor(() => expect(auth.resetPasswordForEmail).toHaveBeenCalledWith('quem@exemplo.com',
      { redirectTo: `${window.location.origin}/definir-senha`, captchaToken: 'tok-1' }));
  });
  it('C4 o "Trocar senha" confere a atual com o token', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: null });
    auth.updateUser.mockResolvedValue({ error: null });
    render(<AlterarSenhaDialog />);
    fireEvent.click(screen.getByRole('button', { name: /Trocar senha/ }));
    fireEvent.change(screen.getByLabelText('Senha atual'), { target: { value: 'atual1234' } });
    fireEvent.change(screen.getByLabelText('Senha nova'), { target: { value: 'nova12345' } });
    fireEvent.change(screen.getByLabelText('Repita a senha nova'), { target: { value: 'nova12345' } });
    const botoes = screen.getAllByRole('button', { name: 'Trocar senha' });
    fireEvent.click(botoes[botoes.length - 1]);
    await waitFor(() => expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: 'pessoa@exemplo.com.br', password: 'atual1234', options: { captchaToken: 'tok-1' } }));
  });
});
