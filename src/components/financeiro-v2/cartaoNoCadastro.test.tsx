/**
 * CONTAS-CADASTRO-02 (D10, o que o Open Finance precisa antes de 15/12) — o cartão pede o que é de cartão: o FINAL (4 dígitos, nunca o
 * número inteiro), o limite, a conta corrente que paga a fatura, como paga e o fim de semana. O banco já tinha as colunas (menos o final,
 * lote 115730); a tela não as mostrava. O final só vai ao escritor quando muda — editar um cartão sem mexer nele não manda a chave nova.
 * (o setup do supabase é o do contaBancariaModal.test.tsx, copiado)
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const rpc = vi.hoisted(() => vi.fn());
vi.mock('@/integrations/supabase/client', () => {
  const cadeia: Record<string, unknown> = {};
  for (const k of ['select', 'eq', 'in', 'order', 'limit']) cadeia[k] = () => cadeia;
  cadeia.maybeSingle = async () => ({ data: null, error: null });
  cadeia.then = (ok: (v: unknown) => unknown) => Promise.resolve({ data: [], error: null }).then(ok);
  /* CONTA-TITULAR-LIVRE: as pessoas do cliente (2 produtores sintéticos) */
  const pessoas: Record<string, unknown> = { ...cadeia };
  for (const k of ['select', 'eq', 'in', 'order', 'limit']) pessoas[k] = () => pessoas;
  pessoas.then = (ok: (v: unknown) => unknown) => Promise.resolve({ data: [
    { id: 'pA', nome: 'Produtora A Sintética', documento: '52998224725', papel: 'produtor', ativo: true },
    { id: 'pB', nome: 'Produtor B Sintético', documento: '11144477735', papel: 'produtor', ativo: true }], error: null }).then(ok);
  return { supabase: { rpc, from: (t: string) => (t === 'fiscal_titulares' ? pessoas : cadeia) } };
});
vi.mock('@/hooks/useExtratoDaConta', () => ({
  useSaldoDocumentos: () => ({ documentos: [], loading: false, recarregar: async () => {} }),
  anexarSaldoDocumento: vi.fn(async () => ({ ok: true, erro: null })),
  cancelarSaldoDocumento: vi.fn(async () => ({ ok: true, erro: null })),
}));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));
const avisos = vi.hoisted(() => [] as string[]);
vi.mock('@/lib/financeiro/canalContasBancarias', () => ({ avisarContaBancariaMudou: (_c: string, id: string) => { avisos.push(id); } }));

import { ContaBancariaModal } from './ContaBancariaModal';
import { dadosDoFormulario, faltasDoFormulario, formularioDaConta, mudancas, type ContaBancariaCadastro } from '@/lib/financeiro/contasBancarias';

const CONTA: ContaBancariaCadastro = {
  id: 'c1', cliente_id: 'cli', nome_conta: 'Itaú Personalite', nome_exibicao: null, codigo_conta: '01', tipo_conta: 'cc', fazenda_id: 'f1',
  ativa: true, banco: 'Itaú', agencia: '5596', numero_conta: '03722', conta_digito: '5', mes_inicio: '2024-01', saldo_inicial_oficial: 0,
  gerente_nome: 'Gerente', sem_extrato_bancario: false,
};
const BANCOS = [{ codigo_banco: '341', nome_banco: 'Itaú Unibanco', nome_curto: 'Itaú' }];
const FAZ = [{ id: 'f1', nome: 'Administrativo' }];
const salvos = () => rpc.mock.calls.filter(c => c[0] === 'fn_conta_bancaria_salvar').map(c => c[1]);

function montar(conta: ContaBancariaCadastro | null, aba?: 'dados' | 'gerente' | 'saldo' | 'importacao') {
  const onSalvo = vi.fn(); const onFechar = vi.fn();
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <ContaBancariaModal aberto onFechar={onFechar} clienteId="cli" clienteNome="Cliente" conta={conta} contas={conta ? [conta, CC_PAGA, INV] : [CC_PAGA, INV]}
      bancos={BANCOS} fazendas={FAZ} abaInicial={aba} modoInicial="editar" onSalvo={onSalvo} />
  </QueryClientProvider>);
  return { onSalvo, onFechar };
}

beforeEach(() => {
  rpc.mockReset(); avisos.length = 0;
  rpc.mockImplementation(async (fn: string) => (fn === 'fn_conta_bancaria_salvar' ? { data: { id: 'c1', semente: null }, error: null } : { data: null, error: null }));
});

const CARTAO: ContaBancariaCadastro = {
  ...CONTA, id: 'k1', nome_conta: 'Sicredi Mastercard', codigo_conta: '31', tipo_conta: 'cartao', banco: 'Sicredi', agencia: null, numero_conta: null,
  conta_digito: null, dia_fechamento: 5, dia_vencimento: 12, cartao_final: null, limite_total: null, paga_pela_conta_id: null,
};
const CC_PAGA: ContaBancariaCadastro = { ...CONTA, id: 'cc2', nome_conta: 'Sicredi movimento', codigo_conta: '02' };
const INV: ContaBancariaCadastro = { ...CONTA, id: 'inv1', nome_conta: 'CDB', codigo_conta: '11', tipo_conta: 'inv' };

describe('o formulário do cartão (lib)', () => {
  it('C1 lê e manda os 5 campos do cartão; em conta corrente eles vão nulos', () => {
    const f = formularioDaConta({ ...CARTAO, cartao_final: '3146', limite_total: '80000', paga_pela_conta_id: 'cc2',
      forma_pagamento_fatura: 'debito_automatico', fim_de_semana: 'proximo_dia_util' }, 'f1');
    expect([f.cartaoFinal, f.limite, f.pagaPelaContaId, f.formaPagamentoFatura, f.fimDeSemana]).toEqual(['3146', 80000, 'cc2', 'debito_automatico', 'proximo_dia_util']);
    const d = dadosDoFormulario(f);
    expect([d.cartao_final, d.limite_total, d.paga_pela_conta_id, d.forma_pagamento_fatura, d.fim_de_semana]).toEqual(['3146', 80000, 'cc2', 'debito_automatico', 'proximo_dia_util']);
    const cc = dadosDoFormulario({ ...f, tipo: 'cc' });
    expect([cc.cartao_final, cc.limite_total, cc.paga_pela_conta_id, cc.forma_pagamento_fatura, cc.fim_de_semana]).toEqual([null, null, null, null, null]);
  });
  it('C2 editar o cartão sem mexer no final NÃO manda a chave; mudar só o limite manda só o limite', () => {
    const f0 = formularioDaConta(CARTAO, 'f1');
    expect(mudancas(f0, { ...f0, limite: 50000 })).toEqual({ limite_total: 50000 });
    expect(Object.keys(mudancas(f0, { ...f0, observacao: 'x' }))).not.toContain('cartao_final');
  });
  it('C3 o final com menos de 4 dígitos trava o Salvar com a frase; 4 dígitos passa; limite negativo trava', () => {
    const f0 = formularioDaConta(CARTAO, 'f1');
    expect(faltasDoFormulario({ ...f0, cartaoFinal: '314' }, false, { original: '31' })).toContain('o final do cartão com os 4 últimos dígitos');
    expect(faltasDoFormulario({ ...f0, cartaoFinal: '3146' }, false, { original: '31' })).toEqual([]);
    expect(faltasDoFormulario({ ...f0, limite: -1 }, false, { original: '31' })).toContain('o limite sem sinal');
  });
});

describe('o modal do cartão', () => {
  it('C4 o cartão mostra final, limite, conta que paga, como paga e fim de semana; o final só aceita 4 dígitos e vai ao escritor', async () => {
    montar(CARTAO, 'dados');
    for (const id of ['campo-cartao-final', 'campo-cartao-limite', 'campo-cartao-paga-pela', 'campo-cartao-como-paga', 'campo-cartao-fim-de-semana'])
      expect(screen.getByTestId(id)).toBeInTheDocument();
    const fin = screen.getByTestId('campo-cartao-final').querySelector('input');
    if (!fin) throw new Error('sem o campo do final');
    fireEvent.change(fin, { target: { value: '55 0212a3146' } });
    expect(fin.value).toBe('5502');
    fireEvent.change(fin, { target: { value: '3146' } });
    await waitFor(() => expect(screen.getByTestId('salvar-conta')).not.toBeDisabled());
    fireEvent.click(screen.getByTestId('salvar-conta'));
    await waitFor(() => expect(salvos().length).toBe(1));
    expect(salvos()[0]).toMatchObject({ p_conta_id: 'k1', p_dados: { cartao_final: '3146' } });
  });
  it('C5 a conta que paga a fatura oferece só conta corrente (nem investimento, nem o próprio cartão)', async () => {
    montar(CARTAO, 'dados');
    await new Promise((ok) => setTimeout(ok, 400));
    fireEvent.click(within(screen.getByTestId('campo-cartao-paga-pela')).getAllByRole('button')[0]);
    const painel = await screen.findByTestId('searchable-select-painel');
    expect(within(painel).getByText(/Sicredi movimento/)).toBeInTheDocument();
    expect(within(painel).queryByText(/CDB/)).toBeNull();
    expect(within(painel).queryByText(/Sicredi Mastercard/)).toBeNull();
  });
  it('C6 a conta corrente não mostra os campos do cartão', () => {
    montar(CONTA, 'dados');
    expect(screen.queryByTestId('campo-cartao-final')).toBeNull();
    expect(screen.queryByTestId('campo-cartao-paga-pela')).toBeNull();
  });
});
