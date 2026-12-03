/**
 * PARCELAMENTOS-01 (Gabriel 03/12 11:09) — a tela "Parcelamentos" do menu Financeiro: Compras parceladas · Consórcios · Seguros. As duas
 * primeiras são a lista de sempre (`FinanciamentosListaPage`) com a aba FIXA (a barra de abas é esta); Seguros é a `SegurosTela`.
 * "Financiamentos" (só contratos de crédito) fica com o @Code 2. Nada muda no banco.
 */
import { useEffect, useMemo, useState } from 'react';
import { Abas } from '@/components/ui/abas';
import { useCliente } from '@/contexts/ClienteContext';
import FinanciamentosListaPage from '@/pages/FinanciamentosListaPage';
import { SegurosTela, lerSeguros } from '@/components/parcelamentos/SegurosTela';
import { contagemDosSeguros, type SeguroDaLista } from '@/lib/seguros/listaDeSeguros';

export type AbaDosParcelamentos = 'parcelas' | 'consorcios' | 'seguros';

export default function ParcelamentosPage({ onDetalhe, abaInicial = 'parcelas' }: { onDetalhe?: (id: string) => void; abaInicial?: AbaDosParcelamentos }) {
  const [aba, setAba] = useState<AbaDosParcelamentos>(abaInicial);
  const { clienteAtual } = useCliente();
  /* os seguros lidos UMA vez: a aba Seguros os mostra e a aba Compras tira as compras deles (o seguro tem dono único: a aba Seguros) */
  const [seguros, setSeguros] = useState<SeguroDaLista[] | null | 'erro'>(null);
  const clienteId = clienteAtual?.id ?? null;
  useEffect(() => {
    if (!clienteId) return;
    let vivo = true;
    void lerSeguros(clienteId).then((r) => { if (vivo) setSeguros(r ?? 'erro'); });
    return () => { vivo = false; };
  }, [clienteId]);
  const comprasDeSeguro = useMemo(() => new Set(Array.isArray(seguros) ? seguros.map((s) => s.financiamento_id).filter((x): x is string => !!x) : []), [seguros]);
  /* a barra das 3 abas: dentro da linha do botão Novo nas abas da lista de sempre; na de Seguros, numa linha igual (mesma altura e lugar).
     ABAS-PADRAO-01 (opção A, Gabriel 14:34): são NAVEGAÇÃO — as abas da casa (`Abas`), não o alternador. */
  const barra = (
    <Abas valor={aba} onEscolher={setAba} testId="parcelamentos-aba" rotuloDaLista="Abas dos parcelamentos"
      opcoes={[{ valor: 'parcelas', rotulo: 'Compras parceladas' }, { valor: 'consorcios', rotulo: 'Consórcios' }, { valor: 'seguros', rotulo: 'Seguros' }]} />
  );
  return (
    <div className="flex h-full min-h-0 flex-col" data-testid="parcelamentos-page">
      {aba === 'seguros' ? (
        <div className="flex min-h-0 flex-1 flex-col gap-2 px-1 pb-1 pt-1">
          <div className="flex h-7 flex-none items-center gap-3" data-testid="parcelamentos-abas">{barra}
            {/* Chat 13:10: a aba mostra os VIGENTES — dizer na tela quantos são e quantos encerrados ficaram fora (lugar fixo, sem deslocar) */}
            <span className="min-w-0 truncate text-[10px] tabular-nums text-muted-foreground" data-testid="seguros-contagem"
              title="A aba mostra os seguros vigentes; os encerrados (a apólice do ano anterior) ficam fora da lista e dos cards.">
              {Array.isArray(seguros) ? contagemDosSeguros(seguros) : ''}</span>
          </div>
          <SegurosTela clienteId={clienteId} lista={seguros} />
        </div>
      ) : <FinanciamentosListaPage key={aba} abaFixa={aba} barraDeAbas={barra} onDetalhe={onDetalhe} excluirCompras={comprasDeSeguro} />}
    </div>
  );
}
