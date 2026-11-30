/**
 * GESTAO-VISTA-01 — a lib e o componente (dados SINTÉTICOS):
 *   G1 ler: linha torta fica de fora (nunca inventada)
 *   G2 as 4 faixas contam por estado
 *   G3 o calendário agrupa por dia e tipo: "Rebanho ×2", o pior estado manda na cor; 1 só = tipo · cliente
 *   G4 faltaAte; o mês em semanas (segunda primeiro, completo)
 *   G5 consultor: a coluna Cliente e a "Mensagem aos clientes" (texto pronto, copiar; nada enviado); cliente: sem as duas
 *   G6 a leitura falha: a frase e "Tentar de novo" (nunca lista vazia calada)
 */
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const espia = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: espia.rpc, from: vi.fn() } }));
vi.mock('@/lib/datas/hojeLocal', () => ({ hojeLocal: () => '2026-11-28' }));

import { GestaoAVista, mensagemDoRebanho, semanasDoMes } from '@/components/gestao/GestaoAVista';
import { contarFaixas, eventosPorDia, faltaAte, lerItensGestao } from '@/lib/gestao/gestaoVista';

const L = (o: Record<string, unknown>) => ({ cliente_id: 'c1', tipo: 'folha', titulo: 'FGTS 11/2026', data: '2026-12-18', estado: 'prazo',
  detalhe: null, ref: 'lancamento', ref_id: 'x', fazenda_id: null, ...o });
const LINHAS = [
  L({ tipo: 'rebanho', titulo: 'Evolução do rebanho · IAGRO/MS', data: '2026-11-30', estado: 'ate5', detalhe: '3M', ref: 'rebanho_declaracao', ref_id: 'e1', fazenda_id: 'f1' }),
  L({ cliente_id: 'c2', tipo: 'rebanho', titulo: 'Evolução do rebanho · IAGRO/MS', data: '2026-11-30', estado: 'vencida', detalhe: 'BG', ref: 'rebanho_declaracao', ref_id: 'e1', fazenda_id: 'f2' }),
  L({}), L({ titulo: 'INSS 10/2026', data: '2026-11-20', estado: 'concluida', ref_id: 'y' }),
  L({ tipo: 'fiscal', titulo: 'Ciência das notas (3)', data: '2026-11-25', estado: 'vencida', ref: 'notas_ciencia', ref_id: null }),
];
const NOMES: Record<string, string> = { c1: 'Vera Exemplo', c2: 'Fazenda Teste' };
const nome = (id: string) => NOMES[id] ?? null;

describe('GESTAO-VISTA-01 — a lib', () => {
  it('G1 ler: linha torta fica de fora', () => {
    expect(lerItensGestao([...LINHAS, { tipo: 'xyz' }, null, L({ estado: 'talvez' })])).toHaveLength(5);
    expect(lerItensGestao(null)).toEqual([]);
  });
  it('G2 as 4 faixas', () => {
    expect(contarFaixas(lerItensGestao(LINHAS))).toEqual({ vencida: 2, ate5: 1, prazo: 1, concluida: 1 });
  });
  it('G3 o calendário agrupa por dia e tipo; o pior estado manda; um só = tipo · cliente', () => {
    const ev = eventosPorDia(lerItensGestao(LINHAS), (id) => nome(id)?.split(' ')[0] ?? null);
    expect(ev.get('2026-11-30')?.map((e) => [e.rotulo, e.estado])).toEqual([['Rebanho ×2', 'vencida']]);
    expect(ev.get('2026-11-25')?.map((e) => e.rotulo)).toEqual(['Fiscal · Vera']);
  });
  it('G4 faltaAte e o mês em semanas', () => {
    expect([faltaAte('2026-11-30', '2026-11-28'), faltaAte('2026-11-28', '2026-11-28'), faltaAte('2026-11-25', '2026-11-28')]).toEqual(['em 2 d', 'hoje', 'há 3 d']);
    const nov = semanasDoMes(2026, 10);
    expect(nov.length % 7).toBe(0);
    expect(nov[0].data).toBe('2026-10-26'); // segunda
    expect(nov.filter((d) => d.dentro)).toHaveLength(30);
  });
});

const monta = (escopo: 'consultor' | 'cliente') => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <div style={{ height: 600 }}><GestaoAVista escopo={escopo} clienteId={escopo === 'cliente' ? 'c1' : null} nomeDoCliente={nome} /></div>
  </QueryClientProvider>);

beforeEach(() => { espia.rpc.mockReset(); });

describe('GESTAO-VISTA-01 — o componente', () => {
  it('G5 consultor: pede todos (cliente nulo), a coluna Cliente, a mensagem com texto pronto', async () => {
    espia.rpc.mockResolvedValue({ data: LINHAS, error: null });
    monta('consultor');
    expect(await screen.findAllByTestId('gestao-evento')).not.toHaveLength(0);
    expect(espia.rpc.mock.calls[0][1].p_cliente).toBeNull();
    expect(screen.getByTestId('gestao-faixa-vencida').textContent).toContain('2');
    expect(within(screen.getAllByTestId('gestao-lista')[0]).getByText('Cliente')).toBeTruthy();
    fireEvent.click(screen.getByTestId('gestao-mensagem'));
    expect(screen.getByTestId('gestao-mensagem-texto').textContent).toContain('termina em 30/11/2026');
  });
  it('G5 cliente: pede o dele, sem a coluna Cliente e sem a mensagem', async () => {
    espia.rpc.mockResolvedValue({ data: LINHAS.filter((l) => l.cliente_id === 'c1'), error: null });
    monta('cliente');
    expect(await screen.findAllByTestId('gestao-evento')).not.toHaveLength(0);
    expect(espia.rpc.mock.calls[0][1].p_cliente).toBe('c1');
    expect(within(screen.getAllByTestId('gestao-lista')[0]).queryByText('Cliente')).toBeNull();
    expect(screen.queryByTestId('gestao-mensagem')).toBeNull();
  });
  it('G6 a leitura falha: a frase e "Tentar de novo"', async () => {
    espia.rpc.mockResolvedValue({ data: null, error: { message: 'x' } });
    monta('consultor');
    expect((await screen.findByText(/Não consegui ler os prazos agora/)).textContent).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeTruthy();
  });
  it('a mensagem: nunca diz que enviou; sem prazo, "está aberto"', () => {
    expect(mensagemDoRebanho(null)).toContain('está aberto');
    expect(mensagemDoRebanho('2026-11-30')).not.toMatch(/enviad/);
  });
});
