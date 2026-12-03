/**
 * PARCELAMENTOS-01 · a coluna Anexo — dados SINTÉTICOS.
 *   A1 compra: o contrato + as parcelas, a NF ligada às N parcelas conta UMA vez · A2 seguro: os dele + os da compra dele; sem compra, só os dele
 *   A3 o documento do dono no formato do clipe (espécie que o lançamento não conhece = "outro" com o rótulo no nome) · A4 cancelado não conta
 */
import { describe, it, expect } from 'vitest';
import type { LancDocumento } from '@/hooks/useLancamentoDocumentos';
import { anexosPorDono, documentoDoDono, resumoDosAnexos } from './anexosDoDono';

const doc = (id: string, o: Partial<LancDocumento> = {}): LancDocumento => ({
  ...documentoDoDono({ id, especie: 'boleto', nome: `${id}.pdf`, storage_path: `cli/${id}.pdf`, criado_em: '2026-10-02T12:00:00Z' }), ...o,
});
const NF = doc('nf-1', { especie: 'nf', numero: '000.000.288', nome: 'nf.pdf' });
const entrada = {
  lancsDoContrato: new Map([['fin-1', ['l1', 'l2', 'l3']]]),
  docsDoLancamento: new Map([['l1', [NF, doc('bol-1')]], ['l2', [NF, doc('bol-2')]], ['l3', [NF, doc('bol-3', { cancelado: true })]]]),
  docsDoContrato: new Map([['fin-1', [doc('ctr-1', { especie: 'outro', nome: 'Contrato · contrato.pdf' })]]]),
  docsDoSeguro: new Map([['seg-1', [doc('apo-1', { especie: 'outro', nome: 'Apólice · apolice.pdf' })]], ['seg-2', [doc('apo-2')]]]),
};

describe('anexos do dono', () => {
  it('A1/A4 a compra: o contrato + as parcelas; a NF das 3 parcelas conta uma vez; o boleto cancelado não conta', () => {
    const r = anexosPorDono([{ id: 'fin-1', tipo: 'contrato', financiamentoId: 'fin-1' }], entrada);
    expect(r.get('fin-1')?.map((l) => l.principal.id).sort()).toEqual(['bol-1', 'bol-2', 'ctr-1', 'nf-1']);
  });
  it('A2 o seguro: os dele + os da compra dele; sem compra, só os dele', () => {
    const r = anexosPorDono([{ id: 'seg-1', tipo: 'seguro', financiamentoId: 'fin-1' }, { id: 'seg-2', tipo: 'seguro', financiamentoId: null }], entrada);
    expect(r.get('seg-1')?.map((l) => l.principal.id).sort()).toEqual(['apo-1', 'bol-1', 'bol-2', 'ctr-1', 'nf-1']);
    expect(r.get('seg-2')?.map((l) => l.principal.id)).toEqual(['apo-2']);
  });
  it('A3 o documento do dono: apólice vira "outro" com o rótulo no nome; o arquivo é o caminho do storage; boleto fica boleto', () => {
    const a = documentoDoDono({ id: 'x', especie: 'apolice', nome: 'apolice.pdf', storage_path: 'cli/seguros/x.pdf', criado_em: '2026-12-03T10:00:00Z' });
    expect([a.especie, a.nome, a.url, a.dataEmissao, a.origem]).toEqual(['outro', 'Apólice · apolice.pdf', 'cli/seguros/x.pdf', '2026-12-03', 'lancamento']);
    expect(documentoDoDono({ id: 'y', especie: 'boleto', nome: 'b.pdf', storage_path: null, criado_em: null }).nome).toBe('b.pdf');
  });
  it('o title do clipe: quantos e os 3 primeiros', () => {
    const r = anexosPorDono([{ id: 'fin-1', tipo: 'contrato', financiamentoId: 'fin-1' }], entrada).get('fin-1') ?? [];
    expect(resumoDosAnexos(r)).toMatch(/^4 documentos · /);
    expect(resumoDosAnexos([])).toBe('sem documento');
  });
});
