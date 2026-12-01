/**
 * REBANHO-ORGAO-01 (Gabriel 29/11 09:35) — o FLUXO da declaração, sem o "Marcar como declarado":
 *   a declarar → [Registrar evolução] grava esta versão (autor/hora na trilha da RPC de sempre) e abre o PDF
 *   → registrada → [Enviar] ao contador ou direto ao órgão (só registra para quem/quando; o envio é manual)
 *   → enviada → [Importar declaração aprovada] = o Comprovante da Declaração Semestral do e-Saniagro desta campanha: lê os números por
 *     faixa, compara com o registrado e ENCERRA a etapa com o DECLARADO (a próxima etapa parte dele) → declarada ✓.
 * O registro e o envio moram em `editados.fluxo` (a `fn_rebanho_declaracao_gravar` grava com trilha antes/depois); encerrar é a
 * `fn_rebanho_declaracao_declarar` (o banco recusa faixa negativa — 119220). O comprovante de OUTRA campanha (a anterior) segue dando só a
 * data da última declaração (`ultimaDeclaracao.ts`).
 */
import { FAIXAS, type Faixa, type Sexo } from './tipos';

export type DestinoDoEnvio = 'contador' | 'orgao';
/** enviada.para (CONTADOR-CONTATOS-01): para quem foi (nome + e-mail no momento); via 'manual' = pelo programa de e-mail do usuário */
export interface Fluxo { registrada?: { em: string; versao: number };
  enviada?: { em: string; destino: DestinoDoEnvio; para?: { nome: string | null; email: string }[]; via?: 'manual' } }
export type EstadoDoFluxo = 'a_declarar' | 'registrada' | 'enviada' | 'declarada';

const ehObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

export function fluxoDe(editados: unknown): Fluxo {
  if (!ehObj(editados) || !ehObj(editados.fluxo)) return {};
  const f = editados.fluxo;
  const out: Fluxo = {};
  if (ehObj(f.registrada) && typeof f.registrada.em === 'string' && typeof f.registrada.versao === 'number') {
    out.registrada = { em: f.registrada.em, versao: f.registrada.versao };
  }
  if (ehObj(f.enviada) && typeof f.enviada.em === 'string' && (f.enviada.destino === 'contador' || f.enviada.destino === 'orgao')) {
    const para = Array.isArray(f.enviada.para)
      ? f.enviada.para.flatMap((d) => (ehObj(d) && typeof d.email === 'string' ? [{ nome: typeof d.nome === 'string' ? d.nome : null, email: d.email }] : []))
      : [];
    out.enviada = { em: f.enviada.em, destino: f.enviada.destino, ...(para.length ? { para } : {}), ...(f.enviada.via === 'manual' ? { via: 'manual' } : {}) };
  }
  return out;
}

/** Os `editados` com o fluxo (o resto fica como está). */
export function editadosComFluxo(editados: unknown, fluxo: Fluxo): Record<string, unknown> {
  const base: Record<string, unknown> = ehObj(editados) ? { ...editados } : {};
  delete base.fluxo;
  return Object.keys(fluxo).length ? { ...base, fluxo } : base;
}

/** O que não é célula da tabela e tem de atravessar a edição de uma célula (a data da última declaração, o fluxo e os laudos). */
export function comMetaDe(novo: Record<string, unknown>, antigo: unknown): Record<string, unknown> {
  const out = { ...novo };
  if (ehObj(antigo)) for (const k of ['ultima_declaracao', 'fluxo', 'laudos'] as const) if (antigo[k] !== undefined) out[k] = antigo[k];
  return out;
}

/** O estado do fluxo. Editada DEPOIS de registrar = volta a "a declarar" (a versão registrada não é mais a da tela). */
export function estadoDoFluxo(status: 'rascunho' | 'declarada' | null, versao: number | null, fluxo: Fluxo): EstadoDoFluxo {
  if (status === 'declarada') return 'declarada';
  if (!fluxo.registrada || versao === null || fluxo.registrada.versao !== versao) return 'a_declarar';
  return fluxo.enviada ? 'enviada' : 'registrada';
}

export const ROTULO_DO_FLUXO: Record<EstadoDoFluxo, string> = { a_declarar: 'a declarar', registrada: 'registrada', enviada: 'enviada', declarada: 'declarada ✓' };

/* ═══ os LAUDOS (Gabriel 29/11 10:0x: mortes + consumo acima do índice → o laudo do veterinário) ═══ */
export interface Laudo { arquivo: string; nome: string; em: string }
export function laudosDe(editados: unknown): Laudo[] {
  if (!ehObj(editados) || !Array.isArray(editados.laudos)) return [];
  return editados.laudos.flatMap((l) => (ehObj(l) && typeof l.arquivo === 'string' && typeof l.nome === 'string' && typeof l.em === 'string'
    ? [{ arquivo: l.arquivo, nome: l.nome, em: l.em }] : []));
}
export function editadosComLaudos(editados: unknown, laudos: Laudo[]): Record<string, unknown> {
  const base: Record<string, unknown> = ehObj(editados) ? { ...editados } : {};
  delete base.laudos;
  return laudos.length ? { ...base, laudos } : base;
}

/* ═══ o Comprovante da Declaração Semestral (e-Saniagro) — os números por faixa, do BOVINO ═══ */
export interface LinhaDeclarada { anterior: number; nascimentos: number; mortes: number; consumo: number; entrada: number; saida: number; atual: number }
export interface DeclaracaoAprovada { numero: string; data: string; campanha: { mes: number; ano: number } | null; linhas: Record<Sexo, LinhaDeclarada[]> }
export type LeituraDaAprovada = { ok: true; aprovada: DeclaracaoAprovada } | { ok: false; frase: string };

const MESES = ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'];
const FAIXA_DA_LINHA = /^(0 A 12 MESES|13 A 24 MESES|25 A 36 MESES|ACIMA DE 36 MESES)\s*\|/i;

/** Lê o comprovante: o cabeçalho (nº, data do registro, campanha) e as 8 linhas do BOVINO (F: 4, depois M: 4), cada uma conferida
 *  (anterior + nasc. − mortes − consumo + entrada − saída = atual) e o TOTAL impresso. Não fecha = nada (nunca adivinha). */
export function lerDeclaracaoAprovada(linhas: readonly string[]): LeituraDaAprovada {
  if (!linhas.some((l) => /Comprovante da Declara[cç][aã]o Semestral de Rebanhos/i.test(l))) return { ok: false, frase: 'Não é um Comprovante da Declaração Semestral do e-Saniagro.' };
  const cab = linhas.map((l) => /Declara[cç][aã]o:\s*\|\s*(\d{4,})\b.*Data do Registro:\s*\|\s*(\d{2})\/(\d{2})\/(\d{4})/i.exec(l)).find(Boolean);
  if (!cab) return { ok: false, frase: 'Não achei o número e a data do registro no comprovante.' };
  const camp = linhas.map((l) => /Campanha:\s*\|\s*DECLARA[CÇ][AÃ]O DE REBANHO\s+([A-ZÇ]+)\/(\d{4})/i.exec(l)).find(Boolean);
  const mes = camp ? MESES.indexOf(camp[1].toUpperCase()) + 1 : 0;
  const ini = linhas.findIndex((l) => /ESP[EÉ]CIE:\s*\|\s*BOVINO/i.test(l));
  if (ini < 0) return { ok: false, frase: 'O comprovante não tem o bloco de BOVINOS.' };
  const fim = linhas.findIndex((l, i) => i > ini && /ESP[EÉ]CIE:\s*\|/i.test(l));
  const bloco = linhas.slice(ini, fim < 0 ? undefined : fim);
  const nums = (l: string) => l.split('|').slice(1).map((x) => Number(x.trim().replace(/\./g, ''))).filter((n) => Number.isFinite(n));
  const das = bloco.filter((l) => FAIXA_DA_LINHA.test(l.trim())).map((l) => nums(l.trim()));
  if (das.length !== 8 || das.some((n) => n.length !== 7)) return { ok: false, frase: 'As linhas de bovinos do comprovante não estão no formato que eu conheço: nada foi usado.' };
  const linhasDe = (xs: number[][]): LinhaDeclarada[] => xs.map(([anterior, nascimentos, mortes, consumo, entrada, saida, atual]) =>
    ({ anterior, nascimentos, mortes, consumo, entrada, saida, atual }));
  const todas = linhasDe(das);
  if (todas.some((l) => l.anterior + l.nascimentos - l.mortes - l.consumo + l.entrada - l.saida !== l.atual)) {
    return { ok: false, frase: 'Uma linha do comprovante não fecha (anterior + entradas − saídas ≠ atual): nada foi usado.' };
  }
  const total = bloco.map((l) => /^TOTAL\s*\|/i.exec(l.trim()) ? nums(l.trim()) : null).find(Boolean);
  if (total && total.length === 7 && total[6] !== todas.reduce((a, l) => a + l.atual, 0)) {
    return { ok: false, frase: 'A soma das faixas não bate com o TOTAL impresso no comprovante: nada foi usado.' };
  }
  return { ok: true, aprovada: { numero: cab[1], data: `${cab[4]}-${cab[3]}-${cab[2]}`,
    campanha: camp && mes > 0 ? { mes, ano: Number(camp[2]) } : null, linhas: { F: todas.slice(0, 4), M: todas.slice(4, 8) } } };
}

/** O comprovante é DESTA etapa (a campanha = o mês/ano da etapa)? Sem campanha legível = não (nunca encerra por suposição). */
export const ehDaEtapa = (a: DeclaracaoAprovada, etapaFim: string): boolean =>
  !!a.campanha && a.campanha.ano === Number(etapaFim.slice(0, 4)) && a.campanha.mes === Number(etapaFim.slice(5, 7));

/** IAGRO-ENCERRADA-COMPROVANTE (Chat 01/12 08:00): a declaração gravada diz que o comprovante do órgão é de DEPOIS do prazo da etapa? */
export const declaradaForaDoPrazo = (proposta: unknown): boolean => {
  if (!proposta || typeof proposta !== 'object' || !('declarado_no_orgao' in proposta)) return false;
  const d = proposta.declarado_no_orgao;
  return !!d && typeof d === 'object' && 'fora_do_prazo' in d && d.fora_do_prazo === true;
};

/** As faixas em que o declarado no órgão difere do registrado (o Sugerido da tela). */
export function mudancasDoAprovado(registrado: Record<Sexo, ({ faixa: Faixa; proposto: number | null })[]>, a: DeclaracaoAprovada):
  { sexo: Sexo; faixa: Faixa; registrado: number | null; declarado: number }[] {
  return (['F', 'M'] as const).flatMap((s) => FAIXAS.flatMap((k) => {
    const r = registrado[s].find((l) => l.faixa === k)?.proposto ?? null;
    const dec = a.linhas[s][k].atual;
    return r === dec ? [] : [{ sexo: s, faixa: k, registrado: r, declarado: dec }];
  }));
}
