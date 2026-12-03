/**
 * AUDITORIA-ABA-01 (mock v2 aprovado, Gabriel 17:55) + AUDITORIA-CENTRAL-01 (mock v1 aprovado 17:35) — A TABELA DE AUDITORIA, UMA só (a aba do
 * lançamento e, depois, a Central). Uma linha por evento (Data · Hora · Usuário · selo da ação) e UMA SUBLINHA por campo (Campo · Antes cinza ·
 * Depois verde), sempre nas mesmas colunas. Os nomes vêm do dicionário único (`linhasDaTrilha` sobre `auditoriaLancamento`). Nada técnico nas
 * linhas: ids, tabela e o registro bruto só no "Detalhe técnico", recolhido. Texto que não cabe: "…" e o inteiro no title. O quadro tem altura
 * do hospedeiro; cabeçalho e rodapé presos, só o corpo rola.
 */
import { Fragment, useState } from 'react';
import { SELO_DA_ACAO, dataDaLinha, horaDaLinha, type LinhaDaTrilha } from '@/lib/auditoria/linhasDaTrilha';

const COLS: readonly number[] = [84, 46, 140, 96, 200, 250];

export function TabelaDeAuditoria({ linhas, vazio = 'Sem histórico.', carregando = false }: {
  linhas: readonly LinhaDaTrilha[]; vazio?: string; carregando?: boolean;
}) {
  const [tecnico, setTecnico] = useState(false);
  const eventos = linhas.reduce((s, l) => s + l.eventos, 0);
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-md border border-border bg-card" data-testid="tabela-auditoria">
      <div className="min-h-0 flex-1 overflow-auto">
        <table className="w-full table-fixed border-collapse text-[10px]">
          <colgroup>{COLS.map((w, i) => <col key={i} style={{ width: w }} />)}<col /></colgroup>
          <thead className="sticky top-0 z-10"><tr className="h-[22px] bg-primary text-left text-[9.5px] font-medium text-primary-foreground">
            <th className="px-1.5">Data</th><th className="px-1.5">Hora</th><th className="px-1.5">Usuário</th><th className="px-1.5">Ação</th>
            <th className="px-1.5">Campo</th><th className="px-1.5">Antes</th><th className="px-1.5">Depois</th></tr></thead>
          <tbody>
            {carregando && <tr><td colSpan={7} className="h-[24px] px-2 text-muted-foreground">Carregando…</td></tr>}
            {!carregando && linhas.length === 0 && <tr><td colSpan={7} className="h-[24px] px-2 text-muted-foreground">{vazio}</td></tr>}
            {!carregando && linhas.map((l) => {
              const selo = SELO_DA_ACAO[l.acao];
              const [primeiro, ...resto] = l.titulo ? [null, ...l.campos] : l.campos;
              const sub = (c: { campo: string; antes: string; depois: string }, k: number) => (
                <tr key={`${l.chave}-${k}`} className="h-[20px]" data-testid="auditoria-sublinha">
                  <td colSpan={4} />
                  <td className="truncate px-1.5 text-muted-foreground" title={c.campo}>{c.campo}</td>
                  <td className="truncate px-1.5 text-muted-foreground" title={c.antes}>{c.antes}</td>
                  <td className="truncate px-1.5 font-semibold text-[#1e7a4e]" title={c.depois}>{c.depois}</td>
                </tr>
              );
              const titulo = l.titulo ? `${l.titulo}${l.eventos > 1 ? ` — ${l.eventos} eventos` : ''}` : null;
              return (
                <Fragment key={l.chave}>
                  <tr className="h-[24px] [&>td]:shadow-[inset_0_-1px_0_hsl(var(--border))]" data-testid="auditoria-linha" data-acao={l.acao}>
                    <td className="whitespace-nowrap px-1.5 text-[9px] tabular-nums text-muted-foreground" data-celula-data="">{dataDaLinha(l.quando)}</td>
                    <td className="whitespace-nowrap px-1.5 text-[9px] tabular-nums text-muted-foreground">{horaDaLinha(l.quando)}</td>
                    <td className="truncate px-1.5" title={l.autor} data-testid="auditoria-autor">{l.autor}</td>
                    <td className="px-1.5"><span className={`inline-block h-4 whitespace-nowrap rounded-[3px] px-1.5 text-[9.5px] font-bold leading-4 ${selo.classe}`}>{selo.rotulo}</span></td>
                    {titulo
                      ? <td colSpan={3} className="truncate px-1.5 font-semibold" title={titulo}>{titulo}</td>
                      : primeiro ? <>
                        <td className="truncate px-1.5 text-muted-foreground" title={primeiro.campo}>{primeiro.campo}</td>
                        <td className="truncate px-1.5 text-muted-foreground" title={primeiro.antes}>{primeiro.antes}</td>
                        <td className="truncate px-1.5 font-semibold text-[#1e7a4e]" title={primeiro.depois}>{primeiro.depois}</td></>
                        : <td colSpan={3} />}
                  </tr>
                  {resto.map((c, k) => (c ? sub(c, k) : null))}
                  {tecnico && (
                    <tr data-testid="auditoria-tecnico"><td colSpan={4} /><td colSpan={3} className="whitespace-pre-wrap break-all px-1.5 py-1 text-[9.5px] text-muted-foreground">
                      {l.tecnico.map((t) => `${t.rotulo}: ${typeof t.valor === 'string' ? t.valor : JSON.stringify(t.valor)}`).join('\n')}
                    </td></tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex h-[23px] flex-none items-center gap-3 bg-primary px-2 text-[10px] text-primary-foreground tabular-nums" data-testid="auditoria-rodape">
        <span>{carregando ? '—' : `${eventos} ${eventos === 1 ? 'evento' : 'eventos'}${linhas.length !== eventos ? ` (${linhas.length} linhas: os do mesmo minuto juntos)` : ''}`}</span>
        <span className="flex-1" />
        <button type="button" className="underline-offset-2 hover:underline" onClick={() => setTecnico((v) => !v)} data-testid="auditoria-ver-tecnico">
          {tecnico ? '▾ Detalhe técnico' : '▸ Detalhe técnico (recolhido)'}
        </button>
      </div>
    </div>
  );
}
