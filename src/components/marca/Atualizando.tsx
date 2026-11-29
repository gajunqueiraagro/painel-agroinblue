/**
 * UI-ATUALIZANDO-01 (Gabriel 27/11, mock aprovado `ui-validar/ui-atualizando-01.html`) — A TELA JÁ ABERTA NUNCA VIRA TELA BRANCA.
 * Antes: o `reloadClientes` (Clientes) e o `reloadFazendas` (Fazendas, código da fazenda) punham o `loading` dos contextos em true e o
 * `AppRouter` trocava o sistema INTEIRO pela abertura — a tela sumia (e perdia o estado dela) só para reler a lista.
 * Agora (`estadoDaAbertura`):
 *   · ABRINDO = a abertura de hoje (`CarregandoAgroinblue`): primeira carga, ou a troca de cliente (a fazenda ativa zera de propósito —
 *     a tela remonta para não cruzar dado de um cliente com o outro);
 *   · ATUALIZANDO = já abriu e há fazenda ativa: a tela FICA, com o véu claro 50% + blur 1,5px (D2) só sobre a área da tela — o menu e a
 *     trilha ficam nítidos — e a MESMA peça (`PecaDoCarregando`) no centro, "Atualizando…". Nada se desloca: o véu é camada por cima.
 */
import { createContext, useContext, useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { PecaDoCarregando } from '@/components/marca/LogoAgroinblue';
import { arquivoDoCarregando, type FundoDoLogo } from '@/lib/marca/marca';

export type EstadoDaAbertura = 'abrindo' | 'atualizando' | 'pronta';

export function estadoDaAbertura({ carregando, jaAbriu, temFazenda }: { carregando: boolean; jaAbriu: boolean; temFazenda: boolean }): EstadoDaAbertura {
  if (!carregando) return 'pronta';
  return jaAbriu && temFazenda ? 'atualizando' : 'abrindo';
}

/** O `AppRouter` diz; a moldura do sistema (`V2Index`) desenha o véu sobre a área da tela. */
export const AtualizandoContext = createContext(false);
export const useAtualizando = () => useContext(AtualizandoContext);

export const FRASE_ATUALIZANDO = 'Atualizando…';

export function VeuAtualizando({ ativo }: { ativo: boolean }) {
  return <VeuDoCarregando ativo={ativo} frase={FRASE_ATUALIZANDO} testid="veu-atualizando" atrasoMs={0} />;
}

/* UI-ATUALIZANDO-01 fatia 1 (Gabriel 29/11 08:35) — O "Carregando…" EM TEXTO SAIU DA ÁREA QUE CARREGA: no lugar, o MESMO véu e a MESMA peça
   da casca, só sobre a área (tabela, grade, corpo). O véu é CAMADA (absoluto) sobre o pai `relative` — não ocupa lugar, então nada se
   desloca entre carregando → carregado; por cima do conteúdo velho, se houver. Aparece depois de `atrasoMs` (150 ms): a releitura rápida
   (~100 ms da página) não pisca. */
export const FRASE_CARREGANDO = 'Carregando…';

export function VeuDoCarregando({ ativo, frase = FRASE_CARREGANDO, testid = 'veu-carregando', atrasoMs = 150, className }: {
  ativo: boolean; frase?: string; testid?: string; atrasoMs?: number;
  /** o recorte da área quando o pai é maior que ela (p.ex. `bottom-[23px]` para deixar a barra da página de fora) */
  className?: string;
}) {
  const [visivel, setVisivel] = useState(ativo && atrasoMs <= 0);
  useEffect(() => {
    if (!ativo) { setVisivel(false); return; }
    if (atrasoMs <= 0) { setVisivel(true); return; }
    const t = setTimeout(() => setVisivel(true), atrasoMs);
    return () => clearTimeout(t);
  }, [ativo, atrasoMs]);
  if (!ativo || !visivel) return null;
  return (
    <div className={cn('absolute inset-0 z-[5] flex items-center justify-center bg-background/50 backdrop-blur-[1.5px]', className)}
      data-testid={testid} role="status" aria-live="polite" aria-busy="true">
      <div className="rounded-lg border border-border bg-card px-[22px] py-3.5 shadow-[0_4px_18px_rgba(15,23,42,0.10)]">
        <PecaDoCarregando frase={frase} />
      </div>
    </div>
  );
}

/** A peça PEQUENA (o mesmo desenho animado, 14px) no lugar de um valor que ainda vem — num card ou numa barra. "—" é dado AUSENTE (sentinela
 *  do CLAUDE.md); carregando NÃO é ausente. Cabe na linha de 15px do card; a frase fica para o leitor de tela. */
export function CarregandoMini({ fundo = 'claro', testid = 'carregando-mini' }: { fundo?: FundoDoLogo; testid?: string }) {
  return (
    <span className="inline-flex h-[14px] items-center align-middle" role="status" aria-busy="true" data-testid={testid}>
      <img src={arquivoDoCarregando(fundo)} alt="" aria-hidden style={{ width: 14, height: 14 }} />
      <span className="sr-only">{FRASE_CARREGANDO}</span>
    </span>
  );
}
