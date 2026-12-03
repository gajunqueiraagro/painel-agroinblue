import { describe, expect, it } from 'vitest';
import {
  AVISO_ANTES_MS, INATIVIDADE_CAMPO_MS, INATIVIDADE_FINANCEIRO_MS, MINUTO, TETO_DA_SESSAO_MS,
  contadorDoAviso, estadoDaSessao, fraseDaSaida, inatividadeDoUsuario,
} from './regraDaSessao';

describe('SEGURANCA-02 S2 · a regra da sessão', () => {
  it('D1: 30 min para quem vê financeiro; 2 h só quando TODOS os perfis são campo/leitura; sem perfil = 30 min', () => {
    expect(INATIVIDADE_FINANCEIRO_MS).toBe(30 * MINUTO);
    expect(INATIVIDADE_CAMPO_MS).toBe(120 * MINUTO);
    expect(inatividadeDoUsuario(['financeiro'])).toBe(30 * MINUTO);
    expect(inatividadeDoUsuario(['admin_agroinblue'])).toBe(30 * MINUTO);
    expect(inatividadeDoUsuario(['proprietario'])).toBe(30 * MINUTO);
    expect(inatividadeDoUsuario(['gestor_cliente'])).toBe(30 * MINUTO);
    expect(inatividadeDoUsuario(['operador'])).toBe(30 * MINUTO);   // perfil novo = o mais curto
    expect(inatividadeDoUsuario(['campo'])).toBe(120 * MINUTO);
    expect(inatividadeDoUsuario(['campo', 'leitura'])).toBe(120 * MINUTO);
    expect(inatividadeDoUsuario(['campo', 'financeiro'])).toBe(30 * MINUTO);   // um cliente com financeiro manda
    expect(inatividadeDoUsuario([])).toBe(30 * MINUTO);
  });

  const t0 = Date.UTC(2026, 11, 2, 8, 0, 0);
  const base = { ultimaAtividade: t0, inicio: t0, inatividadeMs: INATIVIDADE_FINANCEIRO_MS };
  it('D2: ativa até 28 min; aviso dos 28 aos 30 (com o restante); sai aos 30 por inatividade', () => {
    expect(AVISO_ANTES_MS).toBe(2 * MINUTO);
    expect(estadoDaSessao({ ...base, agora: t0 + 28 * MINUTO - 1 })).toEqual({ tipo: 'ativa' });
    expect(estadoDaSessao({ ...base, agora: t0 + 28 * MINUTO })).toEqual({ tipo: 'aviso', restanteMs: 2 * MINUTO });
    expect(estadoDaSessao({ ...base, agora: t0 + 29 * MINUTO })).toEqual({ tipo: 'aviso', restanteMs: MINUTO });
    expect(estadoDaSessao({ ...base, agora: t0 + 30 * MINUTO })).toEqual({ tipo: 'sair', motivo: 'inatividade' });
  });

  it('campo: 2 h (aviso aos 118 min)', () => {
    const c = { ...base, inatividadeMs: INATIVIDADE_CAMPO_MS };
    expect(estadoDaSessao({ ...c, agora: t0 + 60 * MINUTO })).toEqual({ tipo: 'ativa' });
    expect(estadoDaSessao({ ...c, agora: t0 + 118 * MINUTO }).tipo).toBe('aviso');
    expect(estadoDaSessao({ ...c, agora: t0 + 120 * MINUTO })).toEqual({ tipo: 'sair', motivo: 'inatividade' });
  });

  it('D3: o teto de 12 h desde o login sai MESMO com atividade agora; sem login conhecido, o teto não conta', () => {
    expect(TETO_DA_SESSAO_MS).toBe(12 * 60 * MINUTO);
    const agora = t0 + TETO_DA_SESSAO_MS;
    expect(estadoDaSessao({ ...base, agora, ultimaAtividade: agora })).toEqual({ tipo: 'sair', motivo: 'teto' });
    expect(estadoDaSessao({ ...base, agora: agora - 1, ultimaAtividade: agora - 1 })).toEqual({ tipo: 'ativa' });
    expect(estadoDaSessao({ ...base, inicio: null, agora, ultimaAtividade: agora })).toEqual({ tipo: 'ativa' });
  });

  it('o contador e a frase da faixa', () => {
    expect(contadorDoAviso(2 * MINUTO)).toBe('2:00');
    expect(contadorDoAviso(119_001)).toBe('2:00');
    expect(contadorDoAviso(119_000)).toBe('1:59');
    expect(contadorDoAviso(5_000)).toBe('0:05');
    expect(contadorDoAviso(-1)).toBe('0:00');
    expect(fraseDaSaida('inatividade', 30 * MINUTO)).toBe('Sessão encerrada por inatividade (30 min).');
    expect(fraseDaSaida('inatividade', 120 * MINUTO)).toBe('Sessão encerrada por inatividade (2 h).');
    expect(fraseDaSaida('teto', 30 * MINUTO)).toBe('Sessão encerrada: passou de 12 horas desde a entrada. Entre de novo.');
  });
});
