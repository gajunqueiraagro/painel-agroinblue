/**
 * NOTA-ETAPA1-CANDIDATOS-01 (Gabriel 02/12 12:48, NJ › NF 86.106 Inpasa 49.830,60, mock aprovado 13:34): "mostra 2 sugestões e só UMA opção
 * de vincular — vai vincular a qual?". A duplicata da nota casada com um lançamento (o casamento de sempre, `casarJaLancados`: menor
 * diferença de valor e depois de dias) e outro(s) lançamento(s) "só no sistema" com o MESMO valor (até 5 centavos) = um GRUPO de escolha:
 * um rádio por linha, só UM recebe a nota; o casado vem escolhido (a duplicata pré-escolhe). PURO: a tela só desenha e grava a escolha
 * nas ações de sempre (vincular / deixar).
 */
import type { LinhaSistemaNota } from './jaLancada';
import { reais } from './formatos';

export interface GrupoDeEscolha {
  /** a linha da duplicata (a chave da tabela) */
  chave: string;
  /** os lançamentos que podem receber esta duplicata: o casado primeiro, depois os de mesmo valor */
  ids: string[];
}

const TOLERANCIA_CENT = 5;

export function gruposDeEscolha(linhas: readonly LinhaSistemaNota[]): GrupoDeEscolha[] {
  const usados = new Set<string>();
  const grupos: GrupoDeEscolha[] = [];
  for (const x of linhas) {
    if (!x.sistema || x.notaValorCent === null || !x.notaVencimento || x.situacao === 'so_no_sistema') continue;
    const valor = x.notaValorCent;
    const outros = linhas.filter((y) => y.situacao === 'so_no_sistema' && !!y.sistema && !usados.has(y.sistema.id)
      && Math.abs(y.sistema.valorCent - valor) <= TOLERANCIA_CENT).flatMap((y) => (y.sistema ? [y.sistema.id] : []));
    if (!outros.length) continue;
    for (const id of outros) usados.add(id);
    grupos.push({ chave: x.chave, ids: [x.sistema.id, ...outros] });
  }
  return grupos;
}

const dataBr = (iso: string | null) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '—');

/** A frase do rodapé que diz QUAL: "vincula a NF 86.106 ao lançamento de 02/04/2026 · 49.830,60 · o de 28/05/2026 fica como está". */
export function fraseDaEscolha(grupo: GrupoDeEscolha, escolhido: string | null, linhas: readonly LinhaSistemaNota[], nf: string): string {
  const doId = (id: string) => linhas.find((x) => x.sistema?.id === id)?.sistema ?? null;
  const data = (id: string) => { const l = doId(id); return dataBr(l ? l.pagamento ?? l.vencimento ?? l.competencia : null); };
  const ficam = grupo.ids.filter((id) => id !== escolhido).map(data);
  const resto = ficam.length ? ` · ${ficam.length === 1 ? `o de ${ficam[0]} fica` : `os de ${ficam.join(', ')} ficam`} como está` : '';
  if (!escolhido) return `nenhum dos ${grupo.ids.length} recebe a NF ${nf}`;
  const l = doId(escolhido);
  return `vincula a NF ${nf} ao lançamento de ${data(escolhido)} · ${l ? reais(l.valorCent) : '—'}${resto}`;
}
