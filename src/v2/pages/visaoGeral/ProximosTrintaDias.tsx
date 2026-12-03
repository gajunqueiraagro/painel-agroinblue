/**
 * VISAO-GERAL-3-BLOCOS-01 — o 3º bloco do dono/gestor: "Próximos 30 dias" (mock aprovado: A pagar · N · prontos (verde) · faltando (âmbar) ·
 * A receber · N · Saldo projetado). O dado é do FIN-PRONTO-PAGAR / lançamentos; enquanto o leitor não está ligado (pergunta do relatório),
 * `dados` é nulo e TODA linha diz "—" com o porquê no `title` — nunca zero (zero é valor real e não substitui ausente).
 * A mesma anatomia e escala das linhas do "Rebanho no mês" (`LinhaCab`): rótulo à esquerda com "…", valor à direita que nunca corta.
 */
export interface ContaDoPeriodo { n: number; valor: number }
export interface DadosProximos30 {
  aPagar: ContaDoPeriodo;
  prontos: ContaDoPeriodo;
  faltando: ContaDoPeriodo;
  aReceber: ContaDoPeriodo;
  saldoProjetado: number | null;
}

export const PORQUE_SEM_PROXIMOS_30 = 'ainda não ligado: o "Próximos 30 dias" espera o leitor do FIN-PRONTO-PAGAR (a pagar, prontos e a receber com vencimento nos próximos 30 dias)';

const fmtR = (v: number | null | undefined, sinal?: '−'): string => {
  if (v == null || !Number.isFinite(v)) return '—';
  const s = Math.abs(v).toLocaleString('pt-BR', { maximumFractionDigits: 0 });
  return v !== 0 && sinal ? `${sinal}${s}` : (v < 0 ? `−${s}` : s);
};
const rotuloComN = (rotulo: string, c: ContaDoPeriodo | undefined) => (c ? `${rotulo} · ${c.n}` : rotulo);

function Linha({ rotulo, valor, tipo, cor, porque, testid }: {
  rotulo: string; valor: string; tipo: 'total' | 'detalhe' | 'subtotal'; cor?: string; porque?: string; testid: string;
}) {
  /* REGUA-UNICA-01: o total a 10 (era 11, acima da régua) — a hierarquia fica no peso e na cor, não no tamanho */
  const base = tipo === 'total' ? 'text-[10px] font-semibold text-foreground'
    : tipo === 'subtotal' ? 'text-[10px] font-medium text-muted-foreground' : 'pl-2 text-[9px] leading-tight text-muted-foreground';
  return (
    <div className={`flex items-baseline justify-between gap-3 ${base}`} title={porque} data-testid={testid}>
      <span className="truncate">{rotulo}</span>
      <span className={`shrink-0 tabular-nums ${cor ?? ''}`}>{valor}</span>
    </div>
  );
}

export function LinhasProximos30({ dados }: { dados: DadosProximos30 | null }) {
  const porque = dados ? undefined : PORQUE_SEM_PROXIMOS_30;
  return (
    <div className="col-span-2 -mt-1 space-y-0.5" data-testid="vg-proximos-30-linhas">
      <Linha tipo="total" rotulo={rotuloComN('A pagar', dados?.aPagar)} valor={fmtR(dados?.aPagar.valor, '−')} cor="text-red-500" porque={porque} testid="vg-p30-a-pagar" />
      <Linha tipo="detalhe" rotulo={rotuloComN('prontos (verde)', dados?.prontos)} valor={fmtR(dados?.prontos.valor, '−')} cor="text-emerald-600" porque={porque} testid="vg-p30-prontos" />
      <Linha tipo="detalhe" rotulo={rotuloComN('faltando (âmbar)', dados?.faltando)} valor={fmtR(dados?.faltando.valor, '−')} cor="text-amber-700" porque={porque} testid="vg-p30-faltando" />
      <div className="pt-1">
        <Linha tipo="total" rotulo={rotuloComN('A receber', dados?.aReceber)} valor={fmtR(dados?.aReceber.valor)} cor="text-emerald-600" porque={porque} testid="vg-p30-a-receber" />
      </div>
      <div className="border-t border-border/40 pt-1">
        <Linha tipo="total" rotulo="Saldo projetado" valor={fmtR(dados?.saldoProjetado)} porque={porque} testid="vg-p30-saldo" />
      </div>
    </div>
  );
}
