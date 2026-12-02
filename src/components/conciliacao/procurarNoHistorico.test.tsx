/**
 * P153 (CONC-HISTORICO-01) — o "Procurar no histórico": a lib pura (ler a resposta, a faixa, o modelo) e o componente.
 * ⚠ A RPC É FALSA AQUI: quem prova o banco é `supabase/tests/p153_conciliacao_historico_buscar_test.sql` (termina em RAISE). Aqui se
 *   prova a COSTURA — o campo nasce com o nome do banco (D1: vazio + frase), a busca sai sozinha ao abrir (CONC-SUGESTOES-V2 A), o que vai à RPC, a lista com a data
 *   inteira, a faixa amarela, "não consegui" nunca vira "nada achado", e o "Criar igual" entrega o modelo.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { lerResultado, fraseDaFaixa, modeloDoAchado, contagemDosAchados } from '@/lib/conciliacao/procurarNoHistorico';

const M = vi.hoisted(() => ({ rpc: vi.fn() }));
/* CONC-SUGESTOES-TABELA-01 — o nº da NF é lido pelos ids depois de procurar (`from(...)`): aqui, nenhum */
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: M.rpc,
  from: () => { const q = { select: () => q, eq: () => q, in: () => Promise.resolve({ data: [], error: null }) }; return q; } } }));

/* CONC-PROCURAR-PERIODO-01: o período é o seletor padrão, que lê o cliente e as safras */
vi.mock('@/contexts/ClienteContext', () => ({ useCliente: () => ({ clienteAtual: { id: 'cli' } }) }));
vi.mock('@/hooks/useSafrasDoCliente', () => ({ useSafrasDoCliente: () => ({ safras: [], carregando: false }) }));
import { ProcurarNoHistorico } from './ProcurarNoHistorico';

const ACHADO = {
  lancamento_id: 'l1', data_pagamento: '2026-06-02', banco: 'PAGAMENTO DE BOLETO - ZEBRALUX SINT', descricao: 'Ração de engorda',
  fornecedor_id: 'f1', fornecedor: 'Comércio Sintético de Rações Ltda', plano_conta_id: 'p1', centro: 'Pecuária', subcentro: 'Nutrição',
  fazenda_id: 'fz1', fazenda: 'Fazenda Sintética', conta_bancaria_id: 'cb1', conta: 'Banco Exemplo', valor: -1382, onde: ['banco'],
};
const RESPOSTA = { total: 1, achados: [ACHADO], resumo: { fornecedor_id: 'f1', fornecedor: 'Comércio Sintético de Rações Ltda', vezes: 7, desde: '2026-02-03' } };
const MOV_BB = { data: '2026-10-05', historico: 'Pagamento de Boleto - ZEBRALUX SINT', valor: -1382 };

beforeEach(() => { M.rpc.mockReset().mockResolvedValue({ data: RESPOSTA, error: null }); });

describe('a lib do Procurar no histórico', () => {
  it('lerResultado lê a resposta; formato inesperado = null (nunca lista vazia)', () => {
    const r = lerResultado(RESPOSTA);
    expect(r?.achados[0]).toMatchObject({ lancamentoId: 'l1', valor: -1382, subcentro: 'Nutrição', onde: ['banco'] });
    expect(r?.resumo).toEqual({ fornecedorId: 'f1', fornecedor: 'Comércio Sintético de Rações Ltda', vezes: 7, desde: '2026-02-03' });
    expect(lerResultado(null)).toBeNull();
    expect(lerResultado({ total: 0 })).toBeNull();
    expect(lerResultado({ achados: [{ sem_id: true }] })).toBeNull();
    expect(lerResultado({ total: 0, achados: [], resumo: null })).toEqual({ total: 0, achados: [], resumo: null });
  });
  it('a faixa só aparece quando o nome do banco não está no fornecedor', () => {
    const resumo = { fornecedorId: 'f1', fornecedor: 'Comércio Sintético de Rações Ltda', vezes: 7, desde: '2026-02-03' };
    /* CONC-SUGESTOES-FONTE-01: a faixa curta (uma linha) e a frase inteira no title */
    expect(fraseDaFaixa('ZEBRALUX SINT', resumo)).toEqual({
      curta: 'Costuma ser Comércio Sintético de Rações Ltda · 7 vezes desde 03/02/2026',
      inteira: 'O banco escreve "ZEBRALUX SINT"; o fornecedor costuma ser Comércio Sintético de Rações Ltda (7 vezes desde 03/02/2026).',
    });
    expect(fraseDaFaixa('comercio sintetico', resumo)).toBeNull();
    expect(fraseDaFaixa('ZEBRALUX', null)).toBeNull();
  });
  it('o modelo leva só fornecedor, subcentro, fazenda e descrição — nunca valor, data ou conta', () => {
    const r = lerResultado(RESPOSTA);
    if (!r) throw new Error('sem resultado');
    expect(modeloDoAchado(r.achados[0])).toEqual({
      favorecido_id: 'f1', plano_conta_id: 'p1', subcentro: 'Nutrição', centro_custo: 'Pecuária', fazenda_id: 'fz1', descricao: 'Ração de engorda',
    });
    expect(contagemDosAchados(r)).toBe('1 achado');
    expect(contagemDosAchados({ total: 180, achados: Array.from({ length: 50 }, () => r.achados[0]), resumo: null })).toBe('50 de 180 achados');
  });
});

describe('o componente ProcurarNoHistorico', () => {
  it('CONC-SUGESTOES-V2 A: o campo nasce com o nome do banco e a busca SAI SOZINHA; manda termo, lugares, período, data e valor', async () => {
    render(<ProcurarNoHistorico clienteId="cli" movimento={MOV_BB} onCriarIgual={() => {}} />);
    expect(screen.getByTestId('procurar-historico-termo')).toHaveValue('ZEBRALUX SINT');
    await waitFor(() => expect(M.rpc).toHaveBeenCalledTimes(1));
    expect(M.rpc).toHaveBeenCalledWith('fn_conciliacao_historico_buscar', {
      p_cliente: 'cli', p_termo: 'ZEBRALUX SINT', p_onde: ['banco', 'descricao', 'fornecedor'],
      /* P153b: o "até" é o fim do MÊS SEGUINTE ao extrato (05/10 → 30/11) — o em aberto que vence depois do movimento entra */
      /* CONC-SUGESTOES-V2 A: em aberto inclusive futuros — sem "até" */
      p_de: '2026-01-01', p_ate: null, p_valor: -1382,
    });
    const linha = await screen.findByTestId('procurar-historico-achado');
    expect(within(linha).getByText('02/06/2026')).toBeInTheDocument();
    /* CONC-SUGESTOES-TABELA-01 — a linha da lista do Financeiro: o valor pelo `formatMoeda`; o subcentro no `title` da descrição */
    expect((linha.querySelector('td.celula-valor')?.textContent ?? '').replace(/\s/g, ' ')).toBe('-R$ 1.382,00');
    expect(within(linha).getByText('Ração de engorda').getAttribute('title')).toContain('Pecuária · Nutrição');
    expect(screen.getByTestId('procurar-historico-contagem')).toHaveTextContent('1 achado');
    expect(screen.getByTestId('procurar-historico-frase').className).toContain('bg-amber-50');
  });

  it('D1: banco sem nome → o campo vazio, a frase "o banco não trouxe o nome: digite", o Procurar travado e NADA sai sozinho', () => {
    render(<ProcurarNoHistorico clienteId="cli" movimento={{ data: '2026-10-05', historico: 'PIX ENVIADO', valor: -50 }} onCriarIgual={() => {}} />);
    expect(screen.getByTestId('procurar-historico-termo')).toHaveValue('');
    expect(screen.getByTestId('procurar-historico-frase')).toHaveTextContent('o banco não trouxe o nome: digite');
    expect(screen.getByTestId('procurar-historico-botao')).toBeDisabled();
    expect(M.rpc).not.toHaveBeenCalled();
  });

  it('CONC-SUGESTOES-V2 A: Sicredi pelo Open Finance — o campo nasce "NOME · CNPJ"; o nome vai em p_termo e os dígitos em p_documento', async () => {
    render(<ProcurarNoHistorico clienteId="cli" onCriarIgual={() => {}}
      movimento={{ data: '2026-11-10', historico: 'LIQUIDACAO BOLETO SICREDI 11222333000181 TRANSPORTADORA SINTETICA LTDA', valor: -6300 }} />);
    expect(screen.getByTestId('procurar-historico-termo')).toHaveValue('TRANSPORTADORA SINTETICA LTDA · 11.222.333/0001-81');
    expect(screen.queryByText('o banco não trouxe o nome: digite')).toBeNull();
    await waitFor(() => expect(M.rpc).toHaveBeenCalledTimes(1));
    expect(M.rpc.mock.calls[0][1]).toMatchObject({ p_termo: 'TRANSPORTADORA SINTETICA LTDA', p_documento: '11222333000181' });
  });

  it('CONC-SUGESTOES-V2 A: sem documento, p_documento nem vai (a busca de antes, igual)', async () => {
    render(<ProcurarNoHistorico clienteId="cli" movimento={MOV_BB} onCriarIgual={() => {}} />);
    await waitFor(() => expect(M.rpc).toHaveBeenCalledTimes(1));
    expect(M.rpc.mock.calls[0][1]).not.toHaveProperty('p_documento');
  });

  it('desmarcar um lugar muda o pedido; o período padrão é o seletor da casa ("desde jan/<ano>", sem fim); Enter procura', async () => {
    render(<ProcurarNoHistorico clienteId="cli" movimento={MOV_BB} onCriarIgual={() => {}} />);
    await screen.findByTestId('procurar-historico-achado'); /* a busca de abrir */
    M.rpc.mockClear();
    fireEvent.click(screen.getByTestId('procurar-onde-banco'));
    expect(screen.getByTestId('procurar-periodo')).toHaveTextContent('desde jan/2026');
    fireEvent.keyDown(screen.getByTestId('procurar-historico-termo'), { key: 'Enter' });
    await waitFor(() => expect(M.rpc).toHaveBeenCalledTimes(1));
    expect(M.rpc.mock.calls[0][1]).toMatchObject({ p_onde: ['descricao', 'fornecedor'], p_de: '2026-01-01', p_ate: null });
  });

  it('a recusa diz "Não consegui procurar" com "Tentar de novo" — nunca "nada achado"', async () => {
    M.rpc.mockResolvedValueOnce({ data: null, error: { message: 'boom' } }).mockResolvedValueOnce({ data: { total: 0, achados: [], resumo: null }, error: null });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<ProcurarNoHistorico clienteId="cli" movimento={MOV_BB} onCriarIgual={() => {}} />);
    fireEvent.click(screen.getByTestId('procurar-historico-botao'));
    expect(await screen.findByText(/Não consegui procurar: o banco recusou a busca/)).toBeInTheDocument();
    expect(screen.queryByText(/nada achado/)).toBeNull();
    fireEvent.click(screen.getByText('Tentar de novo'));
    expect(await screen.findByText('nada achado com "ZEBRALUX SINT"')).toBeInTheDocument();
  });

  it('"Criar igual" entrega o modelo do achado', async () => {
    const onCriarIgual = vi.fn();
    render(<ProcurarNoHistorico clienteId="cli" movimento={MOV_BB} onCriarIgual={onCriarIgual} />);
    fireEvent.click(screen.getByTestId('procurar-historico-botao'));
    fireEvent.click(await screen.findByTestId('procurar-criar-igual'));
    expect(onCriarIgual).toHaveBeenCalledWith({
      favorecido_id: 'f1', plano_conta_id: 'p1', subcentro: 'Nutrição', centro_custo: 'Pecuária', fazenda_id: 'fz1', descricao: 'Ração de engorda',
    });
  });

  /* CONC-SUGESTOES-TABELA-01 (ajustes 07:55 e 08:1x): a tabela no tamanho grande — linha de 26px, cabeçalho de 26px; o piso = as fixas (858) + 2 × 120 */
  it('LAYOUT FIXO: o quadro tem a altura de 6 linhas e piso de 848px (D-g); a frase é a 1ª linha DO QUADRO (o "…" com o title vale em tabela)', async () => {
    const { container } = render(<ProcurarNoHistorico clienteId="cli" movimento={MOV_BB} onCriarIgual={() => {}} />);
    const quadro = screen.getByTestId('procurar-historico-quadro');
    /* CONC-SUGESTOES-FONTE-01: cabeçalho 18 + 6 linhas de 19 (a lista do Financeiro) + 2 de borda; o piso cabe no modal a 1024/135% */
    expect(quadro.style.height).toBe('134px');
    expect(screen.getByTestId('procurar-historico-piso').style.minWidth).toBe('848px'); /* CONC-CRIAR-COM-NOTA-02 D-g: + Δ 118, Descrição/Fornecedor 2 × 60 (linha única) */
    /* com 1 achado o quadro não rola: o cabeçalho não fica preso (preso num quadro que não rola é vão no gate) */
    expect(container.querySelector('thead')?.className).not.toContain('sticky');
    fireEvent.click(screen.getByTestId('procurar-historico-botao'));
    const linha = await screen.findByTestId('procurar-historico-achado');
    const frase = screen.getByTestId('procurar-historico-frase');
    expect(frase.tagName).toBe('TD');
    expect(frase.className).toContain('truncate');
    /* CONC-SUGESTOES-FONTE-01: a faixa CURTA na linha, a frase inteira no title */
    expect(frase.textContent).toBe('Costuma ser Comércio Sintético de Rações Ltda · 7 vezes desde 03/02/2026');
    expect(frase.getAttribute('title')).toBe('O banco escreve "ZEBRALUX SINT"; o fornecedor costuma ser Comércio Sintético de Rações Ltda (7 vezes desde 03/02/2026).');
    /* P153b: a coluna "O que o banco disse" saiu — o texto do banco vai no `title` da descrição */
    expect(within(linha).queryByText(ACHADO.banco)).toBeNull();
    const desc = within(linha).getByText('Ração de engorda');
    /* CONC-CRIAR-COM-NOTA-02 D-g (Gabriel 18/11): LINHA ÚNICA — "…" com o inteiro no title (a quebra do UI-FONTE-GATE-01 saiu) */
    expect(desc.className).not.toContain('whitespace-normal');
    expect(desc.className).toContain('truncate');
    expect(desc.getAttribute('title')).toBe(`Ração de engorda\nPecuária · Nutrição\nO banco: ${ACHADO.banco}`);
  });
});
