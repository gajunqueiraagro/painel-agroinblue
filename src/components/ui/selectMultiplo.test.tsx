import { describe, it, expect, beforeEach } from 'vitest';
import { useState } from 'react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { SelectMultiplo } from '@/components/ui/select-multiplo';
import { MENU_ITEM_LISTA, MENU_BUSCA_LISTA } from '@/components/ui/menuPadrao';

/* FIN-FILTROS-02 + UI-DROPDOWN-PADRAO-01 (mock v1 aprovado 02/12 13:34) — o seletor múltiplo: abrir, buscar, marcar, o campo não cresce. */
beforeEach(() => {
  Element.prototype.scrollIntoView = () => {};
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.releasePointerCapture = () => {};
});

const OPCOES = [
  { value: 'a', label: 'Inpasa Agroindustrial', hint: '12 lanç.' }, { value: 'b', label: 'Iguaçu Máquinas', hint: '11 lanç.' },
  { value: 'c', label: 'Semecat', hint: '4 lanç.' }, { value: 'd', label: 'Ponto Inpar Peças' },
];

function Host({ inicio = [] as string[] }) {
  const [v, setV] = useState<string[]>(inicio);
  return <SelectMultiplo testid="forn" valores={v} onValoresChange={setV} opcoes={OPCOES} plural="fornecedores" />;
}

describe('SelectMultiplo', () => {
  it('abre com a busca focada, busca sem acento, marca 2: o campo diz "2 fornecedores" e o title tem os nomes', () => {
    render(<Host />);
    expect(screen.getByTestId('forn-rotulo').textContent).toBe('Todos');
    fireEvent.click(screen.getByTestId('forn-gatilho'));
    const busca = screen.getByTestId('forn-busca');
    expect(document.activeElement).toBe(busca);
    fireEvent.change(busca, { target: { value: 'iguacu' } });
    const lista = screen.getByTestId('forn-lista');
    expect(within(lista).getAllByRole('option').map((o) => o.textContent)).toEqual(['Iguaçu Máquinas11 lanç.']);
    fireEvent.click(within(lista).getByRole('option'));
    fireEvent.change(busca, { target: { value: 'inp' } });
    fireEvent.click(within(screen.getByTestId('forn-lista')).getByTitle('Inpasa Agroindustrial'));
    expect(screen.getByTestId('forn-rotulo').textContent).toBe('2 fornecedores');
    expect(screen.getByTestId('forn-gatilho').getAttribute('title')).toBe('Inpasa Agroindustrial · Iguaçu Máquinas');
  });
  it('os marcados no topo com a linha separando; Marcar todos (N) e Limpar', () => {
    render(<Host inicio={['c']} />);
    expect(screen.getByTestId('forn-rotulo').textContent).toBe('Semecat');
    fireEvent.click(screen.getByTestId('forn-gatilho'));
    const ops = within(screen.getByTestId('forn-lista')).getAllByRole('option');
    expect(ops.map((o) => o.getAttribute('data-marcado'))).toEqual(['sim', 'nao', 'nao', 'nao']);
    expect(ops[0].querySelector('[data-reticencias-com-title]')?.getAttribute('title')).toBe('Semecat');
    expect(screen.getByTestId('forn-separador')).toBeTruthy();
    expect(screen.getByTestId('forn-marcar-todos').textContent).toBe('Marcar todos (4)');
    fireEvent.click(screen.getByTestId('forn-marcar-todos'));
    expect(screen.getByTestId('forn-rotulo').textContent).toBe('4 fornecedores');
    fireEvent.click(screen.getByTestId('forn-limpar'));
    expect(screen.getByTestId('forn-rotulo').textContent).toBe('Todos');
  });
  it('o ✕ do campo limpa tudo e tem o lugar reservado (invisível sem escolha)', () => {
    render(<Host inicio={['a', 'b']} />);
    fireEvent.click(screen.getByTestId('forn-limpar-campo'));
    expect(screen.getByTestId('forn-rotulo').textContent).toBe('Todos');
    expect(screen.getByTestId('forn-limpar-campo').className).toContain('invisible');
  });
  it('a medida do padrão novo: item 10px em 24px (a régua do CPR, 18:49), busca 10px de 24px (FIN-FILTROS-03), lista de ~12 itens (ALTURA_DA_LISTA)', () => {
    expect(MENU_ITEM_LISTA).toBe('h-6 min-h-[24px] px-2 text-[10px] leading-[16px]');
    expect(MENU_BUSCA_LISTA).toContain('text-[10px]');
    render(<Host />);
    fireEvent.click(screen.getByTestId('forn-gatilho'));
    expect(within(screen.getByTestId('forn-lista')).getAllByRole('option')[0].className).toContain('text-[10px]');
    expect(screen.getByTestId('forn-lista').className).toContain('max-h-[min(296px,calc(var(--radix-popover-content-available-height)_-_64px))]');
    expect(screen.getByTestId('forn-busca').className).toContain('h-6');
  });
});

describe('a ligação em Lançamentos (lida da fonte)', () => {
  const tela = readFileSync(resolve(__dirname, '../../pages/FinanceiroV2Tab.tsx'), 'utf8');
  it('Status e Fornecedor no SelectMultiplo; o vazio é Todos; o salvo segue texto', () => {
    expect(tela).toContain('<SelectMultiplo testid="filtro-status" valores={statusSelecionados} plural="selecionados"');
    expect(tela).toContain('onValoresChange={(v) => setStatusSelecionados(v.filter(isStatusFiltroFinanceiro))}');
    expect(tela).toContain('<SelectMultiplo testid="filtro-fornecedor" valores={fornecedoresEscolhidos} plural="fornecedores"');
    expect(tela).toContain('onValoresChange={(v) => setFornecedorFiltro(filtroDaLista(v))}');
    expect(tela).toContain('const fornecedoresEscolhidos = useMemo(() => listaDoFiltro(fornecedorFiltro), [fornecedorFiltro]);');
    expect(tela).toContain("const fornecedorUnico = fornecedoresEscolhidos.length === 1 ? fornecedoresEscolhidos[0] : '__all__';");
    expect(tela).toContain("texto: fornecedoresEscolhidos.length > 1 ? String(fornecedoresEscolhidos.length) : (fornecedoresMap.get(fornecedorUnico) ?? '—'),");
  });
});

/* FIN-FILTROS-03 adendo (Chat 08:12) — "CNPJ · Cidade/UF" na MESMA linha do nome, a 9px apagado, cortando junto com "…" e o inteiro no title */
describe('SelectMultiplo — o detalhe na mesma linha', () => {
  it('o detalhe vem logo depois do nome, dentro do MESMO span que corta (o title é o inteiro), a 9px; o item segue com 24px', () => {
    const OP = [{ value: 'x', label: 'Agropecuária Exemplo Ltda', detalhe: '12.345.678/0001-90 · Dourados/MS', hint: '3 lanç.',
      titulo: 'Agropecuária Exemplo Ltda · 12.345.678/0001-90 · Dourados/MS' }];
    render(<SelectMultiplo testid="fd" valores={[]} onValoresChange={() => {}} opcoes={OP} plural="fornecedores" />);
    fireEvent.click(screen.getByTestId('fd-gatilho'));
    const item = within(screen.getByTestId('fd-lista')).getByRole('option');
    const det = screen.getByTestId('fd-detalhe');
    expect(det.textContent).toBe(' · 12.345.678/0001-90 · Dourados/MS');
    expect(det.className).toContain('text-[9px]');
    const corta = det.parentElement;
    expect(corta?.className).toContain('truncate');
    expect(corta?.getAttribute('title')).toBe('Agropecuária Exemplo Ltda · 12.345.678/0001-90 · Dourados/MS');
    /* o texto visível É o title (o gate confere o "…" contra o title): o separador " · " é texto, não espaço de CSS */
    expect(corta?.textContent).toBe(corta?.getAttribute('title'));
    expect(item.className).toContain('h-6');
  });
});

/* REGRA SOBERANA (Gabriel 03/12 08:23, Chat 09:00) — LISTA ABERTA NÃO SE DESLOCA: marcar o 5º não move nada; os marcados sobem SÓ ao reabrir */
describe('SelectMultiplo — nada se desloca com a lista aberta', () => {
  const MUITAS = Array.from({ length: 12 }, (_, i) => ({ value: `v${i + 1}`, label: `Opção ${String(i + 1).padStart(2, '0')}` }));
  function Varias() {
    const [v, setV] = useState<string[]>([]);
    return <SelectMultiplo testid="nd" valores={v} onValoresChange={setV} opcoes={MUITAS} plural="opções" />;
  }
  const rotulos = () => within(screen.getByTestId('nd-lista')).getAllByRole('option').map((o) => o.textContent);
  it('abrir, marcar o 5º: o 5º continua na posição 5, a ordem e a rolagem iguais; fechar e abrir: o marcado no topo', () => {
    render(<Varias />);
    fireEvent.click(screen.getByTestId('nd-gatilho'));
    const antes = rotulos();
    const lista = screen.getByTestId('nd-lista');
    lista.scrollTop = 40;
    fireEvent.click(within(lista).getAllByRole('option')[4]);
    expect(rotulos()).toEqual(antes);
    expect(within(screen.getByTestId('nd-lista')).getAllByRole('option')[4].getAttribute('aria-selected')).toBe('true');
    expect(screen.getByTestId('nd-lista').scrollTop).toBe(40);
    expect(screen.queryByTestId('nd-separador')).toBeNull();   // nenhum separador aparece com a lista aberta
    fireEvent.click(within(screen.getByTestId('nd-lista')).getAllByRole('option')[8]);   // desmarcar/marcar outro: idem
    expect(rotulos()).toEqual(antes);
    fireEvent.keyDown(screen.getByTestId('nd-busca'), { key: 'Escape' });   // fecha
    expect(screen.queryByTestId('nd-lista')).toBeNull();
    fireEvent.click(screen.getByTestId('nd-gatilho'));                       // reabre: a foto nova
    const depois = rotulos();
    expect(depois.slice(0, 2)).toEqual(['Opção 05', 'Opção 09']);
    expect(screen.getByTestId('nd-separador')).toBeTruthy();
  });
});
