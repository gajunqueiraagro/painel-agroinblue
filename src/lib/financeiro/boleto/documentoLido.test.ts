/** CAIXA-VINCULAR-01 · o documento manda (Chat 29/11 10:33) — o caso REAL da Energisa da Santa Rita, sem gravar nada. */
import { describe, expect, it } from 'vitest';
import { documentoDaLinha, mudancasDoDocumento, oQueFaltou } from './documentoLido';
import type { LinhaDaCaixa } from './caixaPorEmail';
import type { FaturaLida } from '@/lib/financeiro/consumo/lerFaturaConsumo';

const FATURA: FaturaLida = {
  tipo: 'energia', chave: '50261115413826000150660020202965201051064877', concessionaria: { nome: 'ENERGISA MS', cnpj: '15.413.826/0001-50' },
  numero: '296520', serie: '002', referencia: '2026-11', vencimento: '2026-12-16', valor: 61.29, uc: '177630505112', medidor: null, titular: null,
  endereco: null, consumoKwh: null, leitura: null, debitoAutomatico: null, linhaDigitavel: '83600000000-0 61290000000-1',
};
const linha = (o: Partial<LinhaDaCaixa>): LinhaDaCaixa => ({ chave: 'x', tipo: 'fatura', fontes: ['e1'], arquivo: 'fatura.pdf', arquivoTitulo: 'fatura.pdf',
  emitente: null, vencimento: null, valor: null, antigo: false, noSistema: { selo: null, texto: '', titulo: '' }, acoes: ['ignorar'], nota: null,
  notaNoSistema: null, boleto: null, previa: null, folha: null, resumo: null, analitica: null, fatura: null, posicao: null, gfd: null, relacao: null, nfse: null,
  rateio: null, boletoGuardadoId: null, feito: false, ...o });
/* o previsto real: "Conta energia - BTG", Energisa SEM CNPJ, R$ 100,00 estimado, venc 16/12/2026, Previsto, 1 anexo "Outro" */
const PREVISTO = { id: '29f60eb1', descricao: 'Conta energia - BTG', fornecedor: 'Energisa', documento: null, valor: 100, vencimento: '2026-12-16',
  pagamento: null, status: 'previsto', conta: 'BTG', fornecedorId: 'forn-energisa', documentos: ['outro'] };

describe('o documento manda — fatura NF3e da Energisa (Santa Rita, R$ 61,29)', () => {
  it('D1 a fatura vira NF com chave, nº, série, emitente CNPJ, valor, vencimento e a linha digitável (Boleto) — nunca "Outro"', () => {
    const d = documentoDaLinha(linha({ fatura: FATURA }));
    expect(d).toMatchObject({ especie: 'nf', numero: '296520', serie: '002', chave: FATURA.chave, valor: 61.29, vencimento: '2026-12-16',
      emitenteDocumento: '15413826000150', forma: 'Boleto', origemVencimento: 'nota' });
    expect(d?.rotulo).toBe('Conta de energia (NF3e) nº 296.520 série 002');
  });
  it('D2 o que muda no previsto: 100,00 → 61,29 · 16/12 igual · Previsto → Programado · ganha o CNPJ · + o documento (mutação: sem o status)', () => {
    const d = documentoDaLinha(linha({ fatura: FATURA }));
    const m = d ? mudancasDoDocumento(d, PREVISTO) : [];
    expect(m.map((x) => [x.campo, x.hoje, x.depois, x.muda])).toEqual([
      ['Valor', '100,00', '61,29', true],
      ['Vencimento', '16/12/2026', '16/12/2026', false],
      ['Status', 'Previsto', 'Programado', true],
      ['Forma', '—', 'Boleto (linha digitável)', true],
      ['Fornecedor', 'Energisa · sem CNPJ', 'ganha o CNPJ 15.413.826/0001-50', true],
      ['Documento', 'outro', '+ Conta de energia (NF3e) nº 296.520 série 002', true],
    ]);
  });
  it('D3 lançamento já PAGO: valor, vencimento e status não mudam (só ganha o documento)', () => {
    const d = documentoDaLinha(linha({ fatura: FATURA }));
    const m = d ? mudancasDoDocumento(d, { ...PREVISTO, status: 'realizado', documento: '15413826000150' }) : [];
    expect(m.filter((x) => x.muda).map((x) => x.campo)).toEqual(['Documento']);
  });
  it('D4 o arquivo que não deu documento (o boleto escaneado do Berrante): diz o que faltou; o boleto lido segue o caminho dele', () => {
    expect(documentoDaLinha(linha({ tipo: 'nada' }))).toBeNull();
    expect(oQueFaltou(linha({ tipo: 'nada' }))).toEqual(['tipo do documento', 'valor', 'vencimento', 'emitente']);
    expect(oQueFaltou(linha({ fatura: FATURA }))).toEqual([]);
  });
});

import { rotulosDosDocumentos } from './vincularApi';
describe('documentos do lançamento (Chat 11:03, 4)', () => {
  it('D5 XML + PDF da NF 000.763.360 = 1 documento com 2 arquivos; dois "outro" sem nº seguem dois', () => {
    expect(rotulosDosDocumentos(new Map([['NF 000.763.360', 2], ['outro', 2], ['boleto 19954', 1]])))
      .toEqual(['NF 000.763.360 · 2 arquivos', 'outro', 'outro', 'boleto 19954']);
  });
});
