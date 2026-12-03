/**
 * PARCELAMENTOS-01 · a célula Anexo — vazio com dono que tem fluxo de anexo = o "—" clicável que abre o fluxo (sem abrir a linha);
 * sem fluxo ou ainda lendo = o "—" estático do Financeiro; com documentos = o clipe com o número.
 */
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { AnexoDoDono } from './AnexoDoDono';
import { anexosPorDono, documentoDoDono, type DonoDosAnexos } from '@/lib/parcelamentos/anexosDoDono';

const dono: DonoDosAnexos = { id: 'fin-1', tipo: 'contrato', financiamentoId: 'fin-1' };

describe('AnexoDoDono', () => {
  it('vazio + fluxo: o "—" clicável chama o anexar e o clique não sobe para a linha', () => {
    const anexar = vi.fn(); const linha = vi.fn();
    render(<table><tbody><tr onClick={linha}><td><AnexoDoDono clienteId="cli" dono={dono} linhas={[]} onAnexar={anexar} /></td></tr></tbody></table>);
    fireEvent.click(screen.getByTestId('anexo-vazio-anexar'));
    expect([anexar.mock.calls.length, linha.mock.calls.length]).toEqual([1, 0]);
  });
  it('sem fluxo ou ainda lendo: o "—" do Financeiro (não clicável)', () => {
    const { unmount } = render(<AnexoDoDono clienteId="cli" dono={dono} linhas={[]} />);
    expect([screen.queryByTestId('anexo-vazio-anexar'), !!screen.getByTestId('clipe-vazio')]).toEqual([null, true]);
    unmount();
    render(<AnexoDoDono clienteId="cli" dono={dono} linhas={undefined} onAnexar={() => {}} />);
    expect(screen.queryByTestId('anexo-vazio-anexar')).toBeNull();
  });
  it('com documentos: o clipe com o número', () => {
    const linhas = anexosPorDono([dono], { lancsDoContrato: new Map(), docsDoLancamento: new Map(), docsDoSeguro: new Map(),
      docsDoContrato: new Map([['fin-1', [documentoDoDono({ id: 'c', especie: 'contrato', nome: 'c.pdf', storage_path: 'x', criado_em: null })]]]) }).get('fin-1');
    render(<AnexoDoDono clienteId="cli" dono={dono} linhas={linhas} onAnexar={() => {}} />);
    expect(screen.getByTestId('clipe-numero').textContent).toBe('1');
  });
});
