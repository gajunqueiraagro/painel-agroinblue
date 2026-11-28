/**
 * OF-TRAZER-DO-BANCO-01 (mock aprovado 26/11) — o "Trazer do banco" com o banco e a Pluggy FALSOS (fixture sintética; nenhuma chamada real):
 * só para o admin e só na conta ligada; UM botão que atualiza (só se passou 1 h), lê relendo o último dia e abre a prévia conferida no
 * modal; o banco pedindo o titular para no passo 1 com o Reconectar; "Conferir um período" (o ⋯) segue só leitura; o saldo do banco no
 * Resumo avisa (âmbar) quando diverge.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const invoke = vi.fn();
let tabelas: Record<string, unknown[]> = {};
const filtros: Array<{ tabela: string; metodo: string; args: unknown[] }> = [];
vi.mock('@/integrations/supabase/client', () => {
  const consulta = (tabela: string) => {
    const b: Record<string, unknown> = {};
    for (const m of ['select', 'eq', 'gte', 'lte', 'is', 'order', 'limit', 'in', 'or']) {
      b[m] = (...args: unknown[]) => { filtros.push({ tabela, metodo: m, args }); return b; };
    }
    b.then = (ok: (x: { data: unknown[]; error: null }) => unknown) => Promise.resolve({ data: tabelas[tabela] ?? [], error: null }).then(ok);
    return b;
  };
  return { supabase: { from: (t: string) => consulta(t), functions: { invoke: (...a: unknown[]) => invoke(...a) } } };
});
let admin = true;
vi.mock('@/contexts/ClienteContext', () => ({ useCliente: () => ({ isAdmin: admin, clienteAtual: { id: 'cliente-teste' } }) }));
const toastErro = vi.fn(); const toastOk = vi.fn();
vi.mock('sonner', () => ({ toast: { error: (...a: unknown[]) => toastErro(...a), success: (...a: unknown[]) => toastOk(...a) } }));

import { TrazerDoBanco, useContaLigadaAoBanco, type PreviaDoBanco } from './TrazerDoBanco';
import { ConferirComOBanco } from './ConferirComOBanco';
import { SaldoDoBanco } from './SaldoDoBanco';

const CONTA = '131b8501-caf7-4964-b1b1-3f552ad2b75d';
const tx = (id: string, date: string, amount: number) =>
  ({ id, accountId: 'acc', description: `MOV ${id}`, amount, date, status: 'POSTED', type: amount < 0 ? 'DEBIT' : 'CREDIT', providerId: `p-${id}`, currencyCode: 'BRL' });
const AGORA_ISO = () => new Date().toISOString();
const VELHO_ISO = '2026-11-16T10:00:00.000Z';
const situacao = (lastUpdatedAt: string, status = 'UPDATED') => ({ data: { ok: true, acao: 'situacao', item: { status, lastUpdatedAt, nextAutoSyncAt: null } }, error: null });
const respostaDaBorda = (extra: Record<string, unknown> = {}) => ({
  data: {
    ok: true, acao: 'buscar', de: '2026-11-13', ate: '2026-11-16', hoje: '2026-11-16', corte: '2026-11-13', ultimoDia: '2026-11-13',
    conta: { id: 'acc', type: 'BANK', subtype: 'CHECKING_ACCOUNT', balance: 500, currencyCode: 'BRL', saldoEm: '2026-11-16T21:00:00.000Z' },
    transacoes: [tx('z', '2026-11-12T15:00:00Z', -1), tx('a', '2026-11-13T15:00:00Z', -5), tx('b', '2026-11-14T15:00:00Z', -10), tx('c', '2026-11-15T15:00:00Z', 20)],
    saldoGravado: true, ...extra,
  },
  error: null,
});
/* a borda falsa: responde pela `acao` do corpo */
const borda = (r: { situacao?: unknown; atualizar?: unknown; buscar?: unknown }) =>
  invoke.mockImplementation(async (_nome: string, op: { body: { acao: string } }) => {
    const a = op.body.acao;
    if (a === 'situacao') return r.situacao ?? situacao(AGORA_ISO());
    if (a === 'atualizar') return r.atualizar ?? situacao(AGORA_ISO());
    return r.buscar ?? respostaDaBorda();
  });
const acoes = () => invoke.mock.calls.map((c) => (c[1] as { body: { acao: string } }).body.acao);

beforeEach(() => {
  invoke.mockReset(); toastErro.mockReset(); toastOk.mockReset(); filtros.length = 0; admin = true;
  tabelas = { openfinance_contas_permitidas: [{ id: 'perm-1', item_id: 'item-1' }], extrato_bancario_v2: [{ data_movimento: '2026-11-13', valor: 5 }] };
});

function Ligada({ contaId }: { contaId: string }) {
  const r = useContaLigadaAoBanco(contaId);
  return <span data-testid="ligada">{r.ligada ? `sim ${r.itemId}` : 'não'}</span>;
}
const props = (o: Partial<Parameters<typeof TrazerDoBanco>[0]> = {}): Parameters<typeof TrazerDoBanco>[0] => ({
  contaId: CONTA, contaNome: 'Sicredi Lavoura', itemId: 'item-1', desabilitado: false, previa: null, gravando: false, erroDaGravacao: null,
  aoFonte: vi.fn(async () => null), aoGravar: vi.fn(async () => true), aoCancelar: vi.fn(), aoFrase: vi.fn(), aoReconectar: vi.fn(), ...o,
});

describe('a conta ligada ao Open Finance', () => {
  it('fora do admin, ou conta sem ligação: não ligada; a ligação é perguntada por cliente + conta + viva + BANK e traz o item', async () => {
    admin = false;
    const { unmount } = render(<Ligada contaId={CONTA} />);
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.getByTestId('ligada').textContent).toBe('não');
    unmount();
    admin = true;
    render(<Ligada contaId={CONTA} />);
    await waitFor(() => expect(screen.getByTestId('ligada').textContent).toBe('sim item-1'));
    const eqs = filtros.filter((f) => f.tabela === 'openfinance_contas_permitidas' && f.metodo === 'eq').map((f) => f.args);
    expect(eqs).toEqual(expect.arrayContaining([['cliente_id', 'cliente-teste'], ['conta_bancaria_id', CONTA], ['ativo', true], ['tipo', 'BANK']]));
  });
});

describe('Trazer do banco', () => {
  it('a linha: extrato até + banco atualizado (uma ida à borda: situacao)', async () => {
    borda({ situacao: situacao('2026-11-16T20:10:37.000Z') });
    render(<TrazerDoBanco {...props()} />);
    await waitFor(() => expect(screen.getByTestId('openfinance-banco-atualizado').textContent).toBe('Open Finance · extrato até 13/11 · banco atualizado 16/11/2026 17:10'));
    expect(acoes()).toEqual(['situacao']);
  });

  it('atualizado há menos de 1 h: NÃO pede a atualização; lê relendo o último dia (13/11 entra) e entrega a MESMA fonte da prévia', async () => {
    borda({});
    const aoFonte = vi.fn(async () => null);
    render(<TrazerDoBanco {...props({ aoFonte })} />);
    fireEvent.click(await screen.findByTestId('openfinance-trazer-do-banco'));
    await waitFor(() => expect(aoFonte).toHaveBeenCalled());
    expect(acoes()).not.toContain('atualizar');
    expect(invoke).toHaveBeenCalledWith('openfinance-extrato', { body: { acao: 'buscar', cliente_id: 'cliente-teste', conta_bancaria_id: CONTA } });
    const [fonte, nome] = aoFonte.mock.calls[0] as unknown as [{ formato: string; movimentos: { data: string }[] }, string];
    expect(fonte.formato).toBe('OPEN_FINANCE');
    expect(fonte.movimentos.map((m) => m.data)).toEqual(['2026-11-13', '2026-11-14', '2026-11-15']);
    expect(nome).toBe('Open Finance · 16/11/2026');
    expect(screen.getByTestId('trazer-passo-1').textContent).toMatch(/^✓Banco atualizado \d\d:\d\d$/);
    await waitFor(() => expect(screen.getByTestId('trazer-passo-2').textContent).toBe('✓Lido de 13/11 a hoje (relê o último dia)'));
  });

  it('atualizado há 1 h ou mais: pede, relê a situação enquanto o banco atualiza e só então lê', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      let n = 0;
      invoke.mockImplementation(async (_nome: string, op: { body: { acao: string } }) => {
        const a = op.body.acao;
        if (a === 'situacao') { n += 1; return n === 1 ? situacao(VELHO_ISO) : n === 2 ? situacao(VELHO_ISO) : situacao(AGORA_ISO()); }
        if (a === 'atualizar') return { data: { ok: true, acao: 'atualizar', item: { status: 'UPDATING', lastUpdatedAt: VELHO_ISO, nextAutoSyncAt: null } }, error: null };
        return respostaDaBorda();
      });
      const aoFonte = vi.fn(async () => null);
      render(<TrazerDoBanco {...props({ aoFonte })} />);
      await waitFor(() => expect(acoes()).toEqual(['situacao']));
      fireEvent.click(screen.getByTestId('openfinance-trazer-do-banco'));
      await waitFor(() => expect(screen.getByTestId('trazer-passo-1').textContent).toContain('o banco está atualizando'));
      await vi.advanceTimersByTimeAsync(10_000);
      await waitFor(() => expect(aoFonte).toHaveBeenCalled());
      expect(acoes()).toEqual(['situacao', 'situacao', 'atualizar', 'situacao', 'buscar']);
    } finally { vi.useRealTimers(); }
  });

  it('o 429 (pedido há menos de 1 h) não para: segue com a hora da última leitura', async () => {
    borda({ situacao: situacao(VELHO_ISO), atualizar: { data: null, error: { context: new Response(JSON.stringify({ ok: false, frase: 'Já pedi às 06:00…' }), { status: 429 }) } } });
    const aoFonte = vi.fn(async () => null);
    render(<TrazerDoBanco {...props({ aoFonte })} />);
    fireEvent.click(await screen.findByTestId('openfinance-trazer-do-banco'));
    await waitFor(() => expect(aoFonte).toHaveBeenCalled());
    expect(screen.getByTestId('trazer-passo-1').textContent).toBe('✓Banco atualizado 16/11/2026 07:00');
  });

  it('o banco pede o titular: PARA no passo 1 (nada lido) e o Reconectar abre o Widget do item', async () => {
    borda({ situacao: situacao(VELHO_ISO), atualizar: { data: { ok: false, frase: 'O banco pede o titular de novo (…): Reconectar. Nada foi lido.', reconectar: true }, error: null } });
    const aoReconectar = vi.fn(); const aoFonte = vi.fn(async () => null);
    render(<TrazerDoBanco {...props({ aoReconectar, aoFonte })} />);
    fireEvent.click(await screen.findByTestId('openfinance-trazer-do-banco'));
    fireEvent.click(await screen.findByTestId('trazer-botao-reconectar'));
    expect(aoReconectar).toHaveBeenCalledWith('item-1');
    expect(acoes()).not.toContain('buscar');
    expect(aoFonte).not.toHaveBeenCalled();
    expect(screen.queryByTestId('trazer-do-banco')).toBeNull();
  });

  it('nada novo no banco: sem prévia, o passo 3 diz "Nada a gravar" e o Gravar fica desabilitado', async () => {
    borda({ buscar: respostaDaBorda({ transacoes: [] }) });
    const aoFonte = vi.fn(async () => null);
    render(<TrazerDoBanco {...props({ aoFonte })} />);
    fireEvent.click(await screen.findByTestId('openfinance-trazer-do-banco'));
    await waitFor(() => expect(screen.getByTestId('trazer-passo-3').textContent).toBe('✓Nada a gravar'));
    expect(screen.getByTestId('trazer-vazio').textContent).toBe('O banco não tem movimento lançado de 13/11/2026 até 16/11/2026. Nada a importar.');
    expect(aoFonte).not.toHaveBeenCalled();
    expect(screen.getByTestId('trazer-gravar')).toHaveProperty('disabled', true);
  });

  it('a prévia conferida: os cartões, o selo de cada linha, o saldo depois de gravar × o banco e o "Gravar N novas"', async () => {
    borda({});
    tabelas.financeiro_saldos_bancarios_v2 = [{ saldo_inicial: 480 }];
    tabelas.extrato_bancario_v2 = [{ data_movimento: '2026-11-13', valor: 5 }];
    const previa: PreviaDoBanco = { novosParaSalvar: 2, movimentos: [
      { data: '2026-11-13', valor: 5, descricao: 'JÁ', existeNoDB: true },
      { data: '2026-11-14', valor: -10, descricao: 'NOVA 1', existeNoDB: false, dupImportar: true },
      { data: '2026-11-15', valor: 25, descricao: 'NOVA 2', existeNoDB: false, dupImportar: true },
      { data: '2026-11-15', valor: -7, descricao: 'PARECIDA', existeNoDB: false, dupClassificacao: 'GEMEA', dupImportar: false, dupExistenteDescricao: 'A DE LÁ' },
    ] };
    const aoGravar = vi.fn(async () => true);
    render(<TrazerDoBanco {...props({ previa, aoGravar })} />);
    fireEvent.click(await screen.findByTestId('openfinance-trazer-do-banco'));
    await waitFor(() => expect(screen.getByTestId('trazer-passo-2').textContent).toContain('Lido de'));
    expect(screen.getByTestId('trazer-novas').textContent).toBe('Novas2');
    expect(screen.getByTestId('trazer-ja').textContent).toBe('Já no sistema1');
    expect(screen.getByTestId('trazer-diferentes').textContent).toBe('Diferentes1');
    expect(screen.getByTestId('trazer-saldo-banco').textContent).toMatch(/^Saldo do banco 16\/11.*500,00$/);
    const selos = screen.getAllByTestId('trazer-linha').map((l) => `${l.getAttribute('data-situacao')}:${l.textContent}`);
    expect(selos).toEqual(expect.arrayContaining([expect.stringMatching(/^ja:.*já no sistema · não repete$/), expect.stringMatching(/^diferente:.*diferente: no sistema A DE LÁ$/)]));
    /* 480 + 5 (o extrato até 16/11) + as 2 novas (−10 + 25) = 500 = o banco */
    await waitFor(() => expect(screen.getByTestId('trazer-saldo-depois').textContent).toMatch(/^Saldo no sistema após gravar R\$\s500,00 · confere com o banco$/));
    fireEvent.click(screen.getByTestId('trazer-gravar'));
    expect(screen.getByTestId('trazer-gravar').textContent).toBe('Gravar 2 novas');
    await waitFor(() => expect(aoGravar).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByTestId('trazer-do-banco')).toBeNull());
  });

  it('a recusa da borda na leitura: o passo 2 diz a frase dela; nada vai à prévia', async () => {
    borda({ buscar: { data: { ok: false, frase: 'Esta conexão não é deste cliente. Nada foi lido.' }, error: null } });
    const aoFonte = vi.fn(async () => null);
    render(<TrazerDoBanco {...props({ aoFonte })} />);
    fireEvent.click(await screen.findByTestId('openfinance-trazer-do-banco'));
    await waitFor(() => expect(screen.getByTestId('trazer-passo-2').textContent).toBe('!Não li o banco'));
    expect(screen.getByTestId('trazer-vazio').textContent).toBe('Esta conexão não é deste cliente. Nada foi lido.');
    expect(aoFonte).not.toHaveBeenCalled();
  });
});

describe('Conferir um período com o banco (o ⋯; só leitura, MOVIDO verbatim)', () => {
  it('período do 1º do mês até a última linha; banco × sistema num diálogo; nada grava', async () => {
    tabelas.extrato_bancario_v2 = [{ data_movimento: '2026-11-13', valor: -5, descricao: 'A' }, { data_movimento: '2026-11-10', valor: 99, descricao: 'SÓ NO SISTEMA' }];
    invoke.mockResolvedValue(respostaDaBorda({ acao: 'conferir', de: '2026-11-01', ate: '2026-11-13', transacoes: [tx('a', '2026-11-13T15:00:00Z', -5), tx('x', '2026-11-12T15:00:00Z', -7)], saldoGravado: null }));
    render(<ConferirComOBanco clienteId="cliente-teste" contaId={CONTA} pedido={1} aoFrase={vi.fn()} />);
    const frase = await screen.findByTestId('openfinance-conferencia-frase');
    expect(invoke).toHaveBeenCalledWith('openfinance-extrato', { body: { acao: 'conferir', cliente_id: 'cliente-teste', conta_bancaria_id: CONTA, de: '2026-11-01', ate: '2026-11-13' } });
    expect(frase.textContent).toMatch(/casam · 1 só no banco · 1 só no sistema\. Nada foi gravado\./);
    expect(screen.getByTestId('openfinance-so-no-sistema').textContent).toContain('SÓ NO SISTEMA');
    expect(screen.getByTestId('openfinance-so-no-banco').textContent).toContain('12/11/2026');
  });
  it('pedido 0: nada roda', async () => {
    render(<ConferirComOBanco clienteId="cliente-teste" contaId={CONTA} pedido={0} aoFrase={vi.fn()} />);
    await new Promise((r) => setTimeout(r, 0));
    expect(invoke).not.toHaveBeenCalled();
  });
});

describe('Saldo do banco no Resumo do mês', () => {
  it('banco × extrato do sistema no mesmo dia; diverge = âmbar com a diferença', async () => {
    tabelas = {
      openfinance_saldos: [{ saldo: 1000, saldo_em: '2026-11-16T21:00:00.000Z', lido_em: '2026-11-16T21:05:00.000Z' }],
      extrato_bancario_v2: [{ data_movimento: '2026-11-03', valor: -10 }, { data_movimento: '2026-11-16', valor: 5 }],
    };
    render(<SaldoDoBanco clienteId="cliente-teste" contaId={CONTA} anoMes="2026-11" abertura={1000} />);
    const bloco = await screen.findByTestId('resumo-saldo-do-banco');
    expect(bloco.textContent).toContain('Open Finance 16/11/2026 18:00: banco');
    expect(bloco.className).toContain('h-[19px]');   // CONC-LAYOUT-FIXO-01: uma linha pequena
    expect(screen.getByTestId('resumo-saldo-do-banco-diferenca').textContent).toMatch(/5,00/);
    expect(bloco.className).toContain('text-warning');
  });
  it('confere = "confere"; leitura de outro mês = "—" (nunca zero)', async () => {
    tabelas = { openfinance_saldos: [{ saldo: 995, saldo_em: '2026-11-16T21:00:00.000Z', lido_em: 'x' }], extrato_bancario_v2: [{ data_movimento: '2026-11-03', valor: -5 }] };
    const { unmount } = render(<SaldoDoBanco clienteId="cliente-teste" contaId={CONTA} anoMes="2026-11" abertura={1000} />);
    expect((await screen.findByTestId('resumo-saldo-do-banco-diferenca')).textContent).toBe('confere');
    unmount();
    render(<SaldoDoBanco clienteId="cliente-teste" contaId={CONTA} anoMes="2026-10" abertura={1000} />);
    expect((await screen.findByTestId('resumo-saldo-do-banco-diferenca')).textContent).toBe('—');
  });
  it('sem leitura do banco: nada aparece', async () => {
    tabelas = { openfinance_saldos: [] };
    render(<SaldoDoBanco clienteId="cliente-teste" contaId={CONTA} anoMes="2026-11" abertura={1000} />);
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.queryByTestId('resumo-saldo-do-banco')).toBeNull();
  });
});

