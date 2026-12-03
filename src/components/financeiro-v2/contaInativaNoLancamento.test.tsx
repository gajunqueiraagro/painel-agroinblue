/**
 * CONTA-INATIVA-NO-LANCAMENTO-01 (Gabriel 15:13, NJ › 'Troca Interruptor e Limpeza Motobomba' · Basmotors · 05/09/2025 · R$ 118,00 · Realizado, conta
 * 'Sicredi Pecuária' INATIVADA: o Editar mostrava o UUID na Conta origem, '—' no Resumo e o Salvar dava "Conta de origem inválida"). Dados no formato do caso.
 *   I1 o gatilho mostra o NOME da conta gravada + o selo 'inativa' (nunca o id); o Resumo diz '… · inativa'
 *   I2 o Salvar aceita a conta inativa GRAVADA (o passado continua valendo) — nada de toast de conta inválida
 *   I3 a inativa NÃO é opção (lançamento novo não a escolhe)
 *   I4 o seletor da casa: valor fora das opções sem nome = '—', nunca o valor cru
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { LancamentoV2, LancamentoV2Form, ClassificacaoItem, ContaBancariaV2, FornecedorV2, Safra } from '@/hooks/useFinanceiroV2';
import type { Fazenda } from '@/contexts/FazendaContext';

vi.mock('@/integrations/supabase/client', () => {
  const vazio = (): Record<string, unknown> => {
    const b: Record<string, unknown> = {};
    for (const m of ['select', 'eq', 'neq', 'in', 'is', 'not', 'gte', 'lte', 'gt', 'lt', 'order', 'limit', 'range', 'ilike', 'or', 'match', 'contains']) b[m] = () => b;
    b.maybeSingle = () => Promise.resolve({ data: null, error: null });
    b.single = () => Promise.resolve({ data: null, error: null });
    b.then = (ok: (x: { data: unknown[]; error: null; count: number }) => unknown) =>
      Promise.resolve({ data: [], error: null, count: 0 }).then(ok);
    return b;
  };
  return {
    supabase: {
      from: () => vazio(),
      /* P138 — a safra da competência é do BANCO: `_fn_safra_da_competencia` responde pelas datas (o mesmo calendário das safras daqui) */
      rpc: (nome: string, a: { p_escopo?: string; p_data?: string } = {}) => Promise.resolve({ error: null,
        data: nome !== '_fn_safra_da_competencia' || !a.p_data ? null
          : a.p_escopo === 'agricultura' ? (a.p_data >= '2026-07-01' ? '5c9e3439-0000-0000-0000-000000000000' : '55d99920-add0-4091-b1a7-0b0ce3faaedb')
          : a.p_escopo === 'pecuaria' && a.p_data >= '2026-07-01' ? 'p2627' : null }),
      storage: { from: () => ({ list: async () => ({ data: [], error: null }) }) },
      auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) },
    },
  };
});
vi.mock('@/contexts/ClienteContext', () => ({ useCliente: () => ({ clienteAtual: { id: 'nj', nome: 'NJ Pecuária' } }) }));
vi.mock('@/v2/components/edicao/LancamentoZooModal', () => ({ LancamentoZooModal: () => null }));
vi.mock('@/components/financeiro-v2/AbaDocumentosLancamento', () => ({ AbaDocumentosLancamento: () => null }));
vi.mock('@/components/financeiro-v2/AbaAuditoriaLancamento', () => ({ AbaAuditoriaLancamento: () => null }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() } }));

import { LancamentoV2Dialog } from './LancamentoV2Dialog';
import { SearchableSelect } from '@/components/ui/searchable-select';

const ID_INATIVA = 'b86a4669-5b50-4d33-9a0f-c54b63d37f37';
const FAZENDAS = [{ id: 'f-exp', nome: 'Faz. Sto. Expedito' }] as Fazenda[];
const conta = (id: string, nome: string, ativa: boolean): ContaBancariaV2 => ({ id, nome_conta: nome, banco: null, fazenda_id: 'f-exp', tipo_conta: null, codigo_conta: null,
  nome_exibicao: nome, agencia: null, numero_conta: null, conta_digito: null, ativa });
const CONTAS = [conta('bb', 'Banco do Brasil', true)];
const INATIVAS = [conta(ID_INATIVA, 'Sicredi Pecuária', false)];
const FORNECEDORES = [{ id: 'bas', nome: 'Basmotors', cpf_cnpj: null, fazenda_id: null, ativo: true, tipo_recebimento: null }] as FornecedorV2[];
const CLASSIF: ClassificacaoItem[] = [{ id: 'pl-man', subcentro: 'Manutenção de Bombas', centro_custo: 'Manutenção', grupo_custo: 'Custo Fixo',
  macro_custo: 'Custeio Produção', tipo_operacao: '2-Saídas', escopo_negocio: 'pecuaria' }];
const SAFRAS: Safra[] = [];
const LANC = { id: 'l-int', cliente_id: 'nj', fazenda_id: 'f-exp', conta_bancaria_id: ID_INATIVA, conta_destino_id: null,
  data_competencia: '2025-09-05', data_vencimento: '2025-09-05', data_pagamento: '2025-09-05', ano_mes: '2025-09', valor: 118, sinal: -1,
  tipo_operacao: '2-Saídas', status_transacao: 'realizado', descricao: 'Troca Interruptor e Limpeza Motobomba', macro_custo: 'Custeio Produção',
  grupo_custo: 'Custo Fixo', centro_custo: 'Manutenção', subcentro: 'Manutenção de Bombas', escopo_negocio: 'pecuaria',
  observacao: null, numero_documento: null, tipo_documento: null, favorecido_id: 'bas', forma_pagamento: 'PIX', dados_pagamento: null,
  origem_lancamento: 'manual', plano_conta_id: 'pl-man', safra_id: null, cultura: null, fase: null, cancelado: false, editado_manual: false } as LancamentoV2;

beforeEach(() => {
  Element.prototype.scrollIntoView = () => {};
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.releasePointerCapture = () => {};
});
function montar(comInativas = true) {
  const onSave = vi.fn(async (_form: LancamentoV2Form, _id?: string) => true);
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={qc}><MemoryRouter>
    <LancamentoV2Dialog open onClose={() => {}} onSave={onSave} lancamento={LANC} defaultFazendaId=""
      fazendas={FAZENDAS} contas={CONTAS} contasInativas={comInativas ? INATIVAS : undefined} classificacoes={CLASSIF} fornecedores={FORNECEDORES} safras={SAFRAS}
      onCriarFornecedor={async () => null} />
  </MemoryRouter></QueryClientProvider>);
  return onSave;
}
const botaoSalvar = () => document.querySelector('button[tabindex="17"]') as HTMLButtonElement;

describe('CONTA-INATIVA-NO-LANCAMENTO-01', () => {
  it('I1 + I2 o nome com o selo, o Resumo e o Salvar aceita a conta gravada', async () => {
    const onSave = montar();
    const campo = await screen.findByDisplayValue('Troca Interruptor e Limpeza Motobomba');
    expect(document.body.textContent).not.toContain(ID_INATIVA);
    const selo = screen.getAllByTestId('selo-fora-das-opcoes')[0];
    expect(selo.textContent).toBe('inativa');
    expect(selo.parentElement?.textContent).toContain('Sicredi Pecuária');
    expect(document.body.textContent).toContain('Sicredi Pecuária · inativa');
    fireEvent.change(campo, { target: { value: 'Troca Interruptor e Limpeza da Motobomba' } });
    await waitFor(() => expect(botaoSalvar().disabled).toBe(false));
    fireEvent.click(botaoSalvar());
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    expect(onSave.mock.calls[0][0].conta_bancaria_id).toBe(ID_INATIVA);
    expect(vi.mocked(toast.error).mock.calls.flat().join(' ')).not.toContain('Conta de origem inválida');
  });
  it('I3 a inativa não é opção', async () => {
    montar();
    await screen.findByDisplayValue('Troca Interruptor e Limpeza Motobomba');
    expect(screen.queryAllByRole('option', { name: /Sicredi Pecuária/ })).toHaveLength(0);
  });
  it('I4 o seletor da casa nunca mostra o valor cru', () => {
    render(<SearchableSelect value={ID_INATIVA} onValueChange={() => {}} options={[{ value: 'bb', label: 'Banco do Brasil' }]} allValue="__none__" allLabel="Nenhuma" />);
    expect(document.body.textContent).not.toContain(ID_INATIVA);
    expect(document.body.textContent).toContain('—');
  });
});
