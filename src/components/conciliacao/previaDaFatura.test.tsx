/**
 * CARTAO-FATURA-IMPORT-01 (mock aprovado 23/11 13:38, vista 1) — a prévia da fatura no painel do cartão: lê o PDF (linhas SINTÉTICAS
 * injetadas), o que já está no sistema e o histórico; mostra os grupos e a coluna "o que o sistema vai fazer".
 * CARTAO-FATURA-03 (mock aprovado 30/11; Chat 08:46) — a TABELA ÚNICA: chips com contagem, a conta que fecha, a conta e a fazenda REAIS na ✓,
 * e + lançar / ⇄ mover abrem o MODAL PADRÃO (falso aqui) preenchido pela linha — nada se grava na tabela; "Desfazer gravação" (a antiga) segue.
 */
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';

const banco = vi.hoisted(() => ({
  existentes: [] as Record<string, unknown>[], historico: [] as Record<string, unknown>[], falha: false, filtrosDoHistorico: [] as string[], escritas: 0, colunas: [] as string[],
}));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => {
      let ehHistorico = false;
      const q: Record<string, unknown> = {};
      for (const m of ['select', 'eq', 'gte', 'lte', 'not', 'limit', 'in', 'order']) q[m] = () => q;
      /* CARTAO-FATURA-03 — a janela lê paginado (`range`): a 1ª página traz tudo; os cartões vêm como ids */
      q.range = (de: number) => Promise.resolve(banco.falha ? { data: null, error: { message: 'falhou' } } : { data: de === 0 ? banco.existentes : [], error: null });
      q.select = (c: string) => { banco.colunas.push(c); return q; };
      q.or = (f: string) => { ehHistorico = true; banco.filtrosDoHistorico.push(f); return q; };
      for (const m of ['insert', 'update', 'delete', 'upsert']) q[m] = () => { banco.escritas += 1; return q; };
      q.then = (ok: (r: unknown) => unknown) => Promise.resolve(banco.falha && !ehHistorico /* só a leitura que COMPARA falha: o histórico não encobre */
        ? { data: null, error: { message: 'falhou' } }
        : { data: ehHistorico ? banco.historico : banco.existentes, error: null }).then(ok);
      return q;
    },
  },
}));
vi.mock('@/hooks/useFornecedoresDoCliente', () => ({
  leitorDeFornecedores: { ler: async () => [{ id: 'f-posto', nome: 'AUTO POSTO TREVO' }] },
}));
vi.mock('@/lib/financeiro/planoContasBuilder', async (original) => ({
  planoToClassificacoes: (await original<typeof import('@/lib/financeiro/planoContasBuilder')>()).planoToClassificacoes,
  loadContasDoPlanoDoCliente: async () => [{ id: 'p-comb', cliente_id: null, tipo_operacao: '2-Saídas', macro_custo: 'Custeio', grupo_custo: null,
    centro_custo: 'Veículos', subcentro: 'Combustível', escopo_negocio: null, ativo: true, ordem_exibicao: 1 }],
}));
vi.mock('@/lib/oc/leitura/linhasDoPdf', () => ({ extrairLinhasPdf: async () => ({ linhas: [], paginas: 0, temTexto: false }) }));
vi.mock('@/contexts/FazendaContext', () => ({
  useFazenda: () => ({ fazendas: [{ id: 'faz-a', nome: 'Fazenda Exemplo A' }, { id: 'faz-adm', nome: 'Administrativo' }] }),
}));

/* o MODAL PADRÃO (falso): guarda o que recebeu; o Salvar chama o `onSave` dele */
const modal = vi.hoisted(() => ({ props: null as null | Record<string, unknown> }));
vi.mock('@/components/financeiro-v2/LancamentoV2Dialog', () => ({
  LancamentoV2Dialog: (p: Record<string, unknown>) => { modal.props = p; return <div data-testid="modal-padrao" data-aberto={String(p.open)} />; },
}));
const fin = vi.hoisted(() => ({
  loadContas: () => {}, loadClassificacoes: () => {}, loadFornecedores: () => {}, loadSafras: () => {}, criarFornecedor: () => {},
  contasBancarias: [{ id: 'este-cartao' }], classificacoes: [{ id: 'p-comb' }], fornecedores: [], safras: [],
  buscarLancamentoPorId: async (id: string) => ({ id, conta_bancaria_id: 'outro-cartao', data_vencimento: '2031-10-10', valor: 90, descricao: 'Loja do outro cartao' }),
  criarLancamento: async () => true, editarLancamento: async () => true,
}));
vi.mock('@/hooks/useFinanceiroV2', async (original) => ({
  ...(await original<typeof import('@/hooks/useFinanceiroV2')>()), useFinanceiroV2: () => fin, notificarLancamentosMudaram: () => {},
}));

import { PreviaDaFatura, cabecalhoDaFatura, FRASE_DO_MODAL } from './PreviaDaFatura';
import { FRASE_FALHOU, FRASE_NAO_LI, FRASE_SEM_TEXTO } from '@/hooks/usePreviaDaFatura';
import type { FaturaApi, GravacaoViva } from '@/lib/financeiro/cartao/faturaApi';

/* a API do gravar (falsa): o que cada chamada respondeu e o que recebeu */
const fatura = vi.hoisted(() => ({ viva: null as GravacaoViva | null, gravar: [] as unknown[], desfazer: [] as unknown[] }));
const api: FaturaApi = {
  gravar: vi.fn(async () => ({ ok: true as const, dados: fatura.gravar.shift() })),
  desfazer: vi.fn(async () => ({ ok: true as const, dados: fatura.desfazer.shift() })),
  gravacaoViva: vi.fn(async () => ({ ok: true as const, dados: fatura.viva })),
};

const FATURA = [
  'Fulano de Tal', 'OUROCARD VISA | Final 1234', 'Vencimento', '16/10/2031 | Pagamentos/Créditos | R$ -1.000,00',
  'Fatura fechada em | 05/10/2031', 'Data | Descrição | País | Valor', 'SALDO FATURA ANTERIOR | BR | R$ 1.000,00',
  'Pagamentos/Créditos', '16/09 | PGTO DEBITO CONTA 0001 000000001 200 | BR | R$ -1.000,00',
  'Serviços',
  '04/09 | POSTO TREVO | CAMPO GRANDE | BR | R$ 156,00',
  '10/09 | LOJA DO OUTRO CARTAO | CAMPO GRANDE | BR | R$ 90,00',
  '12/09 | PAPELARIA NOVA | CAMPO GRANDE | BR | R$ 40,00',
  'Total da Fatura | R$ 286,00',
];
const linhas = (l: string[]) => async () => ({ linhas: l, paginas: 1, temTexto: true });
const ARQ = new File(['%PDF'], 'fatura.pdf', { type: 'application/pdf' });
const nomeDaConta = (id: string) => ({ 'outro-cartao': 'Cartão Infinite' }[id] ?? id);

const LIDO = '2031-10-01T10:00:00.123456+00:00';
beforeEach(() => {
  modal.props = null;
  banco.falha = false; banco.filtrosDoHistorico = []; banco.escritas = 0; banco.colunas = [];
  banco.existentes = [{ id: 'l1', conta_bancaria_id: 'outro-cartao', data_vencimento: '2031-10-10', data_competencia: '2031-09-10', valor: 90,
    descricao: 'Loja do outro cartao', favorecido_id: null, status_transacao: 'realizado', tipo_operacao: '2-Saídas', plano_conta_id: 'p-comb', fazenda_id: 'faz-a',
    updated_at: LIDO }];
  banco.historico = [
    { id: 'h1', conta_bancaria_id: 'cc', data_vencimento: '2031-05-01', data_competencia: '2031-05-01', valor: 100, descricao: 'abastecer',
      favorecido_id: 'f-posto', status_transacao: 'realizado', tipo_operacao: '2-Saídas', plano_conta_id: 'p-comb', fazenda_id: 'faz-a' },
  ];
  fatura.viva = null; fatura.gravar = []; fatura.desfazer = [];
  vi.mocked(api.gravar).mockClear(); vi.mocked(api.desfazer).mockClear();
});

const montar = (l = linhas(FATURA)) => {
  const aoVoltar = vi.fn();
  render(<div style={{ display: 'grid', gridTemplateRows: '40px 500px 52px', width: 550 }}>
    <PreviaDaFatura clienteId="cli" contaId="este-cartao" arquivo={ARQ} nomeDaConta={nomeDaConta} aoVoltar={aoVoltar} lerLinhas={l} api={api} />
  </div>);
  return { aoVoltar, l };
};

describe('a prévia da fatura no painel do cartão', () => {
  it('P1 a TABELA ÚNICA: todas as linhas, os chips com a contagem, a conta que fecha; ⇄ mostra a conta e a fazenda REAIS do lançamento', async () => {
    montar();
    await screen.findByTestId('fatura-grupos');
    const n = (g: string) => screen.getByTestId(`fatura-grupo-${g}`).textContent;
    expect(['todas', 'ja_lancado', 'mover', 'ajustar', 'lancar', 'encargos', 'pagamento'].map(n))
      .toEqual(['Todas 4', '✓ já lançado 0', '⇄ mover 1', 'Δ ajustar 0', '+ lançar 2', 'encargos 0', 'pagamento 1']);
    expect(screen.getByTestId('fatura-grupo-todas').getAttribute('data-ligado')).toBe('sim');
    expect(screen.getAllByTestId('fatura-linha').map((l) => l.getAttribute('data-situacao'))).toEqual(['pagamento', 'lancar', 'mover', 'lancar']);
    expect(screen.getByTestId('fatura-cabecalho').textContent).toBe('final 1234 · fechou 05/10/2031 · vence 16/10/2031 · total R$ 286,00');
    expect(screen.getByTestId('fatura-conta-fecha').getAttribute('data-fecha')).toBe('sim');
    expect(screen.getByTestId('fatura-conta-fecha').textContent).toContain('fatura 286,00 ✓ fecha');
    const mover = screen.getAllByTestId('fatura-linha')[2];
    expect(within(mover).getAllByRole('cell').slice(0, 6).map((c) => c.textContent))
      .toEqual(['10/09/2031', 'LOJA DO OUTRO CARTAO CAMPO GRANDE', '—', 'Combustível', 'Fazenda Exemplo A', '90,00']);
    expect(within(mover).getByTestId('fatura-linha-info').getAttribute('title'))
      .toBe('Está lançado em Cartão Infinite (venc. 10/10/2031) — ⇄ mover abre o lançamento com este cartão e o venc. 16/10/2031.');
    expect(screen.getByTestId('fatura-rodape').textContent).toBe('4 linhas · ✓ 0 · faltam 2 lançar · 1 mover');
    expect(screen.getByTestId('fatura-motivo').textContent).toBe(FRASE_DO_MODAL);
    /* NADA em lote e nada na linha: sem "Gravar", sem faixa de escolha */
    expect(screen.queryByTestId('fatura-gravar')).toBeNull();
    expect(screen.queryByTestId('fatura-escolha')).toBeNull();
  });

  it('P2 o chip filtra; a busca filtra; a sugestão do histórico (conta e fazenda) aparece em azul, dita no title; a data é dd/mm/aaaa', async () => {
    montar();
    fireEvent.click(await screen.findByTestId('fatura-grupo-lancar'));
    expect(screen.getAllByTestId('fatura-linha')).toHaveLength(2);
    fireEvent.change(screen.getByTestId('fatura-busca'), { target: { value: 'posto' } });
    const l = screen.getByTestId('fatura-linha');
    expect(within(l).getAllByRole('cell').slice(0, 6).map((c) => c.textContent))
      .toEqual(['04/09/2031', 'POSTO TREVO CAMPO GRANDE', '—', 'Combustível', 'Fazenda Exemplo A', '156,00']);
    expect(within(l).getByTestId('fatura-linha-conta').className).toContain('text-[#1f56b8]');
    expect(within(l).getByTestId('fatura-linha-conta').getAttribute('title')).toBe('Combustível (sugestão do histórico: confirme no modal)');
    expect(banco.filtrosDoHistorico[0]).toContain('favorecido_id.in.(f-posto)');
  });

  it('P3 + lançar abre o MODAL PADRÃO (Novo) preenchido pela linha; o Salvar cria pelo gravador de sempre e a fatura é relida; nada grava antes', async () => {
    const criar = vi.spyOn(fin, 'criarLancamento');
    const { l } = montar(vi.fn(linhas(FATURA)));
    fireEvent.click(await screen.findByTestId('fatura-grupo-lancar'));
    fireEvent.click(within(screen.getAllByTestId('fatura-linha')[0]).getByTestId('fatura-linha-abrir'));
    expect((await screen.findByTestId('modal-padrao')).getAttribute('data-aberto')).toBe('true');
    expect(modal.props?.lancamento).toBeNull();
    expect(modal.props?.prefill).toEqual({ conta_bancaria_id: 'este-cartao', valor: 156, data_competencia: '2031-09-04', data_vencimento: '2031-10-16',
      descricao: 'POSTO TREVO CAMPO GRANDE', tipo_operacao: '2-Saídas', status_transacao: 'programado', forma_pagamento: 'Cartão de crédito',
      plano_conta_id: 'p-comb', fazenda_id: 'faz-a' });
    expect(banco.escritas).toBe(0);
    expect(api.gravar).not.toHaveBeenCalled();
    const onSave = modal.props?.onSave;
    if (typeof onSave !== 'function') throw new Error('sem onSave');
    await onSave({ descricao: 'x' }, undefined);
    expect(criar).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByTestId('modal-padrao')).toBeNull());
    await waitFor(() => expect(l).toHaveBeenCalledTimes(2));
  });

  it('P4 a leitura do sistema FALHOU: a frase e "Tentar de novo" — nunca a lista vazia (que daria tudo "lançar")', async () => {
    banco.falha = true;
    montar();
    expect((await screen.findByTestId('fatura-erro')).textContent).toContain(FRASE_FALHOU);
    expect(screen.queryByTestId('fatura-grupos')).toBeNull();
    banco.falha = false;
    fireEvent.click(screen.getByTestId('fatura-tentar'));
    await screen.findByTestId('fatura-grupos');
  });

  it('P5 PDF sem texto e PDF que não é fatura Ourocard: dizem o porquê; cancelar volta', async () => {
    const a = montar(async () => ({ linhas: [], paginas: 1, temTexto: false }));
    expect((await screen.findByTestId('fatura-nao-li')).textContent).toBe(FRASE_SEM_TEXTO);
    fireEvent.click(screen.getByTestId('fatura-voltar'));
    expect(a.aoVoltar).toHaveBeenCalled();
  });
  it('P6 PDF com texto que não é a fatura', async () => {
    montar(linhas(['Extrato da conta corrente', 'Saldo | R$ 10,00']));
    expect((await screen.findByTestId('fatura-nao-li')).textContent).toBe(FRASE_NAO_LI);
  });

  it('P7 o cabeçalho sai da regra pura', () => {
    expect(cabecalhoDaFatura({ produto: null, finalCartao: null, titular: null, vencimento: null, fechamento: null, totalCent: null, saldoAnteriorCent: null,
      linhas: [], somaConfere: false, avisos: [] })).toBe('fechou — · vence — · total R$ —');
  });

  it('P8 o nome da conta chega como função NOVA a cada render: não dispara outra leitura', async () => {
    const ler = vi.fn(linhas(FATURA));
    const { rerender } = render(<PreviaDaFatura clienteId="cli" contaId="este-cartao" arquivo={ARQ} nomeDaConta={(id) => id} aoVoltar={() => {}} lerLinhas={ler} api={api} />);
    await screen.findByTestId('fatura-grupos');
    rerender(<PreviaDaFatura clienteId="cli" contaId="este-cartao" arquivo={ARQ} nomeDaConta={(id) => `${id}!`} aoVoltar={() => {}} lerLinhas={ler} api={api} />);
    await waitFor(() => expect(ler).toHaveBeenCalledTimes(1));
  });
});

describe('CARTAO-FATURA-GRAVAR — gravar e desfazer pela prévia', () => {
  const okSim = (o: Record<string, unknown> = {}) => ({ ok: true, simulado: true, gravacao_id: null, lancar: 1, mover: 1, ajustar: 0, soma: 246, itens: [], ...o });
  const pedidoDa = (i: number) => vi.mocked(api.gravar).mock.calls[i];

  it('G1 ⇄ mover (clicar na LINHA) abre o lançamento EXISTENTE no modal padrão, com este cartão e o venc. da fatura; o Salvar EDITA', async () => {
    const editar = vi.spyOn(fin, 'editarLancamento');
    montar();
    fireEvent.click(await screen.findByTestId('fatura-grupo-mover'));
    fireEvent.click(screen.getByTestId('fatura-linha'));
    await waitFor(() => expect(screen.getByTestId('modal-padrao').getAttribute('data-aberto')).toBe('true'));
    expect(modal.props?.lancamento).toMatchObject({ id: 'l1', conta_bancaria_id: 'este-cartao', data_vencimento: '2031-10-16', valor: 90 });
    expect(modal.props?.prefill).toBeUndefined();
    const onSave = modal.props?.onSave;
    if (typeof onSave !== 'function') throw new Error('sem onSave');
    await onSave({ descricao: 'x' }, 'l1');
    expect(editar).toHaveBeenCalledWith('l1', { descricao: 'x' });
  });

  it('G2 ✓ e ⇢ não abrem nada (só o ⓘ com a frase); o pagamento diz Transferência', async () => {
    montar();
    fireEvent.click(await screen.findByTestId('fatura-grupo-pagamento'));
    const l = screen.getByTestId('fatura-linha');
    fireEvent.click(l);
    expect(screen.queryByTestId('modal-padrao')).toBeNull();
    expect(within(l).queryByTestId('fatura-linha-abrir')).toBeNull();
    expect(within(l).getByTestId('fatura-linha-conta').textContent).toBe('Transferência');
    expect(within(l).getByTestId('fatura-linha-info').getAttribute('title')).toBe('Pagamento da fatura = transferência: casa com o débito no banco, nunca é saída.');
  });

  it('G6 "Desfazer gravação" (a fatura gravada): motivo obrigatório → a prévia ("N voltam · M ficam") → Desfazer → relê', async () => {
    fatura.viva = { id: 'g1', feitaEm: '2031-10-20T13:00:00+00:00' };
    fatura.desfazer = [{ ok: true, simulado: true, voltaram: 2, ficaram: [{ ordem: 3, motivo: 'mudou', frase: 'mudou depois' }] }, { ok: true, simulado: false, voltaram: 2, ficaram: [] }];
    const { l } = montar(vi.fn(linhas(FATURA)));
    expect((await screen.findByTestId('fatura-gravada')).textContent).toBe('gravada em 20/10/2031 · Desfazer gravação');
    fireEvent.click(screen.getByTestId('fatura-desfazer'));
    const prever = screen.getByTestId('fatura-prever-desfazer');
    expect(prever).toBeDisabled();
    fireEvent.change(screen.getByTestId('fatura-motivo-desfazer'), { target: { value: 'fatura errada' } });
    fireEvent.click(prever);
    expect((await screen.findByTestId('fatura-rodape')).textContent).toBe('Desfazer: 2 linhas voltam · 1 fica (mudaram depois)');
    expect(vi.mocked(api.desfazer).mock.calls[0]).toEqual(['g1', 'fatura errada', true]);
    fireEvent.click(screen.getByTestId('fatura-confirmar-desfazer'));
    await waitFor(() => expect(screen.getByTestId('fatura-rodape').textContent).toBe('Desfeita: 2 linhas voltam'));
    expect(vi.mocked(api.desfazer).mock.calls[1]).toEqual(['g1', 'fatura errada', false]);
    await waitFor(() => expect(l).toHaveBeenCalledTimes(2));
  });
});
