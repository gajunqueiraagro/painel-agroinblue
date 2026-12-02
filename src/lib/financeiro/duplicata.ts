/**
 * LANC-DUPLICATA-01 (Gabriel 02/12 10:06, mock v1 + D1–D5) — a mesma compra lançada em duas contas. A REGRA é do banco (lote 117690:
 * `_fn_duplicata_provavel`, lida por `fn_lancamento_duplicatas` e `fn_lancamento_duplicatas_previa`); aqui só se LÊ a resposta e se escreve a frase.
 */
export interface ParDuplicata {
  parId: string; descricao: string | null; valor: number; contaId: string | null; status: string | null; vencimento: string | null;
  numeroDocumento: string | null; temDocumento: boolean; conciliado: boolean; fornecedor: string | null;
}
const txt = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v : null);
const num = (v: unknown): number => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' && !Number.isNaN(Number(v)) ? Number(v) : 0);

/** Uma linha da RPC → o par; linha torta (sem id) = fora. */
export function lerPar(linha: unknown): ParDuplicata | null {
  if (typeof linha !== 'object' || linha === null) return null;
  const id = txt(Reflect.get(linha, 'par_id'));
  if (!id) return null;
  return {
    parId: id, descricao: txt(Reflect.get(linha, 'descricao')), valor: Math.abs(num(Reflect.get(linha, 'valor'))),
    contaId: txt(Reflect.get(linha, 'conta_id')), status: txt(Reflect.get(linha, 'status')), vencimento: txt(Reflect.get(linha, 'vencimento')),
    numeroDocumento: txt(Reflect.get(linha, 'numero_documento')), temDocumento: Reflect.get(linha, 'tem_documento') === true,
    conciliado: Reflect.get(linha, 'conciliado') === true, fornecedor: txt(Reflect.get(linha, 'fornecedor')),
  };
}
export const lerPares = (dados: unknown): ParDuplicata[] =>
  (Array.isArray(dados) ? dados : []).map(lerPar).filter((p): p is ParDuplicata => !!p);

const ROTULO_STATUS: Record<string, string> = { previsto: 'previsto', programado: 'programado', agendado: 'agendado', realizado: 'realizado' };
const moeda = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dataBR = (d: string | null) => (d && /^\d{4}-\d{2}-\d{2}/.test(d) ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : '—');

/** "Já existe: Verificar NF · R$ 805,69 · Cartão Sicredi 3114 · realizado · 10/10/2026 · sem documento" (a frase do mock). */
export function fraseDoPar(p: ParDuplicata, nomeDaConta: (id: string) => string | null | undefined): string {
  const conta = (p.contaId && nomeDaConta(p.contaId)) || 'outra conta';
  const doc = p.temDocumento ? (p.numeroDocumento ? `NF ${p.numeroDocumento}` : 'com documento') : 'sem documento';
  return `Já existe: ${p.descricao ?? '(sem descrição)'} · ${moeda(p.valor)} · ${conta} · ${ROTULO_STATUS[p.status ?? ''] ?? p.status ?? '—'} · ${dataBR(p.vencimento)} · ${doc}`;
}

/** Quem FICA no Juntar (D4): o que tem documento; os dois com documento = o deste formulário. */
export function quemFica(esteId: string, esteTemDocumento: boolean, par: ParDuplicata): { fica: string; sai: string } {
  return esteTemDocumento || !par.temDocumento ? { fica: esteId, sai: par.parId } : { fica: par.parId, sai: esteId };
}
