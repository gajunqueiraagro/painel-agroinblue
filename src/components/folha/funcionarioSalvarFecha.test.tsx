/**
 * FOLHA-CADASTRO-FECHAR-01 (Gabriel 02/12 13:40) — o fluxo REAL com as APIs da bancada (`scripts/ui-cortes/dados/folha.ts`, SINTÉTICO):
 *   S1 editar → "Salvar cadastro" → o modal FECHA e a lista (que ficou por baixo, na mesma linha) mostra o dado novo (relida)
 *   S2 o banco recusa → o modal FICA aberto com a frase no rodapé
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent, cleanup } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';

vi.mock('@/integrations/supabase/client', () => import('../../../scripts/ui-cortes/mocks/supabase'));
vi.mock('@/contexts/ClienteContext', () => import('../../../scripts/ui-cortes/mocks/cliente'));
vi.mock('@/contexts/AuthContext', () => import('../../../scripts/ui-cortes/mocks/auth'));
vi.mock('@/contexts/FazendaContext', () => import('../../../scripts/ui-cortes/mocks/fazenda'));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() } }));

import { FolhaTela } from './FolhaTela';
import { FolhaApiProvider } from '@/hooks/useFolha';
import { FichaCadastroApiProvider } from '@/hooks/useFichaCadastro';
import { apiDaFolha, FAZENDAS_DA_FOLHA, fichaCadastroDaFolha } from '../../../scripts/ui-cortes/dados/folha';

const g = globalThis as unknown as { __fazendaBancada?: unknown };
g.__fazendaBancada = { fazendas: FAZENDAS_DA_FOLHA, fazendaAtual: null, isGlobal: true, fazendaId: '__global__' };

const NOVO = 'Nome Trocado Inventado';
async function montar(recusa: string | null) {
  const api = apiDaFolha('vera');
  const lida = await api.lista('');
  if (!lida.ok) throw new Error('sem lista');
  const alvo = lida.dados.funcionarios.find(f => f.situacao !== 'desligado');
  if (!alvo) throw new Error('sem funcionário ativo');
  const gravar = api.gravarFuncionario.bind(api);
  /* a bancada finge gravar; aqui o gravar de verdade muda o nome na memória (é o que o `reler` da lista tem de trazer) */
  api.gravarFuncionario = async (cli, pedido, simular) => {
    if (recusa) return { ok: false, erro: recusa };
    if (!simular && typeof pedido.nome === 'string') alvo.nome = pedido.nome;
    return gravar(cli, pedido, simular);
  };
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<MemoryRouter><QueryClientProvider client={qc}><FolhaApiProvider api={api}><FichaCadastroApiProvider api={fichaCadastroDaFolha()}>
    <FolhaTela entrada={{ aba: 'funcionarios', funcionarioId: alvo.id }} />
  </FichaCadastroApiProvider></FolhaApiProvider></QueryClientProvider></MemoryRouter>);
  fireEvent.click(await screen.findByTestId('folha-ficha-editar'));
  const nome = await screen.findByTestId('funcionario-nome');
  await waitFor(() => expect((nome as HTMLInputElement).value).not.toBe(''));
  fireEvent.change(nome, { target: { value: NOVO } });
  fireEvent.click(screen.getByTestId('funcionario-salvar'));
}
afterEach(() => cleanup());

describe('FOLHA-CADASTRO-FECHAR-01 · Salvar cadastro fecha e volta à lista', () => {
  it('S1 salvou: o modal fecha e a linha da lista vem relida com o nome novo', async () => {
    await montar(null);
    await waitFor(() => expect(screen.queryByTestId('funcionario-dialog')).toBeNull());
    await waitFor(() => expect(screen.getAllByTestId('folha-nome').some(n => n.textContent === NOVO)).toBe(true));
  });

  it('S2 o banco recusou: o modal fica aberto com a frase no rodapé', async () => {
    await montar('CPF já usado por outro funcionário.');
    await waitFor(() => expect(screen.getByTestId('funcionario-rodape').textContent).toBe('CPF já usado por outro funcionário.'));
    expect(screen.getByTestId('funcionario-dialog')).toBeTruthy();
  });
});
