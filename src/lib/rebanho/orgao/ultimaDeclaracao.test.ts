/**
 * REBANHO-ORGAO-01 F3 — a data da última declaração (o "desde"): o extrato NÃO é obrigatório. Dados FICTÍCIOS (o layout do
 * Comprovante da Declaração Semestral, com produtor, propriedade e números inventados).
 */
import { describe, expect, it } from 'vitest';
import { desdeComInformada, editadosComUltima, lerComprovanteDaDeclaracao, ultimaInformadaDaEtapa, ultimaInformadaDe } from './ultimaDeclaracao';

const DECLARACAO_FICTICIA = [
  'AGÊNCIA ESTADUAL DE DEFESA SANITÁRIA ANIMAL E VEGETAL - IAGRO',
  'Comprovante da Declaração Semestral de Rebanhos',
  'Declaração: | 11112222 | Usuário Registro: | FULANO DE TAL | Data do Registro: | 04/05/2026 10:04:06',
  'Produtor: | 00000000000 - FULANO DE TAL | Campanha: | DECLARAÇÃO DE REBANHO MAIO/2026 - EXEMPLO',
  'ESPÉCIE: | BOVINO | TRANSF. DE ERA',
  'TOTAL | 100 | 5 | 1 | 0 | 3 | 3 | 104',
];

describe('o Comprovante da Declaração Semestral', () => {
  it('lê o número e a DATA DO REGISTRO (dd/mm/aaaa → ISO)', () => {
    expect(lerComprovanteDaDeclaracao(DECLARACAO_FICTICIA)).toEqual({ numero: '11112222', data: '2026-05-04' });
  });
  it('outro documento, ou data impossível = null (nunca adivinha)', () => {
    expect(lerComprovanteDaDeclaracao(['Comprovante de Saldo', 'Declaração: | 1234 | Data do Registro: | 04/05/2026'])).toBeNull();
    expect(lerComprovanteDaDeclaracao(DECLARACAO_FICTICIA.map((l) => l.replace('04/05/2026', '31/02/2026')))).toBeNull();
  });
});

describe('a data informada e a ordem do "desde"', () => {
  it('guardada em editados.ultima_declaracao; o resto dos editados fica; tirar = some', () => {
    const ed = { F: { nascimentos: 3 } };
    const com = editadosComUltima(ed, { data: '2026-05-04', fonte: 'digitada' });
    expect(com).toEqual({ F: { nascimentos: 3 }, ultima_declaracao: { data: '2026-05-04', fonte: 'digitada' } });
    expect(ultimaInformadaDe(com)).toEqual({ data: '2026-05-04', fonte: 'digitada' });
    expect(editadosComUltima(com, null)).toEqual({ F: { nascimentos: 3 } });
    expect(ultimaInformadaDe({ ultima_declaracao: { data: '2026-13-01' } })).toBeNull();
  });
  it('das fazendas da etapa, a mais recente', () => {
    expect(ultimaInformadaDaEtapa([{}, { ultima_declaracao: { data: '2026-05-04', fonte: 'x' } }, { ultima_declaracao: { data: '2026-05-10', fonte: 'y' } }]))
      .toEqual({ data: '2026-05-10', fonte: 'y' });
    expect(ultimaInformadaDaEtapa([{}, null])).toBeNull();
  });
  it('ordem: a informada → a do sistema → a do extrato → nada', () => {
    const inf = { data: '2026-05-04', fonte: 'digitada' };
    expect(desdeComInformada(inf, { data: '2025-12-10', fonte: 'extrato' }).data).toBe('2026-05-04');
    expect(desdeComInformada(null, { data: '2026-05-02', fonte: 'sistema' })).toMatchObject({ data: '2026-05-02', fonte: 'sistema' });
    expect(desdeComInformada(null, { data: '2025-12-10', fonte: 'extrato' })).toMatchObject({ data: '2025-12-10', fonte: 'extrato' });
    expect(desdeComInformada(null, { data: null, fonte: null })).toEqual({ data: null, fonte: null, detalhe: null });
  });
});
