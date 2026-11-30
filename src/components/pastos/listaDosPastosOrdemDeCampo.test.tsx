/**
 * S2 (piloto Fazendas e pastos, Gabriel 29/11) — o modo "Ordem manual" saiu: a ORDEM DE CAMPO se arrasta na própria Lista.
 *   · o ⠿ do cabeçalho põe a lista na ordem gravada (a que chega), sem reordenar por nome;
 *   · a alça de cada pasto só arrasta nessa ordem (em outra, desligada, com a frase do que fazer);
 *   · o ⋯ da linha inativa/reativa (o interruptor que morava no cartão).
 * Dado SINTÉTICO.
 */
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { ListaDosPastos } from './ListaDosPastos';
import { FICHA_VAZIA, type FichaNaLista, type PastoDaLista } from '@/lib/pastos/listaDosPastos';

const PASTOS: PastoDaLista[] = [
  { id: 'c', nome: 'Pasto C', tipo_uso: 'cria', area_ha: 10, ativo: true },
  { id: 'a', nome: 'Pasto A', tipo_uso: 'cria', area_ha: 12, ativo: true },
  { id: 'b', nome: 'Pasto B', tipo_uso: 'recria', area_ha: 8, ativo: false },
];
const FICHA = new Map<string, FichaNaLista>(PASTOS.map(p => [p.id, FICHA_VAZIA]));

function montar(extra: { onMover?: (a: string, b: string) => void; onAtivo?: (id: string, v: boolean) => void } = {}) {
  return render(
    <ListaDosPastos pastos={PASTOS} ficha={FICHA} mes="2026-11" onMes={() => {}} mesDeHoje="2026-11" onEditar={() => {}}
      matricula={null} matriculaConferida={false} {...extra} />,
  );
}
const nomes = () => screen.getAllByTestId('linha-pasto').map(tr => within(tr).getByTestId('celula-nome').textContent);

describe('Lista dos pastos · ordem de campo (S2)', () => {
  it('o ⠿ do cabeçalho mostra a ordem gravada; antes, a do nome', () => {
    montar({ onMover: vi.fn() });
    fireEvent.click(screen.getByRole('button', { name: 'Todos' }));
    expect(nomes()).toEqual(['Pasto A', 'Pasto B', 'Pasto C']);
    fireEvent.click(screen.getByTestId('ordem-de-campo'));
    expect(nomes()).toEqual(['Pasto C', 'Pasto A', 'Pasto B']);
  });

  it('a alça só arrasta na ordem de campo e sem busca', () => {
    montar({ onMover: vi.fn() });
    const alca = () => screen.getAllByTestId('alca-pasto')[0];
    expect(alca()).toBeDisabled();
    fireEvent.click(screen.getByTestId('ordem-de-campo'));
    expect(alca()).toBeEnabled();
    fireEvent.change(screen.getByTestId('busca-pastos'), { target: { value: 'Pasto' } });
    expect(alca()).toBeDisabled();
  });

  it('sem quem grave a ordem, a alça fica desligada', () => {
    montar();
    fireEvent.click(screen.getByTestId('ordem-de-campo'));
    expect(screen.getAllByTestId('alca-pasto')[0]).toBeDisabled();
  });

  it('o ⋯ da linha inativa o ativo e reativa o inativo', () => {
    const onAtivo = vi.fn();
    montar({ onAtivo });
    fireEvent.click(screen.getByRole('button', { name: 'Todos' }));
    const linhaB = screen.getAllByTestId('linha-pasto').find(tr => tr.textContent?.includes('Pasto B'));
    expect(linhaB).toBeDefined();
    if (!linhaB) return;
    fireEvent.keyDown(within(linhaB).getByTestId('mais-pasto'), { key: 'Enter' });
    fireEvent.click(screen.getByText('Reativar pasto'));
    expect(onAtivo).toHaveBeenCalledWith('b', true);
  });
});
