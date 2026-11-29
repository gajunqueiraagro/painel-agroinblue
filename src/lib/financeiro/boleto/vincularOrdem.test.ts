/** Chat 29/11 11:16 + 11:20 — o caso real do NJ: guia R$ 506,84, vencimento e CNPJ NÃO lidos, busca "telefo". */
import { describe, expect, it } from 'vitest';
import { avaliar, maisPertoDe, motivosDoCandidato, ordenarCandidatos, type LancamentoParaVincular, type LidoParaVincular } from './vincularDaCaixa';

const GUIA: LidoParaVincular = { valor: 506.84, vencimento: null, documento: null, nome: null, numeroDoc: null };
const l = (id: string, venc: string, valor: number, fornecedor: string, descricao = 'Telefone'): LancamentoParaVincular => ({
  id, descricao, fornecedor, documento: null, valor, vencimento: venc, pagamento: null, status: 'programado', conta: 'BB' });
const LISTA = [l('a', '2026-12-01', 300, 'Energisa', 'Luz'), l('b', '2026-12-10', 120, 'Claro'), l('c', '2026-11-10', 90, 'Claro'),
  l('vivo', '2026-12-01', 506.84, 'Telefonica Brasil', 'Vivo Casa'), l('d', '2026-11-01', 80, 'Energisa', 'Luz'), l('e', '2027-01-01', 70, 'Oi')];

describe('vincular — ordem e Mais prováveis (11:16)', () => {
  it('O1 "os outros" em ordem CRONOLÓGICA crescente; a Vivo de valor exato + "telefo" vai para Mais prováveis', () => {
    const o = ordenarCandidatos(GUIA, LISTA, 'telefo', '2026-11-29');
    expect(o.maisProvaveis.map((c) => c.id)).toEqual(['vivo']);
    expect(o.outros.map((c) => c.vencimento)).toEqual(['2026-11-01', '2026-11-10', '2026-12-01', '2026-12-10', '2027-01-01']);
    expect(ordenarCandidatos(GUIA, LISTA, null, '2026-11-29').maisProvaveis).toEqual([]);
  });
  it('O2 a lista abre no vencimento mais perto de hoje (sem vencimento lido)', () => {
    expect(maisPertoDe(ordenarCandidatos(GUIA, LISTA, null, '2026-11-29').outros, '2026-11-29')).toBe('a');
  });
  it('O3 sem CNPJ lido: "fornecedor não lido no documento", nunca "outro fornecedor"; com CNPJ lido diferente: outro', () => {
    expect(avaliar(GUIA, LISTA[0]).porque).toContain('fornecedor não lido no documento');
    expect(avaliar(GUIA, LISTA[0]).porque).not.toContain('outro fornecedor');
    expect(avaliar({ ...GUIA, documento: '02558157000162' }, LISTA[0]).porque).toContain('outro fornecedor');
  });
  it('O4 (11:20) os motivos em ícones: ? não lido · fornecedor da busca · ✓ valor exato; âmbar quando difere', () => {
    const c = ordenarCandidatos(GUIA, LISTA, 'telefo', '2026-11-29').maisProvaveis[0];
    expect(motivosDoCandidato(c, GUIA).map((m) => `${m.chave}:${m.tom}`)).toEqual(['nao_lido:neutro', 'fornecedor:bate', 'valor:bate']);
    expect(motivosDoCandidato(avaliar(GUIA, LISTA[0]), GUIA).find((m) => m.chave === 'valor')).toMatchObject({ tom: 'difere', frase: 'valor −206,84' });
  });
});
