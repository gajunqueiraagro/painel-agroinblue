/**
 * PARCELAMENTOS-01 — a coluna "Anexo" das 3 abas (Compras parceladas · Consórcios · Seguros): o clipe + o contador do Financeiro
 * (`ClipeDaLinha`, o mesmo componente, a mesma coluna de 36 px), com os documentos LIDOS DO DONO (`anexosDoDono`). A contagem vem de uma
 * leitura da lista inteira (`useAnexosDosDonos`); o clique relê só aquele dono. "Anexar" abre o dono pelo fluxo que já existe (quem hospeda).
 */
import { useQuery } from '@tanstack/react-query';
import { ClipeDaLinha } from '@/components/financeiro-v2/ClipeDaLinha';
import { lerAnexosDosDonos, resumoDosAnexos, type DonoDosAnexos } from '@/lib/parcelamentos/anexosDoDono';
import type { LinhaDeDocumento } from '@/lib/financeiro/notaDosDocumentos';
import type { Consulta } from '@/lib/financeiro/nfeConsultas';

/** a largura da coluna: a mesma do Financeiro (o grupo do clipe tem 31 px fixos) */
export const LARGURA_DA_COLUNA_ANEXO = 36;

/** os anexos de todos os donos da lista, numa leitura (a chave muda quando a lista muda). Falha/carregando = null (a célula mostra "—"). */
export function useAnexosDosDonos(clienteId: string | null, donos: readonly DonoDosAnexos[]): ReadonlyMap<string, LinhaDeDocumento[]> | null {
  const chave = donos.map((d) => `${d.tipo}:${d.id}:${d.financiamentoId ?? ''}`).sort().join(',');
  const { data } = useQuery({
    queryKey: ['parcelamentos-anexos', clienteId, chave],
    enabled: !!clienteId && donos.length > 0,
    queryFn: async () => { const r = await lerAnexosDosDonos(clienteId!, donos); return r.ok ? r.valor : null; },
  });
  return data ?? null;
}

export function AnexoDoDono({ clienteId, dono, linhas, onAnexar }: {
  clienteId: string | null; dono: DonoDosAnexos; linhas: readonly LinhaDeDocumento[] | undefined; onAnexar?: () => void;
}) {
  const qtd = linhas?.length ?? 0;
  return (
    <ClipeDaLinha clienteId={clienteId} lancamentoId={dono.id} qtd={qtd} resumo={resumoDosAnexos(linhas ?? [])} onAnexar={onAnexar}
      ler={async (): Promise<Consulta<LinhaDeDocumento[]>> => {
        if (!clienteId) return { ok: true, valor: [] };
        const r = await lerAnexosDosDonos(clienteId, [dono]);
        if (r.ok === false) return { ok: false, motivo: r.motivo };
        return { ok: true, valor: r.valor.get(dono.id) ?? [] };
      }} />
  );
}
