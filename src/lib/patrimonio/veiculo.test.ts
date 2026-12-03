/**
 * VEICULO-OBRIGACOES-01 — os campos do veículo no padrão oficial. Placas e RENAVAM SINTÉTICOS (o DV calculado pela regra, não de documento).
 *   V1 placa antiga e Mercosul, formato oficial, final · V2 RENAVAM com DV (zeros à esquerda; o de 9 dígitos) · V3 chassi 17 sem I/O/Q
 *   V4 o aviso ao lado do campo (vazio não avisa) · V5 a pendência do veículo (categoria Veículos ou máquina emplacada)
 */
import { describe, it, expect } from 'vitest';
import { avisoDoCampo, chassiValido, finalDaPlaca, padraoDaPlaca, pendenciaDoVeiculo, placaOficial, renavamValido } from './veiculo';

/* um RENAVAM sintético certo: base 1234567890 → soma dos pesos 3298765432 = 210 → 210×10 mod 11 = 10 → DV 0 */
const RENAVAM_OK = '12345678900';

describe('campos do veículo', () => {
  it('V1 placa: os 2 padrões, maiúsculas, formato oficial e o final', () => {
    expect([padraoDaPlaca('abc-1234'), padraoDaPlaca('ABC1D23'), padraoDaPlaca('AB12345'), padraoDaPlaca('ABC12D3')]).toEqual(['antigo', 'mercosul', null, null]);
    expect([placaOficial('abc1234'), placaOficial('abc 1d23')]).toEqual(['ABC-1234', 'ABC1D23']);
    expect([finalDaPlaca('ABC-1234'), finalDaPlaca('ABC1D23'), finalDaPlaca('xx')]).toEqual([4, 3, null]);
  });
  it('V2 RENAVAM: 11 dígitos com o dígito verificador; aceita os zeros à esquerda', () => {
    expect(renavamValido(RENAVAM_OK)).toBe(true);
    expect(renavamValido('12345678901')).toBe(false);
    expect(renavamValido('123')).toBe(false);
    /* 9 dígitos (antigo) = os 11 com zeros à esquerda: 001234567 + DV */
    const base = '0012345678'; const pesos = [3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const dv = (pesos.reduce((t, p, i) => t + p * Number(base[i]), 0) * 10) % 11 % 10;
    expect(renavamValido(`${base}${dv}`.slice(2))).toBe(true);
  });
  it('V3 chassi: 17 caracteres, sem I, O e Q', () => {
    expect(chassiValido('9BWZZZ377VT004251')).toBe(true);
    expect(chassiValido('9BWZZZ377VT00425')).toBe(false);
    expect(chassiValido('9BWZZZ377VT0042I')).toBe(false);
    expect(chassiValido('9BWZZZ377VTO04251')).toBe(false);
  });
  it('V4 o aviso ao lado do campo — vazio não avisa', () => {
    expect([avisoDoCampo('placa', ''), avisoDoCampo('placa', 'ABC1D23'), avisoDoCampo('renavam', RENAVAM_OK)]).toEqual([null, null, null]);
    expect(avisoDoCampo('placa', 'AB-12')).toBe('placa inválida: AAA-0000 ou AAA0A00');
    expect(avisoDoCampo('renavam', '12345678901')).toContain('dígito verificador');
    expect(avisoDoCampo('chassi', 'curto')).toContain('17 caracteres');
  });
  it('V5 a pendência: veículo sem placa/RENAVAM; máquina só se emplacada', () => {
    expect(pendenciaDoVeiculo({ categoriaCodigo: 'veiculos', placa: '', renavam: '' })).toBe('falta placa/RENAVAM para os avisos de licenciamento e IPVA');
    expect(pendenciaDoVeiculo({ categoriaCodigo: 'veiculos', placa: 'ABC1D23', renavam: '' })).toBe('falta RENAVAM para os avisos de licenciamento e IPVA');
    expect(pendenciaDoVeiculo({ categoriaCodigo: 'veiculos', placa: 'ABC1D23', renavam: RENAVAM_OK })).toBeNull();
    expect(pendenciaDoVeiculo({ categoriaCodigo: 'maquinas', placa: '', renavam: '' })).toBeNull();
    expect(pendenciaDoVeiculo({ categoriaCodigo: 'maquinas', placa: 'ABC1234', renavam: '' })).toBe('falta RENAVAM para os avisos de licenciamento e IPVA');
  });
});
