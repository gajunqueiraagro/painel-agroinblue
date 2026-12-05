/**
 * CAD-CONTAS-BANCARIAS-01 — o modal da conta bancaria.
 *   M1 editar sem mexer: Salvar apagado e nada vai ao banco; mexer no gerente manda SO' o gerente ao escritor (fn_conta_bancaria_salvar)
 *   M2 "Sem extrato" no formato grava a marca do CONC-TRANSF-DUAS-PONTAS-01b, com a dica; e avisa quem mostra contas (a Conciliacao)
 *   M3 nenhum campo de senha; a frase do internet banking na aba Banco e gerente
 *   M4 nova conta: a aba Saldo inicial com o selo "obrigatório"; Criar so' com data e saldo; manda a conta inteira
 *   M5 mudar o saldo inicial: o aviso ambar e o saldo vai ao escritor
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

import { ContaBancariaModal, FRASE_SEM_EXTRATO, FRASE_SEM_SENHA, FRASE_AVISO_SALDO } from './ContaBancariaModal';
import type { ContaBancariaCadastro } from '@/lib/financeiro/contasBancarias';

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
    <ContaBancariaModal aberto onFechar={onFechar} clienteId="cli" clienteNome="Cliente" conta={conta} contas={conta ? [conta] : []}
      bancos={BANCOS} fazendas={FAZ} abaInicial={aba} modoInicial="editar" onSalvo={onSalvo} />
  </QueryClientProvider>);
  return { onSalvo, onFechar };
}

beforeEach(() => {
  rpc.mockReset(); avisos.length = 0;
  rpc.mockImplementation(async (fn: string) => (fn === 'fn_conta_bancaria_salvar' ? { data: { id: 'c1', semente: null }, error: null } : { data: null, error: null }));
});

describe('CAD-CONTAS-BANCARIAS-01 — o modal', () => {
  it('M10 (CONTA-TITULAR-LIVRE) a conta de A passa para B: grava pelo dono do banco com B (nunca o texto solto); o outro titular com CPF inválido trava com a frase', async () => {
    montar({ ...CONTA, titular_nome: 'Produtora A Sintética', titular_documento: '52998224725' }, 'dados');
    await waitFor(() => expect(screen.getByTestId('campo-titular-documento').querySelector('input')?.value).toBe('52998224725'));
    /* a mesma espera do cartaoNoLancamento.test: logo depois da abertura, o clique no seletor não abre o painel */
    await new Promise((ok) => setTimeout(ok, 400));
    fireEvent.click(within(screen.getByTestId('campo-titular')).getAllByRole('button').find(b => /Produtora A/.test(b.textContent ?? '')) ?? document.body);
    fireEvent.click(within(await screen.findByTestId('searchable-select-painel')).getByText(/Produtor B Sintético/));
    await waitFor(() => expect(screen.getByTestId('salvar-conta')).not.toBeDisabled());
    fireEvent.click(screen.getByTestId('salvar-conta'));
    await waitFor(() => expect(rpc.mock.calls.some(c => c[0] === 'fn_fiscal_conta_titular_gravar')).toBe(true));
    expect(rpc.mock.calls.find(c => c[0] === 'fn_fiscal_conta_titular_gravar')?.[1]).toEqual({ p_conta_id: 'c1', p_titular_id: 'pB', p_simular: false });
    expect(JSON.stringify(rpc.mock.calls.filter(c => c[0] === 'fn_conta_bancaria_salvar'))).not.toContain('titular');
  });

  it('M11 (CONTA-TITULAR-LIVRE) outro titular: CPF inválido = Salvar travado com a frase; válido = cria o terceiro e vincula', async () => {
    rpc.mockImplementation(async (fn: string) => (fn === 'fn_fiscal_titular_gravar' ? { data: { titular_id: 'pNovo' }, error: null }
      : fn === 'fn_conta_bancaria_salvar' ? { data: { id: 'c1' }, error: null } : { data: null, error: null }));
    montar(CONTA, 'dados');
    await waitFor(() => expect(within(screen.getByTestId('campo-titular')).getByRole('button')).toBeTruthy());
    fireEvent.click(within(screen.getByTestId('campo-titular')).getByRole('button'));
    fireEvent.click(within(await screen.findByTestId('searchable-select-painel')).getByText(/Outro titular/));
    fireEvent.change(screen.getByTestId('campo-titular-outro-nome'), { target: { value: 'Pessoa Nova Sintética' } });
    fireEvent.change(screen.getByTestId('campo-titular-outro-documento'), { target: { value: '390.533.447-04' } });
    expect(screen.getByTestId('salvar-conta')).toBeDisabled();
    expect(screen.getByTestId('salvar-conta').getAttribute('title')).toContain('o titular (CPF inválido');
    fireEvent.change(screen.getByTestId('campo-titular-outro-documento'), { target: { value: '390.533.447-05' } });
    await waitFor(() => expect(screen.getByTestId('salvar-conta')).not.toBeDisabled());
    fireEvent.click(screen.getByTestId('salvar-conta'));
    await waitFor(() => expect(rpc.mock.calls.some(c => c[0] === 'fn_fiscal_conta_titular_gravar')).toBe(true));
    expect(rpc.mock.calls.find(c => c[0] === 'fn_fiscal_titular_gravar')?.[1]).toMatchObject({ p_cliente_id: 'cli', p_dados: { nome: 'Pessoa Nova Sintética', documento: '390.533.447-05', papel: 'terceiro' } });
    expect(rpc.mock.calls.find(c => c[0] === 'fn_fiscal_conta_titular_gravar')?.[1]).toEqual({ p_conta_id: 'c1', p_titular_id: 'pNovo', p_simular: false });
  });

  it('M1 sem mexer nada vai ao banco; mexer manda so o que mudou', async () => {
    const { onSalvo } = montar(CONTA, 'gerente');
    expect(screen.getByTestId('subtitulo-conta')).toHaveTextContent('Itaú Personalite · 341 Itaú · ag. 5596 · c/c 03722-5');
    expect(screen.getByTestId('salvar-conta')).toBeDisabled();
    fireEvent.change(screen.getByDisplayValue('Gerente'), { target: { value: 'Mariana' } });
    fireEvent.click(screen.getByTestId('salvar-conta'));
    await waitFor(() => expect(salvos()).toHaveLength(1));
    expect(salvos()[0]).toEqual({ p_cliente_id: 'cli', p_conta_id: 'c1', p_dados: { gerente_nome: 'Mariana' } });
    await waitFor(() => expect(onSalvo).toHaveBeenCalledWith(['c1']));
  });

  it('M2 "Sem extrato" grava a marca e avisa a Conciliacao', async () => {
    montar(CONTA, 'importacao');
    fireEvent.click(screen.getByRole('button', { name: 'Sem extrato' }));
    expect(screen.getByText(FRASE_SEM_EXTRATO)).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('salvar-conta'));
    await waitFor(() => expect(salvos()).toHaveLength(1));
    expect(salvos()[0].p_dados).toEqual({ sem_extrato_bancario: true });
    await waitFor(() => expect(avisos).toEqual(['c1']));
  });

  it('M3 nenhum campo de senha; a frase do internet banking', () => {
    montar(CONTA, 'gerente');
    expect(screen.getByTestId('frase-sem-senha')).toHaveTextContent(FRASE_SEM_SENHA);
    for (const aba of ['dados', 'gerente', 'saldo', 'importacao']) {
      fireEvent.click(screen.getByTestId(`aba-conta-${aba}`));
      expect(document.querySelectorAll('input[type="password"]')).toHaveLength(0);
      expect(screen.queryByText(/senha/i) === null || aba === 'gerente').toBe(true);
    }
  });

  it('M4 nova conta: saldo obrigatorio e a conta inteira', async () => {
    montar(null);
    expect(screen.getByTestId('aba-conta-saldo')).toHaveTextContent('obrigatório');
    expect(screen.getByTestId('salvar-conta')).toHaveTextContent('Criar');
    fireEvent.change(screen.getByTestId('campo-nome-conta'), { target: { value: 'Conta Nova' } });
    expect(screen.getByTestId('salvar-conta')).toBeDisabled();
    fireEvent.click(screen.getByTestId('aba-conta-saldo'));
    const data = screen.getByTestId('campo-saldo-em') as HTMLInputElement;
    fireEvent.change(data, { target: { value: '15/01/2026' } });
    fireEvent.blur(data);
    const valor = screen.getByPlaceholderText('0,00');
    fireEvent.change(valor, { target: { value: '1.000,50' } });
    fireEvent.blur(valor);
    await waitFor(() => expect(screen.getByTestId('salvar-conta')).not.toBeDisabled());
    fireEvent.click(screen.getByTestId('salvar-conta'));
    await waitFor(() => expect(salvos()).toHaveLength(1));
    expect(salvos()[0]).toEqual({ p_cliente_id: 'cli', p_conta_id: null, p_dados: { nome_conta: 'Conta Nova', ativa: true, fazenda_id: 'f1',
      tipo_conta: 'cc', mes_inicio: '2026-01', saldo_inicial_oficial: 1000.5, sem_extrato_bancario: false, codigo_conta: '01' } });
  });

  it('M5 mudar o saldo inicial: aviso e o saldo vai ao escritor', async () => {
    montar(CONTA, 'saldo');
    expect(screen.getByTestId('aviso-saldo-inicial')).toHaveTextContent(FRASE_AVISO_SALDO);
    /* P59 — a frase diz o que acontece: só o mês seguinte parte do saldo inicial */
    expect(FRASE_AVISO_SALDO).toBe('Mudar o saldo ou a data muda o ponto de partida da Conciliação (o mês seguinte começa daqui). A alteração fica na Auditoria com quem fez e quando.');
    const valor = screen.getByDisplayValue('0,00');
    fireEvent.change(valor, { target: { value: '48.210,37' } });
    fireEvent.blur(valor);
    await waitFor(() => expect(screen.getByTestId('salvar-conta')).not.toBeDisabled());
    fireEvent.click(screen.getByTestId('salvar-conta'));
    await waitFor(() => expect(salvos()).toHaveLength(1));
    expect(salvos()[0].p_dados).toEqual({ saldo_inicial_oficial: 48210.37 });
  });

  /* P58 — "Efeito na Conciliação" numa ida: UM pedido (`fn_conta_bancaria_efeito_conciliacao`), nunca o status do ano por ano */
  it('P58 a aba Saldo inicial lê o efeito numa ida só: meses, o último saldo conferido e o saldo dele', async () => {
    rpc.mockImplementation(async (fn: string) => (fn === 'fn_conta_bancaria_efeito_conciliacao'
      ? { data: { meses: 30, ultimo: '2026-09', saldo_data: '2026-09-30', saldo_final: 1234.56 }, error: null } : { data: null, error: null }));
    montar(CONTA, 'saldo');
    await waitFor(() => expect(screen.getByTestId('meses-conciliados')).toHaveTextContent('30'));
    expect(screen.getByTestId('bloco-efeito-conciliacao')).toHaveTextContent('30/09/2026');
    expect(screen.getByTestId('bloco-efeito-conciliacao')).toHaveTextContent('R$ 1.234,56');
    expect(rpc.mock.calls.filter(c => c[0] === 'fn_conta_bancaria_efeito_conciliacao')).toEqual([['fn_conta_bancaria_efeito_conciliacao', { p_conta_id: 'c1' }]]);
    expect(rpc.mock.calls.some(c => c[0] === 'fn_conciliacao_status_ano')).toBe(false);
  });

  /* CARTAO-LANCAMENTO-01 (mock v2, Gabriel 30/10 18:28/18:36) — no cartão, Fechamento e Vencimento digitados no lugar de Agência e Conta;
     o vencimento vazio mostra o dia das faturas como SUGESTÃO (nada gravado até o operador usar ou digitar); a frase da fatura embaixo */
  it('M6 cartão: os dois dias no lugar de Agência e Conta; a sugestão das faturas só vai ao banco quando o operador usa', async () => {
    rpc.mockImplementation(async (fn: string) => {
      if (fn === 'fn_cartao_dias_de_vencimento') return { data: [{ dia: 10, lancamentos: 9, ultimo: '2026-10-10' }, { dia: 13, lancamentos: 1, ultimo: '2026-09-13' }], error: null };
      if (fn === 'fn_conta_bancaria_salvar') return { data: { id: 'c1', semente: null }, error: null };
      return { data: null, error: null };
    });
    montar({ ...CONTA, tipo_conta: 'cartao', dia_fechamento: 3, dia_vencimento: null }, 'dados');
    expect(screen.queryByText('Agência')).not.toBeInTheDocument();
    expect(screen.getByTestId('campo-dia-fechamento')).toHaveValue('3');
    expect(screen.getByTestId('campo-dia-vencimento')).toHaveValue('');
    await waitFor(() => expect(screen.getByTestId('campo-dia-vencimento')).toHaveAttribute('placeholder', '10'));
    expect(screen.getByTestId('explicacao-da-fatura')).toHaveTextContent('fecha dia 3, vence dia 10');
    expect(screen.getByTestId('salvar-conta')).toBeDisabled();
    fireEvent.click(screen.getByTestId('usar-dia-sugerido'));
    expect(screen.getByTestId('campo-dia-vencimento')).toHaveValue('10');
    fireEvent.click(screen.getByTestId('salvar-conta'));
    await waitFor(() => expect(salvos()).toHaveLength(1));
    expect(salvos()[0].p_dados).toEqual({ dia_vencimento: 10 });
  });

  it('M7 conta corrente não tem os dias nem a frase da fatura', async () => {
    montar(CONTA, 'dados');
    expect(screen.getByText('Agência')).toBeInTheDocument();
    expect(screen.queryByTestId('campo-dia-fechamento')).not.toBeInTheDocument();
    expect(screen.queryByTestId('explicacao-da-fatura')).not.toBeInTheDocument();
  });

  /* CONTAS-BANCARIAS-AJUSTES-01 (c) — a nova vem com o próximo livre do tipo; código que não tem 2 dígitos fica vermelho e trava o Salvar */
  it('M8 o código curto: sugerido na nova, conferido quando muda', () => {
    montar(null);
    const cod = screen.getByTestId('campo-codigo-conta') as HTMLInputElement;
    expect(cod.value).toBe('01');
    fireEvent.change(cod, { target: { value: '013' } });
    expect(cod).toHaveAttribute('aria-invalid', 'true');
    expect(cod.title).toBe('2 dígitos · o próximo livre do tipo: 01');
    fireEvent.change(cod, { target: { value: '07' } });
    expect(cod).not.toHaveAttribute('aria-invalid');
  });

  it('M9 a conta de hoje com 3 dígitos abre sem vermelho; mudar o código para 3 dígitos trava', () => {
    montar({ ...CONTA, codigo_conta: '013' });
    const cod = screen.getByTestId('campo-codigo-conta') as HTMLInputElement;
    expect(cod).not.toHaveAttribute('aria-invalid');
    fireEvent.change(cod, { target: { value: '014' } });
    expect(cod).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByTestId('salvar-conta')).toBeDisabled();
    fireEvent.change(cod, { target: { value: '13' } });
    expect(screen.getByTestId('salvar-conta')).not.toBeDisabled();
  });
});

/* CONTA-INATIVAR-DATA-01 (Gabriel 26/11) — "Inativa desde" na aba Dados da conta: a data (dia 1º) é obrigatória ao inativar, a prévia do
   banco (`fn_conta_inativar_previa`) confere antes de gravar e a recusa trava o Salvar com a frase; reativar limpa; a conta nova nasce ativa. */
describe('CONTA-INATIVAR-DATA-01 — Inativa desde', () => {
  const previa = (pode: boolean, extra: Record<string, unknown> = {}) => ({
    data: { pode, frase: pode ? null : 'A conta tem 2 lançamento(s) a partir de 01/02/2026 (2 em aberto, 0 realizado(s)): mova-os antes de inativar. Nada foi gravado.',
      desde: '2026-02-01', mes_do_saldo: '2026-01', saldo: 0, tem_saldo: true, abertos: pode ? 0 : 2, realizados: 0, extrato: 0,
      lancamentos: pode ? [] : [{ dia: '2027-09-01', valor: -22719.29, status: 'programado', descricao: 'Parcela' }], ...extra },
    error: null,
  });
  const campoData = () => within(screen.getByTestId('campo-inativa-desde-bloco')).getByPlaceholderText(/dd\/mm\/aaaa|—/);
  const escolher = (texto: string) => { const c = campoData(); fireEvent.change(c, { target: { value: texto } }); fireEvent.blur(c); };

  it('M10 conta ativa: o campo fica no lugar, desabilitado; inativar sem a data trava o Salvar', async () => {
    montar(CONTA);
    expect(campoData()).toBeDisabled();
    fireEvent.click(screen.getByTestId('campo-situacao'));
    expect(campoData()).not.toBeDisabled();
    expect(screen.getByTestId('salvar-conta')).toBeDisabled();
    expect(screen.getByTestId('salvar-conta').getAttribute('title')).toContain('desde quando a conta está inativa (dia 1º de um mês)');
  });

  it('M11 a data vai ao dia 1º; a prévia confere e o Salvar manda ativa + inativa_desde', async () => {
    rpc.mockImplementation(async (fn: string) => (fn === 'fn_conta_inativar_previa' ? previa(true)
      : fn === 'fn_conta_bancaria_salvar' ? { data: { id: 'c1' }, error: null } : { data: null, error: null }));
    montar(CONTA);
    fireEvent.click(screen.getByTestId('campo-situacao'));
    escolher('15/02/2026');
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('fn_conta_inativar_previa', { p_cliente_id: 'cli', p_conta_id: 'c1', p_desde: '2026-02-01' }));
    await waitFor(() => expect(screen.getByTestId('campo-inativa-desde-frase')).toHaveTextContent('Confere: saldo R$'));
    await waitFor(() => expect(screen.getByTestId('salvar-conta')).not.toBeDisabled());
    fireEvent.click(screen.getByTestId('salvar-conta'));
    await waitFor(() => expect(salvos()).toHaveLength(1));
    expect(salvos()[0].p_dados).toEqual({ ativa: false, inativa_desde: '2026-02-01' });
  });

  it('M12 a recusa da prévia: o Salvar travado com a frase do banco e a lista no title (mostra, não esconde)', async () => {
    rpc.mockImplementation(async (fn: string) => (fn === 'fn_conta_inativar_previa' ? previa(false) : { data: null, error: null }));
    montar(CONTA);
    fireEvent.click(screen.getByTestId('campo-situacao'));
    escolher('01/02/2026');
    await waitFor(() => expect(screen.getByTestId('salvar-conta').getAttribute('title')).toContain('mova-os antes de inativar'));
    expect(screen.getByTestId('salvar-conta')).toBeDisabled();
    expect(screen.getByTestId('campo-inativa-desde-bloco').getAttribute('title')).toContain('01/09/2027');
    fireEvent.click(screen.getByTestId('salvar-conta'));
    expect(salvos()).toHaveLength(0);
  });

  it('M13 reativar manda ativa + inativa_desde nulo; a conta nova nasce ativa (interruptor travado)', async () => {
    montar({ ...CONTA, ativa: false, inativa_desde: '2026-02-01' });
    fireEvent.click(screen.getByTestId('campo-situacao'));
    fireEvent.click(screen.getByTestId('salvar-conta'));
    await waitFor(() => expect(salvos()).toHaveLength(1));
    expect(salvos()[0].p_dados).toEqual({ ativa: true, inativa_desde: null });
  });

  it('M13b conta nova: o interruptor da situação fica travado', () => {
    montar(null);
    expect(screen.getByTestId('campo-situacao')).toBeDisabled();
  });
});
