/** CONTADOR-CONTATOS-01 — Cadastros › Contabilidade (a tela). Dados FICTÍCIOS, banco em memória. */
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Contabilidade } from './ContabilidadeTela';
import { AREAS_FICTICIAS, contabilEmMemoria } from '@/lib/contabil/contabilFicticio';

const montar = () => {
  const api = contabilEmMemoria({ escritorio: null, contatos: [], areas: AREAS_FICTICIAS });
  render(<Contabilidade clienteId="cli" clienteNome="Cliente Teste" api={api} />);
  return api;
};

describe('Cadastros › Contabilidade', () => {
  it('sem escritório: "—" e "+ Cadastrar"; cadastra SEM CNPJ (D1) e o quadro mostra', async () => {
    const api = montar();
    fireEvent.click(await screen.findByTestId('contabilidade-editar-escritorio'));
    expect(screen.getByTestId('contabilidade-editar-escritorio').textContent).toBe('+ Cadastrar');
    fireEvent.change(screen.getByTestId('escritorio-nome'), { target: { value: 'Escritório Teste' } });
    fireEvent.change(screen.getByTestId('escritorio-cidade'), { target: { value: 'Cidade Teste' } });
    fireEvent.click(screen.getByTestId('escritorio-salvar'));
    await waitFor(() => expect(within(screen.getByTestId('contabilidade-escritorio')).getByText('Escritório Teste')).toBeTruthy());
    expect(api.estado().escritorio?.documento).toBeNull();
  });
  it('+ Contato: e-mail inválido = a frase do banco NO MODAL (nunca toast); com áreas (várias) grava e a linha mostra os chips', async () => {
    const api = montar();
    fireEvent.click(await screen.findByTestId('contabilidade-novo-contato'));
    fireEvent.change(screen.getByTestId('contato-nome'), { target: { value: 'Fulano' } });
    fireEvent.change(screen.getByTestId('contato-email'), { target: { value: 'fulano@x' } });
    fireEvent.click(screen.getByTestId('contato-area-rebanho')); fireEvent.click(screen.getByTestId('contato-area-ir'));
    expect(screen.getByTestId('contato-area-rebanho').getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByTestId('contato-salvar'));
    await waitFor(() => expect(screen.getByTestId('contato-frase').textContent).toBe('E-mail do contato inválido.'));
    fireEvent.change(screen.getByTestId('contato-email'), { target: { value: 'fulano@escritorio.test' } });
    fireEvent.click(screen.getByTestId('contato-salvar'));
    await waitFor(() => expect(screen.getAllByTestId('contabilidade-contato')).toHaveLength(1));
    expect(screen.getByTestId('contabilidade-contato').textContent).toMatch(/FulanoRebanho \/ declaração ao órgão · IR \/ ITR \/ LCDPRfulano@escritorio\.test/);
    expect(api.estado().contatos[0].areas).toEqual(['rebanho', 'ir']);
  });
  it('Inativar não apaga: a linha fica, marcada "inativo", e o rodapé do quadro conta', async () => {
    const api = contabilEmMemoria({ escritorio: null, areas: AREAS_FICTICIAS,
      contatos: [{ id: 'c1', nome: 'Fulano', email: 'f@x.test', fone: null, areas: ['rebanho'], ativo: true }] });
    render(<Contabilidade clienteId="cli" clienteNome="Cliente Teste" api={api} />);
    fireEvent.click(await screen.findByTestId('contabilidade-editar-contato'));
    fireEvent.click(screen.getByTestId('contato-ativo'));
    await waitFor(() => expect(screen.getByTestId('contabilidade-contato').textContent).toMatch(/Fulano · inativo/));
    expect(api.estado().contatos).toHaveLength(1);
    expect(screen.getByTestId('contabilidade-contatos').textContent).toMatch(/1 inativo/);
  });
});
