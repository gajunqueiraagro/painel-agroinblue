/**
 * VISAO-GERAL-PERFIS-01 adendo MULTIATIVIDADE (Gabriel 03/12 10:08; regra UI-MULTIATIVIDADE 28/11) — os CARTÕES DO TOPO seguem as ATIVIDADES
 * do cliente (as de `atividadesDaVisao.ts`, a fonte do Code 6), nunca fixos em pecuária:
 *   Área produtiva (sempre) · um cartão POR ATIVIDADE (Pecuária: Rebanho cab, a lotação no detalhe ou em cartão próprio; Lavoura: área plantada
 *   na safra + o colhido; Silvicultura: área de floresta) · Caixa no fim do mês · Resultado do ano (sempre).
 *   ⚠ 5 LUGARES: com menos de 5, o lugar vago é do PRÓXIMO indicador — a Lotação em cartão próprio (com pecuária) e, depois, "A pagar em
 *   30 dias" (o leitor do P1); nunca buraco. Com 3 atividades (NJ) são 6 cartões, do mesmo tamanho (declarado no relatório).
 */
import { useMemo } from 'react';
import { useSafrasLavoura, useTalhoesDaSafra } from '@/hooks/useAreaPlantada';
import { useEstoqueGraosResumo } from '@/hooks/useEstoqueGraos';
import { safraDoMes } from './agriculturaDaVisao';
import type { CartaoVG } from './CartoesDoTopo';
import type { GrupoAtividade } from './atividadesDaVisao';

export interface CartoesBase { area: CartaoVG; rebanho: CartaoVG; uaha: CartaoVG; caixa: CartaoVG; resultado: CartaoVG }
export interface CartoesExtra { lavoura: CartaoVG; silvicultura: CartaoVG; proximos30: CartaoVG }

/** A faixa de cima pelas atividades do cliente. PURA. */
export function cartoesDaFaixa(base: CartoesBase, extra: CartoesExtra, grupos: readonly GrupoAtividade[]): CartaoVG[] {
  const pec = grupos.includes('pecuaria');
  const porAtividade: CartaoVG[] = [];
  if (pec) porAtividade.push(base.rebanho);
  if (grupos.includes('agricultura')) porAtividade.push(extra.lavoura);
  if (grupos.includes('silvicultura')) porAtividade.push(extra.silvicultura);
  let lista = [base.area, ...porAtividade, base.caixa, base.resultado];
  /* o lugar vago: primeiro a Lotação em cartão próprio (logo depois do Rebanho), depois o "A pagar em 30 dias" (antes do Caixa) */
  if (lista.length < 5 && pec) lista.splice(lista.indexOf(base.rebanho) + 1, 0, base.uaha);
  else if (pec) lista[lista.indexOf(base.rebanho)] = { ...base.rebanho, detalhe: base.uaha.valor != null ? `lotação ${base.uaha.valor} ${base.uaha.unidade ?? ''}`.trim() : base.rebanho.detalhe };
  if (lista.length < 5) lista.splice(lista.indexOf(base.caixa), 0, extra.proximos30);
  /* sem pecuária, o Resultado não é "· pecuária": é o do ano (o da lavoura por safra ainda não chega aqui) */
  if (!pec) lista = lista.map((c) => (c === base.resultado ? { ...c, titulo: 'Resultado do ano', porque: null } : c));
  return lista;
}

/** A Lavoura do cartão: a área plantada da safra do mês (talhões) e o colhido por cultura (estoque de grãos) — as MESMAS fontes do bloco
 *  Agricultura (`BlocosPorAtividade`), que o react-query compartilha (nenhuma consulta nova). */
export function useLavouraDoCartao(clienteId: string | null, anoMes: string, ligado: boolean) {
  const { safras } = useSafrasLavoura(ligado ? clienteId : null);
  const safra = useMemo(() => safraDoMes(safras, anoMes), [safras, anoMes]);
  const { talhoes } = useTalhoesDaSafra(ligado ? clienteId : null, safra?.id ?? null);
  const { culturas } = useEstoqueGraosResumo(ligado ? clienteId : null, safra?.id ?? null, ligado);
  return {
    safra: safra ? (safra.codigo ?? safra.nome) : null,
    areaPlantada: talhoes.length ? talhoes.reduce((s, t) => s + t.area_plantada_ha, 0) : null,
    colhido: culturas.filter((c) => c.colhido > 0).map((c) => ({ cultura: c.cultura, v: c.colhido })),
  };
}
