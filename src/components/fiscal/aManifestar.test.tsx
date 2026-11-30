/** NOTAS-MANIFESTACAO-90D-01 — a aba "A manifestar": a lista, nada escolhido sozinho no Registrar, o registrar só com o clique, Quem responde. */
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { renderHook } from '@testing-library/react';
import { AManifestar, useManifestacao } from './AManifestar';
import type { ManifestacaoApi, NotaAManifestar } from '@/lib/fiscal/manifestacao';

const nota = (o: Partial<NotaAManifestar>): NotaAManifestar => ({ chave: '1'.repeat(44), titularId: 't1', numero: '12345', emitente: 'Agropecuária Modelo', valor: 21900,
  emissao: '2026-11-05', prazo: '2027-02-03', faltam: 13, decisao: null, decisaoEm: null, observacao: null, situacao: 'sem_decisao', ...o });
const api = (): { [K in keyof ManifestacaoApi]: ReturnType<typeof vi.fn> } & ManifestacaoApi => {
  const a = {
    ler: vi.fn(async () => ({ ok: true as const, valor: { notas: [nota({}), nota({ chave: '2'.repeat(44), numero: '8801', faltam: 80, situacao: 'decidida_no_sistema', decisao: 'confirmada' }),
      nota({ chave: '3'.repeat(44), numero: '45002', situacao: 'feita_na_receita' }), nota({ chave: '4'.repeat(44), numero: '9', titularId: 'outro' })], quem: null } })),
    registrar: vi.fn(async () => null), desfazer: vi.fn(async () => null), gravarQuem: vi.fn(async () => null),
  };
  return a;
};
function Tela({ a }: { a: ManifestacaoApi }) {
  const leitura = useManifestacao('cli', a);
  return <AManifestar clienteId="cli" titularId="t1" api={a} leitura={leitura} />;
}

describe('A manifestar', () => {
  it('A1 a lista do titular: sem decisão e decidida aqui (feita na Receita sai); o prazo e os dias; "ainda não definido" quem responde', async () => {
    const a = api();
    render(<Tela a={a} />);
    await waitFor(() => expect(screen.getAllByTestId('manifestar-linha')).toHaveLength(2));
    const [l1, l2] = screen.getAllByTestId('manifestar-linha');
    expect(l1.textContent).toContain('12.345'); expect(l1.textContent).toContain('03/02/2027'); expect(l1.textContent).toContain('13 d');
    expect(l2.textContent).toContain('confirmada no sistema · falta na Receita');
    expect(screen.getByTestId('quem-nao-definido')).toBeTruthy();
  });
  it('A2 Registrar decisão: nada vem marcado (o Registrar desligado); escolher + Registrar chama a RPC uma vez, com a observação', async () => {
    const a = api();
    render(<Tela a={a} />);
    await waitFor(() => expect(screen.getAllByTestId('manifestar-linha')).toHaveLength(2));
    fireEvent.click(within(screen.getAllByTestId('manifestar-linha')[0]).getByTestId('manifestar-registrar'));
    const d = await screen.findByTestId('registrar-decisao');
    expect(within(d).getByTestId('decisao-registrar').hasAttribute('disabled')).toBe(true);
    fireEvent.click(within(d).getByRole('button', { name: 'Desconhecida' }));
    fireEvent.change(within(d).getByTestId('decisao-observacao'), { target: { value: 'contador avisado' } });
    fireEvent.click(within(d).getByTestId('decisao-registrar'));
    await waitFor(() => expect(a.registrar).toHaveBeenCalledWith('cli', '1'.repeat(44), 'desconhecida', 'contador avisado'));
    expect(a.registrar).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(a.ler).toHaveBeenCalledTimes(2));
  });
  it('A3 a decidida desfaz só com o motivo; Quem responde grava pela RPC', async () => {
    const a = api();
    render(<Tela a={a} />);
    await waitFor(() => expect(screen.getAllByTestId('manifestar-linha')).toHaveLength(2));
    fireEvent.click(within(screen.getAllByTestId('manifestar-linha')[1]).getByTestId('manifestar-registrar'));
    const d = await screen.findByTestId('registrar-decisao');
    expect(within(d).getByTestId('decisao-desfazer').hasAttribute('disabled')).toBe(true);
    fireEvent.change(within(d).getByTestId('decisao-observacao'), { target: { value: 'era desconhecida' } });
    fireEvent.click(within(d).getByTestId('decisao-desfazer'));
    await waitFor(() => expect(a.desfazer).toHaveBeenCalledWith('cli', '2'.repeat(44), 'era desconhecida'));
    fireEvent.click(screen.getByRole('button', { name: 'Consultor' }));
    await waitFor(() => expect(a.gravarQuem).toHaveBeenCalledWith('cli', 'consultor'));
  });
  it('A4 sem cliente o hook não lê', () => {
    const a = api();
    renderHook(() => useManifestacao(null, a));
    expect(a.ler).not.toHaveBeenCalled();
  });
});
