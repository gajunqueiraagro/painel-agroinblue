/**
 * ANEXO-DUPLICATA-01 (Gabriel 30/11 11:11, NJ › NF 787.184: a "Duplicata101 - 787184-2…" entrou como RECIBO e o clipe disse "comprova: Recibo ·
 * NF", parecendo pago) — a espécie SUGERIDA pelo nome do arquivo para o documento que a Caixa NÃO leu. Só o lado da COBRANÇA: "duplicata" e
 * "boleto" = Boleto (a cobrança). Recibo e comprovante NUNCA se sugerem sem leitura (comprovar pagamento pede o documento lido). O resto = "Outro"
 * (como era). O operador sempre pode trocar.
 */
import type { EspecieDoDocumento } from '@/lib/financeiro/boleto/documentoLido';

const COBRANCA = /\b(duplicata|boleto|bloqueto)/i;

export function especieSugeridaPeloNome(nome: string | null | undefined): EspecieDoDocumento {
  const n = (nome ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '');
  return COBRANCA.test(n) ? 'boleto' : 'outro';
}
