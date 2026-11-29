import { useState, useEffect, useCallback, useMemo } from 'react';
import { CabecalhoDaTela } from '@/components/ui/cabecalho-da-tela';
import { fonteDoNomeDoCard, nomesAteOito } from '@/lib/fechamento/nomesAteOito';
import { CLASSE_LINHA_PRESA, medirTopo, soNaPrimeiraLeitura } from '@/lib/fechamento/rolagemDoFechamento';
import { MasterLockBanner } from '@/components/MasterLockBanner';
import { ArrowLeft, CheckCircle, AlertTriangle, Lock, Unlock, Pencil, BarChart3, Activity, Map as MapIcon, RefreshCw, FileDown, Layers } from 'lucide-react';
import { ExportarMesDialog } from '@/components/caderno/ExportarMesDialog';
import { usePeriodoDaTela, type PeriodoControlado } from '@/hooks/usePeriodoDaTela';
import { ResumoPorAtividade } from '@/components/resumoAtividade/ResumoPorAtividade';
import { usePastos, isPastoAtivoNoMes, pastosAtivosNoMes, piquetesNoMes, type Pasto } from '@/hooks/usePastos';
import { uaHaDoMes as uaHaDoLote } from '@/lib/fechamento/lotacaoDoLote';
import { useFechamento, type FechamentoPasto, type FechamentoItem } from '@/hooks/useFechamento';
import { useFazenda, GLOBAL_FAZENDA } from '@/contexts/FazendaContext';
import { useAuth } from '@/contexts/AuthContext';
import { usePermissions } from '@/hooks/usePermissions';
import { useLancamentos } from '@/hooks/useLancamentos';
import { Badge } from '@/components/ui/badge';
import { FechamentoFitaMeses } from '@/components/FechamentoFitaMeses';
import { FechamentoGlobalResumo } from '@/components/FechamentoGlobalResumo';
import { useFechamentoGlobal } from '@/hooks/useFechamentoGlobal';
import { Button, buttonVariants } from '@/components/ui/button';
import { BotaoDocumentosDoMes } from '@/components/pecuaria/BotaoDocumentosDoMes';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { formatAnoMes } from '@/lib/dateUtils';
import { MESES_COLS } from '@/lib/calculos/labels';
import { isPastoPecuario, isPastoOperacional, getTipoUsoEfetivo, isPastoDivergencia, DIV_CURTA } from '@/lib/classificacaoArea';
import { grupoDoTipoUso } from '@/lib/pastos/tiposUso';
import { ligacaoDoMes, textoDaLigacao } from '@/lib/lotes/ligacaoDoLote';
import { useCliente } from '@/contexts/ClienteContext';
import { useSafrasLavoura, useAreasPorPastoNaJanela } from '@/hooks/useAreaPlantada';
import { safrasQueCobremOMes, labelDaCultura } from '@/lib/agri/areaPlantada';
import { pastosDoFechamentoNoMes, useLoteDoMes } from '@/hooks/useLoteDoMes';
import { useLotesDaFazenda } from '@/hooks/useLotesDaFazenda';
import { loteDoPopup } from '@/lib/lotes/loteDoPasto';
import { useFaixaDoFechamento } from '@/hooks/useFaixaDoFechamento';
import { VeuDoCarregando } from '@/components/marca/Atualizando';
import { FaixaDoFechamento } from '@/components/fechamento/FaixaDoFechamento';
import type { EtapaDoFechamento } from '@/lib/fechamento/faixaDoFechamento';
import { useModalDoPasto } from '@/hooks/useModalDoPasto';
import { Segmentado } from '@/components/ui/segmentado';
import { MapaDoFechamento } from '@/components/fechamento/MapaDoFechamento';
import { CHAVE_DA_VISTA, gravarVista, lerVista, type VistaDoFechamento } from '@/lib/fechamento/vistaDoFechamento';
import { propostosComoVedado, resumoDoGrupo } from '@/lib/fechamento/loteNoGrupo';
import { comAreaDoMes, useAreaDosPastosNoMes } from '@/lib/pastos/areaDoPastoNoMes';
import { useReclassificacaoState, ReclassificacaoFormFields } from '@/components/ReclassificacaoForm';
import { ReclassificacaoResumoPanel } from '@/components/ReclassificacaoResumoPanel';
import { MapaRebanhoImportDialog, type MapaItem } from '@/components/MapaRebanhoImportDialog';
import { calcUA } from '@/lib/calculos/zootecnicos';
import { formatNum } from '@/lib/calculos/formatters';
import { PopupDoPasto, type DadosDoPopupDoPasto } from '@/components/fechamento/PopupDoPasto';
import { ERROS_REGENERAR, somarFamilias } from '@/lib/pastos/regenerarArea';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { fraseValorRebanhoReabriuComOMes, reabrirValorRebanhoComOMes } from '@/lib/fechamento/travaDoP2';
import { gerarSugestoes, type Sugestao } from '@/lib/calculos/sugestoesConciliacao';
import { useZootCategoriaMensal } from '@/hooks/useZootCategoriaMensal';
import { useRebanhoOficial } from '@/hooks/useRebanhoOficial';

/* ── Colunas de categorias ── */
const CAT_COLS = [
  { codigo: 'mamotes_m', sigla: 'MM', nome: 'Mamotes M' },
  { codigo: 'desmama_m', sigla: 'DM', nome: 'Desmama M' },
  { codigo: 'garrotes', sigla: 'G', nome: 'Garrotes' },
  { codigo: 'bois', sigla: 'B', nome: 'Bois' },
  { codigo: 'touros', sigla: 'T', nome: 'Touros' },
  { codigo: 'mamotes_f', sigla: 'MF', nome: 'Mamotes F' },
  { codigo: 'desmama_f', sigla: 'DF', nome: 'Desmama F' },
  { codigo: 'novilhas', sigla: 'N', nome: 'Novilhas' },
  { codigo: 'vacas', sigla: 'V', nome: 'Vacas' },
];

/* ── Status de conciliação por pasto ── */
type PastoStatusConcil = 'nao_iniciado' | 'em_edicao' | 'inconsistente' | 'conciliado' | 'fechado';

// Cor regra:
//   - fechado     → verde (oficial, único caso de verde)
//   - conciliado  → amarelo (rascunho com itens batendo, NÃO fechado oficialmente)
//   - inconsistente → laranja (rascunho com divergência)
//   - em_edicao   → azul (em edição)
//   - nao_iniciado → cinza/neutro
/* FECH-TOPO-COMPACTO-01 — os botões do topo: 22px, ícone + rótulo curto a 11px (o nome inteiro no `title`); "Ajustar" em âmbar, o resto
   neutro. FECH-TOPO-02: em 2 colunas à direita da tabela, cada botão a largura da coluna (rótulo à esquerda). Abaixo de 1100px, 10px (o
   caso real NJ "Documentos 11" passava 3px a 1024 e a 135%: medido com 10px e a folga do grid: sobram 16px a 1024 e 2px a 135%) */
const BOTAO_DA_BARRA = 'h-[22px] w-full justify-start gap-1 px-1.5 text-[11px] font-semibold max-[1099px]:px-1 max-[1099px]:text-[10px]';
/* o lugar de um botão que não se aplica (sem o destino; o PDF no Global): a MESMA caixa do botão, invisível e sem ser botão */
const LUGAR_DO_BOTAO = `${buttonVariants({ variant: 'outline', size: 'sm', className: BOTAO_DA_BARRA })} invisible`;
/* FECH-TOPO-02 — abaixo de 1.100px de janela a coluna de botões não cabe ao lado da tabela com os ícones (medido: a 1.024 a linha pedia
   708px em 690): fica só o rótulo curto; abaixo de 1.000 (1.240 com zoom de 135% = 919) os botões vão para 1 coluna */
const ICONE_DA_BARRA = 'h-3 w-3 max-[1099px]:hidden';
const BOTAO_AMBAR = 'border-amber-400 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30';

const STATUS_CARD_CLASSES: Record<PastoStatusConcil, string> = {
  nao_iniciado: 'bg-muted/50 border-border',
  em_edicao: 'bg-blue-50 dark:bg-blue-950/30 border-blue-300 dark:border-blue-700',
  inconsistente: 'bg-orange-50 dark:bg-orange-950/30 border-orange-400 dark:border-orange-600',
  conciliado: 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700',
  fechado: 'bg-emerald-100 dark:bg-emerald-900/40 border-emerald-500 dark:border-emerald-500',
};

const STATUS_ICON: Record<PastoStatusConcil, string> = {
  nao_iniciado: '○',
  em_edicao: '…',
  inconsistente: '!',
  conciliado: '⏳',
  fechado: '✓',
};

const STATUS_ICON_COLOR: Record<PastoStatusConcil, string> = {
  nao_iniciado: 'text-muted-foreground',
  em_edicao: 'text-blue-600 dark:text-blue-400',
  inconsistente: 'text-orange-600 dark:text-orange-400',
  conciliado: 'text-amber-700 dark:text-amber-400',
  fechado: 'text-emerald-700 dark:text-emerald-300',
};

interface PastoResumo {
  totalCabecas: number;
  pesoMedio: number | null;
  uaHa: number | null;
  uaTotal: number;
  catBreakdown: { codigo: string; sigla: string; qty: number; pesoMedio: number | null }[];
  lotacaoKgHa: number | null;
}

interface Props {
  filtroAnoInicial?: string;
  filtroMesInicial?: number;
  onBackToConciliacao?: () => void;
  onNavigateToReclass?: (filtro?: { ano: string; mes: number }) => void;
  onNavigateToValorRebanho?: (filtro: { ano: string; mes: number }) => void;
  onNavigateToConferenciaGmd?: (filtro: { ano: string; mes: number }) => void;
  onNavigateToMapaPastos?: (filtro: { ano: string; mes: number }) => void;
  /* PR-V2-VOLTAR-ORIGEM-01 — volta GENERICA a origem, distinta de
     onBackToConciliacao: aquele e destino NOMEADO ("Voltar para Conciliação de
     Categoria") e continua no rodape. Os dois parecem diferentes porque sao. */
  onBack?: () => void;
  /* FECH-MES-SELECIONADO-01 — o ano/mês do shell (V2Index): com eles a tela não guarda mês próprio (usePeriodoDaTela). */
  periodo?: PeriodoControlado['periodo'];
  onPeriodoChange?: PeriodoControlado['onPeriodoChange'];
  /* FECH-P2-TRAVA-AVISO-01 — ida ao Valor do Rebanho do mês para reabri-lo; `pastoId` = o pasto que estava aberto (a volta o reabre) */
  onReabrirValorRebanho?: (alvo: { ano: string; mes: number; pastoId: string | null }) => void;
  /** a volta do Valor do Rebanho: o pasto a reabrir quando os cards do mês chegarem */
  pastoParaAbrir?: string | null;
  onPastoParaAbrirConsumido?: () => void;
  /** FECH-FAIXA-01 — as etapas da faixa do fechamento que abrem as outras telas do mês (sem a função, a etapa é só texto) */
  etapasDoFechamento?: Partial<Record<EtapaDoFechamento, () => void>>;
}

const FECHAMENTO_GLOBAL_MARKER = 'fechamento_global_administrativo';

/** Uma linha de card como o selo do ano a le: o card e o pasto dono dele. */
export type LinhaSeloMes = {
  ano_mes: string;
  status: string;
  pastos: {
    ativo: boolean;
    tipo_uso: string | null;
    data_inicio: string | null;
    data_fim: string | null;
  } | null;
};

/**
 * O selo de cada mes da regua do ano, a partir dos cards do ano.
 *
 * ⚠ O SELO E O GRAVADOR PRECISAM DA MESMA REGUA. O selo contava TODO card do mes; o
 * gravador so cria card para pasto ativo no mes. Um card orfao — de pasto encerrado
 * antes daquele mes — entrava na conta e, se estivesse em rascunho, pintava de
 * 'rascunho' um mes cujos pastos estavam todos fechados. Foi o que apareceu em
 * 04/09/2026: 19 cards em rascunho para pastos fora do periodo, e nenhum deles
 * fechavel pela tela, porque a tela nem lista o pasto. O mes ficava impossivel de
 * fechar por causa de um card que ninguem via.
 *
 * Card de pasto que nao existia no mes nao conta — nem no total, nem nos fechados.
 */
export function resumirStatusPorMes(
  linhas: LinhaSeloMes[],
): Record<number, 'fechado' | 'rascunho' | 'vazio'> {
  const grouped: Record<number, { total: number; fechados: number }> = {};
  linhas.forEach(r => {
    const m = parseInt(String(r.ano_mes).substring(5, 7));
    if (isNaN(m)) return;
    const p = r.pastos;
    if (!p) return;
    if (isPastoDivergencia(p.tipo_uso)) return;
    if (pastosAtivosNoMes([p], r.ano_mes).length === 0) return;
    if (!grouped[m]) grouped[m] = { total: 0, fechados: 0 };
    grouped[m].total++;
    if (r.status === 'fechado') grouped[m].fechados++;
  });
  const result: Record<number, 'fechado' | 'rascunho' | 'vazio'> = {};
  for (let m = 1; m <= 12; m++) {
    const g = grouped[m];
    if (!g || g.total === 0) result[m] = 'vazio';
    else if (g.fechados === g.total) result[m] = 'fechado';
    else result[m] = 'rascunho';
  }
  return result;
}

const normalizeTipoUso = (tipoUso?: string) => {
  if (!tipoUso) return '';
  return tipoUso.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
};

/* Classificação de áreas centralizada em @/lib/classificacaoArea.ts */

/* ── GMD color ── */
function gmdColor(gmd: number | null): string {
  if (gmd == null) return 'text-muted-foreground';
  if (gmd < 0.3) return 'text-red-600 dark:text-red-400';
  if (gmd < 0.6) return 'text-amber-600 dark:text-amber-400';
  return 'text-emerald-600 dark:text-emerald-400';
}

export function FechamentoTab({ filtroAnoInicial, filtroMesInicial, onBackToConciliacao, onNavigateToReclass, onNavigateToValorRebanho, onNavigateToConferenciaGmd, onNavigateToMapaPastos, onBack, periodo, onPeriodoChange, pastoParaAbrir, onPastoParaAbrirConsumido, etapasDoFechamento }: Props = {}) {
  const { isGlobal, fazendaAtual, fazendas, setFazendaAtual } = useFazenda();
  const { clienteAtual } = useCliente();
  const { canEdit } = usePermissions();

  const { pastos: pastosDeHoje, categorias } = usePastos();
  const { lancamentos, saldosIniciais, adicionarLancamento } = useLancamentos();
  const { fechamentos, loading, loadFechamentos, criarFechamento, loadItens, salvarItens, fecharPasto, copiarMesAnterior } = useFechamento();
  const { user } = useAuth();

  const anosDisp = useMemo(() => {
    const set = new Set<string>();
    const curYear = new Date().getFullYear();
    for (let y = curYear; y >= curYear - 3; y--) set.add(String(y));
    lancamentos.forEach(l => { try { set.add(l.data.substring(0, 4)); } catch {} });
    saldosIniciais.forEach(s => set.add(String(s.ano)));
    return Array.from(set).sort().reverse();
  }, [lancamentos, saldosIniciais]);

  const anoInicial = filtroAnoInicial || String(new Date().getFullYear());
  const mesDefault = filtroMesInicial || (Number(anoInicial) === new Date().getFullYear() ? new Date().getMonth() + 1 : 12);
  const { ano: anoFiltro, setAno: setAnoFiltro, mes: mesFiltro, setMes: setMesFiltro } =
    usePeriodoDaTela({ periodo, onPeriodoChange }, { ano: anoInicial, mes: mesDefault });
  const anoNum2 = Number(anoFiltro);
  const anoMes = `${anoFiltro}-${String(mesFiltro).padStart(2, '0')}`;
  /* PASTO-AREA-OFICIAL-02b — a área de cada pasto é a DO MÊS escolhido (`fn_pastos_area_do_mes`: mês fechado = a congelada; senão a
     vigência), não a de hoje do cadastro: o card (UA/ha, kg/ha, "X ha"), o modal do pasto, o resumo Global e o Resumo por Atividade
     leem estes `pastos`. Lê dez do ano anterior + o ano de uma vez (as colunas "mês a mês" do Resumo usam `areaDoAno`); enquanto não lê, vale a de hoje.
     (Os nomes `fazendasDaArea`/`areaDe` mais abaixo são da fatia 3 do Code 1 — a leitura do mês para o lote no grupo.) */
  const fazendasDoAno = useMemo(() => (isGlobal ? fazendas.map(f => f.id) : fazendaAtual ? [fazendaAtual.id] : []), [isGlobal, fazendas, fazendaAtual]);
  const { areaDe: areaDoAno } = useAreaDosPastosNoMes(fazendasDoAno, `${Number(anoFiltro) - 1}-12`, `${anoFiltro}-12`);
  const pastos = useMemo(() => comAreaDoMes(pastosDeHoje, anoMes, areaDoAno), [pastosDeHoje, areaDoAno, anoMes]);

  /* FECH-GLOBAL-RESUMO-01 — em Global a tela mostra o resumo por fazenda (só lê quando está em Global). Clicar numa fazenda
     troca a fazenda do contexto e esta MESMA tela abre nela, no mesmo ano e mês (o estado é deste componente); "← Global"
     (FECH-AREA-GLOBAL-LAYOUT-01 D2, era "← Resumo")
     só aparece para quem veio do resumo e volta ao Global sem passar pelo seletor de fazenda. */
  const resumoGlobal = useFechamentoGlobal({ enabled: isGlobal, fazendas, pastos, ano: Number(anoFiltro), mes: mesFiltro });
  const [veioDoResumo, setVeioDoResumo] = useState(false);
  const abrirFazendaDoResumo = (fazendaId: string) => {
    const f = fazendas.find(x => x.id === fazendaId);
    if (!f) return;
    setVeioDoResumo(true);
    setFazendaAtual(f);
  };
  const voltarAoResumo = () => { setVeioDoResumo(false); setFazendaAtual(GLOBAL_FAZENDA); };
  /* Chegou ao Global por outro caminho (o seletor lateral): a marca "veio do resumo" não vale mais. */
  useEffect(() => { if (isGlobal) setVeioDoResumo(false); }, [isGlobal]);

  /**
   * A LAVOURA DO MÊS VEM DA SAFRA, NÃO DO FECHAMENTO — AGRI-AREA-POR-SAFRA-01.
   *
   * ⚠ O CARD AGRÍCOLA MOSTRAVA "—", sempre, em todo mês: ele lê `resumo.totalCabecas`, e num
   * talhão de amendoim não há cabeça nenhuma. Parecia pasto por lançar, e era o que fazia o
   * operador reabrir o modal a cada mês para "cadastrar de novo" o que já estava cadastrado.
   * ⚠ A ÁREA NÃO TEM MÊS. Ela vale da semeadura à colheita, e o mês só serve para escolher a
   * safra cuja janela o contém — por isso o card de novembro mostra o que foi digitado em
   * outubro: é o mesmo dado, não uma cópia.
   */
  const { safras: safrasLavoura } = useSafrasLavoura(clienteAtual?.id ?? null);
  const idsSafraDaJanela = useMemo(
    () => safrasQueCobremOMes(safrasLavoura, anoMes).map(sf => sf.id),
    [safrasLavoura, anoMes]);
  const areaLavouraPorPasto = useAreasPorPastoNaJanela(idsSafraDaJanela);

  // FONTE OFICIAL: view zootécnica para saldo por movimentações (conciliação)
  const { data: viewDataForConcil } = useZootCategoriaMensal({ ano: anoNum2, cenario: 'realizado' });
  // Fonte oficial (com overlay de fechamento) para GMD e produção biológica.
  const { rawCategorias: rebanhoRows } = useRebanhoOficial({ ano: anoNum2, cenario: 'realizado' });

  useEffect(() => {
    if (filtroAnoInicial) setAnoFiltro(filtroAnoInicial);
    if (filtroMesInicial) setMesFiltro(filtroMesInicial);
  }, [filtroAnoInicial, filtroMesInicial]);

  const [itensMap, setItensMap] = useState<Map<string, FechamentoItem[]>>(new Map());
  const [confirmBulkOpen, setConfirmBulkOpen] = useState(false);
  const [bulkClosing, setBulkClosing] = useState(false);
  const [showResumoAtividades, setShowResumoAtividades] = useState(false);
  /* CADERNO-CAMPO-01 peça 1: o "Exportar mês" (o caderno de campo preenchido, de uma fazenda) */
  const [exportarMesAberto, setExportarMesAberto] = useState(false);
  /* MAPA-LOTES-01 (C2) — "Cards | Mapa": a escolha fica no navegador; sem ela, Cards */
  const [vista, setVista] = useState<VistaDoFechamento>(() => lerVista(() => window.localStorage.getItem(CHAVE_DA_VISTA)));
  const escolherVista = (v: VistaDoFechamento) => { setVista(v); gravarVista(() => window.localStorage.setItem(CHAVE_DA_VISTA, v)); };
  const [confirmBulkReopenOpen, setConfirmBulkReopenOpen] = useState(false);
  // Pré-checagem: pastos vazios sem tipo_uso_mes definido
  const [vazioCheckOpen, setVazioCheckOpen] = useState(false);
  const [pastosVaziosIds, setPastosVaziosIds] = useState<string[]>([]);
  const [marcandoVedado, setMarcandoVedado] = useState(false);
  const [verificandoVazios, setVerificandoVazios] = useState(false);
  const [bulkReopening, setBulkReopening] = useState(false);
  const [showReclassModal, setShowReclassModal] = useState(false);
  const [showMapaImport, setShowMapaImport] = useState(false);
  const [confirmRegenerarOpen, setConfirmRegenerarOpen] = useState(false);
  const [regenerandoArea, setRegenerandoArea] = useState(false);

  // Auto-abre o modal "Importar Mapa IA" quando navegado via card "por Foto" no LancarZooHub.
  useEffect(() => {
    if (isGlobal) return;
    try {
      if (sessionStorage.getItem('fechamento:autoOpenMapaImport') === '1') {
        sessionStorage.removeItem('fechamento:autoOpenMapaImport');
        setShowMapaImport(true);
      }
    } catch { /* ignore */ }
  }, [isGlobal]);
  const [statusPorMes, setStatusPorMes] = useState<Record<number, 'fechado' | 'rascunho' | 'vazio'>>({});

  useEffect(() => {
    if (!fazendaAtual?.id || fazendaAtual.id === '__global__') {
      setStatusPorMes({});
      return;
    }
    supabase
      .from('fechamento_pastos')
      .select('ano_mes, status, pastos!inner(ativo, tipo_uso, data_inicio, data_fim)')
      .eq('fazenda_id', fazendaAtual.id)
      .eq('pastos.ativo', true)
      .neq('pastos.tipo_uso', 'divergencia')
      .like('ano_mes', `${anoFiltro}-%`)
      .then(({ data }) => {
        if (!data) return;
        setStatusPorMes(resumirStatusPorMes(data as unknown as LinhaSeloMes[]));
      });
  }, [fazendaAtual?.id, anoFiltro, fechamentos]);

  useEffect(() => { loadFechamentos(anoMes); }, [anoMes, loadFechamentos]);

  // Load items for all fechamentos
  useEffect(() => {
    const loadAll = async () => {
      const map = new Map<string, FechamentoItem[]>();
      await Promise.all(fechamentos.map(async (f) => {
        const items = await loadItens(f.id);
        map.set(f.id, items);
      }));
      setItensMap(map);
    };
    if (fechamentos.length > 0) loadAll();
    else setItensMap(new Map());
  }, [fechamentos, loadItens]);

  const pastosAtivos = useMemo(() => pastosDoFechamentoNoMes(pastos, anoMes), [pastos, anoMes]);
  /* L1 (c) — "Itens com lote N/M" (Chat 14:12): itens com cabeça do mês que têm lote (sem divergência e lavoura, que não levam lote); nunca bloqueia fechar */
  const ligacaoDosLotes = useMemo(() => textoDaLigacao(ligacaoDoMes(pastosAtivos.flatMap(p => {
    const f = fechamentos.find(x => x.pasto_id === p.id);
    const t = f?.tipo_uso_mes || p.tipo_uso;
    if (!f || t === 'divergencia' || grupoDoTipoUso(t) === 'agricultura') return [];
    return [itensMap.get(f.id) ?? []];
  }))), [pastosAtivos, fechamentos, itensMap]);
  /* POPUP-ORIGINAL-COR — o lote do pasto no popup: os lotes da fazenda pelo MESMO leitor do modal (o texto é o do campo Lote) */
  const lotesDaFazenda = useLotesDaFazenda(fazendaAtual?.id && fazendaAtual.id !== '__global__' ? fazendaAtual.id : null, anoMes);
  /* FECH-FAIXA-01 — a faixa do fechamento acompanha os cards desta tela (cada Fechar conta na hora, sem reler) */
  const cardsDoMesDaFaixa = useMemo(() => fechamentos.filter(f => f.ano_mes === anoMes), [fechamentos, anoMes]);
  const faixaDoMes = useFaixaDoFechamento(anoMes, cardsDoMesDaFaixa);
  /* FECH-PASTO-UNIDADE-01 — o card é do PASTO; os piquetes dele no mês viram o selo "N piquetes" (e, no mapa, o polígono do piquete é do pai) */
  const piquetesDoMes = useMemo(() => piquetesNoMes(pastos, anoMes), [pastos, anoMes]);
  const paiDoPiquete = useMemo(() => new Map([...piquetesDoMes].flatMap(([pai, piqs]) => piqs.map(q => [q.id, pai] as const))), [piquetesDoMes]);
  /* FECH-TOPO-02 acerto 2 (Chat 07/11 21:55) — o popup do card fica DENTRO da área da tela: o limite da colisão é a página (à direita
     do menu lateral), não a janela; o Radix vira/desliza para o lado que couber */
  const [areaDaTela, setAreaDaTela] = useState<HTMLDivElement | null>(null);
  /* FECH-ROLAGEM-02 (1) — o cabeçalho fixo é medido: a linha "Cards | Mapa" fica presa logo abaixo dele */
  const [topoFixo, setTopoFixo] = useState<HTMLDivElement | null>(null);
  useEffect(() => medirTopo(topoFixo), [topoFixo]);
  /* FECH-TOPO-02 — a "Divergência do Campeiro" não é pasto: fora do mapa e da faixa "Sem desenho no mapa" (lista estável: o mapa só se
     redesenha quando ela muda) */
  const pastosDoMapa = useMemo(() => pastosAtivos.filter(p => !isPastoDivergencia(p.tipo_uso)), [pastosAtivos]);

  const getFechamento = useCallback(
    (pastoId: string) => fechamentos.find(f => f.pasto_id === pastoId) || null,
    [fechamentos]
  );

  /* ── FECH-ROTACAO-01 fatia 3 — o grupo de pastejo no Fechamento ──────────────────────────────────────────────────────────
     Os grupos ativos da fazenda, a lotação do mês pela `fn_lotacao_do_mes` (rateio por área; sem alocação = a conta de hoje) e
     onde cada lote esteve (`fechamento_alocacoes`). Relidos quando os cards do mês mudam (o modal fecha → loadFechamentos). */
  const fazendaDoMes = fazendaAtual && fazendaAtual.id !== '__global__' ? fazendaAtual.id : null;
  const { lotacaoDoMes, alocacoesDoMes, membrosPorGrupo, impedidosDoMes, recebeDe, paraLote, contextoDoLote, areaDe: areaDoMesDoLote } = useLoteDoMes(fazendaDoMes, anoMes, pastosAtivos, fechamentos);
  const modalDoPasto = useModalDoPasto({
    anoMes, fechamentos, categorias,
    lote: { contextoDoLote, areaDe: areaDoMesDoLote }, acoes: { criarFechamento, fecharPasto, copiarMesAnterior },
    aoFechar: () => { loadFechamentos(anoMes); },
    rotuloDaFazenda: (id) => fazendas.find(f => f.id === id)?.codigo ?? '',
  });
  /** a grade em segmentos: pasto solto, ou o grupo inteiro numa moldura (no lugar do 1º membro) */
  const segmentosDaGrade = useMemo(() => {
    const feitos = new Set<string>();
    const segs: ({ tipo: 'pasto'; pasto: Pasto } | { tipo: 'grupo'; id: string; nome: string; membros: Pasto[] })[] = [];
    for (const p of pastosAtivos) {
      const g = p.grupo_id ? membrosPorGrupo.get(p.grupo_id) : undefined;
      if (!g || !p.grupo_id) { segs.push({ tipo: 'pasto', pasto: p }); continue; }
      if (feitos.has(p.grupo_id)) continue;
      feitos.add(p.grupo_id);
      segs.push({ tipo: 'grupo', id: p.grupo_id, nome: g.nome, membros: g.membros });
    }
    return segs;
  }, [pastosAtivos, membrosPorGrupo]);

  const getResumo = useCallback((fech: FechamentoPasto | null, pasto: Pasto): PastoResumo => {
    if (!fech) return { totalCabecas: 0, pesoMedio: null, uaHa: null, uaTotal: 0, catBreakdown: [], lotacaoKgHa: null };
    const items = itensMap.get(fech.id) || [];
    const totalCab = items.reduce((s, i) => s + i.quantidade, 0);
    const comPeso = items.filter(i => i.quantidade > 0 && i.peso_medio_kg);
    const pesoMedio = comPeso.length > 0
      ? comPeso.reduce((s, i) => s + (i.peso_medio_kg || 0) * i.quantidade, 0) / comPeso.reduce((s, i) => s + i.quantidade, 0)
      : null;
    let uaTotal = 0;
    items.forEach(i => { uaTotal += calcUA(i.quantidade, i.peso_medio_kg); });
    const uaHa = pasto.area_produtiva_ha && uaTotal > 0 ? uaTotal / pasto.area_produtiva_ha : null;
    const catIdToCodigo = new Map((categorias || []).map(c => [c.id, c.codigo]));
    const catBreakdown: { codigo: string; sigla: string; qty: number; pesoMedio: number | null }[] = [];
    for (const col of CAT_COLS) {
      const catItems = items.filter(i => catIdToCodigo.get(i.categoria_id) === col.codigo);
      const qty = catItems.reduce((s, i) => s + i.quantidade, 0);
      const pesoItem = catItems.find(i => i.quantidade > 0 && i.peso_medio_kg);
      if (qty > 0) catBreakdown.push({ codigo: col.codigo, sigla: col.sigla, qty, pesoMedio: pesoItem?.peso_medio_kg ?? null });
    }
    const pesoTotal = comPeso.reduce((s, i) => s + (i.peso_medio_kg || 0) * i.quantidade, 0);
    const lotacaoKgHa = pasto.area_produtiva_ha && pesoTotal > 0 ? pesoTotal / pasto.area_produtiva_ha : null;
    return { totalCabecas: totalCab, pesoMedio, uaHa, uaTotal, catBreakdown, lotacaoKgHa };
  }, [itensMap, categorias]);

  /* ── Status de conciliação por pasto ── */
  const getPastoStatus = useCallback((pasto: Pasto): PastoStatusConcil => {
    const fech = getFechamento(pasto.id);
    // Pasto não-pecuário ou pecuário sem lotação (reforma/vedado): conciliado automaticamente
    if (!isPastoOperacional(pasto, fech)) return fech?.status === 'fechado' ? 'fechado' : 'conciliado';
    if (!fech) return 'nao_iniciado';
    if (fech.status === 'fechado') return 'fechado';
    const items = itensMap.get(fech.id) || [];
    const totalCab = items.reduce((s, i) => s + i.quantidade, 0);
    if (totalCab === 0) return 'nao_iniciado';
    const semPeso = items.some(i => i.quantidade > 0 && !i.peso_medio_kg);
    if (semPeso) return 'inconsistente';
    return 'conciliado';
  }, [getFechamento, itensMap]);

  // Counters
  const statusCounts = useMemo(() => {
    const counts: Record<PastoStatusConcil, number> = {
      nao_iniciado: 0, em_edicao: 0, inconsistente: 0, conciliado: 0, fechado: 0,
    };
    pastosAtivos.forEach(p => { counts[getPastoStatus(p)]++; });
    return counts;
  }, [pastosAtivos, getPastoStatus]);

  const conciliadosCount = statusCounts.conciliado + statusCounts.fechado;
  const divergenciaCount = statusCounts.inconsistente;
  const fechadosCount = statusCounts.fechado;
  const pendentesCount = pastosAtivos.length - fechadosCount;

  /* OS QUE SERAO FECHADOS, POR NOME. O dialogo dizia so "83 pasto(s)": fechando 83 de
     uma vez, ninguem consegue conferir o que esta prestes a fechar nem notar um pasto
     que nao deveria estar ali. Foi exatamente esse silencio que escondeu os IND.05 e
     IND.06 encerrados (PR-P1-DATA-FIM-01).

     ⚠ MESMA FONTE DA CONTAGEM, de proposito. `pendentesCount` e' derivado de
     `getPastoStatus`, e `getPastoStatus` devolve 'fechado' exatamente quando
     `fech.status === 'fechado'` — o mesmo predicado que `handleBulkClose` usa para
     pular. Derivar a lista de qualquer outro lugar abriria espaco para o botao dizer
     um numero e a lista mostrar outro. A ordem sai de `pastosAtivos`, que ja e' a da
     tela (normais primeiro, divergencia no fim), e filtrar preserva ordem. */
  const pastosPendentes = useMemo(
    () => pastosAtivos.filter(p => getPastoStatus(p) !== 'fechado'),
    [pastosAtivos, getPastoStatus],
  );

  const canBulkClose = useMemo(() => {
    if (!anoMes) return false;
    if (pendentesCount === 0) return false;
    if (!canEdit('zootecnico') && !canEdit('pastos')) return false;
    return true;
  }, [anoMes, pendentesCount, canEdit]);

  // ── Conciliation summary data ──
  const mesNum = Number(anoMes.split('-')[1]);

  // Sistema = saldo_sistema (cadeia pura de lançamentos, sem override de P1)
  // Não usa saldo_final. Se saldo_sistema for null, omitir — não converter para zero.
  const saldoMap = useMemo(() => {
    const map = new Map<string, number>();
    const monthData = (viewDataForConcil || []).filter(r => r.mes === mesNum);
    for (const cat of monthData) {
      const val = (cat as any).saldo_sistema;
      if (val != null) {
        map.set(cat.categoria_codigo, Number(val));
      }
    }
    return map;
  }, [viewDataForConcil, mesNum]);

  // GMD por categoria — fonte oficial (rawCategorias com overlay de fechamento)
  const gmdByCat = useMemo(() => {
    const map = new Map<string, number | null>();
    const monthData = (rebanhoRows || []).filter(r => r.mes === mesNum);
    for (const row of monthData) {
      if (row.categoria_codigo) {
        map.set(row.categoria_codigo, row.gmd ?? null);
      }
    }
    return map;
  }, [rebanhoRows, mesNum]);

  // Operational fechamentos: only pecuário pastos
  const operationalFechamentos = useMemo(
    () => pastosAtivos
      .filter(pasto => isPastoOperacional(pasto, getFechamento(pasto.id)))
      .map(pasto => getFechamento(pasto.id))
      .filter((fech): fech is FechamentoPasto => Boolean(fech)),
    [pastosAtivos, getFechamento]
  );

  // Mês "fechado" para fins de exibir GMD: todos os pastos operacionais com fechamento status='fechado'.
  const mesFechado = useMemo(() => {
    if (!operationalFechamentos.length) return false;
    return operationalFechamentos.every(f => f.status === 'fechado');
  }, [operationalFechamentos]);

  const operationalFechIds = useMemo(
    () => new Set(operationalFechamentos.map(f => f.id)),
    [operationalFechamentos]
  );

  // IDs de fechamentos que entram na RECONCILIAÇÃO (linha "Pasto"):
  // inclui todos os pastos com entra_conciliacao = true, INDEPENDENTE de tipo_uso.
  // Isso garante que o pasto "⚠️ Divergência do Campeiro" (tipo_uso = 'divergencia')
  // contribua para a soma de cabeças da reconciliação Sistema × Pasto.
  const reconciliacaoFechIds = useMemo(
    () => new Set(
      pastosAtivos
        .map(pasto => getFechamento(pasto.id))
        .filter((fech): fech is FechamentoPasto => Boolean(fech))
        .map(f => f.id)
    ),
    [pastosAtivos, getFechamento]
  );

  // Pasto data by category — usa reconciliacaoFechIds (inclui pastos de divergência)
  const pastoDataByCat = useMemo(() => {
    const catIdToCodigo = new Map((categorias || []).map(c => [c.id, c.codigo]));
    const map = new Map<string, number>();
    itensMap.forEach((items, fechId) => {
      if (!reconciliacaoFechIds.has(fechId)) return;
      items.forEach(i => {
        if (i.quantidade > 0) {
          const codigo = catIdToCodigo.get(i.categoria_id);
          if (codigo) map.set(codigo, (map.get(codigo) || 0) + i.quantidade);
        }
      });
    });
    return map;
  }, [itensMap, categorias, reconciliacaoFechIds]);

  // Peso médio ponderado por categoria — usa reconciliacaoFechIds (inclui pastos de divergência)
  const pesoMedioByCat = useMemo(() => {
    const catIdToCodigo = new Map((categorias || []).map(c => [c.id, c.codigo]));
    const acc = new Map<string, { totalPeso: number; totalCab: number }>();
    itensMap.forEach((items, fechId) => {
      if (!reconciliacaoFechIds.has(fechId)) return;
      items.forEach(i => {
        if (i.quantidade > 0 && i.peso_medio_kg) {
          const codigo = catIdToCodigo.get(i.categoria_id);
          if (codigo) {
            const cur = acc.get(codigo) || { totalPeso: 0, totalCab: 0 };
            cur.totalPeso += i.peso_medio_kg * i.quantidade;
            cur.totalCab += i.quantidade;
            acc.set(codigo, cur);
          }
        }
      });
    });
    const result = new Map<string, number>();
    acc.forEach((v, k) => { if (v.totalCab > 0) result.set(k, v.totalPeso / v.totalCab); });
    return result;
  }, [itensMap, categorias, reconciliacaoFechIds]);

  const totalPasto = CAT_COLS.reduce((s, c) => { const v = pastoDataByCat.get(c.codigo); return s + (v != null ? v : 0); }, 0);
  const totalSistema = CAT_COLS.reduce((s, c) => { const v = saldoMap.get(c.codigo); return s + (v != null ? v : 0); }, 0);
  const totalDiferenca = totalPasto - totalSistema;

  // Sugestões
  const catMap = useMemo(
    () => new Map((categorias || []).map(c => [c.codigo, c.nome])),
    [categorias]
  );

  const sugestoes = useMemo(() => {
    const allCodigos = new Set([...saldoMap.keys(), ...pastoDataByCat.keys()]);
    const rows: { codigo: string; nome: string; qtdSistema: number | null; qtdPasto: number | null; diferenca: number | null }[] = [];
    allCodigos.forEach(codigo => {
      const qtdSistema = saldoMap.has(codigo) ? saldoMap.get(codigo)! : null;
      const qtdPasto = pastoDataByCat.has(codigo) ? pastoDataByCat.get(codigo)! : null;
      if (qtdSistema == null && qtdPasto == null) return;
      const diferenca = qtdSistema != null && qtdPasto != null ? qtdPasto - qtdSistema : null;
      rows.push({ codigo, nome: catMap.get(codigo) || codigo, qtdSistema, qtdPasto, diferenca });
    });
    return gerarSugestoes(rows, catMap);
  }, [saldoMap, pastoDataByCat, catMap]);

  // GMD total ponderado — fonte oficial (rawCategorias)
  const gmdTotal = useMemo(() => {
    const monthData = (rebanhoRows || []).filter(r => r.mes === mesNum);
    let totalProd = 0;
    let totalCabDias = 0;
    for (const row of monthData) {
      totalProd += row.producao_biologica ?? 0;
      const cabMedia = ((row.saldo_inicial ?? 0) + (row.saldo_final ?? 0)) / 2;
      totalCabDias += cabMedia * (row.dias_mes ?? 30);
    }
    return totalCabDias > 0 ? totalProd / totalCabDias : null;
  }, [rebanhoRows, mesNum]);

  const hasDivergencia = useMemo(() => {
    return CAT_COLS.some(c => {
      const pv = pastoDataByCat.has(c.codigo) ? pastoDataByCat.get(c.codigo)! : null;
      const sv = saldoMap.has(c.codigo) ? saldoMap.get(c.codigo)! : null;
      if (pv == null && sv == null) return false;
      return (pv ?? 0) - (sv ?? 0) !== 0;
    });
  }, [pastoDataByCat, saldoMap]);

  /* ── Handlers ── */
  const handleOpenPasto = modalDoPasto.abrir;

  /* FECH-P2-TRAVA-AVISO-01 — a volta do Valor do Rebanho reabre o pasto de onde se saiu, quando os cards DESTE mês chegaram */
  useEffect(() => {
    if (!pastoParaAbrir || loading || !fechamentos.some(f => f.ano_mes === anoMes)) return;
    const pasto = pastos.find(p => p.id === pastoParaAbrir);
    onPastoParaAbrirConsumido?.();
    if (pasto && getFechamento(pasto.id)) void handleOpenPasto(pasto);
  }, [pastoParaAbrir, loading, fechamentos, anoMes, pastos]);

  // Pré-checagem antes de abrir o dialog de fechamento:
  // identifica pastos sem tipo_uso_mes e sem itens (quantidade > 0).
  const handleCloseClick = async () => {
    if (!fazendaAtual || fazendaAtual.id === '__global__') return;
    setVerificandoVazios(true);
    try {
      // 1) fechamentos da fazenda/mês com tipo_uso_mes IS NULL
      const { data: fechs, error: fErr } = await supabase
        .from('fechamento_pastos')
        .select('id')
        .eq('fazenda_id', fazendaAtual.id)
        .eq('ano_mes', anoMes)
        .is('tipo_uso_mes', null);
      if (fErr) {
        console.error(fErr);
        toast.error('Erro ao verificar pastos vazios');
        setConfirmBulkOpen(true);
        return;
      }
      const candidatos = (fechs || []).map(f => f.id);
      if (candidatos.length === 0) {
        setConfirmBulkOpen(true);
        return;
      }
      // 2) entre os candidatos, manter apenas os que NÃO têm itens com quantidade > 0
      const { data: itens, error: iErr } = await supabase
        .from('fechamento_pasto_itens')
        .select('fechamento_id')
        .in('fechamento_id', candidatos)
        .gt('quantidade', 0);
      if (iErr) {
        console.error(iErr);
        toast.error('Erro ao verificar itens dos pastos');
        setConfirmBulkOpen(true);
        return;
      }
      const comItens = new Set((itens || []).map(i => i.fechamento_id));
      /* FECH-ROTACAO-01 fatia 3 (F3-4b): quem RECEBE o lote de outro card no mês não está vazio — não é proposto como vedado */
      const vazios = propostosComoVedado(candidatos, comItens, fechamentos, recebeDe);
      if (vazios.length === 0) {
        setConfirmBulkOpen(true);
        return;
      }
      setPastosVaziosIds(vazios);
      setVazioCheckOpen(true);
    } finally {
      setVerificandoVazios(false);
    }
  };

  const aplicarVedadoEContinuar = async () => {
    if (pastosVaziosIds.length === 0) {
      setVazioCheckOpen(false);
      setConfirmBulkOpen(true);
      return;
    }
    setMarcandoVedado(true);
    try {
      const { error } = await supabase
        .from('fechamento_pastos')
        .update({ tipo_uso_mes: 'vedado' })
        .in('id', pastosVaziosIds);
      if (error) {
        console.error(error);
        toast.error(`Erro ao marcar pastos como Vedado: ${error.message}`);
        return;
      }
      toast.success(`${pastosVaziosIds.length} pasto(s) marcado(s) como Vedado.`);
      await loadFechamentos(anoMes);
      setVazioCheckOpen(false);
      setPastosVaziosIds([]);
      setConfirmBulkOpen(true);
    } finally {
      setMarcandoVedado(false);
    }
  };

  const pularVedadoEContinuar = () => {
    setVazioCheckOpen(false);
    setPastosVaziosIds([]);
    setConfirmBulkOpen(true);
  };

  const handleBulkClose = async () => {
    if (!fazendaAtual || fazendaAtual.id === '__global__') return;
    if (hasDivergencia) {
      // Detailed error
      const erros: string[] = [];
      CAT_COLS.forEach(c => {
        const qtdPasto = pastoDataByCat.has(c.codigo) ? pastoDataByCat.get(c.codigo)! : null;
        const qtdSistema = saldoMap.has(c.codigo) ? saldoMap.get(c.codigo)! : null;
        const nome = catMap.get(c.codigo) || c.sigla;
        if (qtdSistema == null || qtdPasto == null) {
          // Dado ausente em um dos lados — bloquear fechamento, não tratar como OK.
          if (qtdSistema != null || qtdPasto != null) {
            erros.push(`${nome}: dado ausente em Sistema ou Pasto`);
          }
          return;
        }
        const dif = qtdPasto - qtdSistema;
        if (dif !== 0) {
          erros.push(`${nome}: ${dif > 0 ? '+' : ''}${dif} cab no pasto vs sistema`);
        }
      });
      toast.error(`Impossível fechar: divergências em ${erros.length} categoria(s).\n${erros.join(' · ')}`);
      setConfirmBulkOpen(false);
      return;
    }

    setBulkClosing(true);
    try {
      // Separar pastos que já têm fechamento dos que precisam ser criados
      const pastosParaFechar: string[] = [];
      const pastosParaCriar: string[] = [];
      const idsParaAtualizar: string[] = [];

      for (const pasto of pastosAtivos) {
        const fech = getFechamento(pasto.id);
        if (fech && fech.status === 'fechado') continue; // já fechado
        if (fech) {
          pastosParaFechar.push(pasto.id);
          idsParaAtualizar.push(fech.id);
        } else {
          pastosParaCriar.push(pasto.id);
        }
      }

      if (pastosParaCriar.length === 0 && idsParaAtualizar.length === 0) {
        if (fazendaAtual?.id) {
          const { error: snapError } = await supabase.rpc('gerar_snapshot_area', {
            p_fazenda_id: fazendaAtual.id,
            p_ano_mes: new Date(`${anoMes}-01`),
            p_fechado_por: user?.id ?? null,
          });
          if (snapError) {
            console.error('Snapshot área:', snapError);
            toast.error(`Erro ao gerar snapshot de área: ${snapError.message}`);
            setBulkClosing(false);
            setConfirmBulkOpen(false);
            return;
          }
        }
        toast.info('Todos os pastos já estão fechados. Snapshot de área verificado.');
        setBulkClosing(false);
        setConfirmBulkOpen(false);
        return;
      }

      const errosMsgs: string[] = [];

      // 1) DUP-3B: criação idempotente via RPC de lote (all-or-nothing).
      // cliente_id é derivado do banco e tipo_uso_mes de pastos.tipo_uso pela
      // RPC; p_status_inicial omitido preserva o default 'fechado'.
      if (pastosParaCriar.length > 0) {
        const { error } = await (supabase as any).rpc('fn_obter_ou_criar_fechamentos_lote', {
          p_fazenda_id: fazendaAtual!.id,
          p_pasto_ids: pastosParaCriar,
          p_ano_mes: anoMes,
          p_responsavel_nome: FECHAMENTO_GLOBAL_MARKER,
        });
        if (error) {
          errosMsgs.push(`Criar: ${error.message}`);
        }
      }

      // 2) Batch update: atualizar status dos existentes em uma única chamada
      if (idsParaAtualizar.length > 0) {
        const BATCH_SIZE = 500;
        for (let i = 0; i < idsParaAtualizar.length; i += BATCH_SIZE) {
          const batch = idsParaAtualizar.slice(i, i + BATCH_SIZE);
          const { error } = await supabase
            .from('fechamento_pastos')
            .update({ status: 'fechado', responsavel_nome: FECHAMENTO_GLOBAL_MARKER })
            .in('id', batch);
          if (error) {
            errosMsgs.push(`Fechar: ${error.message}`);
          }
        }
      }

      const totalProcessados = pastosParaCriar.length + idsParaAtualizar.length;
      if (errosMsgs.length > 0) {
        toast.error(`Erro(s): ${errosMsgs[0]}${errosMsgs.length > 1 ? ` (+${errosMsgs.length - 1})` : ''}`);
      } else {
        if (fazendaAtual?.id) {
          const anoMesDate = `${anoMes}-01`;
          const { error: snapError } = await supabase.rpc('gerar_snapshot_area', {
            p_fazenda_id: fazendaAtual.id,
            p_ano_mes: anoMesDate,
            p_fechado_por: user?.id ?? null,
          });
          if (snapError) {
            console.error('Snapshot área:', snapError);
            toast.warning(`Fechamento OK, mas snapshot de área falhou: ${snapError.message}`);
          } else {
            toast.success(`${totalProcessados} pasto(s) fechado(s) com sucesso ✓`);
          }
        } else {
          toast.success(`${totalProcessados} pasto(s) fechado(s) com sucesso ✓`);
        }
      }
      await loadFechamentos(anoMes);
    } catch (e: any) {
      toast.error(`Erro inesperado: ${e?.message || 'Tente novamente'}`);
    } finally {
      setBulkClosing(false);
      setConfirmBulkOpen(false);
    }
  };

  const handleImportMapa = async (dados: MapaItem[], anoMesAlvo: string) => {
    // Carrega fechamentos do mês alvo (pode ser diferente do filtro atual da tela).
    if (anoMesAlvo !== anoMes) {
      await loadFechamentos(anoMesAlvo);
    }
    let pastosImportados = 0;
    /* ⚠ O MES ALVO E ESCOLHIDO DENTRO DO DIALOGO e pode ser qualquer um — inclusive um
       em que o pasto ja nao existia. O dialogo ja oferece so' pasto vigente no alvo,
       mas quem CRIA o card e' este handler, e a regua tem de estar aqui: uma extracao
       antiga, um pasto encerrado depois da extracao, e o card orfao nasce de novo. Os
       recusados sao nomeados — silencio aqui foi o que deixou 83 cards orfaos passarem
       despercebidos. */
    const vigentesNoAlvo = new Set(pastosAtivosNoMes(pastos, anoMesAlvo).map(p => p.id));
    const recusados = dados
      .filter(item => !vigentesNoAlvo.has(item.pasto_id))
      .map(item => pastos.find(p => p.id === item.pasto_id)?.nome ?? item.pasto_id);
    if (recusados.length > 0) {
      toast.warning(
        `${recusados.length} pasto(s) fora do periodo em ${anoMesAlvo}, nao importado(s): ${recusados.join(' · ')}`,
      );
    }
    for (const item of dados) {
      if (!vigentesNoAlvo.has(item.pasto_id)) continue;
      // Recarregar fechamento pelo pasto_id no contexto do anoMesAlvo. Como `fechamentos`
      // pode ainda estar com o mês antigo neste tick, criamos sempre que necessário.
      const existente = fechamentos.find(f => f.pasto_id === item.pasto_id && f.ano_mes === anoMesAlvo);
      let fech = existente ?? null;
      if (!fech) fech = await criarFechamento(item.pasto_id, anoMesAlvo);
      if (!fech) continue;
      const itensPayload = item.categorias.map(c => ({
        categoria_id: c.categoria_id,
        quantidade: c.quantidade,
        peso_medio_kg: c.peso_medio_kg,
        lote: item.lote,
        observacoes: null,
        origem_dado: 'ia_mapa_rebanho',
      }));
      const ok = await salvarItens(fech.id, itensPayload);
      if (ok) pastosImportados++;
    }
    await loadFechamentos(anoMes);
    if (pastosImportados > 0) {
      toast.success(`${pastosImportados} pasto(s) importado(s) em ${anoMesAlvo}`);
    } else {
      toast.error('Nenhum pasto importado');
    }
  };

  const handleBulkReopen = async () => {
    if (!fazendaAtual || fazendaAtual.id === '__global__') return;
    setBulkReopening(true);
    try {
      const { data, error } = await supabase.rpc('reabrir_pilar_fechamento', {
        _fazenda_id: fazendaAtual.id,
        _ano_mes: anoMes,
        _pilar: 'p1_mapa_pastos',
        _motivo: 'Reabertura via tela de Fechamento de Pastos',
      });
      if (error) {
        toast.error(`Erro ao reabrir: ${error.message}`);
      } else if (data && typeof data === 'object' && !Array.isArray(data) && 'error' in data) {
        toast.error(`Erro: ${(data as any).error}`);
      } else {
        const cascata = (data && typeof data === 'object' && !Array.isArray(data) && 'cascata' in data) ? (data as any).cascata : [];
        /* VR-SEGUE-O-MAPA-01 — o Valor do Rebanho segue o mapa SOZINHO: reaberto o mês, ele reabre junto (sem o aviso que mandava reabrir à mão);
           a recusa do banco aparece com a frase pronta, nunca calada */
        const vr = await reabrirValorRebanhoComOMes(fazendaAtual.id, anoMes);
        const junto = 'reabriu' in vr && vr.reabriu ? ` ${fraseValorRebanhoReabriuComOMes(anoMes)}` : '';
        toast.success(`Mês ${anoMes} reaberto com sucesso.${cascata.length > 0 ? ` Pilares invalidados: ${cascata.join(', ')}` : ''}${junto}`);
        if ('motivo' in vr) toast.error(vr.motivo);
      }
      await loadFechamentos(anoMes);
    } catch (e: any) {
      toast.error(`Erro inesperado: ${e?.message || 'Tente novamente'}`);
    } finally {
      setBulkReopening(false);
      setConfirmBulkReopenOpen(false);
    }
  };

  /* PR-AREA-REGENERAR-01B — regenera a AREA do mes, so a area.
     A protecao PR1 de fn_gerar_area_de_snapshot preserva mes ja fotografado, entao
     refechar nao recalcula: quem apaga a linha e chama a geracao num ato so e a
     fn_regenerar_area_do_mes. Nao passa perto de card de pasto nem de rebanho. */
  const handleRegenerarArea = async () => {
    if (!fazendaAtual || fazendaAtual.id === '__global__') return;
    setRegenerandoArea(true);
    try {
      const { data, error } = await (supabase as any).rpc('fn_regenerar_area_do_mes', {
        p_fazenda_id: fazendaAtual.id,
        p_ano_mes: anoMes,
      });
      if (error) {
        const msg = String(error.message ?? '');
        const conhecido = ERROS_REGENERAR.find(([codigo]) => msg.startsWith(codigo));
        if (conhecido) {
          toast.error(conhecido[1]);
        } else {
          console.error('fn_regenerar_area_do_mes', error);
          toast.error(`Erro ao regenerar a área: ${msg || 'Tente novamente'}`);
        }
        return;
      }
      const antes = somarFamilias(data?.area_anterior);
      const depois = somarFamilias(data?.area_nova);
      // Valor igual e RESULTADO, nao falha: diz que a fotografia ja refletia os pastos.
      if (antes !== null && depois !== null && Math.abs(depois - antes) < 0.01) {
        toast.success(`Área regenerada. O valor não mudou: ${formatNum(depois, 2)} ha.`);
      } else {
        toast.success(`Área regenerada. Total: ${formatNum(antes, 2)} → ${formatNum(depois, 2)} ha.`);
      }
      await loadFechamentos(anoMes);
    } catch (e: any) {
      console.error('fn_regenerar_area_do_mes', e);
      toast.error(`Erro inesperado: ${e?.message || 'Tente novamente'}`);
    } finally {
      setRegenerandoArea(false);
      setConfirmRegenerarOpen(false);
    }
  };

  const dataInicialReclass = `${anoFiltro}-${String(mesFiltro).padStart(2, '0')}-01`;
  const reclassState = useReclassificacaoState({
    onAdicionar: async (lancamento) => {
      const id = await adicionarLancamento(lancamento);
      if (id) {
        setShowReclassModal(false);
        await loadFechamentos(anoMes);
      }
      return id;
    },
    dataInicial: dataInicialReclass,
  });
  const [reclassSubmitting, setReclassSubmitting] = useState(false);
  const reclassPesoNum = parseFloat((reclassState.pesoKg || '0').replace(',', '.')) || 0;
  const reclassQtdNum = Number(reclassState.quantidade) || 0;
  /* A trava e o motivo vivem no hook desde o RECLASS-PESO-01 — fonte unica para as tres telas. */
  const reclassCanRegister = reclassState.podeSalvar;

  if (isGlobal) return (
    <FechamentoGlobalResumo
      resumo={resumoGlobal.resumo} cabecas={resumoGlobal.cabecas} lendo={resumoGlobal.lendo}
      lendoCabecas={resumoGlobal.lendoCabecas} erro={resumoGlobal.erro}
      anoFiltro={anoFiltro} setAnoFiltro={setAnoFiltro} anosDisp={anosDisp}
      mesFiltro={mesFiltro} setMesFiltro={setMesFiltro}
      onAbrirFazenda={abrirFazendaDoResumo}
    />
  );

  if (showResumoAtividades) {
    return (
      <ResumoPorAtividade
        fazenda={{ id: fazendaAtual?.id ?? '', nome: fazendaAtual?.nome ?? '', codigo: fazendaAtual?.codigo }}
        clienteNome={clienteAtual?.nome ?? ''}
        clienteId={clienteAtual?.id ?? null}
        pastos={pastos}
        fechamentos={fechamentos}
        itensMap={itensMap}
        culturasPorPasto={areaLavouraPorPasto}
        anoMes={anoMes}
        areaDe={areaDoAno}
        anoFiltro={anoFiltro} setAnoFiltro={setAnoFiltro} anosDisp={anosDisp}
        mesFiltro={mesFiltro} setMesFiltro={setMesFiltro} statusPorMes={statusPorMes}
        onBack={() => setShowResumoAtividades(false)}
      />
    );
  }

  /* ── Helper: formatação de diferença ── */
  const fmtDif = (dif: number) => {
    if (dif === 0) return '0 ✓';
    return dif > 0 ? `+${dif}` : `${dif}`;
  };

  const difCellClass = (dif: number) => {
    if (dif === 0) return 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30';
    return 'text-red-700 dark:text-red-400 bg-amber-50 dark:bg-amber-950/30';
  };


  // Determine main action
  const allClosed = fechadosCount === pastosAtivos.length && pastosAtivos.length > 0;
  const showCloseButton = !allClosed && canBulkClose;
  const showAdjustButton = hasDivergencia;

  // PR-FECH-GATE-01 — o gate de tem_pecuaria saiu daqui. Ele nasceu quando pasto era
  // sinônimo de pecuária; hoje o fechamento mensal é de USO DA TERRA, e a taxonomia
  // tem cinco famílias. O corpo desta tela já é agnóstico a tipo_uso (ver L~362: a
  // reconciliação inclui todo pasto com entra_conciliacao, independente do destino) —
  // só o gate impedia de chegar aqui. Fazenda sem boi abre com as colunas zootécnicas
  // zeradas, que é o estado honesto: o talhão existe, o mês existe, e não há rebanho.
  // useRedirecionarPecuaria segue em uso nas outras 7 telas, onde o gate é correto.
  /* FECH-ROTACAO-01 fatia 3 — o card do pasto (o mesmo de antes, só saiu do map para servir à grade solta e à moldura do grupo) */
  /* POPUP-PASTO-01 / FECH-TOPO-02 — os dados do popup do pasto, UMA conta para o card e o mapa: o `resumo` do card do mês, a lotação
     pela função do mês (com o rateio) e a área do mês pela regra do lote (`paraLote`); a conta de divergência não tem área. A categoria
     vai pelo NOME COMPLETO da fonte única (`catMap` = `categorias_rebanho`), nunca a sigla (adendo do Gabriel 07/11 18:00) */
  const dadosDoPopupDe = (p: Pasto): DadosDoPopupDoPasto => {
    const fech = getFechamento(p.id);
    const resumo = getResumo(fech, p);
    const lotacaoDoPasto = lotacaoDoMes.get(p.id);
    const uaHaDoMes = uaHaDoLote(lotacaoDoPasto, resumo.uaHa);
    const origens = (recebeDe.get(p.id) ?? []).map(id => pastos.find(x => x.id === id)?.nome).filter((n): n is string => !!n);
    return {
      nome: p.nome, lote: loteDoPopup(fech ? itensMap.get(fech.id) ?? [] : [], lotesDaFazenda.lotes),
      totalCab: resumo.totalCabecas, pesoMedioKg: resumo.pesoMedio,
      categorias: resumo.catBreakdown.map(cb => ({ nome: catMap.get(cb.codigo) ?? '—', cab: cb.qty, pesoMedioKg: cb.pesoMedio })),
      uaHa: uaHaDoMes ?? null, recebeDe: origens,
      vedado: normalizeTipoUso(fech?.tipo_uso_mes || p.tipo_uso) === 'vedado',
    };
  };

  /* FECH-TOPO-02 (Gabriel 07/11 17:52) — o seletor "Cards | Mapa" (MAPA-LOTES-01) sai do topo e mora no bloco de baixo, na linha acima da
     grade e do mapa, num lugar FIXO de 92px nas duas vistas */
  const seletorDaVista = (
    <div className="flex w-[92px] flex-none" data-testid="lugar-seletor-cards-mapa">
      <Segmentado valor={vista} onEscolher={escolherVista} altura={22} fonte={11}
        opcoes={[{ valor: 'cards', rotulo: 'Cards', title: 'Os cards dos pastos' }, { valor: 'mapa', rotulo: 'Mapa', title: 'O mapa da fazenda: clique no pasto abre o card' }]} />
    </div>
  );

  const renderCardDoPasto = (p: Pasto) => {
    const fech = getFechamento(p.id);
    const pastoStatus = getPastoStatus(p);
    const resumo = getResumo(fech, p);
    const tipoUsoEfetivo = fech?.tipo_uso_mes || p.tipo_uso;
    const tipoNorm = normalizeTipoUso(tipoUsoEfetivo);

    const isDivergencia = isPastoDivergencia(tipoUsoEfetivo);
    /**
     * O PASTO DE LAVOURA SE DISTINGUE NA GRADE — AGRI-AREA-PLANTADA-01.
     *
     * ⚠ A BORDA, NÃO O FUNDO, e essa é a parte que não pode ser trocada por
     * engano: neste card o FUNDO carrega o STATUS (verde = fechado, azul = em
     * edição, âmbar = conciliado, laranja = inconsistente). Pintar o fundo por
     * atividade apagaria o status — um pasto agrícola fechado deixaria de parecer
     * fechado. A borda estava livre e passa a dizer a atividade.
     * ⚠ VIOLETA PORQUE AS OUTRAS ESTÃO OCUPADAS, e isto foi conferido antes de
     * escolher: verde é `fechado`, azul é `em_edicao`, âmbar é `conciliado` E a
     * divergência, laranja é `inconsistente`, vermelho é erro. Violeta é a única
     * família livre nas duas paletas.
     * ⚠ E A PALETA CANÔNICA DIZ OUTRA COISA — `corDoTipoUso('agricultura')` em
     * `lib/pastos/tiposUso.ts` é AZUL. Não foi ignorada por descuido: azul, neste
     * card, já significa "em edição", e obedecê-la aqui produziria azul sobre azul.
     * Este card já mantém uma paleta própria (nele recria é esmeralda e engorda é
     * azul, contra laranja e índigo da canônica) — a reconciliação é a frente
     * PR-UI-PASTO-CORES-03, e ela decide as três telas de uma vez.
     */
    const ehLavoura = grupoDoTipoUso(tipoUsoEfetivo) === 'agricultura';
    const lavoura = ehLavoura ? areaLavouraPorPasto.get(p.id) : undefined;
    /* FECH-ROTACAO-01 fatia 3 — a lotação do mês pela função (com o rateio) e de quem este pasto recebe lote */
    const lotacaoDoPasto = lotacaoDoMes.get(p.id);
    const origens = (recebeDe.get(p.id) ?? []).map(id => pastos.find(x => x.id === id)?.nome).filter((n): n is string => !!n);
    const uaHaDoMes = uaHaDoLote(lotacaoDoPasto, resumo.uaHa);
    const nPiquetes = piquetesDoMes.get(p.id)?.length ?? 0;

    return (
      <Tooltip key={p.id}>
        <TooltipTrigger asChild>
          <button
            onClick={() => handleOpenPasto(p)}
            data-testid="card-do-pasto"
            /* FECH-CARDS-QUEBRA-01 (Gabriel 11/11 15:15): o botão centralizava o conteúdo na altura da linha da grade — o card com uma linha
               a menos (vedado sem peso) descia o título. Agora o conteúdo começa no topo e o esqueleto é o mesmo em todo card. */
            className={`flex w-full flex-col justify-start [container-type:inline-size] rounded-lg border text-left hover:ring-1 hover:ring-primary/40 transition-all ${
              isDivergencia
                /* a borda de 2px come 1px do padding: o título fica na mesma altura dos vizinhos (FECH-CARDS-QUEBRA-01) */
                ? 'bg-amber-100 dark:bg-amber-950/40 border-amber-500 dark:border-amber-600 border-2 px-[7px] py-[5px]'
                : ehLavoura
                ? `${STATUS_CARD_CLASSES[pastoStatus]} !border-violet-500 dark:!border-violet-400 border-2 px-[7px] py-[5px]`
                : `${STATUS_CARD_CLASSES[pastoStatus]} px-2 py-1.5`
            }`}
          >
            {/* Nome + status icon */}
            <div className="flex items-start justify-between gap-0.5">
              {/* FECH-DIV-CURTA (Gabriel 08/11 09:22): a Divergência do Campeiro é "⚠ Div." no card (cortava "Divergênci…"); o nome inteiro no title.
                  FECH-CARDS-QUEBRA-01 (Chat 18:25): o nome do pasto NUNCA com "…" — o nome longo desce a 11px e, se ainda não couber, quebra
                  em linhas (o card cresce, e a grade cresce a fila inteira junto) */}
              <span className={`min-w-0 break-words font-bold text-foreground leading-tight ${fonteDoNomeDoCard(isDivergencia ? DIV_CURTA : p.nome)}`}
                title={p.nome} data-testid="nome-do-card">
                {isDivergencia ? DIV_CURTA : p.nome}
              </span>
              <span className={`flex-none text-sm font-bold leading-none ${STATUS_ICON_COLOR[pastoStatus]}`}>
                {STATUS_ICON[pastoStatus]}
              </span>
            </div>
            {/* Cabeças — ou hectares plantados, quando o pasto é de lavoura. */}
            <div className="font-extrabold text-[13px] tabular-nums text-foreground leading-tight mt-0.5">
              {ehLavoura
                ? (lavoura ? `${formatNum(lavoura.totalHa, 1)} ha` : '—')
                : resumo.totalCabecas > 0 ? `${formatNum(resumo.totalCabecas, 0)} cab`
                /* vedado sem gado = zero de verdade, não dado ausente */
                : tipoNorm === 'vedado' ? '0 cab' : '—'}
            </div>
            {origens.length > 0 && (
              <div className="uma-linha-que-rola text-[8px] font-semibold leading-none text-primary mt-0.5" data-testid="card-recebe-lote">↘ lote do {origens.join(', ')}</div>
            )}
            {/* Peso médio — na lavoura, a(s) cultura(s) da safra ocupam a linha:
                "kg" num talhão de amendoim seria a resposta de outra pergunta. */}
            {/* FECH-CARDS-QUEBRA-01: a linha do peso/cultura EXISTE sempre (8px reservados), vazia quando não há o que dizer */}
            {ehLavoura && lavoura && lavoura.culturas.length > 0 ? (
              <div className="h-2 text-[8px] text-muted-foreground leading-none mt-0.5 truncate"
                title={lavoura.culturas.map(labelDaCultura).join(' · ')}>
                {lavoura.culturas.map(labelDaCultura).join(' · ')}
              </div>
            ) : !ehLavoura && resumo.pesoMedio ? (
              <div className="h-2 text-[8px] text-muted-foreground leading-none mt-0.5 tabular-nums">
                {formatNum(resumo.pesoMedio, 1)} kg
              </div>
            ) : <div className="h-2 mt-0.5" data-testid="linha-do-peso-vazia" />}
            {/* Área + Tipo uso (área omitida em pastos de divergência) */}
            {/* FECH-CARDS-QUEBRA-01: o selo do tipo tem lugar próprio (flex-none) e a área cede — nunca passa da borda */}
            <div className="mt-auto flex items-center justify-between gap-1 pt-0.5" data-testid="linha-de-baixo-do-card">
              {isDivergencia ? (
                <span className="text-[7px] font-bold uppercase tracking-wider leading-none text-amber-800 dark:text-amber-300">⚠️ Divergência</span>
              ) : p.area_produtiva_ha || nPiquetes > 0 ? (
                /* R1 (Gabriel 08/11 19:18): os piquetes NUNCA na linha do nome (o selo cortava "P19A" em "P…"): pequenos, ao lado da área */
                <span className="min-w-0 overflow-hidden whitespace-nowrap text-[8px] text-muted-foreground leading-none"
                  title={[p.area_produtiva_ha ? `${formatNum(p.area_produtiva_ha, 1)} ha` : '', nPiquetes > 0 ? `${nPiquetes} piquetes` : ''].filter(Boolean).join(' · ')}>
                  {p.area_produtiva_ha ? `${formatNum(p.area_produtiva_ha, 1)} ha` : ''}
                  {nPiquetes > 0 && (
                    <span data-testid="selo-piquetes" title={`Piquetes de ${p.nome} no mês: ${(piquetesDoMes.get(p.id) ?? []).map(q => q.nome).join(', ')}`}>
                      {p.area_produtiva_ha ? ' · ' : ''}{nPiquetes} piq.
                    </span>
                  )}
                </span>
              ) : <span />}
              {!isDivergencia && tipoUsoEfetivo && (
                <span title={tipoUsoEfetivo} data-testid="selo-do-tipo" className={`flex-none text-[7px] font-bold uppercase tracking-wider leading-none ${
                  ehLavoura ? 'text-violet-700 dark:text-violet-300'
                  : tipoNorm === 'recria' ? 'text-emerald-700 dark:text-emerald-400'
                  : tipoNorm === 'engorda' ? 'text-blue-700 dark:text-blue-400'
                  : tipoNorm === 'cria' ? 'text-orange-700 dark:text-orange-400'
                  : 'text-muted-foreground'
                }`}>
                  {/* a lavoura: "AGRICULTURA" no card largo, "AGRIC." no estreito (o nome inteiro no title) */}
                  {ehLavoura ? (<>
                    <span className="[@container(max-width:150px)]:hidden">{tipoUsoEfetivo!.toUpperCase()}</span>
                    <span className="hidden [@container(max-width:150px)]:inline">AGRIC.</span>
                  </>) : tipoUsoEfetivo!.toUpperCase()}
                </span>
              )}
            </div>
          </button>
        </TooltipTrigger>
        {/* POPUP-PASTO-01 — o popup do pasto é UM componente (o mesmo do mapa) com UMA conta (`dadosDoPopupDe`). FECH-BARRA-HOVER-01:
            o fundo é do popup (transparente), não do tooltip. */}
        <TooltipContent side="top" collisionBoundary={areaDaTela} collisionPadding={4} className="p-0 border-0 bg-transparent shadow-none">
          <PopupDoPasto d={dadosDoPopupDe(p)} />
        </TooltipContent>
      </Tooltip>
    );
  };

  /* FECH-ROTACAO-01 fatia 3 — a moldura do grupo: a faixa com Σ cab, Σ área (sem os vedados do mês) e a lotação pela fn_lotacao_do_mes,
     e por dentro os cards dos piquetes como sempre (decisões 2 e 4) */
  const renderGrupoDoFechamento = (seg: { id: string; nome: string; membros: Pasto[] }) => {
    const vedados = new Set(seg.membros.filter(m => impedidosDoMes.get(m.id) === 'vedado').map(m => m.id));
    const r = resumoDoGrupo(seg.membros.map(paraLote), lotacaoDoMes, vedados);
    return (
      <div key={`grupo-${seg.id}`} className="col-span-full rounded-lg border border-dashed border-primary/50 bg-primary/5 p-1" data-testid="grupo-no-fechamento">
        <div className="mb-1 flex min-w-0 items-baseline gap-2 px-1 text-[10px]" data-testid="grupo-faixa">
          <span className="shrink-0 font-bold text-foreground">Grupo {seg.nome}</span>
          <span className="uma-linha-que-rola min-w-0 text-muted-foreground">
            {r.piquetes} piquetes · {r.areaHa != null ? `${formatNum(r.areaHa, 1)} ha` : '— ha'}
            {r.cabecas > 0 && <> · {formatNum(r.cabecas, 0)} cab</>}
            {r.uaHa != null && <> · <span className="font-semibold text-foreground">{formatNum(r.uaHa, 2)} UA/ha</span></>}
            {r.vedados.length > 0 && <> · vedado: {r.vedados.join(', ')}</>}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-1.5">
          {seg.membros.map(m => renderCardDoPasto(m))}
        </div>
      </div>
    );
  };

  return (
    <div ref={setAreaDaTela} className="pb-24" data-testid="area-do-fechamento">
      {/* ═══ HEADER FIXO — 3 COLUNAS ═══ */}
      <div ref={setTopoFixo} className="sticky top-0 z-20 bg-corpo px-3 pb-2 max-[999px]:px-2">
        {/* UI-MESES-PADRAO-01 (D1 + revisão 11:28/11:30) — o cabeçalho navy em UMA linha, com a fita de meses NELE (os pontos de estado:
            fechado = verde, rascunho/pendente = âmbar). A faixa clara saiu: o corpo é o `--corpo` e os controles ficam num card branco. */}
        <CabecalhoDaTela className="-mx-3 mb-2 max-[999px]:-mx-2" subtitulo="Cabeças conferidas pasto a pasto"
          titulo={<span className="flex items-center gap-1.5">
            {/* PR-V2-VOLTAR-ORIGEM-01 — a seta de voltar (idioma de ValorRebanhoTab.tsx:1113). UI-MESES-PADRAO-01: com a fita no navy a
                COL 1 passou a ditar a altura do topo; a linha reservada subiu para o TÍTULO do cabeçalho (altura fixa de 40px), à
                esquerda do nome — nada abaixo anda quando ela aparece. */}
            {/* FECH-GLOBAL-RESUMO-01 — LUGAR RESERVADO de 28px: a seta de voltar e o "← Resumo" moram aqui e a linha existe
                sempre, vazia quando nenhum dos dois aparece — a entrada deles não empurra os selos de baixo. */}
            <div className="flex h-7 items-center gap-1 empty:hidden" data-testid="lugar-do-voltar">
            {onBack && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 shrink-0"
                aria-label="Voltar"
                onClick={onBack}
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
            )}
            {veioDoResumo && (
              <button type="button" data-testid="voltar-ao-resumo" onClick={voltarAoResumo}
                className="h-6 whitespace-nowrap rounded border border-border bg-muted px-2 text-[10px] font-bold text-muted-foreground hover:bg-muted/80"
                title="Voltar ao Global: a lista de todas as fazendas, no mesmo ano e mês">
                ← Global
              </button>
            )}
            </div>
            Fechamento de pastos</span>}
          meses={<FechamentoFitaMeses anoFiltro={anoFiltro} setAnoFiltro={setAnoFiltro} anosDisp={anosDisp} mesFiltro={mesFiltro} setMesFiltro={setMesFiltro} statusPorMes={statusPorMes} />} />
        <div className="rounded-lg border border-[#D3D9E2] bg-card p-2 shadow-[0_1px_2px_rgba(15,31,58,.06)]" data-testid="fechamento-controles">
        {/* FECH-FAIXA-01 — a faixa do fechamento do mês: a 1ª linha, no MESMO lugar nas três telas (Fechamento, Valor, Mapa do rebanho) */}
        {/* VR-PRECO-EDITAR-01 ampliado — a trava do MÊS na linha da faixa (um Desbloquear para todos os pastos + o Valor do Rebanho) */}
        {/* FECH-TOPO-COMPACTO-01 — o aviso das divergências: 150px reservados sempre; aparece e some sem mexer em nada. UI-MESES-PADRAO-01: saiu
            do topo da COL 1 para esta linha (lá ele fazia a COL 1 ditar a altura do topo depois que a fita subiu para o navy) */}
        <div className="mb-1.5 flex min-w-0 items-center gap-2"><div className="min-w-0 flex-1"><FaixaDoFechamento estado={faixaDoMes} atual="pastos" abrir={etapasDoFechamento} /></div>
          <div className="flex h-6 w-[150px] shrink-0 items-center justify-end whitespace-nowrap text-[10px] font-semibold text-red-700" data-testid="aviso-do-topo"
            title={showCloseButton && hasDivergencia ? 'Corrija as divergências antes de fechar o mês.' : undefined}>
            {showCloseButton && hasDivergencia ? '⚠ Corrija as divergências' : ''}
          </div>{fazendaAtual?.id && fazendaAtual.id !== '__global__' && <MasterLockBanner anoMes={anoMes} naFaixa />}</div>
        {/* PR-FECH-HEADER-LARGURA-02 — a COL 1 tem trilha FIXA e ESTREITA. Fixar resolveu
            a instabilidade (com `auto` ela crescia até o conteúdo do estado corrente e
            empurrava a COL 2, onde ficam os cards de mês e a tabela de conciliação, que
            ANDAVA na horizontal a cada troca de mês). Mas o 236px do -01 fixou no TETO, e
            a COL 2 passou a ficar apertada em TODO estado, não só no de divergência.
            150px é o menor valor que comporta o conteúdo real: o maior elemento que não
            acompanha a trilha é o badge "N divergências", com ~123px. O aviso e o botão
            "Fechar Mês" são `w-full` e seguem a trilha — o aviso perdeu o max-w-[220px],
            que era quem ditava os 236, e agora quebra em duas linhas dentro dos 150.
            Altura da COL 1 não afeta a COL 2, então quebrar não custa nada. */}
        {/* FECH-TOPO-02 — abaixo de 1.000px (o zoom de 135% em 1.240) a linha meses+tabela+botões só cabe com o topo mais justo: padding 8px,
            vãos menores e a COL 1 em 136px (o maior item dela, o selo "N divergências", tem ~123px) — medido: a linha pede 616px */}
        <div className="grid grid-cols-[150px_minmax(0,1fr)] gap-4 items-start max-[1099px]:gap-3 max-[999px]:grid-cols-[128px_minmax(0,1fr)] max-[999px]:gap-2">

          {/* ── COL 1: Contexto / Filtros ── (FECH-TOPO-COMPACTO-01: gap 4px e o "Reabrir Mês" em 24px — a coluna cabe na altura da
              COL 2, meses + barra + tabela, e nunca dita a altura do topo) */}
          <div className="flex flex-col gap-1">
            <div className="flex flex-col gap-1">
              <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700 text-[10px] font-bold gap-1 w-fit">
                <CheckCircle className="h-3 w-3" />
                {conciliadosCount} conciliados
              </Badge>
             {divergenciaCount > 0 && (
                <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 border-amber-300 dark:border-amber-700 text-[10px] font-bold gap-1 w-fit">
                  <AlertTriangle className="h-3 w-3" />
                  {divergenciaCount} divergências
                </Badge>
              )}
            </div>
            {allClosed && (
              <Badge className="bg-emerald-200 text-emerald-900 dark:bg-emerald-800/50 dark:text-emerald-100 text-[11px] font-bold gap-1 w-fit">
                <CheckCircle className="h-3.5 w-3.5" /> Mês fechado
              </Badge>
            )}
            {fechadosCount > 0 && (canEdit('zootecnico') || canEdit('pastos')) && (
              <Button size="sm" variant="ghost" className="h-6 text-[10px] px-2.5 font-bold gap-1 text-destructive hover:text-destructive w-full justify-start" onClick={() => setConfirmBulkReopenOpen(true)}>
                <Unlock className="h-3.5 w-3.5" /> Reabrir Mês
              </Button>
            )}
            {showCloseButton && (
              <>
                <Button
                  size="sm"
                  className="w-full h-8 text-xs font-bold gap-1"
                  onClick={handleCloseClick}
                  disabled={verificandoVazios || hasDivergencia}
                >
                  <Lock className="h-3.5 w-3.5" /> {verificandoVazios ? 'Verificando…' : 'Fechar Mês'}
                </Button>
              </>
            )}
            {allClosed && onNavigateToValorRebanho && (
              <Button size="sm" variant="outline" className="text-[10px] h-6 px-2 font-bold w-fit mt-1" onClick={() => onNavigateToValorRebanho({ ano: anoFiltro, mes: mesFiltro })}>
                Preço do rebanho →
              </Button>
            )}

            {/* PR-AREA-REGENERAR-01I — a condicao e fechadosCount > 0, NAO allClosed.
                pastosAtivos sai da vigencia de HOJE e os cards vem do passado: quando um
                pasto passa a ser aplicavel a um mes ja fechado, allClosed vira falso e o
                botao sumia — exatamente no estado hibrido que a regeneracao existe para
                resolver (Sta. Rita jan/2020: 67 aplicaveis, 65 com card). Mes nunca
                fechado continua sem os botoes: nao ha area para regenerar.
                PR-AREA-REGENERAR-01B — ambar do idioma do "Ver sugestoes": este botao
                APAGA uma linha de fechamento_area_snapshot, e dar a ele o mesmo peso
                neutro de "Resumo por Atividade", que so abre uma tela, convidaria ao
                clique errado.
                PR-UI-REGENERAR-COLUNA-01 / -COMPACTO-01 — metrica do "Preco do rebanho",
                o vizinho imediato: h-6 px-2 w-fit, icone h-3. Sao acoes SECUNDARIAS ao
                lado do "Fechar Mes", que e a acao principal daqui — a fonte de 10px e a
                altura menor marcam a hierarquia, e com h-8 w-full a coluna crescia e
                empurrava a grade de cards para baixo.
                w-fit tira o rotulo da disputa pela trilha: fit-content com
                whitespace-nowrap vale a largura do texto (~136px aqui) e nao estica ate
                os 150px da COL 1. Sem alargar a trilha, sem encurtar rotulo. */}
            {fechadosCount > 0 && (canEdit('pastos') || canEdit('zootecnico')) && (
              <Button
                size="sm"
                variant="outline"
                className="h-6 px-2 text-[10px] font-bold gap-1 border-amber-400 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 w-fit"
                onClick={() => setConfirmRegenerarOpen(true)}
              >
                <RefreshCw className="h-3 w-3" /> Regenerar área
              </Button>
            )}
          </div>

          {/* ── COL 2: Cards de mês + Tabela Conciliação ── FECH-TOPO-02 (Gabriel 07/11 17:52): a fita (o ano à ESQUERDA dos meses) e a
              tabela numa coluna de 530px; os botões À DIREITA da tabela, em 2 colunas, dentro da altura da coluna (nunca ditam o topo) */}
          <div className="flex min-w-0 items-start justify-center gap-3 overflow-x-auto max-[999px]:gap-1" data-testid="topo-do-fechamento">
          <div className="flex w-[530px] flex-none flex-col gap-2">
            {/* UI-MESES-PADRAO-01: o ano + a fita (FECH-AREA-ANO-01 / FECH-TOPO-02) subiram para o cabeçalho navy. */}

            <TooltipProvider delayDuration={150}>
            <table className="text-[10px] border-collapse table-fixed w-[530px] min-w-[530px] max-w-[530px]">
              {/* colgroup trava todas as larguras: 82 + 9*42 + 70 = 530px. Hover não recalcula. */}
              <colgroup>
                <col className="w-[82px]" />
                {CAT_COLS.map(c => <col key={c.sigla} className="w-[42px]" />)}
                <col className="w-[70px]" />
              </colgroup>
              <thead>
                <tr className="bg-blue-50 dark:bg-blue-950/20">
                  <th className="text-left font-bold text-blue-900 dark:text-blue-200 px-2.5 py-1 w-[82px] border-r-2 border-blue-300 dark:border-blue-700 bg-blue-100/60 dark:bg-blue-900/30 overflow-hidden whitespace-nowrap">Cabeças</th>
                  {CAT_COLS.map((c, idx) => {
                    const hasSepRight = idx === 4;
                    return (
                      <th key={c.sigla} className={`text-center font-bold text-blue-900 dark:text-blue-200 px-1 py-1 w-[42px] overflow-hidden whitespace-nowrap${hasSepRight ? ' border-r-2 border-blue-300 dark:border-blue-700' : ''}`}>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className="inline-flex w-full justify-center cursor-help">{c.sigla}</span>
                          </TooltipTrigger>
                          <TooltipContent side="top" className="text-xs font-medium">{c.nome}</TooltipContent>
                        </Tooltip>
                      </th>
                    );
                  })}
                  <th className="text-center font-bold text-blue-900 dark:text-blue-200 px-2.5 py-1 w-[70px] border-l-2 border-blue-300 dark:border-blue-700 bg-blue-100/60 dark:bg-blue-900/30 overflow-hidden whitespace-nowrap">Total</th>
                </tr>
              </thead>
              <tbody>
                {/* SISTEMA */}
                <tr className="bg-muted/30">
                  <td className="font-bold text-muted-foreground px-2.5 py-0.5 border-r-2 border-border/40 text-[9px] bg-muted/50 w-[82px] overflow-hidden whitespace-nowrap">Sistema</td>
                  {CAT_COLS.map((c, idx) => {
                    const v = saldoMap.has(c.codigo) ? saldoMap.get(c.codigo)! : null;
                    return <td key={c.sigla} className={`text-center text-muted-foreground px-1 py-0.5 tabular-nums w-[42px] overflow-hidden whitespace-nowrap${idx === 4 ? ' border-r-2 border-border/40' : ''}`}>{v != null ? formatNum(v, 0) : '—'}</td>;
                  })}
                  <td className="text-center font-semibold text-muted-foreground px-1.5 py-0.5 border-l-2 border-border/40 tabular-nums bg-muted/50 w-[70px] overflow-hidden whitespace-nowrap">{formatNum(totalSistema, 0)}</td>
                </tr>
                {/* PASTO */}
                <tr>
                  <td className="font-bold text-foreground px-2.5 py-0.5 border-r-2 border-border/40 text-[9px] bg-muted/20 w-[82px] overflow-hidden whitespace-nowrap">Pasto</td>
                  {CAT_COLS.map((c, idx) => {
                    const v = pastoDataByCat.has(c.codigo) ? pastoDataByCat.get(c.codigo)! : null;
                    return <td key={c.sigla} className={`text-center font-semibold text-foreground px-1 py-0.5 tabular-nums w-[42px] overflow-hidden whitespace-nowrap${idx === 4 ? ' border-r-2 border-border/40' : ''}`}>{v != null ? formatNum(v, 0) : '—'}</td>;
                  })}
                  <td className="text-center font-bold text-foreground px-1.5 py-0.5 border-l-2 border-border/40 tabular-nums bg-muted/20 w-[70px] overflow-hidden whitespace-nowrap">{formatNum(totalPasto, 0)}</td>
                </tr>
                {/* DIFERENÇA */}
                <tr className={`border-t-2 ${hasDivergencia ? 'border-red-400' : 'border-emerald-400'}`}>
                  <td className={`font-extrabold px-2.5 py-1 border-r-2 border-border/40 text-[10px] w-[82px] overflow-hidden whitespace-nowrap ${hasDivergencia ? 'text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30' : 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/20'}`}>Dif.</td>
                  {CAT_COLS.map((c, idx) => {
                    const pv = pastoDataByCat.has(c.codigo) ? pastoDataByCat.get(c.codigo)! : null;
                    const sv = saldoMap.has(c.codigo) ? saldoMap.get(c.codigo)! : null;
                    const dif = (pv != null || sv != null) ? (pv ?? 0) - (sv ?? 0) : null;
                    return (
                      <td key={c.sigla} className={`text-center font-extrabold px-1 py-1 tabular-nums w-[42px] overflow-hidden whitespace-nowrap ${dif != null ? difCellClass(dif) : 'text-muted-foreground'}${idx === 4 ? ' border-r-2 border-border/40' : ''}`}>
                        {dif != null ? fmtDif(dif) : '—'}
                      </td>
                    );
                  })}
                  <td className={`text-center font-extrabold px-1.5 py-1 border-l-2 border-border/40 tabular-nums w-[70px] overflow-hidden whitespace-nowrap ${difCellClass(totalDiferenca)}`}>
                    {fmtDif(totalDiferenca)}
                  </td>
                </tr>
                {/* PESO */}
                <tr className="border-t border-border/20 bg-muted/20">
                  <td className="text-muted-foreground px-2.5 py-0.5 border-r-2 border-border/40 text-[8px] italic bg-muted/30 w-[82px] overflow-hidden whitespace-nowrap">Peso kg</td>
                  {CAT_COLS.map((c, idx) => {
                    const peso = pesoMedioByCat.get(c.codigo);
                    return <td key={c.sigla} className={`text-center text-[9px] italic text-muted-foreground px-1 py-0.5 tabular-nums w-[42px] overflow-hidden whitespace-nowrap${idx === 4 ? ' border-r-2 border-border/40' : ''}`}>{peso ? formatNum(peso, 1) : ''}</td>;
                  })}
                  {(() => {
                    let totalPesoAcc = 0;
                    let totalCabAcc = 0;
                    pesoMedioByCat.forEach((peso, codigo) => {
                      const cab = pastoDataByCat.has(codigo) ? pastoDataByCat.get(codigo)! : null;
                      if (cab != null) {
                        totalPesoAcc += peso * cab;
                        totalCabAcc += cab;
                      }
                    });
                    const pesoMedioTotal = totalCabAcc > 0 ? totalPesoAcc / totalCabAcc : null;
                    return (
                      <td className="text-center text-[9px] italic text-muted-foreground px-1.5 py-0.5 border-l-2 border-border/40 tabular-nums font-semibold bg-muted/30 w-[70px] overflow-hidden whitespace-nowrap">
                        {pesoMedioTotal ? formatNum(pesoMedioTotal, 1) : ''}
                      </td>
                    );
                  })()}
                </tr>
                {/* GMD — só após fechamento P1 de todos os pastos operacionais */}
                {mesFechado && (
                  <tr className="bg-muted/20">
                    <td className="text-muted-foreground px-2.5 py-0.5 border-r-2 border-border/40 text-[8px] italic bg-muted/30 w-[82px] overflow-hidden whitespace-nowrap">GMD</td>
                    {CAT_COLS.map((c, idx) => {
                      const g = gmdByCat.get(c.codigo);
                      return <td key={c.sigla} className={`text-center text-[9px] italic px-1 py-0.5 tabular-nums w-[42px] overflow-hidden whitespace-nowrap ${gmdColor(g ?? null)}${idx === 4 ? ' border-r-2 border-border/40' : ''}`}>{g != null ? formatNum(g, 3) : ''}</td>;
                    })}
                    <td className={`text-center text-[9px] italic px-1.5 py-0.5 border-l-2 border-border/40 tabular-nums bg-muted/30 w-[70px] overflow-hidden whitespace-nowrap ${gmdColor(gmdTotal)}`}>{gmdTotal != null ? formatNum(gmdTotal, 3) : ''}</td>
                  </tr>
                )}
              </tbody>
            </table>
            </TooltipProvider>
          </div>

            {/* FECH-TOPO-02 — os botões em 2 colunas (Resumo · GMD / Mapa · PDF / Documentos N · Ajustar), com borda; "Sugestões" saiu (está
                dentro do Ajustar); o Ajustar só aparece com divergência e tem o lugar dele */}
            {/* UI-MESES-PADRAO-01 — com a fita no navy, abaixo de 1.000px os botões seguem em 2 colunas ("Itens com lote" na linha inteira): em
                1 coluna eles ditavam a altura do topo (178px a 919×519) e o mapa caía abaixo da janela */}
            <div className="grid flex-none grid-cols-[auto_auto] content-start gap-1" data-testid="botoes-do-topo">
              <Button size="sm" variant="outline" className={BOTAO_DA_BARRA} title="Resumo por Atividade" onClick={() => setShowResumoAtividades(true)}>
                <BarChart3 className={ICONE_DA_BARRA} /> Resumo
              </Button>
              {/* FECH-TOPO-02 acerto 1 (Chat 07/11 21:55) — os 6 botões têm LUGAR FIXO nas duas vistas. O botão só existe com o destino
                  (ACESSOS-FIN-01: sem o callback, nada de botão); no lugar dele fica um `span` INVISÍVEL com a mesma classe e o mesmo rótulo
                  (não é botão: não clica, não foca, o leitor de tela não vê) — nunca some e puxa o vizinho */}
              {onNavigateToConferenciaGmd && (
                <Button size="sm" variant="outline" className={BOTAO_DA_BARRA} title="Conferência do GMD" onClick={() => onNavigateToConferenciaGmd({ ano: anoFiltro, mes: mesFiltro })}>
                  <Activity className={ICONE_DA_BARRA} /> GMD
                </Button>
              )}
              {!onNavigateToConferenciaGmd && <span className={LUGAR_DO_BOTAO} aria-hidden data-testid="lugar-gmd"><Activity className={ICONE_DA_BARRA} /> GMD</span>}
              {onNavigateToMapaPastos && (
                <Button size="sm" variant="outline" className={BOTAO_DA_BARRA} title="Mapa de Pastos" onClick={() => onNavigateToMapaPastos({ ano: anoFiltro, mes: mesFiltro })}>
                  <MapIcon className={ICONE_DA_BARRA} /> Mapa
                </Button>
              )}
              {!onNavigateToMapaPastos && <span className={LUGAR_DO_BOTAO} aria-hidden data-testid="lugar-mapa"><MapIcon className={ICONE_DA_BARRA} /> Mapa</span>}
              {/* CADERNO-CAMPO-01 peça 1 — o caderno é de UMA fazenda: no Global o botão não aparece (fica o lugar) */}
              {!isGlobal && fazendaAtual && (
                <Button size="sm" variant="outline" className={BOTAO_DA_BARRA} title="Exportar mês (PDF)" onClick={() => setExportarMesAberto(true)}>
                  <FileDown className={ICONE_DA_BARRA} /> PDF
                </Button>
              )}
              {(isGlobal || !fazendaAtual) && <span className={LUGAR_DO_BOTAO} aria-hidden data-testid="lugar-pdf"><FileDown className={ICONE_DA_BARRA} /> PDF</span>}
              <ExportarMesDialog open={exportarMesAberto} onOpenChange={setExportarMesAberto} ano={Number(anoFiltro)} mes={Number(mesFiltro)} />
              {/* FECH-DOCS-01 — "Documentos N": aparece SEMPRE (com zero também) */}
              <BotaoDocumentosDoMes curto
                clienteId={clienteAtual?.id ?? null}
                fazendaId={fazendaAtual?.id ?? null}
                fazendaNome={fazendaAtual?.nome ?? ''}
                anoMes={anoMes}
                classeDoIcone={`${ICONE_DA_BARRA} shrink-0`}
                className={buttonVariants({ variant: 'outline', size: 'sm', className: BOTAO_DA_BARRA })}
              />
              {showAdjustButton ? (
                <Button size="sm" variant="outline" className={`${BOTAO_DA_BARRA} ${BOTAO_AMBAR}`} title="Ajustar Conciliação" onClick={() => setShowReclassModal(true)}>
                  <Pencil className={ICONE_DA_BARRA} /> Ajustar
                </Button>
              ) : (
                /* o lugar do Ajustar é uma cópia INVISÍVEL dele (a mesma largura em toda janela: com 70px fixos a coluna mudava de largura a 1.024
                   e a tabela andava 8,8px ao trocar para um mês sem divergência — o desloca achou) */
                <Button size="sm" variant="outline" className={`${BOTAO_DA_BARRA} ${BOTAO_AMBAR} invisible`} aria-hidden tabIndex={-1} disabled
                  data-testid="lugar-ajustar">
                  <Pencil className={ICONE_DA_BARRA} /> Ajustar
                </Button>
              )}
              {ligacaoDosLotes ? (
                <span className={buttonVariants({ variant: 'outline', size: 'sm', className: `${BOTAO_DA_BARRA} min-w-[136px] max-[999px]:col-span-2 cursor-default tabular-nums ${ligacaoDosLotes.completo ? '' : BOTAO_AMBAR}` })}
                  title={ligacaoDosLotes.title} data-testid="ligacao-dos-lotes">
                  <Layers className={ICONE_DA_BARRA} /> {ligacaoDosLotes.texto}
                </span>
              ) : <span className={`${LUGAR_DO_BOTAO} min-w-[136px] max-[999px]:col-span-2`} aria-hidden data-testid="lugar-ligacao"><Layers className={ICONE_DA_BARRA} /> Itens com lote 0/0</span>}
            </div>
          </div>

        </div>
        </div>
      </div>

      {/* ═══ CARDS DOS PASTOS ═══ */}
      <div className="px-2 pt-2 pb-4">
        {/* FECH-ROLAGEM-02 (2) — releitura (o modal salvou) não troca a grade por "Carregando...": a rolagem fica na mesma altura */}
        {soNaPrimeiraLeitura(loading, fechamentos, anoMes, fazendaAtual?.id) ? (
          /* UI-ATUALIZANDO-01 fatia 1 — a 1ª leitura: a peça da marca no lugar do "Carregando..." em texto (a releitura segue sem trocar a grade) */
          <div className="relative h-[180px]" data-testid="fechamento-primeira-leitura"><VeuDoCarregando ativo atrasoMs={0} testid="veu-fechamento" /></div>
        ) : pastosAtivos.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <p>Nenhum pasto ativo para conciliação.</p>
            <p className="text-xs mt-1">Cadastre pastos na aba "Pastos" e marque "Entra na conciliação".</p>
          </div>
        ) : vista === 'mapa' ? (
          /* FECH-TOPO-02 — a "Divergência do Campeiro" não é pasto: fica fora do mapa e da faixa "Sem desenho no mapa" */
          <MapaDoFechamento pastos={pastosDoMapa} situacaoDe={getPastoStatus} paiDe={paiDoPiquete}
            onAbrir={handleOpenPasto} popupDe={dadosDoPopupDe} seletor={seletorDaVista} />
        ) : (
          <div className="flex flex-col gap-1">
            {/* a MESMA linha de 24px da vista Mapa (lá ela tem a faixa "Sem desenho no mapa"): o seletor não sai do lugar ao trocar */}
            <div className={`flex h-6 flex-none items-center gap-2 ${CLASSE_LINHA_PRESA}`} data-testid="linha-da-vista">{seletorDaVista}</div>
            <TooltipProvider delayDuration={200}>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-1.5">
                {segmentosDaGrade.map(seg => seg.tipo === 'pasto' ? renderCardDoPasto(seg.pasto) : renderGrupoDoFechamento(seg))}
              </div>
            </TooltipProvider>
          </div>
        )}

        {/* MAPA-LOTES-01 fatia 1: o modal do pasto sai do gancho único (o mesmo do Mapa de pastos e do Geo pastos) */}
        {modalDoPasto.modal}

        {onBackToConciliacao && (
          <button
            onClick={onBackToConciliacao}
            className="w-full flex items-center justify-center gap-1 text-sm font-bold text-primary bg-primary/10 rounded-lg py-2.5 transition-colors hover:bg-primary/20 mt-4"
          >
            <ArrowLeft className="h-4 w-4" /> Voltar para Conciliação de Categoria
          </button>
        )}
      </div>

      {/* ═══ DIALOGS ═══ */}
      {/* Fechar Mês */}
      <AlertDialog open={confirmBulkOpen} onOpenChange={setConfirmBulkOpen}>
        <AlertDialogContent className="max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-primary" />
              Fechar Mês
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm leading-relaxed">
              Fechamento da fazenda
              {fazendaAtual ? ` "${fazendaAtual.nome}"` : ''} para <strong>{formatAnoMes(anoMes)}</strong>.
              <br /><br />
              <strong>{pendentesCount} pasto(s)</strong> serão fechados. Pastos já fechados não serão alterados.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {/* A LISTA FICA FORA DO AlertDialogDescription: ele renderiza um <p>, e <div>
              dentro de <p> e' HTML invalido — o navegador fecha o paragrafo sozinho e o
              layout quebra. Por isso o texto acima ficou so com o que e' inline.
              ROLA, NAO TRUNCA: com 83 pastos a lista precisa caber sem estourar a tela,
              e "e mais 60" esconderia justamente o pasto que o operador precisa ver.
              Nome, cabecas e tipo de uso saem do MESMO que o card da tela ja mostra —
              nenhum campo novo. */}
          {pastosPendentes.length > 0 && (
            <div className="rounded-md border bg-muted/20">
              <div className="max-h-56 overflow-y-auto divide-y divide-border/60">
                {pastosPendentes.map(p => {
                  const fech = getFechamento(p.id);
                  const resumo = getResumo(fech, p);
                  const tipoUsoEfetivo = fech?.tipo_uso_mes || p.tipo_uso;
                  const isDiv = isPastoDivergencia(tipoUsoEfetivo);
                  return (
                    <div key={p.id} className="flex items-center justify-between gap-2 px-2 py-1 text-xs">
                      <span className="font-medium text-foreground truncate">{p.nome}</span>
                      <span className="flex shrink-0 items-center gap-2 tabular-nums text-muted-foreground">
                        <span>{resumo.totalCabecas > 0 ? `${formatNum(resumo.totalCabecas, 0)} cab` : '—'}</span>
                        {isDiv ? (
                          <span className="text-[9px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">⚠️ Divergência</span>
                        ) : tipoUsoEfetivo ? (
                          <span className="text-[9px] font-bold uppercase tracking-wider">{tipoUsoEfetivo.toUpperCase()}</span>
                        ) : null}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <p className="text-muted-foreground text-xs">Ação registrada para auditoria.</p>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={bulkClosing}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleBulkClose} disabled={bulkClosing}>
              {bulkClosing ? 'Fechando...' : `Fechar ${pendentesCount} pasto(s)`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Pré-checagem: pastos vazios sem Tipo de Uso */}
      <AlertDialog open={vazioCheckOpen} onOpenChange={(o) => { if (!marcandoVedado) setVazioCheckOpen(o); }}>
        <AlertDialogContent className="max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              Pastos sem Tipo de Uso
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm leading-relaxed">
              <strong>{pastosVaziosIds.length} pasto(s)</strong> estão vazios e sem Tipo de Uso definido:
              {/* FECH-CARDS-QUEBRA-01 (4): QUAIS — até 8 nomes, depois "+N" (a lista inteira no title) */}
              <span className="mt-1 block font-semibold text-foreground" data-testid="pastos-sem-tipo"
                title={pastosVaziosIds.map(id => pastos.find(x => x.id === id)?.nome ?? '?').join(', ')}>
                {nomesAteOito(pastosVaziosIds.map(id => pastos.find(x => x.id === id)?.nome ?? '?'))}
              </span>
              <br />
              Deseja marcá-los automaticamente como <strong>"Vedado"</strong> antes de fechar?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel disabled={marcandoVedado}>Cancelar</AlertDialogCancel>
            <Button
              variant="outline"
              onClick={pularVedadoEContinuar}
              disabled={marcandoVedado}
            >
              Não, continuar sem alterar
            </Button>
            <AlertDialogAction onClick={(e) => { e.preventDefault(); aplicarVedadoEContinuar(); }} disabled={marcandoVedado}>
              {marcandoVedado ? 'Marcando…' : 'Sim, marcar como Vedado e continuar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Reabrir Mês */}
      <AlertDialog open={confirmBulkReopenOpen} onOpenChange={setConfirmBulkReopenOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Unlock className="h-5 w-5 text-destructive" />
              Reabrir Mês
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm leading-relaxed">
              Reabrindo <strong>{fechadosCount} pasto(s)</strong> de
              {fazendaAtual ? ` "${fazendaAtual.nome}"` : ''} em <strong>{formatAnoMes(anoMes)}</strong>.
              <br /><br />
              Nenhum dado será alterado, apenas o status. Pilares dependentes serão invalidados automaticamente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={bulkReopening}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleBulkReopen} disabled={bulkReopening} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {bulkReopening ? 'Reabrindo...' : `Reabrir Mês`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Regenerar área */}
      <AlertDialog open={confirmRegenerarOpen} onOpenChange={(o) => { if (!regenerandoArea) setConfirmRegenerarOpen(o); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <RefreshCw className="h-5 w-5 text-amber-600" />
              Regenerar área
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm leading-relaxed">
              A área gravada de{fazendaAtual ? ` "${fazendaAtual.nome}"` : ''} em <strong>{formatAnoMes(anoMes)}</strong> será
              {' '}<strong>apagada e recalculada</strong> a partir dos pastos do conjunto fechado.
              <br /><br />
              Para refazer a área, o mês é conciliado antes: pasto aplicável sem card ganha um card já
              fechado, e card vazio que esteja aberto é fechado. Card aberto com dados interrompe a
              operação — nada é apagado.
              <br /><br />
              O rebanho não é afetado. Mês oficializado não regenera: reabra formalmente antes.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={regenerandoArea}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleRegenerarArea} disabled={regenerandoArea}>
              {regenerandoArea ? 'Regenerando...' : 'Regenerar área'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>


      {showReclassModal && (
        <Dialog open={showReclassModal} onOpenChange={setShowReclassModal}>
          <DialogContent
            className="max-w-5xl p-0"
            style={{ position: 'fixed', top: 'auto', bottom: '1rem', left: '50%', transform: 'translateX(-50%)', maxHeight: '85vh', overflowY: 'auto' }}
          >
            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr 240px' }}>

              {/* COL 1: Form */}
              <div className="p-3 border-r border-border/50">
                <p className="text-[11px] font-medium text-muted-foreground mb-2">
                  Reclassificar — {MESES_COLS[mesFiltro - 1]?.label}/{anoFiltro}
                </p>
                <ReclassificacaoFormFields state={reclassState} />
              </div>

              {/* COL 2: Sugestões */}
              <div className="p-3 border-r border-border/50">
                <p className="text-[9px] font-medium text-muted-foreground uppercase tracking-wider mb-2">
                  Sugestões de ajuste
                </p>
                {sugestoes.length === 0 ? (
                  <p className="text-[11px] text-muted-foreground">Nenhuma divergência encontrada.</p>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {sugestoes.map((s, i) => (
                      <div
                        key={i}
                        onClick={() => {
                          if (!s.acao) return;
                          reclassState.setCategoriaOrigem(s.acao.origemCodigo as any);
                          reclassState.setCategoriaDestino(s.acao.destinoCodigo as any);
                          reclassState.setQuantidade(String(s.acao.qtd));
                        }}
                        style={{
                          background: s.tipo === 'evolucao' ? '#EAF3DE' : '#FCEBEB',
                          border: `0.5px solid ${s.tipo === 'evolucao' ? '#639922' : '#E24B4A'}`,
                          borderRadius: '6px',
                          padding: '6px 8px',
                          cursor: s.acao ? 'pointer' : 'default',
                          display: 'flex',
                          gap: '6px',
                          alignItems: 'flex-start',
                        }}
                      >
                        <span style={{ fontSize: '11px', flexShrink: 0, color: s.tipo === 'evolucao' ? '#639922' : '#E24B4A' }}>
                          {s.tipo === 'evolucao' ? '↻' : '✕'}
                        </span>
                        <div>
                          <p style={{ fontSize: '10px', color: s.tipo === 'evolucao' ? '#3B6D11' : '#A32D2D', margin: 0, lineHeight: 1.4 }}>
                            {s.mensagem}
                          </p>
                          {s.acao && (
                            <p style={{ fontSize: '9px', color: s.tipo === 'evolucao' ? '#639922' : '#E24B4A', margin: '2px 0 0', opacity: 0.8 }}>
                              Clique para preencher
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* COL 3: Resumo */}
              <div className="p-3 bg-muted/30">
                <ReclassificacaoResumoPanel
                  quantidade={reclassQtdNum}
                  pesoKg={reclassPesoNum}
                  origemLabel={reclassState.origemLabel}
                  destinoLabel={reclassState.destinoLabel}
                  pesoMedioOrigem={reclassState.origemInfo?.pesoMedioKg ?? null}
                  statusOp={reclassState.statusOp}
                  onRequestRegister={async () => {
                    setReclassSubmitting(true);
                    try { await reclassState.handleSubmit(); } finally { setReclassSubmitting(false); }
                  }}
                  submitting={reclassSubmitting}
                  canRegister={reclassCanRegister}
                  onBack={() => setShowReclassModal(false)}
                  backLabel="Fechar"
                />
              </div>

            </div>
          </DialogContent>
        </Dialog>
      )}

      {!isGlobal && (
        <MapaRebanhoImportDialog
          open={showMapaImport}
          onOpenChange={setShowMapaImport}
          pastos={pastos}
          categorias={categorias}
          anoMes={anoMes}
          onImportar={handleImportMapa}
        />
      )}
    </div>
  );
}
