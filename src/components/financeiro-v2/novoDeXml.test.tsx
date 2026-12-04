/**
 * FIN-NFE-XML-01d — "Novo a partir de XML": a lista de notas (tela A) e o Novo lançamento preenchido (tela B).
 *
 * ⚠ FIXTURES SINTETICAS do 01a (`src/lib/financeiro/nfe/__fixtures__/notas.ts`): nenhum dado real.
 * ⚠ O `LancamentoV2Dialog` E' MONTADO DE VERDADE; so' as bordas sao falsas (banco, cliente, modais filhos). O que se prova e'
 *   o que a tela MOSTRA e o que ela manda GRAVAR.
 */
import { propostaDoEmitente } from '@/lib/fornecedores/compararCadastro';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { cleanup, render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { LancamentoV2Form, ClassificacaoItem, ContaBancariaV2, FornecedorV2, Safra } from '@/hooks/useFinanceiroV2';
import type { Fazenda } from '@/contexts/FazendaContext';

const banco = vi.hoisted(() => ({
  rpc: vi.fn(async (..._a: unknown[]) => ({ data: null as unknown, error: null as unknown })),
  upload: vi.fn(async (..._a: unknown[]) => ({ data: {}, error: null })),
}));
vi.mock('@/integrations/supabase/client', () => {
  const vazio = (): Record<string, unknown> => {
    const b: Record<string, unknown> = {};
    for (const m of ['select', 'eq', 'neq', 'in', 'is', 'not', 'gte', 'lte', 'gt', 'lt', 'order', 'limit', 'range', 'ilike', 'or', 'match', 'contains', 'update']) b[m] = () => b;
    b.maybeSingle = () => Promise.resolve({ data: null, error: null });
    b.single = () => Promise.resolve({ data: null, error: null });
    b.then = (ok: (x: { data: unknown[]; error: null; count: number }) => unknown) => Promise.resolve({ data: [], error: null, count: 0 }).then(ok);
    return b;
  };
  return {
    supabase: {
      from: () => vazio(),
      rpc: (...a: unknown[]) => banco.rpc(...a),
      storage: { from: () => ({ list: async () => ({ data: [], error: null }), upload: (...a: unknown[]) => banco.upload(...a), remove: async () => ({ error: null }) }) },
      auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) },
    },
  };
});
const consultas = vi.hoisted(() => ({
  iePorFazenda: vi.fn(async () => ({ 'f-pur': '28.987.654-3' } as Record<string, string>)),
  /* NOTA-FAZENDA-PELA-IE-01 — os apelidos das fazendas (nenhum, por padrao) */
  aliasesDasFazendas: vi.fn(async (): Promise<Record<string, string[]>> => ({})),
  /* P146 — as consultas que decidem devolvem `Consulta` ({ ok, valor } | { ok: false, motivo }) */
  fornecedorPeloNome: vi.fn(async (): Promise<Consulta<string | null>> => ({ ok: true, valor: null })),
  notaJaRegistrada: vi.fn(async (_c: string, _k: string): Promise<Consulta<unknown[]>> => ({ ok: true, valor: [] })),
  /* NOTA-ITENS-SUGESTAO — a escada única do banco (nenhuma sugestão, por padrao) */
  sugestaoDosItensDaNota: vi.fn(async (_c: string, _k: string | null): Promise<Consulta<unknown[] | null>> => ({ ok: true, valor: null })),
  lembrarContasDosItens: vi.fn(async (..._a: unknown[]): Promise<string[]> => []),
  sugestaoPelosItens: vi.fn(async (_c: string, _e: unknown): Promise<Consulta<{ itens: unknown[]; fornecedor: unknown }>> => ({ ok: true, valor: { itens: [], fornecedor: null } })),
  gravarDocumentoNoCadastro: vi.fn(async () => null as string | null),
  /* NOTA-FORNECEDOR-COMPARAR-01 — o cadastro so' muda pela comparacao (o mesmo modal da previa) */
  completarCadastroPeloXml: vi.fn(async () => null as string | null),
  camposQueOEmitenteCompleta: vi.fn(async (): Promise<string[]> => []),
  cadastroParaComparar: vi.fn(async (): Promise<Record<string, string | null> | null> => ({ nome: 'Agropecuaria Exemplo', cpf_cnpj: null })),
  atualizarCamposDoCadastro: vi.fn(async (..._a: unknown[]): Promise<{ ok: true; alteracaoId: string | null } | { ok: false; frase: string }> => ({ ok: true, alteracaoId: 'alt1' })),
  desfazerCamposDoCadastro: vi.fn(async () => null as string | null),
  /* NOTA-FORNECEDOR-DUPLICA-01 — o CNPJ conferido no banco antes de criar (nenhum cadastro com ele, por padrao) */
  fornecedorPeloDocumento: vi.fn(async (): Promise<Consulta<{ id: string; nome: string; ativo: boolean } | null>> => ({ ok: true, valor: null })),
  /* NOTA-JA-LANCADA-01 — nada ja' lancado, por padrao */
  notaJaLancada: vi.fn(async (_c: string, _e: unknown): Promise<Consulta<{ id: string }[]>> => ({ ok: true, valor: [] })),
}));
vi.mock('@/lib/financeiro/nfeConsultas', () => consultas);
/* NOTA-TIPO-ABATE-01 — o papel do titular e a OC do comprador (padrão: nenhum titular, nenhuma OC; a regra pura é a de verdade) */
const venda = vi.hoisted(() => ({
  documentosDosTitulares: vi.fn(async () => ({ ok: true as const, valor: new Set<string>() })),
  vendaNaOcProxima: vi.fn(async (): Promise<{ ok: true; valor: { operacaoId: string; data: string; valor: number | null } | null }> => ({ ok: true, valor: null })),
  planoEhDeEntrada: vi.fn(async () => ({ ok: true as const, valor: false })),
}));
vi.mock('@/lib/fiscal/vendaDoTitular', async (orig) => ({ ...(await orig<typeof import('@/lib/fiscal/vendaDoTitular')>()), ...venda }));
vi.mock('@/hooks/useFornecedoresDoCliente', async () => (await import('@/test/leitorDeFornecedoresFake')).moduloDoLeitorFake());
vi.mock('@/contexts/ClienteContext', () => ({ useCliente: () => ({ clienteAtual: { id: 'cli', nome: 'Cliente' } }) }));
vi.mock('@/v2/components/edicao/LancamentoZooModal', () => ({ LancamentoZooModal: () => null }));
vi.mock('@/components/financeiro-v2/AbaAuditoriaLancamento', () => ({ AbaAuditoriaLancamento: () => null }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() } }));
/* NOTA-NOVA-MODAL-REAL D2 — os dias de vencimento do cartão SINTÉTICO (o mais frequente: 10) */
const cartaoNoBanco = vi.hoisted(() => ({ diasDoCartao: vi.fn(async () => [{ dia: 10, lancamentos: 6, ultimo: '2026-09-10' }, { dia: 15, lancamentos: 1, ultimo: '2026-08-15' }]),
  /* CARTAO-LANCAMENTO-01 — nenhum dia digitado no cadastro: vale o das faturas */
  diasCadastradosDoCartao: vi.fn(async () => ({ fechamento: null, vencimento: null })) }));
vi.mock('@/lib/financeiro/diasDoCartao', () => cartaoNoBanco);

import { LancamentoV2Dialog } from './LancamentoV2Dialog';
import { NovoDeXmlDialog, comFornecedoresDeAgora, resumoDasDuplicatas } from './NovoDeXmlDialog';
import { lerNFe } from '@/lib/financeiro/nfe/lerNFe';
import { proporLancamento, FRASE_SEM_DUPLICATAS, type UltimaClassificacao } from '@/lib/financeiro/nfe/proporLancamento';
import { resolverEmitente, type ResolucaoEmitente } from '@/lib/financeiro/nfe/resolverEmitente';
import { arquivoXmlDaNota, danfeDaNota, pendenteDaNota, prefillDaNota, type DoXml } from '@/lib/financeiro/nfePrefill';
import type { ItemSugerido } from '@/lib/financeiro/nfe/sugestaoDosItens';
import { documentoFormatado } from '@/lib/financeiro/nfe/formatos';
import { CTE, DESTINATARIO_CPF, EMITENTE_CNPJ, chaveDe, montarNFe, utf8, type OpcoesNota } from '@/lib/financeiro/nfe/__fixtures__/notas';
import type { Consulta, OcorrenciaDaNota } from '@/lib/financeiro/nfeConsultas';
import { TIPOS_ACEITOS } from '@/hooks/useLancamentoDocumentos';
import { extensaoDoArquivo } from '@/lib/oc/caminhoDocumento';
import { definirFornecedoresDoLeitor } from '@/test/leitorDeFornecedoresFake';

const FAZENDAS = [{ id: 'f-pur', nome: 'Faz. Pureza' }, { id: 'f-exp', nome: 'Faz. Sto. Expedito' }] as Fazenda[];
const CONTAS: ContaBancariaV2[] = [{ id: 'bb', nome_conta: 'Banco do Brasil', banco: 'BB', fazenda_id: 'f-pur', tipo_conta: null, codigo_conta: null, nome_exibicao: 'Banco do Brasil', agencia: null, numero_conta: null, conta_digito: null }];
const forn = (id: string, nome: string, cpf_cnpj: string | null, ativo = true) => ({ id, nome, cpf_cnpj, fazenda_id: null, ativo, tipo_recebimento: null }) as FornecedorV2;
const AGRO = forn('agro', 'Agropecuaria Exemplo', '11.222.333/0001-81');
const AGRO_SEM_DOC = forn('agro', 'Agropecuaria Exemplo', null);
/* FORN-ACHAR-CNPJ-01 — o cadastro antigo com OUTRO nome escrito (a razão igual já se acha na lista; este só o resolvedor do banco acha) */
const AGRO_NOME_ANTIGO = forn('agro', 'Agrop. Exemplo (antigo)', null);
const CLASSIF: ClassificacaoItem[] = [
  { id: 'pl-nut', subcentro: 'Nutrição Engorda', centro_custo: 'Suplementação', grupo_custo: 'Nutrição', macro_custo: 'Custeio Produtivo', tipo_operacao: '2-Saídas', escopo_negocio: 'pecuaria' },
];
const ULTIMA: UltimaClassificacao = { plano_conta_id: 'pl-nut', subcentro: 'Nutrição Engorda', macro_custo: 'Custeio Produtivo', grupo_custo: 'Nutrição', centro_custo: 'Suplementação', escopo_negocio: 'pecuaria', data: '2026-08-14' };
const FAZ_IE = [{ id: 'f-pur', nome: 'Faz. Pureza', ie: '28.987.654-3' }, { id: 'f-exp', nome: 'Faz. Sto. Expedito', ie: null }];

/** O pacote que a tela A entrega ao modal, montado pelos MESMOS donos. */
function doXmlDe(o: OpcoesNota, fornecedores: FornecedorV2[], extra: { idPeloNome?: string | null; ocorrencias?: OcorrenciaDaNota[]; ultima?: UltimaClassificacao | null } = {}): DoXml {
  const bytes = utf8(montarNFe(o));
  const lido = lerNFe(bytes);
  if (lido.ok === false) throw new Error(lido.motivo);
  const resolucao: ResolucaoEmitente = resolverEmitente(lido.nota.emitente, fornecedores, extra.idPeloNome ?? null);
  const p = proporLancamento({ nota: lido.nota, avisosDoLeitor: lido.avisos, fazendas: FAZ_IE, emitente: resolucao, favorecidoId: resolucao.propostoId, ultima: extra.ultima === undefined ? ULTIMA : extra.ultima });
  if (p.ok === false) throw new Error(p.frase);
  return { proposta: p.proposta, emitenteNome: lido.nota.emitente.nome, emitenteDocumento: lido.nota.emitente.documento, emitente: lido.nota.emitente, resolucao, ocorrencias: extra.ocorrencias ?? [], arquivo: arquivoXmlDaNota(bytes, 'NFe-12345.XML') };
}

/** AVISO-FORNECEDOR-IGUAL-01 — o cadastro de hoje IGUAL ao emitente da nota (só caixa, espaço e pontuação do CEP diferentes) */
const cadastroIgualANota = (d: ReturnType<typeof doXmlDe>, ajuste: Record<string, string | null> = {}) => {
  if (!d.emitente) throw new Error('a nota do teste sem emitente');
  const p = propostaDoEmitente(d.emitente);
  const caixa = (v: string | null | undefined) => (v ? `  ${v.toUpperCase()} ` : v ?? null);
  return { ...Object.fromEntries(Object.entries(p).map(([k, v]) => [k, k === 'cep' && v ? v.replace(/\D/g, '') : caixa(v)])), ...ajuste };
};

beforeEach(() => {
  Element.prototype.scrollIntoView = () => {};
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.releasePointerCapture = () => {};
  banco.rpc.mockReset(); banco.rpc.mockImplementation(async () => ({ data: null, error: null }));
  banco.upload.mockClear();
  for (const f of Object.values(consultas)) f.mockClear();
  consultas.notaJaRegistrada.mockImplementation(async () => ({ ok: true, valor: [] }));
  consultas.fornecedorPeloNome.mockImplementation(async () => ({ ok: true, valor: null }));
  consultas.sugestaoPelosItens.mockImplementation(async () => ({ ok: true, valor: { itens: [], fornecedor: null } }));
  consultas.notaJaLancada.mockImplementation(async () => ({ ok: true, valor: [] }));
  consultas.cadastroParaComparar.mockImplementation(async () => ({ nome: 'Agropecuaria Exemplo', cpf_cnpj: null }));
});

/* UI-MODAL-AVISOS-01 (Gabriel 10:29) — as faixas da leitura da nota moram na lista da linha "N avisos": abre a lista (se há a linha e ela
   está fechada) e devolve o `screen` — os textos, os gestos e os testids das faixas são os de sempre */
function naLista() {
  const linha = screen.queryByTestId('xml-avisos-linha');
  if (linha && !screen.queryByTestId('xml-avisos-lista')) fireEvent.click(linha);
  return screen;
}

function montarModal(props: Partial<React.ComponentProps<typeof LancamentoV2Dialog>>, fornecedores: FornecedorV2[] = [AGRO]) {
  definirFornecedoresDoLeitor(fornecedores);   /* FORN-SELETOR-PADRAO-01: o seletor lê do leitor único */
  const onSave = vi.fn(async (_form: LancamentoV2Form, _id?: string): Promise<boolean | string> => 'lanc-novo');
  const onClose = vi.fn();
  const onLancamentoCriado = vi.fn();
  const onCriarFornecedor = vi.fn(async (nome: string, _f: string, doc?: string) => forn('novo', nome, doc ?? null));
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const r = render(
    <QueryClientProvider client={qc}><MemoryRouter>
      <LancamentoV2Dialog open onClose={onClose} onSave={onSave} lancamento={null} documentosAntesDeSalvar onLancamentoCriado={onLancamentoCriado}
        fazendas={FAZENDAS} contas={CONTAS} classificacoes={CLASSIF} fornecedores={fornecedores} safras={[]}
        onCriarFornecedor={onCriarFornecedor} {...props} />
    </MemoryRouter></QueryClientProvider>,
  );
  return { ...r, onSave, onClose, onLancamentoCriado, onCriarFornecedor };
}
const botaoSalvar = () => document.querySelector('button[tabindex="17"]') as HTMLButtonElement;
/** A nota NAO traz a conta de pagamento nem a descrição (NOTA-NOVA-MODAL-REAL: a descrição nasce vazia): o operador escolhe a conta e
 *  ESCREVE a descrição. Nos casos de Salvar, as duas entram como ele as faria. */
const DESCRICAO_DO_OPERADOR = 'Sal e ração da engorda';
const comConta = (d: DoXml) => ({ ...prefillDaNota(d), conta_bancaria_id: 'bb', descricao: DESCRICAO_DO_OPERADOR });
/* PASSO 8 do FIN-FINANC-28: conta e fazenda sao o seletor da casa COM BUSCA (gatilho = botao); os outros seguem combobox. */
const gatilhoDeBusca = () => Array.from(document.querySelectorAll('button')).filter((b) => Array.from(b.children).some((c) => c.tagName === 'SPAN' && c.classList.contains('truncate') && c.classList.contains('text-left')));
const combo = (texto: string) => [...screen.getAllByRole('combobox'), ...gatilhoDeBusca()].some((c) => (c.textContent ?? '').includes(texto));

/* ═══ TELA A ═══════════════════════════════════════════════════════════════════════ */
function arquivo(nome: string, conteudo: string): File {
  const bytes = utf8(conteudo);
  const f = new File([bytes], nome, { type: '' });
  Object.defineProperty(f, 'arrayBuffer', { value: async () => bytes });
  return f;
}
function montarLista(fornecedores: FornecedorV2[] = [AGRO], lancadas: ReadonlySet<string> = new Set()) {
  const onAbrir = vi.fn();
  const r = render(<NovoDeXmlDialog open onClose={() => {}} clienteId="cli" fazendas={FAZENDAS} fornecedores={fornecedores} onAbrirLancamento={onAbrir} lancadas={lancadas} />);
  return { ...r, onAbrir };
}
const soltar = (arquivos: File[]) => fireEvent.change(screen.getByTestId('xml-input'), { target: { files: arquivos } });

describe('tela A — a lista de notas', () => {
  it('2 validas + 1 recusada: 3 linhas, rodape certo, e o botao da recusada apagado com o motivo', async () => {
    montarLista();
    soltar([
      arquivo('a.xml', montarNFe()),
      arquivo('b.xml', montarNFe({ numero: '777', vNF: '1345.50', duplicatas: [['001', '2026-11-05', '672.75'], ['002', '2026-12-05', '672.75']] })),
      arquivo('cte.xml', CTE),
    ]);
    await waitFor(() => expect(screen.getAllByTestId('xml-linha')).toHaveLength(3));
    const linhas = screen.getAllByTestId('xml-linha');
    expect(linhas.map((l) => l.getAttribute('data-situacao'))).toEqual(['nova', 'nova', 'recusada']);
    expect(linhas[0].textContent).toContain('000.012.345');
    /* P95 — a emissao na lista em dd/mm/aaaa (a regra da casa; o gate de tela da lista entrou com o P95) */
    expect(linhas[0].textContent).toContain('30/09/2026');
    expect(linhas[0].textContent).toContain('AGROPECUARIA EXEMPLO LTDA');
    expect(linhas[0].textContent).toContain('11.222.333/0001-81');
    expect(linhas[0].textContent).toContain('Faz. Pureza');
    expect(linhas[0].textContent).toContain('16.238,00');
    expect(linhas[0].textContent).toContain('2 × 8.119,00 · 05/11 e 05/12');
    expect(linhas[0].textContent).toContain('autorizada · nova');
    expect(linhas[1].textContent).toContain('2 × 672,75 · 05/11 e 05/12');
    expect(within(linhas[2]).getByTestId('xml-recusa').textContent).toBe('É um conhecimento de transporte (CT-e), não uma nota.');
    const apagado = within(linhas[2]).getByRole('button', { name: 'Abrir lançamento' });
    expect(apagado.hasAttribute('disabled')).toBe(true);
    expect(apagado.getAttribute('title')).toBe('É um conhecimento de transporte (CT-e), não uma nota.');
    expect(screen.getByTestId('xml-rodape').textContent).toBe('2 notas lidas · 1 recusada17.583,50');
    expect(screen.getByText('Dados lidos do arquivo; a autenticidade da assinatura não é verificada.')).toBeTruthy();
  });

  it('pergunta ao banco se a nota ja esta registrada, pela CHAVE — a registrada numa OC: a linha diz "já registrada" sem bloquear', async () => {
    consultas.notaJaRegistrada.mockImplementation(async () => ({ ok: true, valor: [{ origem: 'oc', documentoId: 'd1', lancamentoId: null, operacaoId: 'op1', operacaoTipo: 'compra', numero: '12345', descricao: 'Sal mineral', data: '2026-09-30', valor: 16238 }] }));
    const { onAbrir } = montarLista();
    soltar([arquivo('a.xml', montarNFe())]);
    await waitFor(() => expect(screen.getAllByTestId('xml-linha')).toHaveLength(1));
    expect(consultas.notaJaRegistrada).toHaveBeenCalledWith('cli', chaveDe(EMITENTE_CNPJ, '55', '12345'));
    expect(screen.getByTestId('xml-situacao').textContent).toBe('já registrada');
    const abrir = screen.getByTestId('xml-abrir-lancamento');
    expect(abrir.hasAttribute('disabled')).toBe(false);
    fireEvent.click(abrir);
    expect(onAbrir).toHaveBeenCalledTimes(1);
    const d: DoXml = onAbrir.mock.calls[0][0];
    expect(d.ocorrencias).toHaveLength(1);
    /* o arquivo que sobe: .xml e application/xml EXPLICITOS, qualquer que seja o tipo que o navegador deu (aqui, vazio) */
    expect([d.arquivo.name, d.arquivo.type]).toEqual(['a.xml', 'application/xml']);
  });

  /* P146 — a consulta que FALHA nao vira "nada achado": a linha fica "não verificada", nao abre (nem previa, nem Novo lancamento) e
     "Tentar de novo" refaz as consultas com o mesmo lido */
  it('NOTA-ABRIR-RAPIDO-01 (mutação): a "já lançada?" sai JUNTO com a "já registrada?" — antes ela esperava a resposta (uma ida ao banco a mais)', async () => {
    let soltaRegistrada: (v: { ok: true; valor: unknown[] }) => void = () => {};
    consultas.notaJaRegistrada.mockImplementation(() => new Promise((ok) => { soltaRegistrada = ok; }));
    consultas.notaJaLancada.mockClear();
    montarLista();
    soltar([arquivo('a.xml', montarNFe())]);
    /* a "já registrada?" ainda NÃO respondeu e a "já lançada?" já foi pedida */
    await waitFor(() => expect(consultas.notaJaLancada).toHaveBeenCalledTimes(1), { timeout: 5000 });
    expect(consultas.notaJaRegistrada).toHaveBeenCalledTimes(1);
    soltaRegistrada({ ok: true, valor: [] });
    await waitFor(() => expect(screen.getAllByTestId('xml-linha')).toHaveLength(1), { timeout: 5000 });
    consultas.notaJaRegistrada.mockImplementation(async () => ({ ok: true, valor: [] }));
  });
  it('P146 — "já registrada" falhou: a linha "não verificada" (o motivo no title), sem "Abrir lançamento"; "Tentar de novo" respondendo vira nova', async () => {
    consultas.notaJaRegistrada.mockImplementation(async () => ({ ok: false, motivo: 'tempo esgotado' }));
    const { onAbrir } = montarLista();
    soltar([arquivo('a.xml', montarNFe())]);
    await waitFor(() => expect(screen.getAllByTestId('xml-linha')).toHaveLength(1));
    const sit = screen.getByTestId('xml-situacao');
    expect(sit.textContent).toBe('não verificada');
    expect(sit.getAttribute('title')).toBe('Não consegui verificar se a nota já está registrada (tempo esgotado). Nada será lançado até verificar.');
    expect(screen.queryByTestId('xml-abrir-lancamento')).toBeNull();
    /* NOTA-ABRIR-RAPIDO-01: a "já lançada?" corre JUNTO (não espera a "já registrada?"); com a registrada falhando, o resultado dela NÃO conta */
    expect(sit.getAttribute('title')).not.toContain('já foi lançada');
    consultas.notaJaRegistrada.mockImplementation(async () => ({ ok: true, valor: [] }));
    fireEvent.click(screen.getByTestId('xml-tentar-de-novo'));
    await waitFor(() => expect(screen.getByTestId('xml-situacao').textContent).toBe('autorizada · nova'));
    fireEvent.click(screen.getByTestId('xml-abrir-lancamento'));
    expect(onAbrir).toHaveBeenCalledTimes(1);
  });

  it('P146 — "nota já lançada" e "fornecedor pelo nome" falharam: os dois motivos na mesma frase, e a linha não abre', async () => {
    consultas.fornecedorPeloNome.mockImplementation(async () => ({ ok: false, motivo: 'sem rede' }));
    consultas.notaJaLancada.mockImplementation(async () => ({ ok: false, motivo: 'tempo esgotado' }));
    montarLista([AGRO_NOME_ANTIGO]);   // o cadastro sem documento e com outro nome: a nota pergunta pelo NOME ao banco
    soltar([arquivo('a.xml', montarNFe())]);
    await waitFor(() => expect(screen.getAllByTestId('xml-linha')).toHaveLength(1));
    expect(screen.getByTestId('xml-situacao').getAttribute('title'))
      .toBe('Não consegui verificar o fornecedor pelo nome (sem rede); se a nota já foi lançada (tempo esgotado). Nada será lançado até verificar.');
    expect(screen.queryByTestId('xml-abrir-lancamento')).toBeNull();
  });

  it('fornecedor: pelo documento nao vai ao banco; sem documento no cadastro, pergunta pelo NOME ao resolvedor', async () => {
    montarLista([AGRO]);
    soltar([arquivo('a.xml', montarNFe())]);
    await waitFor(() => expect(screen.getAllByTestId('xml-linha')).toHaveLength(1));
    expect(consultas.fornecedorPeloNome).not.toHaveBeenCalled();
    expect(consultas.sugestaoPelosItens).toHaveBeenCalledWith('cli', expect.objectContaining({ favorecidoId: 'agro' }));
  });
  it('fornecedor achado pelo nome: o pacote leva "pelo nome" e o cadastro sem documento', async () => {
    consultas.fornecedorPeloNome.mockImplementation(async () => ({ ok: true, valor: 'agro' }));
    const { onAbrir } = montarLista([AGRO_NOME_ANTIGO]);
    soltar([arquivo('a.xml', montarNFe())]);
    await waitFor(() => expect(screen.getAllByTestId('xml-linha')).toHaveLength(1));
    expect(consultas.fornecedorPeloNome).toHaveBeenCalledWith('cli', 'AGROPECUARIA EXEMPLO LTDA');
    fireEvent.click(screen.getByTestId('xml-abrir-lancamento'));
    const d: DoXml = onAbrir.mock.calls[0][0];
    expect([d.resolucao.achadoPor, d.resolucao.cadastroSemDocumento, d.proposta.favorecidoId]).toEqual(['nome', true, 'agro']);
  });

  it('nota em que o cliente e o EMITENTE (IE do emitente = IE de uma fazenda): recusada com a frase', async () => {
    consultas.iePorFazenda.mockImplementationOnce(async () => ({ 'f-pur': '283456789' }));
    montarLista();
    soltar([arquivo('venda.xml', montarNFe())]);
    await waitFor(() => expect(screen.getAllByTestId('xml-linha')).toHaveLength(1));
    expect(screen.getByTestId('xml-recusa').textContent).toBe('Nota de venda entra pela Operação Comercial.');
    expect(screen.getByTestId('xml-rodape').textContent).toBe('0 notas lidas · 1 recusada0,00');
  });

  it('a mesma nota solta duas vezes entra uma so; linha lancada nesta sessao fica "lançada" e o botao vira "abrir de novo"', async () => {
    const { rerender, onAbrir } = montarLista();
    soltar([arquivo('a.xml', montarNFe()), arquivo('a-copia.xml', montarNFe())]);
    await waitFor(() => expect(screen.getAllByTestId('xml-linha')).toHaveLength(1));
    fireEvent.click(screen.getByTestId('xml-abrir-lancamento'));
    const linhaId: string = onAbrir.mock.calls[0][1];
    rerender(<NovoDeXmlDialog open onClose={() => {}} clienteId="cli" fazendas={FAZENDAS} fornecedores={[AGRO]} onAbrirLancamento={onAbrir} lancadas={new Set([linhaId])} />);
    expect(screen.getByTestId('xml-situacao').textContent).toBe('lançada');
    expect(screen.getByTestId('xml-abrir-lancamento').textContent).toBe('abrir de novo');
  });

  it('o resumo das duplicatas, nos quatro casos', () => {
    const r = (o: OpcoesNota) => resumoDasDuplicatas(doXmlDe(o, [AGRO]).proposta);
    expect(r({})).toBe('2 × 8.119,00 · 05/11 e 05/12');
    expect(r({ duplicatas: null })).toBe('sem duplicatas');
    expect(r({ duplicatas: [['001', '2026-10-30', '5000.00'], ['002', '2026-11-29', '5000.00'], ['003', '2026-12-29', '6238.00']] })).toBe('3 · parcelas livres');
    expect(r({ duplicatas: [['001', '2026-10-30', '16238.00']] })).toBe('1 × 16.238,00 · 30/10');
  });
});

/* ═══ TELA B ═══════════════════════════════════════════════════════════════════════ */
describe('tela B — o Novo lançamento preenchido pela nota', () => {
  it('o prefill inteiro no DOM, com a pilula e as origens', async () => {
    consultas.cadastroParaComparar.mockResolvedValue(cadastroIgualANota(doXmlDe({}, [AGRO])));
    montarModal({ prefill: prefillDaNota(doXmlDe({}, [AGRO])) });
    await screen.findByDisplayValue('16.238,00');
    expect(screen.getByTestId('pilula-do-xml').textContent).toBe('do XML · NF 000.012.345');
    expect(screen.getByDisplayValue('30/09/2026')).toBeInTheDocument();      // competencia = emissao
    expect(screen.getByDisplayValue('05/11/2026')).toBeInTheDocument();      // 1o vencimento = 1a duplicata
    expect(screen.getByDisplayValue('16.238,00')).toBeInTheDocument();
    for (const t of ['Saídas', 'Programado', 'Agropecuaria Exemplo', 'Faz. Pureza', 'Nutrição Engorda']) expect(`${t}:${combo(t)}`).toBe(`${t}:true`);
    expect(screen.getByTestId('origem-xml-tipo').textContent).toBe('Saída · do XML');
    expect(screen.getByTestId('origem-xml-competencia').textContent).toBe('emissão');
    expect(screen.getByTestId('origem-xml-valor').textContent).toBe('do XML');
    expect(screen.getByText('Fornecedor * · pelo CNPJ')).toBeTruthy();
    expect(screen.getByText('Fazenda * · IE 289876543')).toBeTruthy();
    /* NOTA-PDF-REGRESSAO-01 (12/11): a descrição nasce sugerida pelo 1º item, com a origem como os outros campos (antes, 30/10, vazia) */
    expect(screen.getByText('Produto / descrição * · do XML')).toBeTruthy();
    /* UI-MODAL-AVISOS-01 — UMA linha de 24 px no lugar das faixas; o informativo não "pede você" e só aparece na lista */
    const linhaAvisos = screen.getByTestId('xml-avisos-linha');
    expect(linhaAvisos.textContent).toBe('⚠1 aviso da leitura da notaver ▾');
    expect(linhaAvisos.className).toMatch(/\bh-6\b/);
    expect(screen.queryByTestId('origem-xml-subcentro')).toBeNull();
    expect(naLista().getByTestId('origem-xml-subcentro').textContent).toBe('Classificação sugerida: Nutrição Engorda · último deste fornecedor · 14/08/26' /* SUGESTAO-CNPJ-FAZENDA-01: sem o 'deste fornecedor' fixo no fim */);
    /* fornecedor achado pelo documento, unico e ativo: nenhuma faixa de fornecedor, nenhum aviso */
    expect(naLista().queryByTestId('xml-faixa-fornecedor')).toBeNull();
    expect(naLista().queryByTestId('xml-aviso')).toBeNull();
  });

  it('editar um campo tira o ambar DELE (e so dele); voltar ao valor da nota o devolve', async () => {
    montarModal({ prefill: prefillDaNota(doXmlDe({}, [AGRO])) });
    const valor = await screen.findByDisplayValue('16.238,00');
    expect(valor.className).toContain('border-amber-300');
    fireEvent.change(valor, { target: { value: '16.000,00' } });
    expect(screen.queryByTestId('origem-xml-valor')).toBeNull();
    expect(screen.getByDisplayValue('16.000,00').className).not.toContain('border-amber-300');
    expect(screen.getByTestId('origem-xml-tipo')).toBeTruthy();
    expect(screen.getByTestId('origem-xml-competencia')).toBeTruthy();
    fireEvent.change(screen.getByDisplayValue('16.000,00'), { target: { value: '16.238,00' } });
    expect(screen.getByTestId('origem-xml-valor').textContent).toBe('do XML');
  });

  it('PARCELADA: o Salvar manda ao writer de hoje exatamente o que a tela mostra — 2 parcelas, 1o vencimento, valor, competencia, fornecedor, fazenda', async () => {
    banco.rpc.mockImplementation(async (nome: unknown) => (nome === 'fn_parcelamento_cadastrar' ? { data: 'fin-1', error: null } : { data: null, error: null }));
    const m = montarModal({ prefill: comConta(doXmlDe({}, [AGRO])) });
    await screen.findByDisplayValue('16.238,00');
    expect(botaoSalvar().textContent).toBe('Criar 2 Parcelas');
    fireEvent.click(botaoSalvar());
    await waitFor(() => expect(banco.rpc.mock.calls.some((c) => c[0] === 'fn_parcelamento_cadastrar')).toBe(true));
    const payload = (banco.rpc.mock.calls.find((c) => c[0] === 'fn_parcelamento_cadastrar')?.[1] as { p_payload: Record<string, unknown> }).p_payload;
    expect(payload).toMatchObject({
      cliente_id: 'cli', fazenda_id: 'f-pur', valor_total: 16238, total_parcelas: 2, data_primeira_parcela: '2026-11-05',
      data_competencia: '2026-09-30', favorecido_id: 'agro', forma_pagamento: 'Boleto', plano_conta_id: 'pl-nut',
    });
    await waitFor(() => expect(m.onLancamentoCriado).toHaveBeenCalledTimes(1));
    expect(m.onSave).not.toHaveBeenCalled();
  });

  /* PARC-LIVRES-01 — a nota que motivou o PR, MONTADA EM MEMORIA: 110.000,00 em sete duplicatas (entrada + seis a cada 28 dias). */
  const SETE: [string, string, string][] = [
    ['001', '2026-05-23', '33000.00'], ['002', '2026-06-19', '12833.34'], ['003', '2026-07-17', '12833.34'], ['004', '2026-08-14', '12833.33'],
    ['005', '2026-09-11', '12833.33'], ['006', '2026-10-09', '12833.33'], ['007', '2026-11-06', '12833.33'],
  ];
  const abrirPagamento = () => {
    const aba = screen.getAllByRole('tab').find((t) => /Pagamento/.test(t.textContent ?? ''))!;
    fireEvent.mouseDown(aba); fireEvent.click(aba);
  };

  it('PARCELAS LIVRES: as sete duplicatas entram como estao na nota e o Salvar manda a LISTA ao writer (soma 110.000,00)', async () => {
    banco.rpc.mockImplementation(async (nome: unknown) => (nome === 'fn_parcelamento_cadastrar' ? { data: 'fin-1', error: null } : { data: null, error: null }));
    const m = montarModal({ prefill: comConta(doXmlDe({ duplicatas: SETE }, [AGRO])) });
    await screen.findByDisplayValue('110.000,00');
    await waitFor(() => expect(botaoSalvar().textContent).toBe('Criar 7 Parcelas'));
    abrirPagamento();
    await waitFor(() => expect(screen.getByTestId('rodape-n').textContent).toBe('7 parcelas'));
    expect(screen.getByTestId('rodape-soma').textContent).toBe('110.000,00');
    expect(screen.getByTestId('rodape-compra').textContent).toBe('110.000,00');
    expect(screen.getByTestId('diferenca').textContent).toBe('0,00 ✓');
    expect(screen.getByTestId('recado-de-parcelas').textContent).toBe('A nota trouxe 7 parcelas com valores ou datas próprias: entram como estão na nota.');
    expect(screen.queryByTestId('motivo-das-parcelas')).toBeNull();
    expect(botaoSalvar().disabled).toBe(false);
    fireEvent.click(botaoSalvar());
    await waitFor(() => expect(banco.rpc.mock.calls.some((c) => c[0] === 'fn_parcelamento_cadastrar')).toBe(true));
    const payload = (banco.rpc.mock.calls.find((c) => c[0] === 'fn_parcelamento_cadastrar')?.[1] as { p_payload: Record<string, unknown> }).p_payload;
    expect(payload).toMatchObject({ valor_total: 110000, total_parcelas: 7, data_primeira_parcela: '2026-05-23' });
    expect(payload.parcelas).toEqual([
      { numero: 1, data_vencimento: '2026-05-23', valor: 33000 }, { numero: 2, data_vencimento: '2026-06-19', valor: 12833.34 },
      { numero: 3, data_vencimento: '2026-07-17', valor: 12833.34 }, { numero: 4, data_vencimento: '2026-08-14', valor: 12833.33 },
      { numero: 5, data_vencimento: '2026-09-11', valor: 12833.33 }, { numero: 6, data_vencimento: '2026-10-09', valor: 12833.33 },
      { numero: 7, data_vencimento: '2026-11-06', valor: 12833.33 },
    ]);
    await waitFor(() => expect(m.onLancamentoCriado).toHaveBeenCalledTimes(1));
  });

  it('PARCELAS LIVRES: trocar 12.833,33 por 12.333,33 apaga o Salvar com o motivo ao lado e NADA vai ao banco; "A compra vale" muda o Valor e reacende', async () => {
    montarModal({ prefill: comConta(doXmlDe({ duplicatas: SETE }, [AGRO])) });
    await screen.findByDisplayValue('110.000,00');
    abrirPagamento();
    await waitFor(() => expect(screen.getAllByTestId('valor-da-parcela')).toHaveLength(7));
    const campo = screen.getAllByTestId('valor-da-parcela')[3];
    fireEvent.change(campo, { target: { value: '12.333,33' } }); fireEvent.blur(campo);
    expect(screen.getByTestId('diferenca').textContent).toBe('▼\u00a0−500,00');
    expect(screen.getByTestId('motivo-das-parcelas').textContent).toBe('A soma das parcelas não fecha com a compra.');
    expect(botaoSalvar().disabled).toBe(true);
    fireEvent.click(botaoSalvar());
    expect(banco.rpc.mock.calls.some((c) => c[0] === 'fn_parcelamento_cadastrar')).toBe(false);
    fireEvent.click(screen.getByTestId('compra-vale'));
    await waitFor(() => expect(screen.getByTestId('rodape-compra').textContent).toBe('109.500,00'));
    expect(screen.getByTestId('diferenca').textContent).toBe('0,00 ✓');
    expect(screen.queryByTestId('motivo-das-parcelas')).toBeNull();
    expect(botaoSalvar().disabled).toBe(false);
  });

  it('"Igual todo mês" (o de hoje): o payload NAO leva a chave `parcelas`', async () => {
    banco.rpc.mockImplementation(async (nome: unknown) => (nome === 'fn_parcelamento_cadastrar' ? { data: 'fin-1', error: null } : { data: null, error: null }));
    montarModal({ prefill: comConta(doXmlDe({}, [AGRO])) });
    await screen.findByDisplayValue('16.238,00');
    abrirPagamento();
    await waitFor(() => expect(screen.getByTestId('grade-de-parcelas').getAttribute('data-modo')).toBe('mensal'));
    fireEvent.click(botaoSalvar());
    await waitFor(() => expect(banco.rpc.mock.calls.some((c) => c[0] === 'fn_parcelamento_cadastrar')).toBe(true));
    const mensal = (banco.rpc.mock.calls.find((c) => c[0] === 'fn_parcelamento_cadastrar')?.[1] as { p_payload: Record<string, unknown> }).p_payload;
    expect('parcelas' in mensal).toBe(false);
  });

  it('A VISTA (nota sem duplicatas): vencimento VAZIO, o aviso escrito, o Salvar RECUSA até o vencimento; o payload = o que a tela mostra; o XML sobe como application/xml', async () => {
    const d = doXmlDe({ duplicatas: null }, [AGRO]);
    const m = montarModal({ prefill: comConta(d) });
    await screen.findByDisplayValue('16.238,00');
    expect(naLista().getByTestId('xml-aviso').textContent).toBe(FRASE_SEM_DUPLICATAS);
    expect(botaoSalvar().textContent).toBe('Criar Lançamento');
    banco.rpc.mockImplementation(async (nome: unknown) => (nome === 'fin_documento_registrar' ? { data: { documento_id: 'doc-1' }, error: null } : { data: null, error: null }));
    /* CRIAR-DO-EXTRATO-01 — sem vencimento o Salvar não grava: o rótulo diz por quê; o operador informa e grava */
    fireEvent.click(botaoSalvar());
    await waitFor(() => expect(screen.getByTestId('erro-antes-de-salvar').textContent).toBe('Informe o vencimento.'));
    expect(screen.getByTestId('rotulo-vencimento').className).toContain('text-destructive');
    expect(m.onSave).not.toHaveBeenCalled();
    const campoVenc = within(screen.getByTestId('rotulo-vencimento').parentElement!).getByPlaceholderText('dd/mm/aaaa');
    fireEvent.change(campoVenc, { target: { value: '30/10/2026' } });
    fireEvent.keyDown(campoVenc, { key: 'Enter' });
    fireEvent.click(botaoSalvar());
    await waitFor(() => expect(m.onSave).toHaveBeenCalledTimes(1));
    expect(m.onSave.mock.calls[0][0]).toMatchObject({
      tipo_operacao: '2-Saídas', status_transacao: 'programado', valor: 16238, data_competencia: '2026-09-30', data_vencimento: '2026-10-30',
      data_pagamento: null, favorecido_id: 'agro', fazenda_id: 'f-pur', numero_documento: '000.012.345', tipo_documento: 'Nota Fiscal',
      forma_pagamento: 'Boleto', plano_conta_id: 'pl-nut', descricao: DESCRICAO_DO_OPERADOR,
    });
    /* o documento NF pendente vai ao banco com a chave, o numero, a serie, a emissao e o valor da NOTA… */
    await waitFor(() => expect(banco.rpc.mock.calls.some((c) => c[0] === 'fin_documento_registrar')).toBe(true));
    const reg = banco.rpc.mock.calls.find((c) => c[0] === 'fin_documento_registrar')?.[1] as { p_lancamento_id: string; p_payload: Record<string, unknown> };
    expect(reg.p_lancamento_id).toBe('lanc-novo');
    expect(reg.p_payload).toMatchObject({ especie: 'nf', numero: '000.012.345', serie: '1', chave_acesso: chaveDe(EMITENTE_CNPJ, '55', '12345'), data_emissao: '2026-09-30', valor_documento: 16238, emitente_id: 'agro' });
    /* …e o arquivo: caminho .xml, tipo application/xml */
    await waitFor(() => expect(banco.upload).toHaveBeenCalledTimes(1));
    const [caminho, arq] = banco.upload.mock.calls[0] as [string, File];
    expect(caminho).toMatch(/^cli\/lanc-novo\/doc-1-\d+\.xml$/);
    expect([arq.name, arq.type]).toEqual(['NFe-12345.xml', 'application/xml']);
    expect(m.onLancamentoCriado).toHaveBeenCalledTimes(1);
  });

  /* ── NF-CARTAO-SUGERE-01 (mock v1 aprovado; somas 07:27 e 07:29) ─────────────────────────────────────────────────────── */
  it('NF-CARTAO-SUGERE-01: nota paga no CARTÃO Visa → a conta já vem o cartão Visa mais usado na atividade, com "sugerido", ícones e o ⓘ', async () => {
    const cartao = (id: string, nome: string): ContaBancariaV2 => ({ ...CONTAS[0], id, nome_conta: nome, nome_exibicao: nome, tipo_conta: 'cartao' });
    const contas = [...CONTAS, cartao('ouro', 'Cartão X - Ouro Visa'), cartao('inf', 'Cartão X - Visa Premium'), cartao('lav', 'Cartão Coop Lavoura')];
    banco.rpc.mockImplementation(async (nome: unknown) => (nome === 'fn_conta_sugerida_historico'
      ? { data: { fornecedor: [], atividade: [{ conta_id: 'ouro', escopo: 'pecuaria', n: 30 }, { conta_id: 'inf', escopo: 'pecuaria', n: 3 }] }, error: null }
      : { data: null, error: null }));
    const bytes = utf8(montarNFe().replace(/<tPag>15<\/tPag>/, '<tPag>03</tPag>').replace(/<\/detPag>/, '<card><tBand>01</tBand><cAut>1</cAut></card></detPag>'));
    const lido = lerNFe(bytes); if (lido.ok === false) throw new Error(lido.motivo);
    const resolucao = resolverEmitente(lido.nota.emitente, [AGRO], null);
    const p = proporLancamento({ nota: lido.nota, avisosDoLeitor: lido.avisos, fazendas: FAZ_IE, emitente: resolucao, favorecidoId: resolucao.propostoId, ultima: ULTIMA });
    if (p.ok === false) throw new Error(p.frase);
    const doXml: DoXml = { proposta: p.proposta, emitenteNome: lido.nota.emitente.nome, emitenteDocumento: lido.nota.emitente.documento, emitente: lido.nota.emitente,
      resolucao, ocorrencias: [], arquivo: arquivoXmlDaNota(bytes, 'NFe-cartao.XML') };
    montarModal({ prefill: prefillDaNota(doXml), contas });
    const marca = await screen.findByTestId('conta-sugerida');
    expect(within(marca).getByText('sugerido')).toBeTruthy();
    expect(['bandeira', 'atividade'].every((m) => !!within(marca).queryByTestId(`conta-sugerida-motivo-${m}`))).toBe(true);
    expect(screen.getAllByText('Cartão X - Ouro Visa').length).toBeGreaterThan(0);   // a conta escolhida no gatilho
    fireEvent.click(within(marca).getByTestId('conta-sugerida-porque'));
    const tabela = await screen.findByTestId('conta-sugerida-tabela');
    expect(within(tabela).getAllByRole('row').slice(1).map((r) => r.textContent)).toEqual([
      'Cartão X - Ouro Visa✓ Visa (pelo nome)––30/331º', 'Cartão X - Visa Premium✓ Visa (pelo nome)––3/332º', 'Cartão Coop Lavoura–––0/333º']);
    /* Gabriel 02/12 11:13: o cabeçalho em UMA linha — rótulos curtos, o inteiro no title; a última coluna se chama "Ordem" */
    expect(within(tabela).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Conta', 'Bandeira', 'Forn. 12m', 'Titular', 'Ativid.', 'Ordem']);
    expect(within(tabela).getAllByRole('columnheader').every((h) => h.className.includes('whitespace-nowrap'))).toBe(true);
    /* HOTFIX 18:50 — o título alinhado como o dado (números à direita), régua do CPR (texto 10 · cabeçalho 9,5 · linha 24) e o popover
       com largura fixa que cabe no modal a 1168 */
    const alinhaDe = (e: Element) => (e.className.match(/text-(left|center|right)\b/) ?? [])[1] ?? 'left';
    const ths = within(tabela).getAllByRole('columnheader');
    const tds = [...within(tabela).getAllByRole('row')[1].querySelectorAll('td')];
    expect(ths.map(alinhaDe)).toEqual(['left', 'left', 'right', 'center', 'right', 'right']);
    expect(tds.map(alinhaDe)).toEqual(ths.map(alinhaDe));
    expect(ths.every((h) => h.className.includes('text-[9.5px]'))).toBe(true);
    expect(within(tabela).getAllByRole('row')[1].className).toContain('h-[24px]');
    expect(tabela.className).toContain('w-[520px]');
    banco.rpc.mockImplementation(async () => ({ data: null, error: null }));
  });

  /* ── NF-CARTAO-SUGERE-02 (Gabriel 13:41 regra · 13:56 print no modal real) ──────────────────────────────────────────── */
  it('NF-CARTAO-SUGERE-02: o cadastro SEM CNPJ (a nota não o acha) — o histórico lê o fornecedor DO FORMULÁRIO, a conta vem "sugerido · histórico", os chips sob "Conta origem" trocam a conta e o ⓘ lista as últimas', async () => {
    const cartao = (id: string, nome: string): ContaBancariaV2 => ({ ...CONTAS[0], id, nome_conta: nome, nome_exibicao: nome, tipo_conta: 'cartao' });
    const contas = [...CONTAS, cartao('ouro', 'Cartão X - Ouro Visa'), cartao('lav', 'Cartão Coop Lavoura')];
    banco.rpc.mockImplementation(async (nome: unknown, args: unknown) => (nome === 'fn_conta_sugerida_historico'
      ? { data: (args as { p_favorecido_id: string | null }).p_favorecido_id === 'agro'
          ? { meses: 12, fornecedor: [{ conta_id: 'ouro', n: 22, ultimo: '2026-11-24' }, { conta_id: CONTAS[0].id, n: 3, ultimo: '2026-06-08' }, { conta_id: 'lav', n: 1, ultimo: '2026-01-10' }],
              atividade: [], ultimas: [{ id: 'u1', data: '2026-11-24', conta_id: 'ouro', valor: 471.8, status: 'programado', nf: '000.090.485', loja: '307' },
                { id: 'u2', data: '2026-11-17', conta_id: 'ouro', valor: 4158.67, status: 'realizado', nf: null, loja: '80' }] }
          : { fornecedor: [], atividade: [] }, error: null }
      : { data: null, error: null }));
    const bytes = utf8(montarNFe().replace(/<tPag>15<\/tPag>/, '<tPag>03</tPag>'));
    const lido = lerNFe(bytes); if (lido.ok === false) throw new Error(lido.motivo);
    /* a nota NÃO acha o cadastro (sem CNPJ): a proposta sai sem fornecedor */
    const resolucao = resolverEmitente(lido.nota.emitente, [], null);
    const p = proporLancamento({ nota: lido.nota, avisosDoLeitor: lido.avisos, fazendas: FAZ_IE, emitente: resolucao, favorecidoId: null, ultima: ULTIMA });
    if (p.ok === false) throw new Error(p.frase);
    expect(p.proposta.favorecidoId).toBeNull();
    const doXml: DoXml = { proposta: p.proposta, emitenteNome: lido.nota.emitente.nome, emitenteDocumento: lido.nota.emitente.documento, emitente: lido.nota.emitente,
      resolucao, ocorrencias: [], arquivo: arquivoXmlDaNota(bytes, 'NFe-sem-cnpj.XML') };
    /* o operador escolheu o fornecedor (achado pelo nome entre os sem documento) → está no FORMULÁRIO */
    montarModal({ prefill: { ...prefillDaNota(doXml), favorecido_id: 'agro' }, contas });
    const marca = await screen.findByTestId('conta-sugerida');
    expect(banco.rpc.mock.calls.some((c) => c[0] === 'fn_conta_sugerida_historico' && (c[1] as { p_favorecido_id: string }).p_favorecido_id === 'agro')).toBe(true);
    expect(within(marca).getByText('sugerido · histórico')).toBeTruthy();
    expect(screen.getAllByText('Cartão X - Ouro Visa').length).toBeGreaterThan(0);
    /* os chips: na ordem do banco, nome · vezes · data (cada um no seu segmento) */
    const linha = screen.getByTestId('ultimas-compras');
    const chips = within(linha).getAllByRole('button').filter((b) => b.dataset.testid?.startsWith('ultimas-compras-chip-'));
    expect(chips.map((c) => [...c.children].map((x) => x.textContent))).toEqual([
      ['💳 Cartão X - Ouro Visa', '22×', '24/11/2026'], [`🏦 ${CONTAS[0].nome_exibicao || CONTAS[0].nome_conta}`, '3×', '08/06/2026'], ['💳 Cartão Coop Lavoura', '1×', '10/01/2026']]);
    expect(chips[0].getAttribute('aria-pressed')).toBe('true');
    /* um clique = a conta */
    fireEvent.click(chips[2]);
    await waitFor(() => expect(screen.getByTestId('ultimas-compras-chip-lav').getAttribute('aria-pressed')).toBe('true'));
    /* o ⓘ: as últimas compras */
    fireEvent.click(within(linha).getByTestId('ultimas-compras-info'));
    const tab = await screen.findByTestId('ultimas-compras-tabela');
    expect(within(tab).getAllByRole('row').slice(1).map((r) => [...r.children].map((x) => x.textContent))).toEqual([
      ['24/11/2026', '307', '000.090.485', 'Cartão X - Ouro Visa', '471,80', 'Programado'], ['17/11/2026', '80', '—', 'Cartão X - Ouro Visa', '4.158,67', 'Realizado']]);
    banco.rpc.mockImplementation(async () => ({ data: null, error: null }));
  });

  it('NF-CARTAO-SUGERE-01 (07:27): a forma é OBRIGATÓRIA na nota — a nota sem forma traduzível (tPag 05) e o fornecedor sem cadastro: "Ver pendência" diz e leva à aba Pagamento', async () => {
    const doXml = doXmlDe({}, [AGRO]);
    const semForma = { ...doXml, proposta: { ...doXml.proposta, formaPagamento: '', origens: { ...doXml.proposta.origens, forma: undefined } } };
    montarModal({ prefill: comConta(semForma) });
    await screen.findByDisplayValue('16.238,00');
    const pend = await screen.findByTestId('ver-pendencia');
    expect(pend.textContent).toMatch(/Forma de pagamento obrigatória \(aba Pagamento\)/);
    fireEvent.click(pend);
    await waitFor(() => expect(screen.getByTestId('campo-forma-pagamento').className).toMatch(/border-destructive/));
    expect(screen.getByTestId('pagamento-forma').textContent).toMatch(/Forma de pagamento \*/);
  });

  it('NF-CARTAO-SUGERE-01 (07:29): "ver N itens ▸" abre o minimodal dos itens (Nº · Descrição · Qtd · Valor · Conta, total) sem trocar de aba', async () => {
    const d = doXmlDe({}, [AGRO]);
    const bytes = utf8(montarNFe({}));
    Object.defineProperty(d.arquivo, 'arrayBuffer', { value: async () => bytes });   // o jsdom não tem File.arrayBuffer
    montarModal({ prefill: prefillDaNota(d) });
    const link = await screen.findByTestId('ver-itens');
    expect(link.textContent).toMatch(/^ver \d+ ite(m|ns) ▸$/);
    fireEvent.click(link);
    const mini = await screen.findByTestId('ver-itens-mini');
    const n = Number(/ver (\d+)/.exec(link.textContent ?? '')?.[1]);
    expect(within(mini).getAllByTestId('ver-itens-linha')).toHaveLength(n);
    expect(within(mini).getByTestId('ver-itens-total').textContent).toMatch(/^Total \d{1,3}(\.\d{3})*,\d{2}$/);
    expect(screen.getAllByRole('tab').find((t) => t.getAttribute('aria-selected') === 'true')?.textContent).toMatch(/Geral/);
  });

  it('aba Pagamento: "Parcelada · 2x" em ambar, a grade em "Igual todo mês" com as duas duplicatas da nota e "= valor da nota"; a forma veio do XML', async () => {
    montarModal({ prefill: prefillDaNota(doXmlDe({}, [AGRO])) });
    await screen.findByDisplayValue('16.238,00');
    const aba = screen.getAllByRole('tab').find((t) => /Pagamento/.test(t.textContent ?? ''))!;
    fireEvent.mouseDown(aba); fireEvent.click(aba);
    await waitFor(() => expect(screen.getByTestId('grade-de-parcelas')).toBeTruthy());
    expect(screen.getByTestId('origem-xml-parcelamento').textContent).toBe('Parcelada · 2x · 1º venc. 05/11/26');
    expect(screen.getByTestId('origem-xml-forma').textContent).toBe('do XML');
    expect(combo('Boleto')).toBe(true);
    const grade = screen.getByTestId('grade-de-parcelas');
    expect(grade.getAttribute('data-modo')).toBe('mensal');
    expect(screen.getAllByTestId('linha-da-parcela').map((l) => l.textContent)).toEqual([
      '105/11/20268.119,00duplicata da nota', '205/12/20268.119,00duplicata da nota',
    ]);
    expect(screen.getByTestId('diferenca').textContent).toBe('0,00 ✓');
    expect(screen.getByTestId('recado-de-parcelas').textContent).toBe('= valor da nota');
  });

  it('aba Pagamento, duplicatas fora do padrao: entram DIRETO em "Parcelas livres", como estao na nota, com a frase (PARC-LIVRES-01)', async () => {
    montarModal({ prefill: prefillDaNota(doXmlDe({ duplicatas: [['001', '2026-10-30', '8119.00'], ['002', '2026-11-29', '8119.00']] }, [AGRO])) });
    await screen.findByDisplayValue('16.238,00');
    const aba = screen.getAllByRole('tab').find((t) => /Pagamento/.test(t.textContent ?? ''))!;
    fireEvent.mouseDown(aba); fireEvent.click(aba);
    await waitFor(() => expect(screen.getByTestId('grade-de-parcelas')).toBeTruthy());
    expect(screen.getByTestId('grade-de-parcelas').getAttribute('data-modo')).toBe('livres');
    expect(combo('Parcelada')).toBe(true);
    expect(screen.getAllByTestId('cel-de-onde-veio').map((c) => c.textContent)).toEqual(['duplicata da nota', 'duplicata da nota']);
    expect(screen.getAllByTestId('valor-da-parcela').map((c) => (c as HTMLInputElement).value)).toEqual(['8.119,00', '8.119,00']);
    expect(screen.getByTestId('rodape-soma').textContent).toBe('16.238,00');
    expect(screen.getByTestId('diferenca').textContent).toBe('0,00 ✓');
    expect(screen.getByTestId('recado-de-parcelas').textContent).toBe('A nota trouxe 2 parcelas com valores ou datas próprias: entram como estão na nota.');
    expect(screen.getByTestId('origem-xml-parcelamento').textContent).toBe('Parcelas livres · 2 · como na nota');
  });

  it('fazenda NAO identificada pela IE: o campo nasce VAZIO, mesmo com a lista filtrada numa fazenda — e o aviso diz por que', async () => {
    const semFazenda = (() => {
      const d = doXmlDe({}, [AGRO]);
      return { ...d, proposta: { ...d.proposta, fazendaId: null, avisos: ['Fazenda não identificada pela inscrição estadual.'], origens: { ...d.proposta.origens, fazenda: undefined } } };
    })();
    montarModal({ prefill: prefillDaNota(semFazenda), defaultFazendaId: 'f-exp' });
    await screen.findByDisplayValue('16.238,00');
    expect(combo('Faz. Sto. Expedito')).toBe(false);
    expect(screen.getByText('Selecione a fazenda do lançamento.')).toBeTruthy();
    expect(naLista().getByTestId('xml-aviso').textContent).toBe('Fazenda não identificada pela inscrição estadual.');
    expect(screen.getByText('Fazenda *')).toBeTruthy();
  });

  it('a conta de pagamento NAO vem da nota: fica vazia, e sem ela o Salvar segue apagado', async () => {
    montarModal({ prefill: prefillDaNota(doXmlDe({}, [AGRO])) });
    await screen.findByDisplayValue('16.238,00');
    expect(combo('Banco do Brasil')).toBe(false);
    expect(botaoSalvar().hasAttribute('disabled')).toBe(true);
  });

  it('o documento pendente da nota (puro): chave, numero, serie, emissao, valor e o .xml', () => {
    const d = doXmlDe({}, [AGRO]);
    const p = pendenteDaNota(d, 'agro');
    expect(p.parcela).toBeNull();
    expect(p.payload).toEqual({ especie: 'nf', nome: 'nf 000.012.345', numero: '000.012.345', serie: '1', chaveAcesso: chaveDe(EMITENTE_CNPJ, '55', '12345'),
      dataEmissao: '2026-09-30', valorDocumento: 16238, emitenteId: 'agro', emitenteNome: null, emitenteDocumento: null });
    expect([p.arquivo?.name, p.arquivo?.type]).toEqual(['NFe-12345.xml', 'application/xml']);
    /* sem cadastro, o emitente vai escrito */
    expect(pendenteDaNota(d, null).payload).toMatchObject({ emitenteId: null, emitenteNome: 'AGROPECUARIA EXEMPLO LTDA', emitenteDocumento: '11.222.333/0001-81' });
    /* as travas de front deixam o XML passar */
    expect(TIPOS_ACEITOS).toContain('application/xml');
    expect(extensaoDoArquivo(d.arquivo)).toBe('xml');
  });

  it('duplicatas fora do padrao: o lancamento nasce parcelado em livres — "Criar 2 Parcelas", sem aviso de recusa', async () => {
    const d = doXmlDe({ duplicatas: [['001', '2026-10-30', '8119.00'], ['002', '2026-11-29', '8119.00']] }, [AGRO]);
    montarModal({ prefill: prefillDaNota(d) });
    await screen.findByDisplayValue('16.238,00');
    await waitFor(() => expect(botaoSalvar().textContent).toBe('Criar 2 Parcelas'));
    expect(naLista().queryByTestId('xml-aviso')).toBeNull();
  });

  it('nota ja registrada: AVISA, diz onde, e "seguir mesmo assim" tira o aviso — o Salvar nunca fica bloqueado', async () => {
    const oc: OcorrenciaDaNota = { origem: 'lancamento', documentoId: 'd1', lancamentoId: 'l1', operacaoId: null, operacaoTipo: null, numero: '12345', descricao: 'Sal mineral', data: '2026-09-30', valor: 16238 };
    montarModal({ prefill: comConta(doXmlDe({}, [AGRO], { ocorrencias: [oc] })) });
    await screen.findByDisplayValue('16.238,00');
    expect(screen.getByTestId('xml-avisos-linha').textContent).toMatch(/avisos? da leitura da nota· 1 pede vocêver ▾$/);
    expect(naLista().getByTestId('xml-aviso-registrada').textContent).toBe('Nota já registrada. NF 000.012.345 · Sal mineral · 30/09/26abrir|seguir mesmo assim');
    expect(botaoSalvar().hasAttribute('disabled')).toBe(false);
    fireEvent.click(naLista().getByTestId('xml-seguir-mesmo-assim'));
    expect(naLista().queryByTestId('xml-aviso-registrada')).toBeNull();
    expect(screen.getByTestId('xml-avisos-linha').textContent).not.toContain('pede você');
  });
});

describe('tela B — a faixa do fornecedor', () => {
  it('achado pelo NOME, cadastro sem CNPJ: a faixa, "comparar e atualizar o cadastro" (sem caixa que grava ao salvar) e "trocar fornecedor"', async () => {
    montarModal({ prefill: prefillDaNota(doXmlDe({}, [AGRO_SEM_DOC], { idPeloNome: 'agro' })) }, [AGRO_SEM_DOC]);
    await screen.findByDisplayValue('16.238,00');
    /* UI-MODAL-AVISOS-01 — a decisão pedida mora no CAMPO: âmbar e uma frase no rótulo; o gesto fica na lista de avisos */
    expect(screen.getByTestId('xml-avisos-linha').textContent).toContain('1 pede você');
    expect(naLista().getByTestId('xml-faixa-fornecedor').textContent).toBe('Fornecedor achado pelo nome · "Agropecuaria Exemplo" · cadastro sem CNPJ · o XML traz 11.222.333/0001-81comparar e atualizar o cadastrotrocar fornecedor');
    expect(naLista().queryByTestId('xml-gravar-documento')).toBeNull();
    expect(naLista().getByTestId('xml-faixa-fornecedor').querySelector('input[type="checkbox"]')).toBeNull();
    expect(screen.getByText('Fornecedor * · pelo nome · decida no aviso ↑')).toBeTruthy();
    fireEvent.click(naLista().getByTestId('xml-trocar-fornecedor'));
    expect(naLista().queryByTestId('xml-faixa-fornecedor')).toBeNull();
  });
  it('razao social MUITO longa: a faixa nao alarga o modal — o nome encolhe (inteiro no title), a caixa e "trocar" ficam, resumo e rodape seguem na grade', async () => {
    /* ⚠ O jsdom NAO MEDE: o que prende e' o CONTRATO de largura (medido na bancada a 1.000, 1.126 e 1.440: faixa de 750px e 24px, resumo
       e "Criar N Parcelas" dentro da janela). Antes a grade era `1fr` e a coluna crescia ate' o texto inteiro do aviso (1.274px). */
    const LONGO = 'COOPERATIVA AGROINDUSTRIAL DOS PRODUTORES RURAIS DO MATO GROSSO DO SUL E REGIAO CENTRO OESTE LTDA FILIAL CAMPO GRANDE';
    const longo = forn('agro', LONGO, null);
    montarModal({ prefill: comConta(doXmlDe({ nomeEmitente: LONGO, duplicatas: [['001', '2026-10-30', '8119.00'], ['002', '2026-11-29', '8119.00']] }, [longo], { idPeloNome: 'agro' })) }, [longo]);
    await screen.findByDisplayValue('16.238,00');
    const faixa = naLista().getByTestId('xml-faixa-fornecedor');
    /* a frase inteira continua sendo o texto e o title da faixa */
    expect(faixa.getAttribute('title')).toBe(`Fornecedor achado pelo nome · "${LONGO}" · cadastro sem CNPJ · o XML traz 11.222.333/0001-81`);
    for (const c of ['h-6', 'min-w-0', 'overflow-hidden']) expect(faixa.className.split(' ')).toContain(c);
    const nome = naLista().getByTestId('xml-nome-do-fornecedor');
    expect(nome.getAttribute('title')).toBe(LONGO);
    expect(nome.className).toMatch(/\btruncate\b/);
    expect(nome.className).toMatch(/shrink-\[10\]/);
    /* os gestos nao encolhem: sempre a' vista, a' direita */
    expect(naLista().getByTestId('xml-comparar-cadastro').parentElement!.className).toMatch(/\bshrink-0\b/);
    expect(naLista().getByTestId('xml-trocar-fornecedor').className).toMatch(/\bshrink-0\b/);
    /* a raiz: a coluna principal da grade tem minimo ZERO, e a coluna do corpo tambem */
    const dialogo = screen.getByRole('dialog');
    expect(dialogo.className).toContain('grid-cols-[minmax(0,1fr)_240px]');
    expect(dialogo.className).not.toMatch(/grid-cols-\[1fr_240px\]/);
    expect(screen.getByRole('tablist').parentElement!.className).toMatch(/\bmin-w-0\b/);
    expect(screen.getByTestId('corpo-do-lancamento').className).toMatch(/\bmin-w-0\b/);
    /* o resumo e o rodape continuam na grade (coluna 2 e a linha do rodape) */
    expect(dialogo.querySelector('aside')).not.toBeNull();
    expect(botaoSalvar().textContent).toBe('Criar 2 Parcelas');
    /* a "Classificação sugerida" tem o mesmo cuidado */
    const cls = naLista().getByTestId('origem-xml-subcentro');
    for (const c of ['h-6', 'min-w-0', 'overflow-hidden']) expect(cls.className.split(' ')).toContain(c);
  });

  it('o Salvar NUNCA grava o cadastro: o CNPJ so entra pela comparacao (campo · hoje · da nota) confirmada', async () => {
    const m = montarModal({ prefill: { ...comConta(doXmlDe({ duplicatas: null }, [AGRO_SEM_DOC], { idPeloNome: 'agro' })), data_vencimento: '2026-10-30' } }, [AGRO_SEM_DOC]);
    await screen.findByDisplayValue('16.238,00');
    fireEvent.click(botaoSalvar());
    await waitFor(() => expect(m.onLancamentoCriado).toHaveBeenCalledTimes(1));
    expect(consultas.gravarDocumentoNoCadastro).not.toHaveBeenCalled();
    expect(consultas.completarCadastroPeloXml).not.toHaveBeenCalled();
    expect(consultas.atualizarCamposDoCadastro).not.toHaveBeenCalled();
  });

  it('"comparar e atualizar o cadastro": abre o MESMO modal da previa (hoje x da nota), o CNPJ vazio vem marcado e so grava ao confirmar', async () => {
    montarModal({ prefill: prefillDaNota(doXmlDe({}, [AGRO_SEM_DOC], { idPeloNome: 'agro' })) }, [AGRO_SEM_DOC]);
    await screen.findByDisplayValue('16.238,00');
    fireEvent.click(naLista().getByTestId('xml-comparar-cadastro'));
    const modal = await screen.findByTestId('comparar-cadastro');
    expect(consultas.fornecedorPeloDocumento).toHaveBeenCalledWith('cli', EMITENTE_CNPJ);
    expect(consultas.cadastroParaComparar).toHaveBeenCalledWith('cli', 'agro');
    const cnpj = within(modal).getAllByTestId('comparar-linha').find((l) => (l.textContent ?? '').includes('11.222.333/0001-81'))!;
    expect(cnpj.getAttribute('data-estado')).toBe('vazio');
    /* o nome igual nao e' oferecido; nada gravado antes de confirmar (dois cliques no mesmo botao) */
    fireEvent.click(screen.getByTestId('comparar-atualizar'));
    expect(consultas.atualizarCamposDoCadastro).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('comparar-atualizar'));
    await waitFor(() => expect(consultas.atualizarCamposDoCadastro).toHaveBeenCalledTimes(1));
    const [fornecedor, campos, origem] = consultas.atualizarCamposDoCadastro.mock.calls[0];
    expect([fornecedor, origem]).toEqual(['agro', 'nota']);
    expect(campos).toMatchObject({ cpf_cnpj: '11.222.333/0001-81' });
    expect(campos).not.toHaveProperty('nome');
    await waitFor(() => expect(screen.queryByTestId('comparar-cadastro')).toBeNull());
    expect(naLista().getByTestId('xml-cadastro-atualizado').textContent).toBe('cadastro atualizado');
  });

  it('o CNPJ ja e de OUTRO cadastro: a comparacao nem abre — a faixa do conflito oferece "usar este"', async () => {
    consultas.fornecedorPeloDocumento.mockResolvedValueOnce({ ok: true, valor: { id: 'outro', nome: 'Agro Outro', ativo: true } });
    montarModal({ prefill: prefillDaNota(doXmlDe({}, [AGRO_SEM_DOC], { idPeloNome: 'agro' })) }, [AGRO_SEM_DOC]);
    await screen.findByDisplayValue('16.238,00');
    fireEvent.click(naLista().getByTestId('xml-comparar-cadastro'));
    await waitFor(() => naLista().getByTestId('xml-conflito'));
    expect(screen.queryByTestId('comparar-cadastro')).toBeNull();
    expect(consultas.cadastroParaComparar).not.toHaveBeenCalled();
  });

  /* AVISO-FORNECEDOR-IGUAL-01 (Gabriel 27/11 17:02, NF 1.119) — a faixa decide pela MESMA comparação do modal (normalizada): o cadastro igual à
     nota (só maiúscula/acento/espaço/pontuação diferentes) = sem faixa; 1 campo diferente = "1 dado novo" */

  it('achado pelo CNPJ, 1 campo diferente: a faixa "1 dado novo"; o Salvar nao preenche o cadastro calado', async () => {
    const d = doXmlDe({ duplicatas: null }, [AGRO]);
    consultas.cadastroParaComparar.mockResolvedValue(cadastroIgualANota(d, { municipio: 'Outra Cidade' }));
    const m = montarModal({ prefill: { ...comConta(d), data_vencimento: '2026-10-30' } }, [AGRO]);
    await screen.findByDisplayValue('16.238,00');
    await waitFor(() => expect(naLista().getByTestId('xml-faixa-fornecedor').textContent).toBe('Fornecedor achado pelo CNPJ · "Agropecuaria Exemplo" · a nota traz 1 dado novo para o cadastrocomparar e atualizar o cadastro'));
    fireEvent.click(botaoSalvar());
    await waitFor(() => expect(m.onLancamentoCriado).toHaveBeenCalledTimes(1));
    expect(consultas.completarCadastroPeloXml).not.toHaveBeenCalled();
  });

  it('achado pelo CNPJ e o cadastro IGUAL à nota (só caixa/espaço/pontuação diferentes): nenhuma faixa', async () => {
    const d = doXmlDe({}, [AGRO]);
    consultas.cadastroParaComparar.mockResolvedValue(cadastroIgualANota(d));
    montarModal({ prefill: prefillDaNota(d) }, [AGRO]);
    await screen.findByDisplayValue('16.238,00');
    await waitFor(() => expect(consultas.cadastroParaComparar).toHaveBeenCalledWith('cli', 'agro'));
    await new Promise((r) => setTimeout(r, 30));
    expect(naLista().queryByTestId('xml-faixa-fornecedor')).toBeNull();
  });

  it('DOIS cadastros ativos com o mesmo CNPJ: o operador escolhe na faixa', async () => {
    const b = forn('agro2', 'Agro Exemplo Filial', '11222333000181');
    montarModal({ prefill: prefillDaNota(doXmlDe({}, [AGRO, b], { ultima: null })) }, [AGRO, b]);
    await screen.findByDisplayValue('16.238,00');
    expect(naLista().getByTestId('xml-faixa-fornecedor').textContent).toBe('Dois cadastros com o CNPJ 11.222.333/0001-81 · escolha:Agropecuaria ExemploAgro Exemplo Filial');
    expect(combo('Agro Exemplo Filial')).toBe(false);
    fireEvent.click(naLista().getByTestId('xml-escolher-agro2'));
    expect(combo('Agro Exemplo Filial')).toBe(true);
    expect(naLista().queryByTestId('xml-faixa-fornecedor')).toBeNull();
  });

  it('so INATIVO: propoe e avisa', async () => {
    const inativo = forn('agro', 'Agropecuaria Exemplo', '11.222.333/0001-81', false);
    montarModal({ prefill: prefillDaNota(doXmlDe({}, [inativo])) }, [inativo]);
    await screen.findByDisplayValue('16.238,00');
    expect(naLista().getByTestId('xml-faixa-fornecedor').textContent).toBe('Fornecedor "Agropecuaria Exemplo" está inativo no cadastro · achado pelo CNPJtrocar fornecedor');
  });

  it('NAO encontrado: oferece criar com o nome e o CNPJ do XML (formato dos cadastros)', async () => {
    const m = montarModal({ prefill: prefillDaNota(doXmlDe({}, [], { ultima: null })) }, []);
    await screen.findByDisplayValue('16.238,00');
    expect(naLista().getByTestId('xml-faixa-fornecedor').textContent).toBe('Fornecedor não encontrado no cadastro · "AGROPECUARIA EXEMPLO LTDA" · CNPJ 11.222.333/0001-81criar fornecedor com estes dados');
    fireEvent.click(naLista().getByTestId('xml-criar-fornecedor'));
    await waitFor(() => expect(m.onCriarFornecedor).toHaveBeenCalledWith('AGROPECUARIA EXEMPLO LTDA', 'f-pur', '11.222.333/0001-81'));
  });
  it('FORN-CRIAR-DA-NOTA-ERRO (NF 39.814) — sem fazenda identificada cria SEM fazenda (nunca o "" do campo vazio: o banco recusava, 22P02) e o nome vem sem o código "1 - " do emissor', async () => {
    const d = doXmlDe({ nomeEmitente: '1 - AGROPECUARIA EXEMPLO LTDA' }, [], { ultima: null });
    const m = montarModal({ prefill: prefillDaNota({ ...d, proposta: { ...d.proposta, fazendaId: null } }) }, []);
    await screen.findByDisplayValue('16.238,00');
    expect(naLista().getByTestId('xml-faixa-fornecedor').textContent).toContain('"AGROPECUARIA EXEMPLO LTDA"');
    fireEvent.click(naLista().getByTestId('xml-criar-fornecedor'));
    await waitFor(() => expect(m.onCriarFornecedor).toHaveBeenCalledWith('AGROPECUARIA EXEMPLO LTDA', null, '11.222.333/0001-81'));
  });
  /* FORN-NOTA-ATUALIZAR-01 (Gabriel 28/11 07:00) — achado pelo nome, SEM CNPJ: o comparar mostra SEMPRE o CNPJ/razão; o mesmo endereço e a mesma
     cidade = "provável o mesmo · completar o CNPJ" (o CNPJ vem marcado); "Criar novo com os dados da nota" cria com o nome/CNPJ do XML e o escolhe */
  it('FORN-NOTA-ATUALIZAR-01 — mesma cidade e endereço, razão escrita diferente: "provável o mesmo", o CNPJ marcado → "Atualizar" grava o CNPJ', async () => {
    const d = doXmlDe({}, [AGRO_SEM_DOC], { idPeloNome: 'agro' });
    consultas.cadastroParaComparar.mockResolvedValue(cadastroIgualANota(d, { nome: 'Agro e Pecuaria Exemplo', cpf_cnpj: null, inscricao_estadual: null }));
    montarModal({ prefill: prefillDaNota(d) }, [AGRO_SEM_DOC]);
    await screen.findByDisplayValue('16.238,00');
    fireEvent.click(naLista().getByTestId('xml-comparar-cadastro'));
    const modal = await screen.findByTestId('comparar-cadastro');
    expect(within(modal).getByTestId('comparar-aviso').getAttribute('data-situacao')).toBe('provavel');
    expect(within(modal).getByTestId('comparar-aviso').textContent).toContain('completar o CNPJ');
    expect(within(modal).getByTestId('comparar-marcar-cnpj').getAttribute('data-state')).toBe('checked');
    expect(within(modal).getByTestId('comparar-marcar-razao').getAttribute('data-state')).toBe('unchecked');
    fireEvent.click(screen.getByTestId('comparar-atualizar'));
    fireEvent.click(screen.getByTestId('comparar-atualizar'));
    await waitFor(() => expect(consultas.atualizarCamposDoCadastro).toHaveBeenCalledTimes(1));
    expect(consultas.atualizarCamposDoCadastro.mock.calls[0][1]).toMatchObject({ cpf_cnpj: '11.222.333/0001-81' });
    expect(consultas.atualizarCamposDoCadastro.mock.calls[0][1]).not.toHaveProperty('nome');
  });
  it('FORN-NOTA-ATUALIZAR-01 — "parece outro fornecedor": "Criar novo com os dados da nota" cria com o nome e o CNPJ do XML, completa os campos e o escolhe', async () => {
    consultas.cadastroParaComparar.mockResolvedValue({ nome: 'Posto Qualquer Combustiveis', cpf_cnpj: null, municipio: 'Outra Cidade', uf: 'MS' });
    const m = montarModal({ prefill: prefillDaNota(doXmlDe({}, [AGRO_SEM_DOC], { idPeloNome: 'agro' })) }, [AGRO_SEM_DOC]);
    await screen.findByDisplayValue('16.238,00');
    fireEvent.click(naLista().getByTestId('xml-comparar-cadastro'));
    const modal = await screen.findByTestId('comparar-cadastro');
    expect(within(modal).getByTestId('comparar-aviso').getAttribute('data-situacao')).toBe('outro');
    expect(within(modal).getAllByTestId('comparar-linha').map((l) => l.firstElementChild?.textContent)).toContain('CNPJ/CPF');
    fireEvent.click(within(modal).getByTestId('comparar-cadastrar-novo'));
    await waitFor(() => expect(m.onCriarFornecedor).toHaveBeenCalledWith('AGROPECUARIA EXEMPLO LTDA', 'f-pur', '11.222.333/0001-81'));
    await waitFor(() => expect(consultas.completarCadastroPeloXml).toHaveBeenCalledWith('cli', 'novo', expect.anything()));
    expect(screen.queryByTestId('comparar-cadastro')).toBeNull();
    expect(consultas.atualizarCamposDoCadastro).not.toHaveBeenCalled();
  });
  it('FORN-NOTA-ATUALIZAR-01 — "Criar novo" NUNCA duplica o CNPJ: já é de outro cadastro (conferido no banco antes) → "usar este", nada criado', async () => {
    consultas.cadastroParaComparar.mockResolvedValue({ nome: 'Posto Qualquer Combustiveis', cpf_cnpj: null });
    consultas.fornecedorPeloDocumento.mockResolvedValueOnce({ ok: true, valor: null })
      .mockResolvedValueOnce({ ok: true, valor: { id: 'agro-ja', nome: 'Agropecuaria Exemplo (cadastro antigo)', ativo: true } });
    const m = montarModal({ prefill: prefillDaNota(doXmlDe({}, [AGRO_SEM_DOC], { idPeloNome: 'agro' })) }, [AGRO_SEM_DOC]);
    await screen.findByDisplayValue('16.238,00');
    fireEvent.click(naLista().getByTestId('xml-comparar-cadastro'));
    fireEvent.click(within(await screen.findByTestId('comparar-cadastro')).getByTestId('comparar-cadastrar-novo'));
    expect((await waitFor(() => naLista().getByTestId('xml-conflito'))).textContent).toContain('Nada foi criado');
    expect(m.onCriarFornecedor).not.toHaveBeenCalled();
  });
  it('NOTA-FORNECEDOR-DUPLICA-01 — o CNPJ ja\' e\' de um cadastro (conferido no banco antes): a frase pronta, nada criado, e "usar este"', async () => {
    consultas.fornecedorPeloDocumento.mockResolvedValueOnce({ ok: true, valor: { id: 'agro-ja', nome: 'Agropecuaria Exemplo (cadastro antigo)', ativo: true } });
    const m = montarModal({ prefill: prefillDaNota(doXmlDe({}, [], { ultima: null })) }, []);
    await screen.findByDisplayValue('16.238,00');
    fireEvent.click(naLista().getByTestId('xml-criar-fornecedor'));
    expect((await waitFor(() => naLista().getByTestId('xml-conflito'))).textContent).toBe('Este CNPJ já é de "Agropecuaria Exemplo (cadastro antigo)" (ativo). Nada foi criado.');
    expect(m.onCriarFornecedor).not.toHaveBeenCalled();
    fireEvent.click(naLista().getByTestId('xml-usar-este'));
    await waitFor(() => expect(naLista().queryByTestId('xml-faixa-fornecedor')).toBeNull());
  });
});

describe('NOTA-JA-LANCADA-01 — o XML que parece ja\' lancado', () => {
  it('a linha diz "parece já lançada" e a nota abre na previa da nota (que oferece anexar), nao no Novo lançamento direto', async () => {
    consultas.notaJaLancada.mockImplementation(async () => ({ ok: true, valor: [{ id: 'velho' }] }));
    const onAbrirNota = vi.fn();
    const onAbrir = vi.fn();
    render(<NovoDeXmlDialog open onClose={() => {}} clienteId="cli" fazendas={FAZENDAS} fornecedores={[AGRO]} onAbrirLancamento={onAbrir} onAbrirNota={onAbrirNota} lancadas={new Set()} />);
    soltar([arquivo('a.xml', montarNFe())]);
    await waitFor(() => expect(screen.getAllByTestId('xml-linha')).toHaveLength(1));
    expect(screen.getByTestId('xml-situacao').textContent).toBe('parece já lançada');
    expect(onAbrirNota).toHaveBeenCalledTimes(1);
    expect(onAbrirNota.mock.calls[0][0].lido.origem).toBe('xml');
    const pedido = consultas.notaJaLancada.mock.calls[0][1] as { chave: string; parcelas: unknown[] };
    expect(pedido.chave).toBe(chaveDe(EMITENTE_CNPJ, '55', '12345'));
    expect(pedido.parcelas).toHaveLength(2);
  });
  /* P128a (decisao b) — a nota ja' anexada a um LANCAMENTO e' o ponto de partida: a busca dos irmaos roda e a nota abre na previa */
  it('a nota já anexada a um lançamento: "parece já lançada", a busca roda igual e abre a prévia da nota', async () => {
    consultas.notaJaRegistrada.mockImplementation(async () => ({ ok: true, valor: [{ origem: 'lancamento', documentoId: 'd1', lancamentoId: 'l1', operacaoId: null, operacaoTipo: null, numero: '12345', descricao: 'Sal mineral', data: '2026-09-30', valor: 16238 }] }));
    const onAbrirNota = vi.fn();
    const onAbrir = vi.fn();
    render(<NovoDeXmlDialog open onClose={() => {}} clienteId="cli" fazendas={FAZENDAS} fornecedores={[AGRO]} onAbrirLancamento={onAbrir} onAbrirNota={onAbrirNota} lancadas={new Set()} />);
    soltar([arquivo('a.xml', montarNFe())]);
    await waitFor(() => expect(screen.getAllByTestId('xml-linha')).toHaveLength(1));
    expect(consultas.notaJaLancada).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('xml-situacao').textContent).toBe('parece já lançada');
    expect(onAbrirNota).toHaveBeenCalledTimes(1);
    expect(onAbrir).not.toHaveBeenCalled();
  });
  it('nada achado: o XML segue para o Novo lançamento, como sempre', async () => {
    const onAbrirNota = vi.fn();
    render(<NovoDeXmlDialog open onClose={() => {}} clienteId="cli" fazendas={FAZENDAS} fornecedores={[AGRO]} onAbrirLancamento={() => {}} onAbrirNota={onAbrirNota} lancadas={new Set()} />);
    soltar([arquivo('a.xml', montarNFe())]);
    await waitFor(() => expect(screen.getAllByTestId('xml-linha')).toHaveLength(1));
    expect(screen.getByTestId('xml-situacao').textContent).not.toBe('parece já lançada');
    expect(onAbrirNota).not.toHaveBeenCalled();
  });
});

describe('ITENS-NOTA-01 — a aba "Itens da nota (N)" do Novo lançamento pela nota', () => {
  const abaItens = () => screen.queryAllByRole('tab').find((t) => /Itens da nota/.test(t.textContent ?? ''));
  it('com a nota: a aba leva o N lido do proprio arquivo; ao criar, os itens vao ao banco pela RPC da nota (a mesma chave)', async () => {
    banco.rpc.mockImplementation(async (nome: unknown) => (nome === 'fn_parcelamento_cadastrar' ? { data: 'fin-1', error: null } : { data: null, error: null }));
    const d = doXmlDe({}, [AGRO]);
    /* o jsdom nao tem `File.arrayBuffer` (o navegador tem): o mesmo jeito do `arquivo()` da tela A */
    const bytes = utf8(montarNFe({}));
    Object.defineProperty(d.arquivo, 'arrayBuffer', { value: async () => bytes });
    const m = montarModal({ prefill: comConta(d) });
    await waitFor(() => expect(abaItens()?.textContent).toMatch(/^Itens da nota \(\d+\)$/));
    fireEvent.click(botaoSalvar());
    await waitFor(() => expect(m.onLancamentoCriado).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(banco.rpc.mock.calls.some((c) => c[0] === 'fn_nota_fiscal_gravar')).toBe(true));
    const args = banco.rpc.mock.calls.find((c) => c[0] === 'fn_nota_fiscal_gravar')?.[1] as { p_cliente: string; p_nota: { chave_acesso: string; origem: string }; p_simular: boolean };
    expect(args).toMatchObject({ p_cliente: 'cli', p_simular: false, p_nota: { chave_acesso: d.proposta.documento.chaveAcesso, origem: 'xml' } });
  });
  it('sem nota: a aba nao existe', async () => {
    montarModal({});
    await waitFor(() => expect(botaoSalvar()).toBeTruthy());
    expect(abaItens()).toBeUndefined();
  });
});

describe('sem XML, o modal e o de sempre', () => {
  it('nenhuma peca do XML e montada no Novo lançamento comum', async () => {
    montarModal({});
    await waitFor(() => expect(botaoSalvar()).toBeTruthy());
    for (const t of ['pilula-do-xml', 'xml-faixas', 'xml-faixa-fornecedor', 'xml-aviso', 'origem-xml-tipo', 'origem-xml-valor', 'recado-de-parcelas']) expect(screen.queryByTestId(t)).toBeNull();
    expect(document.body.innerHTML).not.toContain('border-amber-300 bg-amber-50 dark:bg-amber-950/30');
    expect(screen.getByText('Fornecedor *')).toBeTruthy();
  });
});

describe('NOTA-FORNECEDOR-DUPLICA-01 — a linha reaberta rele^ o fornecedor com a lista de agora', () => {
  it('lida sem cadastro; o cadastro com o CNPJ nasceu depois: ao abrir, ele e\' o proposto (e a NF pendente leva o emitente)', () => {
    const lida = doXmlDe({}, [], { ultima: null });
    expect(lida.resolucao.achadoPor).toBeNull();
    const agora = comFornecedoresDeAgora(lida, [AGRO]);
    expect([agora.resolucao.achadoPor, agora.proposta.favorecidoId, agora.proposta.documento.emitenteId]).toEqual(['documento', 'agro', 'agro']);
    expect(comFornecedoresDeAgora(agora, [AGRO])).toBe(agora);
  });
});

/* ═══ NOTA-CONTAS-NA-CRIACAO-01 A (P77) — a aba "Contas" dos Itens da nota no NOVO lancamento: a divisao fica PENDENTE na tela e o Salvar a
   grava junto com a criacao; recusada, nada fica valendo pela metade. O plano sintetico ganha uma segunda conta. ═══ */
describe('A — dividir pelos itens no NOVO lançamento', () => {
  const CLASSIF2: ClassificacaoItem[] = [...CLASSIF,
    { id: 'pl-san', subcentro: 'Sanidade Sintetica', centro_custo: 'Sanidade', grupo_custo: 'Sanidade', macro_custo: 'Custeio Produtivo', tipo_operacao: '2-Saídas', escopo_negocio: 'pecuaria' }];
  const SETE_A: [string, string, string][] = [['001', '2026-05-23', '33000.00'], ['002', '2026-06-19', '12833.34'], ['003', '2026-07-17', '12833.34'],
    ['004', '2026-08-14', '12833.33'], ['005', '2026-09-11', '12833.33'], ['006', '2026-10-09', '12833.33'], ['007', '2026-11-06', '12833.33']];
  /* a aba Itens nasce depois que o arquivo da nota e' lido: espera por ela */
  const aba = async (re: RegExp) => {
    const t = await waitFor(() => { const x = screen.getAllByRole('tab').find((y) => re.test(y.textContent ?? '')); if (!x) throw new Error(`sem a aba ${re}`); return x; });
    fireEvent.mouseDown(t); fireEvent.click(t);
  };
  const chamadas = (nome: string) => banco.rpc.mock.calls.filter((c) => c[0] === nome);
  /** os argumentos da 1a chamada da RPC, lidos sem cast */
  const argsDe = (nome: string): Record<string, unknown> => { const a: unknown = chamadas(nome)[0]?.[1]; return a && typeof a === 'object' ? Object.fromEntries(Object.entries(a)) : {}; };
  /* o jsdom nao le^ o `File` (sem `arrayBuffer`): o arquivo da nota devolve os MESMOS bytes, e os itens saem do leitor de verdade */
  const notaComItens = (o: OpcoesNota) => {
    const d = doXmlDe(o, [AGRO]);
    const bytes = utf8(montarNFe(o));
    Object.defineProperty(d.arquivo, 'arrayBuffer', { value: async () => bytes });
    return d;
  };
  /** Itens da nota → Contas; o item 1 vai para "Sanidade Sintetica" (os outros ficam na conta do lancamento); "Dividir em 2 contas ao salvar" */
  const dividirOItem1 = async () => {
    await aba(/Itens da nota/);
    fireEvent.click(await screen.findByRole('button', { name: 'Contas' }));
    fireEvent.click(within(await screen.findByTestId('conta-do-item-1')).getByRole('combobox'));
    fireEvent.click(await screen.findByText('Sanidade Sintetica'));
    const botao = screen.getByTestId('contas-dividir');
    expect(botao.textContent).toBe('Dividir em 2 contas ao salvar');
    fireEvent.click(botao);
  };
  const bancoQueAceita = (recusa: Record<string, string> = {}) => banco.rpc.mockImplementation(async (nome: unknown) => (
    typeof nome === 'string' && recusa[nome] ? { data: null, error: { message: recusa[nome] } }
      : nome === 'fin_documento_registrar' ? { data: { documento_id: 'doc-1' }, error: null }
        : nome === 'fn_parcelamento_cadastrar_dividido' || nome === 'fn_parcelamento_cadastrar' ? { data: 'fin-1', error: null }
          : { data: null, error: null }));

  it('a vista: pendente na tela (as partes na Geral, nada no banco); o Salvar cria, guarda os itens, anexa a nota e SO\' ENTAO divide', async () => {
    bancoQueAceita();
    const m = montarModal({ prefill: { ...comConta(notaComItens({ duplicatas: null })), data_vencimento: '2026-10-30' }, classificacoes: CLASSIF2 });
    await screen.findByDisplayValue('16.238,00');
    await dividirOItem1();
    expect(chamadas('fn_lancamento_dividir_pelos_itens')).toHaveLength(0);
    await aba(/Geral/);
    const bloco = await screen.findByTestId('bloco-classificacao');
    expect(bloco.textContent).toContain('dividida em 2 contas ao salvar');
    expect(within(bloco).getAllByTestId('parte-linha')).toHaveLength(2);
    expect(within(bloco).getByTestId('partes-total').textContent).toContain('16.238,00');
    fireEvent.click(botaoSalvar());
    await waitFor(() => expect(m.onClose).toHaveBeenCalled());
    expect(m.onSave).toHaveBeenCalledTimes(1);
    const ordem = banco.rpc.mock.calls.map((c) => c[0]).filter((x) => ['fn_nota_fiscal_gravar', 'fin_documento_registrar', 'fn_lancamento_dividir_pelos_itens'].includes(String(x)));
    expect(ordem).toEqual(['fn_nota_fiscal_gravar', 'fin_documento_registrar', 'fn_lancamento_dividir_pelos_itens']);
    const pedido = argsDe('fn_lancamento_dividir_pelos_itens');
    expect(pedido.p_lancamento_id).toBe('lanc-novo');
    expect(pedido.p_simular).toBe(false);
    expect(pedido.p_motivo).toBe('dividido pelos itens da nota ao criar o lançamento');
    expect(pedido.p_mapa).toEqual(['pl-san', 'pl-nut', 'pl-nut', 'pl-nut', 'pl-nut', 'pl-nut'].map((plano_conta_id, k) => ({ n_item: k + 1, plano_conta_id })));
    expect(chamadas('fn_cancelar_lancamento_auditoria')).toHaveLength(0);
    expect(m.onLancamentoCriado).toHaveBeenCalledTimes(1);
  });

  /* SUGESTAO-ITENS-BUG-01 (Gabriel 27/11 13:36, NF 54.388 quirela) — UMA conta tem UM dono: a sugestão era "Cantina" para todos os itens; o
     operador troca a conta da GERAL para "Nutrição" → na aba Itens › Contas todos os itens passam a "Nutrição" na hora (a sugestão vira só
     texto), "Usar divisão" some; o Salvar não divide e grava a correção como regra dos itens (cliente + fornecedor + produto → Nutrição) */
  it('BUG-01: trocar a conta da Geral leva TODOS os itens junto (sem divisão) e o Salvar aprende a correção', async () => {
    bancoQueAceita();
    consultas.cadastroParaComparar.mockResolvedValue(cadastroIgualANota(doXmlDe({ duplicatas: null }, [AGRO])));
    const PLANO: ClassificacaoItem[] = [
      { id: 'pl-cant', subcentro: 'Alimentação e Cantina Pecuária', centro_custo: 'Administração', grupo_custo: 'Administração', macro_custo: 'Custeio Produção', tipo_operacao: '2-Saídas', escopo_negocio: 'pecuaria' },
      { id: 'pl-nutri', subcentro: 'Nutrição Rebanho', centro_custo: 'Nutrição', grupo_custo: 'Nutrição', macro_custo: 'Custeio Produção', tipo_operacao: '2-Saídas', escopo_negocio: 'pecuaria' }];
    const d = notaComItens({ duplicatas: null });
    const item = (n: number): ItemSugerido => ({ itemId: null, nItem: n, planoContaId: 'pl-cant', subcentro: 'Alimentação e Cantina Pecuária', fonte: 'familia',
      confianca: 'baixa', porque: '', origem: 'família alimento', pergunta: null });
    d.proposta = { ...d.proposta, classificacao: { plano_conta_id: 'pl-cant', subcentro: 'Alimentação e Cantina Pecuária', macro_custo: null, grupo_custo: null, centro_custo: null, escopo_negocio: null, data: '2026-11-26' },
      origens: { ...d.proposta.origens, subcentro: 'pelos itens' },
      sugestaoDosItens: { itens: [1, 2, 3, 4, 5, 6].map(item), varias: false, porque: '', frase: 'Classificação sugerida pelos itens (6): Alimentação e Cantina Pecuária' } };
    const m = montarModal({ prefill: { ...comConta(d), data_vencimento: '2026-10-30' }, classificacoes: PLANO });
    await screen.findByDisplayValue('16.238,00');
    const bloco = await screen.findByTestId('bloco-classificacao');
    await waitFor(() => expect(bloco.textContent).toContain('Alimentação e Cantina Pecuária'));
    /* o operador troca a conta da Geral */
    const gatilho = within(bloco).getAllByRole('combobox').find((c) => (c.textContent ?? '').includes('Alimentação e Cantina Pecuária'));
    if (!gatilho) throw new Error('sem o seletor do subcentro');
    fireEvent.click(gatilho);
    fireEvent.click((await screen.findAllByText('Nutrição Rebanho')).slice(-1)[0]);
    await waitFor(() => expect(bloco.textContent).toContain('Nutrição Rebanho'));
    await aba(/Itens da nota/);
    fireEvent.click(await screen.findByRole('button', { name: 'Contas' }));
    expect((await screen.findByTestId('contas-frase')).textContent).toBe('6 itens em 1 conta');
    expect(screen.getByTestId('contas-total-linha').textContent).toContain('Nutrição Rebanho');
    fireEvent.click(screen.getByTestId('classificar-itens'));
    const modal = await screen.findByTestId('classificar-itens-modal');
    expect(within(modal).getByTestId('contas-frase').textContent).toBe('Todos os itens estão na mesma conta: não há o que dividir.');
    expect(within(within(modal).getByTestId('conta-do-item-1')).getByRole('combobox').textContent).toContain('Nutrição Rebanho');
    expect(within(modal).getByTestId('origem-do-item-1').textContent).toBe('a do lançamento (sugestão: Alimentação e Cantina Pecuária)');
    expect(within(modal).getByTestId('contas-dividir').className).toContain('invisible');
    fireEvent.click(within(modal).getByTestId('contas-cancelar'));
    await aba(/Geral/);
    fireEvent.click(botaoSalvar());
    await waitFor(() => expect(m.onClose).toHaveBeenCalled());
    expect(chamadas('fn_lancamento_dividir_pelos_itens')).toHaveLength(0);
    expect(consultas.lembrarContasDosItens).toHaveBeenCalledWith('cli', d.proposta.documento.chaveAcesso,
      new Map([1, 2, 3, 4, 5, 6].map((n) => [n, 'pl-nutri'])), 'Escolhido no lançamento da NF 000.012.345');
  });

  /* NOTA-ITENS-SUGESTAO — caso NJ (Gabriel 12:18, NF 1.119): a conta sugerida chega só com o id e o subcentro; Atividade, Macro/Grupo/Centro e
     "Compõe DRE" vêm do plano, como na escolha manual — com o plano já carregado E com o plano chegando DEPOIS de abrir (o app) */
  it('a conta sugerida herda atividade, macro/grupo/centro e Compõe DRE do plano (plano já carregado e plano que chega depois)', async () => {
    const PLANO: ClassificacaoItem[] = [{ id: 'pl-maq', subcentro: 'Manutenção Máquinas Pecuária', centro_custo: 'Máquinas', grupo_custo: 'Máquinas', macro_custo: 'Custeio Produção',
      tipo_operacao: '2-Saídas', escopo_negocio: 'pecuaria', compoe_dre: true }];
    const d = notaComItens({ duplicatas: null });
    d.proposta = { ...d.proposta, classificacao: { plano_conta_id: 'pl-maq', subcentro: 'Manutenção Máquinas Pecuária', macro_custo: null, grupo_custo: null, centro_custo: null, escopo_negocio: null, data: '2026-09-30' },
      origens: { ...d.proposta.origens, subcentro: 'último deste fornecedor' },
      sugestaoDosItens: { itens: [], varias: false, porque: '', frase: 'Classificação sugerida: Manutenção Máquinas Pecuária · último deste fornecedor (28/09/26) · nenhum item conhecido' } };
    const prefill = { ...comConta(d), data_vencimento: '2026-10-30' };
    const confere = async () => {
      const bloco = await screen.findByTestId('bloco-classificacao');
      await waitFor(() => expect(bloco.textContent).toContain('Centro: Máquinas'));
      expect(bloco.textContent).toContain('Macro: Custeio Produção');
      expect(within(bloco).getByRole('button', { name: 'Pecuária' }).className).toMatch(/bg-primary|bg-\[#1d3a5d\]|navy/);
      expect(bloco.textContent).toMatch(/Compõe DRE:\s*✔ Sim/);
    };
    const um = montarModal({ prefill, classificacoes: PLANO });
    await screen.findByDisplayValue('16.238,00');
    await confere();
    um.unmount();
    /* o plano chega depois (o hook carrega) */
    const dois = montarModal({ prefill, classificacoes: [] });
    await screen.findByDisplayValue('16.238,00');
    dois.rerender(<QueryClientProvider client={new QueryClient()}><MemoryRouter>
      <LancamentoV2Dialog open onClose={dois.onClose} onSave={dois.onSave} lancamento={null} documentosAntesDeSalvar onLancamentoCriado={dois.onLancamentoCriado}
        fazendas={FAZENDAS} contas={CONTAS} classificacoes={PLANO} fornecedores={[AGRO]} safras={[]} onCriarFornecedor={dois.onCriarFornecedor} prefill={prefill} />
    </MemoryRouter></QueryClientProvider>);
    await confere();
  });

  /* NOTA-ITENS-SUGESTAO (Gabriel 27/11, mock aprovado 10:47) — a sugestão da escada única na proposta: o aviso pequeno na faixa, "ver por item"
     abre Itens › Contas com a pergunta obra × manutenção; respondida, "Usar divisão" e o Salvar dividem; a escolha vira regra do item (Q3) */
  it('NOTA-ITENS-SUGESTAO + ITENS-02: aviso "N itens em X classificações · ver por item" → resumo → Classificar itens (atalho) → Usar divisão → Salvar divide e lembra a escolha', async () => {
    bancoQueAceita();
    const CLASSIF3: ClassificacaoItem[] = [...CLASSIF,
      { id: 'pl-man', subcentro: 'Manutenção de Instalações Pecuária', centro_custo: 'Manutenção', grupo_custo: 'Manutenção', macro_custo: 'Custeio Produtivo', tipo_operacao: '2-Saídas', escopo_negocio: 'pecuaria' },
      { id: 'pl-inv', subcentro: 'Investimento em Instalações Pecuária', centro_custo: 'Infraestrutura', grupo_custo: 'Investimentos', macro_custo: 'Investimento na Fazenda', tipo_operacao: '2-Saídas', escopo_negocio: 'pecuaria' }];
    const d = notaComItens({ duplicatas: null });
    const item = (n: number): ItemSugerido => n === 1
      ? { itemId: null, nItem: 1, planoContaId: null, subcentro: null, fonte: 'familia_pergunta', confianca: null, porque: 'Material de construção', origem: 'construção · obra ou manutenção?',
          pergunta: { manutencao: { planoContaId: 'pl-man', subcentro: 'Manutenção de Instalações Pecuária' }, obra: { planoContaId: 'pl-inv', subcentro: 'Investimento em Instalações Pecuária' } } }
      : { itemId: null, nItem: n, planoContaId: 'pl-nut', subcentro: 'Nutrição Engorda', fonte: 'mesmo_produto', confianca: 'alta', porque: '', origem: 'mesmo produto em 14/08', pergunta: null };
    d.proposta = { ...d.proposta, classificacao: { ...ULTIMA, macro_custo: null, grupo_custo: null, centro_custo: null, escopo_negocio: null }, origens: { ...d.proposta.origens, subcentro: 'pelos itens' },
      sugestaoDosItens: { itens: [1, 2, 3, 4, 5, 6].map(item), varias: true, porque: 'cada item', frase: 'A nota tem 6 itens em 1 classificação (1 a decidir: obra ou manutenção)' } };
    const m = montarModal({ prefill: { ...comConta(d), data_vencimento: '2026-10-30' }, classificacoes: CLASSIF3 });
    await screen.findByDisplayValue('16.238,00');
    /* a conta chegou só com o id: o resto da linha do plano vem do plano carregado */
    await waitFor(() => expect(combo('Nutrição Engorda')).toBe(true));
    const faixa = await waitFor(() => naLista().getByTestId('origem-xml-subcentro'));
    expect(faixa.textContent).toBe('A nota tem 6 itens em 1 classificação (1 a decidir: obra ou manutenção)ver por item');
    await waitFor(() => expect(screen.getAllByRole('tab').some((t) => /Itens da nota/.test(t.textContent ?? ''))).toBe(true));
    fireEvent.click(naLista().getByTestId('ver-por-item'));
    /* SUGESTAO-ITENS-02 — a aba mostra o resumo; a classificação mora no modal "Classificar itens" */
    expect((await screen.findByTestId('contas-frase')).textContent).toBe('6 itens em 1 conta · 1 sem conta');
    fireEvent.click(screen.getByTestId('classificar-itens'));
    const modal = await screen.findByTestId('classificar-itens-modal');
    expect(within(modal).getByTestId('origem-do-item-2').textContent).toBe('mesmo produto em 14/08');
    fireEvent.click(within(modal).getByTestId('pergunta-1-manutencao'));
    const usar = within(modal).getByTestId('contas-dividir');
    expect(usar.textContent).toBe('Usar divisão (2 contas)');
    fireEvent.click(usar);
    await aba(/Geral/);
    fireEvent.click(botaoSalvar());
    await waitFor(() => expect(m.onClose).toHaveBeenCalled());
    const mapa = argsDe('fn_lancamento_dividir_pelos_itens').p_mapa;
    expect(Array.isArray(mapa) ? [...mapa].sort((x, y) => Number(Reflect.get(x, 'n_item')) - Number(Reflect.get(y, 'n_item'))) : mapa).toEqual(['pl-man', 'pl-nut', 'pl-nut', 'pl-nut', 'pl-nut', 'pl-nut'].map((plano_conta_id, k) => ({ n_item: k + 1, plano_conta_id })));
    expect(consultas.lembrarContasDosItens).toHaveBeenCalledWith('cli', d.proposta.documento.chaveAcesso, new Map([[1, 'pl-man']]), 'Escolhido no lançamento da NF 000.012.345');
  });

  it('a vista, a divisao RECUSADA: o recem-criado e\' cancelado, a frase fica ao lado do botao e o modal continua aberto', async () => {
    bancoQueAceita({ fn_lancamento_dividir_pelos_itens: 'Outubro de 2026 está fechado no Financeiro.' });
    const m = montarModal({ prefill: { ...comConta(notaComItens({ duplicatas: null })), data_vencimento: '2026-10-30' }, classificacoes: CLASSIF2 });
    await screen.findByDisplayValue('16.238,00');
    await dividirOItem1();
    await aba(/Geral/);
    fireEvent.click(botaoSalvar());
    await waitFor(() => expect(chamadas('fn_cancelar_lancamento_auditoria')).toHaveLength(1));
    expect(argsDe('fn_cancelar_lancamento_auditoria').p_lancamento_id).toBe('lanc-novo');
    await waitFor(() => expect(screen.getByTestId('erro-antes-de-salvar').textContent).toBe(
      'Nada ficou valendo: a divisão não foi gravada (Outubro de 2026 está fechado no Financeiro.) e o lançamento recém-criado foi cancelado. Corrija e salve de novo.'));
    expect(m.onClose).not.toHaveBeenCalled();
    expect(m.onLancamentoCriado).not.toHaveBeenCalled();
  });

  it('parcelado: a divisao vai NA MESMA chamada do cadastro (os percentuais dos itens, soma 100); a de sempre nao e\' chamada', async () => {
    bancoQueAceita();
    const m = montarModal({ prefill: comConta(notaComItens({ duplicatas: SETE_A })), classificacoes: CLASSIF2 });
    await screen.findByDisplayValue('110.000,00');
    await dividirOItem1();
    await aba(/Geral/);
    await waitFor(() => expect(botaoSalvar().textContent).toBe('Criar 7 Parcelas'));
    fireEvent.click(botaoSalvar());
    await waitFor(() => expect(chamadas('fn_parcelamento_cadastrar_dividido')).toHaveLength(1));
    expect(chamadas('fn_parcelamento_cadastrar')).toHaveLength(0);
    const { p_partes, p_motivo, p_payload } = argsDe('fn_parcelamento_cadastrar_dividido');
    const partes: unknown[] = Array.isArray(p_partes) ? p_partes : [];
    expect(partes.map((x) => (x && typeof x === 'object' ? Reflect.get(x, 'plano_conta_id') : null))).toEqual(['pl-san', 'pl-nut']);
    expect(Math.round(partes.reduce<number>((s, x) => s + (x && typeof x === 'object' ? Number(Reflect.get(x, 'percentual')) : 0), 0) * 1e6) / 1e6).toBe(100);
    expect(p_motivo).toBe('dividido pelos itens da nota ao criar o lançamento');
    expect(p_payload).toMatchObject({ total_parcelas: 7, valor_total: 110000 });
    await waitFor(() => expect(m.onLancamentoCriado).toHaveBeenCalledTimes(1));
  });

  it('parcelado RECUSADO: "Nada foi criado" ao lado do botao (o banco desfez o cadastro inteiro); nenhum cadastro sem divisao', async () => {
    bancoQueAceita({ fn_parcelamento_cadastrar_dividido: 'A conta "Sanidade Sintetica" é de 1-Entradas e o lançamento é de 2-Saídas.' });
    const m = montarModal({ prefill: comConta(notaComItens({ duplicatas: SETE_A })), classificacoes: CLASSIF2 });
    await screen.findByDisplayValue('110.000,00');
    await dividirOItem1();
    await aba(/Geral/);
    await waitFor(() => expect(botaoSalvar().textContent).toBe('Criar 7 Parcelas'));
    fireEvent.click(botaoSalvar());
    await waitFor(() => expect(screen.getByTestId('erro-antes-de-salvar').textContent).toContain('Nada foi criado: A conta "Sanidade Sintetica" é de 1-Entradas'));
    expect(chamadas('fn_parcelamento_cadastrar')).toHaveLength(0);
    expect(m.onClose).not.toHaveBeenCalled();
  });

  it('a maior parte numa conta de OUTRA atividade: a safra da atividade de antes sai (o campo esta\' oculto; o Salvar a recusaria)', async () => {
    bancoQueAceita();
    const LAV: ClassificacaoItem = { id: 'pl-lav', subcentro: 'Insumos Lavoura Sintetica', centro_custo: 'Insumos', grupo_custo: 'Custeio Lavoura', macro_custo: 'Custeio Produtivo', tipo_operacao: '2-Saídas', escopo_negocio: 'agricultura' };
    const SAFRA_PEC: Safra = { id: 's-pec', nome: 'Safra 26/27 Pecuária', ativa: true, codigo: '26/27-PEC', escopo_negocio: 'pecuaria' };
    const m = montarModal({ prefill: { ...comConta(notaComItens({ duplicatas: null })), data_vencimento: '2026-10-30', safra_id: 's-pec' }, classificacoes: [...CLASSIF2, LAV],
      safras: [SAFRA_PEC] });
    await screen.findByDisplayValue('16.238,00');
    await aba(/Itens da nota/);
    fireEvent.click(await screen.findByRole('button', { name: 'Contas' }));
    fireEvent.click(within(await screen.findByTestId('conta-do-item-1')).getByRole('combobox'));
    fireEvent.click(within(screen.getByTestId('conta-barra-atividade')).getByText('Lavoura'));
    fireEvent.click(await screen.findByText('Insumos Lavoura Sintetica'));
    fireEvent.click(screen.getByTestId('contas-dividir'));
    await aba(/Geral/);
    fireEvent.click(botaoSalvar());
    await waitFor(() => expect(m.onSave).toHaveBeenCalledTimes(1));
    expect(m.onSave.mock.calls[0][0]).toMatchObject({ plano_conta_id: 'pl-lav', safra_id: null });
  });
  it('"Voltar para 1 conta" desfaz a pendente na tela; quem nao divide salva como sempre (nenhuma RPC de divisao)', async () => {
    bancoQueAceita();
    const m = montarModal({ prefill: { ...comConta(notaComItens({ duplicatas: null })), data_vencimento: '2026-10-30' }, classificacoes: CLASSIF2 });
    await screen.findByDisplayValue('16.238,00');
    await dividirOItem1();
    await aba(/Geral/);
    fireEvent.click(await screen.findByTestId('divisao-na-criacao-voltar'));
    expect(screen.queryByTestId('partes-da-classificacao')).toBeNull();
    fireEvent.click(botaoSalvar());
    await waitFor(() => expect(m.onClose).toHaveBeenCalled());
    expect(chamadas('fn_lancamento_dividir_pelos_itens')).toHaveLength(0);
    expect(chamadas('fn_cancelar_lancamento_auditoria')).toHaveLength(0);
  });
});

/** P101 — abaixo de 1000px a lista não passava da janela só porque perdia a coluna CNPJ (155px a mais a 750): o CNPJ vai no `title` do Emitente. */
describe('P101 — "Novo a partir da nota" numa janela estreita', () => {
  const largura = window.innerWidth;
  const janela = (w: number) => Object.defineProperty(window, 'innerWidth', { value: w, configurable: true, writable: true });
  afterEach(() => { janela(largura); });
  it('abaixo de 1000px: sem a coluna CNPJ, o CNPJ no title do Emitente; a partir de 1000px, a coluna de sempre', async () => {
    janela(800);
    const { unmount } = montarLista();
    soltar([arquivo('a.xml', montarNFe())]);
    await waitFor(() => expect(screen.getAllByTestId('xml-linha')).toHaveLength(1));
    const titulos = () => within(screen.getByTestId('xml-tabela')).getAllByRole('columnheader').map((h) => h.textContent);
    expect(titulos()).not.toContain('CNPJ');
    expect(screen.getAllByTestId('xml-linha')[0].querySelector(`td[title*="${documentoFormatado(EMITENTE_CNPJ)}"]`)).not.toBeNull();
    unmount();
    janela(1200);
    montarLista();
    soltar([arquivo('a.xml', montarNFe())]);
    await waitFor(() => expect(screen.getAllByTestId('xml-linha')).toHaveLength(1));
    expect(titulos()).toContain('CNPJ');
  });
});

/* ═══ NOTA-NOVA-MODAL-REAL D2 (Gabriel 30/10) ══════════════════════════════════════════════════════════════════════
   A nota paga no CARTÃO EM N× nasce no Novo lançamento de sempre, antes de a tela intermediária sair: Parcelada + N× na aba Pagamento,
   a conta origem é o cartão e cada parcela cai na fatura certa (o dia mais frequente do cartão, no mês seguinte à emissão). O caso M2
   (cartão 10×), SINTÉTICO. */
describe('NOTA-NOVA-MODAL-REAL D2 — o cartão em N× no Novo lançamento (o caso M2, sintético)', () => {
  const ELO: ContaBancariaV2 = { id: 'elo', nome_conta: 'Cartão Elo', banco: 'BB', fazenda_id: 'f-pur', tipo_conta: 'cartao', codigo_conta: null, nome_exibicao: 'Cartão Elo', agencia: null, numero_conta: null, conta_digito: null };
  it('nota sem duplicata no cartão Elo em 10×: a 1ª fatura sugerida (dia 10, mês seguinte à emissão); o Salvar manda as 10 ao writer de sempre, na conta do cartão', async () => {
    Element.prototype.hasPointerCapture = () => false;
    Element.prototype.releasePointerCapture = () => {};
    banco.rpc.mockImplementation(async (nome: unknown) => (nome === 'fn_parcelamento_cadastrar' ? { data: 'fin-1', error: null } : { data: null, error: null }));
    const m = montarModal({ contas: [...CONTAS, ELO], prefill: { ...prefillDaNota(doXmlDe({ duplicatas: null }, [AGRO])), conta_bancaria_id: 'elo', descricao: DESCRICAO_DO_OPERADOR } });
    await screen.findByDisplayValue('16.238,00');
    const aba = screen.getAllByRole('tab').find((t) => /Pagamento/.test(t.textContent ?? ''))!;
    fireEvent.mouseDown(aba); fireEvent.click(aba);
    const modalidade = screen.getAllByRole('combobox').find((c) => (c.textContent ?? '').includes('À vista'))!;
    modalidade.focus(); fireEvent.keyDown(modalidade, { key: 'ArrowDown' });
    fireEvent.click(await screen.findByRole('option', { name: 'Parcelada' }));
    const n = await screen.findByRole('spinbutton');
    fireEvent.change(n, { target: { value: '10' } }); fireEvent.blur(n);
    await waitFor(() => expect(screen.getAllByTestId('linha-da-parcela')).toHaveLength(10));
    expect(cartaoNoBanco.diasDoCartao).toHaveBeenCalledWith('elo');
    expect(screen.getAllByTestId('cel-vencimento').map((c) => c.textContent)).toEqual(
      ['10/10/2026', '10/11/2026', '10/12/2026', '10/01/2027', '10/02/2027', '10/03/2027', '10/04/2027', '10/05/2027', '10/06/2027', '10/07/2027']);
    expect(screen.getByTestId('recado-de-parcelas').textContent).toBe('1ª fatura · sugerido (Elo, dia 10) · = valor da nota');
    fireEvent.click(botaoSalvar());
    await waitFor(() => expect(banco.rpc.mock.calls.some((c) => c[0] === 'fn_parcelamento_cadastrar')).toBe(true));
    const payload = (banco.rpc.mock.calls.find((c) => c[0] === 'fn_parcelamento_cadastrar')?.[1] as { p_payload: Record<string, unknown> }).p_payload;
    expect(payload).toMatchObject({ valor_total: 16238, total_parcelas: 10, data_primeira_parcela: '2026-10-10', conta_bancaria_id: 'elo', descricao: DESCRICAO_DO_OPERADOR });
    await waitFor(() => expect(m.onLancamentoCriado).toHaveBeenCalledTimes(1));
  });
  it('VENC-ESTIMADO-FATURA-01 (caso Sendas, D1): nota sem duplicata à vista no cartão — o vencimento da fatura entra sozinho com "pela fatura · estimado" e o Criar grava vencimento_origem "estimado", programado', async () => {
    Element.prototype.hasPointerCapture = () => false;
    banco.rpc.mockImplementation(async (nome: unknown) => (nome === 'fin_documento_registrar' ? { data: { documento_id: 'doc-1' }, error: null } : { data: null, error: null }));
    const m = montarModal({ contas: [...CONTAS, ELO], prefill: { ...prefillDaNota(doXmlDe({ duplicatas: null }, [AGRO])), conta_bancaria_id: 'elo', descricao: DESCRICAO_DO_OPERADOR } });
    await screen.findByDisplayValue('16.238,00');
    const rot = await screen.findByTestId('vencimento-da-fatura');
    expect(rot.textContent).toBe('Venc. * · estimado ⓘ');
    fireEvent.click(botaoSalvar());
    await waitFor(() => expect(m.onSave).toHaveBeenCalledTimes(1));
    expect(m.onSave.mock.calls[0][0]).toMatchObject({ conta_bancaria_id: 'elo', data_vencimento: '2026-10-10', status_transacao: 'programado', vencimento_origem: 'estimado' });
    /* a conta veio do formulário (não da sugestão): a origem da conta não vai — o gatilho decide */
    expect('conta_origem' in m.onSave.mock.calls[0][0]).toBe(false);
  });
  it('conta que NÃO é cartão: nada é sugerido (o 1º vencimento é do operador)', async () => {
    Element.prototype.hasPointerCapture = () => false;
    cartaoNoBanco.diasDoCartao.mockClear();
    montarModal({ prefill: { ...prefillDaNota(doXmlDe({ duplicatas: null }, [AGRO])), conta_bancaria_id: 'bb', descricao: DESCRICAO_DO_OPERADOR } });
    await screen.findByDisplayValue('16.238,00');
    const aba = screen.getAllByRole('tab').find((t) => /Pagamento/.test(t.textContent ?? ''))!;
    fireEvent.mouseDown(aba); fireEvent.click(aba);
    const modalidade = screen.getAllByRole('combobox').find((c) => (c.textContent ?? '').includes('À vista'))!;
    modalidade.focus(); fireEvent.keyDown(modalidade, { key: 'ArrowDown' });
    fireEvent.click(await screen.findByRole('option', { name: 'Parcelada' }));
    await screen.findByRole('spinbutton');
    expect(cartaoNoBanco.diasDoCartao).not.toHaveBeenCalled();
    expect(screen.getByTestId('recado-de-parcelas').textContent).not.toContain('fatura');
  });
});

/* NOTA-NOVA-MODAL-REAL — o Novo lançamento pela nota do PDF (e pela chave digitada) diz de onde veio, sem inventar */
describe('NOTA-NOVA-MODAL-REAL — a origem no Novo lançamento: "do PDF"; o que a nota não trouxe nunca é "da nota"', () => {
  const comoPdf = (d: DoXml): DoXml => ({ ...d, arquivo: new File(['%PDF-1.4 x'], '000.012.345.pdf', { type: 'application/pdf' }) });
  it('a nota do PDF: a pílula e as origens dizem "do PDF" (nunca "do XML")', async () => {
    montarModal({ prefill: prefillDaNota(comoPdf(doXmlDe({}, [AGRO]))) });
    await screen.findByDisplayValue('16.238,00');
    expect(screen.getByTestId('pilula-do-xml').textContent).toBe('do PDF · NF 000.012.345');
    expect(screen.getByTestId('origem-xml-tipo').textContent).toBe('Saída · do PDF');
    expect(screen.getByTestId('origem-xml-valor').textContent).toBe('do PDF');
  });
  it('só a chave (sem emissão nem valor): o 0,00 e a competência vazia NÃO ficam em âmbar "da nota" — são do operador', async () => {
    const d = comoPdf(doXmlDe({}, [AGRO]));
    montarModal({ prefill: prefillDaNota({ ...d, proposta: { ...d.proposta, valorCent: 0, competencia: '' } }) });
    await screen.findByTestId('pilula-do-xml');
    expect(screen.queryByTestId('origem-xml-valor')).toBeNull();
    expect(screen.queryByTestId('origem-xml-competencia')).toBeNull();
    expect(screen.getByTestId('origem-xml-tipo').textContent).toBe('Saída · do PDF');
  });
});

/* NOTA-RECEITA-DANFE-ANEXO-01 (Gabriel 19/11 07:35) — a nota só em XML ganha o DANFE em PDF como 2º documento da MESMA NF */
describe('NOTA-RECEITA-DANFE-ANEXO-01 — o DANFE da nota', () => {
  type Gerado = { ok: true; pdf: File } | { ok: false; frase: string };
  const PDF = new File(['%PDF-1.4 danfe'], 'NFe-12345-DANFE.pdf', { type: 'application/pdf' });
  it('o XML gera o PDF: o mesmo payload da NF (nome com "(DANFE)") e o arquivo .pdf; quem gera recebe o XML', async () => {
    const d = doXmlDe({}, [AGRO]);
    const gerar = vi.fn(async (): Promise<Gerado> => ({ ok: true, pdf: PDF }));
    const r = await danfeDaNota(d, 'agro', gerar);
    expect(gerar).toHaveBeenCalledWith(d.arquivo);
    expect(r.aviso).toBeNull();
    const xml = pendenteDaNota(d, 'agro');
    expect(r.pendente?.payload).toEqual({ ...xml.payload, nome: 'nf 000.012.345 (DANFE)' });
    expect([r.pendente?.arquivo?.name, r.pendente?.arquivo?.type, r.pendente?.parcela]).toEqual(['NFe-12345-DANFE.pdf', 'application/pdf', null]);
  });
  it('a nota lida do PDF não gera nada; a geração que falha deixa só o XML e diz o aviso', async () => {
    const d = doXmlDe({}, [AGRO]);
    const gerar = vi.fn(async (): Promise<Gerado> => ({ ok: true, pdf: PDF }));
    expect(await danfeDaNota({ ...d, arquivo: new File(['%PDF'], 'nota.pdf', { type: 'application/pdf' }) }, 'agro', gerar)).toEqual({ pendente: null, aviso: null });
    expect(gerar).not.toHaveBeenCalled();
    const r = await danfeDaNota(d, 'agro', async (): Promise<Gerado> => ({ ok: false, frase: 'Não consegui gerar o PDF do DANFE.' }));
    expect(r).toEqual({ pendente: null, aviso: 'O DANFE em PDF não foi gerado (Não consegui gerar o PDF do DANFE.); a nota segue com o XML.' });
  });
});

describe('NOTA-TIPO-ABATE-01 — a NF de entrada do frigorífico com o titular no destinatário é a VENDA do titular', () => {
  const vendaDoFrigorifico = () => arquivo('venda.xml', montarNFe().replace(/<tpNF>1<\/tpNF>/, '<tpNF>0</tpNF>'));
  it('com o abate já na OC (mesmo comprador, ±10 dias): a linha manda para a OC e NÃO abre o Novo Lançamento', async () => {
    venda.documentosDosTitulares.mockImplementationOnce(async () => ({ ok: true as const, valor: new Set([DESTINATARIO_CPF]) }));
    venda.vendaNaOcProxima.mockImplementationOnce(async () => ({ ok: true, valor: { operacaoId: 'oc-1', data: '2026-09-28', valor: 1000 } }));
    const { onAbrir } = montarLista();
    soltar([vendaDoFrigorifico()]);
    await waitFor(() => expect(screen.getAllByTestId('xml-linha')).toHaveLength(1), { timeout: 5000 });
    expect(screen.getByTestId('xml-linha').textContent).toContain('É a sua venda');
    expect(onAbrir).not.toHaveBeenCalled();
  });
  it('sem OC: abre como ENTRADA e a conta de despesa sugerida não vem (mutação: a mesma nota com tpNF 1 abre como Saída)', async () => {
    venda.documentosDosTitulares.mockImplementation(async () => ({ ok: true as const, valor: new Set([DESTINATARIO_CPF]) }));
    const { onAbrir } = montarLista();
    soltar([vendaDoFrigorifico()]);
    await waitFor(() => expect(onAbrir).toHaveBeenCalledTimes(1), { timeout: 5000 });
    expect(onAbrir.mock.calls[0][0].proposta.tipoOperacao).toBe('1-Entradas');
    cleanup();
    const segundo = montarLista();
    soltar([arquivo('compra.xml', montarNFe())]);
    await waitFor(() => expect(segundo.onAbrir).toHaveBeenCalledTimes(1), { timeout: 5000 });
    expect(segundo.onAbrir.mock.calls[0][0].proposta.tipoOperacao).toBe('2-Saídas');
    venda.documentosDosTitulares.mockImplementation(async () => ({ ok: true as const, valor: new Set<string>() }));
  });
});
