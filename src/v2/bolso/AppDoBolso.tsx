/**
 * MOBILE-01 · 1ª entrega — o bolso do DONO (mock aprovado 29/11, `ui-validar/mobile-01/mock-mobile-v1.html`): no celular, a Visão geral
 * do dono vira este app — Início · Aprovar · Vencimentos · Resumo · Mais. Régua do TOQUE (alvo ≥ 44 px, fonte 12–16, número grande 28),
 * R$ com 2 casas, nada de rolagem lateral; cada número sai da MESMA fonte da tela do computador (ver `useBolso` e `useCaixaDoCliente`).
 * "Aprovar" é a própria tela de aprovação, que já é de celular (cartões abaixo de 900 px). "Mais" lista as outras telas do perfil.
 */
import { useMemo, useState, type ReactNode } from 'react';
import { BarChart3, CalendarDays, Check, Home, MoreHorizontal, ChevronRight } from 'lucide-react';
import { useCliente } from '@/contexts/ClienteContext';
import { useFazenda } from '@/contexts/FazendaContext';
import { useCaixaDoCliente } from '@/hooks/useCaixaDoCliente';
import { useSemanaDoBolso, useVencimentosDoBolso, useResumoDoBolso, DIAS_DOS_VENCIMENTOS, FRASE_BOLSO_NAO_LEU } from '@/hooks/useBolso';
import { useAprovacaoV3 } from '@/hooks/useAprovacaoV3';
import { contarAbas, periodoDoMes } from '@/lib/financeiro/aprovacaoV3';
import { useRebanhoOficial } from '@/hooks/useRebanhoOficial';
import { useChuvas } from '@/hooks/useChuvas';
import { mesesDoRecorte, rebanhoNoMes, variacaoDoRebanho } from '@/v2/pages/visaoGeral/rebanhoNoMes';
import { AprovarPagamentosV3 } from '@/components/financeiro-v2/aprovar/AprovarPagamentosV3';
import { gruposVisiveis, secoesVisiveis } from '@/v2/lib/acessoTelas';
import type { V2Section } from '@/v2/lib/navGrupos';
import { hojeLocal } from '@/lib/datas/hojeLocal';
import { formatMoeda } from '@/lib/calculos/formatters';
import {
  CORES_DA_ENTRADA, CORES_DA_SAIDA, chuvaDoMes, dataBr, fatiasDaRosca, resumoDoLado, vencimentosPorDia, SAIDAS, type AbaDoBolso,
} from '@/lib/bolso/bolso';
import { cn } from '@/lib/utils';
import { Segmentado } from '@/components/ui/segmentado';

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const dataLocal = (iso: string) => new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
const num = (v: number, casas = 0) => v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });

export function AppDoBolso({ onIrPara }: { onIrPara: (s: V2Section) => void }) {
  const [aba, setAba] = useState<AbaDoBolso | 'mais'>('inicio');
  return (
    <div className="flex h-full min-h-0 flex-col bg-[#f3f5f8] text-[#1b2433]" data-testid="bolso">
      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-4 pb-4 pt-3">
        {aba === 'inicio' && <InicioDoBolso onAba={setAba} />}
        {aba === 'aprovar' && <div className="-mx-4 -mt-3 h-full" data-testid="bolso-aprovar"><AprovarPagamentosV3 /></div>}
        {aba === 'vencimentos' && <VencimentosDoBolso />}
        {aba === 'resumo' && <ResumoDoMes />}
        {aba === 'mais' && <MaisDoBolso onIrPara={onIrPara} />}
      </div>
      <BarraDoBolso aba={aba} onAba={setAba} />
    </div>
  );
}

const ABAS: { id: AbaDoBolso | 'mais'; rotulo: string; Icone: typeof Home }[] = [
  { id: 'inicio', rotulo: 'Início', Icone: Home }, { id: 'aprovar', rotulo: 'Aprovar', Icone: Check },
  { id: 'vencimentos', rotulo: 'Vencimentos', Icone: CalendarDays }, { id: 'resumo', rotulo: 'Resumo', Icone: BarChart3 },
  { id: 'mais', rotulo: 'Mais', Icone: MoreHorizontal },
];

function BarraDoBolso({ aba, onAba }: { aba: AbaDoBolso | 'mais'; onAba: (a: AbaDoBolso | 'mais') => void }) {
  return (
    <nav className="flex h-16 shrink-0 border-t border-[#e3e7ee] bg-white" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }} data-testid="bolso-barra">
      {ABAS.map(({ id, rotulo, Icone }) => (
        /* "Vencimentos" é o rótulo mais largo: a aba dele cresce 1,4× (a 375 px ele invadia o "Resumo") */
        <button key={id} type="button" onClick={() => onAba(id)} data-testid={`bolso-aba-${id}`} aria-current={aba === id ? 'page' : undefined}
          style={{ flex: `${id === 'vencimentos' ? 1.4 : 1} 1 0` }}
          className={cn('flex min-w-0 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold',
            aba === id ? 'text-[#0F1F3A]' : 'text-[#6b7585]')}>
          <Icone className="h-[22px] w-[22px]" aria-hidden />{rotulo}
        </button>
      ))}
    </nav>
  );
}

function Cartao({ children, className, testid }: { children: ReactNode; className?: string; testid?: string }) {
  return <div className={cn('rounded-[14px] bg-white px-3.5 py-3 shadow-[0_1px_2px_rgba(15,31,58,.06)]', className)} data-testid={testid}>{children}</div>;
}
function Falhou({ onTentar }: { onTentar: () => void }) {
  return (
    <div className="flex min-h-[44px] items-center justify-between gap-2 text-[13px] text-[#c8382e]">
      <span>{FRASE_BOLSO_NAO_LEU}</span>
      <button type="button" className="h-11 rounded-[10px] border border-[#e3e7ee] px-3 font-semibold text-[#1b2433]" onClick={onTentar}>Tentar de novo</button>
    </div>
  );
}
function Linha({ nome, sub, valor, corValor, subVermelho }: { nome: string; sub: string; valor: string; corValor?: string; subVermelho?: boolean }) {
  return (
    <div className="grid min-h-[48px] grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-[#e3e7ee] last:border-b-0">
      <div className="min-w-0">
        <div className="text-[14px]">{nome}</div>
        <div className={cn('text-[12px]', subVermelho ? 'text-[#c8382e]' : 'text-[#6b7585]')}>{sub}</div>
      </div>
      <div className="whitespace-nowrap text-right text-[15px] font-bold tabular-nums" style={corValor ? { color: corValor } : undefined}>{valor}</div>
    </div>
  );
}
const lanc = (n: number) => `${n} ${n === 1 ? 'lançamento' : 'lançamentos'}`;

/* ── Início ───────────────────────────────────────────────────────────────────────────── */
function InicioDoBolso({ onAba }: { onAba: (a: AbaDoBolso) => void }) {
  const { clienteAtual } = useCliente();
  const clienteId = clienteAtual?.id ?? null;
  const { fazendaAtual, isGlobal } = useFazenda();
  const hoje = hojeLocal();
  const hojeData = useMemo(() => dataLocal(hoje), [hoje]);
  const caixa = useCaixaDoCliente(clienteId, hojeData);
  const semana = useSemanaDoBolso(clienteId, hoje);
  const ano = Number(hoje.slice(0, 4)); const mes = Number(hoje.slice(5, 7));
  const periodo = periodoDoMes(ano, mes - 1);
  const v3 = useAprovacaoV3(clienteId, periodo.de, periodo.ate);
  const aprovar = v3.linhas ? contarAbas(v3.linhas).aprovar : null;
  const { rawCategorias } = useRebanhoOficial({ ano, cenario: 'realizado', global: isGlobal });
  const rebanho = useMemo(() => rebanhoNoMes(rawCategorias ?? [], mesesDoRecorte(ano, mes, false)), [rawCategorias, ano, mes]);
  const { chuvas } = useChuvas();
  const chuva = useMemo(() => chuvaDoMes(chuvas, hoje.slice(0, 7)), [chuvas, hoje]);
  const hora = new Date().getHours();
  const saudacao = hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite';

  const total = caixa.data && caixa.data.ancoradas > 0 ? caixa.data.total : null;
  return (
    <div className="flex flex-col gap-2.5" data-testid="bolso-inicio">
      <div>
        <div className="text-[17px] font-extrabold leading-tight">{saudacao}</div>
        {/* fora de tabela nada de "…": o nome comprido da fazenda quebra na linha de baixo */}
        <div className="text-[12px] text-[#6b7585] [overflow-wrap:anywhere]">{isGlobal ? 'Todas as fazendas' : fazendaAtual?.nome ?? ''}</div>
      </div>
      <Cartao testid="bolso-caixa">
        <div className="text-[12px] text-[#6b7585]">Caixa hoje{caixa.data ? ` · ${caixa.data.ancoradas} ${caixa.data.ancoradas === 1 ? 'conta' : 'contas'}` : ''}</div>
        <div className="text-[28px] font-extrabold leading-tight tracking-tight text-[#0F1F3A] tabular-nums">{total === null ? '—' : formatMoeda(total)}</div>
        <div className="text-[12px] text-[#6b7585]">
          {caixa.isError ? <Falhou onTentar={() => void caixa.refetch()} />
            : caixa.data?.ancoraMaisAtrasada ? `conciliado até ${dataBr(caixa.data.ancoraMaisAtrasada)}` : caixa.isLoading ? 'lendo…' : 'sem conta conciliada'}
        </div>
      </Cartao>
      <Cartao testid="bolso-semana">
        <div className="text-[14px] font-extrabold">Esta semana <span className="font-normal text-[#6b7585]">· até {dataBr(somarAte(hoje))}</span></div>
        {semana.isError ? <Falhou onTentar={() => void semana.refetch()} /> : (
          <>
            <Linha nome="A pagar" sub={semana.data ? lanc(semana.data.pagar.n) : '—'} valor={semana.data ? formatMoeda(semana.data.pagar.valor) : '—'} />
            <Linha nome="A receber" sub={semana.data ? lanc(semana.data.receber.n) : '—'} valor={semana.data ? formatMoeda(semana.data.receber.valor) : '—'} corValor="#1f5fbf" />
            <Linha nome="Vencidos a pagar" subVermelho={!!semana.data && semana.data.vencidos.n > 0}
              sub={!semana.data ? '—' : semana.data.vencidos.n === 0 ? 'nenhum' : `${lanc(semana.data.vencidos.n)}${semana.data.vencidos.maisAntigo ? ` · desde ${dataBr(semana.data.vencidos.maisAntigo)}` : ''}`}
              valor={semana.data ? formatMoeda(semana.data.vencidos.valor) : '—'} />
          </>
        )}
      </Cartao>
      <div className="grid grid-cols-2 gap-2.5">
        <Cartao testid="bolso-rebanho">
          <div className="text-[12px] text-[#6b7585]">Rebanho</div>
          <div className="whitespace-nowrap text-[20px] font-extrabold text-[#0F1F3A] tabular-nums">{rebanho ? `${num(rebanho.final)} cab` : '—'}</div>
          <div className="text-[12px] text-[#6b7585]">{rebanho ? `${variacaoDoRebanho(rebanho.variacao, rebanho.pct)} no mês` : 'sem dado no mês'}</div>
        </Cartao>
        <Cartao testid="bolso-chuva">
          <div className="text-[12px] text-[#6b7585]">Chuva em {MESES[mes - 1]}</div>
          <div className="whitespace-nowrap text-[20px] font-extrabold text-[#0F1F3A] tabular-nums">{chuva ? `${num(chuva.mm)} mm` : '—'}</div>
          <div className="text-[12px] text-[#6b7585]">{chuva?.media != null ? `média ${num(chuva.media)} mm` : 'sem média'}</div>
          {chuva?.media ? (
            <div className="mt-1.5 h-1.5 overflow-hidden rounded bg-[#e8ecf2]">
              <i className="block h-full rounded bg-[#1f5fbf]" style={{ width: `${Math.min(100, (chuva.mm / chuva.media) * 100)}%` }} />
            </div>
          ) : null}
        </Cartao>
      </div>
      {v3.ligado && (
        <button type="button" onClick={() => onAba('aprovar')} className="text-left" data-testid="bolso-ir-aprovar">
          <Cartao className="flex min-h-[56px] items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[14px] font-bold">{aprovar ? `${aprovar.n} ${aprovar.n === 1 ? 'pagamento' : 'pagamentos'} para aprovar` : 'Pagamentos para aprovar'}</div>
              <div className="text-[12px] text-[#6b7585]">{aprovar ? formatMoeda(aprovar.total) : v3.falhou ? FRASE_BOLSO_NAO_LEU : 'lendo…'}</div>
            </div>
            <ChevronRight className="h-6 w-6 shrink-0 text-[#0F1F3A]" aria-hidden />
          </Cartao>
        </button>
      )}
    </div>
  );
}
const somarAte = (hoje: string) => { const d = dataLocal(hoje); d.setDate(d.getDate() + 6); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

/* ── Vencimentos ──────────────────────────────────────────────────────────────────────── */
function VencimentosDoBolso() {
  const { clienteAtual } = useCliente();
  const hoje = hojeLocal();
  const v = useVencimentosDoBolso(clienteAtual?.id ?? null, hoje);
  const dias = useMemo(() => (v.data ? vencimentosPorDia(v.data) : []), [v.data]);
  return (
    <div className="flex flex-col gap-2.5" data-testid="bolso-vencimentos">
      <div className="flex h-9 items-center justify-between gap-2">
        <span className="text-[17px] font-extrabold">Vencimentos</span>
        <span className="text-[12px] text-[#6b7585]">próximos {DIAS_DOS_VENCIMENTOS} dias · em aberto</span>
      </div>
      {v.isError ? <Cartao><Falhou onTentar={() => void v.refetch()} /></Cartao>
        : v.isLoading ? <Cartao><div className="min-h-[44px] text-[13px] text-[#6b7585]">lendo…</div></Cartao>
          : dias.length === 0 ? <Cartao><div className="flex min-h-[44px] items-center text-[14px] text-[#6b7585]">Nada vence nos próximos {DIAS_DOS_VENCIMENTOS} dias.</div></Cartao>
            : dias.map((d) => (
              <Cartao key={d.data} testid="bolso-dia">
                <div className="flex h-7 items-center justify-between gap-2 text-[13px] font-extrabold">
                  <span>{dataBr(d.data)}{d.data === hoje ? ' · hoje' : ''}</span>
                  <span className="whitespace-nowrap tabular-nums text-[#6b7585]">{d.pagar > 0 ? `−${formatMoeda(d.pagar)}` : ''}</span>
                </div>
                {d.linhas.map((l) => {
                  const nome = l.descricao?.trim() || 'Lançamento sem descrição';
                  return (
                    <div key={l.id} className="grid min-h-[48px] grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-t border-[#e3e7ee]">
                      <div className="min-w-0 text-[14px] [overflow-wrap:anywhere]">{nome}</div>
                      <div className="whitespace-nowrap text-right text-[15px] font-bold tabular-nums" style={{ color: l.tipo_operacao === SAIDAS ? undefined : '#1f5fbf' }}>
                        {formatMoeda(Math.abs(l.valor))}
                      </div>
                    </div>
                  );
                })}
              </Cartao>
            ))}
      {v.data && v.data.total > v.data.linhas.length && (
        <div className="text-center text-[12px] text-[#6b7585]">mostrando {v.data.linhas.length} de {v.data.total} — a lista inteira está em Lançamentos Financeiros</div>
      )}
    </div>
  );
}

/* ── Resumo do mês ────────────────────────────────────────────────────────────────────── */
function ResumoDoMes() {
  const { clienteAtual } = useCliente();
  const hoje = hojeLocal();
  const r = useResumoDoBolso(clienteAtual?.id ?? null, hoje);
  const [lado, setLado] = useState<'saida' | 'entrada'>('saida');
  const resumo = r.data ? resumoDoLado(r.data, lado) : null;
  const fatias = resumo ? fatiasDaRosca(resumo) : [];
  const cores = lado === 'saida' ? CORES_DA_SAIDA : CORES_DA_ENTRADA;
  const mes = Number(hoje.slice(5, 7));
  let acumulado = 0;
  return (
    <div className="flex flex-col gap-2.5" data-testid="bolso-resumo">
      <div className="flex h-9 items-center justify-between gap-2">
        <span className="text-[17px] font-extrabold">Resumo do mês</span>
        <span className="text-[12px] text-[#6b7585]">{MESES[mes - 1]} de {hoje.slice(0, 4)}</span>
      </div>
      {/* 46 por fora = 44 de alvo por dentro (a borda do Segmentado come 1 px de cada lado) */}
      <Segmentado valor={lado} onEscolher={setLado} altura={44} fonte={14} className="w-full !h-[46px] [&>*]:flex-1"
        opcoes={[{ valor: 'saida', rotulo: 'Saídas' }, { valor: 'entrada', rotulo: 'Entradas' }]} />
      {r.isError ? <Cartao><Falhou onTentar={() => void r.refetch()} /></Cartao> : (
        <>
          <Cartao>
            <div className="text-[12px] text-[#6b7585]">{lado === 'saida' ? 'Saídas' : 'Entradas'} no mês · realizado e em aberto</div>
            <div className="text-[28px] font-extrabold leading-tight tracking-tight text-[#0F1F3A] tabular-nums">{resumo ? formatMoeda(resumo.total) : '—'}</div>
          </Cartao>
          {fatias.length > 0 && (
            <Cartao className="grid grid-cols-[120px_minmax(0,1fr)] items-center gap-3" testid="bolso-rosca">
              <svg viewBox="0 0 42 42" width={120} height={120} aria-hidden>
                <circle cx="21" cy="21" r="15.9" fill="none" stroke="#e8ecf2" strokeWidth="6" />
                {fatias.map((f, i) => {
                  const ini = acumulado; acumulado += f.pct;
                  return <circle key={f.rotulo} cx="21" cy="21" r="15.9" fill="none" stroke={cores[i]} strokeWidth="6"
                    strokeDasharray={`${f.pct} ${100 - f.pct}`} strokeDashoffset={25 - ini} />;
                })}
              </svg>
              <div className="flex min-w-0 flex-col gap-1.5 text-[13px]">
                {fatias.map((f, i) => (
                  <div key={f.rotulo} className="grid grid-cols-[10px_minmax(0,1fr)_auto] items-center gap-2">
                    <i className="h-2.5 w-2.5 rounded-full" style={{ background: cores[i] }} />
                    <span className="min-w-0 [overflow-wrap:anywhere]">{f.rotulo}</span>
                    <b className="tabular-nums">{num(f.pct)}%</b>
                  </div>
                ))}
              </div>
            </Cartao>
          )}
          {resumo && resumo.grupos.length > 0 && (
            <Cartao testid="bolso-grupos">
              {resumo.grupos.map((g, i) => (
                <div key={g.rotulo} className="border-b border-[#e3e7ee] py-2 last:border-b-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="min-w-0 text-[14px] [overflow-wrap:anywhere]">{g.rotulo}</span>
                    <span className="whitespace-nowrap text-[15px] font-bold tabular-nums">{formatMoeda(g.valor)}</span>
                  </div>
                  <div className="text-[12px] text-[#6b7585]">{g.vsMedia != null ? `${num(g.vsMedia)}% da média dos 12 meses` : 'sem média'}</div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded bg-[#e8ecf2]">
                    <i className="block h-full rounded" style={{ width: `${Math.min(100, g.vsMedia ?? 0)}%`, background: cores[Math.min(i, 3)] }} />
                  </div>
                </div>
              ))}
            </Cartao>
          )}
          {resumo && resumo.grupos.length === 0 && <Cartao><div className="flex min-h-[44px] items-center text-[14px] text-[#6b7585]">Nada neste mês.</div></Cartao>}
        </>
      )}
    </div>
  );
}

/* ── Mais: as outras telas que o perfil já abre (as mesmas do computador) ───────────── */
function MaisDoBolso({ onIrPara }: { onIrPara: (s: V2Section) => void }) {
  const { clienteAtual, isAdmin } = useCliente();
  const perfil = clienteAtual?.perfil ?? null;
  const grupos = gruposVisiveis(perfil, isAdmin);
  return (
    <div className="flex flex-col gap-2.5" data-testid="bolso-mais">
      <div className="flex h-9 items-center text-[17px] font-extrabold">Mais</div>
      {grupos.map((g) => (
        <Cartao key={g.id}>
          <div className="pb-1 text-[12px] font-bold uppercase tracking-wide text-[#6b7585]">{g.label}</div>
          {secoesVisiveis(perfil, isAdmin, g).flatMap((s) => s.itens).map((i) => (
            <button key={i.id} type="button" onClick={() => onIrPara(i.id)}
              className="flex min-h-[44px] w-full items-center justify-between gap-2 border-t border-[#e3e7ee] text-left text-[14px] first:border-t-0">
              <span className="min-w-0 [overflow-wrap:anywhere]">{i.label}</span><ChevronRight className="h-5 w-5 shrink-0 text-[#6b7585]" aria-hidden />
            </button>
          ))}
        </Cartao>
      ))}
    </div>
  );
}
