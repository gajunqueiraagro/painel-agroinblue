/**
 * PATR-01 · PR B — a tela e o modal com a API INJETADA (a mesma porta da bancada): nada fala com o banco.
 *   P1 a lista: as 11 colunas ordenam (seta em espaço reservado), fazenda pelo código, terra "não deprecia", rodapé = soma das linhas
 *   P2 as três abas que chegam depois mostram só o título
 *   P3 o modal: as seis abas sempre no lugar; terra apaga Pastos e Depreciação; pastagem apaga Valor de mercado; bem novo: Dados e Lançamentos
 *   P4 Salvar com pendência não vai ao banco: o campo fica vermelho e a frase vai ao RODAPÉ (nunca toast)
 *   P5 correção do "em uso" de bem que já deprecia: a prévia mostra a acumulada antes × depois e pede o motivo — nada gravado
 *   P6 a terra num passo: no bem NOVO o valor sem lançamento se informa na aba Lançamentos (o ligar pede o bem gravado); sem valor, o
 *      Salvar não vai ao banco e o campo fica vermelho
 *   P7 B2: a coluna Código antes de Bem; o código no título do modal e no campo só leitura (novo: "gerado ao salvar"); Placa/Renavam só
 *      em Veículos com o lugar reservado (invisível) nas outras; a "Identificação antiga" só leitura quando só há o campo antigo; o
 *      pedido do salvar manda os campos novos e NÃO manda o `identificacao`
 *   P8 o cabeçalho da lista clareia o navy no hover (`hover:brightness-110`), nunca troca o fundo por branco
 *   SALVAR-TRAVA (PATR-01c):
 *   P9  desligar um lançamento sobe a versão do bem: o modal adota a nova (subiu UMA) e o Salvar seguinte manda ela; se subiu mais de
 *       uma (outra pessoa mexeu no meio), o modal NÃO adota e o Salvar manda a de antes (o banco recusa, que é o certo)
 *   P10 o Salvar solta o botão assim que a gravação volta, sem esperar a releitura das listas
 *   P11 "Corrigir cadastro": a prévia troca a tabela por hoje × depois e diz a acumulada/contábil; gravar manda a versão do modal e
 *       ADOTA a devolvida (o Salvar seguinte manda a nova)
 *   P12 "Mudança de estimativa" sem efeito: a prévia avisa (âmbar), o gravar fica apagado e o atalho leva a "Corrigir cadastro"
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent, within, cleanup } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('@/integrations/supabase/client', () => import('../../../scripts/ui-cortes/mocks/supabase'));
vi.mock('@/contexts/ClienteContext', () => import('../../../scripts/ui-cortes/mocks/cliente'));
vi.mock('@/contexts/AuthContext', () => import('../../../scripts/ui-cortes/mocks/auth'));
vi.mock('@/contexts/FazendaContext', () => import('../../../scripts/ui-cortes/mocks/fazenda'));
const toastErro = vi.fn();
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: (...a: unknown[]) => toastErro(...a), warning: vi.fn() } }));

import { PatrimonioTela } from './PatrimonioTela';
import { PatrimonioApiProvider } from '@/hooks/usePatrimonio';
import { payloadDoBem, type PatrimonioApi, type FormBem, type LancamentoDoBem } from '@/lib/patrimonio/patrimonioApi';
import type { BemDaLista, CategoriaBem } from '@/lib/patrimonio/patrimonio';

const g = globalThis as unknown as { __fazendaBancada?: unknown };
g.__fazendaBancada = { fazendas: [{ id: 'fPUR', nome: 'Faz. Pureza', codigo: 'PUR', cliente_id: 'cli' }, { id: 'fRET', nome: 'Faz. Retiro', codigo: 'RET', cliente_id: 'cli' }],
  fazendaAtual: null, isGlobal: true, fazendaId: '__global__' };

const cat = (codigo: string, nome: string, p: Partial<CategoriaBem>): CategoriaBem => ({ id: `c-${codigo}`, cliente_id: null, codigo, nome, vida_util_anos: 10, residual_pct: 0,
  deprecia: true, tem_mercado: true, base_mercado: 'bem', tem_pastos: false, ordem: 10, ativo: true, ...p });
const CATS = [cat('maquinas', 'Máquinas', { residual_pct: 20 }), cat('veiculos', 'Veículos', { vida_util_anos: 5, residual_pct: 30, ordem: 30 }), cat('terra', 'Terra', { vida_util_anos: null, deprecia: false, base_mercado: 'terra', ordem: 130 }),
  cat('pastagens', 'Pastagens', { vida_util_anos: 5, tem_mercado: false, base_mercado: null, tem_pastos: true, ordem: 100 })];
const bem = (p: Partial<BemDaLista>): BemDaLista => ({
  bem_id: 'mq', fazenda_id: 'fPUR', fazenda_codigo: 'PUR', categoria_id: 'c-maquinas', categoria_codigo: 'maquinas', categoria_nome: 'Máquinas', deprecia: true,
  tem_mercado: true, tem_pastos: false, codigo: 'MAQ-001', descricao: 'Trator sintético', marca: null, modelo: null, identificacao: null,
  numero_proprio: null, placa: null, chassi: null, numero_serie: null, renavam: null, situacao: 'em_uso', em_uso_desde: '2022-03-01',
  baixado_em: null, atividade: 'pecuaria', origem_valor: 'lancamentos', valor_extra: 0, valor_lancamentos: 388400, aquisicao: 388400, a_realizar: 0, n_lancamentos: 2,
  n_a_realizar: 0, n_a_conferir: 0, n_selo: 0, n_repetidas: 0, primeira_data: '2022-03-10', vida_util_meses: 120, residual_pct: 20, depreciacao_acumulada: 145002.67,
  depreciacao_no_ano: 25893.3, valor_contabil: 243397.33, mercado_valor: null, mercado_data: null, mercado_base: null, area_pastos_ha: null, versao: 1, ...p });
const BENS = [
  bem({}),
  bem({ bem_id: 'terra', codigo: 'TER-001', descricao: 'Terra sintética', categoria_id: 'c-terra', categoria_codigo: 'terra', categoria_nome: 'Terra', deprecia: false, fazenda_id: 'fRET',
    fazenda_codigo: 'RET', vida_util_meses: null, aquisicao: 1000000, depreciacao_acumulada: 0, valor_contabil: 1000000, origem_valor: 'sem_lancamento', n_lancamentos: 0, primeira_data: null }),
  bem({ bem_id: 'past', codigo: 'PAS-001', descricao: 'Reforma sintética', categoria_id: 'c-pastagens', categoria_codigo: 'pastagens', categoria_nome: 'Pastagens', tem_mercado: false, tem_pastos: true,
    aquisicao: 156000, depreciacao_acumulada: 54600, valor_contabil: 101400 }),
  bem({ bem_id: 'hilux', codigo: 'VEI-1000', descricao: 'Caminhonete sintética', categoria_id: 'c-veiculos', categoria_codigo: 'veiculos', categoria_nome: 'Veículos',
    placa: 'EUM1E62', chassi: '8AJDA3CD4R1834700', aquisicao: 0, depreciacao_acumulada: 0, valor_contabil: 0 }),
  bem({ bem_id: 'grade', codigo: 'MAQ-002', descricao: 'Grade antiga sintética', identificacao: 'Baldan série 1610 nº 4471', aquisicao: 0, depreciacao_acumulada: 0, valor_contabil: 0 }),
];
const form = (b: BemDaLista): FormBem => ({ id: b.bem_id, versao: 1, cliente_id: 'cli', fazenda_id: b.fazenda_id, categoria_id: b.categoria_id, codigo: b.codigo,
  descricao: b.descricao, marca: '', modelo: '', ano_fabricacao: null, identificacao: b.identificacao ?? '', observacao: '', numero_proprio: b.numero_proprio ?? '',
  placa: b.placa ?? '', chassi: b.chassi ?? '', numero_serie: b.numero_serie ?? '', renavam: b.renavam ?? '', situacao: b.situacao, em_uso_desde: b.em_uso_desde ?? '', atividade: 'pecuaria', financiamento_id: null,
  origem_valor: b.origem_valor, valor_sem_lancamento: b.origem_valor === 'sem_lancamento' ? b.aquisicao : null, estimativa_rs_ha: null, estimativa_area_ha: null, area_ha: null,
  matricula: '', nirf: '', seguradora: '', apolice: '', seguro_vence_em: '', vida_util_meses: b.vida_util_meses, residual_pct: b.residual_pct });

let salvarBem: ReturnType<typeof vi.fn>;
let desligar: ReturnType<typeof vi.fn>;
let versaoDoBem: ReturnType<typeof vi.fn>;
let mudarParametros: ReturnType<typeof vi.fn>;
let corrigirParametros: ReturnType<typeof vi.fn>;
let lancamentos: LancamentoDoBem[] = [];
let listaPendura = false;
function api(): PatrimonioApi {
  return {
    categorias: async () => CATS,
    /* P10: depois da 1a leitura, a lista pode "pendurar" (a releitura nunca volta) — o botão do Salvar não pode ficar esperando ela */
    lista: () => (listaPendura ? new Promise(() => {}) : Promise.resolve({ ok: true, dados: BENS })),
    semBemResumo: async () => ({ n: 7, valor: 1000 }), itensSemBem: async () => [],
    lancamentosDoBem: async () => lancamentos, pastosDaFazenda: async () => [], pastosDoBem: async () => [], serie: async () => [], avaliacoes: async () => [], documentos: async () => [],
    cadastroDoBem: async id => form(BENS.find(b => b.bem_id === id) ?? BENS[0]),
    salvarBem: (...a) => salvarBem(...a), mudarParametros: (...a) => mudarParametros(...a), corrigirParametros: (...a) => corrigirParametros(...a),
    versaoDoBem: (...a) => versaoDoBem(...a), ligar: async () => ({ ok: false, erro: 'x' }),
    desligar: (...a) => desligar(...a), salvarPastos: async () => ({ ok: true, dados: {} }), salvarAvaliacao: async () => ({ ok: true, dados: {} }),
    cancelarAvaliacao: async () => ({ ok: true, dados: {} }), enviarDocumento: async () => null, removerDocumento: async () => ({ ok: true, dados: {} }), urlDoDocumento: async () => null,
  };
}
function montar() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={qc}><PatrimonioApiProvider api={api()}><PatrimonioTela /></PatrimonioApiProvider></QueryClientProvider>);
}
const abaDoModal = (rotulo: string) => within(screen.getByTestId('bem-dialog')).getAllByRole('button').find(b => (b.textContent ?? '').startsWith(rotulo));

const RESUMO_ANTES = { anos: [{ ano: 2022, quota: 25893.30, acumulada: 25893.30 }, { ano: 2023, quota: 31072, acumulada: 56965.30 }], hoje: { acumulada: 145002.67, contabil: 243397.33, base: 388400 }, fim_da_vida: '2032-02-01' };
const RESUMO_DEPOIS = { anos: [{ ano: 2022, quota: 12946.65, acumulada: 12946.65 }, { ano: 2023, quota: 15536, acumulada: 28482.65 }], hoje: { acumulada: 72501.33, contabil: 315898.67, base: 388400 }, fim_da_vida: '2042-02-01' };
beforeEach(() => {
  cleanup(); toastErro.mockReset(); salvarBem = vi.fn(async () => ({ ok: true, dados: { ok: true } }));
  desligar = vi.fn(async () => ({ ok: true, dados: {} })); versaoDoBem = vi.fn(async () => 2); lancamentos = []; listaPendura = false;
  mudarParametros = vi.fn(async () => ({ ok: true, dados: {} }));
  corrigirParametros = vi.fn(async (_b: string, versao: number | null, _v: number, _r: number, _m: string, simular: boolean) => ({ ok: true,
    dados: simular ? { versao, linhas_removidas: 1, antes: RESUMO_ANTES, depois: RESUMO_DEPOIS } : { versao: (versao ?? 0) + 1, linhas_removidas: 1 } }));
});
const lancamento = (p: Partial<LancamentoDoBem>): LancamentoDoBem => ({ vinculo_id: 'v1', lancamento_id: 'l1', parte_ordem: 1, partes_total: null, estado: 'soma',
  motivo: null, selo: null, valor: 300000, data: '2022-03-10', data_pagamento: '2022-03-10', numero_documento: '123', status_transacao: 'realizado',
  descricao: 'Trator sintético NF 123', fornecedor: 'Revenda sintética', subcentro: 'Máquinas', fazenda_id: 'fPUR', repetida: false, de_contrato: false, ...p });
const abrirTrator = async () => {
  fireEvent.click((await screen.findAllByTestId('patrimonio-linha')).find(tr => tr.textContent?.includes('Trator sintético'))!);
  await screen.findByTestId('bem-dialog');
  await waitFor(() => expect((screen.getByTestId('bem-salvar') as HTMLButtonElement).disabled).toBe(false));
};
const desligarOPrimeiro = async () => {
  fireEvent.click(abaDoModal('Lançamentos')!);
  fireEvent.click(await screen.findByTitle('Desligar deste bem (o lançamento não muda)'));
  const caixa = await screen.findByTestId('pedir-motivo');
  fireEvent.change(within(caixa).getByPlaceholderText('motivo'), { target: { value: 'não é deste trator' } });
  fireEvent.click(within(caixa).getByRole('button', { name: 'Desligar' }));
  await waitFor(() => expect(desligar).toHaveBeenCalledTimes(1));
  await waitFor(() => expect(screen.queryByTestId('pedir-motivo')).toBeNull());
};

describe('PATR-01 · PR B — a tela de Patrimônio', () => {
  it('P1 a lista: 11 colunas ordenam (sem Categoria: o nome no title do Bem), fazenda pelo código, terra "não deprecia", rodapé soma', async () => {
    montar();
    await screen.findAllByTestId('patrimonio-linha');
    const ordenaveis = screen.getAllByRole('columnheader').filter(th => th.getAttribute('aria-sort') != null);
    expect(ordenaveis.length).toBe(11);
    expect(screen.getAllByRole('columnheader').map(th => th.textContent)).not.toContain('Categoria');
    const terraBem = screen.getAllByTestId('patrimonio-bem').find(td => td.textContent === 'Terra sintética');
    expect(terraBem?.getAttribute('title')).toMatch(/ · Terra$/);
    expect(screen.getAllByRole('columnheader').find(th => th.textContent === 'Data')?.getAttribute('aria-sort')).toBe('ascending');
    const terra = screen.getAllByTestId('patrimonio-linha').find(tr => tr.textContent?.includes('Terra sintética'));
    expect(terra?.textContent).toContain('RET');
    expect(terra?.textContent).toContain('não deprecia');
    expect(screen.getByTestId('patrimonio-rodape').textContent).toContain('5 bens');
    expect(screen.getByTestId('patrimonio-rodape').textContent).toContain('1.544.400,00');
    /* ordenar por Aquisição: a primeira clicada desce (maior primeiro) */
    fireEvent.click(screen.getAllByRole('columnheader').find(th => th.textContent === 'Aquisição')!);
    expect(screen.getAllByTestId('patrimonio-linha')[0].textContent).toContain('Terra sintética');
  }, 15000);   /* com a máquina carregada (outros gates) a lista passa dos 5 s padrão */

  it('P2 as abas que chegam depois mostram só o título', async () => {
    montar();
    await screen.findAllByTestId('patrimonio-linha');
    fireEvent.click(screen.getByRole('button', { name: /Baixados/ }));
    expect(screen.getByTestId('patrimonio-visao-baixados').textContent).toBe('Baixados / vendidos');
  });

  it('P3 o modal: seis abas sempre no lugar; a categoria apaga a que não vale; bem novo: Dados e Lançamentos', async () => {
    montar();
    fireEvent.click((await screen.findAllByTestId('patrimonio-linha')).find(tr => tr.textContent?.includes('Terra sintética'))!);
    await screen.findByTestId('bem-dialog');
    await waitFor(() => expect((abaDoModal('Lançamentos') as HTMLButtonElement).disabled).toBe(false));
    expect((abaDoModal('Pastos') as HTMLButtonElement).disabled).toBe(true);
    expect((abaDoModal('Depreciação') as HTMLButtonElement).disabled).toBe(true);
    expect((abaDoModal('Valor de mercado') as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    fireEvent.click(screen.getAllByTestId('patrimonio-linha').find(tr => tr.textContent?.includes('Reforma sintética'))!);
    await screen.findByTestId('bem-dialog');
    await waitFor(() => expect((abaDoModal('Pastos') as HTMLButtonElement).disabled).toBe(false));
    expect((abaDoModal('Valor de mercado') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    fireEvent.click(screen.getByTestId('patrimonio-novo'));
    await screen.findByTestId('bem-dialog');
    expect((abaDoModal('Lançamentos') as HTMLButtonElement).disabled).toBe(false);
    for (const r of ['Pastos', 'Depreciação', 'Valor de mercado', 'Documentos']) expect((abaDoModal(r) as HTMLButtonElement).disabled).toBe(true);
    expect(abaDoModal('Documentos')?.getAttribute('title')).toBe('salve o bem antes');
  }, 15000);   /* abre o modal 3 vezes: com a máquina carregada (outros gates) passa dos 5 s padrão */

  it('P4 Salvar com pendência: nada vai ao banco; o campo fica vermelho e a frase vai ao rodapé (nunca toast)', async () => {
    montar();
    await screen.findAllByTestId('patrimonio-linha');
    fireEvent.click(screen.getByTestId('patrimonio-novo'));
    await screen.findByTestId('bem-dialog');
    fireEvent.click(screen.getByTestId('bem-salvar'));
    expect(salvarBem).not.toHaveBeenCalled();
    expect(screen.getByTestId('bem-rodape').textContent).toBe('Escolha a categoria do bem.');
    expect(screen.getByTestId('bem-descricao').className).toContain('border-destructive');
    expect(toastErro).not.toHaveBeenCalled();
  });

  it('P5 correção do "em uso" de bem que já deprecia: a prévia pede o motivo e nada é gravado', async () => {
    salvarBem = vi.fn(async (_f: FormBem, simular: boolean) => (simular
      ? { ok: true, dados: { ok: true, correcao: { acumulada_antes: 145002.67, acumulada_depois: 137234.67 } } } : { ok: true, dados: { ok: true } }));
    montar();
    fireEvent.click((await screen.findAllByTestId('patrimonio-linha')).find(tr => tr.textContent?.includes('Trator sintético'))!);
    await screen.findByTestId('bem-dialog');
    await waitFor(() => expect((screen.getByTestId('bem-motivo') as HTMLInputElement).disabled).toBe(false));
    fireEvent.click(screen.getByTestId('bem-salvar'));
    await waitFor(() => expect(screen.getByTestId('bem-rodape').textContent).toContain('passa de R$ 145.002,67 para R$ 137.234,67'));
    expect(salvarBem).toHaveBeenCalledTimes(1);
    expect(salvarBem.mock.calls[0][1]).toBe(true);
    expect(screen.getByTestId('bem-motivo').className).toContain('border-destructive');
  });

  it('P13 PATR-DEPREC-INICIO-01: mudar o início de bem que já deprecia = a prévia SOZINHA ao lado do campo (antes × depois), o motivo obrigatório ali e a Depreciação já mostra o início "a salvar"', async () => {
    salvarBem = vi.fn(async (_f: FormBem, simular: boolean) => (simular
      ? { ok: true, dados: { ok: true, correcao: { acumulada_antes: 145002.67, acumulada_depois: 137234.67 } } } : { ok: true, dados: { ok: true } }));
    montar();
    fireEvent.click((await screen.findAllByTestId('patrimonio-linha')).find(tr => tr.textContent?.includes('Trator sintético'))!);
    await screen.findByTestId('bem-dialog');
    await waitFor(() => expect((screen.getByTestId('bem-motivo') as HTMLInputElement).disabled).toBe(false));
    expect(screen.getByTestId('bem-correcao-uso').textContent).toContain('o bem deprecia desde');
    fireEvent.click(screen.getByRole('button', { name: 'Em formação' }));
    await waitFor(() => expect(screen.getByTestId('bem-correcao-uso').textContent).toContain('Correção: acumulada R$ 145.002,67 → R$ 137.234,67'));
    expect(screen.getByTestId('bem-correcao-uso').textContent).toContain('contábil R$ 243.397,33 → R$ 251.165,33');
    expect(salvarBem.mock.calls.every(c => c[1] === true)).toBe(true);
    expect(screen.getByTestId('bem-motivo').className).toContain('border-[#E08A00]');
    fireEvent.click(screen.getByRole('button', { name: /^Depreciação/ }));
    expect((await screen.findByTestId('bem-inicio-depreciacao')).textContent).toBe('— · a salvar');
  });

  it('P6 a terra num passo: o valor sem lançamento entra no bem novo; sem valor, o Salvar não vai ao banco', async () => {
    montar();
    await screen.findAllByTestId('patrimonio-linha');
    fireEvent.click(screen.getByTestId('patrimonio-novo'));
    await screen.findByTestId('bem-dialog');
    fireEvent.click(abaDoModal('Lançamentos')!);
    const ligar = await screen.findByTestId('bem-ligar');
    expect((ligar as HTMLButtonElement).disabled).toBe(true);
    expect(ligar.getAttribute('title')).toBe('salve o bem antes de ligar lançamentos');
    const editor = screen.getByTestId('bem-editor-valor');
    expect(editor.className).not.toContain('invisible');
    fireEvent.click(within(editor).getByRole('button', { name: 'Valor sem lançamento' }));
    fireEvent.click(screen.getByTestId('bem-salvar'));
    expect(salvarBem).not.toHaveBeenCalled();
    expect(within(screen.getByTestId('bem-editor-valor')).getByRole('textbox').className).toContain('border-destructive');
  });

  it('P7 B2: código na lista e no modal; placa/Renavam só em Veículos (lugar reservado); identificação antiga só leitura; o salvar não manda o antigo', async () => {
    montar();
    await screen.findAllByTestId('patrimonio-linha');
    const cab = screen.getAllByRole('columnheader').map(th => th.textContent);
    expect(cab.slice(0, 3)).toEqual(['Data', 'Código', 'Bem']);
    const hilux = screen.getAllByTestId('patrimonio-linha').find(tr => tr.textContent?.includes('Caminhonete sintética'))!;
    expect(within(hilux).getByTestId('patrimonio-codigo').textContent).toBe('VEI-1000');
    /* a busca pela placa acha a caminhonete */
    fireEvent.change(screen.getByTestId('patrimonio-busca'), { target: { value: 'eum1e62' } });
    expect(screen.getAllByTestId('patrimonio-linha').map(tr => within(tr).getByTestId('patrimonio-codigo').textContent)).toEqual(['VEI-1000']);
    fireEvent.change(screen.getByTestId('patrimonio-busca'), { target: { value: '' } });
    /* o veículo: código no título e no campo só leitura; Placa e Renavam à vista */
    fireEvent.click(screen.getAllByTestId('patrimonio-linha').find(tr => tr.textContent?.includes('Caminhonete sintética'))!);
    await screen.findByTestId('bem-dialog');
    await waitFor(() => expect((screen.getByTestId('bem-codigo') as HTMLInputElement).value).toBe('VEI-1000'));
    expect(within(screen.getByTestId('bem-dialog')).getByText('VEI-1000 · Caminhonete sintética')).toBeTruthy();
    expect((screen.getByTestId('bem-codigo') as HTMLInputElement).readOnly).toBe(true);
    expect(screen.getByTestId('bem-placa').parentElement?.className).not.toContain('invisible');
    expect((screen.getByTestId('bem-placa') as HTMLInputElement).value).toBe('EUM1E62');
    expect(screen.getByTestId('bem-identificacao-antiga').className).toContain('invisible');
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    /* a máquina com só o campo antigo: Placa/Renavam com o lugar reservado (invisível); a identificação antiga à vista, só leitura */
    fireEvent.click(screen.getAllByTestId('patrimonio-linha').find(tr => tr.textContent?.includes('Grade antiga sintética'))!);
    await screen.findByTestId('bem-dialog');
    await waitFor(() => expect(screen.getByTestId('bem-identificacao-antiga').className).not.toContain('invisible'));
    const antiga = within(screen.getByTestId('bem-identificacao-antiga')).getByRole('textbox') as HTMLInputElement;
    expect(antiga.value).toBe('Baldan série 1610 nº 4471');
    expect(antiga.readOnly).toBe(true);
    expect(screen.getByTestId('bem-placa').parentElement?.className).toContain('invisible');
    expect(screen.getByTestId('bem-renavam').parentElement?.className).toContain('invisible');
    /* o salvar: os campos novos vão, o antigo NÃO */
    fireEvent.change(screen.getByTestId('bem-chassi'), { target: { value: '9bw zzz' } });
    fireEvent.click(screen.getByTestId('bem-salvar'));
    await waitFor(() => expect(salvarBem).toHaveBeenCalled());
    const enviado = payloadDoBem(salvarBem.mock.calls[0][0]);
    expect('identificacao' in enviado).toBe(false);
    /* VEICULO-OBRIGACOES-01: o chassi entra na máscara (maiúsculas, só letras e números) */
    expect(enviado).toMatchObject({ chassi: '9BWZZZ', placa: null, renavam: null, numero_serie: null, numero_proprio: null });
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    /* o bem novo: "gerado ao salvar" */
    fireEvent.click(screen.getByTestId('patrimonio-novo'));
    await screen.findByTestId('bem-dialog');
    /* PATR-BEM-MODAL-02: o campo do código tem 64 px (subiu para a linha da Categoria) — o exemplo encurta, a frase inteira fica no title */
    expect((screen.getByTestId('bem-codigo') as HTMLInputElement).placeholder).toBe('ao salvar');
    expect(screen.getByTestId('bem-codigo').getAttribute('title')).toBe('o código é gerado ao salvar');
    expect((screen.getByTestId('bem-codigo') as HTMLInputElement).value).toBe('');
  }, 15000);

  it('P8 o cabeçalho da lista clareia o navy no hover, nunca troca o fundo por branco', async () => {
    montar();
    await screen.findAllByTestId('patrimonio-linha');
    for (const th of screen.getAllByRole('columnheader')) {
      expect(th.className).toContain('hover:brightness-110');
      expect(th.className).not.toMatch(/hover:bg-/);
    }
  });
  it('P9 desligar sobe a versão: o modal adota a nova (subiu uma) e o Salvar manda ela; subiu mais = não adota', async () => {
    lancamentos = [lancamento({})];
    montar();
    await abrirTrator();
    await desligarOPrimeiro();
    expect(versaoDoBem).toHaveBeenCalledWith('mq');
    fireEvent.click(screen.getByTestId('bem-salvar'));
    await waitFor(() => expect(salvarBem).toHaveBeenCalledTimes(2));
    expect(salvarBem.mock.calls[0][0].versao).toBe(2);
    expect(salvarBem.mock.calls[1][0].versao).toBe(2);
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    /* outra pessoa mexeu no meio: a versão gravada pulou de 1 para 3 — o modal fica com a 1 */
    salvarBem.mockClear(); desligar.mockClear(); versaoDoBem = vi.fn(async () => 3);
    await abrirTrator();
    await desligarOPrimeiro();
    fireEvent.click(screen.getByTestId('bem-salvar'));
    await waitFor(() => expect(salvarBem).toHaveBeenCalled());
    expect(salvarBem.mock.calls[0][0].versao).toBe(1);
  }, 20000);

  it('P10 o Salvar solta o botão assim que a gravação volta, sem esperar a releitura', async () => {
    montar();
    await abrirTrator();
    listaPendura = true;
    fireEvent.click(screen.getByTestId('bem-salvar'));
    await waitFor(() => expect(salvarBem).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.getByTestId('bem-salvar').textContent).toBe('Salvar'));
    expect((screen.getByTestId('bem-salvar') as HTMLButtonElement).disabled).toBe(false);
  }, 15000);

  it('P11 "Corrigir cadastro": prévia hoje × depois, gravar manda a versão do modal e adota a devolvida', async () => {
    montar();
    await abrirTrator();
    fireEvent.click(abaDoModal('Depreciação')!);
    const mudar = await screen.findByTestId('bem-dep-mudar');
    fireEvent.click(within(mudar).getByRole('button', { name: 'Corrigir cadastro' }));
    expect((screen.getByTestId('bem-dep-gravar') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByTestId('bem-dep-motivo'), { target: { value: 'cadastro errado desde o início' } });
    fireEvent.click(screen.getByTestId('bem-dep-ver'));
    const tabela = await screen.findByTestId('bem-dep-comparacao');
    expect(corrigirParametros.mock.calls[0]).toEqual(['mq', 1, 120, 20, 'cadastro errado desde o início', true]);
    expect(within(tabela).getAllByRole('columnheader').map(th => th.textContent)).toEqual(['Ano', 'Depreciação hoje R$', 'Depreciação depois R$', 'Acumulada depois R$', 'Contábil depois R$']);
    expect(screen.getByTestId('bem-dep-frase').textContent).toBe('Desde 03/2022: acumulada hoje R$ 145.002,67 → R$ 72.501,33; contábil R$ 243.397,33 → R$ 315.898,67. A mudança posterior sai (fica na trilha).');
    fireEvent.click(screen.getByTestId('bem-dep-gravar'));
    await waitFor(() => expect(corrigirParametros).toHaveBeenCalledTimes(2));
    expect(corrigirParametros.mock.calls[1][1]).toBe(1);
    expect(corrigirParametros.mock.calls[1][5]).toBe(false);
    await waitFor(() => expect(screen.queryByTestId('bem-dep-comparacao')).toBeNull());
    fireEvent.click(screen.getByTestId('bem-salvar'));
    await waitFor(() => expect(salvarBem).toHaveBeenCalledTimes(2));
    expect(salvarBem.mock.calls[1][0].versao).toBe(2);
  }, 15000);

  it('P12 "Mudança de estimativa" sem efeito: aviso âmbar, gravar apagado, atalho para "Corrigir cadastro"', async () => {
    const aviso = 'Já está todo depreciado; esta mudança não altera nada. Quer corrigir o cadastro desde o início?';
    mudarParametros = vi.fn(async () => ({ ok: true, dados: { sem_efeito: true, aviso, versao: 1, antes: RESUMO_ANTES, depois: RESUMO_ANTES } }));
    montar();
    await abrirTrator();
    fireEvent.click(abaDoModal('Depreciação')!);
    await screen.findByTestId('bem-dep-mudar');
    const vida = within(screen.getByTestId('bem-dialog')).getAllByTestId('campo-numero')[0].querySelector('input')!;
    fireEvent.change(vida, { target: { value: '20' } }); fireEvent.blur(vida);
    fireEvent.change(screen.getByTestId('bem-dep-motivo'), { target: { value: 'vida real maior' } });
    fireEvent.click(screen.getByTestId('bem-dep-ver'));
    await waitFor(() => expect(screen.getByTestId('bem-dep-frase').textContent).toBe(aviso));
    expect(mudarParametros.mock.calls[0][1]).toBe(1);
    expect(mudarParametros.mock.calls[0][3]).toBe(240);
    expect(screen.getByTestId('bem-dep-frase').className).toContain('text-amber-700');
    expect((screen.getByTestId('bem-dep-gravar') as HTMLButtonElement).disabled).toBe(true);
    const atalho = screen.getByTestId('bem-dep-ir-corrigir');
    expect(atalho.className).not.toContain('invisible');
    fireEvent.click(atalho);
    expect(screen.getByTestId('bem-dep-gravar').textContent).toBe('Corrigir cadastro');
    expect(screen.getByTestId('bem-dep-frase').textContent).toBe('');
    expect(screen.getByTestId('bem-dep-ir-corrigir').className).toContain('invisible');
  }, 15000);
});
