/**
 * UI-TABELA-ROLA-01 (Gabriel 26/11 07:41) — A TABELA QUE ROLA DENTRO DO PRÓPRIO QUADRO, o padrão da casa para toda lista com rolagem.
 * Nasce do print do Ver o arquivo (Conciliação › conta): o quadro que rolava tinha `py-2`, o cabeçalho preso parava 8px abaixo da borda
 * e as linhas apareciam ACIMA dele. A regra:
 *   · o QUADRO é quem rola, SEM padding, com a altura que sobra (`flex-1 min-h-0`), nunca a do dado; o que vem antes da tabela (frase,
 *     filtros) fica FORA dele — a página/modal não rola por causa da tabela;
 *   · CABEÇALHO preso no topo do quadro (sticky 0, fundo opaco em cada `th`, acima das linhas);
 *   · RODAPÉ preso no pé do quadro (sticky 0, fundo opaco, negrito): "Saldo final" no extrato, "Total" nas listas de valores. D1
 *     (Gabriel 26/11): CINZA, o fundo dos totais (#e9edf3), texto escuro — `FUNDO_DO_RODAPE` é o único lugar dela;
 *   · larguras fixas (`colgroup`, `table-layout: fixed`); texto corta com "…" e o inteiro no `title`; número e data nunca cortam;
 *   · `border-separate` (com `border-collapse` a borda das células não acompanha o `sticky`).
 * O gate (`check:ui-cortes`, `medirCabecalho`): "vão acima do cabeçalho", "linha visível acima do cabeçalho", "cabeçalho transparente",
 * "rodapé de total não fica preso" e "rodapé transparente".
 */
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { TD_REGUA, TD_REGUA_NUM, TD_REGUA_TEXTO, TH_REGUA } from '@/components/ui/regua-tabela';

export type TipoDaColuna = 'texto' | 'numero' | 'data';

export interface ColunaRolaInterna<T> {
  chave: string;
  titulo: string;
  /** px; sem largura = a coluna que fica com o resto (uma só) */
  largura?: number;
  tipo: TipoDaColuna;
  valor: (linha: T) => ReactNode;
  /** o texto inteiro no `title` (coluna de texto) */
  dica?: (linha: T) => string | undefined;
  classe?: (linha: T) => string | undefined;
}

export interface RodapeRolaInterna {
  /** "Saldo final em 25/11/2026", "Total do arquivo", "Total" — ocupa as colunas ANTES da 1ª que tem valor */
  rotulo: string;
  valores: Partial<Record<string, ReactNode>>;
}

/** o fundo do cabeçalho: sem cor própria, o navy da régua (`bg-primary`); com cor (o painel da Conciliação tem o escuro dele), inline */
export const FUNDO_DO_CABECALHO = 'bg-tabela-cab'; /* UI-CLEAN-01 (D1): o azul próprio das tabelas */
/** D1 (Gabriel 26/11) — o rodapé de total é CINZA (o fundo dos totais), texto escuro, qualquer que seja o cabeçalho. */
export const FUNDO_DO_RODAPE = '#e9edf3';
const pintura = (cor: string | undefined) => (cor ? { classe: '', style: { background: cor } } : { classe: FUNDO_DO_CABECALHO, style: undefined });

const alinhamento = (t: TipoDaColuna) => (t === 'numero' ? 'text-right' : 'text-left');
const celulaDo = (t: TipoDaColuna) => (t === 'texto' ? TD_REGUA_TEXTO : t === 'numero' ? TD_REGUA_NUM : cn(TD_REGUA, 'whitespace-nowrap'));

export function TabelaRolaInterna<T>({ colunas, linhas, chaveDaLinha, rodape, vazio = 'Nada para mostrar.', fundo, testid, className }: {
  colunas: readonly ColunaRolaInterna<T>[];
  linhas: readonly T[];
  chaveDaLinha: (linha: T) => string;
  rodape?: RodapeRolaInterna;
  vazio?: string;
  fundo?: string;
  testid: string;
  className?: string;
}) {
  const primeiraComValor = rodape ? colunas.findIndex((c) => c.chave in rodape.valores) : -1;
  const vaoDoRotulo = primeiraComValor < 0 ? colunas.length : Math.max(1, primeiraComValor);
  const cab = pintura(fundo);
  const pe = { background: FUNDO_DO_RODAPE };
  return (
    <div className={cn('min-h-0 flex-1 overflow-auto', className)} data-tabela-rola-interna="" data-testid={`${testid}-quadro`}>
      <table className="w-full table-fixed border-separate border-spacing-0 tabular-nums" data-testid={testid}>
        <colgroup>{colunas.map((c) => <col key={c.chave} style={c.largura ? { width: c.largura } : undefined} />)}</colgroup>
        <thead className="sticky top-0 z-[2]">
          <tr>{colunas.map((c) => <th key={c.chave} className={cn(TH_REGUA, alinhamento(c.tipo), cab.classe)} style={cab.style}>{c.titulo}</th>)}</tr>
        </thead>
        <tbody>
          {linhas.length === 0
            ? <tr><td colSpan={colunas.length} className={cn(TD_REGUA, 'text-muted-foreground')}>{vazio}</td></tr>
            : linhas.map((l) => (
              <tr key={chaveDaLinha(l)}>
                {colunas.map((c) => (
                  <td key={c.chave} className={cn(celulaDo(c.tipo), 'border-b border-border', c.classe?.(l))} title={c.tipo === 'texto' ? c.dica?.(l) : undefined}>
                    {c.valor(l)}
                  </td>
                ))}
              </tr>
            ))}
        </tbody>
        {rodape && (
          <tfoot className="sticky bottom-0 z-[2]" data-testid={`${testid}-rodape`}>
            <tr className="text-foreground">
              <td colSpan={vaoDoRotulo} className={cn(TD_REGUA_TEXTO, 'h-[22px] font-semibold')} style={pe} title={rodape.rotulo}
                data-testid={`${testid}-rodape-rotulo`}>{rodape.rotulo}</td>
              {colunas.slice(vaoDoRotulo).map((c) => (
                <td key={c.chave} className={cn(celulaDo(c.tipo), 'h-[22px] font-semibold')} style={pe}
                  data-testid={`${testid}-rodape-${c.chave}`}>{rodape.valores[c.chave] ?? ''}</td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}
