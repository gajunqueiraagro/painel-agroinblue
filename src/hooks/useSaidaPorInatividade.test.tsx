/**
 * SEGURANCA-02 S2 — o hook com RELÓGIO FALSO (CHECKS do briefing): aviso aos 28 min; saída aos 30 (com a faixa guardada); "Continuar"
 * reinicia; atividade em OUTRA aba (o localStorage) reinicia; mexer o mouse durante o aviso NÃO reinicia; teto de 12 h sai mesmo com
 * uso; quem só tem campo fica com 2 h. Usuário e datas inventados.
 */
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@supabase/supabase-js';

const signOut = vi.fn(async (..._a: unknown[]) => ({ error: null }));
let perfis: { perfil: string }[] = [{ perfil: 'financeiro' }];
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: { signOut: (...a: unknown[]) => signOut(...a) },
    from: () => ({ select: () => ({ eq: () => ({ eq: () => Promise.resolve({ data: perfis }) }) }) }),
  },
}));

import { CHAVE_SAIDA, CHAVE_ULTIMA_ATIVIDADE, lerSaidaRecente, marcarAtividadeAgora, useSaidaPorInatividade } from './useSaidaPorInatividade';
import { MINUTO } from '@/lib/auth/regraDaSessao';

const T0 = Date.UTC(2026, 11, 2, 8, 0, 0);
const sessao = (loginEm: number): Session => ({
  access_token: 'x', refresh_token: 'y', expires_in: 3600, token_type: 'bearer',
  user: { id: '00000000-0000-4000-8000-000000000001', aud: 'authenticated', app_metadata: {}, user_metadata: {},
    created_at: new Date(T0).toISOString(), last_sign_in_at: new Date(loginEm).toISOString() },
});
const avancar = async (ms: number) => { await act(async () => { vi.advanceTimersByTime(ms); }); };

/* o localStorage do jsdom não existe sob o Node desta máquina: um em memória, como nos outros testes (piqueteBarra) */
const memoria = (): Storage => {
  const m = new Map<string, string>();
  return {
    get length() { return m.size; },
    clear: () => m.clear(),
    getItem: (k: string) => m.get(k) ?? null,
    key: (i: number) => [...m.keys()][i] ?? null,
    removeItem: (k: string) => { m.delete(k); },
    setItem: (k: string, v: string) => { m.set(k, String(v)); },
  };
};

beforeEach(() => {
  vi.stubGlobal('localStorage', memoria());
  vi.useFakeTimers();
  vi.setSystemTime(T0);
  localStorage.clear();
  signOut.mockClear();
  perfis = [{ perfil: 'financeiro' }];
  marcarAtividadeAgora(T0);
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('SEGURANCA-02 S2 · useSaidaPorInatividade', () => {
  it('aviso aos 28 min; saída aos 30 por inatividade, com a faixa guardada para o Entrar', async () => {
    const { result } = renderHook(() => useSaidaPorInatividade(sessao(T0)));
    await avancar(28 * MINUTO - 1000);
    expect(result.current.avisoRestanteMs).toBeNull();
    await avancar(1000);
    expect(result.current.avisoRestanteMs).toBe(2 * MINUTO);
    await avancar(2 * MINUTO);
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(lerSaidaRecente()).toEqual({ motivo: 'inatividade', inatividadeMs: 30 * MINUTO });
  });

  it('"Continuar" reinicia a contagem', async () => {
    const { result } = renderHook(() => useSaidaPorInatividade(sessao(T0)));
    await avancar(29 * MINUTO);
    expect(result.current.avisoRestanteMs).not.toBeNull();
    act(() => { result.current.continuar(); });
    expect(result.current.avisoRestanteMs).toBeNull();
    await avancar(20 * MINUTO);
    expect(result.current.avisoRestanteMs).toBeNull();
    expect(signOut).not.toHaveBeenCalled();
  });

  it('atividade em OUTRA aba (o localStorage) mantém esta viva', async () => {
    const { result } = renderHook(() => useSaidaPorInatividade(sessao(T0)));
    await avancar(25 * MINUTO);
    localStorage.setItem(CHAVE_ULTIMA_ATIVIDADE, String(Date.now()));   // a outra aba gravou
    await avancar(25 * MINUTO);
    expect(result.current.avisoRestanteMs).toBeNull();
    expect(signOut).not.toHaveBeenCalled();
  });

  it('mexer o mouse nesta aba renova; durante o aviso, NÃO renova (só o Continuar)', async () => {
    const { result } = renderHook(() => useSaidaPorInatividade(sessao(T0)));
    await avancar(20 * MINUTO);
    act(() => { window.dispatchEvent(new Event('mousemove')); });
    await avancar(20 * MINUTO);
    expect(result.current.avisoRestanteMs).toBeNull();
    await avancar(9 * MINUTO);
    expect(result.current.avisoRestanteMs).not.toBeNull();
    act(() => { window.dispatchEvent(new Event('mousemove')); });
    await avancar(2 * MINUTO);
    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it('o teto de 12 h desde o login sai mesmo com uso contínuo', async () => {
    renderHook(() => useSaidaPorInatividade(sessao(T0)));
    for (let i = 0; i < 12 * 4; i++) {
      await avancar(15 * MINUTO - 1000);
      act(() => { window.dispatchEvent(new Event('keydown')); });
      await avancar(1000);
    }
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem(CHAVE_SAIDA)).toContain('"teto"');
  });

  it('quem só tem campo fica com 2 h', async () => {
    perfis = [{ perfil: 'campo' }];
    const { result } = renderHook(() => useSaidaPorInatividade(sessao(T0)));
    await act(async () => { await Promise.resolve(); });
    await avancar(60 * MINUTO);
    expect(result.current.avisoRestanteMs).toBeNull();
    expect(signOut).not.toHaveBeenCalled();
    await avancar(58 * MINUTO);
    expect(result.current.avisoRestanteMs).not.toBeNull();
  });

  it('"Sair agora" sai sem faixa; sem sessão, nada roda', async () => {
    const { result } = renderHook(() => useSaidaPorInatividade(sessao(T0)));
    act(() => { result.current.sairAgora(); });
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(lerSaidaRecente()).toBeNull();
    signOut.mockClear();
    renderHook(() => useSaidaPorInatividade(null));
    await avancar(13 * 60 * MINUTO);
    expect(signOut).not.toHaveBeenCalled();   // o 1º já saiu (não sai 2×); o sem sessão nunca chama
  });
});
