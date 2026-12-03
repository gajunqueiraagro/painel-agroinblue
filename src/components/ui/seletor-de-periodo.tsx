/**
 * UI-PERIODO-01 (Gabriel 04/11/2026, mock ui-validar/periodo.html aprovado 09:33) — o COMPONENTE ÚNICO DE PERÍODO, modelo AgriWebb nas
 * cores do AGROinBLUE (o azul `primary` da casa):
 *   · um gatilho só (24 px, 11 px) com o período escolhido ("out/2026", "2026", "Safra 26/27 · jul/26–jun/27", "01/09/2026 – 15/10/2026");
 *   · o popup: os atalhos no topo (Este mês · Mês passado · Este ano · Último ano · Esta safra · Última safra · Últimos 12 meses ·
 *     Selecionar o ano · Redefinir) e, conforme o `modo`:
 *       `datas` — dois calendários lado a lado (Início | Fim), cada um com ‹ › de mês; 1º clique = início, 2º = fim;
 *       `mes`   — a grade dos 12 meses com ‹ › de ano (telas de UM mês);
 *       `ano`   — a grade dos anos;
 *   · "Aplicar" grava; "Cancelar" (ou Esc, ou clicar fora) deixa como estava.
 * A safra vem do cadastro (`useSafrasDoCliente`), pela atividade da tela; as regras moram em `lib/periodo/intervaloDeDatas.ts`.
 *
 * PERIODO-MESES-ANOS-01 (Gabriel 27/11, mock ui-validar/periodo-meses-anos.html aprovado 10:02) — no modo `datas`, 4 VISTAS no topo
 * (o `Segmentado` da casa): Dias (os 2 calendários) · Meses (grade 4×3 com ‹ ano ›) · Anos (do 1º ano com dado ao ano que vem) · Safras
 * (as safras do cadastro da PECUÁRIA). Em todas: 1º clique = início, 2º = fim (fora da ordem, as pontas se trocam); mês/ano/safra entram
 * INTEIROS. O popup tem UM tamanho nas 4 (o corpo de altura fixa): trocar de vista não move nada. Atalhos numa linha: Este mês · Próximo
 * mês · Mês passado · Este ano · Ano passado · 12 meses · Safra · Todos ("Todos" só onde a tela aceita sem período: `todos`). O "Selecionar
 * o ano" virou a vista Anos; o "Redefinir" foi para o rodapé. Telas `porMes` (DRE): sem a vista Dias. O período segue contínuo (de/ate).
 */
import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { Segmentado } from '@/components/ui/segmentado';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { useCliente } from '@/contexts/ClienteContext';
import { useSafrasDoCliente } from '@/hooks/useSafrasDoCliente';
import { hojeLocal } from '@/lib/datas/hojeLocal';
import {
  ANOS_POR_PAGINA, anosDaGrade, anosDaPagina, atalhosDoPeriodo, inicioDaPaginaDeAnos, cliqueNaPeca, cliqueNoDia, codigoCurto, dataCurta, gradeDoMes, intervaloDoAno, intervaloDoMes, marcaDaPeca,
  MESES_CURTOS, MESES_LONGOS, partes, nomePelasSafras, nomePeloAtalho, rotuloDasSafras, rotuloDoIntervalo, type AtividadeDaSafra, type Intervalo,
  type ModoDoPeriodo, type Rascunho, type SafraDoCadastro,
} from '@/lib/periodo/intervaloDeDatas';

const DIAS_DA_SEMANA = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
/* UI-PERIODO-01b (Gabriel 04/11 18:03) — COMPACTO, no tamanho do modelo AgriWebb: chips de 12 px em uma ou duas linhas; dias de 13 px numa
   casa de 32 × 28 px (largura FIXA: antes a casa esticava até 40 px e o popup ia a 560 × 347); mês/ano em 14 px; rodapé baixo (30 px).
   Os 2 calendários lado a lado: ~480 × 310 px. */
/* régua de fonte (UI-FONTES-REGUA-01): o chip do atalho a 11 px (era 12; o gate da combinada de 29/11 o cobrou ao ir para a linha nova).
   RÉGUA COMPACTA (D1, Chat 30/11 07:12) + Gabriel 07:38 ("o 'Todos' saindo da caixa"): fonte 10, altura 22, padding 6 — os 8 atalhos
   cabem NUMA linha dos 481 px, sem quebrar nem sair (o gate prende: `botoesDentro` na fileira) */
/* o compacto (420 px, chip 18 a 9,5 — o do Financeiro) leva os 8 atalhos NUMA linha; com 9+ (duas atividades), 2 linhas fixas. O de 481 px
   (chip 22 a 10, rótulos longos) tem SEMPRE 2 linhas fixas — era flex-wrap de altura variável; numa linha só o 'Safra' saía da fileira */
const ATALHOS_NUMA_LINHA = 8;
const CHIP = 'inline-flex h-[22px] flex-none items-center whitespace-nowrap rounded-full border px-[6px] text-[10px] leading-none';
const CHIP_LIGADO = 'border-primary bg-primary text-primary-foreground';
const CHIP_DESLIGADO = 'border-border bg-card hover:bg-muted';
/* PERIODO-POPUP-VISUAL-01 (Chat 02/12 14:40): "Este mês" e "Este ano" — os mais usados — em cinza mais escuro quando desligados (ligados = navy) */
const ATALHO_FORTE: ReadonlySet<string> = new Set(['este-mes', 'este-ano']);
const CHIP_DESLIGADO_FORTE = 'border-zinc-400 bg-zinc-200 font-semibold text-zinc-900 hover:bg-zinc-300';
interface MesDoCalendario { ano: number; mes0: number }
/** o mês somado (−1/+1), com a virada de ano */
const somarMes = (m: MesDoCalendario, n: number): MesDoCalendario => {
  const t = m.ano * 12 + m.mes0 + n;
  return { ano: Math.floor(t / 12), mes0: ((t % 12) + 12) % 12 };
};
const BOTAO_NAV = 'inline-flex h-[22px] w-[22px] items-center justify-center rounded-md text-muted-foreground hover:bg-muted';
/* DRE-LAYOUT-04 (Gabriel 09/11) — o calendário COMPACTO (`compacto`, só o DRE por ora): popup de 360 px (era 481), dias de 24 × 20 a 10 px
   (a fonte da régua), atalhos numa linha só (chips de 18 px a 9,5; "Últimos 12 meses" → "12 meses" e "Selecionar o ano" → "Ano…", o
   nome inteiro no `title`), rodapé de 26 px. As outras telas seguem no tamanho do UI-PERIODO-01b. */
/* Gabriel 30/11 07:38 (o Financeiro é este, o compacto): padding 4 e vão 2 — os 8 atalhos cabem nos 420 px; com 9+ a fileira tem 2 linhas fixas */
const CHIP_C = 'inline-flex h-[18px] flex-none items-center whitespace-nowrap rounded-full border px-[4px] text-[9.5px] leading-none';
/* PERIODO-MESES-ANOS-01 — os 8 atalhos cabem NUMA linha dos 420 px pelos rótulos curtos (o nome inteiro no `title`) */
const ROTULO_CURTO: Readonly<Record<string, string>> = { 'proximo-ano': 'Próx. ano', 'proximo-mes': 'Próx. mês', 'mes-passado': 'Mês pass.', 'ultimo-ano': 'Ano pass.' };
/* HOTFIX 02/12 (Gabriel 14:16) — no compacto o atalho de safra tem rótulo FIXO: "Safra" (um) ou "Safra Pec."/"Safra Lav." (dois, na fileira
   de 2 linhas); a safra inteira vai no `title`. Nenhum rótulo do compacto vem do cadastro. */
const SAFRA_CURTA: Readonly<Record<string, string>> = { 'esta-safra-pecuaria': 'Safra Pec.', 'esta-safra-agricultura': 'Safra Lav.' };
export const rotuloCompacto = (id: string, rotulo: string): string =>
  ROTULO_CURTO[id] ?? (id.startsWith('esta-safra-') ? (rotulo === 'Safra' ? 'Safra' : (SAFRA_CURTA[id] ?? 'Safra')) : rotulo);
const NOME_INTEIRO: Readonly<Record<string, string>> = { 'proximo-ano': 'Próximo ano', 'proximo-mes': 'Próximo mês', 'mes-passado': 'Mês passado', 'ultimo-ano': 'Ano passado' };
export type VistaDoPeriodo = 'dias' | 'meses' | 'anos' | 'safras';
const SO_PECUARIA: readonly AtividadeDaSafra[] = ['pecuaria'];
const VISTAS: readonly VistaDoPeriodo[] = ['dias', 'meses', 'anos', 'safras'];
const VISTAS_POR_MES: readonly VistaDoPeriodo[] = ['meses', 'anos', 'safras'];
const NOME_DA_VISTA: Readonly<Record<VistaDoPeriodo, string>> = { dias: 'Dias', meses: 'Meses', anos: 'Anos', safras: 'Safras' };
const DICA_DA_VISTA: Readonly<Record<VistaDoPeriodo, string>> = {
  dias: 'Escolher dia a dia nos 2 calendários', meses: 'Meses inteiros (pode atravessar o ano)', anos: 'Anos inteiros, de 01/01 a 31/12',
  safras: 'Safras inteiras, pelas datas do cadastro da pecuária',
};
/** a grade de 12 (meses, anos ou safras) — a mesma casa nas três; a página de anos/safras anda de 12 em 12 */
const CASA = 'h-[28px] rounded-md border text-[11px] font-semibold tabular-nums';
/* a casa do compacto a 28 px (régua do botão: até 28; era 30) — o corpo segue com a altura fixa dele, nada pula */
const CASA_C = 'h-[28px] rounded-md border text-[10.5px] font-semibold tabular-nums';
const pinturaDaCasa = (m: 'ponta' | 'entre' | null) => (m === 'ponta' ? CHIP_LIGADO : m === 'entre' ? 'border-primary/20 bg-primary/15' : CHIP_DESLIGADO);

export interface SeletorDePeriodoProps {
  valor: Intervalo | null;
  onChange: (i: Intervalo) => void;
  modo?: ModoDoPeriodo;
  /** as atividades da tela (os atalhos de safra); vazio = sem atalho de safra */
  atividades?: readonly AtividadeDaSafra[];
  /** o ano mais antigo com dado (a grade de anos começa nele); sem ele, os 5 anteriores */
  anoMaisAntigo?: number | null;
  /** o período do "Redefinir" (o padrão da tela) */
  padrao?: Intervalo;
  /** só para teste e bancada: o "hoje" fixo */
  hoje?: string;
  /** o rótulo do gatilho quando não há período ("Escolher datas" na CPR) */
  rotuloVazio?: string;
  /** telas de dado MENSAL (DRE): o clique no calendário escolhe o mês inteiro */
  porMes?: boolean;
  /** os atalhos que a tela não aceita (a DRE pecuária não tem mês solto: ['este-mes', 'mes-passado']) */
  atalhosOcultos?: readonly string[];
  /** a regra da tela para um atalho (a DRE pecuária: "Este ano" corrente vai até o mês fechado) */
  ajustarAtalho?: (id: string, i: Intervalo) => Intervalo;
  /** DRE-LAYOUT-04 — o popup compacto (360 px, dias de 24 × 20, atalhos numa linha) */
  compacto?: boolean;
  className?: string;
  testid?: string;
  /** PROD-LANC-FILTROS-01 — o GATILHO de quem usa o seletor por dentro (o "Personalizado…" da fita de meses): o painel é o MESMO
      (2 calendários + atalhos + Cancelar/Aplicar), só o botão que o abre é o de quem chama. Sem ele, o campo de sempre. */
  gatilho?: ReactElement;
  /** PROD-LANC-FILTROS-01 — nasce ABERTO (a fita monta o seletor só no clique do "Personalizado…") e avisa quando fecha */
  abertoInicial?: boolean;
  onFechar?: () => void;
  /** PERIODO-MESES-ANOS-01 — o atalho "Todos" (sem de/ate), só nas telas que aceitam sem período: `ativo` = a tela está sem período agora */
  todos?: { ativo: boolean; aoEscolher: () => void };
}

export function SeletorDePeriodo({
  valor, onChange, modo = 'datas', atividades = [], anoMaisAntigo = null, padrao, hoje: hojeFixo, rotuloVazio, className, testid = 'seletor-de-periodo',
  porMes = false, atalhosOcultos, ajustarAtalho, compacto = false, gatilho, abertoInicial = false, onFechar, todos,
}: SeletorDePeriodoProps) {
  const chip = compacto ? CHIP_C : CHIP;
  const hoje = hojeFixo ?? hojeLocal();
  const { clienteAtual } = useCliente();
  const { safras } = useSafrasDoCliente(clienteAtual?.id, atividades);
  /* a vista Safras: as safras do cadastro da PECUÁRIA (a definição de safra do pedido), da mais antiga à mais nova */
  const { safras: safrasPec } = useSafrasDoCliente(modo === 'datas' ? clienteAtual?.id : null, SO_PECUARIA);
  /* só a pecuária, também na tela: a leitura filtra no banco (`.in`), mas quem a imita (a bancada) traz as duas atividades e a grade
     mostrava "26/27" duas vezes */
  const gradeDeSafras = useMemo(() => safrasPec.filter((s) => s.atividade === 'pecuaria').sort((a, b) => a.de.localeCompare(b.de)), [safrasPec]);
  /* o nome do período: o do atalho; senão o da safra (ou faixa de safras) que ele é */
  const nomeDe = (i: Intervalo) => nomePeloAtalho(i, atalhos) ?? nomePelasSafras(i, gradeDeSafras);
  const atalhos = useMemo(() => atalhosDoPeriodo({ hoje, modo, safras, atividades })
    .filter((a) => !atalhosOcultos?.includes(a.id))
    .map((a) => (ajustarAtalho ? { ...a, intervalo: ajustarAtalho(a.id, a.intervalo) } : a)), [hoje, modo, safras, atividades, atalhosOcultos, ajustarAtalho]);
  const [aberto, setAberto] = useState(false);
  const [rascunho, setRascunho] = useState<Rascunho>({ de: null, ate: null, nome: null });
  const vistaInicial = (): VistaDoPeriodo => (modo === 'ano' ? 'anos' : modo === 'mes' || porMes ? 'meses' : 'dias');
  const [vista, setVista] = useState<VistaDoPeriodo>(vistaInicial);
  const [inicioDosAnos, setInicioDosAnos] = useState(() => inicioDaPaginaDeAnos(partes(hoje).ano));
  const [paginaDeSafras, setPaginaDeSafras] = useState(0);
  const [mesIni, setMesIni] = useState({ ano: partes(hoje).ano, mes0: partes(hoje).mes0 });
  const [mesFim, setMesFim] = useState(somarMes({ ano: partes(hoje).ano, mes0: partes(hoje).mes0 }, 1));
  const [anoDaGrade, setAnoDaGrade] = useState(partes(hoje).ano);

  /* abre com o período atual no rascunho e os calendários nos meses do início e do fim (o fim nunca no mesmo mês do início) */
  const mostrar = (i: { de: string | null; ate: string | null; nome?: string | null; todos?: boolean }) => {
    setRascunho({ de: i.de, ate: i.ate, nome: i.nome ?? null, todos: i.todos ?? false });
    const base = partes(i.de ?? hoje);
    setMesIni({ ano: base.ano, mes0: base.mes0 });
    const fim = i.ate ? partes(i.ate) : null;
    setMesFim(fim && (fim.ano !== base.ano || fim.mes0 !== base.mes0) ? { ano: fim.ano, mes0: fim.mes0 } : somarMes({ ano: base.ano, mes0: base.mes0 }, 1));
    setAnoDaGrade(base.ano);
  };
  const abrir = (sim: boolean) => {
    setAberto(sim);
    if (!sim) { onFechar?.(); return; }
    mostrar(todos?.ativo ? { de: null, ate: null, todos: true } : valor ? { ...valor, nome: nomeDe(valor) } : { de: null, ate: null });
    setVista(vistaInicial());
    /* as páginas de anos e de safras abrem na que tem o fim do período (ou hoje) */
    const fim = valor?.ate ?? hoje;
    setInicioDosAnos(inicioDaPaginaDeAnos(partes(fim).ano));
    setPaginaDeSafras(Math.max(0, Math.floor(Math.max(0, gradeDeSafras.findIndex((s) => s.de <= fim && fim <= s.ate)) / 12)));
  };
  /* o atalho só PREENCHE o rascunho; a vista fica onde está (nada pula) */
  const escolherAtalho = (i: Intervalo) => { mostrar(i); };
  const aplicar = () => {
    if (rascunho.todos && todos) { todos.aoEscolher(); setAberto(false); onFechar?.(); return; }
    if (!rascunho.de || !rascunho.ate) return;
    onChange({ de: rascunho.de, ate: rascunho.ate, nome: rascunho.nome });
    setAberto(false);
    onFechar?.();
  };
  /* nasce aberto: o mesmo preparo do clique (o rascunho com o período de agora e os calendários nos meses dele) */
  useEffect(() => { if (abertoInicial) abrir(true); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const largura = compacto ? 'w-[420px]' : modo === 'datas' ? 'w-[481px]' : 'w-[300px]';
  const casa = compacto ? CASA_C : CASA;
  /* a navegação ‹ título › das grades (meses: o ano; anos e safras: a página) — a mesma altura nas três */
  const navDaGrade = (titulo: string, voltar: (() => void) | null, avancar: (() => void) | null, rotulos: [string, string]) => (
    <div className="flex h-[22px] items-center justify-between">
      <button type="button" aria-label={rotulos[0]} disabled={!voltar} className={cn(BOTAO_NAV, 'disabled:opacity-30')} onClick={() => voltar?.()}><ChevronLeft className="h-3 w-3" /></button>
      <b className={compacto ? 'text-[11px]' : 'text-[12px]'}>{titulo}</b>
      <button type="button" aria-label={rotulos[1]} disabled={!avancar} className={cn(BOTAO_NAV, 'disabled:opacity-30')} onClick={() => avancar?.()}><ChevronRight className="h-3 w-3" /></button>
    </div>
  );
  const passo = (qual: string) => (
    <div className={cn('mt-1.5 h-[14px] whitespace-nowrap text-muted-foreground', compacto ? 'text-[9.5px]' : 'text-[10px]')} data-testid={`${testid}-passo`}>
      {rascunho.de && !rascunho.ate && !rascunho.todos ? `Agora ${qual} final` : `Clique ${qual} inicial e ${qual} final`}
    </div>
  );
  const pagina = <T,>(lista: readonly T[], k: number) => lista.slice(k * 12, k * 12 + 12);
  const vistaMeses = (
    <div className="px-2.5 pt-1" data-testid={`${testid}-meses`}>
      {navDaGrade(String(anoDaGrade), () => setAnoDaGrade((a) => a - 1), () => setAnoDaGrade((a) => a + 1), ['ano anterior', 'próximo ano'])}
      <div className="mt-1 grid grid-cols-4 gap-1.5">
        {MESES_CURTOS.map((rot, m0) => {
          const i = intervaloDoMes(anoDaGrade, m0);
          return (
            <button key={rot} type="button" data-mes={`${anoDaGrade}-${m0 + 1}`} onClick={() => setRascunho((r) => cliqueNaPeca(r, i))}
              className={cn(casa, pinturaDaCasa(marcaDaPeca(rascunho, i)))}>{rot}</button>
          );
        })}
      </div>
      {passo('no mês')}
    </div>
  );
  const pagAnos = anosDaPagina(inicioDosAnos);
  const vistaAnos = (
    <div className="px-2.5 pt-1" data-testid={`${testid}-anos`}>
      {navDaGrade(`${pagAnos[0]} – ${pagAnos[pagAnos.length - 1]}`, () => setInicioDosAnos((k) => k - ANOS_POR_PAGINA),
        () => setInicioDosAnos((k) => k + ANOS_POR_PAGINA), ['anos anteriores', 'próximos anos'])}
      <div className="mt-1 grid grid-cols-4 gap-1.5">
        {pagAnos.map((a) => {
          const i = intervaloDoAno(a);
          return <button key={a} type="button" data-ano={a} onClick={() => setRascunho((r) => cliqueNaPeca(r, i))} className={cn(casa, pinturaDaCasa(marcaDaPeca(rascunho, i)))}>{a}</button>;
        })}
      </div>
      {passo('no ano')}
    </div>
  );
  /* a safra: o 2º clique dá o NOME do período ("Safras 23/24 a 25/26 · jul/23–jun/26"), pelas duas safras das pontas */
  const cliqueNaSafra = (s: SafraDoCadastro) => setRascunho((r) => {
    const n = cliqueNaPeca(r, s);
    if (!n.de || !n.ate) return n;
    const a = gradeDeSafras.find((x) => x.de === n.de); const b = gradeDeSafras.find((x) => x.ate === n.ate);
    return a && b ? { ...n, nome: rotuloDasSafras(a, b) } : n;
  });
  const pagSafras = pagina(gradeDeSafras, paginaDeSafras);
  const vistaSafras = (
    <div className="px-2.5 pt-1" data-testid={`${testid}-safras`}>
      {navDaGrade(pagSafras.length ? `${codigoCurto(pagSafras[0])} – ${codigoCurto(pagSafras[pagSafras.length - 1])}` : 'Safras da pecuária',
        paginaDeSafras > 0 ? () => setPaginaDeSafras((k) => k - 1) : null,
        (paginaDeSafras + 1) * 12 < gradeDeSafras.length ? () => setPaginaDeSafras((k) => k + 1) : null, ['safras anteriores', 'próximas safras'])}
      {gradeDeSafras.length === 0
        ? <div className="mt-6 text-center text-[10px] text-muted-foreground">Nenhuma safra da pecuária no cadastro.</div>
        : (
          <div className="mt-1 grid grid-cols-4 gap-1.5">
            {pagSafras.map((s) => (
              <button key={s.id} type="button" data-safra={codigoCurto(s)} title={rotuloDasSafras(s, s)} onClick={() => cliqueNaSafra(s)}
                className={cn(casa, pinturaDaCasa(marcaDaPeca(rascunho, s)))}>{codigoCurto(s)}</button>
            ))}
          </div>
        )}
      {passo('na safra')}
    </div>
  );
  /* modo `ano` (telas de UM ano): a grade de anos de sempre, um clique = o ano */
  const gradeDeAnos = (
          <div className="px-2.5 pb-2 pt-2">
            <div className="grid grid-cols-4 gap-1.5">
              {anosDaGrade(hoje, anoMaisAntigo).map((a) => {
                const i = intervaloDoAno(a);
                return (
                  <button key={a} type="button" data-ano={a} onClick={() => setRascunho({ de: i.de, ate: i.ate, nome: null })}
                    className={cn('h-[28px] rounded-md border text-[12px] font-semibold', rascunho.de === i.de && rascunho.ate === i.ate ? CHIP_LIGADO : CHIP_DESLIGADO)}>
                    {a}
                  </button>
                );
              })}
            </div>
          </div>
  );
  const pronto = (!!rascunho.todos && !!todos) || (!!rascunho.de && !!rascunho.ate);

  return (
    <Popover open={aberto} onOpenChange={abrir}>
      <PopoverTrigger asChild>
        {gatilho ?? <button type="button" data-testid={testid}
          className={cn('inline-flex h-[24px] flex-none items-center gap-1.5 whitespace-nowrap rounded-md border border-border bg-card px-2 text-[11px] font-semibold hover:border-primary/60', className)}>
          <CalendarDays className="h-3 w-3 text-muted-foreground" />
          {valor ? rotuloDoIntervalo({ ...valor, nome: nomeDe(valor) }) : (rotuloVazio ?? 'Escolher período')}
        </button>}
      </PopoverTrigger>
      {/* o foco fica no gatilho ao abrir: o contorno de foco no 1º atalho parecia uma escolha. `data-painel-por-cima`: o popup cobre a tela
          DE PROPÓSITO (a exceção declarada do check:ui-cortes) — o que está embaixo dele não está "sob um botão" */}
      <PopoverContent align="start" side="bottom" sideOffset={4} className={cn('p-0', largura)} data-testid={`${testid}-popup`} data-painel-por-cima onOpenAutoFocus={(ev) => ev.preventDefault()}>
        {/* PERIODO-MESES-ANOS-01 — as vistas (só no modo datas): o Segmentado da casa, sempre no mesmo lugar */}
        {modo === 'datas' && (
          <div className={cn('flex items-center gap-2 bg-navy', compacto ? 'h-[28px] px-1.5' : 'h-[32px] px-2')} data-testid={`${testid}-faixa-vistas`}>
            <Segmentado<VistaDoPeriodo> altura={20} valor={vista} onEscolher={setVista} sobreNavy
              opcoes={(porMes ? VISTAS_POR_MES : VISTAS).map((v) => ({ valor: v, rotulo: <span data-vista={v}>{NOME_DA_VISTA[v]}</span>, title: DICA_DA_VISTA[v] }))} />
            <span className={cn('min-w-0 flex-1 truncate text-white/75', compacto ? 'text-[9.5px]' : 'text-[10px]')}>
              {{ dias: porMes ? 'o clique escolhe o mês inteiro' : 'clique no dia inicial e no final', meses: 'meses inteiros', anos: 'anos inteiros, de 01/01 a 31/12',
                safras: 'safras inteiras, pelo cadastro' }[vista]}
            </span>
          </div>
        )}
        {/* 8 atalhos cabem numa linha dos 481 px; com 9+ (duas atividades: "Safra · Pecuária" e "Safra · Lavoura") a fileira tem DUAS linhas de
            altura FIXA — decidido pela configuração da tela, nunca pelo estado (nada se desloca), e nenhum chip sai da caixa (`botoesDentro`) */}
        <div className={cn('flex gap-1 border-b border-border bg-muted/70', !compacto ? 'h-[54px] flex-wrap content-center items-center gap-[3px] px-2'
          : atalhos.length + (todos ? 1 : 0) > ATALHOS_NUMA_LINHA ? 'h-[46px] flex-wrap content-center items-center gap-[2px] px-1.5'
          : 'h-[26px] flex-nowrap items-center gap-[2px] px-1.5')}
          data-testid={`${testid}-atalhos`}>
          {atalhos.map((a) => (
            <button key={a.id} type="button" title={a.titulo ?? (compacto && ROTULO_CURTO[a.id] ? (NOME_INTEIRO[a.id] ?? a.rotulo) : undefined)} data-atalho={a.id}
              onClick={() => escolherAtalho(a.intervalo)}
              className={cn(chip, !rascunho.todos && rascunho.de === a.intervalo.de && rascunho.ate === a.intervalo.ate ? CHIP_LIGADO
                : ATALHO_FORTE.has(a.id) ? CHIP_DESLIGADO_FORTE : CHIP_DESLIGADO)}>
              {compacto ? rotuloCompacto(a.id, a.rotulo) : a.rotulo}
            </button>
          ))}
          {todos && (
            <button type="button" data-atalho="todos" title="Todos os períodos: sem filtro de data" onClick={() => mostrar({ de: null, ate: null, todos: true })}
              className={cn(chip, rascunho.todos ? CHIP_LIGADO : CHIP_DESLIGADO)}>Todos</button>
          )}
        </div>

        {/* o CORPO tem altura FIXA nas 4 vistas: trocar de vista não muda o tamanho do popup ("nada pula") */}
        {modo === 'datas' && (
          <div className={cn('relative', compacto ? 'h-[168px]' : 'h-[226px]')} data-testid={`${testid}-corpo`}>
            {vista === 'dias' && (
              <div className="grid h-full grid-cols-2">
                <CalendarioDoMes titulo="Início" m={mesIni} onMes={setMesIni} rascunho={rascunho} hoje={hoje} onDia={(d) => setRascunho((r) => cliqueNoDia(r, d, porMes))}
                  testid={`${testid}-cal-inicio`} compacto={compacto} />
                <CalendarioDoMes titulo="Fim" m={mesFim} onMes={setMesFim} rascunho={rascunho} hoje={hoje} onDia={(d) => setRascunho((r) => cliqueNoDia(r, d, porMes))}
                  testid={`${testid}-cal-fim`} borda compacto={compacto} />
              </div>
            )}
            {vista === 'meses' && vistaMeses}
            {vista === 'anos' && vistaAnos}
            {vista === 'safras' && vistaSafras}
          </div>
        )}

        {modo === 'mes' && (
          <div className="px-2.5 pb-2 pt-2">
            <div className="mb-1.5 flex h-[24px] items-center justify-between">
              <button type="button" aria-label="ano anterior" className={BOTAO_NAV} onClick={() => setAnoDaGrade((a) => a - 1)}><ChevronLeft className="h-3 w-3" /></button>
              <b className="text-[12px]">{anoDaGrade}</b>
              <button type="button" aria-label="próximo ano" className={BOTAO_NAV} onClick={() => setAnoDaGrade((a) => a + 1)}><ChevronRight className="h-3 w-3" /></button>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {MESES_CURTOS.map((rot, m0) => {
                const i = intervaloDoMes(anoDaGrade, m0);
                return (
                  <button key={rot} type="button" data-mes={`${anoDaGrade}-${m0 + 1}`} onClick={() => setRascunho({ de: i.de, ate: i.ate, nome: null })}
                    className={cn('h-[28px] rounded-md border text-[12px] font-semibold', rascunho.de === i.de && rascunho.ate === i.ate ? CHIP_LIGADO : CHIP_DESLIGADO)}>
                    {rot}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {modo === 'ano' && gradeDeAnos}

        <div className={cn('flex items-center gap-2 border-t border-border px-2', compacto ? 'h-[26px]' : 'h-[30px]')}>
          <span className={cn('min-w-0 flex-1 whitespace-nowrap text-muted-foreground', compacto ? 'text-[10px]' : 'text-[11px]')} data-testid={`${testid}-resumo`}>
            {rascunho.todos && todos ? <><b className="text-foreground">Todos</b> · sem filtro de data</>
              : rascunho.de && rascunho.ate
              ? <><b className="text-foreground">{rotuloDoIntervalo({ de: rascunho.de, ate: rascunho.ate, nome: rascunho.nome })}</b>
                {/* as datas só no modo datas (no de mês/ano o rótulo já diz tudo, e o popup é estreito); com nome (safra) o nome já traz os meses */}
                {modo === 'datas' && !rascunho.nome && <> · {dataCurta(rascunho.de)} a {dataCurta(rascunho.ate)}</>}</>
              : rascunho.de ? <>Início <b className="text-foreground">{dataCurta(rascunho.de)}</b> · escolha o fim</> : 'Escolha o início e o fim'}
          </span>
          {padrao && (
            <button type="button" data-atalho="redefinir" onClick={() => escolherAtalho(padrao)} title={`Voltar ao padrão da tela: ${rotuloDoIntervalo(padrao)}`}
              className={cn('flex-none text-muted-foreground hover:underline', compacto ? 'text-[10px]' : 'text-[11px]')}>Redefinir</button>
          )}
          <button type="button" onClick={() => abrir(false)} className="h-[22px] flex-none rounded-md border border-border bg-card px-2.5 text-[11px] font-semibold hover:bg-muted">Cancelar</button>
          <button type="button" disabled={!pronto} onClick={aplicar} data-testid={`${testid}-aplicar`}
            className="h-[22px] flex-none rounded-md bg-primary px-2.5 text-[11px] font-semibold text-primary-foreground disabled:opacity-50">Aplicar</button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** Um dos dois calendários (Início ou Fim): o mês com ‹ ›, os dias da semana e as 42 casas; a faixa escolhida pinta no azul da casa. */
function CalendarioDoMes({ titulo, m, onMes, rascunho, hoje, onDia, testid, borda = false, compacto = false }: {
  titulo: string; m: MesDoCalendario; onMes: (m: MesDoCalendario) => void; rascunho: Rascunho; hoje: string; onDia: (data: string) => void;
  testid: string; borda?: boolean; compacto?: boolean;
}) {
  const nav = compacto ? 'inline-flex h-[18px] w-[18px] items-center justify-center rounded-md text-muted-foreground hover:bg-muted' : BOTAO_NAV;
  return (
    <div className={cn(compacto ? 'px-1.5 pb-1 pt-0.5' : 'px-2 pb-1 pt-1', borda && 'border-l border-border')} data-testid={testid}>
      {/* o "Início"/"Fim" na mesma linha do mês (antes era uma linha a mais) */}
      <div className={cn('flex items-center gap-1', compacto ? 'h-[20px]' : 'h-[24px]')}>
        <button type="button" aria-label="mês anterior" className={nav} onClick={() => onMes(somarMes(m, -1))}><ChevronLeft className="h-3.5 w-3.5" /></button>
        <span className="flex min-w-0 flex-1 items-baseline justify-center gap-1.5 whitespace-nowrap">
          <span className={cn('text-muted-foreground', compacto ? 'text-[9.5px]' : 'text-[10px]')}>{titulo}</span>
          <b className={cn('font-semibold', compacto ? 'text-[11px]' : 'text-[14px]')}>{MESES_LONGOS[m.mes0]} {m.ano}</b>
        </span>
        <button type="button" aria-label="próximo mês" className={nav} onClick={() => onMes(somarMes(m, 1))}><ChevronRight className="h-3.5 w-3.5" /></button>
      </div>
      <div className={compacto ? 'grid grid-cols-[repeat(7,26px)] justify-center' : 'grid grid-cols-[repeat(7,32px)]'}>
        {DIAS_DA_SEMANA.map((d) => (
          <div key={d} className={cn('text-center text-muted-foreground', compacto ? 'h-[14px] text-[9.5px] leading-[14px]' : 'h-[16px] text-[10px] leading-[16px]')}>
            {compacto ? d.slice(0, 1) : d}
          </div>
        ))}
        {gradeDoMes(m.ano, m.mes0).map((c) => {
          const ponta = c.doMes && (c.data === rascunho.de || c.data === rascunho.ate);
          const entre = c.doMes && !!rascunho.de && !!rascunho.ate && c.data > rascunho.de && c.data < rascunho.ate;
          return (
            <button key={c.data} type="button" data-dia={c.data} onClick={() => onDia(c.data)}
              className={cn('rounded-[5px] tabular-nums', compacto ? 'h-[20px] w-[26px] text-[10px]' : 'h-[28px] w-[32px] text-[13px]',
                !c.doMes && 'text-muted-foreground/40', c.data === hoje && 'ring-1 ring-inset ring-primary/50',
                entre && 'rounded-none bg-primary/15', ponta ? 'bg-primary text-primary-foreground' : 'hover:bg-muted')}>
              {c.dia}
            </button>
          );
        })}
      </div>
    </div>
  );
}
