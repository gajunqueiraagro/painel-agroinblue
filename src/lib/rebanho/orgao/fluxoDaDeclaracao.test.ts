/** REBANHO-ORGAO-01 (Gabriel 29/11) — o fluxo e a leitura da declaração aprovada. Dados FICTÍCIOS. */
import { describe, expect, it } from 'vitest';
import { FAIXAS } from './tipos';
import { comMetaDe, editadosComFluxo, ehDaEtapa, estadoDoFluxo, fluxoDe, lerDeclaracaoAprovada, mudancasDoAprovado } from './fluxoDaDeclaracao';

const CAB = (campanha: string) => ['Comprovante da Declaração Semestral de Rebanhos',
  'Declaração: | 99990001 | Usuário Registro: | FULANO | Data do Registro: | 28/11/2026 10:00:00',
  `Produtor: | 0 - FULANO | Campanha: | DECLARAÇÃO DE REBANHO ${campanha}/2026 - EXEMPLO`, 'ESPÉCIE: | BOVINO | TRANSF. DE ERA'];
const BOV = ['0 A 12 MESES | 10 | 5 | 1 | 0 | 0 | 0 | 14', '13 A 24 MESES | 20 | 0 | 0 | 0 | 0 | 4 | 16', '25 A 36 MESES | 30 | 0 | 0 | 2 | 4 | 0 | 32',
  'ACIMA DE 36 MESES | 40 | 0 | 0 | 0 | 0 | 0 | 40', '0 A 12 MESES | 1 | 1 | 0 | 0 | 0 | 0 | 2', '13 A 24 MESES | 2 | 0 | 0 | 0 | 0 | 0 | 2',
  '25 A 36 MESES | 3 | 0 | 0 | 0 | 0 | 0 | 3', 'ACIMA DE 36 MESES | 4 | 0 | 0 | 0 | 0 | 0 | 4', 'TOTAL | 110 | 6 | 1 | 2 | 4 | 4 | 113',
  'ESPÉCIE: | OVINO | TRANSF. DE ERA', '0 A 12 MESES | 6 | 0 | 0 | 0 | 0 | 0 | 0 | 6'];

describe('o fluxo da declaração', () => {
  it('a declarar → registrada → enviada → declarada; editada depois de registrar volta a "a declarar"', () => {
    const fl = fluxoDe(editadosComFluxo({ F: { nascimentos: 1 } }, { registrada: { em: '2026-11-29T10:00:00Z', versao: 3 } }));
    expect(estadoDoFluxo('rascunho', 3, fl)).toBe('registrada');
    expect(estadoDoFluxo('rascunho', 4, fl)).toBe('a_declarar');
    expect(estadoDoFluxo('rascunho', 3, { ...fl, enviada: { em: 'x', destino: 'contador' } })).toBe('enviada');
    expect(estadoDoFluxo('declarada', 9, {})).toBe('declarada');
    expect(estadoDoFluxo(null, null, {})).toBe('a_declarar');
  });
  it('a edição de uma célula preserva a data da última declaração e o fluxo', () => {
    expect(comMetaDe({ F: { nascimentos: 2 } }, { ultima_declaracao: { data: '2026-05-04' }, fluxo: { registrada: { em: 'x', versao: 1 } }, F: {} }))
      .toEqual({ F: { nascimentos: 2 }, ultima_declaracao: { data: '2026-05-04' }, fluxo: { registrada: { em: 'x', versao: 1 } } });
  });
});

describe('o Comprovante da Declaração Semestral aprovado', () => {
  it('lê nº, data, campanha e as 8 linhas do BOVINO (o ovino fica fora), cada uma conferida', () => {
    const r = lerDeclaracaoAprovada([...CAB('NOVEMBRO'), ...BOV]);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect([r.aprovada.numero, r.aprovada.data, r.aprovada.campanha]).toEqual(['99990001', '2026-11-28', { mes: 11, ano: 2026 }]);
    expect(r.aprovada.linhas.F.map((l) => l.atual)).toEqual([14, 16, 32, 40]);
    expect(r.aprovada.linhas.M.map((l) => l.atual)).toEqual([2, 2, 3, 4]);
  });
  it('linha que não fecha ou total que não bate = nada (nunca adivinha)', () => {
    expect(lerDeclaracaoAprovada([...CAB('NOVEMBRO'), ...BOV.map((l, i) => (i === 0 ? l.replace('| 14', '| 15') : l))]).ok).toBe(false);
    expect(lerDeclaracaoAprovada([...CAB('NOVEMBRO'), ...BOV.map((l) => (l.startsWith('TOTAL') ? l.replace('| 113', '| 999') : l))]).ok).toBe(false);
  });
  it('é DESTA etapa só pela campanha (novembro/2026 sim; maio/2026 não)', () => {
    const nov = lerDeclaracaoAprovada([...CAB('NOVEMBRO'), ...BOV]); const mai = lerDeclaracaoAprovada([...CAB('MAIO'), ...BOV]);
    expect(nov.ok && ehDaEtapa(nov.aprovada, '2026-11-30')).toBe(true);
    expect(mai.ok && ehDaEtapa(mai.aprovada, '2026-11-30')).toBe(false);
  });
  it('as faixas em que o declarado no órgão difere do registrado', () => {
    const r = lerDeclaracaoAprovada([...CAB('NOVEMBRO'), ...BOV]);
    if (!r.ok) throw new Error('fixture');
    const reg = { F: FAIXAS.map((faixa) => ({ faixa, proposto: [14, 16, 30, 40][faixa] })), M: FAIXAS.map((faixa) => ({ faixa, proposto: [2, 2, 3, 4][faixa] })) };
    expect(mudancasDoAprovado(reg, r.aprovada)).toEqual([{ sexo: 'F', faixa: 2, registrado: 30, declarado: 32 }]);
  });
});
