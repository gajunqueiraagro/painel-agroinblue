/** CARTAO-FATURA-04 (mock v2) — a tabela de linha única e o DETALHE Fatura × Sistema (dado SINTÉTICO) */
import { describe, expect, it } from 'vitest';
import type { LinhaDoGrupo } from './gruposDaFatura';
import type { LancamentoNoCartao } from './linhasDaFatura';
import { camposDoDetalhe, deltaDaLinha, descricaoCurta, emOrdemDeFazer, loteDeAjustes, outrosCandidatos } from './situacaoDaFatura';
import { itensDoLote } from './gravarDaFatura';

const C = 'cartao-a'; const V = '2026-10-16';
const ex = (x: Partial<LancamentoNoCartao>): LancamentoNoCartao => ({ id: 'e', contaId: C, vencimento: V, competencia: '2026-09-22', valorCent: 44825,
  descricao: 'NF 1.025 · OLEO EXEMPLO, FILTRO · 6 itens 1/6', fornecedor: 'Autopecas Exemplo', parcela: { k: 1, n: 6 }, status: 'programado',
  atualizadoEm: '2026-11-30T10:00:00Z', nf: '1025', ...x });
let o = 0;
const g = (gesto: LinhaDoGrupo['gesto'], valorCent: number, e: LancamentoNoCartao | null, grupo: LinhaDoGrupo['grupo'] = 'diferenca'): LinhaDoGrupo => ({
  grupo, gesto, existente: e, sugestao: null, contaSugerida: '—', oQueFaz: 'ajustar?',
  linha: { ordem: ++o, secao: 'Compras', dataCompra: '2026-09-22', descricao: 'AUTOPECAS EXEMPLO PARC 01/06', pais: 'BR', valorCent, parcela: { k: 1, n: 6 },
    exterior: null, tipo: 'compra', titular: null, finalCartao: null } });
const nomes = { nomeDaConta: (id: string) => (id === C ? 'Cartão Exemplo' : id), nomeDoPlano: () => 'Conta Exemplo', nomeDaFazenda: () => 'Fazenda Exemplo',
  nf: (s: string) => s.padStart(9, '0').replace(/(\d{3})(\d{3})(\d{3})/, '$1.$2.$3') };

describe('CARTAO-FATURA-04 — tabela v2 e detalhe', () => {
  it('T1 a descrição curta tira o "NF … ·" e o "· N itens"; o Δ com sinal, "venc." quando só o vencimento difere', () => {
    expect(descricaoCurta('NF 10.025 · OLEO MOTOR, FILTRO · 6 itens 1/6')).toBe('OLEO MOTOR, FILTRO');
    expect(descricaoCurta('Capota Exemplo 7/10')).toBe('Capota Exemplo 7/10');
    expect(deltaDaLinha(g('ajustar', 70826, ex({})), V)).toBe('+260,01');
    expect(deltaDaLinha(g('ajustar', 40000, ex({})), V)).toBe('−48,25');
    expect(deltaDaLinha(g('ajustar', 44825, ex({ vencimento: '2026-10-06' })), V)).toBe('venc.');
    expect(deltaDaLinha(g('nada', 44825, ex({}), 'parcela_casa'), V)).toBe('');
  });
  it('T2 a ordem padrão: o que falta fazer primeiro (Δ, ⇄, +), depois a ordem da fatura', () => {
    const a = g('nada', 1, ex({}), 'ja_lancado'); const b = g('lancar', 1, null, 'nova_classificar'); const c = g('ajustar', 1, ex({})); const d = g('mover', 1, ex({ contaId: 'x' }), 'mover');
    expect(emOrdemDeFazer([a, b, c, d]).map((x) => x.linha.ordem)).toEqual([c, d, b, a].map((x) => x.linha.ordem));
  });
  it('T3 o detalhe: os dois lados de cada campo; ✓ no que bate, ≠ com o Δ no valor; NF 000.000.000', () => {
    const cs = camposDoDetalhe(g('ajustar', 70826, ex({})), { vencimento: V, produto: 'CARTAO', finalCartao: '1234' }, nomes);
    const por = Object.fromEntries(cs.map((c) => [c.campo, c]));
    expect(por.Valor).toMatchObject({ fatura: '708,26', sistema: '448,25', marca: 'difere', nota: '+260,01' });
    expect(por.Vencimento).toMatchObject({ fatura: '16/10/2026', sistema: '16/10/2026', marca: 'igual' });
    expect(por.Parcela).toMatchObject({ fatura: '1/6', sistema: '1/6', marca: 'igual' });
    expect(por.NF.sistema).toBe('000.001.025');
    expect(por['Cartão'].sistema).toBe('Cartão Exemplo');
  });
  it('T4 "Escolher outro…": o mesmo valor ou a mesma compra, fora o escolhido; deste cartão e deste venc. primeiro', () => {
    const atual = ex({ id: 'atual' });
    const lista = [ex({ id: 'longe', contaId: 'outro', valorCent: 70826 }), ex({ id: 'aqui', valorCent: 70826 }), atual, ex({ id: 'nada', valorCent: 1, descricao: 'x', fornecedor: null })];
    expect(outrosCandidatos(g('ajustar', 70826, atual), lista, C, V).map((e) => e.id)).toEqual(['aqui', 'longe']);
  });
  it('T5 os itens do Aplicar: um por linha (venc. = mover neste cartão, só valor = ajustar), com a chave; sem a hora da leitura não vai', () => {
    const cap = g('ajustar', 8900, ex({ id: 'cap', valorCent: 8900, vencimento: '2026-10-06' }));
    const dez = g('ajustar', 11000, ex({ id: 'dez', valorCent: 10000, vencimento: '2026-10-06' }));
    const sem = g('ajustar', 10500, ex({ id: 'sem', valorCent: 10000, atualizadoEm: null }));
    const r = itensDoLote(loteDeAjustes([cap, dez, sem], C, V), [cap, dez, sem]);
    /* o vencimento = `mover` neste cartão (com o valor junto se também difere); cada item com a CHAVE da linha */
    expect(r.itens.map(({ chave, ...i }) => [i, typeof chave === 'string' && chave.endsWith('|1')])).toEqual([
      [{ ordem: cap.linha.ordem, gesto: 'mover', lancamento_id: 'cap', lido_em: '2026-11-30T10:00:00Z' }, true],
      [{ ordem: dez.linha.ordem, gesto: 'mover', lancamento_id: 'dez', lido_em: '2026-11-30T10:00:00Z', valor: 110 }, true],
    ]);
    expect(r.semLeitura).toEqual([sem.linha.ordem]);
  });
});
