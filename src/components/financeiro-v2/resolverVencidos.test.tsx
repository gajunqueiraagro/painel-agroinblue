/**
 * VENCIDOS-RESOLVER-01 (mock v1 aprovado 11:39). Dado SINTÉTICO.
 *   V1 a leitura da linha da função, a ordem (caso, depois o MAIOR valor) e a frase da ação de cada caso
 *   V2 a lista: separador por caso com a contagem, "mês vizinho pago", "≠ nome"; o cartão sem a função do Code 5 diz que a proposta ainda não chegou
 *   V3 Casar: a prévia e o vínculo pelo gravador da conciliação (o valor do vencido, explícito); a recusa do banco fica na prévia
 *   V4 Resolver selecionadas: "Sem pista" não seleciona; o lote casa e junta (o juntar inverte quando o par tem o documento)
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';

const banco = vi.hoisted(() => {
  const rpcs: { fn: string; a: Record<string, unknown> }[] = [];
  return { rpcs, recusaVinculo: false, recusaJuntarPrimeiro: false };
});
const LINHAS = vi.hoisted(() => [
  { lancamento_id: 'd1', caso: 'sem_pista', tipo_operacao: '2-Saídas', vencimento: '2026-09-02', competencia: '2026-09-01', descricao: 'Armazém', fornecedor: 'Semecat Sintética',
    conta_id: 'itau', conta: 'Itaú BBA', valor: 250000, status: 'previsto', mes_vizinho_pago: false, vizinho: null, par_lancamento_id: null, par_extrato_id: null,
    par_conta_id: null, par_data: null, nome_difere: false, financiamento_id: null, prova: null },
  { lancamento_id: 'd2', caso: 'sem_pista', tipo_operacao: '2-Saídas', vencimento: '2026-11-10', competencia: '2026-11-01', descricao: 'Arrendamento', fornecedor: 'MSFC Sintética',
    conta_id: null, conta: null, valor: 102532.2, status: 'previsto', mes_vizinho_pago: true, vizinho: 'Arrendamento · 10/10/2026', par_lancamento_id: null, par_extrato_id: null,
    par_conta_id: null, par_data: null, nome_difere: false, financiamento_id: null, prova: null },
  { lancamento_id: 'e1', caso: 'extrato', tipo_operacao: '2-Saídas', vencimento: '2026-11-13', competencia: '2026-11-01', descricao: 'Farelo de amendoim', fornecedor: 'Agrofeed Sintética',
    conta_id: 'bb', conta: 'Banco do Brasil', valor: 65693.25, status: 'programado', mes_vizinho_pago: false, vizinho: null, par_lancamento_id: null, par_extrato_id: 'x1',
    par_conta_id: 'bb', par_data: '2026-11-16', nome_difere: false, financiamento_id: null, prova: '16/11 · PIX ENVIADO AGROFEED' },
  { lancamento_id: 'e2', caso: 'extrato', tipo_operacao: '2-Saídas', vencimento: '2026-11-06', competencia: '2026-05-01', descricao: 'Reboque 7/7', fornecedor: 'Somak Sintética',
    conta_id: 'bb', conta: 'Banco do Brasil', valor: 12833.33, status: 'programado', mes_vizinho_pago: false, vizinho: null, par_lancamento_id: null, par_extrato_id: 'x2',
    par_conta_id: 'bb', par_data: '2026-11-06', nome_difere: true, financiamento_id: null, prova: '06/11 · BOLETO MULTIPLIKE' },
  { lancamento_id: 'a1', caso: 'duplicado', tipo_operacao: '2-Saídas', vencimento: '2026-10-16', competencia: '2026-10-01', descricao: 'Hilux', fornecedor: 'Ramires Sintética',
    conta_id: 'bb', conta: 'Banco do Brasil', valor: 497.63, status: 'programado', mes_vizinho_pago: false, vizinho: null, par_lancamento_id: 'p1', par_extrato_id: null,
    par_conta_id: 'cartao', par_data: '2026-10-16', nome_difere: false, financiamento_id: null, prova: 'Revisão Hilux 4/6 · Cartão · realizado · 16/10/2026' },
  { lancamento_id: 'c1', caso: 'cartao', tipo_operacao: '2-Saídas', vencimento: '2026-10-10', competencia: '2026-09-01', descricao: 'Cantina', fornecedor: 'Sendas Sintética',
    conta_id: 'cartao', conta: 'Cartão Sintético', valor: 4631.76, status: 'programado', mes_vizinho_pago: false, vizinho: null, par_lancamento_id: null, par_extrato_id: null,
    par_conta_id: null, par_data: null, nome_difere: false, financiamento_id: null, prova: null },
  { lancamento_id: 'b1', caso: 'pago_direto', tipo_operacao: '2-Saídas', vencimento: '2026-11-10', competencia: '2025-12-01', descricao: 'Balança', fornecedor: 'Coimma Sintética',
    conta_id: 'itau', conta: 'Itaú BBA', valor: 108000, status: 'programado', mes_vizinho_pago: false, vizinho: null, par_lancamento_id: null, par_extrato_id: null,
    par_conta_id: null, par_data: null, nome_difere: false, financiamento_id: 'f1', prova: 'PR-00.000 · Balança · pago direto pelo banco R$ 108.000,00' },
]);
vi.mock('@/integrations/supabase/client', () => {
  const construtor = (): Record<string, unknown> => {
    const b: Record<string, unknown> = {};
    for (const m of ['select', 'eq', 'in', 'order', 'limit']) b[m] = () => b;
    b.maybeSingle = () => Promise.resolve({ data: { descricao: 'Revisão Hilux 4/6', conta_bancaria_id: 'cartao', status_transacao: 'realizado', data_vencimento: '2026-10-16', numero_documento: null }, error: null });
    return b;
  };
  return {
    supabase: {
      from: () => construtor(),
      rpc: (fn: string, a: Record<string, unknown> = {}) => {
        banco.rpcs.push({ fn, a });
        if (fn === 'fn_vencidos_proposta') return Promise.resolve({ data: LINHAS, error: null });
        if (fn === 'fn_vencido_cartao_proposta') return Promise.resolve({ data: null, error: { code: '42883', message: 'function does not exist' } });
        if (fn === 'fn_vincular_extrato_lancamento') return Promise.resolve(banco.recusaVinculo
          ? { data: null, error: { code: 'P0001', message: 'sobre_aplicacao: valor excede o aberto do movimento' } } : { data: null, error: null });
        if (fn === 'fn_lancamentos_juntar') {
          const primeiro = banco.rpcs.filter((c) => c.fn === 'fn_lancamentos_juntar').length === 1;
          return Promise.resolve(banco.recusaJuntarPrimeiro && primeiro
            ? { data: null, error: { code: 'P0001', message: 'Fica o que tem o documento: inverta (o outro tem a NF).' } } : { data: { juncao_id: 'j1' }, error: null });
        }
        return Promise.resolve({ data: null, error: null });
      },
    },
  };
});
vi.mock('@/hooks/useFinanceiroV2', () => ({ notificarLancamentosMudaram: vi.fn() }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { acaoDoVencido, lerVencidos, ordenarVencidos, resolveEmLote } from '@/lib/financeiro/vencidos';
import { ResolverVencidosDialog } from './ResolverVencidosDialog';

const NOMES = new Map([['bb', 'BB Sintético'], ['cartao', 'Cartão Sintético']]);
const nome = (id: string) => NOMES.get(id);

beforeEach(() => {
  banco.rpcs.length = 0; banco.recusaVinculo = false; banco.recusaJuntarPrimeiro = false;
  Element.prototype.scrollIntoView = () => {};
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.releasePointerCapture = () => {};
});

describe('VENCIDOS-RESOLVER-01', () => {
  it('V1 leitura, ordem e a frase da ação', () => {
    const l = ordenarVencidos(lerVencidos([...LINHAS, { lancamento_id: 'x', caso: 'inventado' }, { caso: 'extrato' }]));
    expect(l.map((v) => v.id)).toEqual(['e1', 'e2', 'a1', 'c1', 'b1', 'd1', 'd2']);
    const [e1] = l;
    expect(acaoDoVencido(e1, nome)).toBe('Casar com o extrato de 16/11 · BB Sintético');
    expect(acaoDoVencido(l[2], nome)).toBe('Juntar: fica o já pago');
    expect(acaoDoVencido(l[3], nome)).toBe('Abrir · a proposta da fatura ainda não chegou');
    expect(acaoDoVencido(l[3], nome, 'Realizar com o pagamento da fatura de 10/10/2026')).toBe('Realizar com o pagamento da fatura de 10/10/2026');
    expect(acaoDoVencido(l[5], nome)).toBe('Abrir · pagar, reprogramar ou cancelar');
    expect(l.map(resolveEmLote)).toEqual([true, true, true, false, false, false, false]);
  });

  it('V2 a lista: grupos, vizinho, "≠ nome" e o cartão sem a função', async () => {
    render(<ResolverVencidosDialog clienteId="cli" aberto aoFechar={() => {}} nomeDaConta={nome} abrirLancamento={() => {}} />);
    await waitFor(() => expect(screen.getAllByTestId('vencidos-linha')).toHaveLength(7));
    expect(screen.getByTestId('vencidos-grupo-extrato').textContent).toContain('Pago no extrato · 2 ·');
    expect(screen.getByTestId('vencidos-grupo-sem_pista').textContent).toContain('1 com a parcela/mês vizinho pago');
    expect(screen.getAllByTestId('vencidos-nome-difere')).toHaveLength(1);
    const cartao = screen.getAllByTestId('vencidos-linha').find((t) => t.getAttribute('data-caso') === 'cartao');
    expect(within(cartao!).getByTestId('vencidos-acao').textContent).toBe('Abrir · a proposta da fatura ainda não chegou');
    expect(screen.getByTestId('vencidos-rodape').textContent).toContain('7 vencidos');
    /* REGRA DE CORTE: toda célula que corta tem o title COMEÇANDO pelo texto visível inteiro (a explicação vem depois) */
    const cortaveis = [...screen.getByTestId('vencidos-tabela').querySelectorAll('td.truncate')];
    expect(cortaveis.length).toBeGreaterThan(20);
    const n = (t: string | null) => (t ?? '').replace(/\s+/g, ''); // a margem do selo não é espaço no texto
    for (const td of cortaveis) expect([n(td.getAttribute('title')), n(td.textContent)]).toSatisfy(([t, x]: [string, string]) => t.startsWith(x));
  });

  it('V3 Casar: prévia e o vínculo com o valor do vencido; a recusa fica', async () => {
    banco.recusaVinculo = true;
    render(<ResolverVencidosDialog clienteId="cli" aberto aoFechar={() => {}} nomeDaConta={nome} abrirLancamento={() => {}} />);
    await waitFor(() => expect(screen.getAllByTestId('vencidos-linha')).toHaveLength(7));
    fireEvent.click(screen.getAllByTestId('vencidos-acao')[0]);
    fireEvent.click(await screen.findByTestId('vencidos-casar-confirmar'));
    await waitFor(() => expect(screen.getByTestId('vencidos-casar-recusa').textContent).toContain('sobre_aplicacao'));
    expect(banco.rpcs.find((c) => c.fn === 'fn_vincular_extrato_lancamento')?.a).toEqual({ p_extrato_id: 'x1', p_lancamento_id: 'e1', p_valor_aplicado: 65693.25 });
  });

  it('V4 o lote: só casar/juntar; o juntar inverte quando o par tem o documento', async () => {
    banco.recusaJuntarPrimeiro = true;
    render(<ResolverVencidosDialog clienteId="cli" aberto aoFechar={() => {}} nomeDaConta={nome} abrirLancamento={() => {}} />);
    await waitFor(() => expect(screen.getAllByTestId('vencidos-linha')).toHaveLength(7));
    const linhas = screen.getAllByTestId('vencidos-linha');
    const caixa = (caso: string, i = 0) => within(linhas.filter((t) => t.getAttribute('data-caso') === caso)[i]).getByRole('checkbox');
    expect(caixa('sem_pista')).toBeDisabled();
    expect(caixa('cartao')).toBeDisabled();
    fireEvent.click(caixa('extrato')); fireEvent.click(caixa('duplicado'));
    expect(screen.getByTestId('vencidos-resolver-lote').textContent).toBe('Resolver selecionadas (2)');
    fireEvent.click(screen.getByTestId('vencidos-resolver-lote'));
    fireEvent.click(await screen.findByTestId('vencidos-lote-confirmar'));
    await waitFor(() => expect(banco.rpcs.filter((c) => c.fn === 'fn_lancamentos_juntar')).toHaveLength(2));
    expect(banco.rpcs.filter((c) => c.fn === 'fn_lancamentos_juntar').map((c) => [c.a.p_fica, c.a.p_sai])).toEqual([['a1', 'p1'], ['p1', 'a1']]);
    expect(banco.rpcs.filter((c) => c.fn === 'fn_vincular_extrato_lancamento').map((c) => c.a.p_lancamento_id)).toEqual(['e1']);
  });

  it('TREM 3 (volta 00:51): a data do par na coluna DELA (dd/mm/aaaa), nunca na frase da prova; o title tem o texto visível inteiro', async () => {
    const { textoDaProva } = await import('./ResolverVencidosDialog');
    expect(textoDaProva('16/11 · PAGAMENTO DE BOLETO - SERRALHERIA')).toBe('PAGAMENTO DE BOLETO - SERRALHERIA');
    expect(textoDaProva('Arrendamento · C/C · realizado · 10/10/2026')).toBe('Arrendamento · C/C · realizado');
    expect(textoDaProva('CTR 123 · pago direto pelo banco R$ 1.000,00')).toBe('CTR 123 · pago direto pelo banco R$ 1.000,00');
    expect(textoDaProva(null)).toBeNull();
  });
});
