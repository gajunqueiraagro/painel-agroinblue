/**
 * GESTAO-VISTA-01 (mock base aprovado 28/11 07:26 · `ui-validar/gestao-vista-01/mock-duas-visoes-v1.html`; G1–G6 07:58; lote 119030) —
 * UM componente, DOIS escopos (fonte única: `fn_gestao_vista`):
 *   · consultor: todos os clientes, o filtro de cliente, a coluna Cliente e a "Mensagem aos clientes" (texto pronto; NADA é enviado);
 *   · cliente: só os dele (o banco recusa o resto), sem filtro/coluna de cliente nem mensagem.
 * As 4 faixas (vencidas · até 5 dias · no prazo · concluídas), o calendário do mês AGRUPADO POR TIPO, os próximos prazos e o quadro da
 * evolução do rebanho. Cada item vem do dono; a tela não decide estado nenhum.
 */
import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Segmentado } from '@/components/ui/segmentado';
import { FiltroMultiplo } from '@/v2/components/FiltroMultiplo';
import { useGestaoVista } from '@/hooks/useGestaoVista';
import { hojeLocal } from '@/lib/datas/hojeLocal';
import {
  COR_DO_ESTADO, ESTADOS, ROTULO_DA_FAIXA, ROTULO_DO_TIPO, TIPOS, contarFaixas, eventosPorDia, faltaAte, type ItemGestao,
} from '@/lib/gestao/gestaoVista';
import { FRASE_GESTAO_NAO_LEU } from '@/hooks/useGestaoVista';
import { cn } from '@/lib/utils';

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const DIAS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const ddmmaaaa = (s: string) => `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}`;

/** As semanas do mês (segunda primeiro), com os dias de fora para completar a grade. */
export function semanasDoMes(ano: number, mes: number): { data: string; dentro: boolean; dia: number }[] {
  const primeiro = new Date(ano, mes, 1);
  const inicio = new Date(ano, mes, 1 - ((primeiro.getDay() + 6) % 7));
  const ultimo = new Date(ano, mes + 1, 0);
  const fim = new Date(ano, mes + 1, 0 + (7 - ((ultimo.getDay() + 6) % 7) - 1));
  const dias: { data: string; dentro: boolean; dia: number }[] = [];
  for (let d = new Date(inicio); d <= fim; d.setDate(d.getDate() + 1)) dias.push({ data: iso(d), dentro: d.getMonth() === mes, dia: d.getDate() });
  return dias;
}

/** O texto da "Mensagem aos clientes" da evolução do rebanho (o consultor copia e manda pelo canal dele; o sistema não envia). */
export function mensagemDoRebanho(prazo: string | null): string {
  return [
    prazo ? `Bom dia! O prazo da declaração da evolução do rebanho termina em ${ddmmaaaa(prazo)}.` : 'Bom dia! O prazo da declaração da evolução do rebanho está aberto.',
    'A prévia da sua declaração já está pronta no sistema, com os nascimentos, mortes, compras e vendas do período.',
    'Assim que a declaração for feita no site do órgão, anexe o comprovante em Gestão à vista › Evolução do rebanho, ou nos envie por aqui que nós anexamos.',
    'Qualquer dúvida, estamos à disposição.',
  ].join('\n');
}

export function GestaoAVista({ escopo, clienteId, nomeDoCliente }: {
  escopo: 'consultor' | 'cliente';
  /** o cliente do escopo `cliente` (ignorado no consultor) */
  clienteId?: string | null;
  nomeDoCliente: (id: string) => string | null;
}) {
  const hoje = hojeLocal();
  const [mes, setMes] = useState(() => ({ ano: Number(hoje.slice(0, 4)), mes: Number(hoje.slice(5, 7)) - 1 }));
  const [vista, setVista] = useState<'calendario' | 'lista'>('calendario');
  const [clientesFiltro, setClientesFiltro] = useState<string[]>([]);
  const [tiposFiltro, setTiposFiltro] = useState<string[]>([]);
  const [mensagem, setMensagem] = useState(false);
  const [copiou, setCopiou] = useState(false);

  /* o período: o mês da grade e os 30 dias depois de hoje (os "próximos prazos") */
  const de = iso(new Date(mes.ano, mes.mes, 1 - 7));
  const fimDoMes = iso(new Date(mes.ano, mes.mes + 1, 7));
  const maisTrinta = iso(new Date(Number(hoje.slice(0, 4)), Number(hoje.slice(5, 7)) - 1, Number(hoje.slice(8, 10)) + 31));
  const ate = fimDoMes > maisTrinta ? fimDoMes : maisTrinta;
  const consulta = useGestaoVista(escopo === 'consultor' ? null : clienteId ?? null, de, ate, escopo === 'consultor' || !!clienteId);

  const itens = useMemo(() => (consulta.data ?? []).filter((i) =>
    (clientesFiltro.length === 0 || clientesFiltro.includes(i.clienteId)) && (tiposFiltro.length === 0 || tiposFiltro.includes(i.tipo))),
  [consulta.data, clientesFiltro, tiposFiltro]);
  const mesIso = `${mes.ano}-${String(mes.mes + 1).padStart(2, '0')}`;
  const faixas = useMemo(() => contarFaixas(itens.filter((i) =>
    i.estado === 'concluida' ? i.data.startsWith(mesIso) : i.estado === 'prazo' ? i.data <= maisTrinta : true)), [itens, mesIso, maisTrinta]);
  const nomeCurto = (id: string) => (escopo === 'consultor' ? nomeDoCliente(id)?.split(' ')[0] ?? null : null);
  const eventos = useMemo(() => eventosPorDia(itens, nomeCurto), [itens]); // eslint-disable-line react-hooks/exhaustive-deps
  const proximos = useMemo(() => itens.filter((i) => i.estado !== 'concluida' || i.data >= iso(new Date(Date.now() - 10 * 86_400_000))), [itens]);
  const rebanho = useMemo(() => itens.filter((i) => i.tipo === 'rebanho' && i.estado !== 'concluida' && i.data >= hoje.slice(0, 7))
    .sort((a, b) => a.data.localeCompare(b.data)), [itens, hoje]);
  const prazoDoRebanho = rebanho[0]?.data ?? null;

  const opcoesCliente = useMemo(() => [...new Set((consulta.data ?? []).map((i) => i.clienteId))]
    .map((id) => ({ value: id, label: nomeDoCliente(id) ?? '—' })).sort((a, b) => a.label.localeCompare(b.label)), [consulta.data, nomeDoCliente]);
  const opcoesTipo = TIPOS.map((t) => ({ value: t, label: ROTULO_DO_TIPO[t] }));
  const andarMes = (n: number) => setMes((m) => { const d = new Date(m.ano, m.mes + n, 1); return { ano: d.getFullYear(), mes: d.getMonth() }; });

  const copiar = async () => {
    try { await navigator.clipboard.writeText(mensagemDoRebanho(prazoDoRebanho)); setCopiou(true); } catch { setCopiou(false); }
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-1.5 px-1 pb-1" data-testid="gestao-a-vista" data-escopo={escopo}>
      <div className="flex h-8 shrink-0 items-center gap-1.5">
        <Segmentado valor={vista} onEscolher={setVista} altura={24}
          opcoes={[{ valor: 'calendario', rotulo: 'Calendário' }, { valor: 'lista', rotulo: 'Lista' }]} />
        {escopo === 'consultor' && (
          <FiltroMultiplo opcoes={opcoesCliente} selecionadas={clientesFiltro} onChange={setClientesFiltro} className="h-6 w-[150px] text-[11px]"
            rotulo={{ todos: 'Todos os clientes', um: 'cliente', varios: 'clientes' }} />
        )}
        <FiltroMultiplo opcoes={opcoesTipo} selecionadas={tiposFiltro} onChange={setTiposFiltro} className="h-6 w-[140px] text-[11px]"
          rotulo={{ todos: 'Todos os tipos', um: 'tipo', varios: 'tipos' }} />
        <span className="ml-auto h-4 text-[10px] text-destructive" data-testid="gestao-erro">
          {consulta.isError ? (<>{consulta.error instanceof Error ? consulta.error.message : FRASE_GESTAO_NAO_LEU} <button type="button" className="underline" onClick={() => void consulta.refetch()}>Tentar de novo</button></>) : ''}
        </span>
      </div>

      {/* as 4 faixas */}
      <div className="grid h-[46px] shrink-0 grid-cols-4 gap-1.5" data-testid="gestao-faixas">
        {ESTADOS.map((e) => (
          <div key={e} className="flex min-w-0 flex-col justify-center rounded-md border-l-4 bg-card px-2.5" style={{ borderLeftColor: COR_DO_ESTADO[e] }}
            data-testid={`gestao-faixa-${e}`}>
            <span className="text-[13.5px] font-extrabold leading-tight tabular-nums" style={{ color: COR_DO_ESTADO[e] }}>
              {consulta.isLoading ? '—' : faixas[e]}
            </span>
            <span className="truncate whitespace-nowrap text-[10px] text-muted-foreground" title={ROTULO_DA_FAIXA[e]}>{ROTULO_DA_FAIXA[e]}</span>
          </div>
        ))}
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-[1.25fr_1fr] gap-1.5">
        {/* o calendário (ou a lista inteira) */}
        <div className="flex min-h-0 min-w-0 flex-col rounded-md bg-card px-2.5 py-1.5">
          <div className="flex h-5 shrink-0 items-center gap-2 whitespace-nowrap">
            <span className="text-[12px] font-extrabold">{MESES[mes.mes]} {mes.ano}</span>
            <span className="text-[10px] text-muted-foreground">agrupado por tipo · passe o mouse para ver cada um</span>
            <div className="ml-auto flex gap-1">
              <button type="button" aria-label="Mês anterior" className="h-[18px] rounded border px-1.5 text-[10px]" onClick={() => andarMes(-1)}><ChevronLeft className="h-3 w-3" /></button>
              <button type="button" className="h-[18px] rounded border px-1.5 text-[10px]"
                onClick={() => setMes({ ano: Number(hoje.slice(0, 4)), mes: Number(hoje.slice(5, 7)) - 1 })}>hoje</button>
              <button type="button" aria-label="Próximo mês" className="h-[18px] rounded border px-1.5 text-[10px]" onClick={() => andarMes(1)}><ChevronRight className="h-3 w-3" /></button>
            </div>
          </div>
          {vista === 'calendario' ? (
            <div className="mt-1 grid min-h-0 flex-1 grid-cols-7 gap-0.5 [grid-auto-rows:minmax(0,1fr)] [grid-template-rows:14px]" data-testid="gestao-calendario">
              {DIAS.map((d) => <div key={d} className="text-center text-[9.5px] leading-[14px] text-muted-foreground">{d}</div>)}
              {semanasDoMes(mes.ano, mes.mes).map((d) => {
                const evs = eventos.get(d.data) ?? [];
                return (
                  <div key={d.data} className={cn('flex min-h-0 flex-col gap-px overflow-hidden rounded border px-0.5 py-px',
                    d.dentro ? 'bg-background' : 'bg-muted/40', d.data === hoje && 'border-2 border-primary')} data-dia={d.data}>
                    <span className={cn('text-[9.5px] font-bold leading-[11px]', !d.dentro && 'text-muted-foreground/60')}>{d.dia}</span>
                    {evs.slice(0, 2).map((ev) => (
                      <div key={ev.tipo} className={cn('h-3 shrink-0 truncate whitespace-nowrap rounded-sm border-l-[3px] bg-muted/50 pl-0.5 text-[9.5px] leading-3',
                        ev.estado === 'concluida' && 'text-muted-foreground line-through')} style={{ borderLeftColor: COR_DO_ESTADO[ev.estado] }}
                        title={ev.itens.map((i) => `${nomeDoCliente(i.clienteId) ?? ''} · ${i.titulo}${i.detalhe ? ` · ${i.detalhe}` : ''}`).join('\n')}
                        data-testid="gestao-evento">{ev.rotulo}</div>
                    ))}
                    {evs.length > 2 && <span className="text-[9.5px] leading-3 text-primary">+{evs.length - 2}</span>}
                  </div>
                );
              })}
            </div>
          ) : (
            <ListaDePrazos itens={proximos} hoje={hoje} comCliente={escopo === 'consultor'} nomeDoCliente={nomeDoCliente} />
          )}
        </div>

        {/* os próximos prazos + o quadro do rebanho */}
        <div className="flex min-h-0 min-w-0 flex-col rounded-md bg-card px-2.5 py-1.5">
          <div className="flex h-5 shrink-0 items-center gap-2 whitespace-nowrap">
            <span className="text-[12px] font-extrabold">Próximos prazos</span>
            <span className="text-[10px] text-muted-foreground">de {ddmmaaaa(de)} a {ddmmaaaa(ate)}</span>
          </div>
          <div className="mt-1 min-h-0 flex-1 overflow-auto">
            <ListaDePrazos itens={proximos.filter((i) => i.estado !== 'concluida')} hoje={hoje} comCliente={escopo === 'consultor'} nomeDoCliente={nomeDoCliente} />
          </div>
          <div className="mt-1 shrink-0 border-t pt-1" data-testid="gestao-rebanho">
            <div className="flex h-6 items-center gap-1.5 whitespace-nowrap">
              <span className="mr-auto text-[11px] font-extrabold">Evolução do rebanho{prazoDoRebanho ? ` · prazo ${ddmmaaaa(prazoDoRebanho)}` : ''}</span>
              {escopo === 'consultor' && rebanho.length > 0 && (
                <Button size="sm" variant="outline" className="h-6 px-2 text-[11px]" onClick={() => { setCopiou(false); setMensagem(true); }}
                  data-testid="gestao-mensagem">Mensagem aos clientes ›</Button>
              )}
            </div>
            <table className="w-full table-fixed border-collapse text-[10px]">
              <colgroup><col /><col style={{ width: 70 }} /><col style={{ width: 74 }} /></colgroup>
              <thead><tr className="text-[9.5px] text-muted-foreground">
                <th className="h-4 text-left font-semibold">{escopo === 'consultor' ? 'Cliente · fazenda' : 'Fazenda'}</th>
                <th className="text-left font-semibold">Prazo</th><th className="text-left font-semibold">Situação</th>
              </tr></thead>
              <tbody>
                {rebanho.length === 0 ? (
                  <tr><td colSpan={3} className="h-[18px] text-muted-foreground">nenhuma declaração em aberto</td></tr>
                ) : rebanho.slice(0, 6).map((i) => {
                  const nome = escopo === 'consultor' ? `${nomeDoCliente(i.clienteId) ?? '—'} · ${i.detalhe ?? ''}` : (i.detalhe ?? '—');
                  return (
                    <tr key={`${i.refId}-${i.fazendaId}`} className="h-[18px] border-b">
                      <td className="truncate whitespace-nowrap" title={nome}>{nome}</td>
                      <td className="tabular-nums">{ddmmaaaa(i.data)}</td>
                      <td style={{ color: COR_DO_ESTADO[i.estado] }}>{i.estado === 'vencida' ? 'vencida' : i.estado === 'ate5' ? 'vence já' : 'a declarar'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {mensagem && (
        <Dialog open onOpenChange={(o) => { if (!o) setMensagem(false); }}>
          <DialogContent className="max-w-[560px] gap-2" aria-describedby={undefined}>
            <div className="flex flex-col gap-2" data-testid="gestao-mensagem-dialogo">
            <DialogTitle className="text-[13px]">Mensagem aos clientes · Evolução do rebanho</DialogTitle>
            <p className="whitespace-pre-line rounded border bg-muted/30 px-3 py-2 text-[11px] leading-relaxed" data-testid="gestao-mensagem-texto">
              {mensagemDoRebanho(prazoDoRebanho)}
            </p>
            <div className="flex h-7 items-center gap-2">
              <span className="mr-auto text-[10px] text-muted-foreground">nada é enviado pelo sistema: copie e mande pelo seu canal</span>
              <Button size="sm" variant="outline" className="h-7 px-3 text-[11px]" onClick={() => setMensagem(false)}>Fechar</Button>
              <Button size="sm" className="h-7 w-[104px] text-[11px]" onClick={() => void copiar()} data-testid="gestao-mensagem-copiar">{copiou ? 'Copiado ✓' : 'Copiar texto'}</Button>
            </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function ListaDePrazos({ itens, hoje, comCliente, nomeDoCliente }: {
  itens: readonly ItemGestao[]; hoje: string; comCliente: boolean; nomeDoCliente: (id: string) => string | null;
}) {
  return (
    <table className="w-full table-fixed border-collapse text-[10px]" data-testid="gestao-lista">
      <colgroup>
        <col style={{ width: 14 }} /><col style={{ width: 62 }} /><col style={{ width: 50 }} />
        {comCliente && <col style={{ width: 70 }} />}<col />
      </colgroup>
      <thead className="sticky top-0 bg-card"><tr className="text-[9.5px] text-muted-foreground">
        <th /><th className="h-4 text-left font-semibold">Data</th><th className="text-left font-semibold">Falta</th>
        {comCliente && <th className="text-left font-semibold">Cliente</th>}<th className="text-left font-semibold">Obrigação</th>
      </tr></thead>
      <tbody>
        {itens.length === 0 ? (
          <tr><td colSpan={comCliente ? 5 : 4} className="h-[19px] text-muted-foreground">nenhum prazo no período</td></tr>
        ) : itens.map((i, k) => {
          const quem = nomeDoCliente(i.clienteId) ?? '—';
          const titulo = `${ROTULO_DO_TIPO[i.tipo]} · ${i.titulo}${i.detalhe ? ` · ${i.detalhe}` : ''}`;
          return (
            <tr key={`${i.ref}-${i.refId ?? k}-${i.data}`} className="h-[19px] border-b" data-estado={i.estado}>
              <td className="text-center"><span className="inline-block h-2 w-2 rounded-full" style={{ background: COR_DO_ESTADO[i.estado] }} /></td>
              <td className="tabular-nums">{ddmmaaaa(i.data)}</td>
              <td className="whitespace-nowrap text-muted-foreground">{i.estado === 'concluida' ? 'feito' : faltaAte(i.data, hoje)}</td>
              {comCliente && <td className="truncate whitespace-nowrap" title={quem}>{quem}</td>}
              <td className="truncate whitespace-nowrap" title={titulo}>{i.titulo}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
