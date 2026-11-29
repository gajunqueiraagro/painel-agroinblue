/**
 * OF-TRAZER-DO-BANCO-01 — as regras puras do "Trazer do banco" (mock aprovado 26/11): quando pedir a atualização (1 h), a linha do Open
 * Finance, o passo 2, o selo de cada linha da prévia pela MESMA decisão do motor, os cartões e o saldo depois de gravar.
 */
import { describe, expect, it } from 'vitest';
import {
  contagemDaPrevia, entraNaGravacao, frasePasso2, horaDaAtualizacao, precisaAtualizar, rotuloDoGravar, saldoDepoisDeGravar, situacaoNaPrevia,
  textoDaLinhaDoBanco, type MovimentoDaPrevia,
} from './trazerDoBanco';

const AGORA = Date.parse('2026-11-26T09:30:00.000Z'); // 06:30 em Brasília
const item = (lastUpdatedAt: string | null, status = 'UPDATED') => ({ status, lastUpdatedAt, nextAutoSyncAt: null });
const mov = (o: Partial<MovimentoDaPrevia> = {}): MovimentoDaPrevia => ({ data: '2026-11-25', valor: -10, descricao: 'PIX', existeNoDB: false, ...o });

describe('quando pedir a atualização ao banco (a régua da Pluggy: 1 por hora)', () => {
  it('nunca lido ou lido há 1 h ou mais: pede; há menos de 1 h: não pede; atualizando: não pede', () => {
    expect(precisaAtualizar(null, AGORA)).toBe(true);
    expect(precisaAtualizar(item(null), AGORA)).toBe(true);
    expect(precisaAtualizar(item('2026-11-26T08:30:00.000Z'), AGORA)).toBe(true);   // exatamente 1 h
    expect(precisaAtualizar(item('2026-11-26T08:31:00.000Z'), AGORA)).toBe(false);  // 59 min
    expect(precisaAtualizar(item('2026-11-26T09:19:00.000Z'), AGORA)).toBe(false);
    expect(precisaAtualizar(item('2026-11-25T09:00:00.000Z', 'UPDATING'), AGORA)).toBe(false);
  });
});

describe('a linha do Open Finance (uma linha só)', () => {
  it('extrato até · banco atualizado hh:mm (hoje) ou dd/mm/aaaa hh:mm (outro dia); atualizando; sem extrato', () => {
    expect(textoDaLinhaDoBanco('2026-11-23', item('2026-11-26T09:19:00.000Z'), '2026-11-26')).toBe('Open Finance · extrato até 23/11 · banco atualizado 06:19');
    expect(textoDaLinhaDoBanco('2026-11-23', item('2026-11-24T20:10:00.000Z'), '2026-11-26')).toBe('Open Finance · extrato até 23/11 · banco atualizado 24/11/2026 17:10');
    expect(textoDaLinhaDoBanco('2026-11-23', item(null, 'UPDATING'), '2026-11-26')).toBe('Open Finance · extrato até 23/11 · banco atualizando…');
    expect(textoDaLinhaDoBanco(null, null, '2026-11-26')).toBe('Open Finance · sem extrato no sistema');
    expect(horaDaAtualizacao(null, '2026-11-26')).toBe('');
  });
  it('o passo 2: relê o último dia; conta sem extrato diz de onde leu', () => {
    expect(frasePasso2({ de: '2026-11-23', ultimoDia: '2026-11-23' })).toBe('Lido de 23/11 a hoje (relê o último dia)');
    expect(frasePasso2({ de: '2026-08-28', ultimoDia: null })).toBe('Lido de 28/08 a hoje (conta sem extrato no sistema)');
  });
});

describe('o selo de cada linha = a decisão da prévia de sempre', () => {
  it('já no extrato (hash ou chave) → "já no sistema · não repete"', () => {
    expect(situacaoNaPrevia(mov({ existeNoDB: true })).texto).toBe('já no sistema · não repete');
    expect(situacaoNaPrevia(mov({ jaExistenteChave: true })).tipo).toBe('ja');
  });
  it('parecida com uma de lá e FORA por padrão → "diferente: no sistema <nome de lá>" (+ a outra data)', () => {
    const s = situacaoNaPrevia(mov({ dupClassificacao: 'GEMEA', dupImportar: false, dupExistenteDescricao: 'UDEV SOL TECNOLOGIAS', dupOutraData: '2026-11-24' }));
    expect(s).toMatchObject({ tipo: 'diferente', texto: 'diferente: no sistema UDEV SOL TECNOLOGIAS (24/11/2026)' });
    expect(situacaoNaPrevia(mov({ dupClassificacao: 'FORTE', dupImportar: false })).texto).toBe('diferente: no sistema —');
  });
  it('a coincidência só de dia e valor ENTRA (rotina) e o title diz; a sem suspeita entra', () => {
    const s = situacaoNaPrevia(mov({ dupClassificacao: 'COINCIDENCIA', dupImportar: true }));
    expect(s.texto).toBe('nova · entra');
    expect(s.title).toMatch(/dia e o valor coincidem/);
    expect(situacaoNaPrevia(mov()).texto).toBe('nova · entra');
  });
  it('os cartões: Novas = o número do "Gravar N" da prévia; Já e Diferentes contados pelo selo', () => {
    const movs = [mov(), mov({ existeNoDB: true }), mov({ existeNoDB: true }), mov({ dupClassificacao: 'GEMEA', dupImportar: false }), mov({ dupClassificacao: 'COINCIDENCIA', dupImportar: true })];
    expect(contagemDaPrevia(movs, 2)).toEqual({ novas: 2, jaNoSistema: 2, diferentes: 1 });
    expect(movs.filter(entraNaGravacao)).toHaveLength(2);
    expect(rotuloDoGravar(12)).toBe('Gravar 12 novas');
    expect(rotuloDoGravar(1)).toBe('Gravar 1 nova');
  });
});

describe('o saldo do extrato do sistema no dia do banco DEPOIS de gravar', () => {
  it('abertura + extrato do mês até o dia + as novas até o dia (fora do mês e depois do dia não contam)', () => {
    const sistema = [{ data: '2026-11-03', valor: -10 }, { data: '2026-10-31', valor: 999 }, { data: '2026-11-27', valor: 5 }];
    const novas = [{ data: '2026-11-25', valor: 20.5 }, { data: '2026-11-26', valor: 1 }];
    expect(saldoDepoisDeGravar(1000, '2026-11-25', sistema, novas)).toBe(1010.5);
  });
  it('sem abertura ou sem dia = nulo ("—", nunca zero)', () => {
    expect(saldoDepoisDeGravar(null, '2026-11-25', [], [])).toBeNull();
    expect(saldoDepoisDeGravar(1000, null, [], [])).toBeNull();
  });
});
