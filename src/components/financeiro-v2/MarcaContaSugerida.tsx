/**
 * NF-CARTAO-SUGERE-01 (mock v1 aprovado) — a marca da CONTA SUGERIDA ao lado do rótulo "Conta origem": o chip "sugerido" + um ícone por
 * motivo (o texto no title — nada de frase quebrada no campo) + ⓘ com a tabela do ranking. Só aparece enquanto a conta escolhida É a
 * sugerida: trocar tira a marca. Altura da linha do rótulo (13px): nada se desloca.
 */
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import type { Confere, Sugestao } from '@/lib/financeiro/contaSugerida';

const ICONE: Record<Sugestao['motivos'][number], { i: string; t: string }> = {
  bandeira: { i: '💳', t: 'a bandeira da nota confere com a do cartão' },
  fornecedor: { i: '🏷', t: 'o mesmo fornecedor foi pago nesta conta nos últimos 12 meses' },
  titular: { i: '👤', t: 'o cartão é do titular da nota (destinatário)' },
  'unico-do-titular': { i: '👤', t: 'o único cartão ativo do titular da nota (destinatário)' },
  atividade: { i: '🐂', t: 'a atividade da classificação é comprada mais neste cartão (12 meses)' },
};
const SINAL: Record<Confere, string> = { sim: '✓', nao: '✕', sem: '–' };

export function MarcaContaSugerida({ sugestao, contaId }: { sugestao: Sugestao | null; contaId: string }) {
  if (!sugestao?.contaId || sugestao.contaId !== contaId) return null;
  return (
    <span className="ml-1 inline-flex h-[13px] flex-none items-center gap-0.5 align-middle" data-testid="conta-sugerida">
      <span className="inline-flex h-[13px] items-center rounded-full border border-[#9cb3e6] bg-[#e8eefc] px-1.5 text-[9.5px] leading-none text-[#1a2742]"
        title="sugerido pelo sistema — veja o porquê no ⓘ">{/* NF-CARTAO-SUGERE-02 — o histórico do fornecedor pesou: diz no selo */}
        {sugestao.motivos.includes('fornecedor') ? 'sugerido · histórico' : 'sugerido'}</span>
      {sugestao.motivos.map((m) => (
        <span key={m} className="text-[10px] leading-none" title={ICONE[m].t} data-testid={`conta-sugerida-motivo-${m}`}>{ICONE[m].i}</span>
      ))}
      <Popover>
        <PopoverTrigger asChild>
          <button type="button" className="text-[10px] leading-none text-primary" title="por que esta conta" data-testid="conta-sugerida-porque">ⓘ</button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-[640px] p-2 text-[10px]" data-testid="conta-sugerida-tabela">
          <p className="mb-1 text-[10px] font-semibold">Por que esta conta?</p>
          <table className="w-full table-fixed border-collapse">
            <colgroup><col style={{ width: 200 }} /><col /><col /><col /><col /><col style={{ width: 30 }} /></colgroup>
            <thead><tr className="bg-primary text-primary-foreground">
              {['Conta', '💳 Bandeira', '🏷 Fornecedor 12 m', '👤 Titular', '🐂 Atividade', ''].map((h, i) => (
                <th key={i} className={cn('h-[22px] px-1 text-[9.5px] font-medium', i === 0 ? 'text-left' : 'text-center')}>{h}</th>))}
            </tr></thead>
            <tbody>
              {sugestao.linhas.map((l, i) => (
                <tr key={l.contaId} className={cn('h-[19px] border-b border-border/40', l.contaId === sugestao.contaId && 'bg-[#eef3fb] font-semibold')}>
                  <td className="truncate px-1" title={l.nome}>{l.nome}</td>
                  <td className="truncate px-1 text-center" title={l.bandeira.texto}>{l.bandeira.confere === 'sem' ? SINAL.sem : `${SINAL[l.bandeira.confere]} ${l.bandeira.texto}`}</td>
                  <td className="px-1 text-center tabular-nums">{l.fornecedor.n ? l.fornecedor.n : '–'}</td>
                  <td className="px-1 text-center">{SINAL[l.titular]}</td>
                  <td className="px-1 text-center tabular-nums">{l.atividade.total ? `${l.atividade.n} de ${l.atividade.total}` : '–'}</td>
                  <td className="px-1 text-center">{i + 1}º</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-1 text-[9.5px] leading-snug text-muted-foreground">
            Ordem: bandeira da nota → mesmo fornecedor (12 meses) → titular da nota → atividade da classificação. Você decide: nada grava sem o
            Criar, e trocar a conta tira a marca. A bandeira do cartão vem do cadastro; vazia, do nome do cartão.
          </p>
        </PopoverContent>
      </Popover>
    </span>
  );
}
