/**
 * PAGAR-O-QUE-FALTA-01 D2/D5 (mock v1 aprovado 05/12; D5 ajustado: sem a contagem de NF) — o seletor "Falta para pagar" ao lado do
 * "Pagamento": boleto · NF/recibo/guia · chave Pix · dados bancários · forma. O FILTRO é do banco (lote 113900, o mesmo `pronto_pagar` da
 * página); as contagens vêm do resumo (`faltas`), do recorte SEM o filtro de pagamento (não encolhem ao escolher). A NF não tem contagem
 * (custaria +580 ms em toda carga): "ver" — escolher a opção liga o filtro e o total aparece na lista.
 */
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ROTULO_DO_FILTRO_PRONTO, type FiltroPronto, type ResumoPronto } from '@/lib/financeiro/prontoParaPagar';
import { cn } from '@/lib/utils';

type FaltaDoSeletor = Exclude<FiltroPronto, 'todos' | 'prontos' | 'faltando'>;
export const FALTAS_DO_SELETOR: readonly FaltaDoSeletor[] = ['falta_boleto', 'falta_documento', 'falta_chave', 'falta_dados', 'falta_forma'];
const ehFaltaDoSeletor = (v: string): v is FaltaDoSeletor => FALTAS_DO_SELETOR.some((f) => f === v);
/** O "Pagamento" (Todos · Prontos · Faltando) mostra "Faltando" quando a escolha é uma falta específica. */
export const valorDoSegmentado = (f: FiltroPronto): 'todos' | 'prontos' | 'faltando' => (f === 'todos' || f === 'prontos' ? f : 'faltando');

/** A contagem de cada opção ("193"); a NF = "ver"; sem resumo = "—" (nunca zero inventado). */
export function contagemDaFalta(f: FaltaDoSeletor, r: ResumoPronto | null): string {
  if (f === 'falta_documento') return 'ver';
  const fl = r?.faltas;
  if (!fl) return '—';
  const n = { falta_boleto: fl.boleto, falta_chave: fl.chave, falta_dados: fl.dados, falta_forma: fl.forma }[f];
  return n.toLocaleString('pt-BR');
}

export function FaltaParaPagarSelect({ valor, onEscolher, resumo }: {
  valor: FiltroPronto; onEscolher: (f: FiltroPronto) => void; resumo: ResumoPronto | null;
}) {
  const escolhida = ehFaltaDoSeletor(valor) ? valor : 'nenhuma';
  return (
    <Select value={escolhida} onValueChange={(v) => onEscolher(ehFaltaDoSeletor(v) ? v : (valor === 'todos' || valor === 'prontos' ? valor : 'faltando'))}>
      <SelectTrigger className={cn('h-[20px] w-[150px] flex-none gap-1 px-1.5 text-[10px]', escolhida !== 'nenhuma' && 'border-primary bg-[#eef3fb] font-semibold text-primary')}
        data-testid="filtro-falta-para-pagar" title="Falta para pagar: o que falta, pela forma de pagamento e pelo documento que a conta pede">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="nenhuma" className="text-[10px]">Falta para pagar: todas</SelectItem>
        {FALTAS_DO_SELETOR.map((f) => (
          <SelectItem key={f} value={f} className="text-[10px]" data-testid={`filtro-falta-${f}`}>
            {ROTULO_DO_FILTRO_PRONTO[f]} <span className="tabular-nums text-muted-foreground">· {contagemDaFalta(f, resumo)}</span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
