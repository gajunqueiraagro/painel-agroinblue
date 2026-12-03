/** VALOR-TERRA-01 — a leitura da `fn_terra_da_fazenda` e a aba "Valor da terra": a prévia vem ANTES de gravar (valores INVENTADOS). */
import { describe, expect, it, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
import { matriculaMudou, terraDoBanco, vigente } from '@/lib/fazendas/valorDaTerra';
import { AbaValorDaTerra } from './AbaValorDaTerra';
import { fraseDoErro } from '@/hooks/useTerraDaFazenda';

const RESPOSTA = {
  ok: true, matricula_ha: 1056.2, valorizacao_anual_pct: 6, valorizacao_definida_em: '2026-02-20', ano_atual: 2026,
  avaliacoes: [
    { id: 'a2', data: '2026-02-20', valor_ha: 24000, area_ha: 1000, valor_total: 24000000, base: 'terra_formada', fonte_tipo: 'estimativa_consultor', fonte: null, observacao: null },
    { id: 'a1', data: '2022-06-15', valor_ha: 18000, area_ha: 1000, valor_total: 18000000, base: 'terra_formada', fonte_tipo: 'laudo', fonte: 'Laudo Exemplo', observacao: 'obs' },
    { id: '', data: '2020-01-01', valor_ha: 1, base: 'terra_nua' }, { id: 'x', data: '2020-01-01', valor_ha: 1, base: 'bem' },
  ],
  anos: [{ ano: 2025, tipo: 'historico', valor_ha: 18000, valor_total: 18000000 }, { ano: 2026, tipo: 'historico', valor_ha: 24000, valor_total: 24000000 },
    { ano: 2027, tipo: 'projecao', valor_ha: 25440, valor_total: 26869728 }, { ano: 2028, tipo: 'chute', valor_ha: 1 }],
};
afterEach(() => cleanup());

describe('VALOR-TERRA-01 · a leitura', () => {
  it('linha sem id/base de terra e ano de tipo desconhecido ficam de fora; o vigente é o mais novo; a matrícula mudou desde ele', () => {
    const t = terraDoBanco(RESPOSTA);
    if (!t) throw new Error('sem terra');
    expect(t.avaliacoes.map(a => a.id)).toEqual(['a2', 'a1']);
    expect(t.anos.map(a => a.ano)).toEqual([2025, 2026, 2027]);
    expect(vigente(t)?.id).toBe('a2');
    expect(matriculaMudou(t)).toBe(56.2);
    expect(terraDoBanco({ ok: false })).toBeNull();
    expect(terraDoBanco({ ok: true, avaliacoes: [] })).toBeNull();
  });
});

describe('VALOR-TERRA-01 · a aba', () => {
  it('Nova avaliação: "Ver prévia" pede simular = true e mostra a conta do banco; só "Gravar" pede simular = false', async () => {
    const terra = terraDoBanco(RESPOSTA);
    const avaliar = vi.fn(async (_a: unknown, simular: boolean) => ({ ok: true, erro: null, valorHa: 25000, areaHa: 1056.2, valorTotal: 26405000,
      criaTerra: false, base: 'terra_formada', simular }));
    render(<AbaValorDaTerra terra={terra} carregando={false} erro={null} avaliar={avaliar} definirPct={vi.fn()} />);
    expect(screen.getByTestId('terra-aviso').textContent).toMatch(/A matrícula mudou \+56,20 ha/);
    fireEvent.click(screen.getByTestId('terra-nova'));
    fireEvent.click(screen.getByTestId('terra-form-previa-btn'));
    await waitFor(() => expect(screen.getByTestId('terra-form-previa').textContent).toMatch(/R\$ 25\.000,00\/ha × 1\.056,20 ha da matrícula = R\$ 26\.405\.000,00/));
    expect(avaliar).toHaveBeenCalledTimes(1);
    expect(avaliar.mock.calls[0][1]).toBe(true);
    fireEvent.click(screen.getByTestId('terra-form-gravar'));
    await waitFor(() => expect(avaliar).toHaveBeenCalledTimes(2));
    expect(avaliar.mock.calls[1][1]).toBe(false);
    await waitFor(() => expect(screen.queryByTestId('terra-form-nova')).toBeNull());
  });

  it('a recusa do banco fica na frase da prévia e não grava', async () => {
    const avaliar = vi.fn(async () => ({ ok: false, erro: 'Diga a base da avaliação: terra nua (VTN do ITR) ou terra formada (laudo).', valorHa: null, areaHa: null,
      valorTotal: null, criaTerra: false, base: null }));
    render(<AbaValorDaTerra terra={terraDoBanco(RESPOSTA)} carregando={false} erro={null} avaliar={avaliar} definirPct={vi.fn()} />);
    fireEvent.click(screen.getByTestId('terra-nova'));
    fireEvent.click(screen.getByTestId('terra-form-previa-btn'));
    await waitFor(() => expect(screen.getByTestId('terra-form-previa').textContent).toMatch(/^Diga a base/));
    expect(screen.queryByTestId('terra-form-gravar')).toBeNull();
  });
});

describe('VALOR-TERRA-01 · a frase do erro (BUG 03/12 Pureza)', () => {
  it('nunca a frase genérica: P0001 inteira; sem acesso; o resto diz a ação e o código', () => {
    expect(fraseDoErro({ code: 'P0001', message: 'Diga a base.' })).toBe('Diga a base.');
    expect(fraseDoErro({ code: '42501', message: 'x' })).toBe('Sem acesso a esta fazenda.');
    expect(fraseDoErro({ code: '22007', message: 'invalid input syntax for type date' }, 'prévia'))
      .toBe('O banco recusou a prévia (código 22007). Nada foi gravado — avise o suporte com este código.');
    expect(fraseDoErro(null)).not.toMatch(/Não consegui gravar/);
  });
});
