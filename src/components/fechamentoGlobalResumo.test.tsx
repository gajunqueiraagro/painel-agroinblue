import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fireEvent, render, screen, within } from '@testing-library/react';
import {
  cabecasPorFazenda, mesComAno, mesCurto, mesDaFazenda, mesesDoTotalDeCabecas, montarResumoGlobal, totalDoRebanho,
  type CardDoResumo, type FazendaDoResumo, type PastoDoResumo,
} from '@/lib/pecuaria/fechamentoGlobal';
import { COLUNAS_DO_RESUMO, FechamentoGlobalResumo, LEGENDA_DO_RESUMO, RECADO_DO_RESUMO, ROTULO_MAX, rotuloDoRebanho } from './FechamentoGlobalResumo';
import { SeletorPeriodo, type SeletorPeriodoProps } from '@/v2/components/SeletorPeriodo';
import { mesUnico } from '@/v2/lib/periodo';

/* Cenário sintético: três fazendas ativas e uma inativa, mês pedido = 2031-03. */
const FAZENDAS: FazendaDoResumo[] = [
  { id: 'fz-b', nome: 'Beta', status_operacional: 'ativa' },
  { id: 'fz-a', nome: 'Alfa', status_operacional: 'ativa' },
  { id: 'fz-c', nome: 'Céu', status_operacional: 'ativa' },
  { id: 'fz-x', nome: 'Inativa', status_operacional: 'inativa' },
  { id: '__global__', nome: 'Global' },
];
const pasto = (id: string, fazenda: string, area: number, extra: Partial<PastoDoResumo> = {}): PastoDoResumo =>
  ({ id, fazenda_id: fazenda, ativo: true, tipo_uso: 'cria', area_produtiva_ha: area, data_inicio: null, data_fim: null, ...extra });
const PASTOS: PastoDoResumo[] = [
  pasto('a1', 'fz-a', 100), pasto('a2', 'fz-a', 50.5),
  pasto('b1', 'fz-b', 200), pasto('b2', 'fz-b', 30), pasto('b3', 'fz-b', 10, { data_fim: '2031-01-31' }), // b3 fora de março
  pasto('bd', 'fz-b', 0, { tipo_uso: 'divergencia' }),
  pasto('c1', 'fz-c', 40, { ativo: false }), // Céu não tem pasto ativo
  pasto('x1', 'fz-x', 999),
];
let n = 0;
const card = (fazenda: string, pastoId: string, anoMes: string, status: string): CardDoResumo =>
  ({ id: `k${++n}`, fazenda_id: fazenda, pasto_id: pastoId, ano_mes: anoMes, status });
const CARDS: CardDoResumo[] = [
  // Alfa: março fechado inteiro; fevereiro também
  card('fz-a', 'a1', '2031-03', 'fechado'), card('fz-a', 'a2', '2031-03', 'fechado'),
  card('fz-a', 'a1', '2031-02', 'fechado'), card('fz-a', 'a2', '2031-02', 'fechado'),
  // Beta: março com b1 fechado, b2 rascunho, divergência sem card; fevereiro inteiro fechado (b1, b2, bd)
  card('fz-b', 'b1', '2031-03', 'fechado'), card('fz-b', 'b2', '2031-03', 'rascunho'),
  card('fz-b', 'b1', '2031-02', 'fechado'), card('fz-b', 'b2', '2031-02', 'fechado'), card('fz-b', 'bd', '2031-02', 'fechado'),
  // card de pasto FORA da vigência em fevereiro não conta
  card('fz-b', 'b3', '2031-02', 'rascunho'),
  card('fz-x', 'x1', '2031-03', 'fechado'),
];
const resumo = () => montarResumoGlobal({ fazendas: FAZENDAS, pastos: PASTOS, cards: CARDS, ano: 2031, mes: 3 });
const idDe = (fazenda: string, pastoId: string, anoMes: string) =>
  CARDS.find(c => c.fazenda_id === fazenda && c.pasto_id === pastoId && c.ano_mes === anoMes)?.id ?? '';

describe('FECH-GLOBAL-RESUMO-01 — o dono puro', () => {
  it('inativa e Global fora; abertas no mês primeiro, depois o nome', () => {
    expect(resumo().linhas.map(l => l.nome)).toEqual(['Beta', 'Alfa', 'Céu']);
  });
  it('o mês de cada fazenda pelo critério da tela por fazenda', () => {
    const r = resumo();
    const [beta, alfa, ceu] = r.linhas;
    expect(alfa.mes).toEqual({ situacao: 'fechado', aFechar: 0 });
    /* Beta: b1 fechado; b2 em rascunho e o pasto de divergência sem card = 2 a fechar (o `pendentesCount` de lá) */
    expect(beta.mes).toEqual({ situacao: 'aberto', aFechar: 2 });
    expect(ceu.mes).toEqual({ situacao: 'sem_pastos', aFechar: 0 });
    expect(r.fechamentoDoMes).toEqual({ fechadas: 1, comPastos: 2 });
  });
  it('pastos e área: só pasto ativo e vigente no mês, sem o de divergência; totais = soma das linhas', () => {
    const r = resumo();
    const [beta, alfa, ceu] = r.linhas;
    expect([alfa.pastos, alfa.areaHa]).toEqual([2, 150.5]);
    expect([beta.pastos, beta.areaHa]).toEqual([2, 230]);
    expect([ceu.pastos, ceu.areaHa]).toEqual([0, 0]);
    expect(r.totais).toEqual({ pastos: 4, areaHa: 380.5, aFechar: 2 });
  });
  it('último fechamento: o mês fechado mais recente da janela, com os cards dos pastos DAQUELE mês', () => {
    const [beta, alfa, ceu] = resumo().linhas;
    expect(alfa.ultimo?.anoMes).toBe('2031-03');
    expect(beta.ultimo?.anoMes).toBe('2031-02');
    expect(beta.ultimo?.cardIds.sort()).toEqual([idDe('fz-b', 'b1', '2031-02'), idDe('fz-b', 'b2', '2031-02'), idDe('fz-b', 'bd', '2031-02')].sort());
    expect(ceu.ultimo).toBeNull();
  });
  it('a fita: verde = todas fechadas; âmbar = alguma aberta com card; neutro sem card', () => {
    const s = resumo().statusPorMes;
    expect(s[2]).toBe('fechado');
    expect(s[3]).toBe('rascunho');
    expect(s[4]).toBe('vazio');
    expect(Object.keys(s)).toHaveLength(12);
  });
  it('cabeças = soma dos itens dos cards contados; total nulo enquanto falta leitura; mês único x meses diferentes', () => {
    const r = resumo();
    const itens = [
      { fechamento_id: idDe('fz-a', 'a1', '2031-03'), quantidade: 100 }, { fechamento_id: idDe('fz-a', 'a2', '2031-03'), quantidade: 20 },
      { fechamento_id: idDe('fz-b', 'b1', '2031-02'), quantidade: 300 }, { fechamento_id: idDe('fz-b', 'bd', '2031-02'), quantidade: 5 },
      { fechamento_id: idDe('fz-b', 'b3', '2031-02'), quantidade: 999 }, // card fora da vigência: não entra
      { fechamento_id: idDe('fz-a', 'a1', '2031-02'), quantidade: 7 },    // outro mês: não entra
    ];
    const cab = cabecasPorFazenda(r.linhas, itens);
    expect(cab.get('fz-a')).toBe(120);
    expect(cab.get('fz-b')).toBe(305);
    expect(cab.has('fz-c')).toBe(false);
    expect(totalDoRebanho(r.linhas, cab)).toEqual({ total: 425, mes: null, fazendas: 2, mesesDiferentes: true });
    expect(totalDoRebanho(r.linhas, new Map([['fz-a', 120]])).total).toBeNull();
    expect(totalDoRebanho([r.linhas[1]], cab)).toMatchObject({ total: 120, mes: '2031-03', mesesDiferentes: false });
  });
  it('fazenda sem pasto no mês nunca é "fechada"; primeiro card do pasto é o que vale; mês curto', () => {
    expect(mesDaFazenda([], [], '2031-03').situacao).toBe('sem_pastos');
    const m = mesDaFazenda([pasto('p', 'f', 1)], [card('f', 'p', '2031-03', 'rascunho'), card('f', 'p', '2031-03', 'fechado')], '2031-03');
    expect(m.situacao).toBe('aberto');
    expect(mesCurto('2031-02')).toBe('fev/31');
    expect(mesComAno('2026-10')).toBe('out/2026');
    expect(mesesDoTotalDeCabecas([])).toBe('Nenhuma fazenda com fechamento');
  });
});

function montar(over: Partial<React.ComponentProps<typeof FechamentoGlobalResumo>> = {}) {
  const r = resumo();
  const cab = new Map([['fz-a', 120], ['fz-b', 305]]);
  const props = {
    resumo: r, cabecas: cab, lendo: false, lendoCabecas: false, erro: null, anoFiltro: '2031', setAnoFiltro: vi.fn(),
    anosDisp: ['2031', '2030'], mesFiltro: 3, setMesFiltro: vi.fn(), onAbrirFazenda: vi.fn(), ...over,
  };
  render(<FechamentoGlobalResumo {...props} />);
  return props;
}
const linhas = () => screen.getAllByTestId('linha-fazenda');

describe('FECH-AREA-GLOBAL-LAYOUT-01 — o componente', () => {
  it('uma linha por fazenda ativa, na ordem; CADA informação na sua coluna (regra soberana): mês · cabeças · situação · a fechar', () => {
    montar();
    expect(linhas().map(l => within(l).getByTestId('cel-fazenda').textContent)).toEqual(['Beta', 'Alfa', 'Céu']);
    const [beta, alfa, ceu] = linhas();
    /* o mês sozinho (D4 out/2026), sem número; o número sozinho, sem mês */
    expect(within(beta).getByTestId('cel-ultimo').textContent).toBe('fev/2031');
    expect(within(beta).getByTestId('cel-cabecas').textContent).toBe('305');
    expect(within(beta).getByTestId('cel-situacao').textContent).toBe('Aberto');
    expect(within(beta).getByTestId('cel-afechar').textContent).toBe('2');
    expect(within(beta).getByTestId('abrir-fazenda').textContent).toBe('Abrir pastos ›');
    expect(within(alfa).getByTestId('cel-ultimo').textContent).toBe('mar/2031');
    expect(within(alfa).getByTestId('cel-situacao').textContent).toBe('Fechado');
    expect(within(alfa).getByTestId('cel-afechar').textContent).toBe('0');
    expect(within(alfa).getByTestId('abrir-fazenda').textContent).toBe('Ver pastos ›');
    expect(within(alfa).getByTestId('cel-area').textContent).toBe('150,5');
    /* sem dono, "—": Céu não tem pasto nem fechamento */
    expect(within(ceu).getByTestId('cel-ultimo').textContent).toBe('—');
    expect(within(ceu).getByTestId('cel-cabecas').textContent).toBe('—');
    expect(within(ceu).getByTestId('cel-afechar').textContent).toBe('—');
    /* nenhuma célula junta mês e número, nem situação e número */
    for (const l of linhas()) {
      expect(within(l).getByTestId('cel-ultimo').textContent).toMatch(/^([a-z]{3}\/\d{4}|—)$/);
      expect(within(l).getByTestId('cel-situacao').textContent).not.toMatch(/\d/);
      expect(within(l).getByTestId('cel-cabecas').textContent).not.toMatch(/[a-z]/);
    }
  });
  it('as colunas: 8, na ordem do mock; a Fazenda fica com o resto (largura toda, sem a coluna central de 838px)', () => {
    montar();
    expect(COLUNAS_DO_RESUMO.map(c => c.rotulo)).toEqual(['Fazenda', 'Área (ha)', 'Pastos', 'Último fechamento', 'Cabeças no fechamento', 'Situação', 'Pastos a fechar', '']);
    expect(COLUNAS_DO_RESUMO.filter(c => c.largura === undefined).map(c => c.chave)).toEqual(['fazenda']);
    const tabela = screen.getByTestId('tabela-do-resumo') as HTMLTableElement;
    expect(tabela.className).toContain('w-full');
    expect(tabela.className).toContain('table-fixed');
    expect(tabela.style.width).toBe('');
    const raiz = screen.getByTestId('fechamento-global-resumo');
    /* a fita é a do seletor (w-full); o que saiu foi a coluna central com largura fixa */
    expect(raiz.querySelector('[data-testid="fita-dos-meses"]')?.className).toContain('w-full');
    expect(raiz.innerHTML).not.toContain('838');
    for (const l of linhas()) expect(l.querySelectorAll('td')).toHaveLength(8);
  });
  it('total SÓ nas colunas numéricas; cabeças = soma do último fechamento de cada fazenda, com o mês de cada uma no title (D1)', () => {
    montar();
    const pe = screen.getByTestId('rodape-do-resumo').querySelectorAll('td');
    expect(pe).toHaveLength(8);
    COLUNAS_DO_RESUMO.forEach((c, i) => {
      if (i === 0) return; // o rótulo "Total · N fazendas"
      if (c.tipo === 'texto') expect(pe[i].textContent).toBe('');
      else expect(pe[i].textContent).not.toBe('');
    });
    expect(screen.getByTestId('total-area').textContent).toBe('380,5');
    expect(screen.getByTestId('total-pastos').textContent).toBe('4');
    expect(screen.getByTestId('total-cabecas').textContent).toBe('425');
    expect(screen.getByTestId('total-afechar').textContent).toBe('2');
    expect(screen.getByTestId('total-cabecas').getAttribute('title')).toBe('Soma do último fechamento de cada fazenda — Beta: fev/2031 · Alfa: mar/2031');
    expect(screen.getByTestId('rodape-do-resumo').textContent).not.toContain('fechadas');
  });
  it('cards no padrão da Visão geral: valor 24px negrito, unidade ao lado, rótulo embaixo, 58px', () => {
    montar();
    for (const id of ['cartao-rebanho', 'cartao-area', 'cartao-pastos', 'cartao-fechamento']) {
      const c = screen.getByTestId(id);
      expect(c.className).toContain('h-[58px]');
      expect(c.firstElementChild?.className).toContain('text-[24px]');
      expect(c.firstElementChild?.className).toContain('font-bold');
      expect(c.lastElementChild?.className).toContain('text-[11px]');
    }
    expect(screen.getByTestId('cartao-rebanho').textContent).toBe('425cabRebanho · últimos fechamentos');
    expect(screen.getByTestId('cartao-fechamento').textContent).toBe('1de 2 fazendasFechamento do mês · mar/2031');
  });
  it('preparo da noite 29/11: o rótulo dos cards CABE numa linha (≤ ROTULO_MAX) e nunca corta com "…" (fora de tabela); o mês de cada fazenda no title', () => {
    expect(rotuloDoRebanho('nenhum')).toBe('Rebanho · último fechamento');
    expect(rotuloDoRebanho('varios')).toBe('Rebanho · últimos fechamentos');
    expect(rotuloDoRebanho('mar/2031')).toBe('Rebanho · fechamento de mar/2031');
    for (const r of [rotuloDoRebanho('nenhum'), rotuloDoRebanho('varios'), rotuloDoRebanho('set/2031')]) expect(r.length).toBeLessThanOrEqual(ROTULO_MAX);
    montar();
    for (const id of ['cartao-rebanho', 'cartao-area', 'cartao-pastos', 'cartao-fechamento']) {
      const rot = screen.getByTestId(`${id}-rotulo`);
      expect(rot.className).not.toMatch(/truncate|text-ellipsis/);
      expect(rot.className).toContain('whitespace-nowrap');
      expect((rot.textContent ?? '').length).toBeLessThanOrEqual(ROTULO_MAX);
    }
    expect(screen.getByTestId('cartao-rebanho').getAttribute('title')).toContain('Beta: fev/2031');
  });
  it('a LINHA inteira abre a fazenda; "Sem pastos" (D5) não tem ação nem clique', () => {
    const p = montar();
    const [beta, alfa, ceu] = linhas();
    fireEvent.click(within(beta).getByTestId('cel-area'));
    expect(p.onAbrirFazenda).toHaveBeenLastCalledWith('fz-b');
    fireEvent.click(within(alfa).getByTestId('cel-situacao'));
    expect(p.onAbrirFazenda).toHaveBeenLastCalledWith('fz-a');
    expect(p.onAbrirFazenda).toHaveBeenCalledTimes(2);
    expect(within(ceu).getByTestId('cel-situacao').textContent).toBe('Sem pastos');
    expect(within(ceu).queryByTestId('abrir-fazenda')).toBeNull();
    expect(ceu.getAttribute('data-clicavel')).toBe('nao');
    expect(ceu.className).not.toContain('cursor-pointer');
    fireEvent.click(within(ceu).getByTestId('cel-fazenda'));
    expect(p.onAbrirFazenda).toHaveBeenCalledTimes(2);
    expect(beta.className).toContain('cursor-pointer');
  });
  it('o rodapé longo saiu: o recado curto no lugar reservado de 18px; a legenda virou o ⓘ do seletor', () => {
    montar();
    expect(screen.queryByTestId('legenda-do-resumo')).toBeNull();
    const recado = screen.getByTestId('recado-do-resumo');
    expect(recado.className).toContain('h-[18px]');
    expect(recado.textContent).toBe(RECADO_DO_RESUMO);
    expect(RECADO_DO_RESUMO).toBe('Escolha a fazenda para fechar os pastos');
    const dica = screen.getByTestId('seletor-periodo-legenda-dica');
    expect(dica.getAttribute('title')).toBe(LEGENDA_DO_RESUMO);
    expect(LEGENDA_DO_RESUMO).toContain('Pastos a fechar = pastos do mês ainda não fechados');
    expect(screen.queryByTestId('seletor-periodo-legenda')).toBeNull();
  });
  it('quadro até o fim da janela; cabeçalho navy e total presos, total no cinza dos totais', () => {
    montar();
    const quadro = screen.getByTestId('quadro-do-resumo');
    expect(quadro.className).toContain('overflow-auto');
    const tabela = screen.getByTestId('tabela-do-resumo');
    expect(tabela.querySelector('thead')?.className).toMatch(/sticky top-0/);
    for (const th of tabela.querySelectorAll('th')) expect(th.className).toContain('bg-primary');
    for (const td of screen.getByTestId('rodape-do-resumo').querySelectorAll('td')) {
      expect(td.className).toMatch(/sticky bottom-0/);
      expect(td.getAttribute('style')).toMatch(/background: (#e9edf3|rgb\(233, 237, 243\))/);
    }
  });
  it('a fita: fevereiro verde, março (selecionado) azul, abril neutro; clicar no mês chama setMesFiltro', () => {
    const p = montar();
    const fev = screen.getByText('Fev').closest('button') as HTMLButtonElement;
    const mar = screen.getByText('Mar').closest('button') as HTMLButtonElement;
    const abr = screen.getByText('Abr').closest('button') as HTMLButtonElement;
    expect(fev.getAttribute('data-estado')).toBe('ok');
    expect(mar.getAttribute('data-papel')).toBe('extremo');
    expect(['ok', 'pend', 'err']).not.toContain(abr.getAttribute('data-estado'));
    expect(abr.getAttribute('data-papel')).toBe('fora');
    fireEvent.click(fev);
    expect(p.setMesFiltro).toHaveBeenCalledWith(2);
  });
  it('cabeças que ainda não chegaram são "…", nunca soma parcial', () => {
    montar({ cabecas: new Map([['fz-a', 120]]), lendoCabecas: true });
    expect(screen.getByTestId('total-cabecas').textContent).toBe('…');
    expect(within(linhas()[0]).getByTestId('cel-cabecas').textContent).toBe('…');
  });
  it('01b: a área é a do cadastro do pasto (`area_produtiva_ha`), a mesma do card da tela por fazenda', () => {
    const f = readFileSync(resolve(process.cwd(), 'src/pages/FechamentoTab.tsx'), 'utf8');
    expect(f).toContain('{formatNum(p.area_produtiva_ha, 1)} ha');
    expect(f).not.toMatch(/from\('fechamento_area_snapshot'\)/);
    const g = readFileSync(resolve(process.cwd(), 'src/lib/pecuaria/fechamentoGlobal.ts'), 'utf8');
    expect(g).toContain('areaHa += Number(p.area_produtiva_ha) || 0');
  });
  it('erro da leitura fica escrito no lugar do recado; sem resumo não há linha nem zero inventado', () => {
    montar({ resumo: null, erro: 'Não foi possível ler os fechamentos. (x)' });
    expect(screen.getByRole('alert').textContent).toContain('Não foi possível ler');
    expect(screen.queryAllByTestId('linha-fazenda')).toHaveLength(0);
    expect(screen.getByTestId('cartao-pastos').textContent).toContain('—');
  });
});

/* O `FechamentoTab` não se monta em teste: a ligação é lida da FONTE. */
describe('FECH-GLOBAL-RESUMO-01 — FechamentoTab em Global (fonte)', () => {
  const f = readFileSync(resolve(process.cwd(), 'src/pages/FechamentoTab.tsx'), 'utf8');
  it('o detector sabe achar', () => {
    expect('if (isGlobal) return <div>Selecione uma fazenda para o fechamento.</div>'.includes('Selecione uma fazenda para o fechamento')).toBe(true);
  });
  it('em Global desenha o resumo, não a frase', () => {
    expect(f).not.toContain('Selecione uma fazenda para o fechamento');
    const i = f.indexOf('if (isGlobal) return (');
    expect(i).toBeGreaterThan(0);
    const ramo = f.slice(i, f.indexOf(');', i));
    expect(ramo).toContain('<FechamentoGlobalResumo');
    expect(ramo).toContain('onAbrirFazenda={abrirFazendaDoResumo}');
    expect(ramo).toContain('mesFiltro={mesFiltro}');
    expect(f).toContain('useFechamentoGlobal({ enabled: isGlobal,');
  });
  it('abrir a fazenda troca a fazenda do contexto; "← Global" (D2) volta ao Global no mesmo ano/mês e só existe para quem veio do resumo, num lugar reservado', () => {
    expect(f).toMatch(/const abrirFazendaDoResumo = [\s\S]{0,220}setVeioDoResumo\(true\);\s*setFazendaAtual\(f\);/);
    expect(f).toContain('const voltarAoResumo = () => { setVeioDoResumo(false); setFazendaAtual(GLOBAL_FAZENDA); };');
    /* D2: o rótulo é "← Global" e o voltar NÃO mexe no ano/mês (o estado é da tela: volta no mesmo ano e mês) */
    expect(f).toMatch(/data-testid="voltar-ao-resumo"[\s\S]{0,400}← Global/);
    expect(f.slice(f.indexOf('const voltarAoResumo'), f.indexOf('const voltarAoResumo') + 120)).not.toMatch(/setAnoFiltro|setMesFiltro/);
    const iLugar = f.indexOf('data-testid="lugar-do-voltar"');
    const iBotao = f.indexOf('data-testid="voltar-ao-resumo"');
    expect(iLugar).toBeGreaterThan(0);
    expect(iBotao).toBeGreaterThan(iLugar);
    expect(f.slice(iLugar - 60, iLugar)).toContain('h-7');
    expect(f.slice(iLugar, iBotao)).toContain('{veioDoResumo && (');
    /* a linha reservada não é condicional */
    expect(f.slice(iLugar - 200, iLugar)).not.toMatch(/&& \(\s*<div className="flex h-7/);
  });
  it('a fita é UMA: a tela por fazenda e o resumo usam o mesmo componente', () => {
    expect(f.match(/<FechamentoFitaMeses\b/g)?.length).toBe(1);
    const g = readFileSync(resolve(process.cwd(), 'src/components/FechamentoGlobalResumo.tsx'), 'utf8');
    expect(g.match(/<FechamentoFitaMeses\b/g)?.length).toBe(1);
    expect(f).not.toContain('grid grid-cols-12 gap-0.5');
    /* o componente do resumo não soma nem filtra */
    expect(g).not.toMatch(/\.reduce\(|\+=|\.filter\(/);
  });
});

/* D3 (a): o ⓘ é uma OPÇÃO do SeletorPeriodo — quem não passa `legendaComoDica` segue com a legenda de sempre. */
describe('FECH-AREA-GLOBAL-LAYOUT-01 — SeletorPeriodo.legendaComoDica (opcional)', () => {
  const LEG: SeletorPeriodoProps['legenda'] = [{ estado: 'ok', rotulo: 'Fechado' }, { estado: 'pend', rotulo: 'Pendente' }];
  const tons: SeletorPeriodoProps['tomPorMes'] = { 1: { estado: 'ok', title: 'Fechado' } };
  it('sem a prop: a lista de sempre, nenhum ⓘ', () => {
    render(<SeletorPeriodo modo="ano-mes" modoUnico periodo={mesUnico(2031, 3)} onPeriodoChange={vi.fn()} tomPorMes={tons} legenda={LEG} />);
    expect(screen.getByTestId('seletor-periodo-legenda').textContent).toBe('FechadoPendente');
    expect(screen.queryByTestId('seletor-periodo-legenda-dica')).toBeNull();
  });
  it('com a prop: o ⓘ de lugar fixo (24px, a régua) com o texto no title, e a lista some', () => {
    render(<SeletorPeriodo modo="ano-mes" modoUnico periodo={mesUnico(2031, 3)} onPeriodoChange={vi.fn()} tomPorMes={tons} legenda={LEG} legendaComoDica="o texto" />);
    const d = screen.getByTestId('seletor-periodo-legenda-dica');
    expect(d.getAttribute('title')).toBe('o texto');
    expect(d.className).toContain('w-[24px]');
    expect(d.className).toContain('shrink-0');
    expect(d.className).not.toMatch(/(^|\s)hidden(\s|$)/);
    expect(screen.queryByTestId('seletor-periodo-legenda')).toBeNull();
  });
});
