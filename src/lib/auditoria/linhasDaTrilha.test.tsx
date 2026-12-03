/**
 * AUDITORIA-ABA-01 (mock v2 aprovado 17:55) — o caso do print (FMCD · R$ 10.000 · Bradesco), dados SINTÉTICOS com a forma dos eventos reais.
 *   A1 o motivo técnico vira português ("arquivo desfeito: AGO26 -<uuid>.csv" → "Desfez a importação do extrato de ago/26")
 *   A2 o editar: os campos de gente do dicionário (Descrição, Nº documento, Safra), a classificação em Subcentro · Centro · Atividade (2 sublinhas
 *      separadas — Gabriel 17:55), nunca plano_conta_id / macro / ids; gravação sem mudança de gente = sem linha
 *   A3 conciliar / desfazer pelo histórico do banco; cancelar e reativar = Situação
 *   A4 o mesmo autor no mesmo minuto = UMA linha ("— 2 eventos"), a ação mais forte no selo
 *   A5 a tabela: sublinha por campo, selo, técnico recolhido até o clique
 */
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { agruparNoMinuto, eventoDaConciliacao, eventoDoLancamento, motivoLegivel } from './linhasDaTrilha';
import { TabelaDeAuditoria } from '@/components/ui/tabela-de-auditoria';

const CAT = { safra: (id: string) => (id === 's-2627' ? '26/27 Pecuária' : undefined), fornecedor: (id: string) => (id === 'f-fmcd' ? 'FMCD Consultoria Sintética Ltda' : undefined) };
const CBI = { snapshot_historico_banco: 'PIX ENVIADO', snapshot_extrato_data: '2026-08-06', snapshot_extrato_valor: -10000, extrato_id: 'x1', id: 'c1' };

describe('AUDITORIA-ABA-01', () => {
  it('A1 o motivo em português', () => {
    expect(motivoLegivel('arquivo desfeito: AGO26 -b7e4052e-a3cc-43ea-b199-2f3aa2b545a1.csv')).toBe('Desfez a importação do extrato de ago/26');
    expect(motivoLegivel('Mês sem consumo de energia.')).toBe('Mês sem consumo de energia.');
    expect(motivoLegivel(null)).toBeNull();
  });

  it('A2 o editar: campos de gente, classificação em sublinhas, nada técnico', () => {
    const e = eventoDoLancamento({ id: 'e1', acao: 'editou', criadoEm: '2026-09-09T17:41:00Z', autorId: 'u1',
      antes: { descricao: 'PIX ENVIADO', numero_documento: '8031817', safra_id: null, updated_at: 'a' },
      depois: { descricao: 'Serviços prestados', numero_documento: '000.000.090', safra_id: 's-2627', updated_at: 'b' } }, 'Gabriel', CAT);
    /* a ORDEM é a do dicionário único (CAMPOS_AUDITAVEIS), a mesma da Central */
    expect(e?.campos).toEqual([
      { campo: 'Safra', antes: '—', depois: '26/27 Pecuária' },
      { campo: 'Nº documento', antes: '8031817', depois: '000.000.090' },
      { campo: 'Descrição', antes: 'PIX ENVIADO', depois: 'Serviços prestados' },
    ]);
    const c = eventoDoLancamento({ id: 'e2', acao: 'editou', criadoEm: '2026-12-02T17:36:00Z', autorId: 'u1',
      antes: { subcentro: 'Contab. Jurídico e Consultoria', centro_custo: 'Administração', escopo_negocio: 'pecuaria', plano_conta_id: 'p1', macro_custo: 'X' },
      depois: { subcentro: 'Salários e Encargos Administrativo', centro_custo: 'Mão de Obra', escopo_negocio: 'agricultura', plano_conta_id: 'p2', macro_custo: 'Y' } }, 'Gabriel', CAT);
    expect(c?.campos).toEqual([
      { campo: 'Subcentro', antes: 'Contab. Jurídico e Consultoria', depois: 'Salários e Encargos Administrativo' },
      { campo: 'Centro', antes: 'Administração', depois: 'Mão de Obra' },
      { campo: 'Atividade', antes: 'Pecuária', depois: 'Agricultura' },
    ]);
    expect(JSON.stringify(c?.campos)).not.toMatch(/p1|p2|macro|plano/);
    expect(eventoDoLancamento({ id: 'e3', acao: 'editou', criadoEm: '2026-12-02T17:36:00Z', autorId: 'u1', antes: { updated_at: 'a' }, depois: { updated_at: 'b' } }, 'G', CAT)).toBeNull();
  });

  it('A3 conciliar, desfazer, cancelar e reativar', () => {
    const conc = eventoDaConciliacao({ id: 'k1', acao: 'conciliacao_criada', criadoEm: '2026-09-09T13:55:00Z', autorId: 'u1', antes: null, depois: CBI, motivo: null }, 'Gabriel');
    expect(conc?.acao).toBe('conciliou');
    expect(conc?.campos[0].depois.replace(/ /g, ' ')).toBe('casado com o PIX ENVIADO de 06/08/2026 · R$ 10.000,00');
    const desf = eventoDaConciliacao({ id: 'k2', acao: 'conciliacao_desfeita', criadoEm: '2026-10-03T13:39:00Z', autorId: 'u1', antes: CBI, depois: CBI, motivo: 'mes errado' }, 'Gabriel');
    expect(desf?.acao).toBe('desfez');
    expect(desf?.titulo).toBe('Desfez a conciliação (motivo: "mes errado")');
    const canc = eventoDoLancamento({ id: 'e4', acao: 'cancelou', criadoEm: '2026-10-03T13:39:30Z', autorId: 'u1', antes: { cancelado: false },
      depois: { cancelado: true, cancelado_motivo: 'arquivo desfeito: AGO26 -b7e4052e-a3cc-43ea-b199-2f3aa2b545a1.csv' } }, 'Gabriel', CAT);
    expect(canc).toMatchObject({ acao: 'cancelou', titulo: 'Desfez a importação do extrato de ago/26', campos: [{ campo: 'Situação', antes: 'Ativo', depois: 'Cancelado' }] });
    const reat = eventoDoLancamento({ id: 'e5', acao: 'editou', criadoEm: '2026-10-03T14:22:00Z', autorId: 'u1', antes: { cancelado: true }, depois: { cancelado: false } }, 'Gabriel', CAT);
    expect(reat).toMatchObject({ acao: 'desfez', campos: [{ campo: 'Situação', antes: 'Cancelado', depois: 'Ativo (desfez o cancelamento)' }] });
  });

  it('A4 o mesmo autor no mesmo minuto = uma linha; a ação mais forte no selo', () => {
    const desf = eventoDaConciliacao({ id: 'k2', acao: 'conciliacao_desfeita', criadoEm: '2026-10-03T13:39:05Z', autorId: 'u1', antes: CBI, depois: CBI, motivo: 'mes errado' }, 'Gabriel');
    const canc = eventoDoLancamento({ id: 'e4', acao: 'cancelou', criadoEm: '2026-10-03T13:39:30Z', autorId: 'u1', antes: { cancelado: false },
      depois: { cancelado: true, cancelado_motivo: 'arquivo desfeito: AGO26 -x.csv' } }, 'Gabriel', CAT);
    const outro = eventoDoLancamento({ id: 'e6', acao: 'editou', criadoEm: '2026-10-03T13:39:40Z', autorId: 'u2', antes: { descricao: 'a' }, depois: { descricao: 'b' } }, 'Solange', CAT);
    const linhas = agruparNoMinuto([desf!, canc!, outro!]);
    expect(linhas).toHaveLength(2);
    const juntas = linhas.find((l) => l.autor === 'Gabriel')!;
    expect(juntas).toMatchObject({ eventos: 2, acao: 'cancelou' });
    expect(juntas.campos.map((c) => c.campo)).toEqual(['Situação', 'Conciliação']);
  });

  it('A5 a tabela: sublinha por campo, selo, técnico recolhido', () => {
    const e = eventoDoLancamento({ id: 'e1', acao: 'editou', criadoEm: '2026-09-09T17:41:00Z', autorId: 'u1',
      antes: { descricao: 'PIX ENVIADO', numero_documento: '8031817' }, depois: { descricao: 'Serviços prestados', numero_documento: '000.000.090' } }, 'Gabriel', CAT);
    render(<TabelaDeAuditoria linhas={agruparNoMinuto([e!])} />);
    expect(screen.getAllByTestId('auditoria-linha')).toHaveLength(1);
    expect(screen.getAllByTestId('auditoria-sublinha')).toHaveLength(1);
    expect(screen.getByTestId('auditoria-linha').textContent).toContain('Editou');
    expect(screen.queryByTestId('auditoria-tecnico')).toBeNull();
    fireEvent.click(screen.getByTestId('auditoria-ver-tecnico'));
    expect(screen.getByTestId('auditoria-tecnico').textContent).toContain('financeiro_lancamentos_v2');
    for (const td of document.querySelectorAll('td.truncate')) expect(td.getAttribute('title')).toBe(td.textContent);
  });
});
