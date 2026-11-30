/**
 * UI-ATUALIZANDO-01 — a tela já aberta nunca vira tela branca: reler clientes/fazendas deixa a tela montada sob o véu (50% + blur
 * 1,5px), com a MESMA peça da abertura ("Atualizando…", 12px semibold). A troca de cliente (fazenda zerada) e a 1ª carga = a abertura.
 * As telas pesadas são marcadores: aqui se prova a REGRA, a PEÇA e o ROTEADOR.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { render, screen, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { estadoDaAbertura, useAtualizando, VeuAtualizando, FRASE_ATUALIZANDO } from './Atualizando';
import { CarregandoAgroinblue } from './LogoAgroinblue';
import AppRouter from '@/AppRouter';

type Ctx = { carregandoCliente: boolean; carregandoFazenda: boolean; fazenda: { id: string } | null; montagens: number };
const ctx = vi.hoisted((): Ctx => ({ carregandoCliente: false, carregandoFazenda: false, fazenda: { id: 'f1' }, montagens: 0 }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'u1' }, loading: false }) }));
vi.mock('@/contexts/ClienteContext', () => ({ useCliente: () => ({ loading: ctx.carregandoCliente, isAdmin: false }) }));
vi.mock('@/contexts/FazendaContext', () => ({ useFazenda: () => ({ fazendaAtual: ctx.fazenda, loading: ctx.carregandoFazenda }) }));
vi.mock('@/pages/AuthPage', () => ({ default: () => <div>tela: login</div> }));
vi.mock('@/pages/FazendaSetup', () => ({ default: () => <div>tela: setup</div> }));
vi.mock('@/pages/CadernoImportTab', () => ({ default: () => <div>tela: caderno</div> }));
vi.mock('@/pages/ResumoOperacionalPage', () => ({ default: () => <div>tela: resumo</div> }));
vi.mock('@/pages/LayoutLab', () => ({ default: () => <div>tela: lab</div> }));
vi.mock('@/v3/V3Index', () => ({ default: () => <div>tela: v3</div> }));
vi.mock('@/v2/pages/V2NaoEncontrada', () => ({ default: () => <div>tela: nao encontrada</div> }));
vi.mock('@/v2/V2Index', async () => {
  const React = await import('react');
  const { useAtualizando: usar } = await import('./Atualizando');
  function V2IndexDeTeste() {
    React.useEffect(() => { ctx.montagens += 1; }, []);
    return <div>tela: sistema · véu {usar() ? 'sim' : 'não'}</div>;
  }
  return { default: V2IndexDeTeste };
});

beforeEach(() => { ctx.carregandoCliente = false; ctx.carregandoFazenda = false; ctx.fazenda = { id: 'f1' }; ctx.montagens = 0; });

describe('estadoDaAbertura', () => {
  it('sem carregar = pronta; 1ª carga = abrindo; já aberto com fazenda = atualizando; já aberto SEM fazenda (troca de cliente) = abrindo', () => {
    expect(estadoDaAbertura({ carregando: false, jaAbriu: false, temFazenda: false })).toBe('pronta');
    expect(estadoDaAbertura({ carregando: false, jaAbriu: true, temFazenda: true })).toBe('pronta');
    expect(estadoDaAbertura({ carregando: true, jaAbriu: false, temFazenda: true })).toBe('abrindo');
    expect(estadoDaAbertura({ carregando: true, jaAbriu: true, temFazenda: true })).toBe('atualizando');
    expect(estadoDaAbertura({ carregando: true, jaAbriu: true, temFazenda: false })).toBe('abrindo');
  });
});

describe('a peça (uma só nos dois estados)', () => {
  it('o véu: 50% + blur 1,5px, por cima (absoluto), role=status, a MESMA peça com "Atualizando…" a 12px semibold', () => {
    render(<VeuAtualizando ativo />);
    const veu = screen.getByTestId('veu-atualizando');
    expect(veu.getAttribute('role')).toBe('status');
    expect(veu.className).toContain('absolute inset-0');
    expect(veu.className).toContain('bg-background/50');
    expect(veu.className).toContain('backdrop-blur-[1.5px]');
    const frase = screen.getByText(FRASE_ATUALIZANDO);
    expect(FRASE_ATUALIZANDO).toBe('Atualizando…');
    expect(frase.className).toContain('text-[12px]');
    expect(frase.className).toContain('font-semibold');
    expect(screen.getByTestId('peca-do-carregando').contains(frase)).toBe(true);
  });
  it('desligado, o véu não existe (nada por cima da tela)', () => {
    render(<VeuAtualizando ativo={false} />);
    expect(screen.queryByTestId('veu-atualizando')).toBeNull();
  });
  it('a abertura usa a MESMA peça (a frase a 12px semibold, D1), abaixo do logo', () => {
    render(<CarregandoAgroinblue frase="Carregando fazendas..." />);
    const abertura = screen.getByTestId('carregando-agroinblue');
    const peca = screen.getByTestId('peca-do-carregando');
    expect(abertura.contains(peca)).toBe(true);
    expect(abertura.contains(screen.getByTestId('logo-agroinblue'))).toBe(true);
    expect(screen.getByText('Carregando fazendas...').className).toContain('text-[12px]');
  });
});

describe('o roteador: reler com a tela aberta NÃO desmonta a tela', () => {
  const abrir = () => render(<MemoryRouter initialEntries={['/']}><AppRouter /></MemoryRouter>);
  it('1ª carga = a abertura (sem a tela)', () => {
    ctx.carregandoCliente = true;
    abrir();
    expect(screen.getByText('Carregando fazendas...')).toBeTruthy();
    expect(screen.queryByText(/tela: sistema/)).toBeNull();
  });
  it('reloadFazendas/reloadClientes com a tela aberta: a tela FICA (1 montagem só), com o véu ligado; ao terminar, o véu sai', () => {
    const r = abrir();
    expect(screen.getByText('tela: sistema · véu não')).toBeTruthy();
    ctx.carregandoFazenda = true;
    act(() => { r.rerender(<MemoryRouter initialEntries={['/']}><AppRouter /></MemoryRouter>); });
    expect(screen.getByText('tela: sistema · véu sim')).toBeTruthy();
    expect(screen.queryByText('Carregando fazendas...')).toBeNull();
    ctx.carregandoFazenda = false; ctx.carregandoCliente = true;
    act(() => { r.rerender(<MemoryRouter initialEntries={['/']}><AppRouter /></MemoryRouter>); });
    expect(screen.getByText('tela: sistema · véu sim')).toBeTruthy();
    ctx.carregandoCliente = false;
    act(() => { r.rerender(<MemoryRouter initialEntries={['/']}><AppRouter /></MemoryRouter>); });
    expect(screen.getByText('tela: sistema · véu não')).toBeTruthy();
    expect(ctx.montagens).toBe(1);
  });
  it('troca de cliente (a fazenda zera): a abertura, de propósito — a tela remonta para não cruzar dado de clientes', () => {
    const r = abrir();
    ctx.fazenda = null; ctx.carregandoFazenda = true;
    act(() => { r.rerender(<MemoryRouter initialEntries={['/']}><AppRouter /></MemoryRouter>); });
    expect(screen.getByText('Carregando fazendas...')).toBeTruthy();
    expect(screen.queryByText(/tela: sistema/)).toBeNull();
  });
});

describe('trava na fonte', () => {
  it('o V2Index desenha o véu sobre a área da tela (depois da section, dentro da âncora relativa), fora do menu e da barra', () => {
    const src = readFileSync('src/v2/V2Index.tsx', 'utf8');
    const iVeu = src.indexOf('<VeuAtualizando ativo={atualizando} />');
    expect(iVeu).toBeGreaterThan(src.indexOf('<BarraSecao'));
    expect(iVeu).toBeGreaterThan(src.indexOf('</section>'));
    expect(src).toContain('const atualizando = useAtualizando();');
    expect(useAtualizando).toBeTypeOf('function');
  });
});
