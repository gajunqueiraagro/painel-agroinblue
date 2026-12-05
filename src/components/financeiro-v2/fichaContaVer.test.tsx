/**
 * CADASTROS-PADRAO-01 (mock aprovado 15:42; Chat 15:48 "abas iguais nos 2 modos") — a conta existente abre em VER (ficha de banco:
 * rótulo + valor, nada de caixa de input; o que falta numa linha laranja no topo e "falta" no lugar), o Editar mostra o formulário de
 * sempre nas MESMAS abas e o Cancelar volta ao VER sem gravar. O final aparece "•••• 3146"; o CPF do titular mascarado.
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
import { faltasDaFichaDaConta, formularioDaConta, type ContaBancariaCadastro } from '@/lib/financeiro/contasBancarias';

const CONTA: ContaBancariaCadastro = {
  id: 'c1', cliente_id: 'cli', nome_conta: 'Itaú Personalite', nome_exibicao: null, codigo_conta: '01', tipo_conta: 'cc', fazenda_id: 'f1',
  ativa: true, banco: 'Itaú', agencia: '5596', numero_conta: '03722', conta_digito: '5', mes_inicio: '2024-01', saldo_inicial_oficial: 0,
  gerente_nome: 'Gerente', sem_extrato_bancario: false, titular_nome: 'Produtora A Sintética', titular_documento: '52998224725',
};
const CARTAO: ContaBancariaCadastro = {
  ...CONTA, id: 'k1', nome_conta: 'Sicredi Mastercard', codigo_conta: '31', tipo_conta: 'cartao', banco: 'Sicredi', agencia: null, numero_conta: null,
  conta_digito: null, dia_fechamento: 5, dia_vencimento: 12, cartao_final: '3146', limite_total: '80000', paga_pela_conta_id: 'cc2',
  forma_pagamento_fatura: 'debito_automatico', fim_de_semana: 'proximo_dia_util',
};
const CC_PAGA: ContaBancariaCadastro = { ...CONTA, id: 'cc2', nome_conta: 'Sicredi movimento', codigo_conta: '02' };
const BANCOS = [{ codigo_banco: '341', nome_banco: 'Itaú Unibanco', nome_curto: 'Itaú' }, { codigo_banco: '748', nome_banco: 'Sicredi', nome_curto: 'Sicredi' }];
const FAZ = [{ id: 'f1', nome: 'Administrativo' }];

function montar(conta: ContaBancariaCadastro) {
  const onSalvo = vi.fn(); const onFechar = vi.fn();
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <ContaBancariaModal aberto onFechar={onFechar} clienteId="cli" clienteNome="Cliente" conta={conta} contas={[conta, CC_PAGA]}
      bancos={BANCOS} fazendas={FAZ} onSalvo={onSalvo} />
  </QueryClientProvider>);
  return { onSalvo, onFechar };
}
const modal = () => screen.getByTestId('modal-conta-bancaria');

beforeEach(() => {
  rpc.mockReset(); avisos.length = 0;
  rpc.mockImplementation(async () => ({ data: null, error: null }));
});

describe('o que falta na ficha (lib)', () => {
  it('F1 caixa não pede nada; corrente pede banco/agência/conta/titular; cartão pede final, dias, quem paga', () => {
    expect(faltasDaFichaDaConta({ ...formularioDaConta(CONTA, 'f1'), tipo: 'caixa', banco: '' }, false)).toEqual([]);
    expect(faltasDaFichaDaConta({ ...formularioDaConta(CONTA, 'f1'), agencia: '', contaComDigito: '' }, false)).toEqual(['agencia', 'conta', 'titular']);
    expect(faltasDaFichaDaConta(formularioDaConta(CONTA, 'f1'), true)).toEqual([]);
    const k = formularioDaConta({ ...CARTAO, cartao_final: null, dia_fechamento: null, paga_pela_conta_id: null }, 'f1');
    expect(faltasDaFichaDaConta(k, true)).toEqual(['final', 'fechamento', 'pagaPela']);
  });
});

describe('a ficha VER da conta', () => {
  it('V1 o cartão abre em VER: sem campo de digitar, o final "•••• 3146", quem paga e como paga escritos, botão Editar', async () => {
    montar(CARTAO);
    expect(await within(modal()).findByTestId('ficha-conta-ver')).toBeInTheDocument();
    expect(within(modal()).queryByTestId('campo-cartao-final')).toBeNull();
    expect(within(modal()).queryAllByRole('textbox')).toHaveLength(0);
    expect(screen.getByTestId('ver-final')).toHaveTextContent('•••• 3146');
    expect(screen.getByTestId('ver-paga-pela')).toHaveTextContent('02 · Sicredi movimento');
    expect(screen.getByTestId('ver-como-paga')).toHaveTextContent('débito automático');
    expect(screen.getByTestId('ver-fecha')).toHaveTextContent('dia 05');
    expect(screen.getByTestId('editar-conta')).toBeInTheDocument();
    expect(screen.queryByTestId('salvar-conta')).toBeNull();
    expect(screen.queryByTestId('ficha-conta-falta')).toBeNull();
  });
  it('V2 o que falta: uma linha laranja no topo e "falta" no lugar do campo', async () => {
    montar({ ...CARTAO, cartao_final: null, paga_pela_conta_id: null });
    const linha = await screen.findByTestId('ficha-conta-falta');
    expect(linha).toHaveTextContent('falta: final do cartão · conta que paga a fatura');
    expect(screen.getByTestId('ver-final')).toHaveTextContent('falta');
    expect(screen.getByTestId('ver-final').querySelector('[data-falta]')).not.toBeNull();
  });
  it('V3 o CPF do titular aparece mascarado; o número inteiro não está na ficha', async () => {
    montar(CONTA);
    await waitFor(() => expect(screen.getByTestId('ver-titular-documento')).toHaveTextContent('***.982.247-**'));
    expect(modal().textContent).not.toContain('529.982.247-25');
    expect(modal().textContent).not.toContain('52998224725');
  });
  it('V4 opcional vazio não é desenhado (a chave Pix some); o que tem valor aparece', async () => {
    montar(CONTA);
    await screen.findByTestId('ficha-conta-ver');
    expect(screen.queryByTestId('ver-pix')).toBeNull();
    expect(screen.getByTestId('ver-agencia')).toHaveTextContent('5596');
  });
  it('V5 Editar mostra o formulário nas MESMAS abas; Cancelar volta ao VER, descarta e não grava', async () => {
    montar(CARTAO);
    const abasAntes = within(modal()).getAllByRole('tab').map(t => t.textContent);
    fireEvent.click(await screen.findByTestId('editar-conta'));
    expect(within(modal()).getAllByRole('tab').map(t => t.textContent)).toEqual(abasAntes);
    const campo = within(screen.getByTestId('campo-cartao-final')).getByRole('textbox');
    fireEvent.change(campo, { target: { value: '9999' } });
    fireEvent.click(screen.getByTestId('cancelar-conta'));
    expect(await screen.findByTestId('ficha-conta-ver')).toBeInTheDocument();
    expect(screen.getByTestId('ver-final')).toHaveTextContent('•••• 3146');
    expect(rpc.mock.calls.some(c => c[0] === 'fn_conta_bancaria_salvar')).toBe(false);
  });
});
