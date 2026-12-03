/**
 * PARCELAMENTOS-01 (Chat 03/12 12:25) — a coluna "Anexo" das 3 abas do Parcelamentos, no padrão do Financeiro (o clipe + o contador, o
 * MESMO `ClipeDaLinha`). Os documentos são LIDOS DO DONO, nenhum cadastro novo:
 *   · compra parcelada / consórcio = os documentos do CONTRATO (`financiamento_documentos`) + os dos LANÇAMENTOS das parcelas
 *     (`vw_lancamento_documentos`: a NF da compra ligada às N parcelas conta UMA vez; os boletos de cada parcela);
 *   · seguro = os do SEGURO (`seguro_documentos`: apólice, endosso…) + os da compra ligada a ele, quando há.
 * A mesma leitura serve à contagem (a lista inteira, uma vez) e ao clique (só aquele dono, lido de novo: nunca a contagem velha).
 * PDF + XML da mesma nota = UMA linha (`linhasDosDocumentos`, a regra da aba Documentos). Falhar NUNCA vira lista vazia (P146).
 */
import { supabase } from '@/integrations/supabase/client';
import { daLinha, type EspecieLancDoc, type LancDocumento } from '@/hooks/useLancamentoDocumentos';
import { linhasDosDocumentos, type LinhaDeDocumento } from '@/lib/financeiro/notaDosDocumentos';
import type { Consulta } from '@/lib/financeiro/nfeConsultas';

export const FRASE_ANEXOS_NAO_LEU = 'Não consegui ler os documentos agora. Tente de novo.';

/** o dono da linha: o contrato (compra/consórcio) ou o seguro (e a compra dele, se houver) */
export interface DonoDosAnexos { id: string; tipo: 'contrato' | 'seguro'; financiamentoId: string | null }

const ESPECIES_DO_LANCAMENTO: readonly EspecieLancDoc[] = ['nf', 'boleto', 'recibo', 'guia', 'comprovante'];
const ROTULO_DA_ESPECIE: Readonly<Record<string, string>> = {
  apolice: 'Apólice', endosso: 'Endosso', proposta: 'Proposta', contrato: 'Contrato', aditivo: 'Aditivo', cedula: 'Cédula', outro: 'Outro',
};

/** o documento do DONO (contrato ou seguro) no formato do clipe; o arquivo mora no `fin-documentos` (a origem 'lancamento' assina dele).
 *  A espécie que o lançamento não conhece (apólice, contrato…) vira 'outro' e o nome leva o rótulo na frente ("Apólice · arquivo.pdf"). Pura. */
export function documentoDoDono(r: { id: string; especie: string | null; nome: string | null; storage_path: string | null; tipo?: string | null;
  tamanho_bytes?: number | null; criado_em: string | null }): LancDocumento {
  const conhecida = ESPECIES_DO_LANCAMENTO.find((e) => e === r.especie);
  const nome = r.nome ?? '';
  return {
    id: r.id, origem: 'lancamento', operacaoId: null, especie: conhecida ?? 'outro', especieOC: null,
    nome: conhecida ? nome : `${ROTULO_DA_ESPECIE[r.especie ?? ''] ?? r.especie ?? 'Documento'} · ${nome}`,
    numero: null, serie: null, chaveAcesso: null, dataEmissao: r.criado_em ? r.criado_em.slice(0, 10) : null, valorDocumento: null,
    url: r.storage_path, tipo: r.tipo ?? null, tamanhoBytes: r.tamanho_bytes ?? null, observacao: null,
    emitenteId: null, emitenteNome: null, emitenteDocumento: null, cancelado: false, canceladoMotivo: null, versao: 1, ligadoAQtd: null,
  };
}

/** Junta (pura): para cada dono, os documentos dele + os do contrato + os dos lançamentos das parcelas, SEM REPETIR o mesmo documento
 *  (a NF ligada às 12 parcelas conta uma vez), em linhas da aba Documentos. */
export function anexosPorDono(donos: readonly DonoDosAnexos[], entrada: {
  lancsDoContrato: ReadonlyMap<string, readonly string[]>;
  docsDoLancamento: ReadonlyMap<string, readonly LancDocumento[]>;
  docsDoContrato: ReadonlyMap<string, readonly LancDocumento[]>;
  docsDoSeguro: ReadonlyMap<string, readonly LancDocumento[]>;
}): Map<string, LinhaDeDocumento[]> {
  const r = new Map<string, LinhaDeDocumento[]>();
  for (const d of donos) {
    const porId = new Map<string, LancDocumento>();
    const juntar = (lista: readonly LancDocumento[] | undefined) => { for (const x of lista ?? []) if (!x.cancelado && !porId.has(x.id)) porId.set(x.id, x); };
    if (d.tipo === 'seguro') juntar(entrada.docsDoSeguro.get(d.id));
    if (d.financiamentoId) {
      juntar(entrada.docsDoContrato.get(d.financiamentoId));
      for (const l of entrada.lancsDoContrato.get(d.financiamentoId) ?? []) juntar(entrada.docsDoLancamento.get(l));
    }
    r.set(d.id, linhasDosDocumentos([...porId.values()]));
  }
  return r;
}

const LOTE = 200;
const emLotes = <T,>(xs: readonly T[]): T[][] => Array.from({ length: Math.ceil(xs.length / LOTE) }, (_x, i) => xs.slice(i * LOTE, (i + 1) * LOTE));
const texto = (v: unknown): string | null => (typeof v === 'string' ? v : null);
const numero = (v: unknown): number | null => (typeof v === 'number' ? v : null);
const linhaDoDono = (x: Record<string, unknown>) => documentoDoDono({
  id: String(x.id), especie: texto(x.especie), nome: texto(x.nome), storage_path: texto(x.storage_path), tipo: texto(x.tipo),
  tamanho_bytes: numero(x.tamanho_bytes), criado_em: texto(x.criado_em),
});

/** Lê os anexos dos donos (a lista inteira ou um só, no clique). Falha = a frase (nunca lista vazia). */
export async function lerAnexosDosDonos(clienteId: string, donos: readonly DonoDosAnexos[]): Promise<Consulta<Map<string, LinhaDeDocumento[]>>> {
  const falhou = (onde: string, e: unknown): Consulta<Map<string, LinhaDeDocumento[]>> => {
    console.error(`[anexos do dono] ${onde}`, e); return { ok: false, motivo: FRASE_ANEXOS_NAO_LEU };
  };
  const fins = [...new Set(donos.flatMap((d) => (d.financiamentoId ? [d.financiamentoId] : [])))];
  const seguros = donos.filter((d) => d.tipo === 'seguro').map((d) => d.id);
  const lancsDoContrato = new Map<string, string[]>();
  const docsDoLancamento = new Map<string, LancDocumento[]>();
  const docsDoContrato = new Map<string, LancDocumento[]>();
  const docsDoSeguro = new Map<string, LancDocumento[]>();
  const empilhar = (m: Map<string, LancDocumento[]>, k: string, d: LancDocumento) => m.set(k, [...(m.get(k) ?? []), d]);
  for (const lote of emLotes(fins)) {
    const p = await supabase.from('financiamento_parcelas').select('financiamento_id, lancamento_id').eq('cliente_id', clienteId).in('financiamento_id', lote);
    if (p.error) return falhou('parcelas', p.error);
    for (const x of p.data ?? []) if (x.lancamento_id) lancsDoContrato.set(x.financiamento_id, [...(lancsDoContrato.get(x.financiamento_id) ?? []), x.lancamento_id]);
    const c = await (supabase as any).from('financiamento_documentos').select('id, financiamento_id, especie, nome, storage_path, criado_em')
      .in('financiamento_id', lote).is('cancelado_em', null);
    if (c.error) return falhou('documentos do contrato', c.error);
    for (const x of (c.data ?? []) as Record<string, unknown>[]) empilhar(docsDoContrato, String(x.financiamento_id), linhaDoDono(x));
  }
  for (const lote of emLotes([...new Set([...lancsDoContrato.values()].flat())])) {
    const l = await supabase.from('vw_lancamento_documentos').select('*').eq('cliente_id', clienteId).eq('cancelado', false).in('lancamento_id', lote);
    if (l.error) return falhou('documentos dos lançamentos', l.error);
    for (const x of l.data ?? []) if (x.lancamento_id) empilhar(docsDoLancamento, x.lancamento_id, daLinha(x));
  }
  for (const lote of emLotes(seguros)) {
    const s = await (supabase as any).from('seguro_documentos').select('id, seguro_id, especie, nome, storage_path, tipo, tamanho_bytes, criado_em')
      .eq('cliente_id', clienteId).in('seguro_id', lote).is('cancelado_em', null);
    if (s.error) return falhou('documentos do seguro', s.error);
    for (const x of (s.data ?? []) as Record<string, unknown>[]) empilhar(docsDoSeguro, String(x.seguro_id), linhaDoDono(x));
  }
  return { ok: true, valor: anexosPorDono(donos, { lancsDoContrato, docsDoLancamento, docsDoContrato, docsDoSeguro }) };
}

/** o `title` do clipe: "2 documentos · Apólice · NF 000.000.288" (os 3 primeiros nomes) */
export function resumoDosAnexos(linhas: readonly LinhaDeDocumento[]): string {
  if (!linhas.length) return 'sem documento';
  const nomes = linhas.slice(0, 3).map((l) => (l.principal.numero ? `${l.principal.especie === 'nf' ? 'NF' : l.principal.especie} ${l.principal.numero}` : l.principal.nome));
  return `${linhas.length} ${linhas.length === 1 ? 'documento' : 'documentos'} · ${nomes.join(' · ')}${linhas.length > 3 ? ' …' : ''}`;
}
