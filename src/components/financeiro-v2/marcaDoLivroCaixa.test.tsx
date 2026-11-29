/**
 * LIVRO CAIXA F1 — a marca do livro caixa no modal do lançamento (NOTAS-ITENS-LIVRO-CAIXA-01 fatia 2, mock livro-caixa-campo.html 05/11).
 * Quem decide é o banco (`vw_fin_livro_caixa`): aqui se prova só como a tela junta as partes e o que ela mostra.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

const lerMarcas = vi.fn();
const lerRegraDaConta = vi.fn();
const gravarExcecao = vi.fn();
const notificar = vi.fn();
vi.mock('@/hooks/useFinanceiroV2', () => ({ notificarLancamentosMudaram: (c: string, m: unknown, ids: string[]) => notificar(c, m, ids) }));
vi.mock('@/lib/financeiro/livroCaixa', async (orig) => {
  const real = await orig<typeof import('@/lib/financeiro/livroCaixa')>();
  return { ...real, lerMarcas: (ids: string[]) => lerMarcas(ids), lerRegraDaConta: (c: string, p: string) => lerRegraDaConta(c, p),
    gravarExcecao: (id: string, l: string, m: string) => gravarExcecao(id, l, m) };
});

import { marcasDasLinhas } from '@/lib/financeiro/livroCaixa';
import { MarcaDoLivroCaixa } from '@/components/financeiro-v2/MarcaDoLivroCaixa';

const linha = (o: Partial<Record<string, unknown>> = {}) =>
  ({ lancamento_id: 'L1', lado: 'entra', origem: 'regra', motivo: 'custeio da atividade', lado_da_conta: 'entra', excecao_id: null, ...o });

describe('marcasDasLinhas — as partes viram UMA marca por lançamento', () => {
  it('partes no mesmo lado = o lado; em lados diferentes = misto; lado desconhecido = confirmar', () => {
    const m = marcasDasLinhas([linha(), linha({ lancamento_id: 'L2' }), linha({ lancamento_id: 'L2', lado: 'fora', origem: 'regra_cliente' }),
      linha({ lancamento_id: 'L3', lado: 'xyz', lado_da_conta: null })]);
    expect(m.get('L1')).toMatchObject({ lado: 'entra', origem: 'regra', motivo: 'custeio da atividade', excecao: null, ladoDaConta: 'entra' });
    expect(m.get('L2')).toMatchObject({ lado: 'misto', origem: 'misto' });
    expect(m.get('L2')?.motivo).toContain('lados diferentes');
    expect(m.get('L3')).toMatchObject({ lado: 'confirmar', ladoDaConta: 'confirmar' });
  });

  it('a exceção viva aparece com o lado dela', () => {
    const m = marcasDasLinhas([linha({ lado: 'fora', origem: 'excecao', excecao_id: 'E1', motivo: 'venda de máquina' })]);
    expect(m.get('L1')?.excecao).toEqual({ lado: 'fora', motivo: 'venda de máquina' });
  });
});

describe('MarcaDoLivroCaixa', () => {
  beforeEach(() => { lerMarcas.mockReset(); lerRegraDaConta.mockReset(); gravarExcecao.mockReset(); notificar.mockReset(); });

  it('lançamento gravado: o selo da visão, sem sufixo, com o porquê no title e o ponto de irmã', async () => {
    lerMarcas.mockResolvedValue(marcasDasLinhas([linha()]));
    const { container } = render(<MarcaDoLivroCaixa clienteId="C" lancamentoId="L1" planoContaId="P" contaMudou={false} />);
    const selo = await screen.findByTestId('marca-livro-caixa-selo');
    expect(selo.textContent).toBe('Entra');
    expect(selo.getAttribute('title')).toBe('custeio da atividade');
    expect(container.textContent?.startsWith('·')).toBe(true);
    expect(lerRegraDaConta).not.toHaveBeenCalled();
  });

  it('a exceção gravada manda: "· exceção"', async () => {
    lerMarcas.mockResolvedValue(marcasDasLinhas([linha({ lado: 'fora', excecao_id: 'E1', motivo: 'caso do contador' })]));
    lerRegraDaConta.mockResolvedValue({ lado: 'entra', motivo: 'a conta nova' }); // a conta trocada não passa por cima da exceção
    render(<MarcaDoLivroCaixa clienteId="C" lancamentoId="L1" planoContaId="P" contaMudou />);
    expect((await screen.findByTestId('marca-livro-caixa-selo')).textContent).toBe('Fora · exceção');
  });

  it('lançamento NOVO: a regra da conta, "ao salvar", e sem o "Mudar…"', async () => {
    lerRegraDaConta.mockResolvedValue({ lado: 'confirmar', motivo: 'o contador confirma' });
    render(<MarcaDoLivroCaixa clienteId="C" lancamentoId={null} planoContaId="P" contaMudou={false} />);
    expect((await screen.findByTestId('marca-livro-caixa-selo')).textContent).toBe('Confirmar com o contador · ao salvar');
    expect(lerRegraDaConta).toHaveBeenCalledWith('C', 'P');
    expect(screen.queryByTestId('marca-livro-caixa-mudar')).toBeNull();
  });

  it('sem marca e sem regra: nada aparece — nem o ponto', async () => {
    lerMarcas.mockResolvedValue(new Map());
    const { container } = render(<MarcaDoLivroCaixa clienteId="C" lancamentoId="L1" planoContaId="P" contaMudou={false} />);
    await waitFor(() => expect(lerMarcas).toHaveBeenCalled());
    expect(container.textContent).toBe('');
  });

  it('"Mudar…": o Aplicar só com motivo; grava a exceção e relê a marca', async () => {
    lerMarcas.mockResolvedValue(marcasDasLinhas([linha()]));
    gravarExcecao.mockResolvedValue(null);
    render(<MarcaDoLivroCaixa clienteId="C" lancamentoId="L1" planoContaId="P" contaMudou={false} />);
    fireEvent.click(await screen.findByTestId('marca-livro-caixa-mudar'));
    const aplicar = await screen.findByTestId('marca-livro-caixa-aplicar');
    expect(aplicar).toHaveProperty('disabled', true);
    fireEvent.change(screen.getByTestId('marca-livro-caixa-motivo'), { target: { value: 'é retirada do sócio' } });
    expect(aplicar).toHaveProperty('disabled', false);
    fireEvent.click(aplicar);
    await waitFor(() => expect(gravarExcecao).toHaveBeenCalledWith('L1', 'fora', 'é retirada do sócio'));
    await waitFor(() => expect(lerMarcas).toHaveBeenCalledTimes(2));
    /* LIVRO CAIXA F1 — a lista relê SÓ esta linha (a coluna LC sem F5) */
    expect(notificar).toHaveBeenCalledWith('C', null, ['L1']);
  });

  it('a recusa do banco fica no popover e a lista NÃO é avisada', async () => {
    lerMarcas.mockResolvedValue(marcasDasLinhas([linha()]));
    gravarExcecao.mockResolvedValue('mês fechado');
    render(<MarcaDoLivroCaixa clienteId="C" lancamentoId="L1" planoContaId="P" contaMudou={false} />);
    fireEvent.click(await screen.findByTestId('marca-livro-caixa-mudar'));
    fireEvent.change(await screen.findByTestId('marca-livro-caixa-motivo'), { target: { value: 'caso diferente' } });
    fireEvent.click(screen.getByTestId('marca-livro-caixa-aplicar'));
    expect((await screen.findByTestId('marca-livro-caixa-recusa')).textContent).toBe('mês fechado');
    expect(notificar).not.toHaveBeenCalled();
  });
});
