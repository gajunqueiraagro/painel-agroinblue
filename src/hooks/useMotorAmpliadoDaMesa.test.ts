/**
 * CONC-EXATA-CASAR-NAO-APAGA (Gabriel 02/12 10:48, Conferência BB nov/2026: casou UMA exata e TODAS as outras sumiram) — o fluxo real com
 * a mesa acima do teto (só busca pelo gesto): buscar → casar 1 → casar outra → desfazer 1 → trocar de mês. Dado sintético.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';

const chamadas = vi.hoisted(() => ({ lotes: [] as string[][] }));
vi.mock('@/lib/conciliacao/motorAmpliado', () => ({
  motorAmpliadoDoMes: async (_c: string, ids: readonly string[], aoAvancar?: (id: string, r: unknown) => void) => {
    chamadas.lotes.push([...ids]);
    for (const id of ids) aoAvancar?.(id, { ok: true, candidatos: [{ id: `l-${id}`, exata: !id.endsWith('x'), indisponivel: false, origem: 'lancamento' }] });
    return new Map();
  },
}));
import { useMotorAmpliadoDaMesa, mudancaDaMesa, MOTOR_DA_MESA_AO_ABRIR_ATE } from './useMotorAmpliadoDaMesa';

/* 70 sem par (acima do teto de 60): 48 com exata e 22 sem ("x" no fim) */
const MES = [...Array.from({ length: 48 }, (_, i) => `e${i}`), ...Array.from({ length: 22 }, (_, i) => `s${i}x`)];
const exatas = (m: ReadonlyMap<string, { ok: boolean; candidatos?: { exata?: boolean }[] }>) =>
  [...m.values()].filter((r) => r.ok && r.candidatos?.some((c) => c.exata)).length;

beforeEach(() => { chamadas.lotes = []; });

describe('CONC-EXATA-CASAR-NAO-APAGA · casar uma exata não apaga as outras', () => {
  it('buscar 48 → casar 1 = 47 → casar outra = 46 → desfazer 1 = 47 (busca SÓ a que voltou) → outro mês zera', async () => {
    expect(MES.length).toBeGreaterThan(MOTOR_DA_MESA_AO_ABRIR_ATE);
    const { result, rerender } = renderHook(({ ids }) => useMotorAmpliadoDaMesa('cli', ids, true), { initialProps: { ids: MES } });
    expect([result.current.buscou, result.current.porLinha.size]).toEqual([false, 0]);   // acima do teto: só pelo gesto
    await act(async () => { await result.current.buscar(); });
    expect([exatas(result.current.porLinha), result.current.porLinha.size, result.current.total]).toEqual([48, 70, 70]);

    rerender({ ids: MES.filter((id) => id !== 'e0') });                                   // casou e0
    expect([exatas(result.current.porLinha), result.current.buscou, result.current.total]).toEqual([47, true, 69]);
    rerender({ ids: MES.filter((id) => id !== 'e0' && id !== 'e1') });                    // casou e1
    expect(exatas(result.current.porLinha)).toBe(46);
    rerender({ ids: [] });                                                                 // a releitura do mês passa por vazio
    rerender({ ids: MES.filter((id) => id !== 'e1') });                                   // desfez e0
    await waitFor(() => expect(exatas(result.current.porLinha)).toBe(47));
    expect(chamadas.lotes).toEqual([[...MES].sort(), ['e0']]);                                        // nada de refazer a busca inteira

    rerender({ ids: ['dez1', 'dez2'] });                                                   // outro mês (nenhum id em comum): mesa nova
    await waitFor(() => expect(result.current.porLinha.size).toBe(2));                     // ≤ 60 busca sozinha
    expect(chamadas.lotes.at(-1)).toEqual(['dez1', 'dez2']);
  });

  it('mudancaDaMesa: vazio = nada; algum id em comum = mesma mesa (busca só os novos); nenhum em comum ou não buscado = nova', () => {
    const ja = new Set(['a', 'b', 'c']);
    expect(mudancaDaMesa([], ja, true)).toEqual({ tipo: 'nada' });
    expect(mudancaDaMesa(['a', 'b'], ja, true)).toEqual({ tipo: 'mesma', buscarSo: [] });
    expect(mudancaDaMesa(['a', 'b', 'd'], ja, true)).toEqual({ tipo: 'mesma', buscarSo: ['d'] });
    expect(mudancaDaMesa(['x', 'y'], ja, true)).toEqual({ tipo: 'nova' });
    expect(mudancaDaMesa(['a'], ja, false)).toEqual({ tipo: 'nova' });
  });
});
