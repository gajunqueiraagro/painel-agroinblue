/**
 * OF-TRAZER-DO-BANCO-01 (mock aprovado pelo Gabriel 26/11 06:24, ui-validar/of-trazer-do-banco-ref/mock-aprovado.html) — as regras PURAS do
 * "Trazer do banco": UM botão no lugar do trio Atualizar → Buscar → Conferir. Ele mesmo:
 *  1. pede a atualização ao banco só se a última foi há 1 h ou mais (`precisaAtualizar`, a régua da Pluggy); senão segue com "atualizado às hh:mm";
 *  2. lê relendo o ÚLTIMO dia já importado (a borda; `frasePasso2`);
 *  3. abre a prévia JÁ CONFERIDA — Novas · Já no sistema · Diferentes · o saldo do banco — e só o "Gravar N novas" grava.
 * As funções são as de hoje (um caminho só): a borda `openfinance-extrato` ('situacao', 'atualizar', 'buscar') e a prévia/gravação do
 * `useImportacaoExtrato`. Aqui só se DIZ o que a prévia já sabe; nenhuma regra de repetida nova.
 */
import { round2 } from '@/lib/calculos/numeroBR';
import { ddmmaaaa, diaEHoraEmBrasilia, type ItemDoBanco } from './extratoDoBanco';

/** a régua da Pluggy: um pedido de atualização por hora por conexão (a borda recusa o 2º com 429) */
export const MINUTOS_ENTRE_ATUALIZACOES = 60;

/** Pede a atualização? Sim se o banco nunca foi lido ou se a última leitura tem 1 h ou mais; nunca enquanto ele ainda atualiza. */
export function precisaAtualizar(item: ItemDoBanco | null, agoraMs: number): boolean {
  if (item?.status === 'UPDATING') return false;
  const t = item?.lastUpdatedAt ? new Date(item.lastUpdatedAt).getTime() : NaN;
  if (!Number.isFinite(t)) return true;
  return agoraMs - t >= MINUTOS_ENTRE_ATUALIZACOES * 60_000;
}

/** "06:19" (hoje) · "16/11/2026 17:10" (outro dia) · '' (não se sabe) */
export function horaDaAtualizacao(item: ItemDoBanco | null, hoje: string): string {
  const q = diaEHoraEmBrasilia(item?.lastUpdatedAt ?? null);
  if (!q) return '';
  return q.dia === hoje ? q.hora : `${ddmmaaaa(q.dia)} ${q.hora}`;
}

/** A situação do Open Finance numa linha só: "Open Finance · extrato até 23/11 · banco atualizado 06:19". */
export function textoDaLinhaDoBanco(ultimoDia: string | null, item: ItemDoBanco | null, hoje: string): string {
  const partes = ['Open Finance'];
  partes.push(ultimoDia ? `extrato até ${ddmmaaaa(ultimoDia).slice(0, 5)}` : 'sem extrato no sistema');
  if (item?.status === 'UPDATING') partes.push('banco atualizando…');
  else {
    const h = horaDaAtualizacao(item, hoje);
    if (h) partes.push(`banco atualizado ${h}`);
  }
  return partes.join(' · ');
}

/** O passo 2 do modal: de onde a leitura começou. "Lido de 23/11 a hoje (relê o último dia)" · sem extrato: "Lido de 18/08 a hoje (conta sem extrato no sistema)". */
export function frasePasso2(b: { de: string; ultimoDia: string | null }): string {
  return b.ultimoDia ? `Lido de ${ddmmaaaa(b.de).slice(0, 5)} a hoje (relê o último dia)` : `Lido de ${ddmmaaaa(b.de).slice(0, 5)} a hoje (conta sem extrato no sistema)`;
}

/** O que a prévia sabe de cada movimento (o `MovimentoPreview` do `useImportacaoExtrato`) — só o que esta tela lê. */
export interface MovimentoDaPrevia {
  data: string; valor: number; descricao: string;
  existeNoDB: boolean; jaExistenteChave?: boolean;
  dupClassificacao?: string | null; dupImportar?: boolean;
  dupExistenteDescricao?: string | null; dupOutraData?: string | null;
}

export type SituacaoNaPrevia =
  | { tipo: 'nova'; texto: 'nova · entra'; title: string }
  | { tipo: 'ja'; texto: 'já no sistema · não repete'; title: string }
  | { tipo: 'diferente'; texto: string; title: string };

const repetido = (m: MovimentoDaPrevia) => m.existeNoDB || !!m.jaExistenteChave;

/**
 * O selo da linha, pela MESMA decisão da prévia de hoje (quem entra no "Gravar N" é o `dupImportar !== false` do não repetido):
 *  · já no extrato (hash ou chave) → "já no sistema · não repete";
 *  · parecida com uma linha já no extrato e FORA por padrão (mesmo documento, duplicado?, repetida? — `dupImportar === false`) →
 *    "diferente: no sistema <o nome da linha de lá>" (com a outra data, se for o caso). O motor de repetidas só junta MESMO valor: o
 *    que difere é o nome, o documento ou a data;
 *  · o resto entra → "nova · entra" (a coincidência só de dia e valor, que é rotina, entra — e o `title` diz).
 */
export function situacaoNaPrevia(m: MovimentoDaPrevia): SituacaoNaPrevia {
  if (repetido(m)) return { tipo: 'ja', texto: 'já no sistema · não repete', title: 'Esta linha já está no extrato do sistema; não será repetida.' };
  if (m.dupClassificacao && m.dupImportar === false) {
    const nome = (m.dupExistenteDescricao ?? '').trim() || '—';
    const outra = m.dupOutraData ? ` (${ddmmaaaa(m.dupOutraData)})` : '';
    return {
      tipo: 'diferente', texto: `diferente: no sistema ${nome}${outra}`,
      title: `Parece a linha que já está no extrato: ${nome}${outra}. O mesmo valor; o banco mudou o nome, o documento ou a data. Por segurança não entra.`,
    };
  }
  return {
    tipo: 'nova', texto: 'nova · entra',
    title: m.dupClassificacao ? 'Entra: só o dia e o valor coincidem com uma linha já no extrato (na pecuária isso é rotina).' : 'Entra no extrato ao gravar.',
  };
}

/** Os três cartões: o "Novas" é o mesmo número do "Gravar N" (o `novosParaSalvar` da prévia). */
export function contagemDaPrevia(movs: readonly MovimentoDaPrevia[], novosParaSalvar: number): { novas: number; jaNoSistema: number; diferentes: number } {
  let jaNoSistema = 0; let diferentes = 0;
  for (const m of movs) {
    const s = situacaoNaPrevia(m);
    if (s.tipo === 'ja') jaNoSistema += 1; else if (s.tipo === 'diferente') diferentes += 1;
  }
  return { novas: novosParaSalvar, jaNoSistema, diferentes };
}

/**
 * O saldo do extrato do sistema no fim do dia do banco DEPOIS de gravar: a abertura do mês + as linhas vivas do mês até o dia + as novas
 * que entram até o dia. Sem abertura, sem dia ou o dia em outro mês = nulo ("—", nunca zero).
 */
export function saldoDepoisDeGravar(abertura: number | null, dia: string | null,
  linhasDoSistema: readonly { data: string; valor: number }[], novas: readonly { data: string; valor: number }[]): number | null {
  if (abertura === null || !dia) return null;
  const mes = dia.slice(0, 7);
  const soma = (l: readonly { data: string; valor: number }[]) =>
    l.reduce((s, x) => (x.data.slice(0, 7) === mes && x.data.slice(0, 10) <= dia ? s + x.valor : s), 0);
  return round2(abertura + soma(linhasDoSistema) + soma(novas));
}

/** O que entra no "Gravar N": os não repetidos com a caixa da prévia marcada (o padrão do motor). */
export const entraNaGravacao = (m: MovimentoDaPrevia): boolean => !repetido(m) && m.dupImportar !== false;

/** O botão: "Gravar 12 novas" · "Gravar 1 nova" · 0 = desabilitado com o motivo. */
export const rotuloDoGravar = (n: number): string => `Gravar ${n} ${n === 1 ? 'nova' : 'novas'}`;
export const MOTIVO_NADA_NOVO = 'Nada novo para gravar: tudo o que o banco mandou já está no sistema.';

/** O "Conferir um período com o banco" e os "Bancos conectados" (o menu ⋯): o rótulo e a linha pequena de cada um. */
export const ITEM_CONFERIR = { titulo: 'Conferir um período com o banco', sub: 'compara o que já está gravado com o banco; não grava nada' };
export const ITEM_BANCOS = { titulo: 'Bancos conectados', sub: 'reconectar, escolher contas' };
