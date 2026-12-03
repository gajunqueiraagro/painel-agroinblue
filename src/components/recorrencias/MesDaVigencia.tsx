/**
 * RECORRENCIA-MODAL-02 — o campo de MÊS da vigência (Início e Fim): o seletor da casa COM BUSCA (nunca o `input type="month"` nativo),
 * os meses escritos "jan/2027". O Início grava o 1º dia do mês; o Fim, o último (o Fim limita a COMPETÊNCIA).
 */
import { SearchableSelect } from '@/components/ui/searchable-select';
import { opcoesDeMes } from '@/lib/financeiro/vigenciaDaRecorrencia';

export function MesDaVigencia({ value, onChange, fim, hoje, disabled, rotulo }: {
  value: string; onChange: (iso: string) => void; fim: boolean; hoje: string; disabled?: boolean; rotulo: string;
}) {
  return (
    <div aria-label={rotulo}>
      <SearchableSelect value={value || '__none__'} onValueChange={(v) => onChange(v === '__none__' ? '' : v)} options={opcoesDeMes(hoje, [value], fim)}
        semTodos allValue="__none__" allLabel="Escolha o mês" dense placeholder="Buscar mês" disabled={disabled} triggerClassName="h-6 min-h-0 py-0 text-[10px]" />
    </div>
  );
}
