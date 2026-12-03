/**
 * PATR-BEM-MODAL-02 (4) — a aba Documentos do bem mostra SOZINHA a NF/boleto do LANÇAMENTO ligado (lida do lançamento, dono único):
 *   D1 a linha "NF 000.210.789 · do lançamento", sem ✕ (remove-se no lançamento); o documento do próprio bem segue com ✕
 *   D2 o rótulo: NF formatada, boleto pelo nome, sem número só o tipo. Dados SINTÉTICOS.
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AbaDocumentos, rotuloDoDocumentoDoLancamento } from './AbaDocumentos';
import { linhasDosDocumentos } from '@/lib/financeiro/notaDosDocumentos';
import type { LancDocumento } from '@/hooks/useLancamentoDocumentos';

vi.mock('@/hooks/usePatrimonio', () => ({ usePatrimonioApi: () => ({}), useRelerPatrimonio: () => async () => {} }));

const doc = (o: Partial<LancDocumento>): LancDocumento => ({
  id: 'd1', origem: 'lancamento', operacaoId: null, especie: 'nf', especieOC: null, nome: 'nota.pdf', numero: '210789', serie: '1', chaveAcesso: null,
  dataEmissao: '2026-09-30', valorDocumento: 17774, url: 'cli/nota.pdf', tipo: 'application/pdf', tamanhoBytes: 13000, observacao: null,
  emitenteId: null, emitenteNome: null, emitenteDocumento: null, cancelado: false, canceladoMotivo: null, versao: 1, ligadoAQtd: 1, ...o,
});

describe('aba Documentos do bem', () => {
  it('D1 o documento do lançamento aparece, sem ✕; o do bem segue com ✕', () => {
    render(<AbaDocumentos bemId="b" documentos={[{ id: 'p1', especie: 'laudo', nome: 'laudo.pdf', storage_path: 'x', tamanho_bytes: 10, criado_em: '2026-10-01T00:00:00Z' }]}
      doLancamento={linhasDosDocumentos([doc({})])} />);
    const l = screen.getByTestId('bem-documento-do-lancamento');
    expect(l.textContent).toContain('NF 000.210.789 · do lançamento');
    expect(l.querySelector('button[title^="Remover"]')).toBeNull();
    expect(screen.getAllByTitle('Remover (o arquivo fica guardado)')).toHaveLength(1);
  });
  it('D2 o rótulo', () => {
    expect(rotuloDoDocumentoDoLancamento({ principal: doc({}) })).toBe('NF 000.210.789');
    expect(rotuloDoDocumentoDoLancamento({ principal: doc({ especie: 'boleto', numero: '123' }) })).toBe('Boleto 123');
    expect(rotuloDoDocumentoDoLancamento({ principal: doc({ especie: 'comprovante', numero: null }) })).toBe('Comprovante');
  });
});
