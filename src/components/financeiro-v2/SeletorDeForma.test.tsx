/** FORMA-PAGAMENTO-PADRAO-01 — o seletor único: o gatilho mostra o NOME do catálogo para a grafia antiga, "valor atual" para fora dele. */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SeletorDeForma, FRASE_FORMAS_SEM_LEITURA } from './SeletorDeForma';
import type { EstadoDasFormas } from '@/hooks/useFormasPagamento';

const estado: { v: EstadoDasFormas } = { v: { formas: [], carregando: false, erro: null } };
vi.mock('@/hooks/useFormasPagamento', () => ({ useFormasPagamento: () => estado.v }));

const FORMAS = [
  { codigo: 'pix', nome: 'PIX', sigla: 'Pix', ordem: 1, cor: '#0d9488', tpagNfe: ['17'], grafias: [] },
  { codigo: 'debito_conta', nome: 'Débito em conta', sigla: 'Déb.', ordem: 5, cor: '#4f46e5', tpagNfe: ['04'], grafias: ['Débito'] },
];
beforeEach(() => { estado.v = { formas: FORMAS, carregando: false, erro: null }; });

describe('SeletorDeForma', () => {
  it('a grafia antiga gravada aparece pelo nome do catálogo', () => {
    render(<SeletorDeForma valor="Débito" aoMudar={vi.fn()} />);
    expect(screen.getByTestId('seletor-de-forma').textContent).toContain('Débito em conta');
  });
  it('vazio = "Nenhuma"; fora do catálogo = o próprio texto (nunca o gatilho vazio)', () => {
    const { unmount } = render(<SeletorDeForma valor={null} aoMudar={vi.fn()} />);
    expect(screen.getByTestId('seletor-de-forma').textContent).toContain('Nenhuma');
    unmount();
    render(<SeletorDeForma valor="Bitcoin" aoMudar={vi.fn()} />);
    expect(screen.getByTestId('seletor-de-forma').textContent).toContain('Bitcoin');
  });
  it('sem catálogo (falhou a leitura): desabilitado, diz que não conseguiu ler, mantém o valor de hoje', () => {
    estado.v = { formas: [], carregando: false, erro: 'rede' };
    render(<SeletorDeForma valor="PIX" aoMudar={vi.fn()} />);
    const g = screen.getByTestId('seletor-de-forma');
    expect(g.hasAttribute('disabled')).toBe(true);
    expect(g.getAttribute('title')).toContain(FRASE_FORMAS_SEM_LEITURA);
    expect(g.textContent).toContain('PIX');
  });
});
