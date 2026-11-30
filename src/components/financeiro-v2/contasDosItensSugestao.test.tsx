/**
 * NOTA-ITENS-SUGESTAO (Gabriel 27/11, mock `nota-itens-sugestao-modal-real.html` aprovado 10:47) — a vista Contas com a sugestão da escada
 * única: "Obra ou manutenção?" (o item de material fica SEM conta até a resposta), a origem de cada item, o total por conta (com "a decidir"),
 * "Juntar tudo numa conta ▾" e "Usar divisão (N contas)"; e Q3 (as contas que o operador escolheu). Dados SINTÉTICOS.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import type { ClassificacaoItem } from '@/hooks/useFinanceiroV2';
import type { ItemSugerido } from '@/lib/financeiro/nfe/sugestaoDosItens';
import { ClassificarItens, ContasDosItens, MAX_LINHAS_DO_TOTAL } from './ContasDosItens';

vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: vi.fn(), from: vi.fn() } }));

const C = (id: string, subcentro: string, escopo = 'pecuaria'): ClassificacaoItem =>
  ({ id, subcentro, centro_custo: 'C', grupo_custo: 'G', macro_custo: 'M', tipo_operacao: '2-Saídas', escopo_negocio: escopo });
const CLASSIF = [C('pn', 'Nutrição Engorda'), C('pv', 'Vacinas e Vermífugos'), C('pb', 'Brincos de Identificação'),
  C('pm', 'Manutenção de Cercas Pecuária'), C('po', 'Investimento em Cercas Pecuária')];
const ITENS = [
  { nItem: 1, descricao: 'SAL MINERAL 80 P SC 30KG', liquidoCent: 960000 },
  { nItem: 2, descricao: 'VERMIFUGO INJETAVEL 500ML', liquidoCent: 71600 },
  { nItem: 3, descricao: 'ARAME FARPADO 500M', liquidoCent: 39200 },
  { nItem: 4, descricao: 'BRINCO IDENTIFICACAO CX 100', liquidoCent: 10000 },
];
const s = (n: number, plano: string | null, sub: string | null, origem: string | null, extra: Partial<ItemSugerido> = {}): ItemSugerido =>
  ({ itemId: null, nItem: n, planoContaId: plano, subcentro: sub, fonte: plano ? 'mesmo_produto' : 'familia_pergunta', confianca: plano ? 'alta' : null,
    porque: `porque ${n}`, origem, pergunta: null, ...extra });
const SUG: ItemSugerido[] = [
  s(1, 'pn', 'Nutrição Engorda', 'mesmo produto em 14/08'),
  s(2, 'pv', 'Vacinas e Vermífugos', 'família sanidade animal'),
  s(3, null, null, 'cerca · obra ou manutenção?', { pergunta: {
    manutencao: { planoContaId: 'pm', subcentro: 'Manutenção de Cercas Pecuária' }, obra: { planoContaId: 'po', subcentro: 'Investimento em Cercas Pecuária' } } }),
  s(4, 'pb', 'Brincos de Identificação', 'mesmo produto em 02/06'),
];
const SUGERIDAS = new Map([[1, 'pn'], [2, 'pv'], [4, 'pb']]);

beforeEach(() => {
  Element.prototype.scrollIntoView = () => {};
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.releasePointerCapture = () => {};
});

function montar(extra: Partial<React.ComponentProps<typeof ContasDosItens>> = {}) {
  const onDividir = vi.fn(); const onJuntar = vi.fn(); const onEscolhas = vi.fn();
  render(<ContasDosItens itens={ITENS} classificacoes={CLASSIF} tipoOperacao="2-Saídas" contaDeHoje="pn" sugeridas={SUGERIDAS} gravando={false}
    onDividir={onDividir} aoSalvar sugestoes={SUG} onJuntar={onJuntar} onEscolhas={onEscolhas} {...extra} />);
  return { onDividir, onJuntar, onEscolhas };
}

describe('ContasDosItens com a sugestão da escada', () => {
  it('SUGESTAO-ITENS-02 — NUNCA TRAVA: o item do atalho nasce SEM conta (aviso pequeno, "sem conta" no total) e o Usar divisão segue livre, levando-o na conta do lançamento', () => {
    const { onDividir } = montar();
    expect(screen.getByTestId('origem-do-item-1').textContent).toBe('mesmo produto em 14/08');
    expect(screen.getByTestId('origem-do-item-3').textContent).toBe('cerca · obra ou manutenção?');
    expect(screen.getByTestId('contas-frase').textContent).toBe('1 item sem conta: vai na conta do lançamento (Nutrição Engorda) — não trava o salvar');
    expect(screen.getByTestId('contas-total-sem-conta').textContent).toContain('392,00');
    expect(screen.getAllByTestId('contas-total-linha').map((l) => l.textContent?.replace(/\s/g, ' '))).toEqual([
      'Nutrição Engorda19.600,0088,8%', 'Vacinas e Vermífugos1716,006,6%', 'Brincos de Identificação1100,000,9%']);
    expect(screen.getByTestId('contas-total-da-nota').textContent).toBe('Total da nota410.808,00100%');
    const usar = screen.getByTestId('contas-dividir');
    expect([usar.textContent, usar.hasAttribute('disabled')]).toEqual(['Usar divisão (3 contas)', false]);
    fireEvent.click(usar);
    expect(onDividir).toHaveBeenCalledWith(new Map([[1, 'pn'], [2, 'pv'], [4, 'pb'], [3, 'pn']]));
  });

  it('o ATALHO (opcional) põe a conta (manutenção × obra), a origem vira "você escolheu (atalho)" e grava o mapa; Q3 recebe a escolha', () => {
    const { onDividir, onEscolhas } = montar();
    fireEvent.click(screen.getByTestId('pergunta-3-manutencao'));
    expect(screen.getByTestId('origem-do-item-3').textContent).toBe('você escolheu (atalho)');
    expect(screen.queryByTestId('contas-total-sem-conta')).toBeNull();
    expect(onEscolhas).toHaveBeenLastCalledWith(new Map([[3, 'pm']]));
    fireEvent.click(screen.getByTestId('pergunta-3-obra'));
    expect(onEscolhas).toHaveBeenLastCalledWith(new Map([[3, 'po']]));
    const usar = screen.getByTestId('contas-dividir');
    expect([usar.textContent, usar.hasAttribute('disabled')]).toEqual(['Usar divisão (4 contas)', false]);
    fireEvent.click(usar);
    expect(onDividir).toHaveBeenCalledWith(new Map([[1, 'pn'], [2, 'pv'], [4, 'pb'], [3, 'po']]));
  });

  it('SUGESTAO-ITENS-02 — a aba mostra só o resumo; "Classificar itens ▸" abre o modal (Qtd, fonte 10 — a régua compacta, Cancelar), e o que mudou volta ao reabrir', async () => {
    const onDividir = vi.fn();
    render(<ClassificarItens itens={ITENS.map((i) => ({ ...i, quantidade: '20', unidade: 'SC' }))} classificacoes={CLASSIF} tipoOperacao="2-Saídas"
      contaDeHoje="pn" sugeridas={SUGERIDAS} gravando={false} onDividir={onDividir} aoSalvar sugestoes={SUG} onJuntar={vi.fn()} />);
    expect(screen.getByTestId('contas-frase').textContent).toBe('4 itens em 3 contas · 1 sem conta');
    expect(screen.queryByTestId('contas-linha')).toBeNull();
    fireEvent.click(screen.getByTestId('classificar-itens'));
    const modal = await screen.findByTestId('classificar-itens-modal');
    expect(within(modal).getAllByTestId('contas-linha')[0].textContent).toContain('20 SC');
    expect(within(modal).getAllByTestId('contas-linha')[0].querySelector('td')?.className).toContain('text-[10px]'); /* D1 07:12: a régua compacta (10/20) */
    fireEvent.click(within(modal).getByTestId('pergunta-3-obra'));
    fireEvent.click(within(modal).getByTestId('contas-cancelar'));
    expect(screen.getByTestId('contas-frase').textContent).toBe('4 itens em 4 contas');
    fireEvent.click(screen.getByTestId('classificar-itens'));
    expect(within(await screen.findByTestId('classificar-itens-modal')).getByTestId('origem-do-item-3').textContent).toBe('você trocou');
  });

  it('"Juntar tudo numa conta ▾" abre na de MAIOR valor (Q2) e põe todos os itens nela', async () => {
    const { onJuntar } = montar();
    fireEvent.keyDown(screen.getByTestId('contas-juntar'), { key: 'Enter' });
    const menu = await screen.findByRole('menu');
    const opcoes = within(menu).getAllByRole('menuitem').map((o) => o.textContent);
    expect(opcoes[0]).toBe('Nutrição Engorda · R$ 9.600,00');
    fireEvent.click(within(menu).getAllByRole('menuitem')[0]);
    expect(onJuntar).toHaveBeenCalledWith('pn');
    expect(screen.getByTestId('contas-frase').textContent).toBe('Todos os itens estão na mesma conta: não há o que dividir.');
  });

  it('SUGESTAO-ITENS-02 — "Juntar ▾" termina em "Escolher outra conta…": o plano INTEIRO abre já e a escolhida junta tudo', async () => {
    const { onJuntar } = montar();
    fireEvent.keyDown(screen.getByTestId('contas-juntar'), { key: 'Enter' });
    const menu = await screen.findByRole('menu');
    const outra = within(menu).getByTestId('contas-juntar-outra-conta');
    expect(outra.textContent).toBe('Escolher outra conta… (o plano inteiro)');
    fireEvent.click(outra);
    expect(await screen.findByTestId('contas-juntar-outra')).toBeTruthy();
    /* a lista abre JÁ (sem clicar no gatilho), com a busca e a barra de atividade do seletor de sempre */
    expect(await screen.findByPlaceholderText('Buscar subcentro...')).toBeTruthy();
    fireEvent.click(await screen.findByRole('button', { name: /Investimento em Cercas Pecuária/ }));
    expect(onJuntar).toHaveBeenCalledWith('po');
  });

  it('BUG-01: `todasNaConta` (sem divisão) põe TODOS os itens na conta do lançamento, inclusive o que perguntaria; "Usar divisão" some e volta ao trocar um item', () => {
    montar({ todasNaConta: 'pn' });
    for (const n of [1, 2, 3, 4]) expect(within(screen.getByTestId(`conta-do-item-${n}`)).getByRole('combobox').textContent).toContain('Nutrição Engorda');
    expect(screen.getByTestId('origem-do-item-2').textContent).toBe('a do lançamento (sugestão: Vacinas e Vermífugos)');
    expect(screen.getByTestId('origem-do-item-1').textContent).toBe('a do lançamento');
    expect(screen.queryByTestId('contas-total-a-decidir')).toBeNull();
    expect(screen.getByTestId('contas-dividir').className).toContain('invisible');
    fireEvent.click(screen.getByTestId('pergunta-3-obra'));
    expect(screen.getByTestId('contas-dividir').className).not.toContain('invisible');
  });

  /* NF 7.611 (Gabriel 28/11 08:18, Santa Rita: 37 itens, 20 sem conta) — o "Total por conta" reservava 1 linha por conta + 1 por item sem conta
     (~750px) e a lista dos itens ficava com altura ZERO no modal: só o total aparecia. A reserva tem teto; os 37 itens são linhas. */
  it('NF 7.611 — 37 itens com 20 sem conta: as 37 linhas existem e o Total por conta tem altura de no máximo 5 contas (não espreme os itens)', async () => {
    const itens = Array.from({ length: 37 }, (_x, k) => ({ nItem: k + 1, descricao: `MATERIAL SINTETICO ${k + 1}`, liquidoCent: 7600 + k }));
    const sug = itens.map((i) => (i.nItem <= 17 ? s(i.nItem, ['pn', 'pv', 'pb', 'pm'][i.nItem % 4], 'x', 'família') : s(i.nItem, null, null, null)));
    const sugeridas = new Map(sug.filter((x) => x.planoContaId).map((x) => [x.nItem, x.planoContaId ?? '']));
    render(<ClassificarItens itens={itens} classificacoes={CLASSIF} tipoOperacao="2-Saídas" contaDeHoje="pn" sugeridas={sugeridas} gravando={false}
      onDividir={vi.fn()} aoSalvar sugestoes={sug} onJuntar={vi.fn()} />);
    fireEvent.click(screen.getByTestId('classificar-itens'));
    const modal = await screen.findByTestId('classificar-itens-modal');
    expect(within(modal).getAllByTestId('contas-linha')).toHaveLength(37);
    const total = within(modal).getByTestId('contas-total-por-conta');
    /* modal (D1 07:12, régua compacta): cabeçalho 22 + 5 contas × 21 + o "Total da nota" 21 = 148px (a linha de 20 + a borda) — nunca as 24 linhas (22 + 24 × 21 + 21 = 547px) */
    expect(MAX_LINHAS_DO_TOTAL).toBe(5);
    expect(total.style.height).toBe('148px');
    expect(total.style.minHeight).toBe('');
    expect(within(total).getByTestId('contas-total-sem-conta').textContent).toContain('20');
    expect(within(total).getByTestId('contas-total-da-nota').textContent).toContain('37');
  });
  it('sem `sugestoes` a vista é a de antes (sem as colunas novas, sem total, sem Juntar)', () => {
    render(<ContasDosItens itens={ITENS} classificacoes={CLASSIF} tipoOperacao="2-Saídas" contaDeHoje="pn" sugeridas={new Map()} gravando={false} onDividir={vi.fn()} aoSalvar />);
    expect(screen.queryByText('Obra ou manutenção?')).toBeNull();
    expect(screen.queryByTestId('contas-total-por-conta')).toBeNull();
    expect(screen.queryByTestId('contas-juntar')).toBeNull();
    /* CLASSIFICAR-ITENS 07:24: sem conta escolhida tudo vai na do lançamento (1 conta) — o "em 2 contas" de antes era falso (era "no mínimo 2") */
    expect(screen.getByTestId('contas-dividir').textContent).toBe('Dividir ao salvar');
  });
});

/* CLASSIFICAR-ITENS 07:24 (Gabriel, "outro erro!!!") — todos os itens numa conta só, diferente da do lançamento, NÃO é divisão: o botão vira
   "Usar esta conta" (habilitado, pela porta do Juntar) — o operador nunca fica preso. Dados INVENTADOS (o cabo de 268,00 da nota do print). */
describe('todos os itens numa conta só, diferente da do lançamento', () => {
  const CABO = [{ nItem: 1, descricao: 'CABO FLEXIVEL SINTETICO 2,5MM', liquidoCent: 26800 }];
  const TRES = [...CABO, { nItem: 2, descricao: 'FITA ISOLANTE', liquidoCent: 1500 }, { nItem: 3, descricao: 'DISJUNTOR 20A', liquidoCent: 4200 }];
  const montarComo = (itens: typeof TRES, sugeridas: Map<number, string>) => {
    const onDividir = vi.fn(); const onJuntar = vi.fn();
    render(<ContasDosItens itens={itens} classificacoes={CLASSIF} tipoOperacao="2-Saídas" contaDeHoje="pn" sugeridas={sugeridas} gravando={false}
      onDividir={onDividir} aoSalvar onJuntar={onJuntar} variante="modal" />);
    return { onDividir, onJuntar };
  };
  it('1 item trocado de conta: "Usar esta conta" habilitado, aplica pela porta do Juntar e a frase diz o que faz', () => {
    const { onJuntar, onDividir } = montarComo(CABO, new Map([[1, 'pm']]));
    const usar = screen.getByTestId('contas-dividir');
    expect([usar.textContent, usar.hasAttribute('disabled'), usar.getAttribute('aria-hidden')]).toEqual(['Usar esta conta', false, null]);
    expect(screen.getByTestId('contas-frase').textContent).toContain('Todos os itens em Manutenção de Cercas Pecuária');
    fireEvent.click(usar);
    expect(onJuntar).toHaveBeenCalledWith('pm');
    expect(onDividir).not.toHaveBeenCalled();
  });
  it('N itens todos trocados para a mesma conta: também "Usar esta conta"', () => {
    const { onJuntar } = montarComo(TRES, new Map([[1, 'pm'], [2, 'pm'], [3, 'pm']]));
    fireEvent.click(screen.getByTestId('contas-dividir'));
    expect(onJuntar).toHaveBeenCalledWith('pm');
  });
  it('N itens em 2 contas: "Usar divisão (2 contas)" — o número de verdade', () => {
    const { onDividir } = montarComo(TRES, new Map([[1, 'pm'], [2, 'pn'], [3, 'pn']]));
    const usar = screen.getByTestId('contas-dividir');
    expect([usar.textContent, usar.hasAttribute('disabled')]).toEqual(['Usar divisão (2 contas)', false]);
    fireEvent.click(usar);
    expect(onDividir).toHaveBeenCalled();
  });
  it('o resumo e o título dizem "1 item" (nunca "1 itens")', () => {
    render(<ClassificarItens itens={CABO} classificacoes={CLASSIF} tipoOperacao="2-Saídas" contaDeHoje="pn" sugeridas={new Map([[1, 'pm']])}
      gravando={false} onDividir={vi.fn()} aoSalvar onJuntar={vi.fn()} />);
    expect(screen.getByTestId('contas-frase').textContent).toMatch(/^1 item em 1 conta/);
  });
});
