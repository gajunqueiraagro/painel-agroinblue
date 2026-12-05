/** VALIDADORES-UNICOS — e-mail: a MESMA regra do banco (`fn_fiscal_titular_gravar`: algo@algo.algo, sem espaço), com a frase do que falta. */
export function fraseDoEmail(texto: string | null | undefined): string | null {
  const e = (texto ?? '').trim();
  if (!e) return null;
  if (/\s/.test(e)) return 'e-mail não tem espaço';
  const partes = e.split('@');
  if (partes.length !== 2 || !partes[0]) return 'e-mail precisa de um @ entre o nome e o domínio (ex.: nome@empresa.com.br)';
  if (!/^[^@\s]+\.[^@\s]+$/.test(partes[1])) return 'e-mail incompleto: falta o domínio (ex.: nome@empresa.com.br)';
  return null;
}
