/**
 * PARCELAMENTOS-01 (Gabriel 03/12 11:09) — a tela "Parcelamentos" do menu Financeiro: Compras parceladas · Consórcios · Seguros. As duas
 * primeiras são a lista de sempre (`FinanciamentosListaPage`) com a aba FIXA (a barra de abas é esta); Seguros é a `SegurosTela`.
 * "Financiamentos" (só contratos de crédito) fica com o @Code 2. Nada muda no banco.
 */
import { useState } from 'react';
import { Segmentado } from '@/components/ui/segmentado';
import { useCliente } from '@/contexts/ClienteContext';
import FinanciamentosListaPage from '@/pages/FinanciamentosListaPage';
import { SegurosTela } from '@/components/parcelamentos/SegurosTela';

export type AbaDosParcelamentos = 'parcelas' | 'consorcios' | 'seguros';

export default function ParcelamentosPage({ onDetalhe, abaInicial = 'parcelas' }: { onDetalhe?: (id: string) => void; abaInicial?: AbaDosParcelamentos }) {
  const [aba, setAba] = useState<AbaDosParcelamentos>(abaInicial);
  const { clienteAtual } = useCliente();
  /* a barra das 3 abas: dentro da linha do botão Novo nas abas da lista de sempre; na de Seguros, numa linha igual (mesma altura e lugar) */
  const barra = (
    <Segmentado className="shrink-0" altura={22} valor={aba} onEscolher={setAba}
      opcoes={[{ valor: 'parcelas', rotulo: 'Compras parceladas' }, { valor: 'consorcios', rotulo: 'Consórcios' }, { valor: 'seguros', rotulo: 'Seguros' }]} />
  );
  return (
    <div className="flex h-full min-h-0 flex-col" data-testid="parcelamentos-page">
      {aba === 'seguros' ? (
        <div className="flex min-h-0 flex-1 flex-col gap-2 px-4 pb-1 pt-3">
          <div className="flex h-7 flex-none items-center" data-testid="parcelamentos-abas">{barra}</div>
          <SegurosTela clienteId={clienteAtual?.id ?? null} />
        </div>
      ) : <FinanciamentosListaPage key={aba} abaFixa={aba} barraDeAbas={barra} onDetalhe={onDetalhe} />}
    </div>
  );
}
