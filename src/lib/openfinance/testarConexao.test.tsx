/**
 * OF-OAUTH-01 · "Testar conexão" (Gabriel 19:27). Dado SINTÉTICO.
 *   T1 o resultado da borda em 1 linha: 400/401 = Conectado (IP liberado) verde · 403 = Bloqueado vermelho · o resto = Sem resposta cinza
 *   T2 o botão chama a sonda com { modo: "conectividade" }, mostra o rótulo e a data/hora; a frase no title; nunca o corpo
 */
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

const invocar = vi.hoisted(() => vi.fn());
vi.mock('@/integrations/supabase/client', () => ({ supabase: { functions: { invoke: (...a: unknown[]) => invocar(...a) } } }));

import { resultadoDoTeste } from './testarConexao';
import { TestarConexaoSaida } from '@/components/financeiro-v2/TestarConexaoSaida';

describe('Testar conexão', () => {
  it('T1 cada resposta da borda vira o estado certo', () => {
    expect(resultadoDoTeste({ ok: true, resultado: 'provedor_401', frase: 'f' })).toMatchObject({ estado: 'conectado', rotulo: 'Conectado (IP liberado)' });
    expect(resultadoDoTeste({ ok: true, resultado: 'provedor_400', frase: 'f' }).estado).toBe('conectado');
    expect(resultadoDoTeste({ ok: false, resultado: 'provedor_403', frase: 'f' })).toMatchObject({ estado: 'bloqueado', rotulo: 'Bloqueado (IP não liberado)' });
    for (const r of ['tempo', 'tls', 'conexao', 'so_admin', 'provedor_500']) expect(resultadoDoTeste({ ok: false, resultado: r, frase: 'f' }).estado).toBe('sem_resposta');
    expect(resultadoDoTeste({ ok: false, resultado: 'provedor_401' }).estado).toBe('sem_resposta');
    expect(resultadoDoTeste(null)).toMatchObject({ estado: 'sem_resposta', rotulo: 'Sem resposta' });
  });

  it('T2 o botão: a sonda no modo conectividade, o rótulo, a data/hora e a frase no title', async () => {
    invocar.mockResolvedValue({ data: { ok: true, resultado: 'provedor_401', frase: 'A TecnoSpeed respondeu a partir do IP fixo.', corpo: 'NUNCA' }, error: null });
    render(<TestarConexaoSaida />);
    expect(screen.getByTestId('of-testar-conexao-resultado').textContent).toBe('—');
    fireEvent.click(screen.getByTestId('of-testar-conexao-botao'));
    await waitFor(() => expect(screen.getByTestId('of-testar-conexao-resultado').textContent).toBe('● Conectado (IP liberado)'));
    expect(invocar).toHaveBeenCalledWith('openfinance-saida-sonda', { body: { modo: 'conectividade' } });
    expect(screen.getByTestId('of-testar-conexao-resultado').getAttribute('title')).toBe('A TecnoSpeed respondeu a partir do IP fixo.');
    expect(screen.getByTestId('of-testar-conexao-quando').textContent).toMatch(/^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/);
    expect(screen.getByTestId('of-testar-conexao').textContent).not.toContain('NUNCA');
  });
});
