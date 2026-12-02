/**
 * MAPA-SUBSTITUI-01 (mock v1) — "+ Novo / Substitui a partir de <mês>" e "Encerrar em lote a partir de…". Dado SINTÉTICO; o banco é simulado.
 *   S1 o quadro mês × antes/depois (lib): antes do mês os antigos ("último mês" no anterior), do mês em diante o novo; mês anterior/seguinte
 *   S2 Substitui: a prévia é o gravador com simular e os antigos escolhidos; motivo obrigatório; grava com p_simular false
 *   S3 a recusa do banco (mês fechado) fica no diálogo e trava o Gravar
 *   E1 Encerrar em lote: reserva/APP/benfeitorias desmarcadas; "último mês" 11/2026 = p_mes 2026-12; motivo obrigatório
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

const rpc = vi.fn();
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: (...a: unknown[]) => rpc(...a) } }));
vi.mock('@/lib/datas/hojeLocal', () => ({ hojeLocal: () => '2026-12-01' }));

import { SubstituirDialog } from './SubstituirDialog';
import { EncerrarEmLoteDialog } from './EncerrarEmLoteDialog';
import { linhasDoQuadro, mesAnterior, mesSeguinte } from '@/lib/mapa/substituir';

const PASTOS = [
  { id: 'r01', nome: 'R01', ativo: true, tipo_uso: 'eucalipto', areaHa: 113.5 },
  { id: 'r02', nome: 'R02', ativo: true, tipo_uso: 'eucalipto', areaHa: 118.9 },
  { id: 'res', nome: 'Reserva', ativo: true, tipo_uso: 'reserva', areaHa: 169.8 },
];

describe('substituir e encerrar em lote', () => {
  beforeEach(() => { rpc.mockReset(); });
  it('S1 o quadro', () => {
    const l = linhasDoQuadro([{ ano_mes: '2026-10', antes_ha: 232.4, depois_ha: 232.4 }, { ano_mes: '2026-11', antes_ha: 232.4, depois_ha: 232.4 },
      { ano_mes: '2026-12', antes_ha: 232.4, depois_ha: '799.84' }], { mes: '2026-12', nomeNovo: 'Eucalipto', nAntigos: 2 });
    expect(l.map(x => x.texto)).toEqual(['2 antigos', '2 antigos (último mês)', 'Eucalipto (novo)']);
    expect(l[2].depoisHa).toBe(799.84);
    expect(linhasDoQuadro(null, { mes: '2026-12', nomeNovo: 'X', nAntigos: 0 })).toEqual([]);
    expect([mesAnterior('2027-01'), mesSeguinte('2026-12'), mesSeguinte('2026-09')]).toEqual(['2026-12', '2027-01', '2026-10']);
  });
  it('S2 Substitui: prévia com os escolhidos, motivo obrigatório, grava', async () => {
    rpc.mockImplementation((_n: string, a: { p_simular: boolean }) => Promise.resolve(a.p_simular
      ? { data: { encerra_em: '2026-11', meses: [{ ano_mes: '2026-12', antes_ha: 232.4, depois_ha: 799.84 }] }, error: null }
      : { data: { ok: true, pasto_id: 'novo' }, error: null }));
    const aoGravou = vi.fn();
    render(<SubstituirDialog modo="substitui" geo={{ id: 'g1', nome: 'Eucalipto', areaHa: 799.84 }} pastos={PASTOS} aoFechar={() => {}} aoGravou={aoGravou} />);
    // o uso nasce do nome ("Eucalipto" → eucalipto)
    fireEvent.click(screen.getByTestId('substituir-antigo-r01'));
    fireEvent.click(screen.getByTestId('substituir-antigo-r02'));
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('fn_mapa_substituir', expect.objectContaining({
      p_geometria: 'g1', p_antigos: ['r01', 'r02'], p_mes: '2026-12', p_simular: true, p_campos: { nome: 'Eucalipto', tipo_uso: 'eucalipto' } })));
    expect(await screen.findByTestId('substituir-quadro')).toBeTruthy();
    expect(screen.getByTestId('substituir-gravar')).toBeDisabled(); // falta o motivo
    fireEvent.change(screen.getByTestId('substituir-motivo'), { target: { value: 'fazenda refeita' } });
    fireEvent.click(screen.getByTestId('substituir-gravar'));
    await waitFor(() => expect(rpc).toHaveBeenLastCalledWith('fn_mapa_substituir', expect.objectContaining({ p_simular: false, p_motivo: 'fazenda refeita' })));
    await waitFor(() => expect(aoGravou).toHaveBeenCalled());
  });
  it('S3 a recusa do banco fica no diálogo', async () => {
    rpc.mockResolvedValue({ data: null, error: { code: 'P0001', message: 'Não dá a partir de 10/2026: o pasto está fechado em 10/2026 (R01). Escolha um mês aberto.' } });
    render(<SubstituirDialog modo="novo" geo={{ id: 'g1', nome: 'Eucalipto', areaHa: 799.84 }} pastos={PASTOS} aoFechar={() => {}} aoGravou={() => {}} />);
    expect((await screen.findByTestId('substituir-recusa')).textContent).toContain('fechado em 10/2026');
    expect(screen.getByTestId('substituir-gravar')).toBeDisabled();
  });
  it('E1 Encerrar em lote', async () => {
    rpc.mockResolvedValue({ data: { ok: true }, error: null });
    const aoGravou = vi.fn();
    render(<EncerrarEmLoteDialog pastos={PASTOS} aoFechar={() => {}} aoGravou={aoGravou} />);
    expect(screen.getByTestId('encerrar-lote-res').getAttribute('data-state')).toBe('unchecked');
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('fn_pastos_encerrar_lote', expect.objectContaining({ p_pastos: ['r01', 'r02'], p_mes: '2026-12', p_simular: true })));
    await waitFor(() => expect(screen.getByTestId('encerrar-lote-gravar').textContent).toBe('Encerrar 2'));
    expect(screen.getByTestId('encerrar-lote-gravar')).toBeDisabled(); // falta o motivo
    fireEvent.change(screen.getByTestId('encerrar-lote-motivo'), { target: { value: 'substituídos pelo redesenho' } });
    fireEvent.click(screen.getByTestId('encerrar-lote-gravar'));
    await waitFor(() => expect(rpc).toHaveBeenLastCalledWith('fn_pastos_encerrar_lote', expect.objectContaining({ p_simular: false, p_motivo: 'substituídos pelo redesenho' })));
    await waitFor(() => expect(aoGravou).toHaveBeenCalled());
  });
});
