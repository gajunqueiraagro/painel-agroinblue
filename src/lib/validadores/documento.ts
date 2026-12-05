/**
 * VALIDADORES-UNICOS (PRODUTORES-TELA-02, Chat 04/12 09:39) — CPF/CNPJ: a fonte é o validador do Fornecedor (`fornecedores/documentoFiscal`,
 * o mais completo: máscara, DV, sequência repetida, CNPJ alfanumérico). Aqui só a porta de entrada e o "tem de ter documento" (vazio = inválido),
 * que o boleto e o LCDPR usavam com cópias próprias — agora importam daqui (teste de paridade em validadores.test.ts).
 */
import { chaveDoDocumento, mascararAoDigitar, validarDocumento, type DocumentoValidado } from '@/lib/fornecedores/documentoFiscal';

export { chaveDoDocumento, mascararAoDigitar, validarDocumento, type DocumentoValidado };

/** CPF (11) ou CNPJ (14, numérico ou alfanumérico) com o DV certo; vazio NÃO vale (quem chama exige documento) */
export function documentoComDvValido(texto: string | null | undefined): boolean {
  const d = chaveDoDocumento(texto);
  return (d.length === 11 || d.length === 14) && validarDocumento(d).valido;
}

/** a frase do campo (nula = ok ou vazio) */
export function fraseDoDocumento(texto: string | null | undefined): string | null {
  const v = validarDocumento(texto);
  return v.valido ? null : v.motivo;
}
