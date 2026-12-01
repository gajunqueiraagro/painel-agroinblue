/** FAZENDA-CADASTRO-01 · F1a/F1b — a tela REAL (V2Fazendas) com banco simulado: a lista de fazendas (área sem contar piquete duas vezes,
 *  fazenda sem pasto com "—", a administrativa à parte, rebanho e lotação do último fechamento) e o cadastro (Salvar só com mudança,
 *  Cancelar volta ao lido, CCIR grava, erro ao lado do Salvar e nunca em toast). */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, within, waitFor } from '@testing-library/react';

const b = vi.hoisted(() => ({
  global: true,
  soAdm: false,
  upserts: [] as Record<string, unknown>[],
  erroNoUpsert: false,
  toastErro: vi.fn(),
  criar: vi.fn(async () => null),
  propsDoPastos: null as Record<string, unknown> | null,
}));

vi.mock('@/integrations/supabase/client', () => {
  const linhas = (t: string, eq: Record<string, unknown>): unknown[] => {
    const daFaz = (ls: Record<string, unknown>[]) => (eq.fazenda_id ? ls.filter(l => l.fazenda_id === eq.fazenda_id) : ls);
    if (t === 'fazenda_cadastros') return daFaz([
      { id: 'cad-f1', fazenda_id: 'f1', cliente_id: 'cli', municipio: 'Coxim', estado: 'MS', car: null, nirf: '1', ccir: null, ie: '28', roteiro: null,
        area_total_ha: 300, matricula_conferida_em: null },
    ]);
    if (t === 'zoot_mensal_cache') return daFaz([
      { fazenda_id: 'f1', ano_mes: '2026-01', saldo_inicial: 390, saldo_final: 395, fonte_oficial_mes: 'fechamento' },
      { fazenda_id: 'f1', ano_mes: '2026-01', saldo_inicial: 90, saldo_final: 92, fonte_oficial_mes: 'fechamento' },
      { fazenda_id: 'f1', ano_mes: '2026-10', saldo_final: 400, fonte_oficial_mes: 'fechamento' },
      { fazenda_id: 'f1', ano_mes: '2026-10', saldo_final: 100, fonte_oficial_mes: 'fechamento' },
    ]);
    if (t === 'saldos_iniciais') return daFaz([{ fazenda_id: 'f1', ano: 2024, mes: 1, quantidade: 450 }]);
    if (t === 'fazenda_geometrias') return eq.tipo === 'area_fazenda' ? [] : [{ pasto_id: 'pai' }];
    if (t === 'audit_log') return [];
    return [];
  };
  const cadeia = (t: string) => {
    const eq: Record<string, unknown> = {};
    let um = false;
    const p: Record<string, unknown> = {};
    const eu = () => p;
    Object.assign(p, {
      select: eu, in: eu, gt: eu, gte: eu, lte: eu, not: eu, order: eu, limit: eu,
      eq: (k: string, v: unknown) => { eq[k] = v; return p; },
      maybeSingle: () => { um = true; return p; },
      single: () => { um = true; return p; },
      upsert: (payload: Record<string, unknown>) => { b.upserts.push(payload); return p; },
      update: eu,
      then: (ok: (r: unknown) => unknown) => {
        if (b.erroNoUpsert && b.upserts.length > 0 && t === 'fazenda_cadastros' && um) return Promise.resolve({ data: null, error: { message: 'x' } }).then(ok);
        const ls = linhas(t, eq);
        return Promise.resolve({ data: um ? ls[0] ?? null : ls, error: null }).then(ok);
      },
    });
    return p;
  };
  return {
    supabase: {
      from: (t: string) => cadeia(t),
      rpc: async (fn: string) => {
        if (fn === 'fn_lotacao_do_mes') return { data: [{ pasto_id: 'pai', area_ha: 100, ua: 80 }], error: null };
        if (fn === 'fn_pastos_area_comparar') return { data: [{ pasto_id: 'pai', area_mapa_ha: 98, n_poligonos: 1 }, { pasto_id: 'lav', area_mapa_ha: null, n_poligonos: 0 }], error: null };
        return { data: null, error: null };
      },
    },
  };
});
vi.mock('sonner', () => ({ toast: { error: b.toastErro, success: vi.fn() } }));

const FAZ = [
  { id: 'f1', nome: 'Santa Clara', codigo: 'SCL', codigo_importacao: 'SCL', status_operacional: 'ativa', cliente_id: 'cli', owner_id: 'u' },
  { id: 'f2', nome: 'Lagoa Seca', codigo: 'LGS', codigo_importacao: 'LGS', status_operacional: 'ativa', cliente_id: 'cli', owner_id: 'u' },
  { id: 'f3', nome: 'Administrativo', codigo: 'ADM', codigo_importacao: 'ADM', status_operacional: 'ativa', cliente_id: 'cli', owner_id: 'u' },
];
/* NOVA-FAZENDA-01 — o cliente novo só com a ADM; objetos FIXOS (um novo a cada render reabriria o carregamento sem fim) */
const SO_ADM = [{ ...FAZ[2], eh_administrativa: true }];
const setFazendaAtual = vi.fn();
vi.mock('@/contexts/FazendaContext', () => ({
  GLOBAL_FAZENDA: { id: '__global__', nome: 'Global', owner_id: '' },
  useFazenda: () => ({
    fazendas: b.soAdm ? SO_ADM : FAZ,
    fazendaAtual: b.global ? { id: '__global__', nome: 'Global' } : b.soAdm ? SO_ADM[0] : FAZ[0], isGlobal: b.global,
    setFazendaAtual, reloadFazendas: vi.fn(async () => {}), criarFazenda: b.criar,
  }),
}));
vi.mock('@/contexts/ClienteContext', () => ({ useCliente: () => ({ clienteAtual: { id: 'cli' } }) }));
const PASTO = (id: string, ha: number, tipo: string, pai_id: string | null = null) => ({ id, fazenda_id: 'f1', nome: id, area_produtiva_ha: ha, tipo_uso: tipo,
  ativo: true, data_inicio: '2024-01-01', data_fim: null, pai_id, lote_padrao: null, qualidade: null, entra_conciliacao: false, observacoes: null, ordem_exibicao: 0 });
vi.mock('@/hooks/usePastos', async (orig) => ({
  ...(await orig<typeof import('@/hooks/usePastos')>()),
  usePastos: () => ({ pastos: [PASTO('pai', 100, 'cria'), PASTO('q1', 50, 'cria', 'pai'), PASTO('q2', 50, 'cria', 'pai'), PASTO('lav', 200, 'agricultura')] }),
}));
vi.mock('@/pages/PastosTab', () => ({ PastosTab: (p: Record<string, unknown>) => { b.propsDoPastos = p; return null; } }));
vi.mock('@/hooks/useLancamentos', () => ({ useLancamentos: () => ({ saldosIniciais: [], setSaldoInicial: vi.fn(), lancamentos: [] }) }));
vi.mock('@/hooks/useStatusPilares', () => ({ useStatusPilares: () => ({ status: { p1_mapa_pastos: { status: 'aberto' } } }) }));

import { V2Fazendas } from './V2Fazendas';

beforeEach(() => { b.upserts = []; b.erroNoUpsert = false; b.toastErro.mockReset(); setFazendaAtual.mockReset(); b.criar.mockClear(); b.soAdm = false; });

describe('FAZENDA-CADASTRO-01 · lista de fazendas', () => {
  beforeEach(() => { b.global = true; });
  it('uma linha por fazenda; piquete não conta duas vezes; sem pasto = "—"; administrativa à parte; rebanho e lotação do fechamento', async () => {
    render(<V2Fazendas />);
    const linhas = await screen.findAllByTestId('fazenda-linha');
    expect(linhas).toHaveLength(2);
    const scl = linhas.find(l => l.textContent?.includes('Santa Clara'))!;
    await waitFor(() => expect(within(scl).getByText('500')).toBeTruthy());
    const cel = within(scl).getAllByRole('cell').map(c => c.textContent);
    /* matrícula 300 · pastos 300 (pai 100 + lavoura 200; os piquetes 50+50 ficam fora) · diferença 0 · 2 pastos · 1 no mapa · 500 cab
       · no ano ▲ 20 (contra o saldo inicial de jan 480) · 0,80 */
    expect(cel.slice(5, 13)).toEqual(['300,00', '300,00', '0,00', '2', '1', '500', '▲ 20 · 4,2%', '0,80']);
    expect(within(scl).getByTestId('fazenda-no-ano').getAttribute('title')).toBe('▲ 20 cab. · ▲ 4,2% no ano (saldo inicial 480)');
    expect(within(scl).getByTestId('fazenda-no-ano').className).toContain('text-emerald-700');
    expect(screen.getByTestId('kpi-rebanho-no-ano').textContent).toBe('▲ 20 cab. · ▲ 4,2% no ano');
    expect(cel[4]).toBe('Cria · Agricultura');
    expect(cel[13]).toBe('CAR · roteiro');
    const lgs = linhas.find(l => l.textContent?.includes('Lagoa Seca'))!;
    expect(within(lgs).getAllByRole('cell').map(c => c.textContent).slice(5, 8)).toEqual(['—', '—', '—']);
    expect(screen.getByTestId('fazenda-administrativa').textContent).toContain('Administrativo (ADM)');
    fireEvent.click(scl);
    expect(setFazendaAtual).toHaveBeenCalledWith(FAZ[0]);
  });
});

describe('FAZENDA-CADASTRO-01 · cadastro', () => {
  beforeEach(() => { b.global = false; });
  it('Salvar só com mudança; Cancelar volta ao lido; CCIR vai na gravação; contadores nas abas', async () => {
    render(<V2Fazendas abrirNaLista={false} />);
    const salvar = await screen.findByTestId('cadastro-salvar');
    /* UI-PADRAO-01 piloto — a ficha abre no Resumo (as 3 medidas); os campos estão na aba Identificação */
    const medidas = (await screen.findByTestId('cadastro-tres-medidas')).textContent ?? '';
    await waitFor(() => expect(screen.getByTestId('cadastro-rebanho-no-ano').textContent).toBe('▲ 20 cab. · ▲ 4,2% no ano'));
    fireEvent.click(screen.getByTestId('cadastro-aba-identificacao'));
    await waitFor(() => expect(screen.getByTestId('cadastro-municipio')).toHaveProperty('value', 'Coxim'));
    expect(salvar).toBeDisabled();
    expect(screen.getByTestId('cadastro-frase-salvar').textContent).toBe('');  /* NOVA-FAZENDA-01 (Gabriel 30/11): sem mudança, nada escrito */
    /* UI-PADRAO-01 (item 3) — o rótulo e a contagem em cinza ao lado (sem pílula); a regra do número no title da aba */
    expect(screen.getByTestId('cadastro-aba-pastos-conta').textContent).toBe('2');
    expect(screen.getByTestId('cadastro-aba-pastos').getAttribute('title')).toContain('VIGENTES');
    await waitFor(() => expect(screen.getByTestId('cadastro-aba-rebanho-conta').textContent).toBe('450 cab'));
    /* o que falta no cadastro = um contador pequeno no topo (a frase inteira no title), nunca a faixa */
    expect(screen.getByTestId('cadastro-pendencias').textContent).toBe('2 a completar ›');
    expect(screen.getByTestId('cadastro-pendencias').getAttribute('title')).toContain('CAR · roteiro');
    /* a soma dos pastos do cadastro: pai 100 + lavoura 200 = 300 (os piquetes 50+50 ficam dentro do pai), diferença 0 com a matrícula */
    expect(medidas).toContain('Soma dos pastos · oficial300,00 ha');
    expect(medidas).toContain('diferença 0,00 ha');
    expect(medidas).toContain('Pastos desenhados · 1 de 2');
    expect(medidas).toContain('falta 1 pasto no mapa');
    expect(medidas).not.toContain('da matrícula');

    fireEvent.change(screen.getByTestId('cadastro-ccir'), { target: { value: '950.123' } });
    expect(salvar).not.toBeDisabled();
    fireEvent.click(screen.getByTestId('cadastro-cancelar'));
    expect(screen.getByTestId('cadastro-ccir')).toHaveProperty('value', '');
    expect(salvar).toBeDisabled();

    fireEvent.change(screen.getByTestId('cadastro-ccir'), { target: { value: '950.123' } });
    fireEvent.click(salvar);
    await waitFor(() => expect(b.upserts).toHaveLength(1));
    expect(b.upserts[0]).toMatchObject({ ccir: '950.123', municipio: 'Coxim', fazenda_id: 'f1' });
  });

  it('nome vazio não grava: a frase fica ao lado do Salvar, nunca em toast', async () => {
    render(<V2Fazendas abrirNaLista={false} />);
    fireEvent.click(await screen.findByTestId('cadastro-aba-identificacao'));
    await waitFor(() => expect(screen.getByTestId('cadastro-nome')).toHaveProperty('value', 'Santa Clara'));
    fireEvent.change(screen.getByTestId('cadastro-nome'), { target: { value: '  ' } });
    fireEvent.click(screen.getByTestId('cadastro-salvar'));
    expect(screen.getByTestId('cadastro-frase-salvar').textContent).toBe('Falta o nome da fazenda.');
    expect(b.upserts).toHaveLength(0);
    expect(b.toastErro).not.toHaveBeenCalled();
  });
});

/* FAZ-TEM-PECUARIA-DERIVADA-01 (D3): o Nova fazenda pergunta se é administrativa; a resposta vai ao escritor (padrão Não) */
describe('FAZ-TEM-PECUARIA-DERIVADA-01 · Nova fazenda pergunta "É administrativa?"', () => {
  beforeEach(() => { b.global = true; });
  const preencher = async () => {
    render(<V2Fazendas />);
    fireEvent.click(await screen.findByRole('button', { name: /Fazenda$/ }));
    fireEvent.change(await screen.findByPlaceholderText('Ex: Faz. 3 Muchachas'), { target: { value: 'Nova' } });
    fireEvent.change(screen.getByPlaceholderText('Ex: 3M, BG, ADM'), { target: { value: 'nv' } });
    expect(screen.getByText('É administrativa?')).toBeTruthy();
  };
  it('sem tocar na pergunta, cria como NÃO administrativa', async () => {
    await preencher();
    fireEvent.click(screen.getByRole('button', { name: /Criar fazenda/ }));
    await waitFor(() => expect(b.criar).toHaveBeenCalledWith('Nova', 'nv', false));
  });
  it('com "Sim", cria como administrativa', async () => {
    await preencher();
    fireEvent.click(screen.getByRole('button', { name: 'Sim' }));
    fireEvent.click(screen.getByRole('button', { name: /Criar fazenda/ }));
    await waitFor(() => expect(b.criar).toHaveBeenCalledWith('Nova', 'nv', true));
  });
});

/* UI-PADRAO-01 piloto (Gabriel 29/11, mock aprovado 10:38) — item 1: a tela abre SEMPRE na lista do cliente (não importa a fazenda da barra
   lateral); sair sem escolher volta a fazenda de antes; escolher na lista não volta nada. Item 2: as abas da ficha. */
describe('UI-PADRAO-01 · Fazendas e pastos abre na lista', () => {
  beforeEach(() => { b.global = false; });
  it('com uma fazenda na barra lateral: a tela pede o Global (a lista) ao entrar e devolve a fazenda ao sair sem escolher', () => {
    const { unmount } = render(<V2Fazendas />);
    expect(setFazendaAtual).toHaveBeenCalledWith(expect.objectContaining({ id: '__global__' }));
    setFazendaAtual.mockClear();
    unmount();
    expect(setFazendaAtual).toHaveBeenCalledWith(FAZ[0]);
  });
  it('a volta do Geo (ficha do pasto para abrir) e o abrirNaLista=false NÃO mexem na fazenda', () => {
    render(<V2Fazendas fichaDoPastoParaAbrir="pai" />);
    render(<V2Fazendas abrirNaLista={false} />);
    expect(setFazendaAtual).not.toHaveBeenCalled();
  });
  it('a ficha: abas Resumo · Identificação · Áreas e uso · Pastos · Rebanho inicial · Localização, abre no Resumo; a ativa em navy negrito', async () => {
    render(<V2Fazendas abrirNaLista={false} />);
    await screen.findByTestId('cadastro-tres-medidas');
    const abas = ['resumo', 'identificacao', 'areas', 'pastos', 'rebanho', 'localizacao'].map((k) => screen.getByTestId(`cadastro-aba-${k}`));
    /* o rótulo VISÍVEL (a cópia em negrito invisível só reserva a largura) */
    expect(abas.map((a) => a.querySelector('span.row-start-1:not(.invisible)')?.textContent)).toEqual(['Resumo', 'Identificação', 'Áreas e uso', 'Pastos', 'Rebanho inicial', 'Localização']);
    expect(abas[0].className).toContain('font-bold');
    expect(abas[1].className).not.toContain('font-bold');
    /* o Salvar só existe (visível) nas abas que editam */
    expect(screen.getByTestId('cadastro-lugar-salvar').className).toContain('invisible');
    fireEvent.click(abas[1]);
    expect(screen.getByTestId('cadastro-lugar-salvar').className).not.toContain('invisible');
    fireEvent.click(abas[2]);
    expect(screen.getByTestId('cadastro-uso-da-area')).toBeTruthy();
  });
  /* CADASTRO-PASTOS-LAYOUT (Gabriel 01/12 13:38): a barra da aba Pastos AO LADO das abas passava da área útil e a página rolava para o lado —
     "+ Novo" cortado, a coluna Pasto sumida. A barra vai para o topo do miolo da aba (sem portal na faixa das abas); a casca não rola para o lado. */
  it('a aba Pastos recebe a barra no próprio miolo (semRecuo, sem hostBarra); a faixa das abas só tem abas; a casca não rola para o lado', async () => {
    const { container } = render(<V2Fazendas abrirNaLista={false} />);
    await screen.findByTestId('cadastro-tres-medidas');
    fireEvent.click(screen.getByTestId('cadastro-aba-pastos'));
    expect(b.propsDoPastos?.semRecuo).toBe(true);
    expect(b.propsDoPastos?.hostBarra).toBeUndefined();
    const faixaDasAbas = screen.getByTestId('cadastro-aba-resumo').parentElement?.parentElement;
    expect(faixaDasAbas?.children.length).toBe(1);
    expect(container.firstElementChild?.className).toContain('overflow-x-clip');
  });
});

/* NOVA-FAZENDA-01 (Gabriel 30/11 16:48) — cliente novo nasce só com a ADM e nunca entra no Global: o "+ Fazenda" fica no cabeçalho da ficha */
describe('NOVA-FAZENDA-01 · criar a 2ª fazenda pela ficha', () => {
  beforeEach(() => { b.global = false; });
  it('cliente só com a ADM: o "+ Fazenda" está no cabeçalho e cria pelo mesmo diálogo; a ADM só cobra nome e código', async () => {
    b.soAdm = true;
    render(<V2Fazendas />);
    fireEvent.click(await screen.findByTestId('nova-fazenda-abrir'));
    fireEvent.change(await screen.findByPlaceholderText('Ex: Faz. 3 Muchachas'), { target: { value: 'Itaquera Sintetica' } });
    fireEvent.change(screen.getByPlaceholderText('Ex: 3M, BG, ADM'), { target: { value: 'its' } });
    fireEvent.click(screen.getByRole('button', { name: /Criar fazenda/ }));
    await waitFor(() => expect(b.criar).toHaveBeenCalledWith('Itaquera Sintetica', 'its', false));
    expect(screen.queryByTestId('cadastro-pendencias')).toBeNull();
  });
  it('com 2 ou mais fazendas a ficha não repete o botão (a lista tem o dela)', async () => {
    render(<V2Fazendas abrirNaLista={false} />);
    await screen.findByTestId('cadastro-salvar');
    expect(screen.queryByTestId('nova-fazenda-abrir')).toBeNull();
  });
});
