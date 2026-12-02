/**
 * AUDITORIA-CENTRAL-01 (mock v1 aprovado, Gabriel 17:35) — a linha do `audit_log` vira a linha da Central: Data · Hora · Usuário · Ação ·
 * Tela · O QUÊ (o REGISTRO em português: o tipo + o nome + o fornecedor + o valor) · O QUE MUDOU (a mudança numa frase). O dicionário é o
 * MESMO da aba Auditoria do lançamento (`linhasDaTrilha` sobre `auditoriaLancamento`); campo fora do dicionário não entra na frase (vai ao
 * "Detalhe técnico"). Eventos do MESMO registro, do MESMO usuário, no MESMO minuto = UMA linha ("Criou e anexou…"). Nada técnico na linha.
 */
import type { CatalogosAuditoria } from '@/v2/lib/auditoriaLancamento';
import { type AcaoDaTrilha, type CampoDaTrilha, eventoDoLancamento, motivoLegivel } from '@/lib/auditoria/linhasDaTrilha';
import { casaNaBusca } from '@/lib/texto/busca';

/** uma linha crua do `audit_log` (só o que a Central lê) */
export interface LinhaDoAuditLog {
  id: string; created_at: string; usuario_id: string | null; modulo: string; acao: string; tabela_origem: string;
  registro_id: string | null; resumo: string | null; dados_anteriores: unknown; dados_novos: unknown;
}
/** o que a Central precisa para dizer o registro em português (lido em lote para a página) */
export interface ContextoDaCentral {
  autor: (id: string | null) => string;
  lancamento: (id: string) => { descricao: string | null; valor: number | null; favorecidoId: string | null } | undefined;
  fornecedor: (id: string) => string | undefined;
  catalogos: CatalogosAuditoria;
}
export interface EventoDaCentral {
  id: string; quando: string; autorId: string | null; autor: string; acao: AcaoDaTrilha; tela: string;
  /** a chave do REGISTRO para agrupar e para o "Abrir": o documento, o vínculo e a conciliação agrupam com o lançamento deles */
  registro: string | null; lancamentoId: string | null;
  oQue: string; mudou: string; campos: CampoDaTrilha[]; tecnico: { rotulo: string; valor: unknown }[];
}
export interface LinhaDaCentral extends Omit<EventoDaCentral, 'id' | 'tecnico'> { chave: string; eventos: number; tecnico: { rotulo: string; valor: unknown }[] }

/** a TELA de cada tabela (o filtro "Tela" e a coluna); tabela fora daqui = o módulo, com a primeira maiúscula */
export const TELA_DA_TABELA: Readonly<Record<string, string>> = {
  financeiro_lancamentos_v2: 'Lançamentos', financeiro_lancamento_documentos: 'Lançamentos', financeiro_documento_vinculos: 'Lançamentos',
  conciliacao_bancaria_itens: 'Conciliação', extrato_bancario_v2: 'Extrato', financeiro_saldos_bancarios_v2: 'Conciliação',
  financeiro_fornecedores: 'Fornecedores', financeiro_recorrencias: 'Recorrências', financeiro_contas_bancarias: 'Contas bancárias',
  financeiro_plano_contas: 'Plano de contas', lancamentos: 'Rebanho', rebanho_lotes: 'Rebanho', rebanho_lote_cadastros: 'Rebanho',
  pastos: 'Pastos', pasto_grupos: 'Pastos', pasto_condicoes: 'Pastos', pasto_unidade: 'Pastos', fechamento_pastos: 'Fechamento',
  fechamento_pasto_itens: 'Fechamento', chuvas: 'Chuva', fazenda_cadastros: 'Fazendas', fiscal_fazenda_titulares: 'Fazendas',
};
const maiuscula = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
export const telaDe = (tabela: string, modulo: string) => TELA_DA_TABELA[tabela] ?? maiuscula(modulo.replace(/_/g, ' '));
/** as tabelas de uma tela (o filtro "Tela" vira `tabela_origem in (...)` no banco) */
export function tabelasDaTela(tela: string): string[] {
  return Object.entries(TELA_DA_TABELA).filter(([, t]) => t === tela).map(([k]) => k);
}
export const TELAS_DO_FILTRO: readonly string[] = [...new Set(Object.values(TELA_DA_TABELA))].sort((a, b) => a.localeCompare(b, 'pt-BR'));

const objeto = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v)) : {});
const txt = (o: Record<string, unknown>, k: string): string | null => { const v = o[k]; return typeof v === 'string' && v.trim() ? v.trim() : null; };
const num = (o: Record<string, unknown>, k: string): number | null => { const v = o[k]; const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN; return Number.isFinite(n) ? n : null; };
export const moedaDaCentral = (n: number) => Math.abs(n).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dataBr = (iso: string | null) => (iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : null);

/** o LANÇAMENTO em português: Lançamento "Diesel" · Chiesa & Filho Ltda · R$ 813,39 */
function oQueDoLancamento(desc: string | null, favorecidoId: string | null, valor: number | null, ctx: ContextoDaCentral): string {
  const forn = favorecidoId ? ctx.fornecedor(favorecidoId) : undefined;
  return [`Lançamento${desc ? ` "${desc}"` : ''}`, forn ?? null, valor !== null ? moedaDaCentral(valor) : null].filter(Boolean).join(' · ');
}
function oQueDoLancamentoPorId(id: string | null, ctx: ContextoDaCentral): string {
  const l = id ? ctx.lancamento(id) : undefined;
  return l ? oQueDoLancamento(l.descricao, l.favorecidoId, l.valor, ctx) : 'Lançamento';
}
/** o documento em português: "a NF 000.069.728 (PDF)" · "o boleto (PDF)" */
function documentoLegivel(d: Record<string, unknown>): string {
  const esp = (txt(d, 'especie') ?? txt(d, 'tipo') ?? '').toLowerCase();
  const nro = txt(d, 'numero');
  const ext = (txt(d, 'nome') ?? '').match(/\.(pdf|xml|png|jpe?g)$/i)?.[1]?.toUpperCase().replace('JPEG', 'JPG');
  const fmt = ext ? ` (${ext})` : '';
  if (/boleto/.test(esp)) return `o boleto${fmt}`;
  if (/recibo/.test(esp)) return `o recibo${fmt}`;
  if (/guia/.test(esp)) return `a guia${fmt}`;
  if (/comprovante/.test(esp)) return `o comprovante${fmt}`;
  if (/nf|nota|danfe|xml|pdf/.test(esp) || nro) return `a NF${nro ? ` ${nro}` : ''}${fmt}`;
  return `o documento${fmt}`;
}

/** o dicionário do FORNECEDOR (nomes de gente; o resto vai ao técnico) */
const CAMPOS_DO_FORNECEDOR: readonly [string, string][] = [
  ['nome', 'Nome'], ['nome_fantasia', 'Nome fantasia'], ['cpf_cnpj', 'CPF/CNPJ'], ['tipo_recebimento', 'Recebimento'], ['pix_tipo_chave', 'Tipo da chave Pix'],
  ['pix_chave', 'Chave Pix'], ['banco', 'Banco'], ['agencia', 'Agência'], ['conta', 'Conta'], ['email', 'E-mail'], ['telefone', 'Telefone'],
  ['celular', 'Celular'], ['municipio', 'Cidade'], ['uf', 'UF'], ['ativo', 'Situação'],
];
const valorDeGente = (k: string, v: unknown): string => {
  if (v === null || v === undefined || v === '') return '—';
  if (k === 'ativo') return v === true ? 'Ativo' : 'Inativo';
  if (typeof v === 'boolean') return v ? 'Sim' : 'Não';
  return String(v);
};
function camposPorDicionario(dic: readonly [string, string][], a: Record<string, unknown>, d: Record<string, unknown>): CampoDaTrilha[] {
  const out: CampoDaTrilha[] = [];
  for (const [k, rotulo] of dic) {
    if (!(k in d) && !(k in a)) continue;
    const va = valorDeGente(k, a[k]); const vd = valorDeGente(k, d[k]);
    if (va !== vd) out.push({ campo: rotulo, antes: va, depois: vd });
  }
  return out;
}
/** a frase do "O que mudou" a partir dos campos: "Valor 974,63 → 974,62"; mais de 2 campos = "+N" */
export function fraseDosCampos(campos: readonly CampoDaTrilha[]): string {
  const um = (c: CampoDaTrilha) => `${c.campo} ${c.antes} → ${c.depois}`;
  if (campos.length <= 2) return campos.map(um).join(' · ');
  return `${campos.slice(0, 2).map(um).join(' · ')} · +${campos.length - 2}`;
}

/** UMA linha do `audit_log` → o evento da Central; `null` = a gravação sem mudança de gente (não aparece) */
export function eventoDaCentral(r: LinhaDoAuditLog, ctx: ContextoDaCentral): EventoDaCentral | null {
  const a = objeto(r.dados_anteriores); const d = objeto(r.dados_novos);
  const autor = ctx.autor(r.usuario_id);
  const tecnico = [{ rotulo: 'tabela', valor: r.tabela_origem }, { rotulo: 'ação gravada', valor: r.acao }, { rotulo: 'registro', valor: r.registro_id },
    { rotulo: 'antes', valor: r.dados_anteriores }, { rotulo: 'depois', valor: r.dados_novos }];
  const base = { id: r.id, quando: r.created_at, autorId: r.usuario_id, autor, tela: telaDe(r.tabela_origem, r.modulo), tecnico };
  const t = r.tabela_origem;

  if (t === 'financeiro_lancamentos_v2') {
    const ev = eventoDoLancamento({ id: r.id, acao: r.acao, criadoEm: r.created_at, autorId: r.usuario_id, antes: r.dados_anteriores, depois: r.dados_novos }, autor, ctx.catalogos);
    if (!ev) return null;
    const snap = Object.keys(d).length ? d : a;
    const oQue = oQueDoLancamento(txt(snap, 'descricao'), txt(snap, 'favorecido_id'), num(snap, 'valor'), ctx);
    const mudou = ev.acao === 'criou' ? 'Criou'
      : ev.acao === 'cancelou' ? (ev.titulo ? `Cancelado: "${ev.titulo}"` : 'Cancelado')
      : ev.acao === 'desfez' ? 'Desfez o cancelamento' : fraseDosCampos(ev.campos);
    return { ...base, acao: ev.acao, registro: r.registro_id, lancamentoId: r.registro_id, oQue, mudou, campos: ev.campos };
  }
  if (t === 'financeiro_lancamento_documentos') {
    const doc = Object.keys(d).length ? d : a;
    const lanc = txt(doc, 'lancamento_id');
    const nome = documentoLegivel(doc);
    const cancelou = a.cancelado !== true && d.cancelado === true;
    const acao: AcaoDaTrilha = r.acao === 'criou' ? 'criou' : cancelou ? 'cancelou' : 'editou';
    const mudou = acao === 'criou' ? `Anexou ${nome}` : cancelou ? `Tirou ${nome}` : `Atualizou ${nome}`;
    return { ...base, acao, registro: lanc ?? r.registro_id, lancamentoId: lanc, oQue: oQueDoLancamentoPorId(lanc, ctx), mudou,
      campos: [{ campo: 'Documento', antes: acao === 'criou' ? '—' : maiuscula(nome), depois: cancelou ? 'tirado' : `${maiuscula(nome)} · ${acao === 'criou' ? 'anexado' : 'atualizado'}` }] };
  }
  if (t === 'financeiro_documento_vinculos') {
    const lanc = txt(d, 'lancamento_id') ?? txt(a, 'lancamento_id');
    return { ...base, acao: r.acao === 'criou' ? 'criou' : 'editou', registro: lanc ?? r.registro_id, lancamentoId: lanc, oQue: oQueDoLancamentoPorId(lanc, ctx),
      mudou: r.acao === 'criou' ? 'Ligou um documento' : 'Mudou a ligação de um documento', campos: [] };
  }
  if (t === 'conciliacao_bancaria_itens') {
    const p = Object.keys(d).length ? d : a;
    const lanc = txt(p, 'lancamento_id');
    const desfez = !txt(a, 'desfeito_em') && !!txt(d, 'desfeito_em');
    const hist = txt(p, 'snapshot_historico_banco');
    const quando = dataBr(txt(p, 'snapshot_extrato_data'));
    const casou = `o extrato${hist ? ` "${hist}"` : ''}${quando ? ` de ${quando}` : ''}`;
    if (r.acao === 'criou') {
      return { ...base, acao: 'conciliou', registro: lanc ?? r.registro_id, lancamentoId: lanc, oQue: oQueDoLancamentoPorId(lanc, ctx),
        mudou: `Casou com ${casou}`, campos: [{ campo: 'Conciliação', antes: '—', depois: `casado com ${casou}` }] };
    }
    if (!desfez) return null;
    const motivo = txt(d, 'desfeito_motivo');
    return { ...base, acao: 'desfez', registro: lanc ?? r.registro_id, lancamentoId: lanc, oQue: oQueDoLancamentoPorId(lanc, ctx),
      mudou: `Desfez a conciliação${motivo ? ` (motivo: "${motivo}")` : ''}`, campos: [{ campo: 'Conciliação', antes: `casado com ${casou}`, depois: '—' }] };
  }
  if (t === 'financeiro_fornecedores') {
    const nome = txt(d, 'nome') ?? txt(a, 'nome');
    const oQue = `Fornecedor${nome ? ` "${nome}"` : ''}`;
    if (r.acao === 'criou') return { ...base, acao: 'criou', registro: r.registro_id, lancamentoId: null, oQue, mudou: 'Cadastrou', campos: [] };
    const campos = camposPorDicionario(CAMPOS_DO_FORNECEDOR, a, d);
    if (campos.length === 0) return null;
    return { ...base, acao: 'editou', registro: r.registro_id, lancamentoId: null, oQue, mudou: fraseDosCampos(campos), campos };
  }
  if (t === 'extrato_bancario_v2') {
    const p = Object.keys(d).length ? d : a;
    const hist = txt(p, 'descricao'); const quando = dataBr(txt(p, 'data_movimento')); const v = num(p, 'valor');
    const oQue = [`Extrato${hist ? ` "${hist}"` : ''}${quando ? ` de ${quando}` : ''}`, v !== null ? moedaDaCentral(v) : null].filter(Boolean).join(' · ');
    const ignorou = !txt(a, 'ignorado_em') && !!txt(d, 'ignorado_em');
    const cancelou = !txt(a, 'cancelado_em') && !!txt(d, 'cancelado_em');
    if (ignorou) return { ...base, acao: 'editou', registro: r.registro_id, lancamentoId: null, oQue, mudou: `Ignorou${txt(d, 'ignorado_motivo') ? ` (motivo: "${txt(d, 'ignorado_motivo')}")` : ''}`, campos: [] };
    if (cancelou) return { ...base, acao: 'cancelou', registro: r.registro_id, lancamentoId: null, oQue, mudou: motivoLegivel(txt(d, 'cancelado_motivo')) ?? 'Cancelado', campos: [] };
    const sa = txt(a, 'status'); const sd = txt(d, 'status');
    if (sa === sd) return null;
    const campos = [{ campo: 'Situação', antes: maiuscula(sa ?? '—'), depois: maiuscula(sd ?? '—') }];
    return { ...base, acao: 'editou', registro: r.registro_id, lancamentoId: null, oQue, mudou: fraseDosCampos(campos), campos };
  }
  /* as outras telas: o nome do registro e a ação, legíveis; nenhum campo cru na frase (o técnico tem tudo) */
  const p = Object.keys(d).length ? d : a;
  const nome = txt(p, 'nome') ?? txt(p, 'descricao') ?? null;
  const acao: AcaoDaTrilha = r.acao === 'criou' ? 'criou' : r.acao === 'cancelou' || r.acao === 'excluiu' ? 'cancelou' : 'editou';
  const literal = ['criou', 'editou', 'cancelou', 'excluiu'].includes(r.acao) ? maiuscula(r.acao) : maiuscula(r.acao.replace(/_/g, ' '));
  return { ...base, acao, registro: r.registro_id, lancamentoId: null, oQue: nome ? `${base.tela} · "${nome}"` : (r.resumo?.trim() || base.tela), mudou: literal, campos: [] };
}

/** AGRUPAR: o MESMO registro + o MESMO usuário + o MESMO minuto = UMA linha; a ação mais forte no selo; "Criou e anexou a NF … e o boleto" */
export function agruparDaCentral(eventos: readonly EventoDaCentral[]): LinhaDaCentral[] {
  const PESO: Record<AcaoDaTrilha, number> = { cancelou: 5, desfez: 4, conciliou: 3, criou: 2, editou: 1 };
  const ordenados = [...eventos].sort((x, y) => (x.quando < y.quando ? 1 : x.quando > y.quando ? -1 : 0));
  const porChave = new Map<string, LinhaDaCentral & { frases: string[] }>();
  const linhas: (LinhaDaCentral & { frases: string[] })[] = [];
  for (const ev of ordenados) {
    const k = ev.registro ? `${ev.registro}|${ev.autorId ?? ev.autor}|${ev.quando.slice(0, 16)}` : null;
    const ja = k ? porChave.get(k) : undefined;
    if (ja) {
      ja.eventos += 1;
      if (PESO[ev.acao] > PESO[ja.acao]) ja.acao = ev.acao;
      if (!ja.frases.includes(ev.mudou)) ja.frases.push(ev.mudou);
      for (const c of ev.campos) if (!ja.campos.some((x) => x.campo === c.campo && x.depois === c.depois)) ja.campos.push(c);
      ja.tecnico.push(...ev.tecnico);
      if (ja.oQue === 'Lançamento' && ev.oQue !== 'Lançamento') ja.oQue = ev.oQue;
      ja.lancamentoId = ja.lancamentoId ?? ev.lancamentoId;
      continue;
    }
    const { id, ...resto } = ev;
    const nova = { ...resto, chave: id, eventos: 1, campos: [...ev.campos], tecnico: [...ev.tecnico], frases: [ev.mudou] };
    linhas.push(nova);
    if (k) porChave.set(k, nova);
  }
  /* as frases leram do mais novo ao mais antigo: a linha conta na ordem em que aconteceu ("Criou e anexou…") */
  return linhas.map(({ frases, ...l }) => ({ ...l, mudou: juntarFrases([...frases].reverse()) }));
}
/** "Criou" + "Anexou a NF X" + "Anexou o boleto" → "Criou e anexou a NF X e o boleto"; o resto, distintas, por " · " */
export function juntarFrases(frases: readonly string[]): string {
  const anexos = frases.filter((f) => f.startsWith('Anexou ')).map((f) => f.slice('Anexou '.length));
  const outras = frases.filter((f) => !f.startsWith('Anexou ') && f !== 'Ligou um documento');
  const listaAnexos = anexos.length <= 1 ? anexos.join('') : `${anexos.slice(0, -1).join(', ')} e ${anexos[anexos.length - 1]}`;
  if (anexos.length && outras[0] === 'Criou') return [`Criou e anexou ${listaAnexos}`, ...outras.slice(1)].join(' · ');
  if (anexos.length) return [`Anexou ${listaAnexos}`, ...outras].join(' · ');
  return (outras.length ? outras : frases).join(' · ');
}

/** a BUSCA no registro (descrição, fornecedor, NF, valor): o "O quê" e o "O que mudou", sem acento nem maiúscula (P134) */
export const linhaCasaNaBusca = (l: Pick<LinhaDaCentral, 'oQue' | 'mudou' | 'autor'>, termo: string) =>
  !termo.trim() || casaNaBusca(`${l.oQue} ${l.mudou} ${l.autor}`, termo);
