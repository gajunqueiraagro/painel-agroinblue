/**
 * LANC-DUPLICATA-01 (mock v1, item 1) — no Editar lançamento, a MESMA compra em outra conta (a regra do banco, `fn_lancamento_duplicatas_previa`):
 * o aviso fica no rodapé (uma linha âmbar, a frase do mock), "Juntar…" abre o par lado a lado com a prévia e "É outro" grava a marca e some.
 * Dados SINTÉTICOS; o molde do `agendarSemAprovacaoNoModal.test.tsx`.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { LancamentoV2, LancamentoV2Form, ClassificacaoItem, ContaBancariaV2, FornecedorV2, Safra } from '@/hooks/useFinanceiroV2';
import type { Fazenda } from '@/contexts/FazendaContext';

const banco = vi.hoisted(() => {
  const rpcs: { fn: string; a: Record<string, unknown> }[] = [];
  return { bpoLigado: false, par: true, rpcs };
});
const PAR_SINTETICO = vi.hoisted(() => ({ par_id: 'l-cartao', descricao: 'Verificar NF', valor: -672.75, conta_id: 'cartao', status: 'realizado',
  vencimento: '2026-12-05', numero_documento: null, tem_documento: false, conciliado: false, fornecedor: 'Fornecedor Sintético' }));
vi.mock('@/integrations/supabase/client', () => {
  const construtor = (tabela: string): Record<string, unknown> => {
    const b: Record<string, unknown> = {};
    for (const m of ['select', 'eq', 'neq', 'in', 'is', 'not', 'gte', 'lte', 'gt', 'lt', 'order', 'limit', 'range', 'ilike', 'or', 'match', 'contains']) b[m] = () => b;
    const dados = () => (tabela === 'financeiro_bpo_config' ? (banco.bpoLigado ? [{ ativo: true }] : []) : []);
    b.maybeSingle = () => Promise.resolve({ data: null, error: null });
    b.single = () => Promise.resolve({ data: null, error: null });
    b.then = (ok: (x: { data: unknown[]; error: null; count: number }) => unknown) => Promise.resolve({ data: dados(), error: null, count: 0 }).then(ok);
    return b;
  };
  return {
    supabase: {
      from: (t: string) => construtor(t),
      rpc: (fn: string, a: Record<string, unknown> = {}) => {
        banco.rpcs.push({ fn, a });
        return Promise.resolve({ error: null, data: fn === 'fn_lancamento_duplicatas_previa' ? (banco.par ? [PAR_SINTETICO] : [])
          : fn === 'fn_lancamentos_juntar' ? (a.p_simular ? { antes: { conta_id: 'bb', status: 'programado' }, depois: { conta_id: 'cartao', status: 'realizado' }, vinculos: 0, sai_motivo: 'juntado' } : { juncao_id: 'j1' })
          : null });
      },
      storage: { from: () => ({ list: async () => ({ data: [], error: null }) }) },
      auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) },
    },
  };
});
vi.mock('@/contexts/ClienteContext', () => ({ useCliente: () => ({ clienteAtual: { id: 'cli', nome: 'Cliente Sintético' } }) }));
vi.mock('@/v2/components/edicao/LancamentoZooModal', () => ({ LancamentoZooModal: () => null }));
vi.mock('@/components/financeiro-v2/AbaDocumentosLancamento', () => ({ AbaDocumentosLancamento: () => null }));
vi.mock('@/components/financeiro-v2/AbaAuditoriaLancamento', () => ({ AbaAuditoriaLancamento: () => null }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() } }));

import { LancamentoV2Dialog } from './LancamentoV2Dialog';

const FAZENDAS: Fazenda[] = [{ id: 'f1', nome: 'Fazenda Sintética', owner_id: 'u1', cliente_id: 'cli' }];
const CONTAS: ContaBancariaV2[] = [{ id: 'bb', nome_conta: 'BB', banco: 'BB', fazenda_id: 'f1', tipo_conta: null, codigo_conta: null,
  nome_exibicao: 'BB', agencia: null, numero_conta: null, conta_digito: null },
  { id: 'cartao', nome_conta: 'Cartão Sintético 3114', banco: 'BB', fazenda_id: 'f1', tipo_conta: null, codigo_conta: null,
  nome_exibicao: 'Cartão Sintético 3114', agencia: null, numero_conta: null, conta_digito: null }];
const FORNECEDORES: FornecedorV2[] = [{ id: 'fo', nome: 'Fornecedor Sintético', cpf_cnpj: null, fazenda_id: null, ativo: true, tipo_recebimento: null,
  pix_tipo_chave: null, pix_chave: null, banco: null, agencia: null, conta: null, tipo_conta: null, cpf_cnpj_pagamento: null, nome_favorecido: null, observacao_pagamento: null }];
const CLASSIF: ClassificacaoItem[] = [{ id: 'pl', subcentro: 'Vacinas', centro_custo: 'Sanidade', grupo_custo: 'Custo Variável Pecuária',
  macro_custo: 'Custeio Produção', tipo_operacao: '2-Saídas', escopo_negocio: 'pecuaria' }];
const SAFRAS: Safra[] = [];
const PROG: LancamentoV2 = { id: 'l-prog', cliente_id: 'cli', fazenda_id: 'f1', conta_bancaria_id: 'bb', conta_destino_id: null,
  data_competencia: '2026-12-01', data_vencimento: '2026-12-05', data_pagamento: null, ano_mes: '2026-12', valor: 672.75, sinal: -1,
  tipo_operacao: '2-Saídas', status_transacao: 'programado', descricao: 'Vacina sintética', macro_custo: 'Custeio Produção',
  grupo_custo: 'Custo Variável Pecuária', centro_custo: 'Sanidade', subcentro: 'Vacinas', escopo_negocio: 'pecuaria',
  observacao: null, numero_documento: null, tipo_documento: null, favorecido_id: 'fo', forma_pagamento: 'PIX', dados_pagamento: null,
  origem_lancamento: 'manual', recorrencia_id: null, plano_conta_id: 'pl', safra_id: null, cultura: null, fase: null,
  cancelado: false, editado_manual: false, documento: null, historico: null, lote_importacao_id: null, conciliado_em: null, created_by: null,
  created_at: '2026-12-01T00:00:00Z', updated_at: '2026-12-01T00:00:00Z', movimentacao_rebanho_id: null };

beforeEach(() => {
  Element.prototype.scrollIntoView = () => {};
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.releasePointerCapture = () => {};
  banco.rpcs.length = 0;
  banco.par = true;
});

function montar() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={qc}><MemoryRouter>
      <LancamentoV2Dialog open onClose={() => {}} onSave={async () => true} lancamento={PROG} defaultFazendaId=""
        fazendas={FAZENDAS} contas={CONTAS} classificacoes={CLASSIF} fornecedores={FORNECEDORES} safras={SAFRAS}
        onCriarFornecedor={async () => null} />
    </MemoryRouter></QueryClientProvider>);
}

describe('LANC-DUPLICATA-01 — o aviso no rodapé do Editar', () => {
  it('o par do banco: a frase no rodapé; "Juntar…" abre o par com a prévia', async () => {
    montar();
    const frase = await screen.findByTestId('duplicata-frase', {}, { timeout: 3000 });
    expect(frase.textContent?.replace(/\u00a0/g, ' ')).toBe('⚠ Já existe: Verificar NF · R$ 672,75 · Cartão Sintético 3114 · realizado · 05/12/2026 · sem documento');
    const pergunta = banco.rpcs.find((c) => c.fn === 'fn_lancamento_duplicatas_previa');
    expect(pergunta?.a).toMatchObject({ p_cliente: 'cli', p_excluir: 'l-prog', p_favorecido: 'fo', p_valor: 672.75, p_data: '2026-12-05', p_conta: 'bb' });
    fireEvent.click(screen.getByTestId('duplicata-juntar'));
    await waitFor(() => expect(screen.getByTestId('juntar-conta').textContent).toContain('Cartão Sintético 3114'));
    expect(banco.rpcs.filter((c) => c.fn === 'fn_lancamentos_juntar').map((c) => [c.a.p_fica, c.a.p_sai, c.a.p_simular])).toEqual([['l-prog', 'l-cartao', true]]);
  });
  it('"É outro": grava a marca do par e o aviso some', async () => {
    montar();
    fireEvent.click(await screen.findByTestId('duplicata-outro', {}, { timeout: 3000 }));
    expect(screen.queryByTestId('duplicata-frase')).toBeNull();
    expect(banco.rpcs.filter((c) => c.fn === 'fn_lancamentos_nao_e_o_mesmo').map((c) => [c.a.p_a, c.a.p_b, c.a.p_simular])).toEqual([['l-prog', 'l-cartao', false]]);
  });
  it('sem par no banco: nenhum aviso', async () => {
    banco.par = false;
    montar();
    await screen.findByDisplayValue('Vacina sintética');
    await new Promise((r) => setTimeout(r, 600));
    expect(banco.rpcs.some((c) => c.fn === 'fn_lancamento_duplicatas_previa')).toBe(true);
    expect(screen.queryByTestId('duplicata-frase')).toBeNull();
  });
});
