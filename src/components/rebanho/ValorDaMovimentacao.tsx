/**
 * CONSUMO-VALOR-KG-ARROBA-01 (mock ui-validar/consumo-valor-kg-arroba-01-aprovado.html, Gabriel 30/11 16:31) — o VALOR DA MOVIMENTAÇÃO, um
 * componente só (D4: Consumo/Doação e Morte). O operador escolhe a forma (por cabeça · por kg · por @ · total), digita, e vê as 4 formas e o
 * TOTAL — que é o que sobe (`onTotal`). @ viva = kg ÷ 30 (`KG_POR_ARROBA`). A regra das contas mora em `lib/rebanho/valorDaMovimentacao.ts`.
 *
 * - `padraoKg`: o preço de estoque do mês (R$/kg). Entra sozinho ENQUANTO o operador não digitou (como no Consumo de antes).
 * - `sugestao`: quando NÃO há padrão (D2) — mostra R$/kg, o total e a FONTE, e só entra com "Usar".
 * - `chaveDoPadrao`: trocar (ex.: a categoria) devolve o padrão — o valor antigo era de outra categoria.
 * ⚠ ESTADO LOCAL de propósito (o Dialog desmonta ao fechar). ⚠ NULL, nunca zero: sem conta, o total sobe `null`.
 * Régua compacta (D1 de 30/11 07:12): texto 10, controle 22, linha 20.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmentado } from '@/components/ui/segmentado';
import { CampoMoeda, brl } from '@/components/ui/campo-moeda';
import {
  BASES_DO_VALOR, formasDoTotal, fraseDaFonte, totalDoValor, trocarDeBase,
  type BaseDoValor, type SugestaoDePreco,
} from '@/lib/rebanho/valorDaMovimentacao';

export interface ValorDaMovimentacaoProps {
  qtd: number;
  pesoKgCab: number;
  onTotal: (total: number | null) => void;
  /** total já gravado (edição): abre na base "total" com ele */
  totalInicial?: number | null;
  padraoKg?: number | null;
  /** de onde veio o padrão, dito embaixo ("valor do rebanho de out/2026") */
  fontePadrao?: string | null;
  sugestao?: SugestaoDePreco | null;
  chaveDoPadrao?: string;
  /** a frase do aviso quando não há padrão ("Sem preço de estoque para Vacas em 11/2026.") */
  avisoSemPadrao?: string | null;
  notas?: ReactNode;
  testid?: string;
}

const num = (v: number | null, casas = 2) => (v == null ? '—' : v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }));

export function ValorDaMovimentacao({
  qtd, pesoKgCab, onTotal, totalInicial = null, padraoKg = null, fontePadrao = null, sugestao = null, chaveDoPadrao,
  avisoSemPadrao = null, notas, testid = 'valor-mov',
}: ValorDaMovimentacaoProps) {
  const [base, setBase] = useState<BaseDoValor>(totalInicial != null ? 'total' : 'cab');
  const [digitado, setDigitado] = useState<number | null>(totalInicial);
  const tocado = useRef(totalInicial != null);

  /* trocar a categoria (ou o que o chamador disser) devolve o padrão */
  useEffect(() => { if (totalInicial == null) tocado.current = false; }, [chaveDoPadrao, totalInicial]);
  /* o padrão entra enquanto ninguém digitou — na base por kg, que é como o preço de estoque vem */
  useEffect(() => {
    if (tocado.current || padraoKg == null) return;
    setBase('kg'); setDigitado(padraoKg);
  }, [padraoKg, chaveDoPadrao]);

  const total = totalDoValor(base, digitado, qtd, pesoKgCab);
  useEffect(() => { onTotal(total); }, [total, onTotal]);
  const f = formasDoTotal(total, qtd, pesoKgCab);
  const unidade = BASES_DO_VALOR.find((b) => b.valor === base)?.unidade ?? 'R$';

  const escolherBase = (b: BaseDoValor) => {
    if (b === base) return;
    setDigitado((d) => trocarDeBase(base, b, d, qtd, pesoKgCab) ?? (b === 'total' ? total : null));
    setBase(b);
  };
  const usarSugestao = () => {
    if (!sugestao) return;
    tocado.current = true; setBase('kg'); setDigitado(sugestao.precoKg);
  };
  const totalSugerido = sugestao ? totalDoValor('kg', sugestao.precoKg, qtd, pesoKgCab) : null;
  const pesoTotal = qtd > 0 && pesoKgCab > 0 ? qtd * pesoKgCab : null;

  const linha = (b: BaseDoValor, rotulo: ReactNode, valor: number | null) => (
    <tr className={base === b ? 'font-semibold text-primary' : undefined} data-forma={b}>
      <td className="h-[20px] truncate px-1">{rotulo}{base === b ? <span className="font-normal text-muted-foreground"> (digitado)</span> : null}</td>
      <td className="h-[20px] whitespace-nowrap px-1 text-right tabular-nums">{valor == null ? '—' : brl(valor)}</td>
    </tr>
  );

  return (
    <div className="flex flex-col gap-1.5 text-[10px]" data-testid={testid}>
      <Segmentado altura={22} fonte={10} valor={base} onEscolher={escolherBase}
        opcoes={BASES_DO_VALOR.map((b) => ({ valor: b.valor, rotulo: b.rotulo }))} />
      <div className="flex items-center gap-1.5">
        <span className="w-[52px] flex-none text-muted-foreground">{unidade}</span>
        {/* ⚠ DIGITAR MARCA COMO TOCADO: a partir daí o padrão não volta por cima do número do operador */}
        <CampoMoeda valor={digitado} onChange={(v) => { tocado.current = true; setDigitado(v); }}
          className="h-[22px] min-w-0 flex-1 px-1.5 text-right text-[10px] tabular-nums" />
      </div>
      {padraoKg == null && avisoSemPadrao && (
        <p className="rounded border border-amber-400 bg-amber-50 px-1.5 py-1 leading-tight text-amber-800" data-testid={`${testid}-aviso`}>{avisoSemPadrao}</p>
      )}
      {padraoKg == null && sugestao && (
        <div className="grid grid-cols-[1fr_auto] items-center gap-x-2 gap-y-0.5 rounded border border-dashed border-amber-500 px-1.5 py-1" data-testid={`${testid}-sugestao`}>
          <span className="tabular-nums"><b>Sugestão:</b> {brl(sugestao.precoKg)}/kg → <b>{totalSugerido == null ? '—' : brl(totalSugerido)}</b></span>
          <button type="button" onClick={usarSugestao} data-testid={`${testid}-usar`}
            className="h-[22px] rounded border border-primary px-2 font-semibold text-primary hover:bg-primary/5">Usar</button>
          <span className="col-span-2 leading-tight text-muted-foreground">Fonte: {fraseDaFonte(sugestao.fonte)}.</span>
        </div>
      )}
      <table className="w-full table-fixed border-collapse">
        <colgroup><col /><col style={{ width: 96 }} /></colgroup>
        <tbody>
          {linha('kg', 'por kg', f.porKg)}
          {linha('arroba', <>por @ <span className="font-normal text-muted-foreground">({num(f.arrobasCab)} @ = {num(pesoKgCab > 0 ? pesoKgCab : null, 0)} kg ÷ 30)</span></>, f.porArroba)}
          {linha('cab', <>por cabeça <span className="font-normal text-muted-foreground">({qtd > 0 ? qtd : '—'} cab)</span></>, f.porCab)}
          <tr className="border-t border-foreground font-bold" data-forma="total">
            <td className="h-[20px] px-1">Total{pesoTotal != null ? <span className="font-normal text-muted-foreground"> ({num(pesoTotal, 0)} kg)</span> : null}</td>
            <td className="h-[20px] whitespace-nowrap px-1 text-right tabular-nums" data-testid={`${testid}-total`}>{f.total == null ? '—' : brl(f.total)}</td>
          </tr>
        </tbody>
      </table>
      {padraoKg != null && fontePadrao && <p className="leading-tight text-muted-foreground">Padrão: preço de estoque ({fontePadrao}) — pode trocar.</p>}
      {notas}
    </div>
  );
}
