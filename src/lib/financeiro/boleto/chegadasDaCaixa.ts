/**
 * CAIXA-ATUALIZAR-01 (Gabriel 27/11 16:52) — o que a Caixa de entrada diz sobre a CHEGADA de e-mail, puro:
 *   · "última chegada: dd/mm hh:mm" = o e-mail mais novo que chegou (o arrastado não conta: ninguém o "recebeu");
 *   · "N novo(s) e-mail(s) · agora" = quantos E-MAILS (mensagens, não anexos) apareceram desde a última leitura da lista.
 * A Caixa relê sozinha enquanto está aberta (a cada 30 s, pela pergunta barata "quando chegou o último?") e pelo botão "↻ Atualizar".
 * ⚠ NADA DE GMAIL/IMAP: só o que o endereço da caixa já recebeu (nunca senha nem acesso à caixa de e-mail do cliente).
 */
import type { EntradaDoEmail } from './entradaEmailApi';

const doEmail = (e: EntradaDoEmail) => e.origem !== 'arrastado';

/** O recebimento mais novo ('AAAA-MM-DDThh:mm…'), ou null sem e-mail. */
export function ultimaChegada(entradas: readonly EntradaDoEmail[]): string | null {
  const xs = entradas.filter(doEmail).flatMap((e) => (e.recebidoEm ? [e.recebidoEm] : [])).sort();
  return xs.length ? xs[xs.length - 1] : null;
}

/** CAIXA-VINCULAR-01 (Chat 08:12: "última chegada: —" com 18 itens): o arquivo ARRASTADO mais novo — o que a caixa mostra quando ainda
 *  não chegou e-mail nenhum (a Vera só tem arrastados). */
export function ultimoArrastado(entradas: readonly EntradaDoEmail[]): string | null {
  const xs = entradas.filter((e) => !doEmail(e)).flatMap((e) => (e.recebidoEm ? [e.recebidoEm] : [])).sort();
  return xs.length ? xs[xs.length - 1] : null;
}

/** Quantos e-mails (mensagens distintas) entraram na lista nova que não estavam na anterior (pelas linhas). */
export function novosEmails(antes: ReadonlySet<string>, depois: readonly EntradaDoEmail[]): number {
  return new Set(depois.filter((e) => doEmail(e) && !antes.has(e.id)).map((e) => e.mensagemId)).size;
}

/** 'dd/mm hh:mm' na hora local, ou '—'. */
export function dataHoraCurta(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** O texto do lugar fixo do cabeçalho: o aviso de novo (por 60 s) ou a última chegada. */
/** CAIXA-ATUALIZAR-02 (Gabriel 29/11: "parece não funcionar"): o resultado do "↻ Atualizar" — sempre responde, mesmo sem nada novo. */
export type ResultadoDoAtualizar = { em: number; novos: number } | { erro: string };
export function textoDoAtualizar(r: ResultadoDoAtualizar): string {
  if ('erro' in r) return r.erro;
  const d = new Date(r.em);
  const hhmm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return r.novos > 0 ? `atualizado às ${hhmm} · ${r.novos} ${r.novos === 1 ? 'novo' : 'novos'}` : `atualizado às ${hhmm} · nada novo`;
}

export function textoDaChegada(aviso: { n: number; em: number } | null, agora: number, ultima: string | null, arrastado: string | null = null): string {
  if (aviso && agora - aviso.em < 60_000) return `${aviso.n} ${aviso.n === 1 ? 'novo e-mail' : 'novos e-mails'} · agora`;
  /* sem e-mail: o último arquivo arrastado; sem nada: diz que não chegou e-mail (nunca "—" com a caixa cheia) */
  if (!ultima && arrastado) return `último arrastado: ${dataHoraCurta(arrastado)}`;
  if (!ultima) return 'nenhum e-mail recebido ainda';
  return `última chegada: ${dataHoraCurta(ultima)}`;
}
