/**
 * VEICULO-OBRIGACOES-01 (Gabriel 14:51) — os campos do VEÍCULO no padrão oficial. PURA.
 *   · PLACA: os 2 padrões — o antigo (AAA-0000) e o Mercosul (AAA0A00); maiúsculas; mostra no formato oficial.
 *   · RENAVAM: 11 dígitos (zeros à esquerda) com o DÍGITO VERIFICADOR conferido (pesos 3 2 9 8 7 6 5 4 3 2 sobre os 10 primeiros; soma × 10
 *     mod 11; 10 vira 0).
 *   · CHASSI (VIN): 17 caracteres, letras e números, sem I, O e Q.
 * Inválido = aviso AO LADO do campo, nunca trava o Salvar (fica pendência); vazio não é inválido, é "falta".
 * E a PENDÊNCIA do veículo (Chat 14:50): sem placa ou sem RENAVAM = 'falta placa/RENAVAM para os avisos de licenciamento e IPVA'.
 */

const so = (s: string, re: RegExp) => s.toUpperCase().replace(re, '');

/** a placa só com letras e números, em maiúsculas ("abc-1d23" → "ABC1D23") */
export const placaLimpa = (placa: string): string => so(placa, /[^A-Z0-9]/g);

export type PadraoDaPlaca = 'antigo' | 'mercosul';
export function padraoDaPlaca(placa: string): PadraoDaPlaca | null {
  const p = placaLimpa(placa);
  if (/^[A-Z]{3}[0-9]{4}$/.test(p)) return 'antigo';
  if (/^[A-Z]{3}[0-9][A-Z][0-9]{2}$/.test(p)) return 'mercosul';
  return null;
}

/** o formato oficial para mostrar: antigo "ABC-1234", Mercosul "ABC1D23"; inválida volta limpa (o aviso diz o porquê) */
export function placaOficial(placa: string): string {
  const p = placaLimpa(placa);
  return padraoDaPlaca(p) === 'antigo' ? `${p.slice(0, 3)}-${p.slice(3)}` : p;
}

/** o final da placa (o último dígito: é ele que decide o mês do licenciamento) */
export function finalDaPlaca(placa: string): number | null {
  const p = placaLimpa(placa);
  return padraoDaPlaca(p) ? Number(p.slice(-1)) : null;
}

export const renavamLimpo = (renavam: string): string => renavam.replace(/\D/g, '');

/** o RENAVAM com 11 dígitos e o DV certo (aceita o antigo de 9 dígitos completando com zeros à esquerda) */
export function renavamValido(renavam: string): boolean {
  const d = renavamLimpo(renavam);
  if (d.length < 9 || d.length > 11) return false;
  const r = d.padStart(11, '0');
  const pesos = [3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const soma = pesos.reduce((t, p, i) => t + p * Number(r[i]), 0);
  const dv = (soma * 10) % 11;
  return (dv === 10 ? 0 : dv) === Number(r[10]);
}

export const chassiLimpo = (chassi: string): string => so(chassi, /[^A-Z0-9]/g);
export const chassiValido = (chassi: string): boolean => /^[A-HJ-NPR-Z0-9]{17}$/.test(chassiLimpo(chassi));

/** o aviso que aparece ao lado do campo (nulo = vazio ou certo) */
export function avisoDoCampo(campo: 'placa' | 'renavam' | 'chassi', valor: string): string | null {
  if (!valor.trim()) return null;
  if (campo === 'placa') return padraoDaPlaca(valor) ? null : 'placa inválida: AAA-0000 ou AAA0A00';
  if (campo === 'renavam') return renavamValido(valor) ? null : 'RENAVAM inválido: 11 dígitos e o dígito verificador';
  return chassiValido(valor) ? null : 'chassi inválido: 17 caracteres, sem I, O e Q';
}

/** o veículo para os avisos de licenciamento/IPVA: categoria Veículos ou máquina EMPLACADA (com placa) */
export const ehVeiculoParaAvisos = (categoriaCodigo: string | null | undefined, placa: string): boolean =>
  categoriaCodigo === 'veiculos' || placaLimpa(placa) !== '';

/** a pendência do veículo (selo âmbar no bem e na lista Veículos) — nula quando placa e RENAVAM estão certos */
export function pendenciaDoVeiculo(v: { categoriaCodigo: string | null | undefined; placa: string; renavam: string }): string | null {
  if (!ehVeiculoParaAvisos(v.categoriaCodigo, v.placa)) return null;
  const faltaPlaca = !padraoDaPlaca(v.placa); const faltaRenavam = !renavamValido(v.renavam);
  if (!faltaPlaca && !faltaRenavam) return null;
  const o = faltaPlaca && faltaRenavam ? 'placa/RENAVAM' : faltaPlaca ? 'placa' : 'RENAVAM';
  return `falta ${o} para os avisos de licenciamento e IPVA`;
}
