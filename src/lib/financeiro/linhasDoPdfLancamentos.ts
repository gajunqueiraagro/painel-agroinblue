/**
 * FIN-EXPORT-PDF-03 (Gabriel 13:35, v3 APROVADO) — o Exportar › PDF dos Lançamentos liga ao `pdfDosLancamentos`. Este módulo TRADUZ as linhas
 * que a exportação já lê (a MESMA RPC da tela, `carregarConjuntoExportacao`) para a `LinhaDoPdf`, pelas MESMAS regras das colunas da grade:
 *   Conta = o apelido (`apelidoDaConta`, o mapa da tela) · Faz. = o código · Doc. = `docDaLinha` (o nº do próprio lançamento com o prefixo;
 *   ⚠ na exportação não há os anexos de cada linha: a "nota da compra" sem nº próprio sai vazia) · Forma = a efetiva do banco (sigla) e o
 *   ponto pela cor do banco (`pronto_cor`) · Status = o ciclo (realizado conciliado = "conciliado").
 * O cabeçalho sai dos chips de filtro da tela (os mesmos textos). PURO.
 */
import type { LancamentoV2, DimensaoDataFinanceiro } from '@/hooks/useFinanceiroV2';
import type { CabecalhoDoPdf, CorDoPonto, LinhaDoPdf, OpcoesDoPdf } from '@/lib/financeiro/pdfLancamentos';
import { codigoProntoDaLinha, corProntoDaLinha, formaEfetivaDaLinha, siglaDaForma } from '@/lib/financeiro/prontoParaPagar';
import { docDaLinha } from '@/lib/financeiro/documentoHelper';

/** Só os campos da linha que o PDF lê (a linha da RPC traz mais: `pronto_pagar`, `pronto_cor`, `forma_efetiva`, `tipo_documento`, `conciliado`). */
export type LinhaDaExportacao = Pick<LancamentoV2, 'fazenda_id' | 'conta_bancaria_id' | 'data_competencia' | 'data_pagamento' | 'data_vencimento' | 'valor'
  | 'sinal' | 'status_transacao' | 'descricao' | 'subcentro' | 'numero_documento' | 'favorecido_id' | 'forma_pagamento' | 'conciliado_em'>;

/** O que a tela já tem em memória para traduzir id → texto (o mesmo da grade). */
export interface ContextoDoPdf {
  fornecedor: (id: string | null) => string;
  conta: (id: string | null) => { apelido: string; nome: string } | null;
  codigoDaFazenda: (id: string | null) => string;
  cliente: string;
  /** os textos dos filtros ativos (os chips da tela), sem o período e o "Data por", que vão em campo próprio */
  filtros: string;
  periodo: string;
  /** as contas filtradas ("todas" sem filtro de conta) */
  contas: string;
  quem: string;
}

export const DIMENSAO_DO_PDF: Record<DimensaoDataFinanceiro, OpcoesDoPdf['dimensao']> = {
  financeira: 'fin', competencia: 'comp', vencimento: 'venc', pagamento: 'pgto' };
export const ROTULO_DA_DIMENSAO: Record<DimensaoDataFinanceiro, string> = {
  financeira: 'Financeira', competencia: 'Competência', vencimento: 'Vencimento', pagamento: 'Pagamento' };

const tipoDocumento = (l: object): string | null => { const v = Reflect.get(l, 'tipo_documento'); return typeof v === 'string' ? v : null; };
const conciliada = (l: LinhaDaExportacao): boolean => Reflect.get(l, 'conciliado') === true || !!l.conciliado_em;

/** O status da coluna: o do lançamento; realizado e conciliado = "conciliado". PURA. */
export function statusDoPdf(l: LinhaDaExportacao): string {
  const s = (l.status_transacao ?? '').toLowerCase();
  return s === 'realizado' && conciliada(l) ? 'conciliado' : s;
}

/** Uma linha da exportação → a linha do PDF. PURA. */
export function linhaDoPdf(l: LinhaDaExportacao, ctx: ContextoDoPdf): LinhaDoPdf {
  const conta = ctx.conta(l.conta_bancaria_id);
  const codigo = codigoProntoDaLinha(l);
  const cor: CorDoPonto = corProntoDaLinha(l);
  const forma = formaEfetivaDaLinha(l) ?? l.forma_pagamento ?? null;
  return {
    comp: l.data_competencia ?? null, venc: l.data_vencimento ?? null, pgto: l.data_pagamento ?? null,
    fin: l.data_pagamento ?? l.data_vencimento ?? null,
    descricao: (l.descricao ?? '').trim(), fornecedor: ctx.fornecedor(l.favorecido_id), subcentro: l.subcentro ?? '',
    conta: conta?.apelido ?? '', contaNome: conta?.nome ?? '', faz: ctx.codigoDaFazenda(l.fazenda_id),
    valor: (Number(l.sinal) < 0 ? -1 : 1) * Math.abs(Number(l.valor ?? 0)),
    doc: docDaLinha({ tipo_documento: tipoDocumento(l), numero_documento: l.numero_documento }, null).rotulo,
    forma: forma ? siglaDaForma(forma) : '—', cor, falta: codigo && codigo.startsWith('falta') ? codigo : null,
    status: statusDoPdf(l),
  };
}

/** O cabeçalho do PDF pela tela. `agora` entra de fora (teste). PURA. */
export function cabecalhoDoPdf(ctx: ContextoDoPdf, dimensao: DimensaoDataFinanceiro, agora: Date): CabecalhoDoPdf {
  const p = (n: number) => String(n).padStart(2, '0');
  const quando = `${p(agora.getDate())}/${p(agora.getMonth() + 1)}/${agora.getFullYear()} ${p(agora.getHours())}:${p(agora.getMinutes())}`;
  return { cliente: ctx.cliente, periodo: ctx.periodo, dataPor: ROTULO_DA_DIMENSAO[dimensao], filtros: ctx.filtros || 'nenhum',
    contas: ctx.contas, emitido: `Emitido em ${quando}${ctx.quem ? ` · por ${ctx.quem}` : ''}` };
}

/** O nome do arquivo: "lancamentos_<cliente>_<período>.pdf", só letras, números e "_". PURA. */
export function nomeDoArquivoPdf(cliente: string, periodo: string): string {
  const limpo = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  return `lancamentos_${[limpo(cliente), limpo(periodo)].filter(Boolean).join('_')}.pdf`;
}
