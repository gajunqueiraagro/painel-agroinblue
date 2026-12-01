/**
 * CONC-CONFERENCIA-MES-01 (mock aprovado `ui-validar/conc-conferencia-mes-ref/mock-aprovado.html`; D1/D4 Gabriel 25/11 14:30; lote 118810) —
 * as colunas TIPO e NF do lado Sistema da Conferência. Nenhuma regra nova: o selo e o rótulo saem das MESMAS peças da tela de Lançamentos.
 *   Tipo (D1): os vínculos da linha (`vinculosDaLinha`: F financiamento · R recorrência · P i/N parcela · O operação comercial pela PARTE
 *     VIVA) + ⇄ transferência (as `pontas` do banco) + FP folha (`eh_folha`) + "—" avulso. Mais de um: o primeiro mostra, todos no title.
 *   NF (D4): o rótulo da coluna Doc. de Lançamentos (`docDaLinha`: o nº do próprio lançamento, a NF ligada, outro documento com número);
 *     sem número no lançamento, o de uma IRMÃ do parcelamento (o nº vive só na 1/N — a mesma regra do bd155255). Azul e clicável só com
 *     documento anexado; sem arquivo, cinza ("sem arquivo anexado").
 */
import { vinculosDaLinha, NOME_VINCULO, type Vinculo } from '@/lib/financeiro/colunasDaListaV2';
import { docDaLinha, rotuloDoDocumento, type DocumentoDaLinha } from '@/lib/financeiro/documentoHelper';
import type { EspSis } from '@/lib/conciliacao/mesaDoDia';

export type SimboloDoTipo = 'F' | 'R' | 'P' | 'O' | '⇄' | 'FP' | '—';
export interface TipoDaLinha { simbolo: SimboloDoTipo; texto: string; titulo: string }

/** O selo do Tipo: o primeiro na ordem F · R · P · O · ⇄ · FP; nada = "—" (avulso). O title lista todos. */
export function tipoDaLinha(s: EspSis, extra: { parcela?: { numero: number; total: number } | null; oc?: string | null }): TipoDaLinha {
  const vinculos: Vinculo[] = vinculosDaLinha({
    financiamentoId: s.financiamento_id ?? null,
    recorrenciaId: s.recorrencia_id ?? null,
    parcelaDeParcelamento: extra.parcela ? `${extra.parcela.numero}/${extra.parcela.total}` : null,
    oc: extra.oc ?? null,
  });
  const todos: { simbolo: SimboloDoTipo; texto: string; titulo: string }[] = vinculos.map((v) => ({
    simbolo: v.tipo, texto: v.tipo === 'P' && extra.parcela ? `${extra.parcela.numero}/${extra.parcela.total}` : v.tipo, titulo: v.titulo,
  }));
  if (s.pontas) todos.push({ simbolo: '⇄', texto: '⇄', titulo: 'Transferência entre contas' });
  if (s.eh_folha) todos.push({ simbolo: 'FP', texto: 'FP', titulo: 'Folha de pagamento' });
  if (todos.length === 0) return { simbolo: '—', texto: '—', titulo: 'Avulso (sem vínculo)' };
  return { ...todos[0], titulo: todos.map((t) => t.titulo).join(' · ') };
}

export interface NfDaLinha { rotulo: string; titulo: string; clicavel: boolean }
/** A NF: o rótulo da coluna Doc. de Lançamentos; sem ele, o nº de uma irmã do parcelamento. Clicável só com documento anexado (D4). */
export function nfDaLinha(s: EspSis, docs: readonly DocumentoDaLinha[] | null | undefined,
  irma: { numero: string; tipo: string | null } | null | undefined): NfDaLinha {
  const d = docDaLinha({ tipo_documento: s.tipo_documento ?? null, numero_documento: s.numero_documento ?? null }, docs);
  if (d.rotulo) return { rotulo: d.rotulo, titulo: d.clipe ? d.titulo : `${d.titulo} · sem arquivo anexado`, clicavel: d.clipe };
  if (irma?.numero) {
    const r = docDaLinha({ tipo_documento: irma.tipo, numero_documento: irma.numero }, null).rotulo || rotuloDoDocumento('NF', irma.numero);
    return { rotulo: r, titulo: `${r} · da compra (o nº está numa parcela irmã)${d.clipe ? '' : ' · sem arquivo anexado'}`, clicavel: d.clipe };
  }
  return { rotulo: '', titulo: '', clicavel: false };
}

export { NOME_VINCULO };
