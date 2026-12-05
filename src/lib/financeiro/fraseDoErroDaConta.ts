/**
 * CONTA-INATIVAR-PERM-01 (Chat 05/12 07:13, régua): o cadastro da conta NUNCA mostra erro técnico ("permission denied for function …").
 * O banco já manda FRASE nas recusas de negócio (22023: "A conta tem saldo de R$ … zere antes de inativar. Nada foi gravado.", 23514 das travas,
 * 42501 com frase própria "Sem acesso a esta conta."): essas aparecem como vieram. Qualquer outro erro (permissão de função, rede, servidor)
 * vira a frase pronta e o texto técnico vai ao console. Uma regra só, para o Salvar e para o titular.
 */
export interface ErroDoBanco { code?: string | null; message?: string | null }

const CODIGOS_COM_FRASE = new Set(['22023', '23514', 'P0001']);
const TECNICO = /permission denied|function |relation |column |syntax|violates|failed to fetch|networkerror|jwt|schema cache/i;

export const FRASE_ERRO_DA_CONTA = 'Não foi possível salvar a conta agora (falha de permissão ou do servidor). Nada foi gravado — tente de novo; se repetir, avise o suporte.';

export function fraseDoErroDaConta(e: ErroDoBanco | null | undefined, contexto = 'conta'): string {
  const msg = (e?.message ?? '').trim();
  const code = e?.code ?? '';
  const ehFrase = !!msg && !TECNICO.test(msg) && (CODIGOS_COM_FRASE.has(code) || (code === '42501' && !/permission denied/i.test(msg)));
  if (ehFrase) return msg;
  console.error(`[${contexto}] erro do banco:`, code, msg);
  return FRASE_ERRO_DA_CONTA;
}
