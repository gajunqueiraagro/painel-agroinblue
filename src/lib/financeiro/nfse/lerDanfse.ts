/**
 * CAIXA-DANFSE-01 (Gabriel 01/12 08:01: "sistema não lê essa NF! Khronos") — O DANFSe DO PADRÃO NACIONAL ("DANFSe - Documento Auxiliar da
 * NFS-e"): todo município que emite pelo Emissor Nacional imprime o MESMO layout. Antes a Caixa dizia "Sem linha digitável nem chave de nota".
 *
 * Lê das LINHAS do `montarLinhas` (células separadas por " | "; a coluna vazia SOME — o CNPJ do emitente vem na 1ª célula, embora o rótulo
 * dele seja o 2º): por isso cada campo se acha pelo RÓTULO e pelo FORMATO, nunca pela posição da célula.
 *   · nº da NFS-e e a emissão ("2026-11-01T04:23:51"); o código de verificação (NÃO é chave de NF-e de 44: nunca vai para a chave);
 *   · EMITENTE (CNPJ/CPF + razão social) e TOMADOR (o produtor: CPF/CNPJ + nome) — cada um no seu bloco;
 *   · a descrição do serviço; o VALOR do bloco "VALOR TOTAL DA NFS-E" (o líquido quando impresso), com PONTO ou vírgula decimal ("195.83");
 *   · "CONTRATO 054397 . 11/2026" das informações complementares (o recorrente mensal).
 * Puro, sem import: entra no leitor da Caixa (navegador e Lambda) sem trazer nada junto.
 */

export interface ParteDaNfse { documento: string | null; nome: string | null }
export interface NfseLida {
  numero: string;
  codigoVerificacao: string | null;
  /** 'AAAA-MM-DD' */
  emissao: string | null;
  municipio: string | null;
  emitente: ParteDaNfse;
  tomador: ParteDaNfse;
  descricao: string | null;
  valor: number;
  contrato: string | null;
  /** 'AAAA-MM' do "CONTRATO … . MM/AAAA" */
  referencia: string | null;
}
export type LeituraDaNfse = { ok: true; nfse: NfseLida } | { ok: false; motivo: 'nao_e' | 'incompleta'; frase: string };

export const FRASE_NFSE_INCOMPLETA = 'Parece uma NFS-e (DANFSe), mas não consegui ler o número e o valor.';

const celulas = (linha: string): string[] => linha.split(' | ').map((c) => c.trim()).filter((c) => c !== '');
const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const comeca = (linha: string, rotulo: string) => semAcento(linha).startsWith(semAcento(rotulo));
const digitos = (s: string) => s.replace(/\D/g, '');

/** Valor impresso: "195.83" (ponto decimal, o do Emissor Nacional), "1234.5", "1.234,56" ou "1234,56". Null = não é valor. */
export function valorDaNfse(s: string | undefined): number | null {
  const t = (s ?? '').replace(/R\$\s*/, '').trim();
  if (/^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(t)) return Number(t.replace(/\./g, '').replace(',', '.'));
  if (/^\d+,\d{1,2}$/.test(t)) return Number(t.replace(',', '.'));
  if (/^\d{1,3}(,\d{3})+\.\d{1,2}$/.test(t)) return Number(t.replace(/,/g, ''));
  if (/^\d+(\.\d{1,2})?$/.test(t)) return Number(t);
  return null;
}

/** O índice da 1ª linha que começa com o rótulo, a partir de `de` (e antes de `ate`, se dado). */
function achar(linhas: string[], rotulo: string, de = 0, ate = linhas.length): number {
  for (let i = de; i < Math.min(ate, linhas.length); i++) if (comeca(linhas[i], rotulo)) return i;
  return -1;
}

/** Documento (CNPJ/CPF, com ou sem máscara — o DANFSe às vezes imprime o CPF com "/") e nome de um bloco (EMITENTE/TOMADOR). */
function parte(linhas: string[], ini: number, fim: number): ParteDaNfse {
  if (ini < 0) return { documento: null, nome: null };
  const docLinha = linhas[ini + 1] ?? '';
  const doc = celulas(docLinha).map(digitos).find((d) => d.length === 11 || d.length === 14) ?? null;
  const iNome = achar(linhas, 'Nome / Razão Social', ini, fim);
  const nome = iNome >= 0 ? (celulas(linhas[iNome + 1] ?? '')[0] ?? null) : null;
  return { documento: doc, nome: nome && nome !== '-' ? nome : null };
}

export function lerDanfse(paginas: readonly (readonly string[])[]): LeituraDaNfse {
  const linhas = paginas.flatMap((p) => [...p]);
  const cab = linhas.slice(0, 6).some((l) => /DANFSe/i.test(l) || /Documento Auxiliar da NFS-?e/i.test(l));
  if (!cab) return { ok: false, motivo: 'nao_e', frase: 'não é DANFSe' };

  const iNum = achar(linhas, 'Número da NFS-e');
  const valoresNum = iNum >= 0 ? celulas(linhas[iNum + 1] ?? '') : [];
  const numero = valoresNum[0] && /^\d+$/.test(valoresNum[0]) ? valoresNum[0] : null;
  const emissaoIso = valoresNum.find((c) => /^\d{4}-\d{2}-\d{2}/.test(c));
  const emissaoBr = valoresNum.find((c) => /^\d{2}\/\d{2}\/\d{4}/.test(c));
  const emissao = emissaoIso ? emissaoIso.slice(0, 10) : emissaoBr ? `${emissaoBr.slice(6, 10)}-${emissaoBr.slice(3, 5)}-${emissaoBr.slice(0, 2)}` : null;

  const iCod = achar(linhas, 'Código de Verificação da NFS-e');
  const codigo = iCod >= 0 ? digitos(linhas[iCod + 1] ?? '') || null : null;
  const municipio = (linhas.slice(0, 4).find((l) => /^Emitida em /i.test(l)) ?? '').replace(/^Emitida em /i, '').trim() || null;

  const iEmit = achar(linhas, 'EMITENTE DA NFS-e');
  const iTom = achar(linhas, 'TOMADOR DO SERVIÇO');
  const iFimTom = [achar(linhas, 'INTERMEDIÁRIO', iTom + 1), achar(linhas, 'SERVIÇO PRESTADO', iTom + 1)].filter((i) => i > 0).sort((a, b) => a - b)[0] ?? linhas.length;
  const emitente = parte(linhas, iEmit, iTom > iEmit ? iTom : linhas.length);
  const tomador = parte(linhas, iTom, iFimTom);

  const iDesc = achar(linhas, 'Descrição do Serviço');
  const descricao = iDesc >= 0 ? (linhas[iDesc + 1] ?? '').split(' | ')[0].trim() || null : null;

  /* o valor: o LÍQUIDO quando impresso; senão o "Valor do Serviço" do bloco VALOR TOTAL (o 1º "Valor do Serviço" da tributação é a base) */
  let valor: number | null = null;
  const iLiq = achar(linhas, 'Valor Líquido');
  if (iLiq >= 0) valor = valorDaNfse(celulas(linhas[iLiq + 1] ?? '')[0]);
  if (valor === null) {
    const iTot = achar(linhas, 'VALOR TOTAL DA NFS');
    const iServ = achar(linhas, 'Valor do Serviço', iTot >= 0 ? iTot : 0);
    if (iServ >= 0) valor = valorDaNfse(celulas(linhas[iServ + 1] ?? '')[0]);
  }

  const comp = linhas.map((l) => /CONTRATO\s+(\d+)\s*[.\-–]?\s*(\d{2})\/(\d{4})/i.exec(l)).find((m) => !!m) ?? null;

  if (!numero || valor === null || valor <= 0) return { ok: false, motivo: 'incompleta', frase: FRASE_NFSE_INCOMPLETA };
  return {
    ok: true,
    nfse: {
      numero, codigoVerificacao: codigo, emissao, municipio, emitente, tomador, descricao, valor,
      contrato: comp ? comp[1] : null, referencia: comp ? `${comp[3]}-${comp[2]}` : null,
    },
  };
}
