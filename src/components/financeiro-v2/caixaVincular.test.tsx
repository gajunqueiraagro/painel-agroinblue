/**
 * CAIXA-VINCULAR-01 (mocks aprovados pelo Gabriel 28/11 06:03) — "Vincular a um lançamento…" em toda linha; a linha mostra PARA ONDE vai
 * (o lançamento sugerido: data, valor, status e o porquê no title); "Anexar" num clique SÓ com UMA sugestão exata; no modal NADA vem
 * escolhido; o Desfazer do 'vinculado' tira o anexo (cancelado com motivo) e devolve a linha. Banco FALSO, dados inventados.
 */
import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';

vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: vi.fn(), from: vi.fn(() => ({ select: () => ({ eq: () => ({ eq: () => ({ order: async () => ({ data: [] }) }) }) }) })), storage: { from: vi.fn() } } }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { CaixaDeBoletosDialog } from './CaixaDeBoletosDialog';
import { respostaDeEntrar, listaDaCaixa, type CaixaApi } from '@/lib/financeiro/boleto/caixaApi';
import type { ParcelaApi } from '@/lib/financeiro/boleto/boletoDaParcela';
import { entradaDaLinha, type EntradaEmailApi } from '@/lib/financeiro/boleto/entradaEmailApi';
import { FRASE_PDF_IMAGEM, MOTIVO_DO_VINCULO_DESFEITO, type LeituraDaCaixa, type LerArquivoDaCaixa, type VinculoApi } from '@/hooks/useCaixaDeBoletos';
import type { LancamentoParaVincular } from '@/lib/financeiro/boleto/vincularDaCaixa';
import { alvosFalsos, confirmarNaCaixa } from '@/test/confirmarNaCaixa';

const COD = '7'.repeat(44);
const LINHA = '7'.repeat(47);
const CNPJ = '12345678000190';
const ler = vi.fn<LerArquivoDaCaixa>(async (bytes) => {
  const nome = new TextDecoder().decode(bytes);
  if (nome === 'boleto-antigo.pdf') {
    return { k: 'boletos', boletos: [{ ok: true, codigo_barras: COD, linha: LINHA, tipo: 'bancario', banco: '748', valor: 550, vencimento: '2025-01-06' }],
      beneficiario: { nome: 'ST Repro', documento: CNPJ, confira: false }, pagador: { nome: null, documento: null, confira: false } };
  }
  if (nome === 'fatura.pdf') {
    return { k: 'fatura', fatura: { tipo: 'energia', chave: '50261115413826000150660020202965201051064877', concessionaria: { nome: 'ENERGISA MS', cnpj: '15.413.826/0001-50' },
      numero: '296520', serie: '002', referencia: '2026-11', vencimento: '2026-12-16', valor: 61.29, uc: null, medidor: null, titular: null, endereco: null,
      consumoKwh: null, leitura: null, debitoAutomatico: null, linhaDigitavel: '83600000000-0 61290000000-1' } };
  }
  if (nome === 'BOLETO19954.PDF') return { k: 'nada', frase: FRASE_PDF_IMAGEM };
  return { k: 'nada', frase: 'Sem linha digitável nem chave de nota.' };
});
/* OCR-BOLETO-IMAGEM-01: o OCR falso lê o boleto escaneado do Berrante (19954, R$ 85,07, venc 24/12/2026) */
const lerImagem = vi.fn(async (): Promise<LeituraDaCaixa> => ({ k: 'boletos',
  boletos: [{ ok: true, codigo_barras: '8'.repeat(44), linha: '8'.repeat(47), tipo: 'bancario', banco: '001', valor: 85.07, vencimento: '2026-12-24' }],
  beneficiario: { nome: 'Berrante', documento: null, confira: true }, pagador: { nome: null, documento: null, confira: false } }));
const lanc = (o: Partial<LancamentoParaVincular>): LancamentoParaVincular => ({
  id: 'l1', descricao: 'Locação de copiadora jan/25', fornecedor: 'ST Repro', documento: CNPJ, valor: 550, vencimento: '2025-01-03',
  pagamento: '2025-01-03', status: 'realizado', conta: 'Sicredi', fazendaCodigo: 'PUR', fazendaNome: 'Faz. Pureza', ...o,
});

let estadoDaFolha: 'a_ler' | 'vinculado';
let perto: LancamentoParaVincular[];
const emailBoleto = () => entradaDaLinha({ id: 'e1', mensagem_id: '<m1@x>', remetente: 'ST <s@x.com>', assunto: 'Boleto', recebido_em: '2026-11-27T12:00:00Z',
  tipo: 'pdf', tamanho_bytes: 10, storage_path: 'cli/entrada/e1', arquivo_nome: 'boleto-antigo.pdf', estado: 'a_ler' });
const emailFolha = () => entradaDaLinha({ id: 'e2', mensagem_id: '<m2@x>', remetente: 'Contador <c@x.com>', assunto: 'Folha', recebido_em: '2026-11-27T13:00:00Z',
  tipo: 'pdf', tamanho_bytes: 10, storage_path: 'cli/entrada/e2', arquivo_nome: 'folha analitica.pdf', estado: estadoDaFolha,
  lancamento_id: estadoDaFolha === 'vinculado' ? 'lX' : null, lido_em: estadoDaFolha === 'vinculado' ? '2026-11-28T09:00:00Z' : null });

let api: { [K in keyof CaixaApi]: Mock<CaixaApi[K]> };
let parcela: { [K in keyof ParcelaApi]-?: Mock<NonNullable<ParcelaApi[K]>> };
let entrada: { [K in keyof EntradaEmailApi]: Mock<EntradaEmailApi[K]> };
let vinculo: { [K in keyof VinculoApi]-?: Mock<NonNullable<VinculoApi[K]>> };
let lista: Mock<(c: string, f: unknown) => Promise<{ ok: true; valor: LancamentoParaVincular[] }>>;
beforeEach(() => {
  estadoDaFolha = 'a_ler';
  perto = [lanc({})];
  api = {
    lista: vi.fn<CaixaApi['lista']>(async () => ({ ok: true, dados: listaDaCaixa({ contadores: {}, itens: [] }) })),
    entrar: vi.fn<CaixaApi['entrar']>(async (_c, _l, simular) => ({ ok: true, dados: respostaDeEntrar({
      ok: true, simulado: simular, ja_existe: false, id: simular ? null : 'g9', storage_path: null, avisos: [], candidatos: [],
    }) })),
    subirArquivo: vi.fn<CaixaApi['subirArquivo']>(async () => ({ ok: true, dados: true })),
    documentosDosTitulares: vi.fn<CaixaApi['documentosDosTitulares']>(async () => ({ ok: true, dados: [] })),
    marcar: vi.fn<CaixaApi['marcar']>(async () => ({ ok: true, dados: true })),
    registrarDocumento: vi.fn<CaixaApi['registrarDocumento']>(async () => ({ ok: true, dados: 'gravado' })),
  };
  parcela = {
    entrar: api.entrar, subirArquivo: api.subirArquivo,
    ligar: vi.fn<ParcelaApi['ligar']>(async () => ({ ok: true, dados: { ok: true } })),
    boletoDoLancamento: vi.fn<ParcelaApi['boletoDoLancamento']>(async () => ({ ok: true, dados: null })),
    programar: vi.fn<NonNullable<ParcelaApi['programar']>>(async () => ({ ok: true, dados: { ok: true, jaEstava: false, mudaValor: false } })),
    desprogramar: vi.fn<NonNullable<ParcelaApi['desprogramar']>>(async () => ({ ok: true, dados: { ok: true, jaEstava: false, mudaValor: false } })),
    trocar: vi.fn<NonNullable<ParcelaApi['trocar']>>(async () => ({ ok: true, dados: { ok: true, jaEstava: false, mudaValor: false } })),
  };
  entrada = {
    endereco: vi.fn<EntradaEmailApi['endereco']>(async () => ({ ok: true, dados: { dominio: 'x', endereco: null, criadoEm: null } })),
    gerar: vi.fn<EntradaEmailApi['gerar']>(), revogar: vi.fn<EntradaEmailApi['revogar']>(),
    todas: vi.fn<EntradaEmailApi['todas']>(async () => ({ ok: true, dados: [emailBoleto(), emailFolha()] })),
    baixar: vi.fn<EntradaEmailApi['baixar']>(async (c) => ({ ok: true, dados: new Blob([c.endsWith('e1') ? 'boleto-antigo.pdf' : 'folha.pdf']) })),
    ignorar: vi.fn<EntradaEmailApi['ignorar']>(async () => ({ ok: true, dados: true })),
    voltar: vi.fn<EntradaEmailApi['voltar']>(async (id) => { if (id === 'e2') estadoDaFolha = 'a_ler'; return { ok: true, dados: true }; }),
    resolver: vi.fn<EntradaEmailApi['resolver']>(async (id, est) => { if (id === 'e2' && est === 'vinculado') estadoDaFolha = 'vinculado'; return { ok: true, dados: true }; }),
    notasNoSistema: vi.fn<EntradaEmailApi['notasNoSistema']>(async () => ({ ok: true, dados: {} })),
  };
  vinculo = {
    documentoDoArquivo: vi.fn<VinculoApi['documentoDoArquivo']>(async () => ({ ok: true, valor: 'd1' })),
    cancelarDocumento: vi.fn<VinculoApi['cancelarDocumento']>(async () => ({ ok: true, valor: true })),
    aplicarDocumento: vi.fn<NonNullable<VinculoApi['aplicarDocumento']>>(async () => ({ ok: true, valor: { ok: true, jaEstava: false, frase: null } })),
    desfazerDocumento: vi.fn<NonNullable<VinculoApi['desfazerDocumento']>>(async () => ({ ok: true, valor: true })),
    preencherCnpj: vi.fn<NonNullable<VinculoApi['preencherCnpj']>>(async () => ({ ok: true, valor: true })),
  };
  lista = vi.fn(async () => ({ ok: true as const, valor: [lanc({}), lanc({ id: 'lX', descricao: 'Folha nov/26', fornecedor: 'Funcionários', documento: null, valor: 3200, vencimento: '2026-12-05', pagamento: null, status: 'previsto' })] }));
  if (!Blob.prototype.arrayBuffer) {
    Blob.prototype.arrayBuffer = function (this: Blob) {
      return new Promise<ArrayBuffer>((ok) => { const r = new FileReader(); r.onload = () => ok(r.result instanceof ArrayBuffer ? r.result : new ArrayBuffer(0)); r.readAsArrayBuffer(this); });
    };
  }
});

const montar = (aoAbrirLancamento?: (id: string) => void) => render(<CaixaDeBoletosDialog clienteId="cli" clienteNome="Cliente Teste" api={api} parcela={parcela} ler={ler} lerImagem={lerImagem} entrada={entrada}
  hoje="2026-11-28" aoFechar={() => {}} intervaloMs={0}
  vincular={{ perto: async () => ({ ok: true, valor: perto }), lista, vinculo, alvos: alvosFalsos }} aoAbrirLancamento={aoAbrirLancamento} />);
const linhaCom = (t: RegExp) => screen.getAllByTestId('linha-da-caixa').find((x) => t.test(x.textContent ?? ''));
const pronto = () => waitFor(() => {
  expect(screen.queryAllByText(/^(procurando|lendo)/)).toHaveLength(0);
  expect(linhaCom(/boleto-antigo/)).toBeTruthy();
  expect(linhaCom(/folha analitica/)).toBeTruthy();
}, { timeout: 5000 });

describe('CAIXA-VINCULAR-01 — a linha diz para onde vai; nada escolhido sozinho; desfaz', () => {
  it('B1 o boleto antigo JÁ PAGO: a linha mostra "pago 03/01/2025" + o lançamento (title com o porquê) e "Anexar" liga a ELE', async () => {
    montar();
    await pronto();
    await waitFor(() => expect(within(linhaCom(/boleto-antigo/) ?? document.body).getByTestId('acao-anexar')).toBeTruthy(), { timeout: 4000 });
    const l = linhaCom(/boleto-antigo/) ?? document.body;
    const ns = within(l).getByTestId('no-sistema');
    expect(ns.textContent).toMatch(/pago 03\/01\/2025/);
    expect(ns.getAttribute('title')).toMatch(/mesmo CNPJ · valor exato · −3 d/);
    fireEvent.click(within(l).getByTestId('acao-anexar'));
    await confirmarNaCaixa();
    await waitFor(() => expect(parcela.ligar).toHaveBeenCalledWith('g9', ['l1'], false));
  });

  it('B2 dois exatos iguais = SEM "Anexar" (mutação: o 1º vencia); o "Vincular…" está em TODA linha com arquivo', async () => {
    perto = [lanc({}), lanc({ id: 'l2' })];
    montar();
    await pronto();
    await waitFor(() => expect(within(linhaCom(/boleto-antigo/) ?? document.body).getByTestId('no-sistema').textContent).toMatch(/pago 03/), { timeout: 4000 });
    expect(within(linhaCom(/boleto-antigo/) ?? document.body).queryByTestId('acao-anexar')).toBeNull();
    expect(within(linhaCom(/boleto-antigo/) ?? document.body).getByTestId('acao-vincular-a-lancamento')).toBeTruthy();
    expect(within(linhaCom(/folha analitica/) ?? document.body).getByTestId('acao-vincular-a-lancamento')).toBeTruthy();
  });

  it('B3 o modal: NENHUM escolhido ao abrir (Anexar desligado); escolher anexa o arquivo ao lançamento e resolve como "vinculado"', async () => {
    montar();
    await pronto();
    fireEvent.click(within(linhaCom(/folha analitica/) ?? document.body).getByTestId('acao-vincular-a-lancamento'));
    const m = await screen.findByTestId('vincular-a-lancamento');
    /* Chat 10:27: abre em A PAGAR (a situação vai ao banco) e o arquivo sem leitura DIZ isso no topo */
    await waitFor(() => expect(lista).toHaveBeenCalledWith('cli', expect.objectContaining({ situacao: 'a_pagar' })));
    expect(within(m).getByTestId('vincular-nao-lido').textContent).toContain('Não consegui ler este boleto');
    expect(document.activeElement?.getAttribute('data-testid')).toBe('vincular-busca');
    fireEvent.click(within(m).getByRole('button', { name: 'Todos' }));
    await waitFor(() => expect(within(m).getAllByTestId('vincular-candidato').length).toBe(2), { timeout: 4000 });
    /* PADRAO-UI seção 3 (Gabriel 10:25): a ordem das colunas */
    expect(within(m).getAllByRole('columnheader').map((h) => (h.textContent ?? '').trim()).filter(Boolean))
      .toEqual(['Comp.', 'Venc.', 'Pgto.', 'Descrição', 'Fornecedor', 'Conta', 'Faz.', 'NF', 'Parc.', 'Valor', 'Situação', 'Δ valor', 'Por quê i']);
    /* STATUS-COR-UNICA-01 (Chat 01/12 08:38/08:40): a Faz. com o CÓDIGO (o nome no title) e o status pelo rótulo do Financeiro (a cor da lista
       de Lançamentos: realizado = a pílula verde), nunca o texto cru; o valor "R$ 0.000,00" */
    const primeira = within(m).getAllByTestId('vincular-candidato')[0];
    expect(within(primeira).getByTestId('vincular-faz').textContent).toBe('PUR');
    expect(within(primeira).getByTestId('vincular-faz').getAttribute('title')).toBe('Faz. Pureza');
    const st = within(primeira).getByTestId('vincular-status').querySelector('[data-status]');
    expect(st?.getAttribute('data-status')).toBe('realizado');
    expect(st?.className).toMatch(/bg-|text-/);
    expect(primeira.textContent).toContain('R$\u00a0550,00');
    expect(within(m).getAllByTestId('vincular-candidato').map((c) => c.getAttribute('aria-checked'))).toEqual(['false', 'false']);
    expect(within(m).getByTestId('vincular-anexar').hasAttribute('disabled')).toBe(true);
    fireEvent.click(within(m).getAllByTestId('vincular-candidato').find((c) => c.getAttribute('data-id') === 'lX') ?? m);
    fireEvent.click(within(m).getByTestId('vincular-anexar'));
    await confirmarNaCaixa();
    await waitFor(() => expect(entrada.resolver).toHaveBeenCalledWith('e2', 'vinculado', null, 'lX'));
    expect(api.registrarDocumento).toHaveBeenCalledWith('cli', 'lX', expect.objectContaining({ url: 'cli/entrada/e2', especie: 'outro' }));
    expect(api.registrarDocumento.mock.invocationCallOrder[0]).toBeLessThan(entrada.resolver.mock.invocationCallOrder[0]);
    expect(parcela.ligar).not.toHaveBeenCalled();
  });

  it('B4 Desfazer o "vinculado" em Resolvidos: o anexo sai do lançamento (cancelado com o motivo) ANTES de a linha voltar (mutação: sem cancelar)', async () => {
    estadoDaFolha = 'vinculado';
    montar();
    fireEvent.click(await screen.findByRole('button', { name: /^Resolvidos 1/ }, { timeout: 5000 }));
    const r = await screen.findByTestId('linha-resolvida');
    expect(within(r).getAllByTestId('selo-da-caixa').map((s) => s.textContent)).toContain('Anexado');
    fireEvent.click(within(r).getByTestId('desfazer-resolvido'));
    await waitFor(() => expect(entrada.voltar).toHaveBeenCalledWith('e2'));
    expect(vinculo.documentoDoArquivo).toHaveBeenCalledWith('cli', 'lX', 'cli/entrada/e2');
    expect(vinculo.cancelarDocumento).toHaveBeenCalledWith('cli', 'd1', MOTIVO_DO_VINCULO_DESFEITO);
    expect(vinculo.cancelarDocumento.mock.invocationCallOrder[0]).toBeLessThan(entrada.voltar.mock.invocationCallOrder[0]);
  });

  it('B5 (113640) Anexar o boleto num lançamento A PAGAR o PROGRAMA: prévia e depois grava (programado, venc e valor do documento)', async () => {
    perto = [lanc({ status: 'previsto', pagamento: null })];
    montar();
    await pronto();
    await waitFor(() => expect(within(linhaCom(/boleto-antigo/) ?? document.body).getByTestId('acao-anexar')).toBeTruthy(), { timeout: 4000 });
    fireEvent.click(within(linhaCom(/boleto-antigo/) ?? document.body).getByTestId('acao-anexar'));
    await confirmarNaCaixa();
    await waitFor(() => expect(parcela.programar).toHaveBeenCalledWith('g9', 'l1', false, false));
    expect(parcela.programar).toHaveBeenNthCalledWith(1, 'g9', 'l1', false, true);
    expect(parcela.ligar.mock.invocationCallOrder[0]).toBeLessThan(parcela.programar.mock.invocationCallOrder[0]);
  });

  it('B6 (113640) valor diferente: NADA muda em silêncio — o minimodal mostra documento × lançamento e só "Programar com o valor" grava', async () => {
    parcela.programar.mockImplementation(async (_b, _l, aceitar) => (aceitar ? { ok: true, dados: { ok: true, jaEstava: false, mudaValor: true } }
      : { ok: true, dados: { ok: false, motivo: 'valor_diferente', frase: 'O documento é R$ 550,00 e o lançamento R$ 520,00.', valorDocumento: 550, valorLancamento: 520 } }));
    lista.mockImplementation(async () => ({ ok: true as const, valor: [lanc({ valor: 520, status: 'previsto', pagamento: null })] }));
    perto = [];
    montar();
    await pronto();
    fireEvent.click(within(linhaCom(/boleto-antigo/) ?? document.body).getByTestId('acao-vincular-a-lancamento'));
    const m = await screen.findByTestId('vincular-a-lancamento');
    fireEvent.click(await within(m).findByTestId('vincular-candidato', {}, { timeout: 4000 }));
    fireEvent.click(within(m).getByTestId('vincular-anexar'));
    await confirmarNaCaixa();
    const c = await screen.findByTestId('confirmar-valor-do-documento', {}, { timeout: 4000 });
    expect(within(c).getByTestId('valor-do-documento').textContent).toBe('550,00');
    expect(parcela.programar).not.toHaveBeenCalledWith('g9', 'l1', expect.anything(), false);
    fireEvent.click(within(c).getByTestId('trocar-valor'));
    await waitFor(() => expect(parcela.programar).toHaveBeenCalledWith('g9', 'l1', true, false));
  });

  it('B7 (Chat 08:12) a guia do INSS GUARDADA (arrecadação, Receita Federal, 3.121,00): selo "Guia", "Vincular…" e o modal SEM filtro de valor', async () => {
    api.lista.mockImplementation(async () => ({ ok: true, dados: listaDaCaixa({ contadores: {}, itens: [{ id: 'gi', codigo_barras: '8'.repeat(44), linha_digitavel: '8'.repeat(48),
      tipo: 'arrecadacao', valor: 3121, vencimento: '2026-12-18', situacao: 'novo', arquivo_nome: 'Guia inss nov 2026.pdf', storage_path: 'cli/boletos/gi.pdf',
      beneficiario_nome: 'Receita Federal' }] }) }));
    montar();
    await pronto();
    const g = await waitFor(() => { const x = linhaCom(/Guia inss/); expect(x).toBeTruthy(); return x ?? document.body; }, { timeout: 4000 });
    expect(within(g).getAllByTestId('selo-da-caixa')[0].textContent).toBe('Guia');
    fireEvent.click(within(g).getByTestId('acao-vincular-a-lancamento'));
    await screen.findByTestId('vincular-a-lancamento');
    await waitFor(() => expect(lista).toHaveBeenCalled());
    expect(lista.mock.calls[0][1]).toMatchObject({ valorDe: null, valorAte: null, de: '2026-12-08', ate: '2026-12-28' });
  });

  it('C1 (Gabriel 09:04) "Anexar" NÃO grava no clique: abre a confirmação lado a lado (o arquivo × o lançamento); só o Confirmar liga (mutação: ligar direto)', async () => {
    montar();
    await pronto();
    await waitFor(() => expect(within(linhaCom(/boleto-antigo/) ?? document.body).getByTestId('acao-anexar')).toBeTruthy(), { timeout: 4000 });
    fireEvent.click(within(linhaCom(/boleto-antigo/) ?? document.body).getByTestId('acao-anexar'));
    const c = await screen.findByTestId('confirmar-alvo');
    /* Chat 11:03 (1): UMA tabela campo a campo, as linhas na ordem fixa */
    await waitFor(() => expect(within(c).getAllByTestId('confirmar-sistema').map((x) => x.textContent).join('|')).toContain('Lançamento de teste'));
    expect(within(c).getAllByTestId('confirmar-lido').map((x) => x.textContent).join('|')).toContain('boleto-antigo.pdf');
    expect(within(c).getAllByTestId('linha-confirmar').map((x) => x.firstChild?.textContent))
      .toEqual(['Documento / nº', 'Emitente / Fornecedor', 'Vencimento', 'Valor', 'Fazenda', 'Status', 'Descrição']);
    expect(parcela.ligar).not.toHaveBeenCalled();
    expect(api.entrar).not.toHaveBeenCalledWith('cli', expect.anything(), false);
    await confirmarNaCaixa();
    await waitFor(() => expect(parcela.ligar).toHaveBeenCalledWith('g9', ['l1'], false));
  });

  it('C2 "Escolher outro…" abre o Vincular a um lançamento (nada gravado); C3 o "No sistema" é link e abre o lançamento', async () => {
    const abrir = vi.fn();
    montar(abrir);
    await pronto();
    await waitFor(() => expect(within(linhaCom(/boleto-antigo/) ?? document.body).getByTestId('acao-anexar')).toBeTruthy(), { timeout: 4000 });
    fireEvent.click(within(linhaCom(/boleto-antigo/) ?? document.body).getByTestId('abrir-lancamento-do-sistema'));
    expect(abrir).toHaveBeenCalledWith('l1');
    fireEvent.click(within(linhaCom(/boleto-antigo/) ?? document.body).getByTestId('acao-anexar'));
    fireEvent.click(await screen.findByTestId('escolher-outro'));
    expect(await screen.findByTestId('vincular-a-lancamento')).toBeTruthy();
    expect(screen.queryByTestId('confirmar-alvo')).toBeNull();
    expect(parcela.ligar).not.toHaveBeenCalled();
  });

  /* o banco já tem o boleto LIGADO (o 1º clique funcionou; a prévia da linha é de antes) */
  const jaLigadoA = (id: string) => api.entrar.mockImplementation(async (_c, _l, simular) => ({ ok: true, dados: respostaDeEntrar({
    ok: true, simulado: simular, ja_existe: !simular, id: simular ? null : 'g9', storage_path: null, avisos: [], candidatos: [],
    situacao: simular ? { lancamentos: [], avisos: [] } : { lancamentos: [{ id, descricao: 'Automação Confinamento 3/3', valor: 550, status: 'programado', vencimento: '2025-01-06' }], avisos: [] },
  }) }));

  it('D1 (Gabriel 09:18) o boleto JÁ ligado ao MESMO lançamento: não liga de novo (nada de "já está ligado") e resolve a linha', async () => {
    jaLigadoA('l1');
    montar();
    await pronto();
    await waitFor(() => expect(within(linhaCom(/boleto-antigo/) ?? document.body).getByTestId('acao-anexar')).toBeTruthy(), { timeout: 4000 });
    fireEvent.click(within(linhaCom(/boleto-antigo/) ?? document.body).getByTestId('acao-anexar'));
    await confirmarNaCaixa();
    await waitFor(() => expect(entrada.resolver).toHaveBeenCalledWith('e1', 'boleto', 'g9', null));
    expect(parcela.ligar).not.toHaveBeenCalled();
  });

  it('D2 ligado a OUTRO: mostra a qual ("Ligado hoje" × "Vai para") e só "Trocar para este" troca, numa chamada (mutação: ligar direto)', async () => {
    jaLigadoA('lX');
    montar();
    await pronto();
    await waitFor(() => expect(within(linhaCom(/boleto-antigo/) ?? document.body).getByTestId('acao-anexar')).toBeTruthy(), { timeout: 4000 });
    fireEvent.click(within(linhaCom(/boleto-antigo/) ?? document.body).getByTestId('acao-anexar'));
    await confirmarNaCaixa();
    await screen.findByText('Trocar para este', {}, { timeout: 4000 });
    const t = screen.getByTestId('confirmar-alvo');
    await waitFor(() => expect(within(t).getAllByTestId('titulo-do-alvo').map((x) => x.textContent)).toEqual(['Ligado hoje', 'Vai para']));
    expect(parcela.ligar).not.toHaveBeenCalled();
    expect(parcela.trocar).not.toHaveBeenCalled();
    expect(within(t).getByTestId('confirmar').textContent).toBe('Trocar para este');
    await confirmarNaCaixa();
    await waitFor(() => expect(parcela.trocar).toHaveBeenCalledWith('g9', ['l1'], false));
    expect(parcela.ligar).not.toHaveBeenCalled();
  });

  it('F1 (Chat 10:33, Energisa) a fatura lida: a confirmação mostra o que muda (100,00 → 61,29, Previsto → Programado) e grava a NF com chave/nº/série + o documento manda', async () => {
    const fatura = entradaDaLinha({ id: 'e3', mensagem_id: '<m3@x>', remetente: 'Energisa <f@x.com>', assunto: 'Fatura', recebido_em: '2026-11-27T15:00:00Z',
      tipo: 'pdf', tamanho_bytes: 10, storage_path: 'cli/entrada/e3', arquivo_nome: 'fatura.pdf', estado: 'a_ler' });
    entrada.todas.mockImplementation(async () => ({ ok: true, dados: [emailBoleto(), emailFolha(), fatura] }));
    entrada.baixar.mockImplementation(async (c) => ({ ok: true, dados: new Blob([c.endsWith('e1') ? 'boleto-antigo.pdf' : c.endsWith('e3') ? 'fatura.pdf' : 'folha.pdf']) }));
    lista.mockImplementation(async () => ({ ok: true as const, valor: [lanc({ id: 'lE', descricao: 'Conta energia - BTG', fornecedor: 'Energisa', documento: null, valor: 100,
      vencimento: '2026-12-16', pagamento: null, status: 'previsto' })] }));
    montar();
    await pronto();
    const lf = await waitFor(() => { const x = linhaCom(/fatura\.pdf/); expect(x).toBeTruthy(); return x ?? document.body; }, { timeout: 4000 });
    fireEvent.click(within(lf).getByTestId('acao-vincular-a-lancamento'));
    const m = await screen.findByTestId('vincular-a-lancamento');
    fireEvent.click(await within(m).findByTestId('vincular-candidato', {}, { timeout: 4000 }));
    fireEvent.click(within(m).getByTestId('vincular-anexar'));
    const c = await screen.findByTestId('confirmar-alvo');
    const muda = await within(c).findAllByTestId('mudanca');
    expect(muda.map((x) => x.textContent)).toEqual(expect.arrayContaining(['Valor100,0061,29', 'StatusPrevistoProgramado']));
    expect(api.registrarDocumento).not.toHaveBeenCalled();
    await confirmarNaCaixa();
    await waitFor(() => expect(vinculo.aplicarDocumento).toHaveBeenCalledWith('lE', expect.objectContaining({ valor: 61.29, vencimento: '2026-12-16', forma: 'Boleto' }), true, false));
    expect(api.registrarDocumento).toHaveBeenCalledWith('cli', 'lE', expect.objectContaining({ especie: 'nf', numero: '296520', serie: '002',
      chaveAcesso: '50261115413826000150660020202965201051064877', emitenteDocumento: '15413826000150', valorDocumento: 61.29 }));
    expect(api.registrarDocumento.mock.invocationCallOrder[0]).toBeLessThan(vinculo.aplicarDocumento.mock.invocationCallOrder[0]);
  });

  it('S3 (Chat 11:05) a busca: o cursor já está nela; "folha" deixa só o que casou e diz "1 de N"; limpar volta tudo', async () => {
    montar();
    await pronto();
    const campo = await screen.findByTestId('caixa-busca');
    await waitFor(() => expect(document.activeElement).toBe(campo));
    await waitFor(() => expect(linhaCom(/folha analitica/)).toBeTruthy(), { timeout: 4000 });
    const antes = within(screen.getByTestId('tabela-a-resolver')).getAllByTestId('linha-da-caixa').length;
    fireEvent.change(campo, { target: { value: 'analitica' } });
    await waitFor(() => expect(within(screen.getByTestId('tabela-a-resolver')).getAllByTestId('linha-da-caixa')).toHaveLength(1));
    expect(screen.getByTestId('caixa-busca-n-de-m').textContent).toBe(`1 de ${antes}`);
    fireEvent.change(campo, { target: { value: '' } });
    await waitFor(() => expect(within(screen.getByTestId('tabela-a-resolver')).getAllByTestId('linha-da-caixa')).toHaveLength(antes));
  });

  it('O5 (Chat 11:14, Berrante) o PDF-IMAGEM passa pelo OCR: a linha mostra o boleto lido (85,07 · 24/12/2026); o PDF com texto nunca chama o OCR', async () => {
    const img = entradaDaLinha({ id: 'e4', mensagem_id: '<m4@x>', remetente: 'Berrante <b@x.com>', assunto: 'Boleto', recebido_em: '2026-11-27T16:00:00Z',
      tipo: 'pdf', tamanho_bytes: 10, storage_path: 'cli/entrada/e4', arquivo_nome: 'BOLETO19954.PDF', estado: 'a_ler' });
    entrada.todas.mockImplementation(async () => ({ ok: true, dados: [emailBoleto(), emailFolha(), img] }));
    entrada.baixar.mockImplementation(async (c) => ({ ok: true, dados: new Blob([c.endsWith('e1') ? 'boleto-antigo.pdf' : c.endsWith('e4') ? 'BOLETO19954.PDF' : 'folha.pdf']) }));
    lerImagem.mockClear();
    montar();
    await pronto();
    await waitFor(() => { const x = linhaCom(/BOLETO19954/); expect(x?.textContent).toContain('85,07'); expect(x?.textContent).toContain('24/12/2026'); }, { timeout: 4000 });
    expect(lerImagem).toHaveBeenCalledTimes(1);
  });

  it('R1 (Chat 30/11 12:15) "Ler de novo": a linha que o leitor não entendeu baixa o MESMO arquivo e lê de novo (nada se duplica); "Reler N" em lote', async () => {
    montar();
    await pronto();
    const folha = await waitFor(() => { const x = linhaCom(/folha analitica/); expect(x).toBeTruthy(); return x ?? document.body; }, { timeout: 4000 });
    expect(screen.getByTestId('reler-nao-lidos').textContent).toMatch(/Reler\s*\d+/);
    const antesBaixar = entrada.baixar.mock.calls.filter((c) => String(c[0]).endsWith('e2')).length;
    const antesLer = ler.mock.calls.length;
    fireEvent.click(within(folha).getByTestId('acao-ler-de-novo'));
    await waitFor(() => expect(entrada.baixar.mock.calls.filter((c) => String(c[0]).endsWith('e2')).length).toBe(antesBaixar + 1));
    await waitFor(() => expect(ler.mock.calls.length).toBeGreaterThan(antesLer));
  });

  it('R2 (01/12, check:ui-desloca) o lugar do "Reler N" é RESERVADO: em Ignorados ele fica invisível e sem clique — o "Atualizar" não anda', async () => {
    montar();
    await pronto();
    await waitFor(() => expect(screen.getByTestId('reler-nao-lidos')).toBeTruthy(), { timeout: 4000 });
    fireEvent.click(screen.getByRole('button', { name: /^Ignorados/ }));
    await waitFor(() => expect(screen.queryByTestId('reler-nao-lidos')).toBeNull());
    const reservado = screen.getByTestId('reler-nao-lidos-reservado');
    expect(reservado.className).toMatch(/\binvisible\b/);
    expect(reservado).toHaveProperty('disabled', true);
    expect(reservado.getAttribute('tabindex')).toBe('-1');
  });
});

