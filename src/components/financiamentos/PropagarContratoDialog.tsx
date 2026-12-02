import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Check, Loader2 } from 'lucide-react';
import { OpcoesDeEscopo, type EscopoDePropagacao } from '@/components/financeiro-v2/OpcoesDeEscopo';
import {
  OPCOES_DO_CONTRATO, ROTULO_DO_CAMPO, fraseDoNomeProprio, lancamentosDoEscopo, type PreviaDaPropagacao,
} from '@/lib/financiamentos/propagarContrato';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { brCentavos } from '@/lib/financiamentos/parcelasLivres';
import type { EscolhaDoValor } from '@/lib/financiamentos/valorDaParcela';

/**
 * ATÉ ONDE A EDIÇÃO DO CONTRATO ALCANÇA AS PARCELAS — PARC-CONTRATO-01 item 2 (Gabriel, 05 e 07/10/2026).
 *
 * As três opções são a MESMA peça da recorrência (`OpcoesDeEscopo`). A diferença de fluxo é de propósito:
 * ⚠ AQUI NADA FOI GRAVADO AINDA. Na recorrência a regra já está salva quando o diálogo abre; no contrato a gravação é UMA
 *   (contrato + lançamentos, na mesma transação) e só acontece no "Salvar". Por isso o botão da esquerda é "Voltar": fecha
 *   sem gravar nada e devolve ao Editar obrigação. Depois de salvo, a volta é editar de novo.
 * ⚠ OS NÚMEROS SÃO OS DO BANCO: a tabela é a prévia de `fn_parcelamento_propagar` (a mesma função que grava). Trocar a opção
 *   só troca qual coluna vale; nada é recalculado aqui.
 * A recusa do banco fica ESCRITA ao lado do botão — nunca em toast.
 */
interface Props {
  descricao: string;
  /** nula = só o VALOR da parcela mudou (PARCELA-LEVAR-ALTERACAO-01 (3)): a tabela dos campos e as opções de escopo não aparecem */
  previa: PreviaDaPropagacao | null;
  /** grava com o escopo escolhido (e, numa parcela com valor mudado, a escolha do valor); devolve a frase da recusa, ou nulo quando gravou */
  aoSalvar: (escopo: EscopoDePropagacao, valor: EscolhaDoValor) => Promise<string | null>;
  aoVoltar: () => void;
  /** PARCELA-LEVAR-ALTERACAO-01 (D2) — aberto do modal do Financeiro numa parcela: "Parcela 2 de 4" e os textos da parcela */
  daParcela?: { numero: number; total: number };
  /** PARCELA-LEVAR-ALTERACAO-01 (3) — o valor da parcela mudou e há outras não pagas: "Só esta parcela" × "Todas as não pagas para R$ Y" */
  valor?: { valorCent: number; totalAntesCent: number; soEstaTotalCent: number; todasTotalCent: number; outrasMudam: number };
}

const TH = 'h-[18px] bg-primary px-1.5 py-0 text-left text-[9.5px] font-semibold text-primary-foreground';
const TD = 'h-[18px] px-1.5 py-0 text-[10px] leading-[17px]';

export function PropagarContratoDialog({ descricao, previa, aoSalvar, aoVoltar, daParcela, valor }: Props) {
  /* na parcela, a 3ª opção é "Só esta parcela" (a parcela grava, as outras e o contrato ficam) */
  const opcoes = daParcela
    ? OPCOES_DO_CONTRATO.map((o) => (o.valor === 'nenhum' ? { ...o, rotulo: 'Só esta parcela', explica: 'as outras e o contrato ficam como estão' } : o))
    : OPCOES_DO_CONTRATO;
  const [escopoEscolhido, setEscopo] = useState<EscopoDePropagacao>('futuros');
  const escopo: EscopoDePropagacao = previa ? escopoEscolhido : 'nenhum';
  /* (3) o padrão é o que o campo diz: o valor DESTA parcela */
  const [escolhaDoValor, setEscolhaDoValor] = useState<EscolhaDoValor>('so-esta');
  const [ocupado, setOcupado] = useState(false);
  const [recusa, setRecusa] = useState<string | null>(null);

  const nomeProprio = previa ? fraseDoNomeProprio(previa, escopo) : null;
  const n = previa ? lancamentosDoEscopo(previa, escopo) : 0;
  const fraseDoValor = valor
    ? (escolhaDoValor === 'todas'
      ? `Valor: ${valor.outrasMudam + 1} parcelas para R$ ${brCentavos(valor.valorCent)} (compra R$ ${brCentavos(valor.todasTotalCent)}).`
      : `Valor: só esta parcela (compra R$ ${brCentavos(valor.soEstaTotalCent)}).`)
    : '';

  const salvar = async () => {
    setOcupado(true); setRecusa(null);
    try {
      const erro = await aoSalvar(escopo, escolhaDoValor);
      if (erro) setRecusa(erro);
    } finally {
      setOcupado(false);
    }
  };

  return (
    <Dialog open onOpenChange={o => { if (!o && !ocupado) aoVoltar(); }}>
      <DialogContent className="w-[94vw] max-w-[620px] gap-0 overflow-hidden p-0" data-testid="propagar-contrato">
        <DialogHeader className="border-b bg-primary/10 px-4 py-2.5 pr-12 text-left">
          <DialogTitle className="text-[12px] font-medium leading-none text-primary">Levar a alteração às parcelas</DialogTitle>
          <DialogDescription className="mt-1 truncate text-[11px] leading-snug" title={descricao}>
            {daParcela ? `Parcela ${daParcela.numero} de ${daParcela.total} · ` : ''}{descricao} · nada foi gravado ainda
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2.5 px-4 py-3">
          {/* PARCELA-LEVAR-ALTERACAO-01 (3) — o VALOR da parcela: a opção explícita de levar a TODAS as não pagas (as pagas nunca mudam) */}
          {valor && (
            <RadioGroup className="gap-1.5 rounded border border-amber-300 bg-amber-50 px-2 py-1.5" value={escolhaDoValor} data-testid="propagar-valor"
              onValueChange={(v) => { if (v === 'so-esta' || v === 'todas') setEscolhaDoValor(v); }}>
              <div className="flex items-start gap-2">
                <RadioGroupItem value="so-esta" id="prop-valor-so-esta" className="mt-0.5" />
                <Label htmlFor="prop-valor-so-esta" className="cursor-pointer font-normal leading-snug">
                  <span className="text-[11px] font-medium">Valor só desta parcela: R$ {brCentavos(valor.valorCent)}</span>
                  <span className="block text-[10px] tabular-nums text-muted-foreground">
                    a compra passa de R$ {brCentavos(valor.totalAntesCent)} para R$ {brCentavos(valor.soEstaTotalCent)}
                  </span>
                </Label>
              </div>
              <div className="flex items-start gap-2">
                <RadioGroupItem value="todas" id="prop-valor-todas" className="mt-0.5" />
                <Label htmlFor="prop-valor-todas" className="cursor-pointer font-normal leading-snug">
                  <span className="text-[11px] font-medium" data-testid="propagar-valor-todas">
                    Mudar o valor de TODAS as não pagas para R$ {brCentavos(valor.valorCent)} (total R$ {brCentavos(valor.todasTotalCent)})
                  </span>
                  <span className="block text-[10px] text-muted-foreground">
                    {valor.outrasMudam === 1 ? 'mais 1 parcela muda' : `mais ${valor.outrasMudam} parcelas mudam`}; as pagas ficam como estão
                  </span>
                </Label>
              </div>
            </RadioGroup>
          )}
          {previa && (<>
          {/* o que muda, em tabela: uma linha por campo; os números são os da prévia do banco */}
          <table className="w-full table-fixed border-collapse" data-testid="propagar-campos">
            <colgroup>
              <col style={{ width: 112 }} /><col /><col style={{ width: 66 }} /><col style={{ width: 54 }} />
            </colgroup>
            <thead>
              <tr>
                <th className={TH}>Campo</th>
                <th className={TH}>De → para</th>
                <th className={`${TH} text-right`}>Não pagas</th>
                <th className={`${TH} text-right`}>Pagas</th>
              </tr>
            </thead>
            <tbody>
              {previa.campos.map(c => {
                const dePara = `${c.de ?? '—'} → ${c.para ?? '—'}`;
                /* a paga só muda em "Futuros e passados", e só nos campos que o banco marca (`nasPagas`): fora disso, apagado com o motivo */
                const pagaVale = escopo === 'todos' && c.nasPagas;
                const naoPagaVale = escopo !== 'nenhum';
                return (
                  <tr key={c.campo} className="border-b" data-testid={`propagar-campo-${c.campo}`}>
                    <td className={`${TD} whitespace-nowrap font-medium`}>{ROTULO_DO_CAMPO[c.campo]}</td>
                    <td className={`${TD} truncate`} title={dePara}>
                      <span className="text-muted-foreground">{c.de ?? '—'}</span> → <span className="font-medium">{c.para ?? '—'}</span>
                    </td>
                    <td className={`${TD} text-right tabular-nums ${naoPagaVale ? 'font-semibold' : 'text-muted-foreground/60'}`}>{c.naoPagas}</td>
                    <td className={`${TD} text-right tabular-nums ${pagaVale ? 'font-semibold' : 'text-muted-foreground/60'}`}
                      title={c.nasPagas ? (escopo === 'todos' ? undefined : 'só em "Futuros e passados"') : 'este campo não muda em parcela paga'}>
                      {c.nasPagas ? c.pagas : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <td className={`${TD} bg-[#E8E6DF] font-bold`} colSpan={2}>Parcelas do contrato</td>
                <td className={`${TD} bg-[#E8E6DF] text-right font-bold tabular-nums`} data-testid="propagar-nao-pagas">{previa.parcelas.naoPagas}</td>
                <td className={`${TD} bg-[#E8E6DF] text-right font-bold tabular-nums`} data-testid="propagar-pagas">{previa.parcelas.pagas}</td>
              </tr>
            </tfoot>
          </table>

          {/* lugar FIXO de 14px: o nome posto à mão não é sobrescrito, e a tela diz quantos são */}
          <p className="h-[14px] truncate text-[10px] leading-[14px] text-amber-700" data-testid="propagar-nome-proprio" title={nomeProprio ?? undefined}>
            {nomeProprio ?? ''}
          </p>

          <OpcoesDeEscopo opcoes={opcoes} valor={escopo} aoMudar={setEscopo} prefixo="prop-contrato" />
          </>)}
        </div>

        <DialogFooter className="items-center gap-2 border-t bg-accent px-4 py-2.5 sm:justify-end">
          <span className={`mr-auto min-w-0 truncate text-[10px] ${recusa ? 'font-medium text-destructive' : 'text-muted-foreground'}`}
            data-testid="propagar-recado" title={recusa ?? (fraseDoValor || undefined)}>
            {recusa ?? (!previa ? fraseDoValor : `${escopo === 'nenhum'
              ? (daParcela ? 'Só esta parcela será gravada.' : 'Só o contrato será gravado.')
              : `${daParcela ? 'Esta parcela + ' : ''}${n === 1 ? '1 lançamento será alterado' : `${n} lançamentos serão alterados`}, junto com o contrato.`}${fraseDoValor ? ` ${fraseDoValor}` : ''}`)}
          </span>
          <Button variant="ghost" size="sm" disabled={ocupado} onClick={aoVoltar} title="Fecha sem gravar nada">Voltar</Button>
          <Button type="button" size="sm" className="gap-1.5" disabled={ocupado} onClick={() => { void salvar(); }}>
            {ocupado ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
