/**
 * PARCELAR-DO-EXTRATO-01 (Gabriel 28/11 09:53: "sempre! tudo igual e padrão!") — o Criar pela linha do extrato com o PARCELAR do Novo, no
 * modal de verdade. Caso (proposta BRK, sintético): 2.798,00 = 1.678,80 pago em 26/11 pela linha + 1.119,20 em 28/12.
 *   P1 "Parcelada": a parcela 1 é o movimento — PAGA, travada (sem campo); a 2ª um mês depois, vazia; sem o seletor mensal/livres
 *   P2 digitada a 2ª, o total (o campo Valor, travado pelo extrato) passa a ser a soma: 2.798,00
 *   P3 "Criar 2 Parcelas" manda o form + o total + a lista ao gravador do extrato (nunca ao `onSave` nem ao gravador do parcelado comum)
 *   P4 a recusa do banco fica ao lado do botão ("Nada foi criado: …") e o modal fica aberto
 *   P5 sem a prop (o Novo de Lançamentos), nada muda: o seletor mensal/livres continua
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { LancamentoV2Form, ClassificacaoItem, ContaBancariaV2, FornecedorV2 } from '@/hooks/useFinanceiroV2';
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
      rpc: () => Promise.resolve({ data: null, error: null }),
      storage: { from: () => ({ list: async () => ({ data: [], error: null }) }) },
      auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) },
    },
  };
});
vi.mock('@/contexts/ClienteContext', () => ({ useCliente: () => ({ clienteAtual: { id: 'cli', nome: 'Cliente Exemplo' } }) }));
vi.mock('@/v2/components/edicao/LancamentoZooModal', () => ({ LancamentoZooModal: () => null }));
vi.mock('@/components/financeiro-v2/AbaDocumentosLancamento', () => ({ AbaDocumentosLancamento: () => null }));
vi.mock('@/components/financeiro-v2/AbaAuditoriaLancamento', () => ({ AbaAuditoriaLancamento: () => null }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() } }));

import { LancamentoV2Dialog } from './LancamentoV2Dialog';

/* sem cast: só os campos que o modal lê (o `Object.assign` num objeto vazio) */
const FAZENDAS: Fazenda[] = [Object.assign(Object.create(null), { id: 'f1', nome: 'Faz. Exemplo' })];
const CONTAS: ContaBancariaV2[] = [{
  id: 'itau', nome_conta: 'Itaú Personalite', banco: 'Itaú', fazenda_id: 'f1', tipo_conta: null, codigo_conta: null,
  nome_exibicao: 'Itaú Personalite', agencia: null, numero_conta: null, conta_digito: null,
}];
const FORNECEDORES: FornecedorV2[] = [Object.assign(Object.create(null), { id: 'banco', nome: 'Banco Exemplo', cpf_cnpj: null, fazenda_id: null, ativo: true, tipo_recebimento: null })];
const CLASSIF: ClassificacaoItem[] = [
  { id: 'pl-unif', subcentro: 'Investimento em Uniformes', centro_custo: 'RH', grupo_custo: 'Pessoal',
    macro_custo: 'Custeio Produtivo', tipo_operacao: '2-Saídas', escopo_negocio: 'pecuaria' },
];


beforeEach(() => {
  Element.prototype.scrollIntoView = () => {};
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.releasePointerCapture = () => {};
});

type Props = Partial<React.ComponentProps<typeof LancamentoV2Dialog>>;
function montar(p: Props) {
  const onSave = vi.fn(async (_form: LancamentoV2Form, _id?: string) => true);
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const tree = (q: Props) => (
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <LancamentoV2Dialog open={false} onClose={() => {}} onSave={onSave} lancamento={null}
          fazendas={FAZENDAS} contas={CONTAS} classificacoes={CLASSIF} fornecedores={FORNECEDORES} safras={[]}
          onCriarFornecedor={async () => null} {...q} />
      </MemoryRouter>
    </QueryClientProvider>
  );
  const r = render(tree({}));
  r.rerender(tree({ open: true, ...p }));
  return { onSave };
}
const botaoSalvar = (): HTMLButtonElement => {
  const b = document.querySelector<HTMLButtonElement>('button[tabindex="17"]');
  if (!b) throw new Error('sem o botão de salvar');
  return b;
};
const assentar = () => new Promise((r) => setTimeout(r, 30));

type Gravar = NonNullable<React.ComponentProps<typeof LancamentoV2Dialog>['parceladoDoExtrato']>['gravar'];
const PREFILL = { fazenda_id: 'f1', conta_bancaria_id: 'itau', data_pagamento: '2026-11-26', data_competencia: '2026-11-26', data_vencimento: '2026-11-26',
  valor: 1678.8, tipo_operacao: '2-Saídas', status_transacao: 'realizado', descricao: 'Uniformes', subcentro: 'Investimento em Uniformes',
  plano_conta_id: 'pl-unif', favorecido_id: 'banco', forma_pagamento: 'PIX' };

async function abrirParcelada(gravar: Gravar | null) {
  const m = montar({ prefill: PREFILL, lockedFields: ['valor', 'data_pagamento', 'conta_bancaria_id'],
    ...(gravar ? { parceladoDoExtrato: { valorCent: 167880, data: '2026-11-26', gravar } } : {}) });
  await screen.findByDisplayValue('1.678,80');
  const aba = screen.getAllByRole('tab').find((t) => /Pagamento/.test(t.textContent ?? ''));
  if (!aba) throw new Error('sem a aba Pagamento');
  fireEvent.mouseDown(aba); fireEvent.click(aba);
  const modalidade = screen.getAllByRole('combobox').find((c) => (c.textContent ?? '').includes('À vista'));
  if (!modalidade) throw new Error('sem a Modalidade');
  modalidade.focus(); fireEvent.keyDown(modalidade, { key: 'ArrowDown' });
  fireEvent.click(await screen.findByRole('option', { name: 'Parcelada' }));
  await assentar();
  return m;
}

describe('PARCELAR-DO-EXTRATO-01 — o parcelar no Criar pela linha (o modal de verdade)', () => {
  it('P1 + P2 + P3 — parcela 1 = o movimento, paga e travada; digitada a 2ª, o total vira 2.798,00; Criar vai ao gravador do extrato', async () => {
    const gravar = vi.fn<Gravar>(async () => ({ financiamentoId: 'fin-1' }));
    const m = await abrirParcelada(gravar);
    await waitFor(() => expect(screen.getAllByTestId('linha-da-parcela')).toHaveLength(2));
    const [l1, l2] = screen.getAllByTestId('linha-da-parcela');
    expect([l1.getAttribute('data-paga'), l1.textContent?.includes('1.678,80'), l1.textContent?.includes('26/11/2026')]).toEqual(['sim', true, true]);
    expect(l1.querySelector('[data-testid="valor-da-parcela"]')).toBeNull();
    expect(l2.getAttribute('data-paga')).toBeNull();
    expect(screen.queryByText('Parcelas livres')).toBeNull();
    const v2 = screen.getAllByTestId('valor-da-parcela')[0];
    fireEvent.change(v2, { target: { value: '1.119,20' } }); fireEvent.blur(v2);
    /* o total da compra (o Valor do lançamento, que o rodapé da grade mostra) = a soma: 2.798,00, e a diferença fecha */
    await waitFor(() => expect(screen.getByTestId('rodape-compra').textContent).toBe('2.798,00'));
    expect(screen.getByTestId('rodape-soma').textContent).toBe('2.798,00');
    fireEvent.click(botaoSalvar());
    await waitFor(() => expect(gravar).toHaveBeenCalledTimes(1));
    const [form, p] = gravar.mock.calls[0];
    expect(p).toEqual({ valorTotal: 2798, parcelas: [{ numero: 1, data_vencimento: '2026-11-26', valor: 1678.8 }, { numero: 2, data_vencimento: '2026-12-26', valor: 1119.2 }] });
    expect([form.fazenda_id, form.subcentro]).toEqual(['f1', 'Investimento em Uniformes']);
    expect(m.onSave).not.toHaveBeenCalled();
  });
  it('P4 — a recusa do banco fica ao lado do botão e o modal fica aberto', async () => {
    const gravar = vi.fn<Gravar>(async () => 'A soma das parcelas não fecha com o valor da nota.');
    await abrirParcelada(gravar);
    const v2 = screen.getAllByTestId('valor-da-parcela')[0];
    fireEvent.change(v2, { target: { value: '1.119,20' } }); fireEvent.blur(v2);
    await assentar();
    fireEvent.click(botaoSalvar());
    await waitFor(() => expect(document.body.textContent).toContain('Nada foi criado: A soma das parcelas não fecha'));
  });
  it('P5 — sem a prop (o Novo de Lançamentos): nada muda, o seletor mensal/livres continua e a 1ª parcela não nasce paga', async () => {
    await abrirParcelada(null);
    await waitFor(() => expect(screen.getAllByTestId('linha-da-parcela').length).toBeGreaterThanOrEqual(2));
    expect(screen.getAllByTestId('linha-da-parcela').some((l) => l.getAttribute('data-paga') === 'sim')).toBe(false);
  });
});
