/**
 * CONC-CRIAR-PERDE-DADOS-01 item 2 (Gabriel 08/11 10:57) — O CICLO do "Criar lançamento pela diferença": abrir o "Casar com o banco" sem
 * levados (diferença = o extrato inteiro), criar, salvar e voltar com o lançamento novo LEVADO, a diferença 0 e o Conciliar pronto —
 * mesmo com o dono se repintando (a estação relê o mês depois que o lançamento grava e refaz o objeto do extrato, igual).
 * O diálogo do lançamento e o banco são falsos aqui (sintéticos); a RPC da simulação responde pelos itens que recebe.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';

interface PropsDoModal {
  onSave: (f: { valor: number; descricao?: string }) => Promise<boolean | string>;
  onClose: () => void;
  prefill?: { valor?: number };
  ocultarParcelamento?: boolean;
}

const M = vi.hoisted(() => {
  const m: { props: PropsDoModal | null; rpc: ReturnType<typeof vi.fn>; criarComId: ReturnType<typeof vi.fn> } =
    { props: null, rpc: vi.fn(), criarComId: vi.fn() };
  return m;
});

vi.mock('sonner', () => ({ toast: { success: () => {}, error: () => {} } }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: (...a: unknown[]) => M.rpc(...a) } }));
vi.mock('@tanstack/react-query', () => ({ useQuery: () => ({ data: { fazenda_id: 'faz-da-conta' } }) }));
vi.mock('@/contexts/FazendaContext', () => ({ useFazenda: () => ({ fazendas: [] }) }));
vi.mock('@/hooks/useFinanceiroV2', () => ({
  useFinanceiroV2: () => ({
    contasBancarias: [{ id: 'conta-extrato', nome_conta: 'Banco Exemplo' }], fornecedores: [], classificacoes: [], safras: [],
    loadContas: async () => {}, loadFornecedores: async () => {}, loadClassificacoes: async () => {}, loadSafras: async () => {},
    criarFornecedor: async () => null, criarLancamentoComId: (...a: unknown[]) => M.criarComId(...a),
  }),
  notificarLancamentosMudaram: () => {},
}));
vi.mock('@/contexts/ClienteContext', () => ({ useCliente: () => ({ clienteAtual: { id: 'cli-1' } }) }));
vi.mock('@/components/financeiro-v2/LancamentoV2Dialog', () => ({
  LancamentoV2Dialog: (p: PropsDoModal) => { M.props = p; return null; },
}));
vi.mock('@/components/financeiro-v2/EspelhoConciliacaoTab', () => ({ MOTIVO_CASAR_LABEL: {} }));

import { CasarComBancoModal } from './CasarComBancoModal';

/* o extrato do caso (sintético): uma saída de R$ 10.500,00 sem par */
const extratoNovo = () => ({ extrato_id: 'ext-10500', data: '2026-10-08', historico: 'PIX ENVIADO MECANICA EXEMPLO', valor: -10500 });

beforeEach(() => {
  M.props = null;
  M.criarComId.mockReset().mockResolvedValue('lanc-novo');
  /* a simulação: soma os itens que recebe (o que a `fn_espelho_casar` faz) */
  M.rpc.mockReset().mockImplementation(async (nome: string, args: { p_itens?: { valor: number }[] }) => {
    if (nome !== 'fn_espelho_casar') return { data: null, error: null };
    const soma = (args.p_itens ?? []).reduce((s, i) => s + i.valor, 0);
    return Math.abs(soma - 10500) < 0.005
      ? { data: { ok: true, no_extrato: -10500, soma: -10500 }, error: null }
      : { data: { ok: false, motivo: 'soma_nao_bate', no_extrato: -10500, soma: -soma, diferenca: 10500 - soma }, error: null };
  });
});

/* o dono que se repinta: cada `repintar()` passa um extrato NOVO e IGUAL e `iniciais` novo e vazio (a releitura) */
function montar() {
  const el = () => (
    <CasarComBancoModal open onClose={() => {}} extrato={extratoNovo()} iniciais={[]} contaBancariaId="conta-extrato" onConciliado={() => {}} />
  );
  const r = render(el());
  return () => r.rerender(el());
}

describe('o ciclo do "Criar lançamento pela diferença"', () => {
  /* PARCELAR-NO-CASAR (Gabriel 30/11 08:54, "ainda sem opção de parcelar!"): com NADA levado o que falta é a linha INTEIRA — o botão abre o
     Criar da LINHA (cria E casa numa transação, com a Modalidade/Parcelar) e o Casar fecha conciliado */
  it('nada levado: o botão abre o Criar da LINHA (Parcelar à vista), grava pela fn_criar_lancamento_de_extrato e o Casar fecha conciliado', async () => {
    const onClose = vi.fn(); const onConciliado = vi.fn();
    render(<CasarComBancoModal open onClose={onClose} extrato={extratoNovo()} iniciais={[]} contaBancariaId="conta-extrato" onConciliado={onConciliado} />);
    await waitFor(() => expect(screen.getByText('Criar lançamento pela diferença').closest('button')?.disabled).toBe(false));
    fireEvent.click(screen.getByText('Criar lançamento pela diferença'));
    await waitFor(() => expect(M.props).not.toBeNull());
    expect(M.props?.ocultarParcelamento).toBe(false);
    M.rpc.mockImplementation(async (nome: string) => (nome === 'fn_criar_lancamento_de_extrato' ? { data: 'lanc-novo', error: null } : { data: null, error: null }));
    await act(async () => { await M.props?.onSave({ valor: 10500, descricao: 'Peças da mecânica' }); });
    expect(M.rpc.mock.calls.some((c) => c[0] === 'fn_criar_lancamento_de_extrato' && c[1]?.p_extrato_id === 'ext-10500')).toBe(true);
    expect(M.criarComId).not.toHaveBeenCalled();
    await act(async () => { M.props?.onClose(); });
    await waitFor(() => expect(onConciliado).toHaveBeenCalled());
    expect(onClose).toHaveBeenCalled();
  });

  /* O CICLO do "pela diferença" de verdade (com algo levado): volta com o lançamento novo LEVADO, a diferença 0 e o Conciliar pronto — mesmo com o
     dono relendo (CONC-CRIAR-PERDE-DADOS-01 item 2) */
  it('com algo levado: volta com o lançamento novo levado, a diferença 0 e o Conciliar pronto — mesmo com o dono relendo', async () => {
    const LEV = { lancamento_id: 'l-1', descricao: 'Bomba', fornecedor: null, valor_assinado: -4000 };
    const el = () => (
      <CasarComBancoModal open onClose={() => {}} extrato={extratoNovo()} iniciais={[{ ...LEV }]} contaBancariaId="conta-extrato" onConciliado={() => {}} />
    );
    const r = render(el());
    const repintar = () => r.rerender(el());
    await waitFor(() => expect(screen.getByText('Criar lançamento pela diferença').closest('button')?.disabled).toBe(false));
    fireEvent.click(screen.getByText('Criar lançamento pela diferença'));
    await waitFor(() => expect(M.props).not.toBeNull());
    expect(M.props?.prefill?.valor).toBe(6500);
    expect(M.props?.ocultarParcelamento).toBe(true);
    await act(async () => { await M.props?.onSave({ valor: 6500, descricao: 'Peças da mecânica' }); });
    repintar();
    await act(async () => { M.props?.onClose(); });
    repintar();
    await waitFor(() => expect(screen.getAllByTestId('levado-linha')).toHaveLength(2));
    await waitFor(() => expect(screen.getByTestId('frase-diferenca').textContent).toBe('Confere com o banco ✓'));
    const conciliar = screen.getByTestId('conciliar-casar');
    expect([conciliar.textContent, conciliar.hasAttribute('disabled')]).toEqual(['Conciliar', false]);
    const ultima = M.rpc.mock.calls.filter((c) => c[0] === 'fn_espelho_casar').at(-1);
    expect(ultima?.[1]).toMatchObject({ p_extrato_id: 'ext-10500', p_simular: true });
    expect(ultima?.[1]?.p_itens).toEqual(expect.arrayContaining([{ lancamento_id: 'lanc-novo', valor: 6500 }]));
  });

  it('o dono que se repinta com o modal aberto não apaga os levados (o objeto do extrato igual)', async () => {
    const LEV = { lancamento_id: 'l-1', descricao: 'Bomba', fornecedor: null, valor_assinado: -10500 };
    const iniciais = () => [{ ...LEV }];
    const el = () => (
      <CasarComBancoModal open onClose={() => {}} extrato={extratoNovo()} iniciais={iniciais()} contaBancariaId="conta-extrato" onConciliado={() => {}} />
    );
    const r = render(el());
    fireEvent.click(await screen.findByTestId('levado-linha-remover'));
    expect(screen.getByTestId('levados-vazio')).toBeTruthy();
    r.rerender(el());
    /* o que o operador fez no modal aberto fica: o levado removido não volta por um objeto igual */
    expect(screen.getByTestId('levados-vazio')).toBeTruthy();
  });
});

describe('a fonte do modal no padrão (PADROES-UI A18, a escala de modal)', () => {
  /* CONC-CASAR-1X1-TABELA-01 (Gabriel 19/11 07:23): a TABELA dos levados tem a fonte das Sugestões (9px, linha 19; a exceção declarada das
     tabelas do Casar); fora dela, nada abaixo de 10px */
  it('cabeçalho 36px com título 12/500; a tabela na fonte das Sugestões; rodapé 32px com botões de 22px; fora da tabela nada abaixo de 10px', async () => {
    const LEV = { lancamento_id: 'l-1', descricao: 'Bomba', fornecedor: null, valor_assinado: -10500, numero_documento: '000123456' };
    render(<CasarComBancoModal open onClose={() => {}} extrato={extratoNovo()} iniciais={[LEV]} contaBancariaId="conta-extrato" onConciliado={() => {}} />);
    const titulo = await screen.findByText('Casar com o banco');
    expect(titulo.className).toContain('text-[12px] font-medium');
    expect(titulo.parentElement?.className).toContain('h-9');
    expect(screen.getByTestId('levado-linha-descricao').className).toContain('text-[10.5px]'); /* CASAR-MODAL-REGUA-01 v3: o corpo a 10,5 */
    expect(screen.getByTestId('casar-rodape').className).toMatch(/\bh-8\b/);
    expect(screen.getByTestId('criar-pela-diferenca').className).toContain('h-[22px]');
    expect(screen.getByTestId('conciliar-casar').className).toContain('h-[22px]');
    const modal = titulo.closest('[role="dialog"]');
    const fora = modal?.cloneNode(true);
    if (fora instanceof HTMLElement) fora.querySelector('[data-testid="tabela-dos-levados"]')?.remove();
    expect(fora instanceof HTMLElement ? fora.innerHTML : '').not.toMatch(/text-\[(?:[0-8]|9(?:\.\d+)?)px\]/);
  });
});
