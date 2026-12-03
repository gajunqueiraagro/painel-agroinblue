/**
 * UI-DROPDOWN-PADRAO-01 — um padrão só para todo menu aberto: o painel OPACO (`MENU_PALETA`) e o item de 22px / 10px
 * (`MENU_ITEM`), num dono só (`menuPadrao.ts`), aplicados pelos quatro componentes de menu e pelos campos com busca.
 *
 * ⚠ O jsdom NÃO PINTA: aqui se prova o CONTRATO das classes (o item de cada componente leva text-[9.5px] e min-h-[20px]; o
 *   painel leva bg-zinc-600 sem alpha e sem backdrop-blur, texto branco — UI-DROPDOWN-PADRAO-01-fix1). A cor e a altura renderizadas vão no relatório, medidas com
 *   `getComputedStyle` sobre fundo branco e sobre o navy.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen, fireEvent } from '@testing-library/react';
import { MENU_PALETA, MENU_ITEM, MENU_ROTULO, MENU_REALCE, MENU_ESCOLHIDO, MENU_BUSCA } from '@/components/ui/menuPadrao';
import { COMBOBOX_PALETA } from '@/components/ui/command';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from '@/components/ui/select';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuLabel,
  DropdownMenuCheckboxItem,
} from '@/components/ui/dropdown-menu';
import { Command, CommandList, CommandItem, CommandGroup } from '@/components/ui/command';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { FavorecidoSelect } from '@/components/shared/FavorecidoSelect';

beforeEach(() => {
  /* o cmdk mede a lista com ResizeObserver, que o jsdom não tem */
  globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  Element.prototype.scrollIntoView = () => {};
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.releasePointerCapture = () => {};
});

const classes = (el: Element | null) => (el?.getAttribute('class') ?? '').split(/\s+/);
/** O item tem a medida do padrão e NÃO tem a de antes. */
function temMedidaDoPadrao(el: Element | null) {
  const c = classes(el);
  /* UI-DROPDOWN-PADRAO-02 (02/12, régua do CPR): o item 24px a 10 (era 20 / 9,5) */
  expect(c).toContain('text-[10px]');
  expect(c).toContain('min-h-[24px]');
  expect(c).not.toContain('text-[12px]');
  expect(c).not.toContain('text-[9.5px]');
  expect(c).not.toContain('min-h-[26px]');
  expect(c).not.toContain('min-h-[22px]');
}
/** O painel é a paleta opaca. */
function temPaletaOpaca(el: Element | null) {
  const cls = el?.getAttribute('class') ?? '';
  expect(classes(el)).toContain('bg-zinc-600');
  expect(cls).not.toMatch(/bg-zinc-800\b/);
  expect(cls).not.toMatch(/backdrop-blur/);
  expect(cls).not.toMatch(/bg-zinc-950\//);
}

describe('as constantes — um dono só', () => {
  it('a paleta é opaca (zinc-600, texto branco — fix1), o item é 24px / 10px (UI-DROPDOWN-PADRAO-02), o rótulo é 9,5px', () => {
    expect(MENU_PALETA).toBe('border-zinc-500/40 bg-zinc-600 text-white');
    /* o FUNDO não tem alpha (a borda tem, de propósito) e não há desfoque */
    expect(MENU_PALETA).not.toMatch(/\bbg-\S+\/\d|backdrop/);
    expect(MENU_ITEM).toBe('min-h-[24px] px-2 py-[4px] text-[10px] leading-[16px]');
    expect(MENU_ROTULO).toBe('text-[9.5px] font-medium text-zinc-200');
    /* o realce num dono só: destacado zinc-700, escolhido zinc-700/60 */
    expect(MENU_REALCE).toBe('bg-zinc-700');
    expect(MENU_ESCOLHIDO).toBe('bg-zinc-700/60');
    expect(MENU_BUSCA).toBe('bg-zinc-700 text-[10px] text-white placeholder:text-zinc-300');
    /* o nome antigo continua, valendo o dono novo — os importadores não quebram */
    expect(COMBOBOX_PALETA).toBe(MENU_PALETA);
  });
});

describe('os quatro componentes aplicam o padrão', () => {
  it('Select: o painel opaco, o item 24/10 (com o recuo do check) e o rótulo', () => {
    render(
      <Select open value="a">
        <SelectTrigger><SelectValue /></SelectTrigger>
        <SelectContent data-testid="painel-select">
          <SelectGroup>
            <SelectLabel>Grupo</SelectLabel>
            <SelectItem value="a">Alfa</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>,
    );
    temPaletaOpaca(screen.getByTestId('painel-select'));
    const item = screen.getByRole('option', { name: 'Alfa' });
    temMedidaDoPadrao(item);
    expect(classes(item)).toContain('pl-8');
    expect(classes(screen.getByText('Grupo'))).toContain('text-zinc-200');
  });

  it('DropdownMenu: o painel opaco, o item e o item de checkbox 24/10, o rótulo', () => {
    render(
      <DropdownMenu open>
        <DropdownMenuTrigger>abrir</DropdownMenuTrigger>
        <DropdownMenuContent data-testid="painel-dropdown">
          <DropdownMenuLabel>Ações</DropdownMenuLabel>
          <DropdownMenuItem>Abrir OC</DropdownMenuItem>
          <DropdownMenuCheckboxItem checked>Marcado</DropdownMenuCheckboxItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    temPaletaOpaca(screen.getByTestId('painel-dropdown'));
    temMedidaDoPadrao(screen.getByRole('menuitem', { name: 'Abrir OC' }));
    temMedidaDoPadrao(screen.getByRole('menuitemcheckbox', { name: 'Marcado' }));
    expect(classes(screen.getByText('Ações'))).toContain('text-zinc-200');
  });

  it('Command: a caixa opaca e o item 24/10', () => {
    render(
      <Command data-testid="painel-command">
        <CommandList><CommandGroup><CommandItem>Fornecedor X</CommandItem></CommandGroup></CommandList>
      </Command>,
    );
    temPaletaOpaca(screen.getByTestId('painel-command'));
    temMedidaDoPadrao(screen.getByRole('option', { name: 'Fornecedor X' }));
  });

  it('SearchableSelect: o painel opaco (pela constante do command.tsx) e o item 24/10', async () => {
    render(<SearchableSelect value="__all__" onValueChange={() => {}} placeholder="Buscar..."
      options={[{ value: 'a', label: 'Amanda Montes Camargo' }]} />);
    fireEvent.click(screen.getByRole('button', { name: /Todos|Buscar|Selecione/ }));
    const painel = await screen.findByTestId('searchable-select-painel');
    temPaletaOpaca(painel);
    temMedidaDoPadrao(screen.getByTitle('Amanda Montes Camargo').closest('button'));
  });
});

describe('campos com busca — o item no padrão e o texto do gatilho à esquerda', () => {
  const FORN = [{ id: 'f1', nome: 'Luis Paulo Carvalho da Silva — fornecedor de nome bem longo', ativo: true }];

  it('FavorecidoSelect: o gatilho tem o span min-w-0 flex-1 truncate text-left; o item é 24/10', () => {
    render(<FavorecidoSelect value="f1" onChange={() => {}} fornecedores={FORN} search="" onSearchChange={() => {}} />);
    const gatilho = screen.getByRole('combobox');
    const span = gatilho.querySelector('span');
    for (const c of ['min-w-0', 'flex-1', 'truncate', 'text-left']) expect(classes(span)).toContain(c);
    fireEvent.click(gatilho);
    temMedidaDoPadrao(screen.getByTitle(FORN[0].nome).closest('button'));
  });

  it('PlanoSubcentroSelect e FornecedorSelect: o mesmo span no gatilho (inspeção do fonte)', () => {
    const plano = readFileSync(resolve(__dirname, '../shared/PlanoSubcentroSelect.tsx'), 'utf8');
    expect(plano).toMatch(/<span className="min-w-0 flex-1 truncate text-left" title=\{value \|\| undefined\}>/);
    const forn = readFileSync(resolve(__dirname, '../shared/FornecedorSelect.tsx'), 'utf8');
    expect(forn).toMatch(/<span className="min-w-0 flex-1 truncate text-left">\s*\{fornecedorSelecionado\?\.nome \?\? placeholder\}/);
    /* e o item do subcentro vem da medida do padrão, não de uma régua escrita no componente */
    expect(plano).toContain('MENU_ITEM,');
  });
});

/* ═══ UI-DROPDOWN-PADRAO-01-fix1 — o realce e o secundário num dono só ═════════════════════════════════════════════ */
describe('nenhum componente de menu escreve o realce ou o fundo escuro em literal (fix1)', () => {
  const ARQUIVOS = [
    'select.tsx', 'dropdown-menu.tsx', 'command.tsx', 'searchable-select.tsx',
    '../shared/FavorecidoSelect.tsx', '../shared/FornecedorSelect.tsx', '../shared/PlanoSubcentroSelect.tsx',
  ];
  /* só o código: os comentários contam a história (zinc-700/800 de antes) e não pintam nada */
  const semComentario = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

  it('os 7 arquivos: sem bg-zinc-700/800/900, sem text-zinc-100/400, sem sky-300/amber-500 — e todos importam do dono', () => {
    for (const a of ARQUIVOS) {
      const fonte = readFileSync(resolve(__dirname, a), 'utf8');
      const codigo = semComentario(fonte);
      expect(codigo, a).not.toMatch(/\bbg-zinc-(700|800|900)\b/);
      expect(codigo, a).not.toMatch(/\btext-zinc-400\b/);
      /* o texto do item herda o BRANCO da paleta: nenhum componente o pinta por cima */
      expect(codigo, a).not.toMatch(/\btext-zinc-100\b/);
      expect(codigo, a).not.toMatch(/\b(sky-300|amber-500)\b/);
      expect(fonte, a).toMatch(/from ['"]@\/components\/ui\/menuPadrao['"]/);
    }
  });

  it('a busca de menu sai de MENU_BUSCA; o vazio e o secundário, de MENU_VAZIO / MENU_SECUNDARIO', () => {
    const cmd = readFileSync(resolve(__dirname, 'command.tsx'), 'utf8');
    expect(cmd).toContain('MENU_BUSCA,');
    expect(cmd).toContain('MENU_VAZIO');
    expect(cmd).toContain('MENU_REALCE_SELECIONADO,');
    const ss = readFileSync(resolve(__dirname, 'searchable-select.tsx'), 'utf8');
    expect(ss).toContain("dense && 'sticky top-0 z-10 bg-zinc-600'");
  });
});

import { ALTURA_DA_LISTA } from '@/components/ui/menuPadrao';
describe('UI-DROPDOWN-PADRAO-02 — ≥ 12 itens visíveis em TODA lista (a Morte › Categoria mostrava 5)', () => {
  it('a altura da lista é uma só (320px = 12 × 24 + um rótulo de grupo + folga; Chat 03/12 10:50: 296 mostrava 11 com o rótulo) e os 3 componentes a usam; nenhum ficou no 120/224 antigo', () => {
    expect(ALTURA_DA_LISTA).toBe('max-h-[320px]');
    for (const arq of ['searchable-select.tsx', 'command.tsx', 'select.tsx', '../shared/PlanoSubcentroSelect.tsx']) {
      const f = readFileSync(resolve(__dirname, arq), 'utf8');
      expect(f, arq).toContain('ALTURA_DA_LISTA');
      /* nenhuma CLASSE (entre aspas) com a altura antiga; os comentários podem citá-la */
      expect(f, arq).not.toMatch(/["'][^"'\n]*\b(max-h-\[120px\]|max-h-56)[^"'\n]*["']/);
    }
  });
});

import { ALTURA_DA_LISTA_NO_POPOVER, ALTURA_DA_LISTA_SO_BUSCA } from '@/components/ui/menuPadrao';
describe('FIN-FILTROS-03 — a lista num Popover nunca sai da tela (a 1126×579 o painel do Fornecedor abria a y = −79)', () => {
  it('os mesmos 320px, mas no máximo o espaço que o Radix diz haver menos a cabeça (busca + "Marcar todos"); o SelectMultiplo e o SearchableSelect a usam', () => {
    expect(ALTURA_DA_LISTA_NO_POPOVER).toBe('max-h-[min(320px,calc(var(--radix-popover-content-available-height)_-_64px))]');
    expect(readFileSync(resolve(__dirname, 'select-multiplo.tsx'), 'utf8')).toMatch(/className=\{cn\('overflow-y-auto[^)]*ALTURA_DA_LISTA_NO_POPOVER/);
    /* com SÓ a busca em cima, a folga é menor (Chat 03/12 10:50: Morte › Motivo mostrava 11 dos 12) */
    expect(ALTURA_DA_LISTA_SO_BUSCA).toBe('max-h-[min(320px,calc(var(--radix-popover-content-available-height)_-_36px))]');
    expect(readFileSync(resolve(__dirname, 'searchable-select.tsx'), 'utf8')).toMatch(/className=\{cn\('overflow-y-auto', ALTURA_DA_LISTA_SO_BUSCA/);
  });
});

describe('UI-DROPDOWN-PADRAO (Chat 03/12 10:50) — o Fornecedor do lançamento (FavorecidoSelect) na altura de toda lista', () => {
  it('a lista usa ALTURA_DA_LISTA_NO_POPOVER (era max-h-56 = 224px) e a linha "CNPJ · Cidade/UF" vai a 9px', () => {
    const f = readFileSync(resolve(__dirname, '../shared/FavorecidoSelect.tsx'), 'utf8');
    expect(f).toContain('<div className={cn("overflow-y-auto p-1", ALTURA_DA_LISTA_SO_BUSCA)} data-testid="favorecido-lista">');
    expect(f).not.toMatch(/["'][^"'\n]*\bmax-h-56\b[^"'\n]*["']/);
    expect(f).toContain('data-testid="favorecido-linha-da-opcao" className={cn("flex min-w-0 gap-1 text-[9px] leading-[10px]", MENU_SECUNDARIO)}');
  });
});
