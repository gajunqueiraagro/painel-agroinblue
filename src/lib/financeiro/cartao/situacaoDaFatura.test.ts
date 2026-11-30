/**
 * CARTAO-FATURA-03 (mock aprovado 30/11) — a fatura numa tabela só: situação, chips, conta e fazenda REAIS, a conta que fecha e o pedido ao
 * MODAL PADRÃO (nada na linha, nada em lote). Dado SINTÉTICO.
 */
import { describe, expect, it } from 'vitest';
import type { FaturaLida, LinhaDaFatura } from './lerFaturaOurocard';
import { linhasDaFatura, type LancamentoNoCartao } from './linhasDaFatura';
import { gruposDaFatura } from './gruposDaFatura';
import {
  contaDaLinha, contaQueFecha, contagemDosChips, fraseDaLinha, passaNoChip, pedidoDoModal, rodapeDaTabela, situacaoDaLinha,
} from './situacaoDaFatura';

const L = (o: Partial<LinhaDaFatura> & Pick<LinhaDaFatura, 'ordem' | 'descricao' | 'valorCent' | 'dataCompra'>): LinhaDaFatura =>
  ({ secao: 'Compras', pais: 'BR', parcela: null, exterior: null, tipo: 'compra', titular: 'Titular Exemplo', finalCartao: '0001', ...o });
const E = (o: Partial<LancamentoNoCartao> & Pick<LancamentoNoCartao, 'id' | 'valorCent'>): LancamentoNoCartao =>
  ({ contaId: 'cartao', vencimento: '2031-10-16', competencia: null, descricao: '—', fornecedor: null, parcela: null, status: 'programado', ...o });

const LINHAS = [
  L({ ordem: 1, descricao: 'POSTO EXEMPLO', valorCent: 12000, dataCompra: '2031-09-16' }),
  L({ ordem: 2, descricao: 'BELEZA EXEMPLO PARC 02/03', valorCent: 70826, dataCompra: '2031-08-20', parcela: { k: 2, n: 3 } }),
  L({ ordem: 3, descricao: 'MAQUINAS EXEMPLO', valorCent: 73000, dataCompra: '2031-09-22' }),
  L({ ordem: 4, descricao: 'SUPERMERCADO EXEMPLO', valorCent: 41290, dataCompra: '2031-09-28' }),
  L({ ordem: 5, descricao: 'ANUIDADE DIFERENCIADA', valorCent: 1800, dataCompra: '2031-10-02', tipo: 'anuidade' }),
  L({ ordem: 6, descricao: 'DESC ANUIDADE', valorCent: -1800, dataCompra: '2031-10-02', tipo: 'desconto_anuidade' }),
  L({ ordem: 7, descricao: 'PGTO DEBITO CONTA', valorCent: -50000, dataCompra: '2031-09-16', tipo: 'pagamento', secao: 'Pagamentos/Créditos' }),
  L({ ordem: 8, descricao: 'LOJA SEM HISTORICO', valorCent: 18410, dataCompra: '2031-10-01' }),
];
const FATURA: FaturaLida = {
  produto: 'CARTAO EXEMPLO', finalCartao: '0001', titular: 'Titular Exemplo', vencimento: '2031-10-16', fechamento: '2031-10-05',
  saldoAnteriorCent: 50000, totalCent: 50000 + LINHAS.reduce((s, l) => s + l.valorCent, 0), somaConfere: true, avisos: [], linhas: LINHAS,
};
const EXISTENTES = [
  E({ id: 'posto', valorCent: 12000, competencia: '2031-09-16', descricao: 'Combustível', planoContaId: 'pl-comb', fazendaId: 'faz-a' }),
  E({ id: 'beleza', valorCent: 70826, competencia: '2031-08-20', vencimento: '2031-09-16', descricao: 'Beleza exemplo 2/3', parcela: { k: 2, n: 3 } }),
  E({ id: 'maq', valorCent: 73000, competencia: '2031-09-22', descricao: 'Peças', contaId: 'outro-cartao', vencimento: '2031-10-10', planoContaId: 'pl-pec' }),
];
const PLANO: Record<string, string> = { 'pl-comb': 'Combustível', 'pl-pec': 'Peças', 'p-alim': 'Alimentação' };
const FAZ: Record<string, string> = { 'faz-a': 'Faz. Exemplo' };
const g = () => gruposDaFatura(linhasDaFatura(FATURA, 'cartao', EXISTENTES), {
  contaDaFatura: 'cartao', nomeDaConta: (id) => (id === 'outro-cartao' ? 'Cartão Outro' : id),
  sugestaoDe: (l) => (l.descricao.includes('SUPERMERCADO') ? { planoContaId: 'p-alim', rotulo: 'Alimentação', fazendaId: 'faz-a' } : null),
});
const linha = (ordem: number) => { const x = g().linhas.find((y) => y.linha.ordem === ordem); if (!x) throw new Error(`sem ${ordem}`); return x; };
const nomePlano = (id: string) => PLANO[id] ?? null;
const nomeFaz = (id: string) => FAZ[id] ?? null;

describe('CARTAO-FATURA-03 — a fatura numa tabela só', () => {
  it('S1 a situação de cada linha: ✓ já lançado · Δ ajustar · ⇄ mover · + lançar · − se anulam · ⇢ pagamento', () => {
    expect(g().linhas.map((x) => [x.linha.ordem, situacaoDaLinha(x)])).toEqual([
      [1, 'ja_lancado'], [2, 'ajustar'], [3, 'mover'], [4, 'lancar'], [5, 'anulam'], [6, 'anulam'], [7, 'pagamento'], [8, 'lancar']]);
  });
  it('S2 os chips contam e filtram: Todas = as 8; o par da anuidade fica em "encargos"', () => {
    expect(contagemDosChips(g().linhas)).toEqual({ todas: 8, ja_lancado: 1, mover: 1, ajustar: 1, lancar: 2, encargos: 2, pagamento: 1 });
    expect(g().linhas.filter((x) => passaNoChip(x, 'lancar')).map((x) => x.linha.ordem)).toEqual([4, 8]);
    /* o IOF a lançar aparece em "+ lançar" E em "encargos" (o par da anuidade só em encargos) */
    const iof = L({ ordem: 9, descricao: 'IOF COMPRA EXTERIOR', valorCent: 350, dataCompra: '2031-10-01', tipo: 'iof' });
    const comIof = gruposDaFatura(linhasDaFatura({ ...FATURA, linhas: [...LINHAS, iof] }, 'cartao', EXISTENTES), { contaDaFatura: 'cartao', nomeDaConta: (id) => id, sugestaoDe: () => null });
    expect(contagemDosChips(comIof.linhas)).toMatchObject({ todas: 9, lancar: 3, encargos: 3 });
  });
  it('S3 ✓/⇄ mostram a conta e a fazenda REAIS do lançamento; + a sugestão (ou "escolher no modal"); ⇢ Transferência', () => {
    expect(contaDaLinha(linha(1), nomePlano, nomeFaz)).toEqual({ conta: 'Combustível', fazenda: 'Faz. Exemplo', tom: 'real' });
    expect(contaDaLinha(linha(3), nomePlano, nomeFaz)).toEqual({ conta: 'Peças', fazenda: '—', tom: 'real' });
    expect(contaDaLinha(linha(4), nomePlano, nomeFaz)).toEqual({ conta: 'Alimentação', fazenda: 'Faz. Exemplo', tom: 'sugestao' });
    expect(contaDaLinha(linha(8), nomePlano, nomeFaz)).toEqual({ conta: 'escolher no modal', fazenda: '—', tom: 'falta' });
    expect(contaDaLinha(linha(7), nomePlano, nomeFaz).conta).toBe('Transferência');
  });
  it('S4 + lançar = o NOVO do modal padrão preenchido pela linha (cartão, valor, compra, venc. da fatura, sugestão)', () => {
    expect(pedidoDoModal(linha(4), 'cartao', '2031-10-16')).toEqual({ k: 'novo', prefill: {
      conta_bancaria_id: 'cartao', valor: 412.9, data_competencia: '2031-09-28', data_vencimento: '2031-10-16', descricao: 'SUPERMERCADO EXEMPLO',
      tipo_operacao: '2-Saídas', status_transacao: 'programado', forma_pagamento: 'Cartão de crédito', plano_conta_id: 'p-alim', fazenda_id: 'faz-a' } });
    expect(pedidoDoModal(linha(8), 'cartao', '2031-10-16')).not.toHaveProperty('prefill.plano_conta_id');
  });
  it('S5 Δ ajustar e ⇄ mover abrem o lançamento EXISTENTE com este cartão e o venc. da fatura; ✓, − e ⇢ não abrem nada', () => {
    expect(pedidoDoModal(linha(2), 'cartao', '2031-10-16')).toEqual({ k: 'editar', id: 'beleza', mudar: { conta_bancaria_id: 'cartao', data_vencimento: '2031-10-16' } });
    expect(pedidoDoModal(linha(3), 'cartao', '2031-10-16')).toEqual({ k: 'editar', id: 'maq', mudar: { conta_bancaria_id: 'cartao', data_vencimento: '2031-10-16' } });
    for (const o of [1, 5, 7]) expect(pedidoDoModal(linha(o), 'cartao', '2031-10-16')).toBeNull();
  });
  it('S6 a conta que fecha: anterior − pagamentos/créditos + compras = total ✓; um centavo a mais = ✗ difere', () => {
    expect(contaQueFecha(FATURA)).toEqual({ fecha: true, texto: expect.stringMatching(/^saldo anterior 500,00 − pagamentos e créditos 518,00 \+ compras e encargos 2\.173,26 = 2\.155,26 · total da fatura 2\.155,26 ✓ fecha$/) });
    expect(contaQueFecha({ ...FATURA, totalCent: (FATURA.totalCent ?? 0) + 1 })).toMatchObject({ fecha: false, texto: expect.stringContaining('✗ difere -0,01') });
    expect(contaQueFecha({ ...FATURA, totalCent: null }).fecha).toBeNull();
  });
  it('S7 a frase do ⓘ diz o que o modal vai fazer; o rodapé diz o que falta', () => {
    expect(fraseDaLinha(linha(3), '2031-10-16', (id) => (id === 'outro-cartao' ? 'Cartão Outro' : id))).toBe(
      'Está lançado em Cartão Outro (venc. 10/10/2031) — ⇄ mover abre o lançamento com este cartão e o venc. 16/10/2031.');
    expect(fraseDaLinha(linha(2), '2031-10-16', (id) => id)).toContain('Δ ajustar abre o lançamento com o venc. 16/10/2031.');
    expect(rodapeDaTabela(g().linhas)).toBe('8 linhas · ✓ 1 já lançadas · faltam 2 lançar · 1 ajustar · 1 mover (clique na linha: abre o modal padrão)');
  });
});
