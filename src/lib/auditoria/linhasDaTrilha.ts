/**
 * AUDITORIA-ABA-01 (mock v2 aprovado, Gabriel 17:55) + AUDITORIA-CENTRAL-01 (mock v1 aprovado 17:35) — o evento de auditoria vira LINHAS
 * de tabela: uma linha por evento (Data · Hora · Usuário · selo da ação) e UMA SUBLINHA por campo (Campo · Antes · Depois). O DICIONÁRIO é
 * UM só: o de `src/v2/lib/auditoriaLancamento` (CAMPOS_AUDITAVEIS / camposMudados — nomes de gente; plano_conta_id, ids e campos internos
 * nunca aparecem), estendido aqui com o que a Central e a aba pedem (Centro e Atividade, o motivo do cancelamento em português, a conciliação
 * pelo histórico do banco). Eventos do MESMO autor no MESMO minuto viram UMA linha ("— N eventos").
 */
import {
  camposMudados, type CatalogosAuditoria, formatarDataAuditoria,
} from '@/v2/lib/auditoriaLancamento';

export type AcaoDaTrilha = 'criou' | 'editou' | 'cancelou' | 'conciliou' | 'desfez';
export const SELO_DA_ACAO: Record<AcaoDaTrilha, { rotulo: string; classe: string }> = {
  criou: { rotulo: 'Criou', classe: 'bg-[#e3f2ea] text-[#1e6b45]' },
  editou: { rotulo: 'Editou', classe: 'bg-[#e0ecff] text-[#1e40af]' },
  cancelou: { rotulo: 'Cancelou', classe: 'bg-[#fde8e8] text-[#9b1c1c]' },
  conciliou: { rotulo: 'Conciliou', classe: 'bg-[#ede9fe] text-[#5b21b6]' },
  desfez: { rotulo: 'Desfez', classe: 'bg-[#fff1d6] text-[#8a5a00]' },
};

export interface CampoDaTrilha { campo: string; antes: string; depois: string }
export interface EventoDaTrilha {
  id: string; quando: string; autorId: string | null; autor: string; acao: AcaoDaTrilha;
  /** a frase do evento quando ele não é "um campo mudou" (ex.: "Desfez a importação do extrato de ago/26") */
  titulo: string | null; campos: CampoDaTrilha[];
  /** o que não é de gente (ids, tabela, url, o payload): só no "Detalhe técnico" recolhido */
  tecnico: { rotulo: string; valor: unknown }[];
}
export interface LinhaDaTrilha { chave: string; quando: string; autor: string; acao: AcaoDaTrilha; titulo: string | null; campos: CampoDaTrilha[]; eventos: number;
  tecnico: { rotulo: string; valor: unknown }[] }

const objeto = (v: unknown): Record<string, unknown> | null => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v)) : null);
const txt = (o: Record<string, unknown> | null, k: string): string | null => { const v = o?.[k]; return typeof v === 'string' && v.trim() ? v : null; };
const maiuscula = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const dataLonga = (v: unknown) => { const d = formatarDataAuditoria(v); return d === '—' ? d : `${d.slice(0, 6)}20${d.slice(6)}`; };
const moeda = (v: unknown) => { const n = Number(v); return Number.isFinite(n) ? Math.abs(n).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '—'; };
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MES_POR_SIGLA: Record<string, string> = { JAN: 'jan', FEV: 'fev', MAR: 'mar', ABR: 'abr', MAI: 'mai', JUN: 'jun', JUL: 'jul', AGO: 'ago', SET: 'set', OUT: 'out', NOV: 'nov', DEZ: 'dez' };

/** o motivo do cancelamento em português: "arquivo desfeito: AGO26 -<uuid>.csv" → "Desfez a importação do extrato de ago/26"; sem uuid nem .csv */
export function motivoLegivel(m: string | null): string | null {
  if (!m) return null;
  const arq = /^arquivo desfeito:\s*([A-Za-z]{3})\s*(\d{2})/i.exec(m.trim());
  if (arq && MES_POR_SIGLA[arq[1].toUpperCase()]) return `Desfez a importação do extrato de ${MES_POR_SIGLA[arq[1].toUpperCase()]}/${arq[2]}`;
  if (/^arquivo desfeito/i.test(m)) return 'Desfez a importação do extrato';
  return m.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '').replace(/\s*-?\s*\.csv\b/gi, '').trim() || null;
}

/** a conciliação pelo que o banco disse (o histórico, a data e o valor do movimento — o snapshot do vínculo) */
function conciliacaoLegivel(p: Record<string, unknown> | null): string {
  if (!p) return 'casado com o extrato';
  const hist = txt(p, 'snapshot_historico_banco');
  const data = txt(p, 'snapshot_extrato_data');
  const valor = p.snapshot_extrato_valor ?? p.valor_aplicado;
  return [`casado com ${hist ? `o ${hist}` : 'o extrato'}${data ? ` de ${dataLonga(data)}` : ''}`, valor !== undefined && valor !== null ? moeda(valor) : null]
    .filter(Boolean).join(' · ');
}

/** a classificação aparece por Subcentro, Centro e Atividade (o plano_conta_id e macro/grupo nunca) — Gabriel 17:55: uma informação por linha */
const ATIVIDADE: Record<string, string> = { pecuaria: 'Pecuária', agricultura: 'Agricultura', administrativo: 'Administrativo' };
function camposDaClassificacao(a: Record<string, unknown>, d: Record<string, unknown>): CampoDaTrilha[] {
  const saida: CampoDaTrilha[] = [];
  const par = (campo: string, k: string, mapa?: Record<string, string>) => {
    if (!(k in d)) return;
    const va = txt(a, k); const vd = txt(d, k);
    const fa = va ? (mapa?.[va] ?? va) : '—'; const fd = vd ? (mapa?.[vd] ?? vd) : '—';
    if (fa !== fd) saida.push({ campo, antes: fa, depois: fd });
  };
  par('Subcentro', 'subcentro'); par('Centro', 'centro_custo'); par('Atividade', 'escopo_negocio', ATIVIDADE);
  return saida;
}

/** uma linha do `audit_log` (o lançamento) → o evento; `oculto` = a gravação sem mudança de gente (não aparece) */
export function eventoDoLancamento(r: { id: string; acao: string; criadoEm: string; autorId: string | null; antes: unknown; depois: unknown },
  autor: string, cat: CatalogosAuditoria): EventoDaTrilha | null {
  const a = objeto(r.antes) ?? {}; const d = objeto(r.depois) ?? {};
  const tecnico = [{ rotulo: 'tabela', valor: 'financeiro_lancamentos_v2' }, { rotulo: 'ação gravada', valor: r.acao }, { rotulo: 'antes', valor: r.antes }, { rotulo: 'depois', valor: r.depois }];
  const base = { id: r.id, quando: r.criadoEm, autorId: r.autorId, autor, tecnico };
  if (r.acao === 'criou') {
    return { ...base, acao: 'criou', titulo: txt(d, 'descricao') ? `Criou "${txt(d, 'descricao')}"${d.valor !== undefined ? ` · ${moeda(d.valor)}` : ''}` : 'Criou', campos: [] };
  }
  if (r.acao === 'cancelou' || (a.cancelado !== true && d.cancelado === true)) {
    return { ...base, acao: 'cancelou', titulo: motivoLegivel(txt(d, 'cancelado_motivo')), campos: [{ campo: 'Situação', antes: 'Ativo', depois: 'Cancelado' }] };
  }
  if (a.cancelado === true && d.cancelado === false) {
    return { ...base, acao: 'desfez', titulo: null, campos: [{ campo: 'Situação', antes: 'Cancelado', depois: 'Ativo (desfez o cancelamento)' }] };
  }
  /* o editar: os campos de gente do dicionário (sem a classificação, que vai por Subcentro/Centro/Atividade) + a classificação */
  const doDicionario = camposMudados(r.antes, r.depois, cat)
    .filter((m) => m.campo !== 'plano_conta_id' && m.campo !== 'subcentro' && m.campo !== 'cancelado' && m.campo !== 'cancelado_motivo')
    .map((m) => ({ campo: maiuscula(m.rotulo === 'número do documento' ? 'nº documento' : m.rotulo),
      antes: m.campo === 'status_transacao' ? maiuscula(m.de) : m.de, depois: m.campo === 'status_transacao' ? maiuscula(m.para) : m.para }));
  /* a data no padrão da casa (dd/mm/aaaa) */
  const campos = [...doDicionario.map((c) => ({ ...c, antes: aaaa(c.antes), depois: aaaa(c.depois) })), ...camposDaClassificacao(a, d)];
  if (campos.length === 0) return null;
  return { ...base, acao: 'editou', titulo: null, campos };
}
/** "06/08/26" → "06/08/2026" (o dicionário antigo escreve o ano com 2 dígitos) */
const aaaa = (v: string) => (/^\d{2}\/\d{2}\/\d{2}$/.test(v) ? `${v.slice(0, 6)}20${v.slice(6)}` : v);

/** uma linha da `conciliacao_audit_log` → o evento (Conciliou / Desfez) */
export function eventoDaConciliacao(r: { id: string; acao: string; criadoEm: string; autorId: string | null; antes: unknown; depois: unknown; motivo: string | null },
  autor: string): EventoDaTrilha | null {
  const tecnico = [{ rotulo: 'tabela', valor: 'conciliacao_audit_log' }, { rotulo: 'ação gravada', valor: r.acao }, { rotulo: 'antes', valor: r.antes }, { rotulo: 'depois', valor: r.depois }];
  const base = { id: r.id, quando: r.criadoEm, autorId: r.autorId, autor, tecnico };
  if (r.acao === 'conciliacao_criada') return { ...base, acao: 'conciliou', titulo: null, campos: [{ campo: 'Conciliação', antes: '—', depois: conciliacaoLegivel(objeto(r.depois)) }] };
  if (r.acao === 'conciliacao_desfeita') {
    return { ...base, acao: 'desfez', titulo: r.motivo ? `Desfez a conciliação (motivo: "${r.motivo}")` : 'Desfez a conciliação',
      campos: [{ campo: 'Conciliação', antes: conciliacaoLegivel(objeto(r.antes)), depois: '—' }] };
  }
  if (r.acao === 'extrato_ignorado') return { ...base, acao: 'editou', titulo: r.motivo ? `Ignorou o extrato (motivo: "${r.motivo}")` : 'Ignorou o extrato', campos: [] };
  /* a ação que o dicionário ainda não traduz NUNCA some: o texto dela, legível (o detalhe técnico tem o resto) */
  const literal = maiuscula(r.acao.replace(/_/g, ' '));
  return { ...base, acao: 'editou', titulo: r.motivo ? `${literal} (motivo: "${r.motivo}")` : literal, campos: [] };
}

/** AGRUPAR: o mesmo autor no mesmo minuto = UMA linha (o título do evento que tem título, "— N eventos"; os campos de todos, sem repetir) */
export function agruparNoMinuto(eventos: readonly EventoDaTrilha[]): LinhaDaTrilha[] {
  const ordenados = [...eventos].sort((x, y) => (x.quando < y.quando ? 1 : x.quando > y.quando ? -1 : 0));
  const linhas: LinhaDaTrilha[] = [];
  const PESO: Record<AcaoDaTrilha, number> = { cancelou: 5, desfez: 4, conciliou: 3, criou: 2, editou: 1 };
  for (const ev of ordenados) {
    const minuto = ev.quando.slice(0, 16);
    const ult = linhas[linhas.length - 1];
    if (ult && ult.quando.slice(0, 16) === minuto && ult.autor === ev.autor) {
      ult.eventos += 1;
      if (PESO[ev.acao] > PESO[ult.acao]) ult.acao = ev.acao;
      ult.titulo = [ult.titulo, ev.titulo].filter(Boolean).sort((p, q) => q!.length - p!.length)[0] ?? null;
      for (const c of ev.campos) if (!ult.campos.some((x) => x.campo === c.campo && x.depois === c.depois)) ult.campos.push(c);
      ult.tecnico.push(...ev.tecnico);
      continue;
    }
    linhas.push({ chave: ev.id, quando: ev.quando, autor: ev.autor, acao: ev.acao, titulo: ev.titulo, campos: [...ev.campos], eventos: 1, tecnico: [...ev.tecnico] });
  }
  return linhas;
}

/** data e hora locais para as colunas (dd/mm/aaaa · hh:mm) */
export const dataDaLinha = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
export const horaDaLinha = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
export { MESES };
