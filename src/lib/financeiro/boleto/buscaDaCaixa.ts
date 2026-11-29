/**
 * CAIXA DE ENTRADA — BUSCA (Chat 29/11 11:05; Gabriel 11:04, Caixa do NJ com 32 a resolver). UMA regra para as 3 abas. PURA.
 * Casa em: assunto e remetente do e-mail, nome do arquivo, emitente/beneficiário, CNPJ, nº da NF/documento, valor ("2808" e "2.808,00")
 * e a descrição do lançamento ligado. Texto sem acento/maiúscula (`normalizarParaBusca`, a regra da casa); número só quando o termo é número.
 */
import { normalizarParaBusca } from '@/lib/texto/busca';
import type { GrupoDaCaixa, LinhaDaCaixa } from './caixaPorEmail';

export interface TermoDaCaixa { texto: string; digitos: string; valor: number | null }
export interface CamposDaBusca { textos: (string | null | undefined)[]; documentos: (string | null | undefined)[]; valores: (number | null | undefined)[] }

/** "2.808,00" → 2808 · "2808" → 2808 · "61,29" → 61.29 · "2.808" → 2808 (milhar) */
export function valorDoTermo(q: string): number | null {
  const s = q.trim().replace(/^r\$\s*/i, '');
  if (!/^\d[\d.]*(,\d{1,2})?$/.test(s)) return null;
  const n = Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : /^\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, '') : s);
  return Number.isFinite(n) ? n : null;
}

export function termoDaCaixa(q: string): TermoDaCaixa | null {
  const texto = normalizarParaBusca(q);
  if (!texto) return null;
  const numerico = /^[r$\s\d.,/-]+$/i.test(q.trim());
  return { texto, digitos: numerico ? q.replace(/\D/g, '') : '', valor: valorDoTermo(q) };
}

export function casaNaCaixa(c: CamposDaBusca, t: TermoDaCaixa | null): boolean {
  if (!t) return true;
  if (c.textos.some((x) => normalizarParaBusca(x).includes(t.texto))) return true;
  if (t.digitos.length >= 3 && c.documentos.some((d) => (d ?? '').replace(/\D/g, '').includes(t.digitos))) return true;
  return t.valor != null && c.valores.some((v) => v != null && Math.abs(Math.abs(v) - t.valor!) < 0.005);
}

/** o que se procura numa linha de "A resolver" (+ o assunto/remetente do grupo e o CNPJ que a leitura do arquivo achou) */
export function camposDaLinha(l: LinhaDaCaixa, g: Pick<GrupoDaCaixa, 'titulo' | 'assunto'>, cnpjLido: string | null): CamposDaBusca {
  return {
    textos: [g.titulo, g.assunto, l.arquivo, l.arquivoTitulo, l.emitente, l.noSistema.texto, l.noSistema.titulo, l.nota?.emitente, l.boleto?.beneficiario,
      l.fatura?.concessionaria.nome, l.notaNoSistema?.descricao],
    documentos: [l.nota?.numero, l.nota?.chave, cnpjLido, l.fatura?.numero, l.fatura?.concessionaria.cnpj, l.gfd?.identificador, l.arquivo],
    valores: [l.valor, l.nota?.valor, l.boleto?.valor, l.fatura?.valor, l.gfd?.valor, l.notaNoSistema?.valor],
  };
}

/** os grupos só com as linhas que casaram (grupo sem nenhuma some) e a contagem "N de M" */
export function filtrarGrupos(grupos: readonly GrupoDaCaixa[], t: TermoDaCaixa | null, cnpjDaFonte: (fonte: string) => string | null): { grupos: GrupoDaCaixa[]; n: number; de: number } {
  const de = grupos.reduce((s, g) => s + g.linhas.length, 0);
  if (!t) return { grupos: [...grupos], n: de, de };
  const out: GrupoDaCaixa[] = [];
  for (const g of grupos) {
    const linhas = g.linhas.filter((l) => casaNaCaixa(camposDaLinha(l, g, cnpjDaFonte(l.fontes[0] ?? '')), t));
    if (linhas.length) out.push({ ...g, linhas });
  }
  return { grupos: out, n: out.reduce((s, g) => s + g.linhas.length, 0), de };
}

export const textoDeNDeM = (n: number, de: number) => `${n} de ${de}`;
