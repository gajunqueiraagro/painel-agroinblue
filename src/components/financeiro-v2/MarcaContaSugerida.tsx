/**
 * NF-CARTAO-SUGERE-01 (mock v1 aprovado) — a marca da CONTA SUGERIDA ao lado do rótulo "Conta origem": o chip "sugerido" + um ícone por
 * motivo (o texto no title — nada de frase quebrada no campo) + ⓘ com a tabela do ranking. Só aparece enquanto a conta escolhida É a
 * sugerida: trocar tira a marca. Altura da linha do rótulo (13px): nada se desloca.
 */
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import type { Confere, Sugestao } from '@/lib/financeiro/contaSugerida';

const ICONE: Record<Sugestao['motivos'][number], { i: string; t: string }> = {
  bandeira: { i: '💳', t: 'a bandeira da nota confere com a do cartão' },
  fazenda: { i: '📍', t: 'o mesmo fornecedor, nesta fazenda (a da inscrição estadual da nota), foi pago nesta conta' },
  fornecedor: { i: '🏷', t: 'o mesmo fornecedor foi pago nesta conta nos últimos 12 meses' },
  titular: { i: '👤', t: 'o cartão é do titular da nota (destinatário)' },
  'unico-do-titular': { i: '👤', t: 'o único cartão ativo do titular da nota (destinatário)' },
  atividade: { i: '🐂', t: 'a atividade da classificação é comprada mais neste cartão (12 meses)' },
};
const SINAL: Record<Confere, string> = { sim: '✓', nao: '✕', sem: '–' };

/* o cabeçalho numa linha, SÓ TEXTO (HOTFIX Gabriel 18:50: ícone no cabeçalho fora; "Forn. 12m" nunca quebra; o nome inteiro no title);
   [rótulo, title, alinhamento — o do dado da coluna]; larguras fixas que somam com a Conta os 520 px do popover (cabe no modal a 1168) */
type Alinha = 'left' | 'center' | 'right';
const CABECALHO: ReadonlyArray<readonly [string, string, Alinha]> = [['Conta', 'a conta do sistema', 'left'],
  ['Bandeira', 'a bandeira da nota × a do cartão', 'left'], ['Forn. 12m', 'compras do mesmo fornecedor neste cartão nos últimos 12 meses', 'right'],
  ['Titular', 'o titular da nota × o do cartão', 'center'], ['Ativid.', 'a atividade da classificação (compras dela neste cartão / total)', 'right'],
  ['Ordem', 'a ordem da sugestão', 'right']];
const LARGURAS: ReadonlyArray<number | null> = [null, 112, 64, 52, 56, 44];
const ALINHA: Record<Alinha, string> = { left: 'text-left', center: 'text-center', right: 'text-right' };
export function MarcaContaSugerida({ sugestao, contaId }: { sugestao: Sugestao | null; contaId: string }) {
  /* HOTFIX 18:50 — o popover nunca sai do MODAL: a borda das colisões é o próprio diálogo (abre para a esquerda/para cima se não couber) */
  const [limite, setLimite] = useState<Element | null>(null);
  if (!sugestao?.contaId || sugestao.contaId !== contaId) return null;
  return (
    <span className="ml-1 inline-flex h-[13px] flex-none items-center gap-0.5 align-middle" data-testid="conta-sugerida">
      <span className="inline-flex h-[13px] items-center rounded-full border border-[#9cb3e6] bg-[#e8eefc] px-1.5 text-[9.5px] leading-none text-[#1a2742]"
        title="sugerido pelo sistema — veja o porquê no ⓘ">{/* NF-CARTAO-SUGERE-02 — o histórico do fornecedor pesou: diz no selo */}
        {/* SUGESTAO-CNPJ-FAZENDA-01 — o porquê curto do degrau que decidiu ("27× nesta fazenda" / "45× com este fornecedor") */}
        {sugestao.porque ? `sugerido · ${sugestao.porque}` : sugestao.motivos.includes('fornecedor') ? 'sugerido · histórico' : 'sugerido'}</span>
      {sugestao.motivos.map((m) => (
        <span key={m} className="text-[10px] leading-none" title={ICONE[m].t} data-testid={`conta-sugerida-motivo-${m}`}>{ICONE[m].i}</span>
      ))}
      <Popover>
        <PopoverTrigger asChild>
          <button type="button" className="text-[10px] leading-none text-primary" title="por que esta conta" data-testid="conta-sugerida-porque"
            ref={(e) => { const d = e?.closest('[role="dialog"]') ?? null; if (d !== limite) setLimite(d); }}>ⓘ</button>
        </PopoverTrigger>
        <PopoverContent align="end" side="bottom" collisionBoundary={limite ?? undefined} collisionPadding={8}
          className="w-[520px] max-w-[calc(100vw-16px)] p-2 text-[10px]" data-testid="conta-sugerida-tabela">
          <p className="mb-1 text-[10px] font-semibold">Por que esta conta?</p>
          {/* Gabriel 02/12 11:13: NENHUM cabeçalho/célula em 2 linhas — rótulo curto (o inteiro no title), larguras FIXAS, a última "Ordem" */}
          <table className="w-full table-fixed border-collapse" data-testid="conta-sugerida-grade">
            <colgroup>{LARGURAS.map((w, i) => <col key={i} style={w ? { width: w } : undefined} />)}</colgroup>
            <thead><tr className="bg-primary text-primary-foreground">
              {CABECALHO.map(([h, t, a]) => (
                <th key={h} title={t} className={cn('h-[22px] overflow-hidden whitespace-nowrap px-1 text-[9.5px] font-medium', ALINHA[a])}>{h}</th>))}
            </tr></thead>
            <tbody>
              {sugestao.linhas.map((l, i) => (
                <tr key={l.contaId} className={cn('h-[24px] border-b border-border/40 text-[10px]', l.contaId === sugestao.contaId && 'bg-[#eef3fb] font-semibold')}>
                  <td className="truncate whitespace-nowrap px-1" title={l.nome}>{l.nome}</td>
                  <td className="truncate whitespace-nowrap px-1 text-left" title={l.bandeira.texto}>{l.bandeira.confere === 'sem' ? SINAL.sem : `${SINAL[l.bandeira.confere]} ${l.bandeira.texto}`}</td>
                  <td className="whitespace-nowrap px-1 text-right tabular-nums">{l.fornecedor.n ? l.fornecedor.n : '–'}</td>
                  <td className="px-1 text-center">{SINAL[l.titular]}</td>
                  <td className="whitespace-nowrap px-1 text-right tabular-nums" title={l.atividade.total ? `${l.atividade.n} de ${l.atividade.total} da classificação` : undefined}>
                    {l.atividade.total ? `${l.atividade.n}/${l.atividade.total}` : '–'}</td>
                  <td className="whitespace-nowrap px-1 text-right tabular-nums">{i + 1}º</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-1 text-[9.5px] leading-snug text-muted-foreground">
            Ordem: bandeira da nota → mesmo fornecedor (12 m) → titular da nota → atividade. Nada grava sem o Criar; trocar a conta tira a marca.
          </p>
        </PopoverContent>
      </Popover>
    </span>
  );
}
