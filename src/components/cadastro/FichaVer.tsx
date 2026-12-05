/**
 * CADASTROS-PADRAO-01 (mock aprovado, Gabriel 15:42 · Chat 15:48) — o modo VER da ficha de cadastro: limpo como ficha de banco.
 *   · seção = título 10 negrito + uma linha fina (sem card, sem caixa de input);
 *   · item = rótulo pequeno cinza (9,5) em cima, valor (10) embaixo, em colunas alinhadas;
 *   · o que FALTA aparece no próprio lugar como "falta" em laranja e, numa linha só, no topo (`LinhaDoQueFalta`);
 *   · campo opcional vazio NÃO é desenhado ("nada de campo vazio desenhado") — some da grade.
 * O modo EDITAR é o formulário de sempre, nas MESMAS abas. Peça comum dos cadastros (Contas e cartões agora; Produtores depois).
 */
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface ItemDaFicha {
  rotulo: string;
  /** texto pronto; vazio/nulo = sem valor */
  valor?: string | null;
  /** obrigatório para alguma coisa: vazio vira "falta" (laranja) em vez de sumir */
  falta?: boolean;
  /** quantas colunas da grade ocupa (padrão 1) */
  span?: 1 | 2 | 3 | 4;
  /** o texto inteiro, quando o valor é longo */
  title?: string;
  testId?: string;
  /** valor numérico: algarismos tabulares */
  numero?: boolean;
  /** data (dd/mm/aaaa): a régua das datas (9px, tabulares) */
  data?: boolean;
  /** conteúdo próprio no lugar do texto (ex.: selos) */
  conteudo?: ReactNode;
}

const SPAN: Record<number, string> = { 1: '', 2: 'col-span-2', 3: 'col-span-3', 4: 'col-span-4' };

/** o que entra na grade: tem valor, ou falta; o opcional vazio some */
export function itensVisiveis(itens: readonly ItemDaFicha[]): ItemDaFicha[] {
  return itens.filter(i => i.conteudo != null || (i.valor ?? '').trim() !== '' || i.falta);
}

export function SecaoDaFicha({ titulo, dica, itens, colunas = 4, testId, children, vazia }: {
  titulo: string; dica?: string; itens?: readonly ItemDaFicha[]; colunas?: 2 | 3 | 4; testId?: string; children?: ReactNode;
  /** a seção que aparece SEMPRE: sem nada a mostrar, esta frase (cinza) no lugar dos campos */
  vazia?: string;
}) {
  const vis = itens ? itensVisiveis(itens) : [];
  /* seção sem nada a mostrar (todo opcional vazio, nada falta) não é desenhada: nada de título sozinho */
  if (itens && vis.length === 0 && !children && !vazia) return null;
  return (
    <section className="border-b border-border/70 pb-1.5 last:border-b-0" data-testid={testId}>
      <h3 className="flex h-[20px] items-center gap-2 text-[10px] font-semibold text-foreground">
        {titulo}{dica && <span className="whitespace-nowrap font-normal text-[9.5px] text-muted-foreground">{dica}</span>}
      </h3>
      {vis.length > 0 && (
        <dl className={cn('grid gap-x-3 gap-y-1', colunas === 4 ? 'grid-cols-4' : colunas === 3 ? 'grid-cols-3' : 'grid-cols-2')}>
          {vis.map(i => <ItemVer key={i.rotulo} item={i} />)}
        </dl>
      )}
      {vis.length === 0 && vazia && <p className="text-[10px] leading-[16px] text-muted-foreground" data-testid={testId ? `${testId}-vazia` : undefined}>{vazia}</p>}
      {children}
    </section>
  );
}

export function ItemVer({ item }: { item: ItemDaFicha }) {
  const vazio = item.conteudo == null && (item.valor ?? '').trim() === '';
  return (
    <div className={cn('min-w-0', SPAN[item.span ?? 1])} data-testid={item.testId}>
      <dt className="whitespace-nowrap text-[9.5px] leading-[14px] text-muted-foreground">{item.rotulo}</dt>
      <dd className={cn('min-h-[16px] break-words leading-[16px]', item.data ? 'text-[9px] tabular-nums' : 'text-[10px]', item.numero && 'tabular-nums',
        vazio && item.falta && 'text-orange-700 dark:text-orange-400')} title={item.title ?? (vazio ? undefined : item.valor ?? undefined)}
        data-falta={vazio && item.falta ? '' : undefined}>
        {item.conteudo ?? (vazio ? (item.falta ? 'falta' : '') : item.valor)}
      </dd>
    </div>
  );
}

/** a linha do topo: "falta: final do cartão · conta que paga a fatura" — uma linha só, laranja; nada falta = não desenha */
export function LinhaDoQueFalta({ faltas, prefixo = 'falta', testId = 'ficha-falta', texto: pronto }: {
  faltas: readonly string[]; prefixo?: string; testId?: string;
  /** a linha já montada por quem sabe agrupar (ex.: "falta para o Open Finance: … · a nota: …" do Produtor); vazia = não desenha */
  texto?: string;
}) {
  if (pronto !== undefined ? !pronto : faltas.length === 0) return null;
  const texto = pronto ?? `${prefixo}: ${faltas.join(' · ')}`;
  return (
    <div className="flex h-[20px] shrink-0 items-center bg-orange-50 px-3 text-[10px] text-orange-800 dark:bg-orange-950/40 dark:text-orange-300" data-testid={testId}>
      <span className="min-w-0 flex-1 whitespace-nowrap" title={texto}>{texto}</span>
    </div>
  );
}
