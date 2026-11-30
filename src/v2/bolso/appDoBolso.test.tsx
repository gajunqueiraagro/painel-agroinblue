/**
 * MOBILE-01 · 1ª entrega — o app de bolso do dono (os hooks SIMULADOS; a regra pura está em `lib/bolso/bolso.test.ts`):
 *   A1 o Início mostra o caixa (R$ com 2 casas), a semana, os vencidos com a data mais antiga, rebanho/chuva "—" sem dado
 *   A2 a leitura que falha diz a frase e "Tentar de novo" — nunca zero
 *   A3 as abas da barra trocam a tela (Vencimentos por dia, Resumo com a rosca, Mais com as telas do perfil)
 *   A4 o V2Index só abre o bolso na Visão geral, no celular, para o dono (e nunca no "Resumo dos clientes")
 */
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const estado = vi.hoisted(() => ({
  semana: { data: null as unknown, isError: false, isLoading: false, refetch: vi.fn() },
  caixa: { data: null as unknown, isError: false, isLoading: false, refetch: vi.fn() },
}));
vi.mock('@/hooks/useBolso', async (orig) => ({
  ...(await orig<typeof import('@/hooks/useBolso')>()),
  useSemanaDoBolso: () => estado.semana,
  useVencimentosDoBolso: () => ({ isError: false, isLoading: false, refetch: vi.fn(), data: {
    linhas: [{ id: 'l1', cliente_id: 'c', data_vencimento: '2026-11-30', valor: -48750, tipo_operacao: '2-Saídas', descricao: 'Sal mineral' }],
    total: 1, conciliados: new Set(), totais: { entradas: 0, saidas: -48750, transferencias: 0, entradasSemCaixa: 0, saidasSemCaixa: 0 },
    semCaixa: { linhas: 0, total: 0 }, usoPorFornecedor: new Map(), prontoPagar: null } }),
  useResumoDoBolso: () => ({ isError: false, isLoading: false, refetch: vi.fn(), data: { mes_atual: '2026-11',
    meses: [{ am: '2026-11', previsto: false, vigente: true }], grafico: null, conciliado_ate: null, contas_sem_ancora: [], linhas: [
      { chave: 't', tipo: 'total', lado: 'saida', rotulo: 'Saídas', valores: [-612000] },
      { chave: 'n', tipo: 'grupo', lado: 'saida', rotulo: 'Nutrição', valores: [-232560], pct_mes: [38], vs_media: [94] }] } }),
}));
vi.mock('@/hooks/useCaixaDoCliente', () => ({ useCaixaDoCliente: () => estado.caixa }));
vi.mock('@/hooks/useAprovacaoV3', () => ({ useAprovacaoV3: () => ({ ligado: true, linhas: [], falhou: false }) }));
vi.mock('@/hooks/useRebanhoOficial', () => ({ useRebanhoOficial: () => ({ rawCategorias: [] }) }));
vi.mock('@/hooks/useChuvas', () => ({ useChuvas: () => ({ chuvas: [] }) }));
vi.mock('@/contexts/ClienteContext', () => ({ useCliente: () => ({ clienteAtual: { id: 'c', nome: 'Cliente', perfil: 'proprietario' }, isAdmin: false }) }));
vi.mock('@/contexts/FazendaContext', () => ({ useFazenda: () => ({ fazendaAtual: { id: 'f', nome: 'Fazenda Exemplo' }, isGlobal: false }) }));
vi.mock('@/components/financeiro-v2/aprovar/AprovarPagamentosV3', () => ({ AprovarPagamentosV3: () => <div>tela de aprovação</div> }));
vi.mock('@/lib/datas/hojeLocal', () => ({ hojeLocal: () => '2026-11-29' }));

import { AppDoBolso } from './AppDoBolso';

beforeEach(() => {
  estado.semana = { data: { pagar: { valor: 186402.9, n: 12 }, receber: { valor: 412000, n: 2 }, vencidos: { valor: 3180, n: 1, maisAntigo: '2026-11-26' } },
    isError: false, isLoading: false, refetch: vi.fn() };
  estado.caixa = { data: { total: 1284530.17, ancoradas: 2, ancoraMaisAtrasada: '2026-10-31' }, isError: false, isLoading: false, refetch: vi.fn() };
});

describe('MOBILE-01 — AppDoBolso', () => {
  it('A1 o Início', () => {
    render(<AppDoBolso onIrPara={() => {}} />);
    expect(screen.getByTestId('bolso-caixa').textContent).toMatch(/R\$\s1\.284\.530,17/);
    expect(screen.getByTestId('bolso-caixa').textContent).toContain('conciliado até 31/10/2026');
    const semana = screen.getByTestId('bolso-semana').textContent ?? '';
    expect(semana).toMatch(/12 lançamentos.*R\$\s186\.402,90/);
    expect(semana).toContain('1 lançamento · desde 26/11/2026');
    expect(screen.getByTestId('bolso-rebanho').textContent).toContain('—');
    expect(screen.getByTestId('bolso-chuva').textContent).toContain('—');
  });
  it('A2 a leitura que falha: a frase e Tentar de novo, nunca zero', () => {
    estado.semana = { data: null, isError: true, isLoading: false, refetch: vi.fn() };
    estado.caixa = { data: null, isError: true, isLoading: false, refetch: vi.fn() };
    render(<AppDoBolso onIrPara={() => {}} />);
    expect(screen.getAllByRole('button', { name: 'Tentar de novo' })).toHaveLength(2);
    expect(screen.getByTestId('bolso-caixa').textContent).not.toMatch(/R\$\s0,00/);
    fireEvent.click(screen.getAllByRole('button', { name: 'Tentar de novo' })[1]);
    expect(estado.semana.refetch).toHaveBeenCalled();
  });
  it('A3 as abas', () => {
    const ir = vi.fn();
    render(<AppDoBolso onIrPara={ir} />);
    fireEvent.click(screen.getByTestId('bolso-aba-vencimentos'));
    expect(screen.getByTestId('bolso-dia').textContent).toContain('30/11/2026');
    fireEvent.click(screen.getByTestId('bolso-aba-resumo'));
    expect(screen.getByTestId('bolso-resumo').textContent).toMatch(/R\$\s612\.000,00/);
    expect(screen.getByTestId('bolso-grupos').textContent).toContain('94% da média');
    fireEvent.click(screen.getByTestId('bolso-aba-aprovar'));
    expect(screen.getByText('tela de aprovação')).toBeTruthy();
    fireEvent.click(screen.getByTestId('bolso-aba-mais'));
    expect(screen.getByTestId('bolso-mais').textContent).toContain('Lançamentos');
  });
  it('A4 o V2Index só abre o bolso na Visão geral, no celular, para o dono, fora do Resumo dos clientes', () => {
    const v2 = readFileSync(resolve(__dirname, '../V2Index.tsx'), 'utf8');
    expect(v2).toContain("const noBolso = section === 'home' && larguraDaJanela < LARGURA_DO_BOLSO && !(isAdmin && resumoClientes) && !!clienteAtual");
    expect(v2).toContain('&& vaiProBolso(perfilAcesso, isAdmin);');
    expect(v2).toContain("if (section === 'home' && noBolso) return <AppDoBolso onIrPara={navegarPeloMenu} />;");
    expect(v2).toContain('{!noBolso && <V2MobileNav activeSection={section} onNavigate={navegarPeloMenu} />}');
  });
});
