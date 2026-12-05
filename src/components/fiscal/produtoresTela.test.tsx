/**
 * FISCAL onda 1 (a) — a tela de Produtores com a API INJETADA (a mesma porta da bancada): nada fala com o banco.
 *   T1 a lista mostra os titulares com o selo; abre no primeiro; o "+ Produtor" abre a ficha nova só com a Identificação (as outras apagadas)
 *   T2 Salvar = PRÉVIA ANTES: vai ao banco com simular = true e SÓ o que mudou; "Gravar" repete com false; depois o Desfazer manda o de antes
 *   T3 pendência (sem nome) não vai ao banco: o campo fica vermelho e a frase vai ao RODAPÉ (nunca toast)
 *   T4 Inativar pede a prévia com { ativo: false }; a recusa do banco fica no rodapé
 *   T5 a composição da fazenda: ✎ abre a composição INTEIRA (o terceiro junto); a prévia manda o 1º dia do mês e todos os titulares
 *   T6 "nada muda" na prévia apaga o Gravar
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

import { ProdutoresTela } from './ProdutoresTela';
import { ProdutoresApiProvider } from '@/hooks/useProdutores';
import { titularDaLinha, type Titular } from '@/lib/fiscal/produtores';
import type { CondicaoDoHistorico, ProdutoresApi, Resultado } from '@/lib/fiscal/produtoresApi';

const VERA = titularDaLinha({
  id: 't-vera', nome: 'Produtora Sintética', documento: '52998224725', documento_formatado: '529.982.247-25', tipo: 'PF', papel: 'produtor',
  email_fiscal: 'fiscal@teste.com.br', uf: 'MS', regime_ir: 'pf_atividade_rural', ativo: true, ies: [{ uf: 'MS', ie: '281234567', fazenda_id: 'f1' }],
  fazendas: [{ fazenda_id: 'f1', fazenda: 'Faz. Exemplo', participacao: 50, condicao: 'condomino', registra: 'so_a_parte', desde: '2020-01-01', ate: null }],
  condicao_ibs: { condicao: 'nao_contribuinte', desde: '2026-01-01', motivo: 'abaixo do limite' }, grupo: [], contas: [], acordos: 0, pendencias: [],
});
const HIGINO = titularDaLinha({
  id: 't-hig', nome: 'Terceiro Sintético', documento: '12345678909', documento_formatado: '123.456.789-09', tipo: 'PF', papel: 'terceiro', ativo: true,
  fazendas: [{ fazenda_id: 'f1', fazenda: 'Faz. Exemplo', participacao: 50, condicao: 'condomino', registra: 'total', desde: '2020-01-01', ate: null }],
  ies: [], grupo: [], contas: [], acordos: 0, pendencias: [],
});

let gravarTitular: ReturnType<typeof vi.fn>;
let gravarComposicao: ReturnType<typeof vi.fn>;
let pediuHistorico: (id: string) => void;
let respostaTitular: (dados: Record<string, unknown>, simular: boolean) => Resultado<unknown>;

function api(titulares: Titular[], historico: Record<string, CondicaoDoHistorico[]> = {}): ProdutoresApi {
  const ok = <T,>(dados: T): Promise<Resultado<T>> => Promise.resolve({ ok: true, dados });
  return {
    lista: () => ok([...titulares]), acordos: () => ok([]), historicoDaCondicao: (_c, id) => { pediuHistorico(id); return ok(historico[id] ?? []); }, imoveis: () => ok([]), contas: () => ok([]),
    gravarTitular: (c, id, d, s) => {
      gravarTitular(c, id, d, s);
      const r = respostaTitular(d, s);
      /* gravar de verdade muda a lista relida (como o banco) */
      if (!s && r.ok && typeof d.email_fiscal === 'string') { const i = titulares.findIndex(t => t.id === id); if (i >= 0) titulares[i] = { ...titulares[i], email_fiscal: d.email_fiscal }; }
      return Promise.resolve(r);
    },
    gravarComposicao: (f, i, p, s) => { gravarComposicao(f, i, p, s); return ok({ frase: 'Faz. Exemplo: nova composição.', antes: [], depois: [], avisos: [] }); },
    gravarCondicao: () => ok({}), gravarGrupo: () => ok({}), gravarContaTitular: () => ok({}), gravarAcordo: () => ok({}),
  };
}
function montar(titulares: Titular[] = [{ ...VERA }, { ...HIGINO }], historico: Record<string, CondicaoDoHistorico[]> = {}) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={qc}><ProdutoresApiProvider api={api(titulares, historico)}><ProdutoresTela modoInicial="editar" /></ProdutoresApiProvider></QueryClientProvider>);
}
const previa = () => screen.getByTestId('produtores-previa');

beforeEach(() => {
  cleanup(); toastErro.mockReset();
  /* a tela de mesa (≥ 1200px): abas com o nome inteiro; o T7 mede a janela estreita */
  Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: 1440 });
  gravarTitular = vi.fn(); gravarComposicao = vi.fn(); pediuHistorico = vi.fn();
  respostaTitular = (d, s) => ({ ok: true, dados: { frase: s ? 'Atualiza Produtora Sintética (CPF 529.982.247-25).' : '', diferencas: Object.keys(d).map(k => ({ campo: k, antes: null, depois: d[k] })), titular_id: 't-vera' } });
});

describe('Cadastros › Produtores', () => {
  it('T12 (PRODUTORES-CONTATOS-01) PF: "Contatos pessoais" separados do Contato fiscal, sem representante; telefone mascarado; e-mail ruim = frase; o que falta para o OF fica âmbar; o Gravar leva o contato', async () => {
    montar([{ ...VERA, pendencias: ['Falta para o Open Finance: e-mail pessoal'] }, { ...HIGINO }]);
    const email = await screen.findByTestId('produtor-email-pessoal');
    expect(screen.queryByTestId('produtor-rep-nome')).toBeNull();
    expect(email.className).toContain('border-amber-500');
    expect(screen.getByTestId('produtor-frase-email-pessoal').textContent).toBe('Falta para o Open Finance: e-mail pessoal');
    fireEvent.change(email, { target: { value: 'sem-arroba' } }); fireEvent.blur(email);
    expect(screen.getByTestId('produtor-frase-email-pessoal').textContent).not.toBe('Falta para o Open Finance: e-mail pessoal');
    expect(email.className).toContain('border-destructive');
    fireEvent.change(email, { target: { value: 'rita@exemplo.com.br' } });
    fireEvent.change(screen.getByTestId('produtor-celular'), { target: { value: '34998765432' } });
    expect(screen.getByTestId('produtor-celular')).toHaveProperty('value', '(34) 99876-5432');
    fireEvent.click(screen.getByTestId('produtor-salvar'));
    await waitFor(() => expect(gravarTitular).toHaveBeenLastCalledWith('cli', 't-vera', { email_pessoal: 'rita@exemplo.com.br', celular: '(34) 99876-5432' }, true));
    expect(screen.getByTestId('produtor-email')).toHaveProperty('value', 'fiscal@teste.com.br');
  });

  it('T13 (PRODUTORES-CONTATOS-01) PJ: o "Representante legal" aparece; CPF inválido = frase; a pendência do OF marca o nome', async () => {
    const EMPRESA = titularDaLinha({ id: 't-pj', nome: 'Agro Sintética Ltda', documento: '11222333000181', documento_formatado: '11.222.333/0001-81', tipo: 'PJ',
      papel: 'produtor', ativo: true, ies: [], fazendas: [], grupo: [], contas: [], acordos: 0, pendencias: ['Falta para o Open Finance: representante legal (nome, CPF e e-mail)'] });
    montar([EMPRESA]);
    const nome = await screen.findByTestId('produtor-rep-nome');
    expect(nome.className).toContain('border-amber-500');
    const cpf = screen.getByTestId('produtor-rep-cpf');
    fireEvent.change(cpf, { target: { value: '39053344704' } }); fireEvent.blur(cpf);
    expect(screen.getByTestId('produtor-frase-rep-cpf').textContent).not.toBe('');
    fireEvent.change(cpf, { target: { value: '39053344705' } });
    expect(screen.getByTestId('produtor-frase-rep-cpf').textContent).toBe('');
  });

  it('T1 a lista com o selo; abre no primeiro; o novo só tem a Identificação', async () => {
    montar();
    const itens = await screen.findAllByTestId('produtores-item');
    expect(itens.map(i => i.textContent)).toEqual([expect.stringContaining('não contribuinte'), expect.stringContaining('terceiro')]);
    expect(screen.getByTestId('produtor-nome')).toHaveProperty('value', 'Produtora Sintética');
    fireEvent.click(screen.getByTestId('produtores-novo'));
    await waitFor(() => expect(screen.getByTestId('produtor-nome')).toHaveProperty('value', ''));
    const fazendas = screen.getByTestId('produtor-guia-fazendas');
    expect(fazendas).toHaveProperty('disabled', true);
    expect(fazendas.getAttribute('title')).toBe('salve o produtor primeiro');
  });

  it('T2 Salvar = prévia antes, só o que mudou; Gravar repete com false; Desfazer manda o de antes', async () => {
    montar();
    const nome = await screen.findByTestId('produtor-nome');
    expect(screen.getByTestId('produtor-salvar')).toHaveProperty('disabled', true);
    fireEvent.change(screen.getByDisplayValue('fiscal@teste.com.br'), { target: { value: 'novo@teste.com.br' } });
    fireEvent.click(screen.getByTestId('produtor-salvar'));
    await waitFor(() => expect(gravarTitular).toHaveBeenCalledTimes(1));
    expect(gravarTitular).toHaveBeenLastCalledWith('cli', 't-vera', { email_fiscal: 'novo@teste.com.br' }, true);
    expect(within(previa()).getByTestId('produtores-previa-frase').textContent).toBe('Atualiza Produtora Sintética (CPF 529.982.247-25).');
    fireEvent.click(within(previa()).getByTestId('produtores-previa-gravar'));
    await waitFor(() => expect(gravarTitular).toHaveBeenLastCalledWith('cli', 't-vera', { email_fiscal: 'novo@teste.com.br' }, false));
    expect(nome).toBeTruthy();
    /* a lista relida já traz o e-mail novo — e a ficha VOLTOU ao VER (CADASTROS-PADRAO-01); o Desfazer segue no rodapé e manda o de antes, com prévia */
    await waitFor(() => expect(screen.getByTestId('ver-produtor-email-fiscal').textContent).toContain('novo@teste.com.br'));
    await waitFor(() => expect(screen.getByTestId('produtor-desfazer')).toHaveProperty('disabled', false));
    fireEvent.click(screen.getByTestId('produtor-desfazer'));
    await waitFor(() => expect(gravarTitular).toHaveBeenLastCalledWith('cli', 't-vera', { email_fiscal: 'fiscal@teste.com.br' }, true));
    fireEvent.click(within(await screen.findByTestId('produtores-previa')).getByTestId('produtores-previa-gravar'));
    await waitFor(() => expect(gravarTitular).toHaveBeenLastCalledWith('cli', 't-vera', { email_fiscal: 'fiscal@teste.com.br' }, false));
    await waitFor(() => expect(screen.getByTestId('produtor-desfazer')).toHaveProperty('disabled', true));
  });

  it('T3 sem nome não vai ao banco: vermelho + frase no rodapé, nunca toast', async () => {
    montar();
    fireEvent.click(await screen.findByTestId('produtores-novo'));
    fireEvent.change(screen.getByTestId('produtor-documento'), { target: { value: '111.444.777-35' } });
    fireEvent.click(screen.getByTestId('produtor-salvar'));
    expect(gravarTitular).not.toHaveBeenCalled();
    expect(screen.getByTestId('produtor-rodape').textContent).toBe('Informe o nome do titular.');
    expect(screen.getByTestId('produtor-nome').className).toContain('border-destructive');
    expect(toastErro).not.toHaveBeenCalled();
  });

  it('T4 Inativar pede a prévia com { ativo: false }; a recusa do banco fica no rodapé', async () => {
    respostaTitular = () => ({ ok: false, erro: 'Produtora Sintética tem participação vigente em Faz. Exemplo: encerre a participação antes de inativar.' });
    montar();
    fireEvent.click(await screen.findByTestId('produtor-ativo'));
    await waitFor(() => expect(gravarTitular).toHaveBeenLastCalledWith('cli', 't-vera', { ativo: false }, true));
    await waitFor(() => expect(screen.getByTestId('produtor-rodape').textContent).toBe('Produtora Sintética tem participação vigente em Faz. Exemplo: encerre a participação antes de inativar.'));
    expect(screen.queryByTestId('produtores-previa')).toBeNull();
    expect(toastErro).not.toHaveBeenCalled();
  });

  it('T5 a composição: ✎ abre a fazenda inteira; a prévia manda o 1º dia do mês e todos os titulares', async () => {
    montar();
    await screen.findByTestId('produtor-nome');
    fireEvent.click(screen.getByTestId('produtor-guia-fazendas'));
    const linha = await screen.findByTestId('produtor-fazenda');
    expect(linha.textContent).toContain('Terceiro Sintético 50%');
    fireEvent.click(within(linha).getByTitle('editar a composição desta fazenda'));
    const dialogo = await screen.findByTestId('produtor-composicao-dialog');
    expect(within(dialogo).getAllByTestId('produtor-composicao-linha')).toHaveLength(2);
    expect(within(dialogo).getByTestId('produtor-composicao-soma').textContent).toBe('soma 100%');
    fireEvent.click(within(dialogo).getByTestId('produtor-composicao-previa'));
    await waitFor(() => expect(gravarComposicao).toHaveBeenCalledTimes(1));
    const [faz, inicio, partes, simular] = gravarComposicao.mock.calls[0];
    expect([faz, inicio, simular]).toEqual(['f1', '2020-01-01', true]);
    expect(partes).toEqual([
      { titular_id: 't-vera', participacao: 50, condicao: 'condomino', registra: 'so_a_parte' },
      { titular_id: 't-hig', participacao: 50, condicao: 'condomino', registra: 'total' },
    ]);
  });

  it('T6 "nada muda" na prévia apaga o Gravar', async () => {
    respostaTitular = () => ({ ok: true, dados: { frase: 'Produtora Sintética: nada muda.', diferencas: [] } });
    montar();
    fireEvent.change(await screen.findByDisplayValue('fiscal@teste.com.br'), { target: { value: 'x@teste.com.br' } });
    fireEvent.click(screen.getByTestId('produtor-salvar'));
    const gravar = await screen.findByTestId('produtores-previa-gravar');
    expect(gravar).toHaveProperty('disabled', true);
    expect(gravar.getAttribute('title')).toBe('nada muda: não há o que gravar');
  });

  it('T7 (PRODUTORES-TELA-02) abas POR EXTENSO em qualquer largura (o longo no title); abaixo de 1200px o botão da ficha só com o ícone', async () => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: 1126 });
    montar();
    await screen.findAllByTestId('produtores-item');
    const guia = screen.getByTestId('produtor-guia-fazendas');
    expect(guia.textContent).toMatch(/^Fazendas/);
    expect(guia.getAttribute('title')).toContain('Fazendas e participação');
    for (const [v, nome] of [['identificacao', 'Identificação'], ['contabilidade', 'Contabilidade'], ['certificado', 'Certificado']] as const) {
      expect(screen.getByTestId(`produtor-guia-${v}`).textContent).toContain(nome);
    }
    expect(screen.getByTestId('produtor-guia-identificacao').textContent).not.toContain('Ident.');
    const botao = screen.getByTestId('produtor-ficha-cadastro');
    expect(botao.textContent?.trim()).toBe('');
    expect(botao.getAttribute('aria-label')).toBe('Emitir ficha de cadastro');
  });

  it('T8 PROD-CAMPOS-01: o miolo da ficha leva as três camadas (só aqui) e o campo pendente/com erro guarda a borda dele', async () => {
    montar();
    await screen.findAllByTestId('produtores-item');
    const miolo = screen.getByTestId('produtor-aba-identificacao-miolo');
    const classe = miolo.className.split(/\s+/);
    expect(classe).toEqual(expect.arrayContaining([
      'bg-[#e9edf2]', '[&_section]:bg-white', '[&_.border-input]:bg-white',
      '[&_.border-input:not([class*=amber]):not([class*=destructive])]:border-[#aab6c4]', '[&_.border-input:focus-visible]:border-[#1F3A5F]',
    ]));
    expect(classe).not.toContain('bg-muted');
    fireEvent.click(screen.getByTestId('produtor-guia-fiscal'));
    const receita = await screen.findByTestId('produtor-receita-limite');
    expect(receita.className).not.toMatch(/\bborder\b/);
  });
  it('T10 LIMPEZA-TELAS-01 item 3: os modais de composição e de acordo de rateio levam as três camadas da ficha (campo branco, borda escura, foco azul)', async () => {
    montar();
    await screen.findByTestId('produtor-nome');
    fireEvent.click(screen.getByTestId('produtor-guia-fazendas'));
    const camadas = ['bg-[#e9edf2]', '[&_.border-input]:bg-white', '[&_.border-input:focus-visible]:border-[#1F3A5F]'];
    const miolo = (d: HTMLElement) => d.querySelector('[data-campos-da-ficha]');
    fireEvent.click(within(await screen.findByTestId('produtor-fazenda')).getByTitle('editar a composição desta fazenda'));
    const comp = miolo(await screen.findByTestId('produtor-composicao-dialog'));
    expect(comp?.className.split(/\s+/)).toEqual(expect.arrayContaining(camadas));
    expect(comp?.className.split(/\s+/)).not.toContain('bg-muted');
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByTestId('produtor-composicao-dialog')).toBeNull());
    fireEvent.click(screen.getByTestId('produtor-acordo-novo'));
    const acordo = miolo(await screen.findByTestId('produtor-acordo-dialog'));
    expect(acordo?.className.split(/\s+/)).toEqual(expect.arrayContaining(camadas));
    expect(acordo?.className.split(/\s+/)).not.toContain('bg-muted');
  });
  it('T9 PROD-SELO-CONDICAO-01: sem condição hoje e com uma futura gravada, lista e cabeçalho dizem "contribuinte desde MM/AAAA"; só quem não tem condição hoje lê o histórico', async () => {
    const semHoje = { ...VERA, condicao_ibs: null };
    montar([semHoje, { ...HIGINO }], {
      [VERA.id]: [{ id: 'c1', condicao: 'contribuinte_pelo_limite', vigencia_inicio: '2099-01-01', vigencia_fim: null, motivo: 'acima do limite' }],
    });
    const itens = await screen.findAllByTestId('produtores-item');
    await waitFor(() => expect(itens[0].textContent).toContain('contribuinte desde 01/2099'));
    expect(itens[0].textContent).not.toContain('sem condição');
    expect(screen.getByTestId('produtor-ficha').textContent).toContain('contribuinte desde 01/2099');
    expect(pediuHistorico).toHaveBeenCalledWith(VERA.id);
    expect(pediuHistorico).not.toHaveBeenCalledWith(HIGINO.id);
  });
  it('T11 CERT-ABA-UX-01: na aba Certificado o rodapé diz que o Salvar é só da ficha (o certificado grava ao subir); nas outras, nada', async () => {
    montar();
    await screen.findAllByTestId('produtores-item');
    expect(screen.getByTestId('produtor-rodape').textContent).toBe('');
    fireEvent.click(screen.getByTestId('produtor-guia-certificado'));
    await waitFor(() => expect(screen.getByTestId('produtor-rodape').textContent).toBe('o certificado grava ao subir; Salvar e Desfazer valem só para a ficha'));
  });
});

/* CADASTROS-PADRAO-01 (mock aprovado 15:42; Chat 15:48) — a ficha do Produtor em DOIS MODOS: abre em VER (ficha de banco, sem caixa de input, o
   que falta numa linha laranja dizendo PARA QUE), Editar = o formulário de sempre nas MESMAS abas, Cancelar volta ao VER sem gravar, a pendência
   do ⓘ leva ao campo (EDITAR) e gravar volta ao VER. */
function montarVer(titulares: Titular[]) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={qc}><ProdutoresApiProvider api={api(titulares)}><ProdutoresTela /></ProdutoresApiProvider></QueryClientProvider>);
}
describe('Cadastros › Produtores — VER/EDITAR', () => {
  beforeEach(() => { gravarTitular = vi.fn(); gravarComposicao = vi.fn(); pediuHistorico = vi.fn(); respostaTitular = () => ({ ok: true, dados: { titular_id: 't-vera' } }); });
  it('P1 o produtor abre em VER: sem caixa de digitar, os dados escritos, botão Editar, sem Salvar', async () => {
    montarVer([{ ...VERA }, { ...HIGINO }]);
    const ver = await screen.findByTestId('produtor-ver');
    expect(within(ver).queryAllByRole('textbox')).toHaveLength(0);
    expect(screen.getByTestId('ver-produtor-nome').textContent).toContain('Produtora Sintética');
    expect(screen.getByTestId('ver-produtor-email-fiscal').textContent).toContain('fiscal@teste.com.br');
    expect(screen.getByTestId('ver-produtor-contatos')).toBeTruthy();   // Contatos pessoais no VER, mesmo vazio
    expect(screen.getByTestId('produtor-titulo').getAttribute('title')).toBe('Produtora Sintética');
    expect(screen.getByTestId('produtor-editar')).toBeTruthy();
    expect(screen.queryByTestId('produtor-salvar')).toBeNull();
    /* a VERA sintética não tem e-mail pessoal nem celular: a linha do topo junta o que o termo do OF usa (a régua do Chat 05/12) */
    expect(screen.getByTestId('produtor-ver-falta').textContent).toBe('falta para o Open Finance: e-mail pessoal · celular');
  });
  it('P2 o que falta: uma linha laranja dizendo PARA QUE, e "falta" no lugar do campo', async () => {
    montarVer([{ ...VERA, bairro: null, pendencias: ['Falta para o Open Finance: e-mail pessoal', 'Endereço sem bairro'] }]);
    const linha = await screen.findByTestId('produtor-ver-falta');
    /* junta o do banco com o do termo (celular), sem repetir o e-mail pessoal */
    expect(linha.textContent).toBe('falta para o Open Finance: e-mail pessoal · celular · para a nota: bairro');
    expect(screen.getByTestId('ver-produtor-bairro').textContent).toContain('falta');
    expect(screen.getByTestId('ver-produtor-email-pessoal').querySelector('[data-falta]')).not.toBeNull();
  });
  it('P3 Editar mostra o formulário nas MESMAS abas; Cancelar volta ao VER, descarta e não grava', async () => {
    montarVer([{ ...VERA }]);
    await screen.findByTestId('produtor-ver');
    const abas = screen.getAllByRole('tab').map(t => t.textContent);
    fireEvent.click(screen.getByTestId('produtor-editar'));
    expect(screen.getAllByRole('tab').map(t => t.textContent)).toEqual(abas);
    /* Contatos pessoais também no EDITAR: o e-mail pessoal e o celular (o que o termo do OF usa) */
    expect(screen.getByTestId('produtor-email-pessoal')).toBeTruthy();
    expect(screen.getByTestId('produtor-celular')).toBeTruthy();
    fireEvent.change(screen.getByDisplayValue('fiscal@teste.com.br'), { target: { value: 'outro@teste.com.br' } });
    fireEvent.click(screen.getByTestId('produtor-cancelar'));
    expect(await screen.findByTestId('produtor-ver')).toBeTruthy();
    expect(screen.getByTestId('ver-produtor-email-fiscal').textContent).toContain('fiscal@teste.com.br');
    expect(gravarTitular).not.toHaveBeenCalled();
  });
  it('P4 a pendência do ⓘ leva ao CAMPO: a ficha passa a EDITAR', async () => {
    montarVer([{ ...VERA, email_fiscal: null, pendencias: ['Sem e-mail fiscal'] }]);
    fireEvent.click(await screen.findByTestId('produtor-pendencias-botao'));
    fireEvent.click(within(await screen.findByTestId('produtor-pendencias-lista')).getByTestId('produtor-pendencia'));
    await waitFor(() => expect(screen.queryByTestId('produtor-ver')).toBeNull());
    expect(screen.getByTestId('produtor-email')).toBeTruthy();
  });
});
