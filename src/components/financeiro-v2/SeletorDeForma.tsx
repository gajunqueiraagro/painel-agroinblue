/**
 * FORMA-PAGAMENTO-PADRAO-01 — o SELETOR ÚNICO da forma de pagamento (lançamento, recorrência, contrato, obrigação, Mesa, Novo da nota…).
 * As opções vêm do catálogo do banco (`useFormasPagamento`), na ordem dele; "Nenhuma" grava vazio (null). A forma GRAVADA com grafia antiga
 * ("Débito", "TED") aparece pelo NOME do catálogo (é o que o gatilho grava ao salvar); a gravada FORA do catálogo entra no topo como "valor
 * atual" (P143: o gatilho nunca fica vazio sobre um dado que existe). Sem catálogo (falhou a leitura), o seletor diz que não conseguiu ler e
 * mantém o valor de hoje — nunca oferece uma lista inventada.
 */
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useFormasPagamento } from '@/hooks/useFormasPagamento';
import { formaDoTexto } from '@/lib/financeiro/catalogoDeFormas';
import { cn } from '@/lib/utils';

/** o valor do item "Nenhuma" (o Radix proíbe `value=""`); quem grava recebe `null` */
const NENHUMA = '__sem_forma__';
export const ROTULO_VALOR_ATUAL_DA_FORMA = 'valor atual';
export const FRASE_FORMAS_SEM_LEITURA = 'Não consegui ler as formas de pagamento';

export function SeletorDeForma({ valor, aoMudar, disabled, className, testid = 'seletor-de-forma', rotuloNenhuma = 'Nenhuma' }: {
  valor: string | null | undefined;
  aoMudar: (forma: string | null) => void;
  disabled?: boolean;
  /** a régua do campo de quem usa (altura/fonte) vai no gatilho */
  className?: string;
  testid?: string;
  rotuloNenhuma?: string;
}) {
  const { formas, carregando, erro } = useFormasPagamento();
  const gravado = (valor ?? '').trim();
  const doCatalogo = formaDoTexto(formas, gravado);
  /* a grafia antiga aparece como o nome do catálogo; fora do catálogo, o próprio texto ("valor atual") */
  const atual = !gravado ? NENHUMA : doCatalogo ? doCatalogo.nome : gravado;
  const foraDoCatalogo = !!gravado && !doCatalogo && !carregando;
  return (
    <Select value={atual} onValueChange={(v) => aoMudar(v === NENHUMA ? null : v)} disabled={disabled || carregando || !!erro}>
      <SelectTrigger className={cn(className)} data-testid={testid} title={erro ? `${FRASE_FORMAS_SEM_LEITURA}: ${erro}` : undefined}>
        <SelectValue placeholder={carregando ? 'Carregando…' : erro ? FRASE_FORMAS_SEM_LEITURA : rotuloNenhuma}>
          {erro ? (gravado || FRASE_FORMAS_SEM_LEITURA) : atual === NENHUMA ? rotuloNenhuma : atual}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NENHUMA}>{rotuloNenhuma}</SelectItem>
        {foraDoCatalogo && (
          <SelectItem value={gravado} data-testid={`${testid}-valor-atual`}>
            {gravado} <span className="text-muted-foreground">· {ROTULO_VALOR_ATUAL_DA_FORMA}</span>
          </SelectItem>
        )}
        {formas.map((f) => (
          <SelectItem key={f.codigo} value={f.nome} data-testid={`${testid}-opcao`}>
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden className="inline-block h-[7px] w-[7px] shrink-0 rounded-full" style={{ background: f.cor }} />
              {f.nome}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
