import { describe, it, expect } from 'vitest';
import {
  alternar, conjuntoDosFornecedores, filtroDaLista, linhaSobOsEscolhidos, listaDoFiltro, marcadosNoTopo, rotuloDoCampoMultiplo,
  tituloDoCampoMultiplo,
} from '@/lib/filtros/selecaoMultipla';
import { camposForaDasOpcoes, conferirFiltrosDaLista, type FiltrosDeCadastro, type OpcoesDoCliente } from '@/lib/financeiro/conferirFiltrosDaLista';
import { filtrosDaPaginaV2, fornecedoresDoFiltroV2, type FiltrosDaTelaV2 } from '@/lib/financeiro/listaPaginaV2';

/* FIN-FILTROS-02 (mock v1 aprovado 02/12 13:34; adendo 12:58) — a escolha múltipla dos filtros. Dado sintético. */
const OP = [
  { value: 'a', label: 'Inpasa Agroindustrial' }, { value: 'b', label: 'Iguaçu Máquinas' }, { value: 'c', label: 'Semecat' },
  { value: 'd', label: 'Ponto Peças' },
];

describe('FIN-FILTROS-02 — as regras puras da escolha múltipla', () => {
  it('o campo não cresce: nada = Todos, 1 = o nome, N = "N fornecedores"; os nomes no title', () => {
    expect(rotuloDoCampoMultiplo([], OP, { todos: 'Todos', plural: 'fornecedores' })).toBe('Todos');
    expect(rotuloDoCampoMultiplo(['c'], OP, { todos: 'Todos', plural: 'fornecedores' })).toBe('Semecat');
    expect(rotuloDoCampoMultiplo(['a', 'b', 'c'], OP, { todos: 'Todos', plural: 'fornecedores' })).toBe('3 fornecedores');
    expect(tituloDoCampoMultiplo([], OP)).toBeUndefined();
    expect(tituloDoCampoMultiplo(['c', 'a'], OP)).toBe('Inpasa Agroindustrial · Semecat');
    expect(tituloDoCampoMultiplo(['c', 'zz'], OP)).toBe('Semecat · 1 fora da lista');
  });
  it('os marcados sobem (na ordem das opções); marcar/desmarcar', () => {
    const { marcadas, resto } = marcadosNoTopo(OP, ['d', 'b']);
    expect(marcadas.map((o) => o.value)).toEqual(['b', 'd']);
    expect(resto.map((o) => o.value)).toEqual(['a', 'c']);
    expect(alternar(['a'], 'b')).toEqual(['a', 'b']);
    expect(alternar(['a', 'b'], 'a')).toEqual(['b']);
  });
  it('o filtro guardado segue TEXTO: o salvo de antes (1 id) abre como lista de 1; vários = os ids por vírgula; vazio = __all__', () => {
    expect(listaDoFiltro('__all__')).toEqual([]);
    expect(listaDoFiltro('')).toEqual([]);
    expect(listaDoFiltro('a')).toEqual(['a']);
    expect(listaDoFiltro('a,b,a, ,__all__')).toEqual(['a', 'b']);
    expect(filtroDaLista([])).toBe('__all__');
    expect(filtroDaLista(['a', 'b'])).toBe('a,b');
    expect(listaDoFiltro(filtroDaLista(['a', 'b']))).toEqual(['a', 'b']);
  });
  it('o conjunto da RPC: cada escolhido leva as filiais (união); só os escolhidos com a caixa desmarcada; um só sem filial = nulo', () => {
    const filiais = (id: string) => (id === 'a' ? ['a', 'a2'] : [id]);
    expect(conjuntoDosFornecedores([], filiais, false)).toBeNull();
    expect(conjuntoDosFornecedores(['c'], filiais, false)).toBeNull();
    expect(conjuntoDosFornecedores(['a'], filiais, false)).toEqual(['a', 'a2']);
    expect(conjuntoDosFornecedores(['a', 'c'], filiais, false)).toEqual(['a', 'a2', 'c']);
    expect(conjuntoDosFornecedores(['a', 'c'], filiais, true)).toEqual(['a', 'c']);
  });
  it('a linha sob o campo: vazia · "CNPJ · cidade" de um · "N escolhidos"', () => {
    const cad = [{ id: 'a', doc: '11.222.333/0001-44 · Cascavel/PR' }, { id: 'b', doc: 'sem CNPJ/CPF' }];
    const linha = (f: { id: string; doc: string }) => f.doc;
    expect(linhaSobOsEscolhidos([], cad, linha)).toBe('');
    expect(linhaSobOsEscolhidos(['a'], cad, linha)).toBe('11.222.333/0001-44 · Cascavel/PR');
    expect(linhaSobOsEscolhidos(['a', 'b'], cad, linha)).toBe('2 escolhidos');
  });
});

describe('FIN-FILTROS-02 — a lista nas regras que já existiam', () => {
  const BASE: FiltrosDaTelaV2 = {
    dimensao: 'financeira', anos: ['2026'], meses: [], status: [], fazendaId: '__all__', tipoOperacao: '__all__', contaOrigem: '__all__',
    contaDestino: '__all__', macro: '__all__', grupo: '__all__', centro: '__all__', subcentro: '__all__', safra: '__all__', cultura: '__all__',
    atividade: '__all__', produto: '', documento: '', fornecedor: '__all__', modoSemCaixa: 'ocultar',
  };
  it('a RPC: 1 escolhido = fornecedor_id; vários = fornecedor_ids (sem fornecedor_id)', () => {
    expect(filtrosDaPaginaV2({ ...BASE, fornecedor: 'a' })).toMatchObject({ fornecedor_id: 'a' });
    const varios = filtrosDaPaginaV2({ ...BASE, fornecedor: '__all__', fornecedores: ['a', 'c'] });
    expect(varios.fornecedor_ids).toEqual(['a', 'c']);
    expect(varios.fornecedor_id).toBeUndefined();
  });
  it('as opções do filtro: todo escolhido inativo fica (não só o primeiro)', () => {
    const cad = [{ id: 'a', ativo: false }, { id: 'b', ativo: false }, { id: 'c', ativo: false }];
    expect(fornecedoresDoFiltroV2(cad, new Map(), ['a', 'b']).map((f) => f.id)).toEqual(['a', 'b']);
    expect(fornecedoresDoFiltroV2(cad, new Map(), 'c').map((f) => f.id)).toEqual(['c']);
  });
  it('P94 com a lista: um fora acende o "inexistente"; o mesclado vira o destino, o que não existe sai com o aviso, o resto fica', () => {
    const FILTRO: FiltrosDeCadastro = { fazendaId: '__all__', contaOrigem: '__all__', contaDestino: '__all__', macroFiltro: '__all__',
      grupoFiltro: '__all__', centroFiltro: '__all__', subcentroFiltro: '__all__', fornecedorFiltro: '__all__', safraFiltro: '__all__',
      culturaFiltro: '__all__', atividadeFiltro: '__all__' };
    const OPC: OpcoesDoCliente = { fazendas: [], contas: [], plano: [], safras: [], culturas: [], atividades: [],
      fornecedores: [{ id: 'a', nome: 'A' }, { id: 'velho', nome: 'Velho', fundido_em_id: 'b' }, { id: 'b', nome: 'B' }] };
    expect(camposForaDasOpcoes({ ...FILTRO, fornecedorFiltro: 'a,b' }, OPC)).toEqual([]);
    expect(camposForaDasOpcoes({ ...FILTRO, fornecedorFiltro: 'a,sumiu' }, OPC)).toEqual(['fornecedorFiltro']);
    const c1 = conferirFiltrosDaLista({ ...FILTRO, fornecedorFiltro: 'a,velho' }, OPC);
    expect(c1.trocas.fornecedorFiltro).toBe('a,b');
    expect(c1.avisos).toEqual([]);
    const c2 = conferirFiltrosDaLista({ ...FILTRO, fornecedorFiltro: 'a,sumiu' }, OPC);
    expect(c2.trocas.fornecedorFiltro).toBe('a');
    expect(c2.avisos).toHaveLength(1);
    const c3 = conferirFiltrosDaLista({ ...FILTRO, fornecedorFiltro: 'sumiu' }, OPC);
    expect(c3.trocas.fornecedorFiltro).toBe('__all__');
  });
});
