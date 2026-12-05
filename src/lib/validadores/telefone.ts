/** VALIDADORES-UNICOS — telefone brasileiro com DDD: (00) 0000-0000 fixo ou (00) 00000-0000 celular; o DDD tem de existir. */
const DDDS = new Set([11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 24, 27, 28, 31, 32, 33, 34, 35, 37, 38, 41, 42, 43, 44, 45, 46, 47, 48, 49, 51, 53, 54, 55,
  61, 62, 63, 64, 65, 66, 67, 68, 69, 71, 73, 74, 75, 77, 79, 81, 82, 83, 84, 85, 86, 87, 88, 89, 91, 92, 93, 94, 95, 96, 97, 98, 99]);
const so = (t: string | null | undefined) => (t ?? '').replace(/\D/g, '');

export function mascararTelefone(texto: string): string {
  const d = so(texto).slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : '';
  const resto = d.slice(2);
  const meio = resto.length > 8 ? 5 : 4;
  return `(${d.slice(0, 2)}) ${resto.slice(0, meio)}${resto.length > meio ? `-${resto.slice(meio)}` : ''}`;
}

export function fraseDoTelefone(texto: string | null | undefined): string | null {
  const d = so(texto);
  if (!d) return null;
  if (d.length !== 10 && d.length !== 11) return 'telefone com DDD: (00) 0000-0000 ou (00) 00000-0000';
  if (!DDDS.has(Number(d.slice(0, 2)))) return `DDD ${d.slice(0, 2)} não existe`;
  if (d.length === 11 && d[2] !== '9') return 'celular com 11 dígitos começa com 9 depois do DDD';
  return null;
}
