/** CONC-EXATA-LISTA-01 — a lista só das exatas (dado SINTÉTICO). */
import { describe, it, expect } from 'vitest';
import { linhasDasExatas, totaisDasExatas } from './listaDasExatas';
import type { EspOfx } from '@/components/conciliacao/TabelaExtratoDoMes';
import type { EspCandidato } from './mesaDoDia';
import type { CandidatoConciliacao } from '@/hooks/useConciliacaoDoMes';
import type { EstadoDaLinhaSemPar } from './motorAmpliado';

const ofx = (id: string, valor: number, data = '2026-11-03'): EspOfx => ({ extrato_id: id, data, historico: `PAGAMENTO DE BOLETO - FORNECEDOR ${id}`,
  documento: null, valor, status: 'sem_vinculo', flag_dup: false, flag_investimento: false });
const cand = (id: string, saldo: number, extra: Partial<CandidatoConciliacao> = {}): CandidatoConciliacao => ({ id, descricao: `Compra ${id}`,
  favorecido: `Fornecedor ${id}`, numeroDocumento: null, dataReferencia: '2026-11-03', valor: saldo, status: 'programado', jaConciliado: 0, saldo,
  deltaValor: 0, deltaDias: 1, score: 1, preMarcado: true, ambiguo: false, indisponivel: false, motivoIndisponivel: null, exata: true,
  documentoCasa: 'cnpj', ...extra });
const esp = (id: string): EspCandidato => ({ lancamento_id: id, data_vencimento: '2026-11-10', competencia: '2026-10-02', valor: 117.82,
  valor_assinado: -117.82, sinal: '-', descricao: 'Avental de raspa', centro: 'Pecuária', subcentro: 'Ferramentas e Equipamentos Pecuária',
  status_transacao: 'programado', cenario: 'realizado', cultura: null, numero_documento: '000.210.617', tipo_documento: 'NF', favorecido_id: 'f',
  fornecedor: 'Fornecedor Sintético Ltda', safra_codigo: null, safra_descricao: null, vencido: false, ja_conciliado: false, sem_conta: false });

const estados = new Map<string, EstadoDaLinhaSemPar>([
  ['e1', { tipo: 'exata', n: 1, candidato: cand('L1', -117.82) }],
  ['e2', { tipo: 'possiveis', n: 2 }],
  ['e3', { tipo: 'exata', n: 1, candidato: cand('L3', -50, { outraConta: true }) }],
  ['e4', { tipo: 'exata', n: 1, candidato: cand('L1', -117.82) }],
  ['e5', { tipo: 'exata', n: 1, candidato: cand('L5', -10, { documentoCasa: null, deltaDias: 0 }) }],
]);
const semPar = [ofx('e1', -117.82), ofx('e2', -9), ofx('e3', -50), ofx('e4', -117.82), ofx('e5', -10)];
const estadoDe = (e: EspOfx) => estados.get(e.extrato_id);

describe('linhasDasExatas', () => {
  it('só exata da MESMA conta, cada lançamento uma vez (o 1º movimento); possíveis e outra conta ficam fora', () => {
    const ls = linhasDasExatas(semPar, estadoDe, new Map([['L1', esp('L1')]]), new Set());
    expect(ls.map((l) => [l.extratoId, l.lancamentoId])).toEqual([['e1', 'L1'], ['e5', 'L5']]);
  });
  it('o dado do espelho completa a linha; sem ele, o do motor (nada inventado)', () => {
    const [a, b] = linhasDasExatas(semPar, estadoDe, new Map([['L1', esp('L1')]]), new Set());
    expect([a.competencia, a.vencimento, a.subcentro, a.nf, a.fornecedor, a.valor]).toEqual(
      ['2026-10-02', '2026-11-10', 'Ferramentas e Equipamentos Pecuária', '000.210.617', 'Fornecedor Sintético Ltda', 117.82]);
    expect([b.competencia, b.subcentro, b.fornecedor, b.descricao]).toEqual([null, null, 'Fornecedor L5', 'Compra L5']);
  });
  it('o Por que diz o que casou', () => {
    const [a, b] = linhasDasExatas(semPar, estadoDe, new Map([['L1', esp('L1')]]), new Set());
    expect(a.porque).toBe('valor igual · CNPJ do fornecedor no banco · NF 000.210.617 · 1 dia de diferença');
    expect(b.porque).toBe('valor igual · fornecedor no texto do banco · mesma data');
  });
  it('"Não é esta" tira a linha; o lançamento fica livre para o próximo movimento que o pediu', () => {
    expect(linhasDasExatas(semPar, estadoDe, new Map(), new Set(['e1'])).map((l) => l.extratoId)).toEqual(['e4', 'e5']);
  });
  it('totais: a coluna do banco (aditiva) e as marcadas', () => {
    const ls = linhasDasExatas(semPar, estadoDe, new Map(), new Set());
    expect(totaisDasExatas(ls, new Set(['e5']))).toEqual({ total: -127.82, marcadas: -10, nMarcadas: 1 });
  });
});
