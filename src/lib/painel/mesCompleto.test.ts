/** VG-SR-REBANHO-01 — a Santa Rita de out/26: Sta. Rita e Bom Retiro fechadas, São João "não se aplica" (sem pasto/saldo/movimento) = completo. */
import { describe, expect, it } from 'vitest';
import { mesCompletoNoGlobal } from './mesCompleto';

describe('VG-SR-REBANHO-01 — mês completo no Global', () => {
  it('a SR: 2 fechadas + 1 não se aplica de 3 = completo; sem o "não se aplica", incompleto (o defeito)', () => {
    expect(mesCompletoNoGlobal(2, 1, 3)).toBe(true);
    expect(mesCompletoNoGlobal(2, 0, 3)).toBe(false);
  });
  it('uma pendente de verdade continua incompleta; sem fazenda pecuária, completo', () => {
    expect(mesCompletoNoGlobal(1, 1, 3)).toBe(false);
    expect(mesCompletoNoGlobal(0, 0, 0)).toBe(true);
  });
});
