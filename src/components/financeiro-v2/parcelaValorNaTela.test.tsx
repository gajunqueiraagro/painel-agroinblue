/**
 * PARCELA-LEVAR-ALTERACAO-01 (Chat 02/12 08:16 e 08:18; o caso Belpremium, dado SINTÉTICO) — o que a TELA mostra:
 * a tabela da aba Pagamento com a prévia e o status do cartão; o diálogo "Levar a alteração às parcelas" com a opção do valor;
 * a grade do Editar compra parcelada com "Redistribuir igual" e o "Pôr na última" só para centavos.
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ParcelasNoPagamento } from './ParcelasNoPagamento';
import { PropagarContratoDialog } from '@/components/financiamentos/PropagarContratoDialog';
import { GradeDeParcelas } from '@/components/financiamentos/GradeDeParcelas';
import type { LinhaDaParcela } from '@/lib/financeiro/parcelasNoPagamento';
import type { ParcelaLivre } from '@/lib/financiamentos/parcelasLivres';

const L = (numero: number, situacao: LinhaDaParcela['situacao'], o: Partial<LinhaDaParcela> = {}): LinhaDaParcela => ({
  lancamentoId: `l${numero}`, numero, total: 3, vencimento: `2026-1${numero - 1}-16`, pagamento: null, valorCent: 70826, situacao, conta: 'Cartão Sintético', ...o,
});

describe('a tabela de parcelas da aba Pagamento', () => {
  it('(4) no cartão: "paga na fatura" e "na fatura de dd/mm" — nunca "Vencida"', () => {
    render(<ParcelasNoPagamento linhas={[L(1, 'paga'), L(2, 'vencida'), L(3, 'pendente')]} abertaId="l2" cartao />);
    expect(screen.getAllByTestId('parcela-no-pagamento-status').map((s) => s.textContent)).toEqual(['paga na fatura', 'na fatura de 16/11', 'na fatura de 16/12']);
  });
  it('fora do cartão continua a regra do contrato', () => {
    render(<ParcelasNoPagamento linhas={[L(1, 'paga'), L(2, 'vencida')]} abertaId="l2" />);
    expect(screen.getAllByTestId('parcela-no-pagamento-status').map((s) => s.textContent)).toEqual(['Paga', 'Vencida']);
  });
  it('(2) a prévia: a linha que muda marcada e o total novo no rodapé', () => {
    render(<ParcelasNoPagamento linhas={[L(1, 'pendente', { muda: true, valorCent: 156006 }), L(2, 'pendente')]} abertaId="l1"
      totais={{ qtd: 2, totalCent: 141652, pagasQtd: 0, pagasCent: 0, aPagarQtd: 2, aPagarCent: 141652 }} totalNovoCent={226832} />);
    const linhas = screen.getAllByTestId('parcela-no-pagamento');
    expect(linhas.map((l) => l.getAttribute('data-muda'))).toEqual(['sim', null]);
    expect(screen.getByTestId('parcelas-no-pagamento-total-novo').textContent).toBe('→ R$ 2.268,32');
  });
});

describe('(3) o diálogo "Levar a alteração às parcelas" com o valor', () => {
  it('só o valor mudou: as duas opções; "todas" volta ao Salvar', async () => {
    const aoSalvar = vi.fn(async () => null);
    render(<PropagarContratoDialog descricao="Compra sintética 2/6" previa={null} daParcela={{ numero: 2, total: 6 }} aoVoltar={() => {}} aoSalvar={aoSalvar}
      valor={{ valorCent: 26001, totalAntesCent: 424956, soEstaTotalCent: 380131, todasTotalCent: 200831, outrasMudam: 4 }} />);
    expect(screen.queryByTestId('propagar-campos')).toBeNull();
    expect(screen.getByTestId('propagar-valor-todas').textContent).toBe('Mudar o valor de TODAS as não pagas para R$ 260,01 (total R$ 2.008,31)');
    fireEvent.click(screen.getByLabelText(/Mudar o valor de TODAS/));
    fireEvent.click(screen.getByRole('button', { name: /Salvar/ }));
    await waitFor(() => expect(aoSalvar).toHaveBeenCalledWith('nenhum', 'todas'));
  });
  it('o padrão é "só esta parcela"', async () => {
    const aoSalvar = vi.fn(async () => null);
    render(<PropagarContratoDialog descricao="Compra sintética 2/6" previa={null} daParcela={{ numero: 2, total: 6 }} aoVoltar={() => {}} aoSalvar={aoSalvar}
      valor={{ valorCent: 26001, totalAntesCent: 424956, soEstaTotalCent: 380131, todasTotalCent: 200831, outrasMudam: 4 }} />);
    fireEvent.click(screen.getByRole('button', { name: /Salvar/ }));
    await waitFor(() => expect(aoSalvar).toHaveBeenCalledWith('nenhum', 'so-esta'));
  });
});

const livre = (i: number, valorCent: number): ParcelaLivre => ({ chave: `k${i}`, vencimento: `2026-1${i - 1}-16`, valorCent, origem: 'gravada', era: { vencimento: `2026-1${i - 1}-16`, valorCent } });

describe('(08:18) a grade do Editar compra parcelada', () => {
  it('total mudado para 1.560,06: "Redistribuir igual: 3 × 520,02" e nada de "Pôr −… na parcela"', () => {
    const onParcelas = vi.fn();
    render(<GradeDeParcelas modo="livres" parcelas={[livre(1, 70826), livre(2, 70826), livre(3, 70826)]} onParcelas={onParcelas} compraCent={156006} />);
    expect(screen.getByTestId('redistribuir-igual').textContent).toBe('Redistribuir igual: 3 × 520,02');
    expect(screen.queryByTestId('por-na-ultima')).toBeNull();
    fireEvent.click(screen.getByTestId('redistribuir-igual'));
    expect(onParcelas.mock.calls[0][0].map((p: ParcelaLivre) => p.valorCent)).toEqual([52002, 52002, 52002]);
  });
  it('diferença de centavos: o "Pôr na última" aparece', () => {
    render(<GradeDeParcelas modo="livres" parcelas={[livre(1, 70826), livre(2, 70826), livre(3, 70826)]} onParcelas={() => {}} compraCent={212477} />);
    expect(screen.getByTestId('por-na-ultima').textContent).toContain('na parcela 3');
  });
});
