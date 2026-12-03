/* FIN-FILTROS-03 adendo (Gabriel 07:46, Chat 08:12) — na lista do Fornecedor, quem tem lançamento nos filtros de agora vem PRIMEIRO */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ordemDoFiltroDeFornecedor } from '@/lib/financeiro/listaPaginaV2';

describe('FIN-FILTROS-03 — a ordem da lista do Fornecedor', () => {
  it('com lançamento primeiro (maior "N lanç." antes; empate na ordem do cadastro), os de 0 depois na ordem do cadastro', () => {
    const l = [{ id: 'meta', uso: 0 }, { id: 'a', uso: 3 }, { id: 'z', uso: 0 }, { id: 'b', uso: 12 }, { id: 'c', uso: 3 }];
    expect(ordemDoFiltroDeFornecedor(l).map((f) => f.id)).toEqual(['b', 'a', 'c', 'meta', 'z']);
  });
  it('sem o uso lido (nulo), a ordem do cadastro; não muda a lista recebida', () => {
    const l = [{ id: 'x', uso: null }, { id: 'y', uso: null }];
    expect(ordemDoFiltroDeFornecedor(l).map((f) => f.id)).toEqual(['x', 'y']);
    expect(l.map((f) => f.id)).toEqual(['x', 'y']);
  });
  it('a tela usa a ordem e manda o "CNPJ · Cidade/UF" como detalhe da linha', () => {
    const tela = readFileSync(resolve(__dirname, '../../pages/FinanceiroV2Tab.tsx'), 'utf8');
    expect(tela).toContain('ordemDoFiltroDeFornecedor(fornecedoresDoFiltro).map((f) => ({');
    expect(tela).toContain('value: f.id, label: f.nome, detalhe: linhaDoDocumentoDoFornecedor(f) || undefined,');
  });
});
