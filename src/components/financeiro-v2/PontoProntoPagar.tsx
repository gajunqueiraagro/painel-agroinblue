/**
 * FIN-PRONTO-PAGAR-01 PR B — a célula da coluna Forma (Gabriel 24/11 09:01): o ponto + a sigla da forma (Bol · Pix · DA · TED · Créd ·
 * Déb · Din · Out · —). FIN-PRONTO-PAGAR-02 (mock v2 aprovado 28/11 08:25; NENHUMA largura muda na linha):
 *   · a COR vem do banco (`pronto_cor`): verde · âmbar · vermelho (falta e vence em até 2 dias) · cinza (previsto, nunca verde);
 *   · passar o mouse = a DICA curta no `title` ("vence em 2 dias · falta NF e boleto");
 *   · clicar = o MINIMODAL: o pagamento e o documento (✓/✗ com o detalhe) e os botões de resolver — "Anexar …" abre o lançamento na aba
 *     Documentos, "Cadastrar chave Pix"/"Escolher a forma" na aba Pagamento (o hospedeiro decide como) e "Sem NF…" marca a conta sem nota
 *     (D2c: quem + motivo, nunca automático). O clique NÃO chega à linha.
 * Sem código (não é saída a pagar: já paga, entrada, sem caixa, compra no cartão) não há ponto — o lugar dele fica reservado e a sigla fica
 * no mesmo x.
 */
import { useState, type MouseEvent } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { SemNfDialog } from '@/components/financeiro-v2/SemNfDialog';
import {
  acoesDoPronto, corPeloCodigo, dicaDoPronto, ehPrevisao, ehPronto, itensDoPronto, oQueFalta, prazoDoVencimento, siglaDaForma,
  type CodigoPronto, type CorPronto,
} from '@/lib/financeiro/prontoParaPagar';
import { dataBR } from '@/lib/datas/dataBR';
import { hojeLocal } from '@/lib/datas/hojeLocal';
import { cn } from '@/lib/utils';

export const COR_DO_PONTO: Readonly<Record<CorPronto, string>> = {
  verde: 'bg-[#1F7A4D]', ambar: 'bg-[#E08A00]', vermelho: 'bg-[#D23B2F]', cinza: 'bg-[#9CA3AF]',
};
const parar = (e: MouseEvent) => e.stopPropagation();

/** O título do minimodal: "Pronto para pagar" · "Previsão" · "Falta NF e boleto" (a 1ª letra maiúscula). */
export function tituloDoPronto(c: CodigoPronto): string {
  if (ehPrevisao(c)) return 'Previsão — confirmar o valor';
  if (ehPronto(c)) return 'Pronto para pagar';
  const f = oQueFalta(c);
  return f.charAt(0).toUpperCase() + f.slice(1);
}

export function PontoProntoPagar({ codigo, cor, forma, vencimento, status, semNfMotivo, clienteId, lancamentoId, descricao, onAbrir }: {
  codigo: CodigoPronto | null;
  /** a cor do banco (`pronto_cor`); ausente = a do código (sem vermelho) */
  cor?: CorPronto | null;
  forma: string | null;
  vencimento?: string | null;
  status?: string | null;
  /** o "Sem NF" gravado (o motivo); nulo = não marcado */
  semNfMotivo?: string | null;
  /** para o "Sem NF…" (sem eles o botão não aparece) */
  clienteId?: string | null; lancamentoId?: string | null; descricao?: string | null;
  /** abre o lançamento na aba que resolve */
  onAbrir?: (aba: 'pagamento' | 'documentos') => void;
}) {
  const [aberto, setAberto] = useState(false);
  const [semNf, setSemNf] = useState<null | 'marcar' | 'desfazer'>(null);
  const sigla = siglaDaForma(forma);
  if (!codigo) {
    return (
      <span className="flex items-center gap-1" title={forma ?? 'sem forma de pagamento'} data-testid="forma-sem-ponto">
        <span aria-hidden className="inline-block h-1.5 w-1.5 shrink-0" data-testid="ponto-pronto-vazio" />
        <span className={sigla === '—' ? 'text-muted-foreground' : ''}>{sigla}</span>
      </span>
    );
  }
  const corFinal: CorPronto = cor ?? corPeloCodigo(codigo);
  const hoje = hojeLocal();
  const dica = dicaDoPronto(codigo, corFinal, vencimento, hoje);
  const itens = itensDoPronto(codigo, semNfMotivo);
  const podeSemNf = !!clienteId && !!lancamentoId;
  const acoes = acoesDoPronto(codigo).filter((a) => a.vai !== 'sem_nf' || podeSemNf);
  const prazo = prazoDoVencimento(vencimento, hoje);
  const linhaDoStatus = [status ? status.charAt(0).toUpperCase() + status.slice(1) : null, forma ?? 'sem forma',
    vencimento ? `vence ${dataBR(vencimento)}${prazo ? ` (${prazo.replace(/^vence /, '')})` : ''}` : null].filter(Boolean).join(' · ');
  const ir = (aba: 'pagamento' | 'documentos') => { setAberto(false); onAbrir?.(aba); };
  return (
    <span className="inline-flex" onClick={parar} onDoubleClick={parar} data-testid="ponto-pronto-embrulho">
      <Popover open={aberto} onOpenChange={setAberto}>
        <PopoverTrigger asChild>
          <button type="button" title={dica} aria-label={`${sigla} · ${dica}`} data-testid="ponto-pronto" data-pronto={ehPronto(codigo) ? 'sim' : 'nao'}
            data-cor={corFinal} data-codigo={codigo} className="flex cursor-pointer items-center gap-1">
            <span aria-hidden className={cn('inline-block h-1.5 w-1.5 shrink-0 rounded-full', COR_DO_PONTO[corFinal])} data-testid="ponto-pronto-cor" />
            <span className={sigla === '—' ? 'text-muted-foreground' : ''}>{sigla}</span>
          </button>
        </PopoverTrigger>
        {/* largura FIXA (nada se desloca com o texto); uma tabela de colunas fixas para os itens */}
        <PopoverContent align="end" sideOffset={2} className="w-[400px] p-1.5" data-testid="ponto-pronto-minimodal">
          {/* UMA TABELA (a regra de corte: texto que pode não caber = "…" + o inteiro no `title`, e isso só em tabela) */}
          <table className="table-fixed border-collapse text-[10.5px]" style={{ width: 386 }} data-testid="ponto-pronto-itens">
            <colgroup><col style={{ width: 18 }} /><col style={{ width: 84 }} /><col style={{ width: 284 }} /></colgroup>
            <tbody>
              <tr className="h-5">
                <td className="pl-1"><span aria-hidden className={cn('inline-block h-2 w-2 rounded-full', COR_DO_PONTO[corFinal])} /></td>
                <td colSpan={2} className="truncate whitespace-nowrap text-[11px] font-semibold" title={tituloDoPronto(codigo)} data-testid="ponto-pronto-titulo">{tituloDoPronto(codigo)}</td>
              </tr>
              <tr className="h-4">
                <td colSpan={3} className="truncate whitespace-nowrap pl-1 text-[10px] text-muted-foreground" title={linhaDoStatus} data-testid="ponto-pronto-status">{linhaDoStatus}</td>
              </tr>
                {itens.map((i) => (
                  <tr key={i.rotulo} className="h-[19px]" data-ok={i.ok ? 'sim' : 'nao'}>
                    <td className={cn('pl-1 font-bold', i.ok ? 'text-[#1F7A4D]' : 'text-[#E08A00]')}>{i.ok ? '✓' : '✗'}</td>
                    <td className="whitespace-nowrap">{i.rotulo}</td>
                    <td className={cn('truncate whitespace-nowrap', i.ok ? 'text-muted-foreground' : '')} title={i.detalhe}>{i.detalhe}</td>
                  </tr>
                ))}
            </tbody>
          </table>
          <div className="mt-1 flex h-7 items-center gap-1.5 px-1" data-testid="ponto-pronto-acoes">
            {acoes.map((a) => (
              <Button key={a.rotulo} size="sm" variant={a.vai === 'sem_nf' ? 'outline' : 'default'} className="h-6 px-2 text-[10.5px]"
                data-testid={`ponto-pronto-acao-${a.vai}`}
                onClick={() => { if (a.vai === 'sem_nf') { setAberto(false); setSemNf('marcar'); } else ir(a.vai); }}>{a.rotulo}</Button>
            ))}
            {semNfMotivo && podeSemNf && (
              <Button size="sm" variant="outline" className="h-6 px-2 text-[10.5px]" data-testid="ponto-pronto-desfazer-sem-nf"
                onClick={() => { setAberto(false); setSemNf('desfazer'); }}>Desfazer Sem NF</Button>
            )}
            {acoes.length === 0 && !semNfMotivo && (
              <Button size="sm" variant="outline" className="h-6 px-2 text-[10.5px]" data-testid="ponto-pronto-abrir" onClick={() => ir('pagamento')}>Abrir o lançamento</Button>
            )}
          </div>
        </PopoverContent>
      </Popover>
      {semNf && clienteId && lancamentoId && (
        <SemNfDialog aberto onFechar={() => setSemNf(null)} clienteId={clienteId} lancamentoId={lancamentoId} descricao={descricao ?? ''}
          marcar={semNf === 'marcar'} motivoAtual={semNfMotivo} />
      )}
    </span>
  );
}
