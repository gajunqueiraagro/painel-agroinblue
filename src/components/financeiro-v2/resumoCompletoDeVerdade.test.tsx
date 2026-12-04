/**
 * SUGESTAO-CNPJ-FAZENDA-01 (Chat 12:34, "duas verdades") — o "✓ completo" do Resumo só quando está completo de verdade: com fornecedor,
 * vencimento ou safra vazios o selo diz "! N pendências" e a linha diz o que falta. A lista do Salvar (`computeValidacaoModal`) NÃO muda
 * ("vazia ⇔ canSave" segue no lancamentoDialogTabs.test). Dados SINTÉTICOS.
 */
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ResumoDoLancamento, type ResumoDoLancamentoProps } from './ResumoDoLancamento';
import { computeValidacaoModal, pendenciasDoResumo } from './lancamentoDialogTabs';

const VALIDA = computeValidacaoModal({ fazendaId: 'f', dataCompetencia: '2026-09-29', dataPagamento: '', descricao: 'Diesel', tipoOperacao: '2-Saídas',
  statusTransacao: 'programado', valorNum: 9583, contaOrigemId: 'c', contaDestinoId: '', subcentro: 'Combustível', formaPagamentoParc: 'avista',
  numParcelas: 1, parcelaRowsLength: 0 });
const BASE: ResumoDoLancamentoProps = {
  tipo: { rotulo: 'Saídas', cor: '' }, competencia: '09/2026', favorecido: null, favorecidoDocumento: null, descricao: 'Diesel', fazenda: 'Faz. Sintética',
  valor: 'R$ 9.583,00', sentido: 'saida', conta: [{ rotulo: 'Conta', nome: 'Banco Sintético' }], atividade: 'Lavoura', safra: null, fase: null,
  centro: 'Máquinas', subcentro: 'Combustível', status: { rotulo: 'Programado', cor: '' }, forma: 'Boleto', vencimento: null, pagamento: null,
  modalidade: null, parcelas: null, documento: { numero: 'NF 000.003.241', selo: null, titulo: 'NF 000.003.241' },
};

describe('SUGESTAO-CNPJ-FAZENDA-01 — "completo" só de verdade', () => {
  it('a lista do Salvar vazia NÃO basta: fornecedor, vencimento e safra vazios = "! 3 pendências", cada linha diz o que falta', () => {
    expect(VALIDA.canSave).toBe(true);
    const f = pendenciasDoResumo(VALIDA.faltando, { fornecedor: true, vencimento: true, safra: true });
    expect(f.map((x) => [x.campo, x.bloco])).toEqual([['fornecedor', 'identificacao'], ['vencimento', 'pagamento'], ['safra', 'classificacao']]);
    render(<ResumoDoLancamento {...BASE} faltando={f} />);
    expect(screen.getByTestId('resumo-selo').textContent).toBe('! 3 pendências');
    expect(screen.getByTestId('resumo-favorecido').textContent).toBe('escolha o fornecedor');
    expect(screen.getByTestId('resumo-venc').textContent).toBe('falta');
    expect(screen.getByTestId('resumo-safra').textContent).toBe('escolha a safra');
  });
  it('tudo preenchido = "✓ completo" (e a lista do Resumo é a do Salvar)', () => {
    const f = pendenciasDoResumo(VALIDA.faltando, { fornecedor: false, vencimento: false, safra: false });
    expect(f).toEqual(VALIDA.faltando);
    render(<ResumoDoLancamento {...BASE} favorecido="Fornecedor Sintético" safra="Safra 26/27" vencimento="10/10/2026" faltando={f} />);
    expect(screen.getByTestId('resumo-selo').textContent).toBe('✓ completo');
  });
});
