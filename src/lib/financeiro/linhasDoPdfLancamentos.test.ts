/* FIN-EXPORT-PDF-03 — o Exportar › PDF dos Lançamentos: a tradução das linhas pelas regras das colunas da grade e o cabeçalho pela tela */
import { describe, it, expect } from 'vitest';
import { cabecalhoDoPdf, DIMENSAO_DO_PDF, linhaDoPdf, nomeDoArquivoPdf, statusDoPdf, type ContextoDoPdf, type LinhaDaExportacao } from './linhasDoPdfLancamentos';
import { pdfDosLancamentos, porMes } from './pdfLancamentos';

const CTX: ContextoDoPdf = {
  fornecedor: (id) => (id === 'f1' ? 'Agro Exemplo Ltda' : ''),
  conta: (id) => (id === 'c1' ? { apelido: 'BB-CC', nome: 'Banco do Brasil' } : null),
  codigoDaFazenda: (id) => (id === 'z1' ? 'PUR' : ''),
  cliente: 'Cliente Exemplo', filtros: 'Status: Programado', periodo: '2026 · nov', contas: 'todas', quem: '',
};
const lanc = (x: Record<string, unknown>): LinhaDaExportacao => ({
  fazenda_id: 'z1', conta_bancaria_id: 'c1', data_competencia: '2026-11-01', data_pagamento: null, data_vencimento: '2026-11-20',
  valor: 1234.5, sinal: -1, status_transacao: 'programado', descricao: '  Ração  ', subcentro: 'Nutrição',
  numero_documento: '518', favorecido_id: 'f1', forma_pagamento: 'boleto', conciliado_em: null,
  ...x,
});

describe('FIN-EXPORT-PDF-03 — a linha do PDF pelas regras da grade', () => {
  it('traduz conta (apelido + nome), fazenda (código), fornecedor, valor com sinal, Doc. "NF 000.000.518", forma efetiva, ponto e falta do banco', () => {
    const l = linhaDoPdf(lanc({ tipo_documento: 'Nota Fiscal', forma_efetiva: 'pix', pronto_pagar: 'falta_boleto', pronto_cor: 'ambar' }), CTX);
    expect(l).toMatchObject({ conta: 'BB-CC', contaNome: 'Banco do Brasil', faz: 'PUR', fornecedor: 'Agro Exemplo Ltda', valor: -1234.5,
      descricao: 'Ração', subcentro: 'Nutrição', doc: 'NF 000.000.518', cor: 'ambar', falta: 'falta_boleto', status: 'programado' });
    expect(l.forma).not.toBe('—');
  });
  it('a data financeira = pagamento; sem ele, o vencimento (a da tela)', () => {
    expect(linhaDoPdf(lanc({}), CTX).fin).toBe('2026-11-20');
    expect(linhaDoPdf(lanc({ data_pagamento: '2026-11-18' }), CTX).fin).toBe('2026-11-18');
    expect(DIMENSAO_DO_PDF).toEqual({ financeira: 'fin', competencia: 'comp', vencimento: 'venc', pagamento: 'pgto' });
  });
  it('entrada positiva; sem conta e sem forma: vazio e "—"; código que não é falta não conta como falta', () => {
    const l = linhaDoPdf(lanc({ sinal: 1, conta_bancaria_id: null, forma_pagamento: null, pronto_pagar: 'pronto_boleto', pronto_cor: 'verde' }), CTX);
    expect([l.valor, l.conta, l.forma, l.falta, l.cor]).toEqual([1234.5, '', '—', null, 'verde']);
  });
  it('status: realizado conciliado = "conciliado"', () => {
    expect(statusDoPdf(lanc({ status_transacao: 'realizado', conciliado: true }))).toBe('conciliado');
    expect(statusDoPdf(lanc({ status_transacao: 'Realizado' }))).toBe('realizado');
  });
  it('o "Data por: Financeira" agrupa pela data financeira (mês do pagamento, não do vencimento)', () => {
    const ls = [linhaDoPdf(lanc({ data_pagamento: '2026-10-30' }), CTX), linhaDoPdf(lanc({}), CTX)];
    expect(porMes(ls, 'fin').map((m) => m.mes)).toEqual(['out/2026', 'nov/2026']);
    expect(pdfDosLancamentos(ls, cabecalhoDoPdf(CTX, 'financeira', new Date(2026, 11, 3, 14, 5)), { dimensao: 'fin' }).getNumberOfPages()).toBeGreaterThan(0);
  });
  it('cabeçalho pela tela e nome do arquivo sem acento', () => {
    expect(cabecalhoDoPdf(CTX, 'vencimento', new Date(2026, 11, 3, 14, 5))).toEqual({ cliente: 'Cliente Exemplo', periodo: '2026 · nov',
      dataPor: 'Vencimento', filtros: 'Status: Programado', contas: 'todas', emitido: 'Emitido em 03/12/2026 14:05' });
    expect(cabecalhoDoPdf({ ...CTX, filtros: '' }, 'financeira', new Date(2026, 0, 1)).filtros).toBe('nenhum');
    expect(nomeDoArquivoPdf('NJ Pecuária', '2026 · nov')).toBe('lancamentos_NJ_Pecuaria_2026_nov.pdf');
  });
});
