/**
 * AUDITORIA-CENTRAL-01 (mock v1 aprovado 17:35) — dados SINTÉTICOS com a forma das linhas reais do `audit_log`.
 *   C1 "O quê" por tabela: o lançamento (descrição · fornecedor · valor), o documento e a conciliação pelo lançamento DELES, o fornecedor, o extrato
 *   C2 "O que mudou" numa frase: Valor 974,63 → 974,62 · Cancelado: "motivo" · Casou com o extrato "…" de dd/mm/aaaa · Recebimento — → PIX
 *   C3 agrupar: o MESMO registro + usuário + minuto = UMA linha "Criou e anexou a NF … e o boleto"; outro registro no mesmo minuto = outra linha
 *   C4 nada técnico na linha (ids, tabela, url); a gravação sem mudança de gente não aparece; a busca ignora acento
 *   C5 a tela: as linhas, o detalhe com Campo · Antes · Depois, o técnico recolhido até o clique, "Abrir o lançamento"
 */
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { agruparDaCentral, eventoDaCentral, linhaCasaNaBusca, tabelasDaTela, type ContextoDaCentral, type LinhaDoAuditLog } from './central';
import { DetalheDaCentral } from '@/pages/AuditoriaTab';

const L1 = '11111111-1111-4111-8111-111111111111';
const F1 = '22222222-2222-4222-8222-222222222222';
const CTX: ContextoDaCentral = {
  autor: (id) => (id === 'u1' ? 'Solange M. Santana' : 'Usuário'),
  lancamento: (id) => (id === L1 ? { descricao: 'Diesel B S10, Arla 32 Granel', valor: -813.39, favorecidoId: F1 } : undefined),
  fornecedor: (id) => (id === F1 ? 'Chiesa & Filho Sintética Ltda' : undefined),
  catalogos: { fornecedor: (id) => (id === F1 ? 'Chiesa & Filho Sintética Ltda' : undefined) },
};
const linha = (o: Partial<LinhaDoAuditLog>): LinhaDoAuditLog => ({
  id: 'a', created_at: '2026-12-02T19:29:10Z', usuario_id: 'u1', modulo: 'financeiro', acao: 'editou', tabela_origem: 'financeiro_lancamentos_v2',
  registro_id: L1, resumo: null, dados_anteriores: null, dados_novos: null, ...o,
});
const SNAP_L = { id: L1, descricao: 'Diesel B S10, Arla 32 Granel', valor: 813.39, favorecido_id: F1, cancelado: false };
const nbsp = (s: string) => s.replace(/ /g, ' ');

describe('AUDITORIA-CENTRAL-01', () => {
  it('C1 "O quê" por tabela', () => {
    const criou = eventoDaCentral(linha({ acao: 'criou', dados_novos: SNAP_L }), CTX)!;
    expect(nbsp(criou.oQue)).toBe('Lançamento "Diesel B S10, Arla 32 Granel" · Chiesa & Filho Sintética Ltda · R$ 813,39');
    expect(criou).toMatchObject({ tela: 'Lançamentos', acao: 'criou', mudou: 'Criou', lancamentoId: L1 });
    const doc = eventoDaCentral(linha({ id: 'd', acao: 'criou', tabela_origem: 'financeiro_lancamento_documentos', registro_id: 'doc1',
      dados_novos: { id: 'doc1', lancamento_id: L1, especie: 'nf', numero: '000.069.728', nome: 'nota.pdf', url: 'https://x/y.pdf' } }), CTX)!;
    expect(nbsp(doc.oQue)).toBe(nbsp(criou.oQue));
    expect(doc).toMatchObject({ registro: L1, lancamentoId: L1, mudou: 'Anexou a NF 000.069.728 (PDF)' });
    const forn = eventoDaCentral(linha({ tabela_origem: 'financeiro_fornecedores', registro_id: F1,
      dados_anteriores: { nome: 'Alessandro Sintético & Cia Ltda', tipo_recebimento: null, updated_at: 'a' },
      dados_novos: { nome: 'Alessandro Sintético & Cia Ltda', tipo_recebimento: 'PIX', updated_at: 'b' } }), CTX)!;
    expect(forn).toMatchObject({ tela: 'Fornecedores', oQue: 'Fornecedor "Alessandro Sintético & Cia Ltda"', mudou: 'Recebimento — → PIX' });
    const ext = eventoDaCentral(linha({ tabela_origem: 'extrato_bancario_v2', registro_id: 'e1',
      dados_anteriores: { descricao: 'PIX ENVIADO', data_movimento: '2026-11-10', valor: -50, status: 'pendente' },
      dados_novos: { descricao: 'PIX ENVIADO', data_movimento: '2026-11-10', valor: -50, status: 'conciliado' } }), CTX)!;
    expect(nbsp(ext.oQue)).toBe('Extrato "PIX ENVIADO" de 10/11/2026 · R$ 50,00');
    expect(tabelasDaTela('Lançamentos')).toEqual(['financeiro_lancamentos_v2', 'financeiro_lancamento_documentos', 'financeiro_documento_vinculos']);
  });

  it('C2 "O que mudou" numa frase', () => {
    const val = eventoDaCentral(linha({ dados_anteriores: { ...SNAP_L, valor: 974.63 }, dados_novos: { ...SNAP_L, valor: 974.62 } }), CTX)!;
    expect(val.mudou).toMatch(/^Valor .*974,63 → .*974,62$/);
    const canc = eventoDaCentral(linha({ acao: 'cancelou', dados_anteriores: SNAP_L, dados_novos: { ...SNAP_L, cancelado: true, cancelado_motivo: 'Mês sem consumo de energia.' } }), CTX)!;
    expect(canc).toMatchObject({ acao: 'cancelou', mudou: 'Cancelado: "Mês sem consumo de energia."' });
    const conc = eventoDaCentral(linha({ acao: 'criou', tabela_origem: 'conciliacao_bancaria_itens', registro_id: 'c1',
      dados_novos: { lancamento_id: L1, snapshot_historico_banco: 'DÉBITO AUTOMÁTICO', snapshot_extrato_data: '2026-11-10', extrato_id: 'x' } }), CTX)!;
    expect(conc).toMatchObject({ acao: 'conciliou', tela: 'Conciliação', mudou: 'Casou com o extrato "DÉBITO AUTOMÁTICO" de 10/11/2026', lancamentoId: L1 });
    const desf = eventoDaCentral(linha({ tabela_origem: 'conciliacao_bancaria_itens', registro_id: 'c1',
      dados_anteriores: { lancamento_id: L1, desfeito_em: null }, dados_novos: { lancamento_id: L1, desfeito_em: '2026-12-02', desfeito_motivo: 'mês errado' } }), CTX)!;
    expect(desf).toMatchObject({ acao: 'desfez', mudou: 'Desfez a conciliação (motivo: "mês errado")' });
  });

  it('C3 agrupar: mesmo registro + usuário + minuto = uma linha', () => {
    const evs = [
      eventoDaCentral(linha({ id: 'l', acao: 'criou', created_at: '2026-12-02T19:29:05Z', dados_novos: SNAP_L }), CTX)!,
      eventoDaCentral(linha({ id: 'd1', acao: 'criou', created_at: '2026-12-02T19:29:20Z', tabela_origem: 'financeiro_lancamento_documentos', registro_id: 'doc1',
        dados_novos: { lancamento_id: L1, especie: 'nf', numero: '000.069.728', nome: 'n.pdf' } }), CTX)!,
      eventoDaCentral(linha({ id: 'd2', acao: 'criou', created_at: '2026-12-02T19:29:40Z', tabela_origem: 'financeiro_lancamento_documentos', registro_id: 'doc2',
        dados_novos: { lancamento_id: L1, especie: 'boleto', nome: 'b.pdf' } }), CTX)!,
      eventoDaCentral(linha({ id: 'f', acao: 'criou', created_at: '2026-12-02T19:29:50Z', tabela_origem: 'financeiro_fornecedores', registro_id: F1, dados_novos: { nome: 'Outro' } }), CTX)!,
    ];
    const ls = agruparDaCentral(evs);
    expect(ls).toHaveLength(2);
    const juntos = ls.find((l) => l.lancamentoId === L1)!;
    expect(juntos).toMatchObject({ eventos: 3, acao: 'criou', mudou: 'Criou e anexou a NF 000.069.728 (PDF) e o boleto (PDF)' });
  });

  it('C4 nada técnico na linha; sem mudança de gente = some; a busca sem acento', () => {
    const ev = eventoDaCentral(linha({ dados_anteriores: { ...SNAP_L, valor: 1 }, dados_novos: { ...SNAP_L, valor: 2 } }), CTX)!;
    expect(`${ev.oQue} ${ev.mudou}`).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}|financeiro_|https?:/);
    expect(eventoDaCentral(linha({ dados_anteriores: { ...SNAP_L, updated_at: 'a' }, dados_novos: { ...SNAP_L, updated_at: 'b' } }), CTX)).toBeNull();
    expect(eventoDaCentral(linha({ tabela_origem: 'financeiro_fornecedores', dados_anteriores: { nome: 'X', nome_norm: 'x' }, dados_novos: { nome: 'X', nome_norm: 'y' } }), CTX)).toBeNull();
    const [l] = agruparDaCentral([ev]);
    expect(linhaCasaNaBusca(l, 'chiesa')).toBe(true);
    expect(linhaCasaNaBusca(l, 'ARLA')).toBe(true);
    expect(linhaCasaNaBusca(l, 'lancamento')).toBe(true);
    expect(linhaCasaNaBusca(l, 'boleto')).toBe(false);
  });

  it('C5 o detalhe: Campo · Antes · Depois, o técnico recolhido, "Abrir o lançamento"', () => {
    const ev = eventoDaCentral(linha({ dados_anteriores: { ...SNAP_L, valor: 974.63 }, dados_novos: { ...SNAP_L, valor: 974.62 } }), CTX)!;
    const [l] = agruparDaCentral([ev]);
    const abrir = vi.fn();
    render(<DetalheDaCentral linha={l} onFechar={() => {}} onAbrirLancamento={abrir} />);
    expect(screen.getAllByTestId('central-detalhe-campo')).toHaveLength(1);
    expect(screen.getByTestId('central-detalhe-campo').textContent).toMatch(/^Valor/);
    expect(screen.queryByTestId('central-tecnico')).toBeNull();
    fireEvent.click(screen.getByTestId('central-ver-tecnico'));
    expect(screen.getByTestId('central-tecnico').textContent).toContain('financeiro_lancamentos_v2');
    fireEvent.click(screen.getByTestId('central-abrir-lancamento'));
    expect(abrir).toHaveBeenCalledWith(L1);
    for (const td of document.querySelectorAll('td.truncate')) expect(td.getAttribute('title')).toBe(td.textContent);
  });
});
