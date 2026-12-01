/**
 * REBANHO-ORGAO-01 (F3 v3) — a tela "Declaração ao órgão" MONTADA com a API em memória (dado FICTÍCIO). Prende o mock v3:
 *   · abre na etapa da vez (Ano + mês) e na 1ª fazenda a declarar; o seletor diz o status (a declarar · declarada · sem rebanho); sem UF fica fora;
 *   · sem comprovante: a coluna do órgão é "—" e "Marcar como declarado" fica apagado;
 *   · soltar o Comprovante grava as LINHAS e o arquivo; o SISTEMA é o da MESMA DATA do saldo (o nascido depois não entra, e a tela avisa);
 *   · o PDF que não é do órgão não grava nada; editar grava o editado e o ↺ volta;
 *   · a diferença com causa abre o modal (a causa do sistema; nunca sugere morte);
 *   · marcar como declarado (o modal, comprovante opcional) congela a proposta na data do saldo → só leitura; desfazer pede motivo;
 *   · a etapa encerrada abre só leitura, sem pedir fatos; a fazenda sem rebanho mostra o vazio DENTRO do quadro e os cards ficam.
 */
import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';

vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: vi.fn(), from: vi.fn(), storage: { from: vi.fn() } } }));

import { DeclaracaoOrgao } from './DeclaracaoOrgaoTab';
import { AREAS_FICTICIAS, contabilEmMemoria } from '@/lib/contabil/contabilFicticio';
import { declaracaoDaLinha, type DeclaracaoApi, type DeclaracaoGravada } from '@/lib/rebanho/orgao/declaracaoApi';
import type { LerLinhasDoPdf } from '@/hooks/useDeclaracaoOrgao';
import { COMPROVANTE_FICTICIO, PDF_QUALQUER } from '@/lib/rebanho/orgao/__fixtures__/iagroFicticio';

const ETAPAS = [
  { id: 'et-mai', uf: 'MS', orgao: 'IAGRO', tipo: 'declaracao', inicio: '2026-05-01', fim: '2026-05-31', prorrogado_ate: '2026-06-02', ativo: true },
  { id: 'et-nov', uf: 'MS', orgao: 'IAGRO', tipo: 'declaracao', inicio: '2026-11-01', fim: '2026-11-30', prorrogado_ate: null, ativo: true },
  { id: 'et-bru', uf: 'MS', orgao: 'IAGRO', tipo: 'brucelose', inicio: '2026-07-01', fim: '2026-12-31', prorrogado_ate: null, ativo: true },
];
const FATOS = {
  cliente_id: 'cli', desde: '2026-05-04', ate: '2026-11-30',
  fazendas: [{ id: 'A', nome: 'Fazenda Alfa', uf: 'MS' }, { id: 'B', nome: 'Fazenda Beta', uf: 'MS' }],
  nascimentos: [{ id: 'n1', fazenda_id: 'A', data: '2026-07-01', categoria: 'mamotes_f', cab: 6 }, { id: 'n2', fazenda_id: 'A', data: '2026-07-01', categoria: 'mamotes_m', cab: 5 },
    { id: 'n3', fazenda_id: 'A', data: '2026-11-27', categoria: 'mamotes_f', cab: 4 }],   // depois do saldo (23/11): não entra
  reclassificacoes: [], mortes_consumo: [], movimentos: [],
  ajustes: [{ id: 'a1', fazenda_id: 'A', data: '2026-09-30', sentido: 'saida', categoria: 'vacas', cab: 5 }],
  rebanho_hoje: [{ fazenda_id: 'A', ano_mes: '2026-11', categoria: 'mamotes_f', cab: 25 }, { fazenda_id: 'A', ano_mes: '2026-11', categoria: 'vacas', cab: 85 }],
};

let linhas: Record<string, unknown>[];
let lerPdf: Mock<LerLinhasDoPdf>;
let api: { [K in keyof DeclaracaoApi]: Mock<DeclaracaoApi[K]> };
const gravadas = (): DeclaracaoGravada[] => linhas.flatMap((l) => { const d = declaracaoDaLinha(l); return d ? [d] : []; });

beforeEach(() => {
  linhas = [];
  lerPdf = vi.fn<LerLinhasDoPdf>(async () => [...COMPROVANTE_FICTICIO]);
  api = {
    etapas: vi.fn<DeclaracaoApi['etapas']>(async () => ({ ok: true, dados: ETAPAS })),
    fazendas: vi.fn<DeclaracaoApi['fazendas']>(async () => ({ ok: true, dados: [
      { id: 'A', nome: 'Fazenda Alfa', uf: 'MS', temPecuaria: true }, { id: 'B', nome: 'Fazenda Beta', uf: 'MS', temPecuaria: true },
      { id: 'C', nome: 'Fazenda Gama', uf: null, temPecuaria: true }] })),
    declaracoes: vi.fn<DeclaracaoApi['declaracoes']>(async () => ({ ok: true, dados: { desta: gravadas(), ultimaDeclarada: '2026-05-04' } })),
    fatos: vi.fn<DeclaracaoApi['fatos']>(async () => ({ ok: true, dados: FATOS })),
    gravar: vi.fn<DeclaracaoApi['gravar']>(async (fazendaId, etapaId, campos, versao) => {
      let l = linhas.find((x) => x.fazenda_id === fazendaId);
      if (l && versao !== l.versao) return { ok: false, erro: 'Outra pessoa mudou esta declaração: abra de novo. Nada foi gravado.' };
      if (!l) { l = { id: `d-${fazendaId}`, fazenda_id: fazendaId, etapa_id: etapaId, status: 'rascunho', editados: {}, versao: 0 }; linhas.push(l); }
      Object.assign(l, campos, { versao: Number(l.versao) + 1 });
      return { ok: true, dados: { id: String(l.id), versao: Number(l.versao) } };
    }),
    declarar: vi.fn<DeclaracaoApi['declarar']>(async (id, proposta, comprovante) => {
      const l = linhas.find((x) => x.id === id);
      if (!l) return { ok: false, erro: 'x' };
      Object.assign(l, { status: 'declarada', proposta, comprovante_arquivo: comprovante, declarada_em: '2026-11-24T12:00:00Z', versao: Number(l.versao) + 1 });
      return { ok: true, dados: { versao: Number(l.versao) } };
    }),
    desfazer: vi.fn<DeclaracaoApi['desfazer']>(async (id) => {
      const l = linhas.find((x) => x.id === id);
      if (l) Object.assign(l, { status: 'rascunho', declarada_em: null, versao: Number(l.versao) + 1 });
      return { ok: true, dados: true };
    }),
    egtas: vi.fn<DeclaracaoApi['egtas']>(async () => ({ ok: true, dados: { grava: 0, jaEstava: 0, recusa: [] } })),
    subirPdf: vi.fn<DeclaracaoApi['subirPdf']>(async () => ({ ok: true, dados: true })),
    urlDoArquivo: vi.fn<DeclaracaoApi['urlDoArquivo']>(async () => ({ ok: true, dados: 'https://exemplo.test/x.pdf' })),
    mapaFechado: vi.fn<DeclaracaoApi['mapaFechado']>(async () => ({ ok: true, dados: false })),
    regras: vi.fn<DeclaracaoApi['regras']>(async () => ({ ok: true, dados: { uf: 'MS', orgao: 'IAGRO', guia_texto: '1. Quando: maio e novembro.\n4. Evolução de era: só para a faixa seguinte.',
      guia_fonte: 'Portaria fictícia 1/2025', indice_morte_ate12: 5, indice_morte_adulto: 3 } })),
    gravarRegras: vi.fn<DeclaracaoApi['gravarRegras']>(async () => ({ ok: true, dados: true })),
  };
});

const montar = () => render(<DeclaracaoOrgao clienteId="cli" clienteNome="Cliente Teste" api={api} lerPdf={lerPdf} hoje="2026-11-24"
  contabil={contabilEmMemoria({ escritorio: null, contatos: [], areas: AREAS_FICTICIAS })} />);
const soltar = async () => {
  const input = await screen.findByTestId('input-pdf-orgao');
  fireEvent.change(input, { target: { files: [new File(['%PDF'], 'saldo.pdf', { type: 'application/pdf' })] } });
};
const linha = (s: string, k: number) => screen.getByTestId(`linha-${s}-${k}`);
const celulas = (el: HTMLElement) => within(el).getAllByRole('cell').map((c) => c.textContent);
const comSaldo = async () => { montar(); await soltar(); await waitFor(() => expect(celulas(linha('F', 0))[2]).toBe('15')); };

describe('REBANHO-ORGAO-01 F3 v3 — a tela da declaração', () => {
  it('abre na etapa da vez (2026 · novembro) e na 1ª fazenda a declarar; sem comprovante o órgão é "—" e marcar fica apagado', async () => {
    montar();
    expect((await screen.findByTestId('prazo')).textContent).toBe('prazo 30/11 · faltam 6 dias');
    expect(within(screen.getByTestId('seletor-ano')).getByRole('button').textContent).toMatch(/2026/);
    expect(screen.getByRole('button', { name: 'novembro' }).className).toMatch(/bg-primary/);
    await waitFor(() => expect(api.fatos).toHaveBeenCalledWith('cli', '2026-05-04', '2026-11-30'));
    expect(within(screen.getByTestId('seletor-fazenda')).getAllByRole('button')[0].textContent).toMatch(/Fazenda Alfa/);
    expect(screen.getByTestId('status-da-fazenda').textContent).toBe('a declarar');
    await waitFor(() => expect(celulas(linha('F', 0))[2]).toBe('—'));   // a conta do sistema aparece; o órgão é "—" (nunca 0)
    expect(screen.getByTestId('chip-divergencias').textContent).toBe('sem comprovante lido');
    expect(screen.getByTestId('registrar-evolucao')).toBeDisabled();   // sem comprovante não se registra
    expect(screen.queryByTestId('marcar-declarado')).toBeNull();          // Gabriel 29/11: saiu o "Marcar como declarado"
    expect(screen.getByText('1 fora da UF')).toBeTruthy();
  });

  it('soltar o Comprovante: grava as LINHAS e o arquivo; o SISTEMA é o MAPA do mês da etapa (Gabriel 28/11: sem cortar por data; mês aberto = aviso)', async () => {
    await comSaldo();
    expect(api.subirPdf.mock.calls[0][0]).toBe('cli/orgao/et-nov/A/saldo.pdf');
    const [faz, etapa, campos, versao] = api.gravar.mock.calls[0];
    expect([faz, etapa, versao]).toEqual(['A', 'et-nov', null]);
    expect(campos).toMatchObject({ saldo: { linhas: [...COMPROVANTE_FICTICIO] }, saldo_arquivo: 'cli/orgao/et-nov/A/saldo.pdf' });
    expect(celulas(linha('M', 3))[2]).toBe('4');
    expect(screen.getByTestId('passo-saldo').getAttribute('title')).toMatch(/Comprovante 23\/11\/2026 11:37 · lido$/);
    expect(screen.getByTestId('sistema-F-0').textContent).toBe('25');                      // o mapa de nov inteiro (o nascido em 27/11 conta)
    /* a fazenda do teste NÃO tem novilhas no mapa (só vacas): as fêmeas 13+ são UM bloco, uma diferença só (Gabriel 28/11, BG) */
    expect(screen.getByTestId('sistema-F-1').getAttribute('rowspan')).toBe('3');
    expect(screen.getByTestId('sistema-F-1').getAttribute('title')).toMatch(/não separa novilhas de vacas no mapa/);
    expect(screen.getByTestId('datas-da-comparacao').textContent).toBe('órgão em 23/11/2026 × mapa de nov/2026 · aberto');
    expect(screen.getByTestId('tabela-evolucao').textContent).not.toMatch(/depois de/);
    expect(api.mapaFechado).toHaveBeenCalledWith('A', '2026-11');
    /* a frase que amarra com o Fechamento: o mapa, o órgão, o que se declara e o resultado */
    expect(screen.getByTestId('frase-do-fechamento').textContent).toMatch(/^mapa de nov\/2026: \d+ · órgão 23\/11\/2026: 125 · a declarar: \+\d+ nasc\. · −\d+ mortes · −\d+ consumo → \d+ⓘ$/);
    expect(screen.getByTestId('legenda-estimado').getAttribute('title')).toMatch(/^itálico = estimado pelo tempo/);
    /* R8: a troca de faixa estimada em itálico, com o porquê no title (13-24 pelo tempo; a mais velha do grupo pelo mapa) */
    expect(screen.getByTestId('passa-F-1').closest('td')?.getAttribute('data-estimado')).toBe('tempo');
    expect(screen.getByTestId('passa-F-1').closest('td')?.className).toMatch(/\bitalic\b/);
    expect(screen.getByTestId('sugerido-F-1').getAttribute('title')).toMatch(/estimado pelo tempo: o mapa não separa estas faixas/);
    /* os subtotais por sexo (tabela) e o card "A declarar" (Fêmeas · Machos · Total = os mesmos Sugeridos) */
    const subF = within(screen.getByTestId('subtotal-F')).getAllByRole('cell').map((c) => c.textContent);
    expect(subF[0]).toBe('Total fêmeas');
    expect(screen.getByTestId('subtotal-M')).toBeTruthy();
    expect(screen.getByTestId('sugestao').textContent).toMatch(/A declarar/);
    expect(screen.getByTestId('sugestao').textContent).not.toMatch(/Sugestão| m · /);
    expect(screen.getByTestId('declarar-F').textContent).toBe(subF[7]);   // o card (tabelinha Fêmeas · Machos · Total) = o Sugerido das fêmeas
    /* Gabriel 29/11: o Órgão em cinza; Diferenças e Brucelose ABAIXO da tabela; a coluna da direita só com o "A declarar" */
    expect(screen.getByTestId('orgao-F-0').className).toMatch(/bg-slate-200/);
    const baixo = screen.getByTestId('coluna-direita');                  // 09:35: Brucelose e Diferenças à direita, a tabela sem rolagem
    expect(screen.getByTestId('tabela-sem-rolagem').className).not.toMatch(/overflow/);
    expect(screen.getByTestId('subtotal-F').className).toMatch(/bg-\[#eef1f6\]/);   // regra 09:53: subtotal com cor própria
    expect(within(baixo).getByTestId('diferencas')).toBeTruthy();
    expect(within(baixo).getByTestId('brucelose')).toBeTruthy();
  });

  it('BUG 28/11 (Vera): comprovante lido SEM a data da última declaração (nem no sistema, nem extrato) — a tela diz o que falta, nunca "falta o saldo"', async () => {
    api.declaracoes.mockImplementation(async () => ({ ok: true, dados: { desta: gravadas(), ultimaDeclarada: null } }));
    montar(); await soltar();
    await waitFor(() => expect(api.gravar).toHaveBeenCalled());
    const vazio = await screen.findByTestId('quadro-vazio');
    await waitFor(() => expect(vazio.textContent).toMatch(/Falta a data da última declaração/));
    expect(vazio.textContent).toMatch(/Extrato do Produtor/);
    expect(vazio.textContent).toMatch(/O Comprovante de Saldo já foi lido\./);
    expect(vazio.textContent).not.toMatch(/Falta o saldo do órgão/);
    expect(screen.getByTestId('passo-saldo').getAttribute('title')).toMatch(/falta a data da última declaração/);
    expect(api.fatos).not.toHaveBeenCalled();
  });

  it('o extrato NÃO é obrigatório: digitar "Última declaração" grava a data (editados, com trilha da RPC) e a tabela monta pelos lançamentos desde ela', async () => {
    api.declaracoes.mockImplementation(async () => ({ ok: true, dados: { desta: gravadas(), ultimaDeclarada: null } }));
    montar(); await soltar();
    await screen.findByTestId('quadro-vazio');
    const campo = within(screen.getByTestId('ultima-declaracao')).getByRole('textbox');
    fireEvent.change(campo, { target: { value: '04/05/2026' } });
    fireEvent.blur(campo);
    await waitFor(() => expect(api.gravar.mock.calls.some(([, , c]) => JSON.stringify(c).includes('"ultima_declaracao":{"data":"2026-05-04","fonte":"digitada"}'))).toBe(true));
    await waitFor(() => expect(api.fatos).toHaveBeenCalledWith('cli', '2026-05-04', '2026-11-30'));
    await waitFor(() => expect(celulas(linha('F', 0))[2]).toBe('15'));
    /* editar uma célula NÃO apaga a data */
    const antes = api.gravar.mock.calls.length;
    const nasc = within(screen.getByTestId('nasc-F')).getByRole('textbox');
    fireEvent.change(nasc, { target: { value: '7' } }); fireEvent.blur(nasc);
    await waitFor(() => expect(api.gravar.mock.calls.length).toBeGreaterThan(antes));
    expect(JSON.stringify(api.gravar.mock.calls[api.gravar.mock.calls.length - 1][2])).toContain('"ultima_declaracao":{"data":"2026-05-04"');
  });

  it('soltar o Comprovante da Declaração Semestral preenche a data sozinha (com a fonte) e não mexe no saldo', async () => {
    api.declaracoes.mockImplementation(async () => ({ ok: true, dados: { desta: gravadas(), ultimaDeclarada: null } }));
    lerPdf.mockImplementation(async () => ['Comprovante da Declaração Semestral de Rebanhos',
      'Declaração: | 11112222 | Usuário Registro: | FULANO | Data do Registro: | 04/05/2026 10:04:06']);
    montar(); await soltar();
    await waitFor(() => expect(api.subirPdf).toHaveBeenCalledWith('cli/orgao/et-nov/A/declaracao_anterior.pdf', expect.anything()));
    const campos = api.gravar.mock.calls[0][2];
    expect(campos).toMatchObject({ editados: { ultima_declaracao: { data: '2026-05-04', fonte: 'Comprovante da Declaração nº 11112222',
      arquivo: 'cli/orgao/et-nov/A/declaracao_anterior.pdf' } } });
    expect(Object.keys(campos)).toEqual(['editados']);   // não mexe no saldo
    await waitFor(() => expect(api.fatos).toHaveBeenCalledWith('cli', '2026-05-04', '2026-11-30'));
  });

  it('arrastar o PDF sobre o corpo da tela (tabela/cards) lê e grava como a área pequena — uma vez só', async () => {
    montar();
    const corpo = await screen.findByTestId('corpo-solta-pdf');
    const arquivo = new File(['%PDF'], 'saldo.pdf', { type: 'application/pdf' });
    fireEvent.drop(corpo, { dataTransfer: { files: [arquivo], types: ['Files'] } });
    await waitFor(() => expect(api.gravar).toHaveBeenCalledTimes(1));
    expect(api.subirPdf.mock.calls[0][0]).toBe('cli/orgao/et-nov/A/saldo.pdf');
  });

  it('o clipe dos PDFs (Gabriel 28/11): conta o que está guardado; a lista diz tipo · data · lido; Desfazer tira o PDF da declaração (o arquivo fica)', async () => {
    montar();
    expect((await screen.findByTestId('clipe-declaracao')).hasAttribute('disabled')).toBe(false);  // abre para anexar o laudo
    expect(screen.getByTestId('clipe-declaracao-numero').textContent).toBe('');                      // nada guardado ainda
    await soltar();
    await waitFor(() => expect(screen.getByTestId('clipe-declaracao-numero').textContent).toBe('1'));
    fireEvent.click(screen.getByTestId('clipe-declaracao'));
    const doc = await screen.findByTestId('clipe-doc-saldo');
    expect(doc.textContent).toMatch(/Comprovante de Saldo/);
    expect(doc.textContent).toMatch(/saldo\.pdf/);
    expect(doc.textContent).toMatch(/lido/);
    expect(doc.textContent).not.toMatch(/não lido/);
    const antes = api.gravar.mock.calls.length;
    fireEvent.click(within(doc).getByTestId('desfazer-saldo'));
    await waitFor(() => expect(api.gravar.mock.calls.length).toBe(antes + 1));
    expect(api.gravar.mock.calls[antes][2]).toEqual({ saldo: null, saldo_arquivo: null });
  });

  it('com novilhas no mapa: a comparação das fêmeas em 3 faixas (13-36 bloco de 2 · 37+ separado), com a composição no title', async () => {
    api.fatos.mockImplementation(async () => ({ ok: true, dados: { ...FATOS, rebanho_hoje: [...FATOS.rebanho_hoje, { fazenda_id: 'A', ano_mes: '2026-11', categoria: 'novilhas', cab: 30 }] } }));
    await comSaldo();
    expect(screen.getByTestId('sistema-F-1').getAttribute('rowspan')).toBe('2');
    expect(screen.getByTestId('sistema-F-1').getAttribute('title')).toMatch(/desmama com mais de 12 meses \+ novilhas/);
    expect(screen.getByTestId('sistema-F-3').getAttribute('title')).toMatch(/vacas \(a vaca primípara com menos de 36 meses/);
  });

  it('BUG 28/11 (BG): re-clicar a etapa ativa NÃO apaga a tabela; ir a maio e voltar a novembro remonta pelo saldo guardado, igual', async () => {
    await comSaldo();
    const antes = celulas(linha('F', 0)).join('|');
    fireEvent.click(screen.getByRole('button', { name: 'novembro' }));
    await new Promise((r) => setTimeout(r, 50));
    expect(celulas(linha('F', 0)).join('|')).toBe(antes);
    expect(screen.queryByTestId('quadro-vazio')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'maio' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'maio' }).className).toMatch(/bg-primary/));
    fireEvent.click(screen.getByRole('button', { name: 'novembro' }));
    await waitFor(() => expect(celulas(linha('F', 0)).join('|')).toBe(antes));
  });

  it('"editado para bater": a edição que zera a diferença de um bloco (sem lançamento no sistema) fica sinalizada; o card mostra sistema × você', async () => {
    await comSaldo();
    /* o bloco das fêmeas 13+ do teste: sistema 85 × sugerido 90 (−5); 5 mortes digitadas na 37+ fecham a diferença sem lançamento */
    expect(screen.getByTestId('dif-F-1').textContent).toMatch(/^-5/);
    expect(screen.getByTestId('dif-F-1').hasAttribute('data-editado-para-bater')).toBe(false);
    const mortes = within(screen.getByTestId('mc-F-3')).getByRole('textbox');
    fireEvent.change(mortes, { target: { value: '5' } }); fireEvent.blur(mortes);
    await waitFor(() => expect(screen.getByTestId('dif-F-1').hasAttribute('data-editado-para-bater')).toBe(true));
    expect(screen.getByTestId('dif-F-1').getAttribute('title')).toMatch(/editado para bater/);
    expect(screen.getByTestId('declarar-mortes-F').getAttribute('title')).toBe('sistema: 0 · você: 5');
    expect(screen.getByTestId('declarar-mortes-faixas').getAttribute('title')).toMatch(/fêmea acima de 36 meses: 5 \(você; sistema 0\)/);
    expect(within(screen.getByTestId('sugestao')).getAllByTitle(/^sistema: \d+ · você: \d+$/).length).toBeGreaterThan(0);
  });

  it('BUG 28/11: nenhuma faixa pode ficar negativa — a edição que deixaria a faixa negativa é recusada na hora ("só há N na faixa") e NADA grava', async () => {
    await comSaldo();
    const antes = api.gravar.mock.calls.length;
    const mortes = within(screen.getByTestId('mc-F-3')).getByRole('textbox');
    fireEvent.change(mortes, { target: { value: '100' } }); fireEvent.blur(mortes);
    await waitFor(() => expect(screen.getByTestId('frase-da-declaracao').textContent).toMatch(/só há \d+ na faixa\. Nada foi gravado\./));
    expect(api.gravar.mock.calls.length).toBe(antes);
    expect(Number(screen.getByTestId('sugerido-F-3').textContent)).toBeGreaterThanOrEqual(0);
  });

  it('ⓘ Como fazer: o guia vem da TABELA do órgão (não do código); só o admin edita (prévia e depois grava)', async () => {
    const { unmount } = montar();
    fireEvent.click(await screen.findByTestId('como-fazer'));
    expect((await screen.findByTestId('guia-texto')).textContent).toMatch(/Evolução de era: só para a faixa seguinte/);
    expect(screen.queryByTestId('editar-regras')).toBeNull();               // não é admin
    unmount();
    render(<DeclaracaoOrgao clienteId="cli" clienteNome="Cliente Teste" api={api} lerPdf={lerPdf} hoje="2026-11-24" admin
      contabil={contabilEmMemoria({ escritorio: null, contatos: [], areas: AREAS_FICTICIAS })} />);
    fireEvent.click(await screen.findByTestId('como-fazer'));
    fireEvent.click(await screen.findByTestId('editar-regras'));
    fireEvent.change(screen.getByTestId('regras-texto'), { target: { value: 'texto novo' } });
    fireEvent.click(screen.getByTestId('salvar-regras'));
    await waitFor(() => expect(api.gravarRegras).toHaveBeenCalledTimes(2));
    expect(api.gravarRegras.mock.calls.map((c) => c[2])).toEqual([true, false]);   // a prévia antes de gravar
    expect(api.gravarRegras.mock.calls[1][1]).toMatchObject({ guia_texto: 'texto novo', indice_morte_ate12: 5, indice_morte_adulto: 3 });
  });

  it('mortes + consumo acima do índice do órgão: ⚠ na faixa (só aviso, nada bloqueia) e o laudo entra pelo 📎', async () => {
    await comSaldo();
    expect(screen.queryByTestId('acima-do-indice-F-3')).toBeNull();
    const mortes = within(screen.getByTestId('mc-F-3')).getByRole('textbox');
    fireEvent.change(mortes, { target: { value: '3' } }); fireEvent.blur(mortes);    // 3 de 40 = 7,5% > 3%
    const alerta = await screen.findByTestId('acima-do-indice-F-3');
    expect(alerta.getAttribute('title')).toMatch(/7,5% da faixa no semestre — acima do índice de 3%.*Não bloqueia: anexe o laudo/);
    fireEvent.click(screen.getByTestId('clipe-declaracao'));
    fireEvent.change(await screen.findByTestId('input-anexar-laudo'), { target: { files: [new File(['%PDF'], 'laudo.pdf', { type: 'application/pdf' })] } });
    await waitFor(() => expect(JSON.stringify(api.gravar.mock.calls[api.gravar.mock.calls.length - 1][2])).toMatch(/"laudos":\[\{"arquivo":"cli\/orgao\/et-nov\/A\/laudo_\d+\.pdf","nome":"laudo\.pdf"/));
  });

  it('CONTADOR-CONTATOS-01: com o escritório cadastrado, "Enviar ao contador" já vem com o contato de REBANHO (área da tela); o inativo e o de outra área não', async () => {
    const contabil = contabilEmMemoria({ escritorio: { nome: 'Escritório Teste', documento: null, crc: null, email: null, fone: null, cidade: null, uf: null }, areas: AREAS_FICTICIAS,
      contatos: [{ id: 'c1', nome: 'Fulano', email: 'fulano@escritorio.test', fone: null, areas: ['rebanho', 'ir'], ativo: true },
        { id: 'c2', nome: 'Beltrano', email: 'beltrano@escritorio.test', fone: null, areas: ['fiscal'], ativo: true },
        { id: 'c3', nome: 'Antigo', email: 'antigo@escritorio.test', fone: null, areas: ['rebanho'], ativo: false }] });
    render(<DeclaracaoOrgao clienteId="cli" clienteNome="Cliente Teste" api={api} lerPdf={lerPdf} hoje="2026-11-24" contabil={contabil} />);
    fireEvent.keyDown(await screen.findByTestId('exportar'), { key: 'Enter' });
    fireEvent.click(await screen.findByTestId('exportar-enviar-contador'));
    await waitFor(() => expect(screen.getAllByTestId('envio-chip').map((c) => c.textContent)).toEqual(['Fulano✕']));
    expect(screen.getByTestId('envio-texto').textContent).toMatch(/^Olá, Fulano\./);
    expect(screen.getByTestId('modal-envio').textContent).toMatch(/contatos de Escritório Teste/);
  });

  it('o PDF que não é do órgão: a frase e NADA grava (nem sobe)', async () => {
    lerPdf.mockResolvedValue([...PDF_QUALQUER]);
    montar();
    await soltar();
    await waitFor(() => expect(screen.getByTestId('frase-da-declaracao').textContent).toMatch(/Nada foi gravado/));
    expect(api.subirPdf).not.toHaveBeenCalled();
    expect(api.gravar).not.toHaveBeenCalled();
  });

  it('editar uma célula grava o editado (com a versão); o ↺ volta ao sugerido', async () => {
    await comSaldo();
    const campo = within(screen.getByTestId('nasc-F')).getByRole('textbox');
    fireEvent.change(campo, { target: { value: '9' } });
    fireEvent.blur(campo);
    await waitFor(() => expect(api.gravar).toHaveBeenCalledTimes(2));
    expect(api.gravar.mock.calls[1][2]).toEqual({ editados: { F: { nascimentos: 9 } } });
    expect(api.gravar.mock.calls[1][3]).toBe(1);
    await waitFor(() => expect(screen.getByTestId('nasc-F-voltar').className).not.toMatch(/invisible/));
    fireEvent.click(screen.getByTestId('nasc-F-voltar'));
    await waitFor(() => expect(api.gravar).toHaveBeenCalledTimes(3));
    expect(api.gravar.mock.calls[2][2]).toEqual({ editados: {} });
  });

  it('a diferença com causa: ⓘ abre o modal com a causa do sistema e a regra de não sugerir morte', async () => {
    await comSaldo();
    fireEvent.click(screen.getByTestId('causa-F-1'));
    const m = await screen.findByTestId('modal-causa');
    expect(m.textContent).toMatch(/Fêmea de 13 meses ou mais · não fecha/);
    expect(m.textContent).toMatch(/contagem sem registro/);
    expect(m.textContent).toMatch(/Ajuste de contagem de vacas \(−5\) em 30\/09\/2026/);
    expect(m.textContent).toMatch(/não sugere morte/);
  });

  it('o FLUXO (Gabriel 29/11): Registrar evolução → Enviar ao contador → Importar a declaração aprovada (desta campanha) ENCERRA com o declarado; desfazer pede motivo', async () => {
    /* a aba "abre" (não null): sem isso o PDF cai no "baixar" e o jsPDF grava o arquivo no disco do teste */
    const abrir = vi.spyOn(window, 'open').mockImplementation(() => window);
    if (typeof URL.createObjectURL !== 'function') Object.assign(URL, { createObjectURL: () => 'blob:teste', revokeObjectURL: () => {} });
    await comSaldo();
    expect(screen.getByTestId('fluxo').getAttribute('data-estado')).toBe('a_declarar');
    fireEvent.click(screen.getByTestId('registrar-evolucao'));
    await waitFor(() => expect(screen.getByTestId('fluxo').getAttribute('data-estado')).toBe('registrada'));
    expect(JSON.stringify(api.gravar.mock.calls[api.gravar.mock.calls.length - 1][2])).toMatch(/"fluxo":\{"registrada":\{"em":"[^"]+","versao":\d+\}\}/);
    expect(screen.getByTestId('status-da-fazenda').textContent).toBe('registrada');
    fireEvent.keyDown(screen.getByTestId('enviar'), { key: 'Enter' });
    fireEvent.click(await screen.findByTestId('enviar-contador'));
    /* CONTADOR-CONTATOS-01: "ao contador" abre o MODAL ÚNICO de envio (o mesmo do Exportar ▾); sem contato cadastrado, digita-se o e-mail */
    const digitado = await screen.findByTestId('envio-digitado');
    expect(screen.getByTestId('envio-marcar').hasAttribute('disabled')).toBe(true);          // ninguém no Para: não marca
    fireEvent.change(digitado, { target: { value: 'contador@escritorio' } }); fireEvent.keyDown(digitado, { key: 'Enter' });
    expect(screen.getByTestId('envio-erro-digitado').textContent).toMatch(/E-mail inválido/);   // nunca em toast
    fireEvent.change(digitado, { target: { value: 'contador@escritorio.test' } }); fireEvent.keyDown(digitado, { key: 'Enter' });
    expect(screen.getAllByTestId('envio-chip').map((c) => c.textContent)).toEqual(['contador@escritorio.test✕']);
    expect(screen.getByDisplayValue(/^Evolução do rebanho novembro\/2026 — Cliente Teste · \d+ fazendas?$/).getAttribute('data-testid')).toBe('envio-assunto');
    fireEvent.click(screen.getByTestId('envio-marcar'));
    await waitFor(() => expect(screen.getByTestId('fluxo').getAttribute('data-estado')).toBe('enviada'));
    expect(JSON.stringify(api.gravar.mock.calls[api.gravar.mock.calls.length - 1][2]))
      .toMatch(/"enviada":\{"em":"[^"]+","destino":"contador","para":\[\{"nome":null,"email":"contador@escritorio.test"\}\],"via":"manual"\}/);
    /* o comprovante da declaração DESTA campanha (fictício): 8 linhas de bovino que fecham */
    lerPdf.mockImplementation(async () => ['Comprovante da Declaração Semestral de Rebanhos',
      'Declaração: | 99990001 | Usuário Registro: | FULANO | Data do Registro: | 28/11/2026 10:00:00',
      'Produtor: | 00000000000 - FULANO | Campanha: | DECLARAÇÃO DE REBANHO NOVEMBRO/2026 - EXEMPLO', 'ESPÉCIE: | BOVINO | TRANSF. DE ERA',
      '0 A 12 MESES | 15 | 6 | 0 | 0 | 0 | 0 | 21', '13 A 24 MESES | 20 | 0 | 0 | 0 | 0 | 0 | 20', '25 A 36 MESES | 30 | 0 | 0 | 0 | 0 | 0 | 30',
      'ACIMA DE 36 MESES | 40 | 0 | 2 | 0 | 0 | 0 | 38', '0 A 12 MESES | 11 | 5 | 0 | 0 | 0 | 0 | 16', '13 A 24 MESES | 2 | 0 | 0 | 0 | 0 | 0 | 2',
      '25 A 36 MESES | 3 | 0 | 0 | 0 | 0 | 0 | 3', 'ACIMA DE 36 MESES | 4 | 0 | 0 | 0 | 0 | 0 | 4', 'TOTAL | 125 | 11 | 2 | 0 | 0 | 0 | 134']);
    fireEvent.change(screen.getByTestId('input-importar-aprovada'), { target: { files: [new File(['%PDF'], 'declaracao.pdf', { type: 'application/pdf' })] } });
    await waitFor(() => expect(api.declarar).toHaveBeenCalledTimes(1));
    const [id, proposta, comprovante] = api.declarar.mock.calls[0];
    expect([id, comprovante]).toEqual(['d-A', 'cli/orgao/et-nov/A/declaracao_aprovada.pdf']);
    expect(proposta).toMatchObject({ declarado_no_orgao: { numero: '99990001', data: '2026-11-28' } });
    expect(proposta).toMatchObject({ linhas: { F: [{ proposto: 21 }, { proposto: 20 }, { proposto: 30 }, { proposto: 38 }] } });   // vale o DECLARADO no órgão
    expect(JSON.stringify(proposta)).toContain('"sistema":{"F":[{"de":0,"ate":0,"cab":25,"proposto":21,"dif":4}');   // a Dif. passa a ser mapa - DECLARADO (25 - 21)
    await waitFor(() => expect(screen.getByTestId('fluxo').getAttribute('data-estado')).toBe('declarada'));
    expect(screen.getByTestId('frase-da-declaracao').textContent).toMatch(/^Declarada \(nº 99990001\)/);
    expect(screen.getByTestId('status-da-fazenda').textContent).toBe('declarada ✓');
    fireEvent.click(screen.getByTestId('desfazer-declarado'));
    fireEvent.change(screen.getByPlaceholderText('Motivo do cancelamento (obrigatório)'), { target: { value: 'errei a faixa' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar cancelamento' }));
    await waitFor(() => expect(api.desfazer).toHaveBeenCalledWith('d-A', 'errei a faixa'));
    abrir.mockRestore();
  });

  it('IAGRO-DECLARACAO-REGISTRADA (Chat 30/11): a declaração DESTA campanha já registrada no órgão FORA do sistema encerra SEM o saldo (cria a linha; vale o declarado; Dif. contra o sistema)', async () => {
    lerPdf.mockImplementation(async () => ['Comprovante da Declaração Semestral de Rebanhos',
      'Declaração: | 99990002 | Usuário Registro: | FULANO | Data do Registro: | 10/11/2026 12:23:00',
      'Produtor: | 00000000000 - FULANO | Campanha: | DECLARAÇÃO DE REBANHO NOVEMBRO/2026 - EXEMPLO', 'ESPÉCIE: | BOVINO | TRANSF. DE ERA',
      '0 A 12 MESES | 15 | 6 | 0 | 0 | 0 | 0 | 21', '13 A 24 MESES | 20 | 0 | 0 | 0 | 0 | 0 | 20', '25 A 36 MESES | 30 | 0 | 0 | 0 | 0 | 0 | 30',
      'ACIMA DE 36 MESES | 40 | 0 | 2 | 0 | 0 | 0 | 38', '0 A 12 MESES | 11 | 5 | 0 | 0 | 0 | 0 | 16', '13 A 24 MESES | 2 | 0 | 0 | 0 | 0 | 0 | 2',
      '25 A 36 MESES | 3 | 0 | 0 | 0 | 0 | 0 | 3', 'ACIMA DE 36 MESES | 4 | 0 | 0 | 0 | 0 | 0 | 4', 'TOTAL | 125 | 11 | 2 | 0 | 0 | 0 | 134']);
    montar();
    await waitFor(() => expect(screen.getByTestId('status-da-fazenda').textContent).toBe('a declarar'));
    expect(linhas).toHaveLength(0);                                       // nenhum saldo, nenhuma linha gravada
    await soltar();
    await waitFor(() => expect(api.declarar).toHaveBeenCalledTimes(1));
    expect(api.gravar).toHaveBeenCalledWith('A', 'et-nov', { editados: {} }, null);   // a linha nasce para receber a declaração
    const [id, proposta, comprovante, versao] = api.declarar.mock.calls[0];
    expect([id, comprovante, versao]).toEqual(['d-A', 'cli/orgao/et-nov/A/declaracao_aprovada.pdf', 1]);
    expect(proposta).toMatchObject({ referencia: '2026-11-10', declarado_no_orgao: { numero: '99990002', data: '2026-11-10', registrado: null, fora_do_sistema: true } });
    expect(proposta).toMatchObject({ linhas: { F: [{ proposto: 21 }, { proposto: 20 }, { proposto: 30 }, { proposto: 38 }] } });
    await waitFor(() => expect(screen.getByTestId('status-da-fazenda').textContent).toBe('declarada ✓'));
    expect(screen.getByTestId('frase-da-declaracao').textContent)
      .toMatch(/^Declaração já registrada no órgão reconhecida \(nº 99990002, 10\/11\/2026, fora do sistema\): vale o declarado, 134 cab\./);
  });

  it('IAGRO-ENCERRADA-COMPROVANTE (Chat 01/12 08:00): a etapa ENCERRADA aceita o comprovante da declaração feita no órgão (o resto não) e marca "fora do prazo"', async () => {
    const declaracao = (data: string, campanha: string) => ['Comprovante da Declaração Semestral de Rebanhos',
      `Declaração: | 99990003 | Usuário Registro: | FULANO | Data do Registro: | ${data} 09:10:00`,
      `Produtor: | 00000000000 - FULANO | Campanha: | DECLARAÇÃO DE REBANHO ${campanha} - EXEMPLO`, 'ESPÉCIE: | BOVINO | TRANSF. DE ERA',
      '0 A 12 MESES | 15 | 6 | 0 | 0 | 0 | 0 | 21', '13 A 24 MESES | 20 | 0 | 0 | 0 | 0 | 0 | 20', '25 A 36 MESES | 30 | 0 | 0 | 0 | 0 | 0 | 30',
      'ACIMA DE 36 MESES | 40 | 0 | 2 | 0 | 0 | 0 | 38', '0 A 12 MESES | 11 | 5 | 0 | 0 | 0 | 0 | 16', '13 A 24 MESES | 2 | 0 | 0 | 0 | 0 | 0 | 2',
      '25 A 36 MESES | 3 | 0 | 0 | 0 | 0 | 0 | 3', 'ACIMA DE 36 MESES | 4 | 0 | 0 | 0 | 0 | 0 | 4', 'TOTAL | 125 | 11 | 2 | 0 | 0 | 0 | 134'];
    render(<DeclaracaoOrgao clienteId="cli" clienteNome="Cliente Teste" api={api} lerPdf={lerPdf} hoje="2026-12-01" />);
    fireEvent.click(await screen.findByRole('button', { name: 'novembro' }));
    await waitFor(() => expect(screen.getByTestId('prazo').textContent).toBe('etapa encerrada em 30/11/2026 · só leitura'));
    fireEvent.click(within(screen.getByTestId('seletor-fazenda')).getAllByRole('button')[0]);
    fireEvent.click(await screen.findByText('Fazenda Alfa'));             // a fazenda escolhida (como o Gabriel escolhe a Sto. Expedito)
    expect(screen.getByTestId('soltar-pdf-orgao').textContent).toMatch(/Soltar comprovante/);
    /* a declaração de OUTRA campanha (maio) não entra na encerrada: nada grava */
    lerPdf.mockImplementation(async () => declaracao('04/05/2026', 'MAIO/2026'));
    await soltar();
    await waitFor(() => expect(screen.getByTestId('frase-da-declaracao').textContent).toMatch(/^Etapa encerrada: aqui só entra o comprovante da declaração/));
    expect(api.gravar).not.toHaveBeenCalled();
    expect(api.declarar).not.toHaveBeenCalled();
    /* a desta campanha, registrada no órgão DEPOIS do prazo (02/12): aceita e marcada */
    lerPdf.mockImplementation(async () => declaracao('02/12/2026', 'NOVEMBRO/2026'));
    await soltar();
    await waitFor(() => expect(api.declarar).toHaveBeenCalledTimes(1));
    expect(api.declarar.mock.calls[0][1]).toMatchObject({ declarado_no_orgao: { numero: '99990003', data: '2026-12-02', fora_do_sistema: true, fora_do_prazo: true } });
    await waitFor(() => expect(screen.getByTestId('fluxo').textContent).toMatch(/declarada ✓ .* · fora do prazo$/));
    expect(screen.getByTestId('frase-da-declaracao').textContent).toMatch(/\(nº 99990003, 02\/12\/2026, fora do sistema, fora do prazo\)/);
    expect(screen.getByTestId('faixa-so-leitura')).toBeTruthy();         // declarada: agora sim, só leitura
  });

  it('o comprovante de OUTRA campanha (a anterior) NÃO encerra: só dá a data da última declaração', async () => {
    await comSaldo();
    lerPdf.mockImplementation(async () => ['Comprovante da Declaração Semestral de Rebanhos',
      'Declaração: | 11112222 | Usuário Registro: | FULANO | Data do Registro: | 04/05/2026 10:04:06',
      'Produtor: | 00000000000 - FULANO | Campanha: | DECLARAÇÃO DE REBANHO MAIO/2026 - EXEMPLO', 'ESPÉCIE: | BOVINO | TRANSF. DE ERA',
      '0 A 12 MESES | 15 | 6 | 0 | 0 | 0 | 0 | 21', '13 A 24 MESES | 20 | 0 | 0 | 0 | 0 | 0 | 20', '25 A 36 MESES | 30 | 0 | 0 | 0 | 0 | 0 | 30',
      'ACIMA DE 36 MESES | 40 | 0 | 2 | 0 | 0 | 0 | 38', '0 A 12 MESES | 11 | 5 | 0 | 0 | 0 | 0 | 16', '13 A 24 MESES | 2 | 0 | 0 | 0 | 0 | 0 | 2',
      '25 A 36 MESES | 3 | 0 | 0 | 0 | 0 | 0 | 3', 'ACIMA DE 36 MESES | 4 | 0 | 0 | 0 | 0 | 0 | 4', 'TOTAL | 125 | 11 | 2 | 0 | 0 | 0 | 134']);
    const antes = api.gravar.mock.calls.length;
    await soltar();
    await waitFor(() => expect(api.gravar.mock.calls.length).toBe(antes + 1));
    expect(api.declarar).not.toHaveBeenCalled();                          // maio/2026 ≠ a etapa de novembro: não encerra
    expect(JSON.stringify(api.gravar.mock.calls[antes][2])).toMatch(/"ultima_declaracao":\{"data":"2026-05-04"/);
  });

  it('a etapa encerrada (maio) abre só leitura, sem pedir fatos dela; a fazenda sem rebanho mostra o vazio DENTRO do quadro e os cards ficam', async () => {
    montar();
    await waitFor(() => expect(api.fatos).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole('button', { name: 'maio' }));
    await waitFor(() => expect(screen.getByTestId('prazo').textContent).toBe('etapa encerrada em 02/06/2026 · só leitura'));
    /* IAGRO-ENCERRADA-COMPROVANTE: sem declaração marcada, a encerrada aceita o comprovante do órgão (nada de "Só leitura" mudo) */
    await waitFor(() => expect(screen.getByTestId('soltar-pdf-orgao').textContent).toMatch(/Soltar comprovante/));
    expect(screen.queryByTestId('faixa-so-leitura')).toBeNull();
    expect(api.fatos).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'novembro' }));
    fireEvent.click(within(screen.getByTestId('seletor-fazenda')).getAllByRole('button')[0]);
    fireEvent.click(await screen.findByText('Fazenda Beta'));
    await waitFor(() => expect(screen.getByTestId('status-da-fazenda').textContent).toBe('sem rebanho'));
    expect(screen.getByTestId('quadro-vazio').textContent).toMatch(/Sem rebanho nesta etapa/);
    for (const c of ['sugestao', 'diferencas', 'brucelose']) expect(screen.getByTestId(c)).toBeTruthy();
    expect(screen.getByTestId('chip-divergencias').textContent).toBe('sem rebanho nesta etapa');
  });
});
