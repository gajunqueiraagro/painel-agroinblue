import { useManifestacao } from '@/components/fiscal/AManifestar';
import { chipDaManifestacao } from '@/lib/fiscal/manifestacao';
import { casaNaBusca } from '@/lib/texto/busca';
import { useEstadoDaReceita } from '@/hooks/useEstadoDaReceita';
import { AbrindoANota } from '@/components/financeiro-v2/AbrindoANota';
import { usePermissions } from '@/hooks/usePermissions';
import { CabecalhoDaTela } from '@/components/ui/cabecalho-da-tela';
import { SeletorDePeriodo } from '@/components/ui/seletor-de-periodo';
import { CaixaDeFiltros, LBL_DO_FILTRO, campoDoFiltro } from '@/components/filtros/CaixaDeFiltros';
import { rotuloDoIntervalo, type AtividadeDaSafra, type Intervalo } from '@/lib/periodo/intervaloDeDatas';
import { useBpoAtivo } from '@/hooks/useBpoAtivo';
import { moedaComSinal, ResumoDaListaV2 } from '@/components/financeiro-v2/ResumoDaListaV2';
import { CarregandoMini, VeuDoCarregando } from '@/components/marca/Atualizando';
import { chipsDosFiltros, periodoDosAnosEMeses, textoDosAnosEMeses, type FiltroDaCaixa } from '@/lib/financeiro/filtrosAtivosDaLista';
import type { ErroDeFormato } from '@/lib/financeiro/formatoDoLancamento';
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { formatMoeda } from '@/lib/calculos/formatters';
import { idDoLancamento, valorDividido } from '@/lib/financeiro/divisaoDaClassificacao';
import { ClassificacaoComSelo, textoDoSeloDaDivisao, ValorDaParte } from '@/components/financeiro-v2/CelulasDaDivisao';
// PR-FIN-STATUS-UX-03A-1 — domínio financeiro (dono único); statusOperacional (compartilhado) não é mais usado aqui.
import {
  STATUS_FINANCEIRO_OPCOES_FILTRO,
  STATUS_FILTRO_LABEL,
  isStatusFiltroFinanceiro,
  type StatusFiltroFinanceiro,
} from '@/lib/financeiro/statusFinanceiro';
import { isTransferenciaTipo } from '@/lib/financeiro/v2Transferencia';
import { contaEmFoco, formatarValorLinha } from '@/lib/financeiro/sinalPorConta';
import { SecaoSemCaixa } from '@/components/financeiro-v2/SecaoSemCaixa';
import { CelulaSafra, CelulaVinculos } from '@/components/financeiro-v2/ColunasDaListaV2';
import { Segmentado } from '@/components/ui/segmentado';
import {
  CHAVE_PREF, MODOS_SEM_CAIXA, NIVEIS_CLASSIFICACAO, ROTULO_NIVEL, caminhoDaClassificacao, gravarPreferencia,
  lerPreferencia, safraNaLista, secaoSemCaixaVisivel, textoDaClassificacao, vinculosDaLinha,
  SIM_NAO, type ModoSemCaixa, type NivelClassificacao,
} from '@/lib/financeiro/colunasDaListaV2';
import { useLancamentosConciliados, desfazerVinculo, desfazerGrupo } from '@/hooks/useConciliacaoDoMes';
import { useLancamentosComOC, rotuloOrigemOC } from '@/hooks/useLancamentosComOC';
import { iconeOrigemLancamento } from '@/v2/lib/origemLancamento';
import { useDocumentosDoCliente } from '@/hooks/useDocumentosDoCliente';
import { useParcelasDosLancamentos } from '@/hooks/useParcelasDosLancamentos';
import { useContratosDoCliente } from '@/hooks/useContratosDoCliente';
import { nomeEParcela } from '@/lib/financiamentos/nomeDaParcela';
import { docDaLinha, documentoCasaComFiltro, PLACEHOLDER_FILTRO_DOCUMENTO } from '@/lib/financeiro/documentoHelper';
import { quantasLinhasDoClipe } from '@/lib/financeiro/notaDosDocumentos';
import { JuntarLancamentosDialog } from '@/components/financeiro-v2/JuntarLancamentosDialog';
import { lerLancamentoDaLinha } from '@/lib/financeiro/partesDaClassificacao';
import { ResolverVencidosDialog } from '@/components/financeiro-v2/ResolverVencidosDialog';
import { useDuplicatasDaPagina } from '@/hooks/useDuplicatasDaPrevia';
import { fraseDoPar, quemFica, type ParDuplicata } from '@/lib/financeiro/duplicata';
import { ClipeDaLinha } from '@/components/financeiro-v2/ClipeDaLinha';
import { fraseDoLote } from '@/lib/financiamentos/cancelarParcela';
import { fraseDoLoteDeSplit } from '@/lib/conciliacao/cancelarFilhoDeSplit';
import { MinimodalOrigemLancamento } from '@/components/financeiro-v2/MinimodalOrigemLancamento';
import { useCoberturaExtrato } from '@/hooks/useCoberturaExtrato';
import { useCliente } from '@/contexts/ClienteContext';
import { usePodeAbrir, TELA_DA_OPERACAO } from '@/v2/hooks/usePodeAbrir';
import { contaSimpleValid } from '@/components/financeiro-v2/lancamentoDialogTabs';
import { validarLancamento, tipoDaContaNoPlano } from '@/lib/financeiro/validacaoLancamento';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { SearchableSelect, limparBuscasLembradas } from '@/components/ui/searchable-select';
import { FavorecidoSelect } from '@/components/shared/FavorecidoSelect';
import { SelectMultiplo } from '@/components/ui/select-multiplo';
import { casaComOValor, conjuntoDosFornecedores, ehLista, filtroDaLista, linhaSobOsEscolhidos, listaDoFiltro, listaDoValor, tituloDoCampoMultiplo, unicoOuTodos, valorDaLista } from '@/lib/filtros/selecaoMultipla';
import { apenasAtivos, guardarFiltros, lerFiltros, esquecerFiltros, chaveDoCliente } from '@/lib/financeiro/filtrosPersistidos';
import { CHAVE_RETORNO_OC, chaveRetornoOC, chipsVindosDaOC, extrasDoRetornoOC, type ExtrasRetornoOC } from '@/lib/financeiro/retornoOC';
import { camposForaDasOpcoes, type CampoDeCadastro, type Conferencia, type FiltrosDeCadastro, type OpcoesDoCliente } from '@/lib/financeiro/conferirFiltrosDaLista';
import { useConferenciaDosFiltros } from '@/hooks/useConferenciaDosFiltros';
import { ValorInexistente, CLASSE_DO_INEXISTENTE } from '@/components/shared/ValorInexistente';
import { Button } from '@/components/ui/button';
import { CorpoDaListaMemo, MenuDaLinhaSobDemanda } from '@/components/financeiro-v2/corpoDaLista';
import {
  TabelaDaLista, ThDaLista, LinhaDaLista, CelulaCaixinha, CelulaData, CelulaProduto, CelulaFornecedor, NomeNaCelula, CelulaFaz, CelulaValor,
  CelulaDoc, CelulaStatus, RotuloDoStatus, statusDaLinha,
} from '@/components/financeiro-v2/TabelaDaLista';
import { Textarea } from '@/components/ui/textarea';
import { MOTIVO_BLOQUEIO_TITULO_OC } from '@/lib/financeiro/cancelamentoLancamento';
import { Input } from '@/components/ui/input';
import { DatePicker } from '@/components/ui/date-picker';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ContaBancariaSelect } from '@/components/shared/ContaBancariaSelect';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ConciliarDoLancamento } from '@/components/conciliacao/ConciliarDoLancamento';
import { alvoDoLancamento, motivoSemConciliar, pendentesDaContaMes, vizinhoPendente } from '@/lib/conciliacao/idaEVolta';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Plus, Pencil, Copy, MoreHorizontal, ChevronLeft, ChevronRight, Zap, List, ChevronsUpDown, FilterX, Download, ArrowUp, ArrowDown, ArrowUpDown, Trash2, X, SlidersHorizontal, Maximize2, Minimize2, ExternalLink, Beef, CheckCircle2, FilePlus2, ListChecks, ChevronDown, ArrowLeftRight } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { useIsMobile } from '@/hooks/use-mobile';
import { useFazenda } from '@/contexts/FazendaContext';
import { useFinanceiroV2, dataDaDimensao, notificarLancamentosMudaram, type LancamentoV2, type FiltrosV2, type DimensaoDataFinanceiro } from '@/hooks/useFinanceiroV2';
import { CriarOCDoLegadoDialog } from '@/components/financeiro-v2/CriarOCDoLegadoDialog';
import { ConferirRateioDialog } from '@/components/financeiro-v2/ConferirRateioDialog';
import type { ItemNovoDoRateio } from '@/lib/financeiro/rateio/conferirRateio';
import { podeCriarOCDoLegado } from '@/lib/oc/criarDoLegado';
import { prefillDeDuplicar, type PrefillDuplicar } from '@/lib/financeiro/prefillDeDuplicar';
import { LancamentoV2Dialog } from '@/components/financeiro-v2/LancamentoV2Dialog';
import { NovoDeXmlDialog, notaParaAPrevia } from '@/components/financeiro-v2/NovoDeXmlDialog';
import { NovoMenuLancamentos } from '@/components/financeiro-v2/NovoMenuLancamentos';
import { NotasDaReceitaDialog } from '@/components/fiscal/NotasDaReceitaDialog';
import { desfazerIgnorarDaReceita, ignorarNotaDaReceita, registrarBemDeTerceiro, useNotasDaReceita } from '@/hooks/useNotasDaReceita';
import { Camada, useCamadas } from '@/components/ui/camadas';
import { buscarNaReceitaPelaChave } from '@/lib/fiscal/danfeDasNotasGuardadas';
import { chaveDoNomeDoXml, pedemAcao, type AbaDaReceita } from '@/lib/fiscal/notasDaReceita';
import { CaixaDeBoletosDialog } from '@/components/financeiro-v2/CaixaDeBoletosDialog';
import { prefillDoBoleto } from '@/lib/financeiro/boleto/caixaPorEmail';
import { contarBoletosQuePedemAcao } from '@/lib/financeiro/boleto/caixaApi';
import { NotaFiscalDialog, type NotaParaLancar } from '@/components/financeiro-v2/NotaFiscalDialog';
import { prefillDaNota, type DoXml } from '@/lib/financeiro/nfePrefill';
import { ModoRapidoGrid } from '@/components/financeiro-v2/ModoRapidoGrid';
import { FinanceiroV2ExportMenu } from '@/components/financeiro-v2/FinanceiroV2ExportMenu';
import { CorrecaoTransferenciasBanner } from '@/components/financeiro-v2/CorrecaoTransferenciasBanner';
import { SeloRegraFazenda } from '@/components/financeiro-v2/CorrecaoRegraFazenda';
import { format, parseISO } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { casaComABusca, linhaDoDocumento as linhaDoDocumentoDoFornecedor, montarOpcoes, rotulosDosFornecedores } from '@/lib/fornecedores/fornecedorTexto';
import { filiaisDoFornecedor } from '@/lib/fornecedores/filiaisDoFornecedor';
import { normalizarAtividade, casaTipoOperacao, textoDeFiltroDoOperador } from '@/lib/financeiro/filtrosListaV2';
import { temFiltroLimitante, FRASE_SEM_FILTRO, SEM_SAFRA, SEM_CULTURA } from '@/lib/financeiro/filtroLimitante';
import { CULTURAS_LANCAMENTO } from '@/lib/agri/rateioLancamento';
/* ⚠ A LISTA DE ATIVIDADES É A DO CARD DO MODAL — adendo do PR-FIN-SAFRA-ADM-01. Duplicá-la
   aqui é como o filtro ficou dois anos oferecendo Pecuária e Agricultura enquanto o resto do
   sistema já conhecia quatro: uma lista escrita à mão não sabe quando a outra cresce. */
import { ATIVIDADES } from '@/lib/financeiro/ultimaAtividade';
import { filtrosAplicadosDaLista } from '@/lib/financeiro/listaPaginadaV2';
import { lerListaInteira, abrirDivididasParaExportar, type PedirPaginaDaLista } from '@/lib/financeiro/exportacaoPelaLista';
import { TrocarFornecedorDialog } from '@/components/financeiro-v2/TrocarFornecedorDialog';
import { MenuAcoesEmMassa } from '@/components/financeiro-v2/MenuAcoesEmMassa';
import { PreviaDoLoteDialog } from '@/components/financeiro-v2/PreviaDoLoteDialog';
import { lerRespostaDoCancelar, lerRespostaDoRealizar, type RespostaDoLote } from '@/lib/financeiro/acoesEmMassa';
import { textoDaConta } from '@/lib/financeiro/contaDoLancamento';
import { hojeLocal } from '@/lib/datas/hojeLocal';
import { useListaPaginaV2 } from '@/hooks/useListaPaginaV2';
import { useAlturaAteOFim } from '@/hooks/useAlturaAteOFim';
import { leitorDeFornecedores } from '@/hooks/useFornecedoresDoCliente';
import {
  filtrosDaPaginaV2, ordemDaPaginaV2, contasNaOrdemDoApelido, type CampoDeOrdemV2, intervaloDaPaginaV2, paginasDaListaV2, reservasDaPaginaV2,
  lerPorPaginaV2, guardarPorPaginaV2, POR_PAGINA_V2, TOTAIS_VAZIOS, porPaginaV2DoTexto, textoDoPorPaginaV2, type PorPaginaV2, type PorPaginaV2Texto,
  fornecedoresDoFiltroV2, ordemDoFiltroDeFornecedor,
} from '@/lib/financeiro/listaPaginaV2';
import { codigoProntoDaLinha, corProntoDaLinha, faltaDoDocumentoDaLinha, formaEfetivaDaLinha, semNfDaLinha, type FiltroPronto } from '@/lib/financeiro/prontoParaPagar';
import { temProdutorRural, type FiltroDoLivro } from '@/lib/financeiro/livroCaixa';
import { CelulaDoLivro } from '@/components/financeiro-v2/MarcaDoLivroCaixa';
import { PontoProntoPagar } from '@/components/financeiro-v2/PontoProntoPagar';
import { FaltaParaPagarSelect, valorDoSegmentado } from '@/components/financeiro-v2/FaltaParaPagarSelect';
import { FormaPeloExtratoDialog } from '@/components/financeiro-v2/FormaPeloExtratoDialog';
import { RODAPE_REGUA, TextoReservado, reservaDeNumero } from '@/components/ui/regua-tabela';
import { apelidoDaConta } from '@/lib/financeiro/apelidoDaConta';
import type { ContextoDoPdf } from '@/lib/financeiro/linhasDoPdfLancamentos';
import { FORMAS_PAGAMENTO_V2 } from '@/lib/financeiro/formasPagamentoV2';
/* a volta do financiamento (ano, meses, contas) — P94: guardada POR CLIENTE (`chaveDoCliente`) */
const CHAVE_ESTADO_FIN = 'financeiro_v2_state';

/* a reserva dos totais do topo: o maior valor que a faixa mostra (dezenas de milhões) */
const RESERVA_TOTAL = 'R$ 00.000.000,00';
/* LANC-FILTROS-02a — a régua da caixa de filtros (UI-FONTES-REGUA-01): rótulo 9,5 · campo 24px a 10,5; no padrão cinza, ativo azul claro.
   OC-LISTA-LAYOUT-01: a régua e a caixa moram em `components/filtros/CaixaDeFiltros` (a mesma nas Operações Comerciais) */
const LBL = LBL_DO_FILTRO;
const campoCls = campoDoFiltro;
const AS_DUAS_ATIVIDADES: readonly AtividadeDaSafra[] = ['pecuaria', 'agricultura'];
const ROTULO_DATA_POR: Readonly<Record<string, string>> = { financeira: 'Financeira', competencia: 'Competência', vencimento: 'Vencimento', pagamento: 'Pagamento' };
const ROTULO_TIPO: Readonly<Record<string, string>> = { '1-Entradas': 'Entradas', '2-Saídas': 'Saídas', '3-Transferências': 'Transferências' };
/* FIN-PRONTO-PAGAR-01 — a contagem do seletor e dos totais Prontos/Faltando reserva 5 algarismos (o NJ tem ~5.700 linhas no ano) */
const RESERVA_CONTAGEM_PRONTO = '00.000';
/* UI-ESPACO-01 (E4, Gabriel 09:37) — Produto (5) e Fornecedor (6) ficam com a SOBRA da janela na lista normal (o Ampliado rola na
   horizontal e segue com a régua fixa); a mínima de cada uma é a da régua. Medido no mock: a 1168, 110/105 → 147/147 (barra aberta). */
const COLUNAS_FLEXIVEIS_DA_LISTA: readonly number[] = [5, 6];

/**
 * A memória da busca dos comboboxes desta tela.
 *
 * ⚠ UMA CHAVE POR FILTRO, NAO POR MONTAGEM. Cada um destes campos aparece DUAS
 * vezes no arquivo (a barra larga e a compacta) e as duas já compartilham o mesmo
 * estado de filtro; duas memórias para um filtro só fariam a busca mudar conforme
 * a largura da janela.
 *
 * ⚠ O PREFIXO COMUM É O QUE FAZ O "LIMPAR" FUNCIONAR: `limparBuscasLembradas`
 * apaga por prefixo, então uma chamada esquece as cinco. Uma chave fora do padrão
 * sobreviveria ao Limpar em silêncio.
 */
const PREFIXO_BUSCA = 'fin-v2-';
const CHAVE_BUSCA_MACRO      = `${PREFIXO_BUSCA}macro`;
const CHAVE_BUSCA_GRUPO      = `${PREFIXO_BUSCA}grupo`;
const CHAVE_BUSCA_CENTRO     = `${PREFIXO_BUSCA}centro`;
const CHAVE_BUSCA_SUBCENTRO  = `${PREFIXO_BUSCA}subcentro`;

// ── Sorting helpers ──

const CONTA_GROUP_ORDER: Record<string, number> = { cc: 0, inv: 1, cartao: 2 };

function sortContas<T extends { nome_conta: string; tipo_conta?: string | null; codigo_conta?: string | null }>(contas: T[]): T[] {
  return [...contas].sort((a, b) => {
    const tA = (a.tipo_conta || '').toLowerCase();
    const tB = (b.tipo_conta || '').toLowerCase();
    // Fallback: extract prefix from codigo_conta or nome_conta
    const prefA = tA || (a.codigo_conta || a.nome_conta).split('-')[0]?.toLowerCase() || '';
    const prefB = tB || (b.codigo_conta || b.nome_conta).split('-')[0]?.toLowerCase() || '';
    const gA = CONTA_GROUP_ORDER[prefA] ?? 99;
    const gB = CONTA_GROUP_ORDER[prefB] ?? 99;
    if (gA !== gB) return gA - gB;
    // Within same group, descending by numeric suffix from codigo_conta
    const codeA = a.codigo_conta || a.nome_conta;
    const codeB = b.codigo_conta || b.nome_conta;
    const numA = parseInt(codeA.split('-')[1] || '0', 10);
    const numB = parseInt(codeB.split('-')[1] || '0', 10);
    return numB - numA;
  });
}

/** Display name for a conta: prefer nome_exibicao, fallback to nome_conta */
function contaLabel(c: { nome_conta: string; nome_exibicao?: string | null; agencia?: string | null; numero_conta?: string | null; conta_digito?: string | null }): string {
  const nome = c.nome_exibicao || c.nome_conta;
  const parts: string[] = [];
  if (c.agencia) parts.push(c.agencia);
  if (c.numero_conta) {
    parts.push(c.conta_digito ? `${c.numero_conta}-${c.conta_digito}` : c.numero_conta);
  }
  if (parts.length > 0) return `${nome} (${parts.join(' ')})`;
  return nome;
}

const MACRO_ORDER = [
  'Receita Operacional',
  'Deduções de Receitas',
  'Entrada Financeira',
  'Custeio Produção',
  'Investimento',
  'Investimentos em Bovinos',
  'Saída Financeira',
  'Dividendos',
];

function sortMacros(macros: string[]): string[] {
  return [...macros].sort((a, b) => {
    const iA = MACRO_ORDER.indexOf(a);
    const iB = MACRO_ORDER.indexOf(b);
    const oA = iA >= 0 ? iA : 999;
    const oB = iB >= 0 ? iB : 999;
    if (oA !== oB) return oA - oB;
    return a.localeCompare(b, 'pt-BR');
  });
}

function sortFazendas<T extends { nome: string; id: string }>(fazendas: T[]): T[] {
  return [...fazendas].sort((a, b) => {
    const aIsAdmin = a.nome.toLowerCase().includes('administrativ');
    const bIsAdmin = b.nome.toLowerCase().includes('administrativ');
    if (aIsAdmin && !bIsAdmin) return 1;
    if (!aIsAdmin && bIsAdmin) return -1;
    return a.nome.localeCompare(b.nome, 'pt-BR');
  });
}

const MESES_LIST = [
  { value: '01', label: 'Jan' }, { value: '02', label: 'Fev' },
  { value: '03', label: 'Mar' }, { value: '04', label: 'Abr' },
  { value: '05', label: 'Mai' }, { value: '06', label: 'Jun' },
  { value: '07', label: 'Jul' }, { value: '08', label: 'Ago' },
  { value: '09', label: 'Set' }, { value: '10', label: 'Out' },
  { value: '11', label: 'Nov' }, { value: '12', label: 'Dez' },
];

// PR-FIN-STATUS-UX-03A-1 — labels/cores da coluna Status vêm do domínio único
//   (statusFinanceiro.ts): STATUS_FILTRO_LABEL / STATUS_FILTRO_COR. 'meta' legado exibe
//   "Meta (legado)" muted (valor persistido NÃO é mascarado nem agrupado em Previsto).

function fmtDate(d: string | null) {
  if (!d) return '-';
  /* FIN-V2-DESEMPENHO-01b (FIN-V2-SEM-CORTE-01): a data da casa é dd/mm/aaaa, inclusive nesta lista */
  try { return format(parseISO(d), 'dd/MM/yyyy'); } catch { return d; }
}
// Display compacto: só o número (tipo vai no tooltip)
function formatNF(l: LancamentoV2): string {
  return l.numero_documento?.trim() || '-';
}
/** O que a coluna Doc. escreve (PARC-LIVRES-01 passo 3): o texto padronizado do dono — "NF 000.000.518", "Rec. X", "Doc. X"… */
const lancamentoParaDoc = (l: LancamentoV2) => ({ tipo_documento: (l as any).tipo_documento ?? null, numero_documento: l.numero_documento });


export interface FinV2DrillFilters {
  ano?: string;
  mes?: number;
  tipo?: string; // '1-Entradas' | '2-Saídas'
  macro?: string;
  grupo?: string;
  centro?: string;
  subcentro?: string;
  statusTransacao?: string;
  /* FIN-VISAO-GERAL-01 PR 5 — "Ver na lista de Lançamentos ›" da gaveta: os filtros EQUIVALENTES, todos à vista na barra (P94: a
     tela nunca filtra o que não mostra). Com o drill, a lista NÃO lê a memória de filtros (nem a da sessão, nem a da volta da OC). */
  anos?: string[];
  meses?: string[];
  statusSelecionados?: string[];
  fazendaId?: string;
  contaOrigem?: string;
  /* PR 5b — a transferência de ENTRADA ("Transferências de outras contas"): a conta escolhida é a de DESTINO */
  contaDestino?: string;
  atividade?: string;
}

interface Props {
  onBack?: () => void;
  filtroAnoInicial?: string;
  filtroMesInicial?: number;
  onIntensiveToggle?: (active: boolean) => void;
  drillFilters?: FinV2DrillFilters | null;
  onAbrirFinanciamento?: (id: string) => void;
  /** PR-VENDA-V2-FINVINC-ABRIR-POR-LANCAMENTO-B1: id alvo a ser aberto no
   *  LancamentoV2Dialog assim que a aba montar/receber o valor. Resolvido
   *  por hook.buscarLancamentoPorId (sem depender da lista paginada). */
  lancamentoIdAlvo?: string | null;
  /** Disparado depois que o alvo foi consumido (aberto ou não-encontrado)
   *  para o pai zerar o estado e evitar re-abertura. */
  onLancamentoAlvoConsumido?: () => void;
  /** PR-B1-R2 — notifica o pai (V2Index) que o LancamentoV2Dialog fechou
   *  (salvar OU cancelar OU ESC/X — todos convergem em onClose). O pai decide
   *  se há drill a retornar. FinanceiroV2Tab é agnóstico ao drill. */
  onCloseDialog?: () => void;
  /** PR-OC-FIN-EDIT-FIX-02 — quando o alvo (flancId) veio da ação "Editar" da Programação da OC,
   *  libera a edição de favorecido no título OC. Só true nesse fluxo; row-click direto = false. */
  ocEditFavorecido?: boolean;
  /** PR-OC-FIN-EDIT-FIX-02 — abre a OC vinculada na aba Financeiro (navegação SPA), preservando os
   *  filtros atuais do Financeiro V2 (salvos em sessionStorage para restauração no retorno). */
  onAbrirOperacaoOCFinanceiro?: (operacaoId: string, tipo?: string | null) => void;
  /** DRE-PAINEL-01 — um pedido de outra tela para abrir as Notas da Receita já numa aba (o "Ver notas" da leitura do DRE → "A lançar").
   *  Atendido uma vez ao montar; quem pediu limpa o pedido em `onNotasDaReceitaPedidoAtendido`. */
  notasDaReceitaNaAba?: AbaDaReceita | null;
  onNotasDaReceitaPedidoAtendido?: () => void;
  /** NOTAS-RECEITA-CARD-SEMPRE-01 — "Cadastrar certificado" do card da Receita: leva a Cadastros › Produtores */
  onIrParaProdutores?: () => void;
}


function getInitialPageSize() {
  if (typeof window === 'undefined') return 30;
  const width = window.innerWidth;
  if (width < 768) return 12;
  if (width < 1024) return 20;
  return 30;
}

export function FinanceiroV2Tab({ onBack, filtroAnoInicial, filtroMesInicial, onIntensiveToggle, drillFilters, onAbrirFinanciamento, lancamentoIdAlvo, onLancamentoAlvoConsumido, onCloseDialog, ocEditFavorecido, onAbrirOperacaoOCFinanceiro, notasDaReceitaNaAba, onNotasDaReceitaPedidoAtendido, onIrParaProdutores }: Props) {
  const { fazendas, fazendaAtual, loading: fazendasCarregando } = useFazenda();
  const [pageSize] = useState(getInitialPageSize);
  const hook = useFinanceiroV2(pageSize);
  /* LANC-STATUS-CONCILIADO-01 — o mapa dos vínculos ativos, uma consulta por
     cliente. A lista carrega tudo em lote e pagina no cliente; um mapa completo
     é o que casa com ela, e trocar de página não repergunta nada. */
  const { clienteAtual } = useCliente();
  /* ACESSOS-02b — os atalhos desta tela para OUTRAS telas so' se oferecem a quem as acessa (`usePodeAbrir`, em cima do dono do
     acesso). A OC abre na tela propria dela (`TELA_DA_OPERACAO`); o contrato da parcela, em 'financiamentos'. A marca da linha (o icone da OC, o 🏦
     da parcela) continua: so' o controle que navega some. */
  const podeAbrirOC = usePodeAbrir(TELA_DA_OPERACAO);
  const podeAbrirFinanciamento = usePodeAbrir('financiamentos');
  /* FIN-V2-DESEMPENHO-01c — os vínculos SÓ dos lançamentos da página (uma consulta pequena por página; antes, as levas do cliente
     inteiro em segundo plano). A pílula "Conciliado" sai da marca da própria página (`conciliado` da RPC, o mesmo vínculo vivo); o
     mapa dá o detalhe (o `title` com o movimento, o ícone). Os ids chegam por estado: a página é lida mais abaixo. */
  const [idsDaPagina, setIdsDaPagina] = useState<string[]>([]);
  const { conciliados, recarregar: recarregarSoVinculos } = useLancamentosConciliados(clienteAtual?.id ?? null, idsDaPagina);
  /* a seção "sem caixa" também passa pelo `filtrarEmMemoria`: ele lê o mapa por ref, para não reler a seção a cada página
     (medido 22/10: nenhum lançamento sem caixa tem vínculo vivo — 0 de 365) */
  const conciliadosRef = useRef(conciliados);
  conciliadosRef.current = conciliados;
  /* VINCULAR-FIX-01 — o icone de OC da linha sai da PARTE VIVA, nao da origem: um lancamento vinculado
     (importado ou manual) tambem e' titulo da OC, e o desvinculado deixa de ser. Mesmo molde do mapa acima. */
  const lancamentosComOC = useLancamentosComOC(clienteAtual?.id ?? null);

  const coberturaExtrato = useCoberturaExtrato(clienteAtual?.id);
  /* PARC-LIVRES-01 passo 3 — os documentos por lançamento (os dele e os LIGADOS a ele: a nota da compra nas N parcelas), da mesma
     fonte da aba Documentos. É o que acende o clipe e dá o "NF 000.000.NNN" à parcela que não tem número próprio. */
  const { data: documentosPorLancamento } = useDocumentosDoCliente(clienteAtual?.id ?? null);
  const { data: parcelasDosLancamentos } = useParcelasDosLancamentos(clienteAtual?.id);
  const { data: contratosDoCliente } = useContratosDoCliente(clienteAtual?.id);

  /**
   * PR-FORN-01 — as opções e a contagem saem do RECORTE CARREGADO, não do catálogo.
   *
   * ⚠ FILTRO OFERECE O QUE EXISTE. São 2.554 fornecedores ativos no NJ e 274 com
   * lançamento em julho/2026 — medido em 09/09/2026. Oferecer os 2.554 é oferecer
   * 2.280 escolhas que devolvem lista vazia: isso não filtra, só afasta quem
   * filtraria. Mostre o desvio, não o caminho.
   *
   * ⚠ SEM LÓGICA DE `ativo`: entra quem tem lançamento no recorte, e em julho/2026
   * cinco deles estão inativos. Desativar um fornecedor não apaga o que ele
   * movimentou — escondê-lo tornaria o lançamento inalcançável pelo filtro.
   *
   * ⚠ LISTA E CONTAGEM VÊM DO MESMO RECORTE: o `· N` diz quantos lançamentos aquele
   * fornecedor tem no que está na tela, e por isso nunca é zero nem contradiz a lista
   * que aparece ao escolhê-lo. Também separa os seis "Wilson" do NJ, que era a razão
   * de existir do número. Antes vinha de `fn_fornecedores_com_uso`, contando a base
   * inteira: uma chamada de 395 ms por abertura para responder outra pergunta.
   *
   * ⚠ A LISTA NÃO ENCOLHE AO SELECIONAR, e isso é estrutural: `fornecedorFiltro` é
   * filtro de memória (`filteredLancamentos`) e não entra no plano do servidor, então
   * `hook.lancamentos` continua sendo o recorte inteiro depois da escolha. Se um dia
   * esse filtro subir para a query, esta lista passa a ter uma opção só e vira
   * armadilha: não dá para trocar de fornecedor sem antes voltar para "Todos".
   *
   * O nome vem do catálogo porque o lançamento carrega só o id. Id sem nome é omitido:
   * órfão não existe no banco (medido: 0 em 09/09/2026), então o único caso é a corrida
   * de carga — e ela se resolve sozinha quando `fornecedores` chega.
   */
  /* FORN-NOME-EXIBIDO-01 — os fornecedores do RECORTE e o rótulo de cada um (`rotulosDosFornecedores`, o dono): o filtro e a grade
     leem o MESMO rótulo, então "…0007-69" / "sem CNPJ" e "inativo" aparecem iguais nos dois. */
  /* FIN-V2-DESEMPENHO-01b — com a página do servidor não há mais "todas as linhas" na tela: o filtro e a grade leem o CADASTRO do
     cliente inteiro (os parecidos e o "inativo" saem dele), e o uso (`· N`) deixou de existir. */
  const rotulosDoRecorte = useMemo(() => rotulosDosFornecedores(hook.fornecedores), [hook.fornecedores]);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const currentYear = new Date().getFullYear();
  const [anos, setAnos] = useState<string[]>(() => {
    const arr: string[] = [];
    for (let y = currentYear; y >= currentYear - 5; y--) arr.push(String(y));
    return arr;
  });

  // Load dynamic years from DB
  useEffect(() => {
    if (drillFilters) return; /* PR 5 — com o drill, só os filtros dele (à vista na barra) */
    /* P94 — a volta do financiamento também é do cliente (`financeiro_v2_state:<cliente>`); a chave de antes, sem cliente, não volta */
    if (!clienteAtual?.id) return;
    const chaveEstado = chaveDoCliente(CHAVE_ESTADO_FIN, clienteAtual.id);
    sessionStorage.removeItem(CHAVE_ESTADO_FIN);
    const saved = sessionStorage.getItem(chaveEstado);
    if (!saved) return;
    try {
      const state = JSON.parse(saved);
      if (state.ano) setAnosSelecionados(state.ano === '__todos__' ? [] : [state.ano]);
      if (Array.isArray(state.mesesSelecionados)) setMesesSelecionados(state.mesesSelecionados);
      if (state.contaOrigem) setContaOrigem(state.contaOrigem);
      if (state.contaDestino) setContaDestino(state.contaDestino);
      sessionStorage.removeItem(chaveEstado);
    } catch (e) {
      console.error('Erro ao restaurar estado do financeiro', e);
    }
  }, []);

  useEffect(() => {
    hook.loadAnosDisponiveis().then(setAnos);
  }, [hook.loadAnosDisponiveis]);

  const defaultFazendaId = fazendaAtual?.id !== '__global__' ? fazendaAtual?.id || '__all__' : '__all__';

  const getDefaults = () => ({
    fazendaId: defaultFazendaId,
    /* ⚠ O PADRÃO É UM ANO SÓ, não "todos": abrir a lista com dez anos de lançamentos é a
       consulta mais cara do sistema, e ninguém pediu por ela. */
    anosSelecionados: [filtroAnoInicial || String(currentYear)],
    mesesSelecionados: filtroMesInicial ? [String(filtroMesInicial).padStart(2, '0')] : [] as string[],
    statusSelecionados: [],   // PR-FIN-STATUS-UX-03A-1 — multisseleção; vazio = Todos (never[] → StatusFiltroFinanceiro[])
    tipoOperacao: '__all__',
    contaOrigem: '__all__',
    contaDestino: '__all__',
    macroFiltro: '__all__',
    grupoFiltro: '__all__',
    centroFiltro: '__all__',
    subcentroFiltro: '__all__',
    produtoFiltro: '',
    documentoFiltro: '',
    fornecedorFiltro: '__all__',
    atividadeFiltro: '__all__',
    safraFiltro: '__all__',
    culturaFiltro: '__all__',
  });

  const defaults = getDefaults();
  const [fazendaId, setFazendaId] = useState(defaults.fazendaId);
  /**
   * ⚠ O ANO VIROU LISTA — FIN-LISTA-MULTIANO-01, e `ano` continua existindo como DERIVADO.
   * Ele alimenta a exportação e o guard "selecione uma fazenda e um ano"; trocá-los por array
   * num PR de filtro seria arrastar duas telas junto. Lista vazia = "Todos", que é o mesmo
   * que o `'__todos__'` sempre significou.
   */
  const [anosSelecionados, setAnosCru] = useState<string[]>(defaults.anosSelecionados);
  /* LANC-FILTROS-02a (Gabriel 25/11, D1 a) — o PERÍODO do seletor (o mesmo do DRE) no lugar de Ano/Mês no desktop: vai ao banco como
     `de`/`ate` e MANDA. Quem mexe em ano/mês (o mobile, o drill, a memória antiga, a barra global, o Limpar) volta ao par ano × mês: os
     dois setters abaixo limpam o período — um lugar só, em vez de lembrar em cada um dos chamadores. */
  const [periodo, setPeriodo] = useState<Intervalo | null>(null);
  const setAnosSelecionados = useCallback((v: string[] | ((prev: string[]) => string[])) => { setPeriodo(null); setAnosCru(v); }, []);
  const [anoPopoverOpen, setAnoPopoverOpen] = useState(false);
  const ano = anosSelecionados.length === 1 ? anosSelecionados[0] : (anosSelecionados.length === 0 ? '__todos__' : anosSelecionados[0]);
  const anoLabel = anosSelecionados.length === 0
    ? 'Todos'
    : anosSelecionados.length === 1
      ? anosSelecionados[0]
      : `${anosSelecionados.length} anos`;
  const toggleAno = (val: string) => setAnosSelecionados(prev =>
    prev.includes(val) ? prev.filter(a => a !== val) : [...prev, val].sort());
  const [mesesSelecionados, setMesesCru] = useState<string[]>(defaults.mesesSelecionados);
  const setMesesSelecionados = useCallback((v: string[] | ((prev: string[]) => string[])) => { setPeriodo(null); setMesesCru(v); }, []);
  const [statusSelecionados, setStatusSelecionados] = useState<StatusFiltroFinanceiro[]>(defaults.statusSelecionados);
  const [statusPopoverOpen, setStatusPopoverOpen] = useState(false);
  const [tipoOperacao, setTipoOperacao] = useState(defaults.tipoOperacao);
  const [contaOrigem, setContaOrigem] = useState(defaults.contaOrigem);
  const [contaDestino, setContaDestino] = useState(defaults.contaDestino);
  const [macroFiltro, setMacroFiltro] = useState(defaults.macroFiltro);
  const [grupoFiltro, setGrupoFiltro] = useState(defaults.grupoFiltro);
  const [centroFiltro, setCentroFiltro] = useState(defaults.centroFiltro);
  const [subcentroFiltro, setSubcentroFiltro] = useState(defaults.subcentroFiltro);
  const [produtoFiltro, setProdutoFiltro] = useState(defaults.produtoFiltro);
  const [documentoFiltro, setDocumentoFiltro] = useState(defaults.documentoFiltro);
  const [fornecedorFiltro, setFornecedorFiltro] = useState(defaults.fornecedorFiltro);
  /* FIN-FILTRO-FILIAIS-01 (Gabriel 04/11) — "+ filiais (N)": o escolhido + os cadastros da mesma raiz do CNPJ (`filiaisDoFornecedor`, a regra
     única; inativos entram, mesclado não). MARCADA por padrão; trocar de fornecedor volta a marcar. `conjuntoDoFornecedor` nulo = só o
     escolhido (o filtro de sempre). */
  const [soOEscolhido, setSoOEscolhido] = useState(false);
  useEffect(() => { setSoOEscolhido(false); }, [fornecedorFiltro]);
  /* FIN-FILTROS-02 (adendo 12:58, Gabriel: "como escolho MAIS DE UM fornecedor?") — o `fornecedorFiltro` guardado continua TEXTO: os ids
     separados por vírgula (`listaDoFiltro`/`filtroDaLista`); o salvo/URL/sessão de antes (um id) abre como lista de 1. Um só escolhido =
     `fornecedorUnico` (o caminho de sempre: `fornecedor_id`); dois ou mais vão como `fornecedor_ids` (a RPC já os lê — o "+ filiais"). */
  const fornecedoresEscolhidos = useMemo(() => listaDoFiltro(fornecedorFiltro), [fornecedorFiltro]);
  const fornecedorUnico = fornecedoresEscolhidos.length === 1 ? fornecedoresEscolhidos[0] : '__all__';
  const filiaisDoEscolhido = useMemo(() => (fornecedorUnico === '__all__' ? [] : filiaisDoFornecedor(hook.fornecedores, fornecedorUnico)),
    [hook.fornecedores, fornecedorUnico]);
  /* com "+ filiais" marcada, cada escolhido leva as filiais dele (a união); um só sem filial = nulo (o filtro de sempre) */
  const conjuntoDoFornecedor = useMemo(() => conjuntoDosFornecedores(fornecedoresEscolhidos, (id) => filiaisDoFornecedor(hook.fornecedores, id), soOEscolhido),
    [fornecedoresEscolhidos, hook.fornecedores, soOEscolhido]);
  const [atividadeFiltro, setAtividadeFiltro] = useState(defaults.atividadeFiltro);
  /**
   * O filtro de Safra — FIN-LISTA-FILTROS-01b.
   *
   * ⚠ A SENTINELA VEM DO MÓDULO DA REGRA, não de um `const` aqui dentro — FIN-LISTA-CRASH-
   * SAFRA-01. Ela era declarada NO CORPO do componente, depois do `useMemo` que a usava, e o
   * callback do `useMemo` RODA NO RENDER: a constante estava na zona morta temporal e a tela
   * inteira caía com `Cannot access 'SEM_SAFRA' before initialization`. Importada, não há
   * ordem a respeitar — e a sentinela passa a ter uma definição só, ao lado da regra que
   * decide se ela limita.
   * ⚠ TRÊS ESTADOS, NÃO DOIS: `__all__` (todas), `SEM_SAFRA` (só as linhas sem safra) e um
   * id. "Sem safra" precisa de sentinela própria porque `safra_id === null` não cabe num
   * `value` de `Select`, e reaproveitar `__all__` faria "todas" e "nenhuma" serem a mesma
   * escolha — que é exatamente o que se quer distinguir ao caçar financiamento e
   * administrativo, os dois grupos que NÃO devem ter safra.
   * ⚠ E ESCOLHER UMA SAFRA NÃO MEXE NA ATIVIDADE. No modal, a safra e o card falam da mesma
   * decisão e um segue o outro; aqui são dois filtros soltos, e amarrar um ao outro tiraria
   * do operador a pergunta que ele veio fazer — "o que de pecuária está na safra da lavoura?".
   */
  const [safraFiltro, setSafraFiltro] = useState(defaults.safraFiltro);
  /* FIN-AUDITORIA-CULTURA-01 — a pergunta "quais lançamentos são de mandioca", que antes só
     se respondia abrindo um por um. */
  const [culturaFiltro, setCulturaFiltro] = useState(defaults.culturaFiltro);
  // PR-FIN-GRADE-DATAS-03 — dimensão temporal soberana da grade. Estado dura só enquanto a tela está
  //   montada (sem localStorage/sessionStorage/URL/preferência persistida). Padrão 'financeira'.
  const [dataPor, setDataPor] = useState<DimensaoDataFinanceiro>('financeira');
  // Estreitamento por control-flow (sem cast): valida a string do Select contra a união.
  /* P94 — o que veio do instantâneo da OC (chip na faixa dos totais enquanto vale) e os avisos da conferência dos filtros restaurados */
  const [vindoDaOC, setVindoDaOC] = useState<Partial<Pick<ExtrasRetornoOC, 'dataPor' | 'mostrarSemCaixa'>>>({});
  const [avisosDoFiltro, setAvisosDoFiltro] = useState<string[]>([]);
  const handleDataPorChange = (v: string) => {
    if (v === 'financeira' || v === 'competencia' || v === 'vencimento' || v === 'pagamento') {
      setDataPor(v);
    }
  };

  /**
   * ⚠ O ANO GLOBAL PASSA A MOVER A LISTA — FIN-LISTA-FILTRO-FONTE-01 (defeito 3).
   *
   * `filtroAnoInicial` era lido SÓ no inicializador do `useState`, então trocar o ano na barra
   * global não movia esta tela — ela ficava no ano em que foi montada. Onze outras telas
   * (`FechamentoTab`, `MapaPastosTab`, `ConciliacaoTab`, `FinanceiroCaixaTab`, …) já têm
   * exatamente este efeito; esta era a exceção, e a exceção não estava escrita em lugar nenhum.
   * ⚠ SÓ A ROTA `/` PASSA A PROP. O `/v2` monta sem ela, e lá o período do cabeçalho
   * (`f_de`/`f_ate`) não comanda a lista — são modelos que não se tocam, e amarrá-los é
   * decisão de produto, não conserto.
   */
  useEffect(() => {
    if (filtroAnoInicial) setAnosSelecionados([filtroAnoInicial]);
  }, [filtroAnoInicial]);

  useEffect(() => {
    if (filtroMesInicial) setMesesSelecionados([String(filtroMesInicial).padStart(2, '0')]);
  }, [filtroMesInicial]);

  /**
   * APLICA UM CONJUNTO DE FILTROS GUARDADO (a memória do cliente ou o instantâneo da OC) — extraído do efeito de restauração no P94,
   * porque a troca de cliente com a tela aberta aplica a memória DO NOVO cliente pelo mesmo caminho. O que não existir no cliente a
   * conferência tira depois (`useConferenciaDosFiltros`), quando as opções carregarem.
   */
  const aplicarFiltrosGuardados = (f: any, doInstantaneo: boolean) => {
    /* OC-HOMOLOG-FIX-02 — "Data por" e o sem caixa voltam SO' do instantaneo da OC; a memoria geral nao os
       guarda (decisao do PR-FIN-GRADE-DATAS-03 mantida). Cultura ja' voltava pela linha de baixo. */
    if (doInstantaneo) {
      const extras = extrasDoRetornoOC(f);
      if (extras.dataPor !== undefined) setDataPor(extras.dataPor);
      if (extras.mostrarSemCaixa !== undefined) setModoSemCaixa(extras.mostrarSemCaixa ? 'mostrar' : 'ocultar');
      /* P94 — o que a OC trouxe e muda o recorte fica à vista, como chip na faixa dos totais */
      setVindoDaOC({ dataPor: extras.dataPor, mostrarSemCaixa: extras.mostrarSemCaixa });
    }
    if (f.fazendaId !== undefined) setFazendaId(f.fazendaId);
    /* Compatibilidade com o que foi guardado antes da multisseleção: um `ano` solto vira
       lista de um. Sem isto, quem tem sessão aberta volta com a lista vazia = "Todos". */
    if (Array.isArray(f.anosSelecionados)) setAnosSelecionados(f.anosSelecionados);
    else if (f.ano !== undefined) setAnosSelecionados(f.ano === '__todos__' ? [] : [f.ano]);
    if (Array.isArray(f.mesesSelecionados)) setMesesSelecionados(f.mesesSelecionados);
    /* LANC-FILTROS-02a — o período volta DEPOIS do ano/mês (os setters deles o limpam) */
    if (Array.isArray(f.periodo) && f.periodo.length === 2 && typeof f.periodo[0] === 'string' && typeof f.periodo[1] === 'string') {
      setPeriodo({ de: f.periodo[0], ate: f.periodo[1] });
    }
    if (Array.isArray(f.statusSelecionados)) setStatusSelecionados(f.statusSelecionados.filter(isStatusFiltroFinanceiro));
    if (f.tipoOperacao !== undefined) setTipoOperacao(f.tipoOperacao);
    if (f.contaOrigem !== undefined) setContaOrigem(f.contaOrigem);
    if (f.contaDestino !== undefined) setContaDestino(f.contaDestino);
    if (f.macroFiltro !== undefined) setMacroFiltro(f.macroFiltro);
    if (f.grupoFiltro !== undefined) setGrupoFiltro(f.grupoFiltro);
    if (f.centroFiltro !== undefined) setCentroFiltro(f.centroFiltro);
    if (f.subcentroFiltro !== undefined) setSubcentroFiltro(f.subcentroFiltro);
    /* Chat 11:09: o e-mail que o autopreencher do navegador pôs num filtro de texto e a memória guardou não volta */
    if (f.produtoFiltro !== undefined) setProdutoFiltro(textoDeFiltroDoOperador(f.produtoFiltro));
    if (f.documentoFiltro !== undefined) setDocumentoFiltro(textoDeFiltroDoOperador(f.documentoFiltro));
    if (f.fornecedorFiltro !== undefined) setFornecedorFiltro(f.fornecedorFiltro);
    if (f.atividadeFiltro !== undefined) setAtividadeFiltro(f.atividadeFiltro);
    if (f.safraFiltro !== undefined) setSafraFiltro(f.safraFiltro);
    if (f.culturaFiltro !== undefined) setCulturaFiltro(f.culturaFiltro);
  };

  // ── Restauração de filtros ao voltar de FinanciamentoDetalhe ──
  useEffect(() => {
    /* ⚠ DUAS FONTES, UMA PRECEDÊNCIA — FIN-LISTA-FILTROS-01a. O `return_filters` é o
       instantâneo de uma ida e volta declarada (abrir a OC e voltar), e leva TUDO, inclusive
       o que está no padrão: ele restaura uma tela específica. Os filtros ATIVOS da sessão são
       a memória geral, e só guardam o que difere do padrão. Quando os dois existem, o
       instantâneo vence — ele descreve a tela de onde o operador saiu há dois cliques.
       ⚠ E É UM EFEITO SÓ, de propósito: dois efeitos de restauração competindo pela mesma
       montagem dependeriam da ordem de declaração para decidir quem escreve por último.
       ⚠ P94 — AS DUAS SÃO DO CLIENTE (`<chave>:<cliente>`): a de outro cliente nunca volta; a de antes, sem cliente, sai sem aplicar. */
    if (drillFilters) return; /* PR 5 — com o drill, a memória não entra: a lista mostra só os filtros dele */
    const cli = clienteAtual?.id;
    if (!cli) return;
    sessionStorage.removeItem(CHAVE_RETORNO_OC);
    const instantaneo = sessionStorage.getItem(chaveRetornoOC(cli));
    const raw = instantaneo ?? (() => {
      const ativos = lerFiltros(cli);
      return ativos ? JSON.stringify(ativos) : null;
    })();
    if (!raw) return;
    try {
      aplicarFiltrosGuardados(JSON.parse(raw), !!instantaneo);
    } catch (e) {
      console.error('[FinanceiroV2Tab] erro ao restaurar filtros:', e);
    } finally {
      sessionStorage.removeItem(chaveRetornoOC(cli));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * ⚠ GUARDA SÓ O QUE ESTÁ ATIVO, a cada mudança — FIN-LISTA-FILTROS-01a.
   *
   * ⚠ ESTE EFEITO PRECISA VIR DEPOIS DO DE RESTAURAÇÃO, e a ordem é a correção inteira: os
   * dois rodam na montagem, e efeitos disparam na ordem em que são DECLARADOS. Declarado
   * antes, este veria o estado ainda no padrão, gravaria `{}` — que é o mesmo que apagar — e
   * a restauração leria um storage que ele acabou de limpar. O filtro guardado sumiria
   * exatamente no momento de ser usado, e o sintoma seria "nunca lembra".
   */
  useEffect(() => {
    /* P94 — guarda no cliente ATUAL. ⚠ O cliente NÃO entra nas dependências: na troca, o estado ainda é o do anterior até o efeito
       da troca voltá-lo ao padrão; gravar nesse instante poria os filtros do cliente anterior na memória do novo. */
    const cli = clienteAtual?.id;
    if (!cli) return;
    const p = getDefaults();
    guardarFiltros(cli, apenasAtivos(
      {
        fazendaId, anosSelecionados, mesesSelecionados, statusSelecionados, tipoOperacao,
        contaOrigem, contaDestino, macroFiltro, grupoFiltro, centroFiltro,
        subcentroFiltro, produtoFiltro, documentoFiltro, fornecedorFiltro, atividadeFiltro,
        safraFiltro,
        culturaFiltro,
        periodo: periodo ? [periodo.de, periodo.ate] : [],
      },
      {
        fazendaId: p.fazendaId, anosSelecionados: p.anosSelecionados, mesesSelecionados: p.mesesSelecionados,
        statusSelecionados: p.statusSelecionados, tipoOperacao: p.tipoOperacao,
        contaOrigem: p.contaOrigem, contaDestino: p.contaDestino, macroFiltro: p.macroFiltro,
        grupoFiltro: p.grupoFiltro, centroFiltro: p.centroFiltro, subcentroFiltro: p.subcentroFiltro,
        produtoFiltro: p.produtoFiltro, documentoFiltro: p.documentoFiltro,
        fornecedorFiltro: p.fornecedorFiltro, atividadeFiltro: p.atividadeFiltro,
        safraFiltro: p.safraFiltro,
        culturaFiltro: p.culturaFiltro,
        periodo: [],
      },
    ));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fazendaId, anosSelecionados, mesesSelecionados, periodo, statusSelecionados, tipoOperacao, contaOrigem,
      contaDestino, macroFiltro, grupoFiltro, centroFiltro, subcentroFiltro, produtoFiltro,
      documentoFiltro, fornecedorFiltro, atividadeFiltro, safraFiltro, culturaFiltro]);

  const abrirFinanciamentoDaParcela = async (l: any) => {
    const salvarEstado = () => clienteAtual?.id && sessionStorage.setItem(chaveDoCliente(CHAVE_ESTADO_FIN, clienteAtual.id), JSON.stringify({
      ano, mesesSelecionados, contaOrigem, contaDestino,
    }));

    // Captação: financiamento_id direto no lançamento
    if (l.financiamento_id && (l.origem_tipo === 'financiamento_captacao' || l.origem_lancamento === 'financiamento')) {
      if (!onAbrirFinanciamento) {
        toast.info('Este lançamento vem de financiamento. Abra pelo módulo de Financiamentos.');
        return;
      }
      salvarEstado();
      onAbrirFinanciamento(l.financiamento_id);
      return;
    }

    // Parcelas de amortização/juros: buscar em financiamento_parcelas
    const { data: parcela } = await supabase
      .from('financiamento_parcelas')
      .select('financiamento_id')
      .or(`lancamento_id.eq.${l.id},lancamento_juros_id.eq.${l.id}`)
      .maybeSingle();

    if (parcela?.financiamento_id) {
      if (!onAbrirFinanciamento) {
        toast.info('Este lançamento vem de financiamento. Abra pelo módulo de Financiamentos.');
        return;
      }
      salvarEstado();
      onAbrirFinanciamento(parcela.financiamento_id);
      return;
    }

    // Fallback: buscar em financiamentos por lancamento_captacao_id
    const { data: fin } = await supabase
      .from('financiamentos')
      .select('id')
      .eq('lancamento_captacao_id', l.id)
      .maybeSingle();

    if (fin?.id) {
      if (!onAbrirFinanciamento) {
        toast.info('Este lançamento vem de financiamento. Abra pelo módulo de Financiamentos.');
        return;
      }
      salvarEstado();
      onAbrirFinanciamento(fin.id);
      return;
    }

    toast.error('Vínculo de origem não encontrado para este lançamento.');
  };
  const [mesPopoverOpen, setMesPopoverOpen] = useState(false);
  // Track if macro/centro were auto-filled by subcentro
  const [macroLocked, setMacroLocked] = useState(false);

  const [mode, setMode] = useState<'list' | 'rapido'>('list');
  const [dialogOpen, setDialogOpen] = useState(false);
  /* OC-CRIAR-DO-LEGADO-01 — o recebimento legado de onde nasce a OC (null = dialogo fechado). */
  const [criarOCDe, setCriarOCDe] = useState<string | null>(null);
  /* RATEIO-HIGINO-01 — o pagamento (transferência para a conta comum) cuja relação se confere (null = fechado). */
  const [conferirRateioDe, setConferirRateioDe] = useState<LancamentoV2 | null>(null);
  const [editingLanc, setEditingLanc] = useState<LancamentoV2 | null>(null);
  /* O prefill do "Duplicar" (PR-FIN-DUPLICAR-ABRE-MODAL-01): só existe entre o clique e o fechar do dialog. */
  const [prefillDuplicar, setPrefillDuplicar] = useState<PrefillDuplicar | null>(null);
  /* FIN-NFE-XML-01d — "Novo a partir de XML": a lista de notas fica MONTADA enquanto o "Novo lançamento" de uma delas esta'
     aberto por cima (so' escondida), para a linha voltar marcada "lançada". Nada daqui e' gravado: quem grava e' o Salvar do
     lancamento, pelo caminho de sempre. */
  const [xmlAberto, setXmlAberto] = useState(false);
  /* BOLETO-DDA-API-01 D1c — a caixa de boletos (aberta pelo "+ Novo ▾") e o selo do botão: os que pedem ação, relidos ao fechar a caixa */
  const [caixaAberta, setCaixaAberta] = useState(false);
  const [boletosPedemAcao, setBoletosPedemAcao] = useState<number | null>(null);
  useEffect(() => {
    if (!clienteAtual?.id || caixaAberta) return;
    let vivo = true;
    void contarBoletosQuePedemAcao(clienteAtual.id).then((n) => { if (vivo) setBoletosPedemAcao(n); });
    return () => { vivo = false; };
  }, [clienteAtual?.id, caixaAberta]);
  /* NOTAS-RECEITA F3.4 MÍNIMA — as notas que a busca da Receita gravou (só leitura): o selo do "+ Novo" (D2), a lista, e o XML que o
     "Lançar" entrega ao "Da nota fiscal" de hoje (D1) */
  const receita = useNotasDaReceita(clienteAtual?.id ?? null);
  const [receitaAberta, setReceitaAberta] = useState(false);
  /* NAV-VOLTA-ORIGEM-01 (Gabriel 19/11, peça única) — as camadas desta tela: as Notas da Receita ficam POR BAIXO (montadas, invisíveis) do
     "Da nota fiscal"/da nota abertos a partir delas; fechar/salvar volta à mesma aba, filtros, rolagem e linha (a próxima, se lançou) */
  /* (22/11) o "Da nota fiscal" aberto pelo "Lançar" da Receita é PASSAGEM: salvou o lançamento por cima, ele fecha junto e volta à lista */
  const fecharXmlDaTela = useRef<() => void>(() => {});
  const camadas = useCamadas<'receita' | 'xml' | 'nota' | 'regra' | 'lanc'>({ aoFecharJunto: (id) => { if (id === 'xml') fecharXmlDaTela.current(); } });
  /* FIN-REGRA-MODAL-02 (a) — a linha do modal "Fazenda fora da regra da conta" abre o Editar lançamento POR CIMA ('lanc' sobre 'regra'); salvou = volta 'salvou' */
  const salvouPorCimaDaRegra = useRef(false);
  /* DA-NOTA-ETAPAS-01 (NAV-VOLTA-ORIGEM-01) — o Editar/Novo lançamento aberto a partir do "+ Da nota" fica POR CIMA da nota ('lanc' sobre 'nota'):
     fechar sem salvar volta à MESMA nota (a mesma etapa); salvar fecha a nota também e volta a quem a abriu (a lista, a Receita) */
  const lancSobreANota = useRef(false);
  const abrirLancamentoDaRegra = async (id: string) => {
    const obj = await hook.buscarLancamentoPorId(id);
    if (!obj) { toast.error('Não consegui abrir o lançamento. Tente de novo.'); return; }
    salvouPorCimaDaRegra.current = false;
    setPrefillDuplicar(null); setPrefillXml(null); setEditingLanc(obj); setDialogOpen(true);
    camadas.abrir('lanc', 'regra');
  };
  /* (b) a saída "Conta" da linha: as contas ADMINISTRATIVAS de custo fixo do plano já carregado (o banco confere a regra na prévia) */
  const contasAdministrativas = useMemo(() => hook.classificacoes
    .flatMap((c) => (c.id && c.escopo_negocio === 'administrativo' && c.grupo_custo.startsWith('Custo Fixo ') ? [{ id: c.id, subcentro: c.subcentro }] : []))
    .sort((a, b) => a.subcentro.localeCompare(b.subcentro, 'pt-BR')), [hook.classificacoes]);
  /* DRE-PAINEL-01 — o pedido de outra tela (o "Ver notas" do DRE): abre a lista na aba pedida, uma vez. */
  const [abaReceitaInicial, setAbaReceitaInicial] = useState<AbaDaReceita | undefined>(undefined);
  /* NOTAS-MANIFESTACAO-90D-01: o chip do card ("N a manifestar" / "N vencem em 15 dias"), lido uma vez por cliente */
  const leituraManifestar = useManifestacao(clienteAtual?.id ?? null);
  const chipManifestar = leituraManifestar.r?.ok === true ? chipDaManifestacao(leituraManifestar.r.valor.notas) : null;
  useEffect(() => {
    if (!notasDaReceitaNaAba) return;
    setAbaReceitaInicial(notasDaReceitaNaAba);
    setReceitaAberta(true);
    camadas.abrir('receita');
    onNotasDaReceitaPedidoAtendido?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- o pedido se atende ao chegar; `camadas` e o aviso não o repetem
  }, [notasDaReceitaNaAba]);
  const [xmlDaReceita, setXmlDaReceita] = useState<File[] | null>(null);
  /* NOTA-LANCAR-SEM-DELAY-01 — as notas da Receita lançadas AGORA (saem do "A lançar" na hora; a releitura confere em segundo plano) */
  const [lancadasAgora, setLancadasAgora] = useState<ReadonlySet<string>>(new Set());
  const marcarLancadaAgora = (arquivos: File[] | null) => {
    const ch = chaveDoNomeDoXml(arquivos?.[0]?.name);
    if (ch) setLancadasAgora((s) => new Set([...s, ch]));
  };
  useEffect(() => { setLancadasAgora(new Set()); }, [clienteAtual?.id]);
  /* NOTA-RECEITA-CASAR-01 — a prévia aberta pelo "Vincular a este": ao fechar, a lista da Receita relê (a nota vira "Já no sistema") */
  const vinculoDaReceita = useRef(false);
  /* BOLETO D3d — a nota que veio da caixa por e-mail: ao fechar o "+ Da nota", a caixa reabre (a linha já mostra "já lançada · Vincular") */
  const voltarParaCaixa = useRef(false);
  /* CAIXA-VINCULAR-01 (Gabriel 09:04): o lançamento aberto pelo "No sistema" da Caixa — ao fechar, a Caixa volta */
  const caixaDepoisDoLancamento = useRef(false);
  /* CAIXA-BOLETO-CRIA-01 D1 — o "Criar lançamento" da Caixa: a linha do boleto (a chave) enquanto o Novo está aberto, o id criado ao salvar e,
     ao fechar o Novo, a Caixa reabre e LIGA o boleto ao criado (`ligarAoAbrir`) */
  const boletoDoNovo = useRef<string | null>(null);
  const criadoDoBoleto = useRef<string | null>(null);
  const [ligarBoletoAoAbrir, setLigarBoletoAoAbrir] = useState<{ chave: string; lancamentoId: string } | null>(null);
  const [novoPeloBoleto, setNovoPeloBoleto] = useState(false);
  const notasPedemAcao = receita.data ? pedemAcao(receita.data.lista) : null;
  /* NOTAS-RECEITA-CARD-SEMPRE-01 — o card da Receita nunca some: o estado (certificado, busca, pausa) pela regra única */
  const estadoReceita = useEstadoDaReceita(clienteAtual?.id ?? null, receita.isError ? 0 : notasPedemAcao);
  const { isManager: podeCadastrarCertificado } = usePermissions();
  /* FIN-NOTA-PDF-01b — o prefill do XML (`prefillDaNota`) OU o do modal da nota (`prefillDoModal`: a nota + tudo o que foi escolhido) */
  const [prefillXml, setPrefillXml] = useState<React.ComponentProps<typeof LancamentoV2Dialog>['prefill'] | null>(null);
  const [linhaXmlAberta, setLinhaXmlAberta] = useState<string | null>(null);
  const [linhasXmlLancadas, setLinhasXmlLancadas] = useState<ReadonlySet<string>>(new Set());
  /* NOTA-ABRIR-RAPIDO-01 (Gabriel 27/11) — "Abrindo a nota…" NO CLIQUE do "Lançar" (a Receita avisa), até o Novo Lançamento abrir ou a leitura
     terminar sem abrir (recusada / já lançada: a linha aparece no "Da nota fiscal"); 20 s de teto para nunca prender a tela */
  const [abrindoNota, setAbrindoNota] = useState(false);
  useEffect(() => { if (!abrindoNota) return; const t = window.setTimeout(() => setAbrindoNota(false), 20_000); return () => window.clearTimeout(t); }, [abrindoNota]);
  const abrirLancamentoDoXml = (doXml: DoXml, linhaId: string) => {
    setAbrindoNota(false);
    setEditingLanc(null);
    setPrefillDuplicar(null);
    setPrefillXml(prefillDaNota(doXml));
    setLinhaXmlAberta(linhaId);
    setDialogOpen(true);
    /* NAV-VOLTA-ORIGEM-01 — o lançamento da nota é camada sobre o "Da nota fiscal" (só quando ele está nas camadas: veio da Receita) */
    if (camadas.aberta('xml')) { salvouPorCimaDaRegra.current = false; camadas.abrir('lanc', 'xml'); }
  };
  useEffect(() => {
    fecharXmlDaTela.current = () => {
      setXmlAberto(false); setLinhasXmlLancadas(new Set()); marcarLancadaAgora(xmlDaReceita); void receita.refetch(); setXmlDaReceita(null);
    };
  });
  /* FIN-NOTA-PDF-01 — a nota do PDF abre o "Novo lançamento · da nota fiscal" (o mock): o PDF com o lido em amarelo, criar as N
     parcelas. A lista fica montada (escondida) por baixo, como no Novo lançamento do XML. */
  /* P128a — `partindoDe`: a previa aberta pela porta 2 (o Documentos do Editar lancamento), a partir deste lancamento */
  const [notaAberta, setNotaAberta] = useState<{ nota: NotaParaLancar; linhaId: string; partindoDe?: string } | null>(null);
  const abrirOcorrenciaDaNota = (o: { origem: string; lancamentoId: string | null; operacaoId: string | null }) => {
    const destino = o.origem === 'lancamento' && o.lancamentoId ? `/?flancId=${encodeURIComponent(o.lancamentoId)}`
      : o.operacaoId ? `/?oc_id=${encodeURIComponent(o.operacaoId)}` : null;
    if (destino) window.open(destino, '_blank', 'noopener');
  };
  // PR-OC-FIN-EDIT-FIX-02 — libera favorecido do título OC só nesta abertura (fluxo "Editar" da OC).
  const [favOCEdit, setFavOCEdit] = useState(false);

  // Bulk selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  /* FIN-V2-CANCEL-MOTIVO-01 — UM motivo para o lote inteiro; nasce vazio a cada abertura. */
  const [motivoLote, setMotivoLote] = useState('');
  const [bulkDeleting, setBulkDeleting] = useState(false);
  // PR-FIN-V2-AÇÕES-LOTE-01 — "Marcar realizado" em lote.
  const [confirmRealizarOpen, setConfirmRealizarOpen] = useState(false);
  /* LANC-ACOES-MASSA-01 fatia 1 — a prévia do banco antes de gravar (Marcar realizado: os itens com a data escolhida; Excluir: os marcados) */
  const [previaRealizar, setPreviaRealizar] = useState<{ id: string; data_pagamento: string }[] | null>(null);
  const [previaExcluir, setPreviaExcluir] = useState(false);
  const [bulkRealizando, setBulkRealizando] = useState(false);
  const [dataPagamentoModo, setDataPagamentoModo] = useState<'vencimento' | 'unica'>('vencimento');
  const [dataPagamentoUnica, setDataPagamentoUnica] = useState('');

  // Sorting state
   // PR-FIN-GRADE-DATAS-03 — 'data' = competência; 'venc' e 'pgto' são colunas independentes (nunca fundidas).
   /* FIN-ORDENAR-TODAS-01 — todas as colunas ordenam (no banco, lote 115710) */
   type SortField = CampoDeOrdemV2;
  type SortDir = 'asc' | 'desc';
   const [sortField, setSortField] = useState<SortField>('default');
   const [sortDir, setSortDir] = useState<SortDir>('asc');

  const fazOperacionais = useMemo(() => sortFazendas(fazendas.filter(f => f.id !== '__global__')), [fazendas]);
  /* P94 — as opções do cliente ATUAL na mão: os quatro cadastros do hook e as fazendas do contexto (as do cliente anterior não valem).
     Antes disso nada se confere nem se limpa por "não estar na lista" — a lista ainda vazia apagaria o filtro restaurado. */
  const cadastrosProntos = !!clienteAtual?.id && hook.cadastrosDoCliente === clienteAtual.id;
  const fazendasProntas = !fazendasCarregando && fazendas.every(f => f.id === '__global__' || !f.cliente_id || f.cliente_id === clienteAtual?.id);
  const prontoParaConferir = cadastrosProntos && fazendasProntas ? (clienteAtual?.id ?? null) : null;

  const sortedContas = useMemo(() => sortContas(hook.contasBancarias), [hook.contasBancarias]);
  /* ⚠ A CONTA TEM DOIS NOMES no cadastro: `nome_exibicao` é o que o operador lê nas telas e
     `nome_conta` é o interno. A precedência é a mesma do resto do repo, e fica AQUI porque
     as duas montagens do menu de exportar precisam dela — inline nas duas, seria a chance de
     divergirem. */
  const contasParaExportar = useMemo(
    () => hook.contasBancarias.map(c => ({ id: c.id, nome: c.nome_exibicao || c.nome_conta })),
    [hook.contasBancarias]);

  const isEntrada = tipoOperacao === '1-Entradas';
  const isSaida = tipoOperacao === '2-Saídas';
  const isTransf = tipoOperacao === '3-Transferências';

  // === Cascading classification filters: Tipo → Macro → Grupo → Centro → Subcentro ===
  const filteredByTipo = useMemo(() => {
    /* FIN-FILTROS-03 (3): cada filtro pode ter VÁRIOS escolhidos — a cascata filtra pela lista (`casaComOValor`) */
    if (tipoOperacao === '__all__') return hook.classificacoes;
    return hook.classificacoes.filter(c => casaComOValor(tipoOperacao, c.tipo_operacao));
  }, [hook.classificacoes, tipoOperacao]);

  const macrosUnicos = useMemo(() => {
    const set = new Set(filteredByTipo.map(c => c.macro_custo).filter(Boolean));
    return sortMacros(Array.from(set));
  }, [filteredByTipo]);

  const filteredByMacro = useMemo(() => {
    if (macroFiltro === '__all__') return filteredByTipo;
    return filteredByTipo.filter(c => casaComOValor(macroFiltro, c.macro_custo));
  }, [filteredByTipo, macroFiltro]);

  const gruposUnicos = useMemo(() => {
    const set = new Set(filteredByMacro.map(c => c.grupo_custo).filter(Boolean));
    return Array.from(set).sort();
  }, [filteredByMacro]);

  const filteredByGrupo = useMemo(() => {
    if (grupoFiltro === '__all__') return filteredByMacro;
    return filteredByMacro.filter(c => casaComOValor(grupoFiltro, c.grupo_custo));
  }, [filteredByMacro, grupoFiltro]);

  const centrosUnicos = useMemo(() => {
    const set = new Set(filteredByGrupo.map(c => c.centro_custo).filter(Boolean));
    return Array.from(set).sort();
  }, [filteredByGrupo]);

  const filteredByCentro = useMemo(() => {
    if (centroFiltro === '__all__') return filteredByGrupo;
    return filteredByGrupo.filter(c => casaComOValor(centroFiltro, c.centro_custo));
  }, [filteredByGrupo, centroFiltro]);

  const subcentrosUnicos = useMemo(() => {
    const set = new Set(filteredByCentro.map(c => c.subcentro).filter(Boolean));
    return Array.from(set).sort();
  }, [filteredByCentro]);

  // Auto-clear invalid downstream filters when upstream changes
  useEffect(() => {
    if (!cadastrosProntos) return;   /* P94 — nunca contra o plano ainda carregando */
    /* FIN-FILTROS-03 (3): com vários, ficam os escolhidos que ainda existem nas opções */
    const ficam = listaDoValor(macroFiltro).filter(v => macrosUnicos.includes(v));
    if (macroFiltro !== '__all__' && valorDaLista(ficam) !== macroFiltro) {
      setMacroFiltro(valorDaLista(ficam)); setMacroLocked(false);
    }
  }, [macrosUnicos, macroFiltro, cadastrosProntos]);

  useEffect(() => {
    if (!cadastrosProntos) return;   /* P94 — nunca contra o plano ainda carregando */
    /* FIN-FILTROS-03 (3): com vários, ficam os escolhidos que ainda existem nas opções */
    const ficam = listaDoValor(grupoFiltro).filter(v => gruposUnicos.includes(v));
    if (grupoFiltro !== '__all__' && valorDaLista(ficam) !== grupoFiltro) {
      setGrupoFiltro(valorDaLista(ficam));
    }
  }, [gruposUnicos, grupoFiltro, cadastrosProntos]);

  useEffect(() => {
    if (!cadastrosProntos) return;   /* P94 — nunca contra o plano ainda carregando */
    /* FIN-FILTROS-03 (3): com vários, ficam os escolhidos que ainda existem nas opções */
    const ficam = listaDoValor(centroFiltro).filter(v => centrosUnicos.includes(v));
    if (centroFiltro !== '__all__' && valorDaLista(ficam) !== centroFiltro) {
      setCentroFiltro(valorDaLista(ficam));
    }
  }, [centrosUnicos, centroFiltro, cadastrosProntos]);

  useEffect(() => {
    if (!cadastrosProntos) return;   /* P94 — nunca contra o plano ainda carregando */
    /* FIN-FILTROS-03 (3): com vários, ficam os escolhidos que ainda existem nas opções */
    const ficam = listaDoValor(subcentroFiltro).filter(v => subcentrosUnicos.includes(v));
    if (subcentroFiltro !== '__all__' && valorDaLista(ficam) !== subcentroFiltro) {
      setSubcentroFiltro(valorDaLista(ficam));
    }
  }, [subcentrosUnicos, subcentroFiltro, cadastrosProntos]);

  /**
   * O QUE DEVOLVER AOS PAIS QUANDO O SUBCENTRO SAIR — FIN-CABECALHO-CASCATA-01.
   *
   * ⚠ ESTA É A PEÇA QUE FALTAVA NO FIN-LISTA-FILTROS-01a, e o comentário de lá enunciou o
   * problema sem resolvê-lo: limpar o subcentro NÃO podia apagar Macro/Grupo/Centro às cegas,
   * porque eles podiam ter sido escolhidos à mão — mas também não podia deixá-los presos,
   * porque na maioria das vezes foi o próprio subcentro que os trouxe. Faltava saber QUEM
   * PREENCHEU QUEM.
   * ⚠ UM RETRATO, NÃO TRÊS FLAGS. Em vez de marcar cada campo como manual ou automático,
   * guarda-se o que os três valiam ANTES do auto-preenchimento: cancelar devolve o retrato.
   * Se não havia nada, os três voltam a "Todos" — que é o caso 1 da homologação; se o Macro
   * estava escolhido à mão, ele volta — que é o caso 2. Uma estrutura, dois comportamentos,
   * nenhum estado a manter sincronizado.
   * ⚠ O RETRATO SÓ SE TIRA UMA VEZ: trocar de subcentro A para B não o sobrescreve, senão o
   * segundo salvaria o auto-preenchimento do primeiro como se fosse escolha do operador.
   */
  const restaurarPlanoRef = useRef<{ macro: string; grupo: string; centro: string } | null>(null);

  // Subcentro selection: auto-fill macro + grupo + centro
  const handleSubcentroChange = (val: string) => {
    setSubcentroFiltro(val);
    if (val !== '__all__') {
      /* FIN-FILTROS-03 (3): com VÁRIOS subcentros, os pais viram a LISTA dos pais deles (sem repetir) */
      const escolhidos = listaDoValor(val);
      const matches = hook.classificacoes.filter(c => escolhidos.includes(c.subcentro));
      if (matches.length > 0) {
        if (!restaurarPlanoRef.current) {
          restaurarPlanoRef.current = { macro: macroFiltro, grupo: grupoFiltro, centro: centroFiltro };
        }
        const pais = (campo: (c: (typeof matches)[number]) => string | null | undefined) => valorDaLista(matches.map(campo).filter((x): x is string => !!x));
        setMacroFiltro(pais(c => c.macro_custo));
        setGrupoFiltro(pais(c => c.grupo_custo));
        setCentroFiltro(pais(c => c.centro_custo));
        setMacroLocked(true);
      }
    } else {
      /* ⚠ CANCELAR REVERTE O QUE AQUELA ESCOLHA CAUSOU, e só isso: os pais voltam ao que
         eram antes do subcentro entrar. O que ele trouxe some com ele; o que o operador
         tinha fixado à mão fica. A cascata para baixo (o "x" do Macro limpa os filhos) não
         muda. */
      const anterior = restaurarPlanoRef.current;
      setMacroFiltro(anterior?.macro ?? '__all__');
      setGrupoFiltro(anterior?.grupo ?? '__all__');
      setCentroFiltro(anterior?.centro ?? '__all__');
      restaurarPlanoRef.current = null;
      setMacroLocked(false);
    }
  };

  // Apply drill filters from FluxoCaixa navigation
  useEffect(() => {
    if (!drillFilters) return;
    /* O drill do Fluxo de Caixa manda UM ano — vira lista de um. */
    if (drillFilters.ano) setAnosSelecionados([String(drillFilters.ano)]);
    if (drillFilters.mes) setMesesSelecionados([String(drillFilters.mes).padStart(2, '0')]);
    if (drillFilters.tipo) setTipoOperacao(drillFilters.tipo);
    if (drillFilters.statusTransacao && isStatusFiltroFinanceiro(drillFilters.statusTransacao)) setStatusSelecionados([drillFilters.statusTransacao]);
    if (drillFilters.macro) setMacroFiltro(drillFilters.macro);
    if (drillFilters.grupo) setGrupoFiltro(drillFilters.grupo);
    if (drillFilters.centro) setCentroFiltro(drillFilters.centro);
    if (drillFilters.subcentro) setSubcentroFiltro(drillFilters.subcentro);
    /* PR 5 — o drill da Visão Geral: anos e meses da janela, status, conta, atividade e a fazenda da tela */
    if (drillFilters.anos?.length) setAnosSelecionados(drillFilters.anos);
    if (drillFilters.meses?.length) setMesesSelecionados(drillFilters.meses);
    if (drillFilters.statusSelecionados?.length) setStatusSelecionados(drillFilters.statusSelecionados.filter(isStatusFiltroFinanceiro));
    if (drillFilters.contaOrigem) setContaOrigem(drillFilters.contaOrigem);
    if (drillFilters.contaDestino) setContaDestino(drillFilters.contaDestino);
    if (drillFilters.atividade) setAtividadeFiltro(drillFilters.atividade);
    setFazendaId(drillFilters.fazendaId ?? '__all__'); // Fluxo de Caixa is always global
  }, []); // Run once on mount

  // PR-VENDA-V2-FINVINC-ABRIR-POR-LANCAMENTO-B1: abre lançamento alvo recebido
  // por prop assim que o componente recebe um id válido. Resolve direto por
  // SELECT.eq(id) (sem depender de lista/paginação/filtros). null = silencioso,
  // mas ainda chama onLancamentoAlvoConsumido pra não prender o alvo no pai.
  useEffect(() => {
    if (!lancamentoIdAlvo) return;
    let cancelado = false;
    (async () => {
      const obj = await hook.buscarLancamentoPorId(lancamentoIdAlvo);
      if (cancelado) return;
      if (obj) openEdit(obj, ocEditFavorecido === true);   // PR-OC-FIN-EDIT-FIX-02 — libera favorecido só via "Editar" da OC
      onLancamentoAlvoConsumido?.();
    })();
    return () => { cancelado = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lancamentoIdAlvo]);

  useEffect(() => {
    hook.loadContas();
    hook.loadClassificacoes();
    hook.loadFornecedores();
    hook.loadSafras();
  }, [hook.loadContas, hook.loadClassificacoes, hook.loadFornecedores, hook.loadSafras]);

  useEffect(() => {
    if (fazendaAtual && fazendaAtual.id !== '__global__') {
      setFazendaId(fazendaAtual.id);
    }
  }, [fazendaAtual]);

  /* A tradução para o banco: `conciliado_real` vira 'realizado', e o recorte
     fino fica para o cliente. `Set` porque marcar "Realizado" e "Conciliado"
     juntos não pode pedir 'realizado' duas vezes. */
  const statusParaBanco = useMemo(
    () => [...new Set(statusSelecionados.map(s => s === 'conciliado_real' ? 'realizado' : s))],
    [statusSelecionados],
  );
  
  /* FIN-FILTROS-03 (3): este plano é o da seção SEM CAIXA (o caminho antigo): com VÁRIOS escolhidos o campo não vai ao WHERE e a lista é
     conferida em memória (`filtrarEmMemoria`); a grade e a exportação usam a RPC, que recebe as listas */
  const soUm = (v: string): string | undefined => (v !== '__all__' && !ehLista(v) ? v : undefined);
  const filtros: FiltrosV2 = useMemo(() => ({
    fazenda_id: soUm(fazendaId),
    ano,
    /* `anos` tem precedência no plano; `ano` segue indo para quem ainda o lê. */
    /* LANC-FILTROS-02a — com o período, só ele recorta (anos/meses não vão) */
    periodo: periodo ? { de: periodo.de, ate: periodo.ate } : undefined,
    anos: !periodo && anosSelecionados.length > 0 ? anosSelecionados : undefined,
    mes: !periodo && mesesSelecionados.length === 0 ? 'todos' : undefined,
    meses: !periodo && mesesSelecionados.length > 0 ? mesesSelecionados : undefined,
    conta_bancaria_id: soUm(contaOrigem),
    conta_destino_id: soUm(contaDestino),
    tipo_operacao: soUm(tipoOperacao),
    /* ⚠ `conciliado_real` NÃO EXISTE NO BANCO — LANC-STATUS-LISTA-UNICA-01.
       Ele é derivado do vínculo, então a consulta pede 'realizado' e o
       recorte acontece depois, sobre o mapa. Mandá-lo cru devolveria zero
       linhas: o filtro pareceria funcionar e a lista viria vazia. */
    status_transacoes: statusParaBanco.length > 0 ? statusParaBanco : undefined,
    macro_custo: soUm(macroFiltro),
    grupo_custo: soUm(grupoFiltro),
    centro_custo: soUm(centroFiltro),
    subcentro: soUm(subcentroFiltro),
    /* ⚠ TRÊS FILTROS QUE ERAM SÓ DE MEMÓRIA PASSAM A IR AO `WHERE` — FIN-LISTA-PERF-01. Sem
       isto, "Wilson + Todos os anos" lia as 30 mil linhas para mostrar trinta: o filtro
       parecia rápido porque a lista era curta, e o custo estava todo na ida.
       ⚠ OS SLOTS JÁ EXISTIAM (`lista_fornecedor_id`, `lista_produto`) e os dois builders já os
       aplicavam — eram dos "seis filtros" do caminho paginado. Faltava a tela preenchê-los.
       ⚠ `safra_id` SÓ QUANDO É UM ID: "sem safra" fica em memória, porque `safra_id IS NULL` é
       a maioria da base e mandá-lo não pouparia uma linha.
       ⚠ E OS TRÊS CONTINUAM SENDO RECONFERIDOS EM MEMÓRIA, como todos os outros — é a mesma
       simetria do `casaTipoOperacao`: o servidor recorta, a tela confere. */
    lista_fornecedor_id: fornecedorUnico !== '__all__' ? fornecedorUnico : undefined,
    lista_produto: produtoFiltro.trim() || undefined,
    safra_id: (soUm(safraFiltro) && safraFiltro !== SEM_SAFRA) ? safraFiltro : undefined,
    /* ⚠ MESMA REGRA DA SAFRA: só o valor vai ao servidor; "Sem cultura" (`IS NULL`) é a base
       inteira hoje e fica peneirado em memória. */
    cultura: (soUm(culturaFiltro) && culturaFiltro !== SEM_CULTURA) ? culturaFiltro : undefined,
    dimensao: dataPor,   // PR-FIN-GRADE-DATAS-03 — dimensão temporal soberana (default 'financeira')
  }), [fazendaId, ano, anosSelecionados, mesesSelecionados, periodo, contaOrigem, contaDestino, tipoOperacao, statusParaBanco, macroFiltro, grupoFiltro, centroFiltro, subcentroFiltro, fornecedorUnico, produtoFiltro, safraFiltro, culturaFiltro, dataPor]);

  /**
   * ⚠ A CONSULTA QUE NINGUÉM PEDE NÃO ACONTECE — FIN-LISTA-PERF-01.
   *
   * Sem nenhum filtro que corte de verdade, a lista leria 30.065 linhas do NJ em 31
   * requisições em série. O operador nunca quer isso: ele cai nisso ao limpar o Ano para
   * procurar outra coisa, e a tela trava antes de ele chegar ao filtro seguinte.
   * ⚠ A REGRA MORA EM `filtroLimitante`, fora da tela, porque ela precisa concordar com o
   * `WHERE`: só conta o que vai ao servidor. Uma regra escrita aqui divergiria do predicado
   * no primeiro filtro novo, e a defesa viraria teatro.
   */
  const podeConsultar = useMemo(() => temFiltroLimitante({
    anos: anosSelecionados, meses: mesesSelecionados, periodo, safra: safraFiltro, cultura: culturaFiltro,
    fornecedor: fornecedorFiltro, produto: produtoFiltro,
    contaOrigem, contaDestino, centro: centroFiltro, subcentro: subcentroFiltro,
  }), [anosSelecionados, mesesSelecionados, periodo, safraFiltro, culturaFiltro, fornecedorFiltro, produtoFiltro,
       contaOrigem, contaDestino, centroFiltro, subcentroFiltro]);

  useEffect(() => {
    /* ⚠ NÃO CONSULTAR É UMA DECISÃO, e ela precisa LIMPAR a lista: deixar as linhas do filtro
       anterior na tela enquanto a frase pede um filtro novo seria a mesma mentira que o token
       monotônico acabou de matar — a tela dizendo uma coisa e mostrando outra. */
    /* FIN-V2-DESEMPENHO-01b — a lista inteira NÃO é mais lida: a grade é a página do servidor (`useListaPaginaV2`, abaixo). */
    hook.limparLancamentos();
  }, [filtros, podeConsultar]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setSelectedIds(new Set());
  }, [filtros, produtoFiltro, documentoFiltro, fornecedorFiltro, atividadeFiltro]);


  const handleSave = async (form: any, id?: string, onErroDeCampo?: (e: ErroDeFormato) => void) => {
    // Validação obrigatória antes de salvar
    // Regra 4 (Aporte Pessoal) só se aplica em novos registros (sem id)
    const formParaValidar = id
      ? { ...form, origem_lancamento: undefined, origem: undefined }
      : form;
    /* ⚠ O TIPO DA CONTA NO PLANO VAI JUNTO — BOITEL-ABATE-PRODUTOR-01d: sem ele a regra 3 cairia na
       macro e recusaria aqui, por toast, a saida no 1155 que o modal acabou de aceitar. */
    const errosValidacao = validarLancamento({
      ...formParaValidar,
      tipo_plano: tipoDaContaNoPlano(hook.classificacoes, form.plano_conta_id, form.subcentro),
    });
    if (errosValidacao.length > 0) {
      errosValidacao.forEach(e => {
        toast.error(e.mensagem);
      });
      return false;
    }

    /* ⚠ SALVAR NÃO RECARREGA MAIS A LISTA — PR-FIN-SAVE-LENTO-01. O `loadLancamentos` que
       morava aqui relia TUDO o que casa o filtro, em levas de 1.000: cinco idas em série
       para os 4.850 lançamentos de 2026 do NJ, e o modal só fechava depois da última. O
       UPDATE leva 20ms; o resto era espera pura.
       ⚠ E O `hook.lancamentos.find(...)` QUE HAVIA AQUI LIA O ESTADO VELHO. Ele rodava logo
       depois do `await loadLancamentos`, e `useState` não atualiza de forma síncrona — o
       log sempre mostrou o lançamento ANTERIOR, desde que foi escrito. Saiu com a recarga. */
    /* FIN-NFE-PARCELAS-01 — CRIAR DEVOLVE O ID: o modal grava os documentos pendentes no lançamento que
       acabou de nascer. `criarLancamentoComId` com a origem 'manual' é o mesmo insert (`buildInsertRow`,
       mesma origem, mesmo toast) do `criarLancamento`; o que ele não faz é avisar as outras instâncias,
       e por isso a notificação vem logo abaixo, só no sucesso — a mesma ordem do `criarLancamento`. */
    /* NOTA-NFSE-LEITURA-02 — o modal recebe o campo que o banco recusou por formato (vermelho + frase no rodapé, sem o toast genérico) */
    const criadoId = id ? null : await hook.criarLancamentoComId(form, { origem: 'manual', onErroDeCampo });
    const salvo = id ? await hook.editarLancamento(id, form, { onErroDeCampo }) : !!criadoId;
    if (!salvo) return false;
    if (criadoId && clienteAtual?.id) notificarLancamentosMudaram(clienteAtual.id);

    /* ⚠ EDITAR NÃO RECARREGA NADA — e é o gesto de todo dia, o que motivou este PR. O
       `editarLancamento` já trocou a linha no estado com o que os TRIGGERS gravaram: o hook
       lê a linha de volta no mesmo `select` de verificação que sempre existiu ali, e aplica
       os campos sobre a linha da lista. Zero requisições além do save.
       ⚠ CRIAR CONTINUA RECARREGANDO, e de propósito. A linha nova pode ou não entrar no
       recorte, e quem sabe isso é o filtro — mas o `criarLancamento` não devolve o id, então
       não há o que perguntar. Recarregar é o certo aqui: criar é raro, o resultado tem de
       aparecer na posição certa da ordenação, e errar por omissão seria a linha sumir. */
    if (!id) {
      /* NOTA-SALVAR-RAPIDO-01 (Gabriel 22/11: "salvar demorou muito") — a releitura da lista NÃO segura o salvar: os documentos da nota
         (XML + DANFE) gravam logo; a lista relê em paralelo (0,3–1,6 s no banco, 319 KB no NJ) e volta à mesma rolagem */
      const scrollTop = scrollContainerRef.current?.scrollTop ?? 0;
      void Promise.resolve(listaV2.recarregar()).then(() => requestAnimationFrame(() => {
        if (scrollContainerRef.current) scrollContainerRef.current.scrollTop = scrollTop;
      }));
    }
    return criadoId ?? true;
  };
  const handleDelete = async (id: string, motivo?: string) => {
    /* O motivo vem da confirmacao do modal (PR-CPR-2A.4). `excluirLancamento` ja o grava em
       `cancelado_motivo`; descarta-lo faria o campo obrigatorio da confirmacao ser teatro. */
    const ok = await hook.excluirLancamento(id, motivo);
    if (ok) {
      const scrollTop = scrollContainerRef.current?.scrollTop ?? 0;
      await listaV2.recarregar();
      requestAnimationFrame(() => {
        if (scrollContainerRef.current) scrollContainerRef.current.scrollTop = scrollTop;
      });
    }
    return ok;
  };
  /**
   * DUPLICAR ABRE O MODAL PREENCHIDO; SÓ O SALVAR GRAVA — PR-FIN-DUPLICAR-ABRE-MODAL-01 (Gabriel, 30/09).
   * ⚠ Gravava na hora (`duplicarLancamento`, que saiu): a cópia nascia sem vencimento e "sumia" da lista filtrada por
   * data financeira. Agora o dialog abre em modo NOVO com `prefillDeDuplicar`, e cancelar não deixa cópia nenhuma.
   * ⚠ O ORIGINAL É RELIDO DO BANCO (`select('*')` na tabela), não tirado da linha da lista: o caminho paginado lê a view
   * `vw_financeiro_lancamentos_v2_doc`, que não tem `cultura`, `fase` nem `plano_conta_id` (medido em 30/09). Se a
   * leitura falhar, vale a linha da lista.
   * Salvar passa pelo `handleSave` de sempre (`criarLancamento`), que recarrega a lista.
   */
  const handleDuplicate = async (lanc: LancamentoV2) => {
    const original = (await hook.buscarLancamentoPorId(lanc.id)) ?? lanc;
    setEditingLanc(null);
    setPrefillDuplicar(prefillDeDuplicar(original));
    setDialogOpen(true);
  };

  // ── Bulk selection helpers (defined after sortedLancamentos via lazy refs) ──
  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const openNew = () => { setEditingLanc(null); setPrefillDuplicar(null); setPrefillXml(null); setDialogOpen(true); };
  /* RATEIO-HIGINO-01 — a linha nova da relação vira um item na conta comum pelo writer do Novo lançamento (o mesmo insert). O status
     segue o do pagamento: pago → realizado com a data do pagamento (só realizado tem data de pagamento); em aberto → o mesmo status. */
  const criarItemDoRateio = async (pagamento: LancamentoV2, n: ItemNovoDoRateio): Promise<string | null> => {
    const cls = hook.classificacoes.find((c) => c.id === n.planoContaId);
    const pago = pagamento.status_transacao === 'realizado' || pagamento.status_transacao === 'conciliado';
    return hook.criarLancamentoComId({
      fazenda_id: n.fazendaId, conta_bancaria_id: pagamento.conta_destino_id, data_competencia: n.competencia, data_vencimento: n.vencimento,
      valor: n.valorCent / 100, tipo_operacao: '2-Saídas', status_transacao: pago ? 'realizado' : (pagamento.status_transacao ?? undefined),
      data_pagamento: pago ? pagamento.data_pagamento : null, descricao: n.descricao,
      macro_custo: cls?.macro_custo, grupo_custo: cls?.grupo_custo, centro_custo: cls?.centro_custo, subcentro: cls?.subcentro, plano_conta_id: n.planoContaId,
      numero_documento: n.nf, tipo_documento: n.nf ? 'Nota Fiscal' : 'Recibo',
    }, { origem: 'manual' });
  };
  const openEdit = (l: LancamentoV2, permiteFavOC = false) => {
    console.log('[FinV2] reopen edit object', {
      id: l.id,
      tipo_operacao: l.tipo_operacao,
      conta_bancaria_id: l.conta_bancaria_id,
      conta_destino_id: l.conta_destino_id,
      status_transacao: l.status_transacao,
      origem_lida_de: 'conta_bancaria_id',
      destino_lido_de: 'conta_destino_id',
    });
    setFavOCEdit(permiteFavOC);   // PR-OC-FIN-EDIT-FIX-02 — só o fluxo "Editar" da OC passa true
    setPrefillDuplicar(null);
    /* FIN-CLASSIF-DIVIDIDA-01c — REGRA DO ID: abrir e' sempre pelo lancamento (a linha da parte 2+ de uma visao por parte e' "id#2") */
    setEditingLanc(idDoLancamento(l) === l.id ? l : { ...l, id: idDoLancamento(l) });
    setDialogOpen(true);
  };

  // PR-OC-FIN-EDIT-FIX-02 — abre a OC vinculada na aba Financeiro preservando os filtros atuais
  //   (salvos no mesmo mecanismo já consumido pela restauração de retorno). Sem novo mecanismo.
  const abrirOCFinanceiro = (operacaoId: string, tipo?: string | null) => {
    try {
      /* OC-HOMOLOG-FIX-02 — mais os tres que o painel tambem ajusta; sem eles a volta trazia "Financeira", a chave do
         sem caixa desligada e a cultura em "Todas" (src/lib/financeiro/retornoOC.ts). */
      const extras: ExtrasRetornoOC = { dataPor, mostrarSemCaixa: modoSemCaixa !== 'ocultar', culturaFiltro };
      if (clienteAtual?.id) sessionStorage.setItem(chaveRetornoOC(clienteAtual.id), JSON.stringify({
        fazendaId, anosSelecionados, mesesSelecionados, statusSelecionados, tipoOperacao,
        contaOrigem, contaDestino, macroFiltro, grupoFiltro, centroFiltro,
        subcentroFiltro, produtoFiltro, documentoFiltro, fornecedorFiltro, atividadeFiltro, safraFiltro,
        ...extras,
      }));
    } catch (e) {
      console.error('[FinanceiroV2Tab] erro ao salvar filtros de retorno:', e);
    }
    onAbrirOperacaoOCFinanceiro?.(operacaoId, tipo);
  };

  /* O código da safra por id, como a fazenda e o fornecedor: mapa dos catálogos já
     carregados, resolvido no RENDER. A linha carrega o id; o texto é da tela. */
  /* Nome curto da conta, para as duas colunas do modo Ampliado. Mesma via da fazenda: mapa
     do catálogo já carregado, resolvido no render. */
  /* CONTA-INATIVAR-DATA-01 — o nome vem de TODAS as contas (o lançamento de uma conta inativa mostra o nome dela, não "—"); os filtros e o
     Novo seguem oferecendo só as ativas (`hook.contasBancarias`) */
  /* FIN-LISTA-CONTA-01 — a coluna Conta: o apelido (≤ 8) e o nome inteiro de TODAS as contas (a inativa também). No Ampliado com as
     colunas de origem/destino ligadas ela some (seria a mesma informação duas vezes). */
  const contaDaColuna = useMemo(
    () => new Map((hook.todasAsContas ?? hook.contasBancarias ?? []).map(c => {
      const nome = c.nome_exibicao || c.nome_conta;
      return [c.id, { nome, apelido: apelidoDaConta({ nome, tipo: c.tipo_conta, banco: c.banco, numero: c.numero_conta, apelido: c.apelido ?? null }) }];
    })),
    [hook.todasAsContas, hook.contasBancarias],
  );
  /* CONTA-INATIVA-NO-LANCAMENTO-01 — as inativas só dão o nome à conta gravada no modal (nunca viram opção) */
  const inativasDoCliente = useMemo(() => (hook.todasAsContas ?? []).filter((c) => c.ativa === false), [hook.todasAsContas]);
  const contaNomeMap = useMemo(
    () => new Map((hook.todasAsContas ?? hook.contasBancarias ?? []).map(c => [c.id, c.nome_exibicao || c.nome_conta])),
    [hook.todasAsContas, hook.contasBancarias],
  );

  /**
   * As safras que o filtro oferece — FIN-LISTA-LAYOUT-02 item 3.
   *
   * ⚠ O DROPDOWN SEGUE A ATIVIDADE, como a lista de subcentros do modal segue o card: com
   * "Pecuária" escolhida, uma safra de amendoim na lista é uma combinação que a tela sabe
   * que devolve zero. Mostrar o impossível é convidar a testá-lo.
   * ⚠ "Todas" NÃO FILTRA NADA, e é o estado em que se vê tudo — inclusive para caçar o
   * cruzado (safra de lavoura em lançamento de pecuária), que é um uso real.
   */
  const safrasDoFiltro = useMemo(() => {
    const todas = hook.safras ?? [];
    if (atividadeFiltro === '__all__') return todas;
    return todas.filter(sf => casaComOValor(atividadeFiltro, sf.escopo_negocio || ''));
  }, [hook.safras, atividadeFiltro]);

  /**
   * ⚠ TROCAR A ATIVIDADE LIMPA A SAFRA QUE DEIXOU DE PERTENCER. Um filtro ativo apontando
   * para uma opção que sumiu do dropdown é estado fantasma: a lista vem vazia e o motivo não
   * está em lugar nenhum da tela. É a mesma regra do card do modal, que apaga o subcentro de
   * outro escopo em vez de escondê-lo.
   * ⚠ "Sem safra" SOBREVIVE A QUALQUER ATIVIDADE: ele não é uma safra, é a ausência delas.
   */
  useEffect(() => {
    if (!cadastrosProntos) return;   /* P94 — nunca contra as safras ainda carregando */
    if (safraFiltro === '__all__') return;
    /* FIN-FILTROS-03 (3): ficam as escolhidas que ainda pertencem (o "Sem safra" sempre fica) */
    const ficam = listaDoValor(safraFiltro).filter(v => v === SEM_SAFRA || safrasDoFiltro.some(sf => sf.id === v));
    if (valorDaLista(ficam) !== safraFiltro) setSafraFiltro(valorDaLista(ficam));
  }, [safrasDoFiltro, safraFiltro, cadastrosProntos]);

  /**
   * ⚠ A CULTURA SÓ EXISTE NA LAVOURA — FIN-AUDITORIA-CULTURA-01. Escolher "Pecuária" com
   * "Mandioca" ativo devolveria zero linhas e a tela não teria como explicar por quê: o campo
   * nem estaria visível para o operador desfazer. Mesma regra do subcentro de outro escopo no
   * modal — limpar é a única saída que não deixa estado fantasma.
   */
  const mostraCultura = atividadeFiltro === '__all__' || listaDoValor(atividadeFiltro).includes('agricultura');
  useEffect(() => {
    if (!mostraCultura && culturaFiltro !== '__all__') setCulturaFiltro('__all__');
  }, [mostraCultura, culturaFiltro]);

  const safraCodigoMap = useMemo(
    () => new Map((hook.safras ?? []).map(s => [s.id, s.codigo || s.nome])),
    [hook.safras],
  );
  /* FIN-V2-COLUNAS-02: a atividade DA SAFRA (a sigla "Pec" / "Agr" da linha 1 da coluna). */
  const safraEscopoMap = useMemo(
    () => new Map((hook.safras ?? []).map(s => [s.id, s.escopo_negocio])),
    [hook.safras],
  );



  const fazendaNameMap = useMemo(
    () => new Map(fazOperacionais.map(f => [f.id, f.nome])),
    [fazOperacionais],
  );
  const fazendaCodigoMap = useMemo(
    () => new Map(fazOperacionais.map(f => [f.id, f.codigo])),
    [fazOperacionais],
  );

  // Derive atividade from escopo_negocio (official field from plano de contas)
  // PR-FIN-LISTA-VENCIMENTO-03 · 2C-1 — regra unica, compartilhada com o modulo
  //   de filtros server-side, para que tela e servidor nao possam divergir.
  const getAtividade = (l: LancamentoV2): string => normalizarAtividade(l.escopo_negocio);

  // Build grupo_custo lookup from classificacoes (centro_custo → grupo_custo)
  const centroToGrupo = useMemo(() => {
    const map = new Map<string, string>();
    hook.classificacoes.forEach(c => {
      if (c.centro_custo && c.grupo_custo) map.set(c.centro_custo, c.grupo_custo);
    });
    return map;
  }, [hook.classificacoes]);

  /* FIN-V2-DESEMPENHO-01b — as conferências de memória viraram FUNÇÃO: a grade é do servidor, e quem ainda lê o recorte inteiro
     (a seção "sem caixa" do Mostrar) passa por elas, com a mesma regra de antes. */
  const filtrarEmMemoria = useCallback((base: LancamentoV2[]) => {
    let items = base;

    // Directional conta filtering:
    const hasContaOrigem = contaOrigem && contaOrigem !== '__all__';
    const hasContaDestino = contaDestino && contaDestino !== '__all__';

    /* LANC-CONTA-COLUNA-01 (D2): o filtro "Conta" é a conta DO LANÇAMENTO (a entrada pelo destino) — não restringe mais a saídas */
    if (hasContaDestino && !hasContaOrigem) {
      items = items.filter(l => l.sinal > 0 || isTransferenciaTipo(l.tipo_operacao));
    }

    /* FIN-FILTROS-03 (3): os filtros com VÁRIOS escolhidos (não foram ao WHERE do caminho antigo) se conferem aqui, um a um */
    const porLista = (filtro: string, campo: (l: LancamentoV2) => string | null | undefined) => {
      if (ehLista(filtro)) items = items.filter(l => casaComOValor(filtro, campo(l) ?? ''));
    };
    porLista(fazendaId, l => l.fazenda_id);
    porLista(tipoOperacao, l => l.tipo_operacao);
    porLista(contaOrigem, l => l.conta_bancaria_id);
    porLista(contaDestino, l => l.conta_destino_id);
    porLista(macroFiltro, l => l.macro_custo);
    porLista(grupoFiltro, l => l.grupo_custo);
    porLista(centroFiltro, l => l.centro_custo);
    porLista(subcentroFiltro, l => l.subcentro);
    porLista(safraFiltro, l => l.safra_id || SEM_SAFRA);
    porLista(culturaFiltro, l => Reflect.get(l, 'cultura') || SEM_CULTURA);
    porLista(atividadeFiltro, l => normalizarAtividade(l.escopo_negocio));

    if (produtoFiltro.trim()) {
      /* P134: sem acento, cedilha e maiúscula nos dois lados (`casaNaBusca`, a regra única; no banco, `_fn_normalizar_texto`) */
      items = items.filter(l => casaNaBusca(l.descricao, produtoFiltro));
    }
    if (documentoFiltro.trim()) {
      /* FIN-FILTRO-DOC-01 — a MESMA fonte da coluna DOC.: o campo do lançamento + os documentos vivos ligados (OC, parcelas da mesma
         nota), por dígitos sem zeros à esquerda, chave de acesso e tipo (`documentoCasaComFiltro`, o dono) */
      items = items.filter(l => documentoCasaComFiltro(documentoFiltro, l, documentosPorLancamento?.get(l.id)));
    }
    if (conjuntoDoFornecedor) {
      items = items.filter(l => !!l.favorecido_id && conjuntoDoFornecedor.includes(l.favorecido_id));
    } else if (fornecedorUnico !== '__all__') {
      items = items.filter(l => l.favorecido_id === fornecedorUnico);
    }
    /* ⚠ O TIPO PASSA A SER CONFERIDO AQUI TAMBÉM — FIN-LISTA-ORDENA-FILTRO-01. Ele era o
       ÚNICO filtro da barra aplicado só no servidor: conta, produto, documento, fornecedor,
       atividade, safra, grupo e status já eram reconferidos em memória. A assimetria era
       invisível até uma carga chegar sem o predicado — e aí a tela mostrava, sob "Tipo =
       Transferências", 9.366 linhas de dois anos inteiros, entre elas amortização e ajuste de
       caixa. Com a conferência dos dois lados, nenhum gesto da tela (ordenar, paginar,
       recarregar por notificação) consegue trazer de volta o que o filtro excluiu.
       ⚠ E A REGRA É A MESMA DO SERVIDOR, `casaTipoOperacao`, não uma segunda comparação: duas
       definições de "isto é transferência?" divergiriam na grafia legada. */
    /* FIN-FILTROS-03 (3): com VÁRIOS escolhidos, quem confere é o `porLista` acima — estas comparações de um valor só saem da frente */
    if (tipoOperacao !== '__all__' && !ehLista(tipoOperacao)) {
      items = items.filter(l => casaTipoOperacao(tipoOperacao, l.tipo_operacao));
    }
    if (atividadeFiltro !== '__all__' && !ehLista(atividadeFiltro)) {
      items = items.filter(l => getAtividade(l) === atividadeFiltro);
    }
    /* ⚠ "Sem safra" NÃO É "todas": é a pergunta oposta, e é a que acha o que está torto.
       Financiamento de investimento e administrativo não têm safra por regra (FIN-SAFRA-ADM-01,
       FIN-FINANCIAMENTO-SAFRA-01); quem aparecer AQUI com safra é candidato a correção. */
    if (safraFiltro === SEM_SAFRA) {
      items = items.filter(l => !l.safra_id);
    } else if (safraFiltro !== '__all__' && !ehLista(safraFiltro)) {
      items = items.filter(l => l.safra_id === safraFiltro);
    }
    /* ⚠ O SERVIDOR RECORTA, A TELA CONFERE — a mesma simetria da safra e do `casaTipoOperacao`.
       "Sem cultura" é peneirado SÓ aqui, porque `cultura IS NULL` não vai ao `WHERE`. */
    if (culturaFiltro === SEM_CULTURA) {
      items = items.filter(l => !l.cultura);
    } else if (culturaFiltro !== '__all__' && !ehLista(culturaFiltro)) {
      items = items.filter(l => l.cultura === culturaFiltro);
    }
    // grupo_custo now is a DB column — filter directly
    if (grupoFiltro !== '__all__' && !ehLista(grupoFiltro)) {
      items = items.filter(l => (l as any).grupo_custo === grupoFiltro);
    }

    /* ⚠ REALIZADO E CONCILIADO SÃO PARTIÇÕES DO MESMO CONJUNTO —
       LANC-STATUS-LISTA-UNICA-01. O banco devolveu todos os 'realizado'; aqui
       eles se dividem pelo vínculo: sem vínculo fica em "Realizado", com
       vínculo em "Conciliado". Marcar os dois lista todos — e é isso que faz
       a soma fechar.
       ⚠ SÓ RECORTA QUANDO A ESCOLHA DISCRIMINA: marcados os dois (ou nenhum),
       não há o que separar, e filtrar seria trabalho para chegar ao mesmo
       lugar.
       ⚠ O LEGADO NÃO ENTRA EM NENHUM DOS DOIS: as 574 linhas com status
       'conciliado' sem vínculo não são conciliadas (não há vínculo) nem
       realizadas (o status não é 'realizado'). São um terceiro caso, e
       forçá-las num deles faria o filtro afirmar algo que ninguém verificou.
       Aparecem em "Todos", rotuladas como legado. */
    const querRealizado = statusSelecionados.includes('realizado');
    const querConciliado = statusSelecionados.includes('conciliado_real');
    if (querRealizado !== querConciliado) {
      items = items.filter(l => {
        if ((l.status_transacao || '').toLowerCase() !== 'realizado') return true;
        return querConciliado ? conciliadosRef.current.has(l.id) : !conciliadosRef.current.has(l.id);
      });
    }

    return items;
  }, [contaOrigem, contaDestino, produtoFiltro, documentoFiltro, documentosPorLancamento, fornecedorFiltro, conjuntoDoFornecedor, tipoOperacao, atividadeFiltro, safraFiltro, culturaFiltro, grupoFiltro, centroToGrupo, statusSelecionados,
    fazendaId, macroFiltro, centroFiltro, subcentroFiltro]);


  // Sorted lancamentos
  /* FIN-V2-SEM-CAIXA-01 — a lista padrao e' SO' DINHEIRO. O sem caixa (entrega da conta corrente, barter, consumo) entrou no DRE
     e nao no banco: vai para a secao propria, que so' aparece com a chave. `sortedLancamentos` alimenta a grade, os totais, a
     contagem e a selecao em lote — todos passam a ver so' caixa. O nulo conta como caixa, como nos totais. */
  /* FIN-V2-COLUNAS-02 — o "sem caixa" em TRES posicoes (Ocultar | Mostrar | So' c/ DRE), lembrada no navegador. Ocultar e'
     o desmarcado de antes, Mostrar o marcado; So' c/ DRE poe NA GRADE so' o sem caixa que compoe o DRE (`linhasDaGradePorModo`),
     e os totais do topo passam a ser os dele. */
  const [modoSemCaixa, setModoSemCaixaEstado] = useState<ModoSemCaixa>(() => lerPreferencia(CHAVE_PREF.semCaixa, null, MODOS_SEM_CAIXA, 'ocultar'));
  const setModoSemCaixa = useCallback((m: ModoSemCaixa) => { setModoSemCaixaEstado(m); gravarPreferencia(CHAVE_PREF.semCaixa, null, m); }, []);
  const mostrarSemCaixa = secaoSemCaixaVisivel(modoSemCaixa);
  /* FIN-V2-COLUNAS-02 — a coluna de Classificacao no nivel escolhido (padrao Centro) e, no Ampliado, as duas contas ligadas ou
     nao; as duas escolhas lembradas no navegador. */
  const [nivelClassif, setNivelClassifEstado] = useState<NivelClassificacao>(() => lerPreferencia(CHAVE_PREF.nivel, null, NIVEIS_CLASSIFICACAO, 'centro'));
  const setNivelClassif = useCallback((n: NivelClassificacao) => { setNivelClassifEstado(n); gravarPreferencia(CHAVE_PREF.nivel, null, n); }, []);
  const [contasAmpliado, setContasAmpliadoEstado] = useState<boolean>(() => lerPreferencia(CHAVE_PREF.contas, null, SIM_NAO, 'sim') === 'sim');
  const alternarContasAmpliado = useCallback(() => {
    setContasAmpliadoEstado(v => { gravarPreferencia(CHAVE_PREF.contas, null, v ? 'nao' : 'sim'); return !v; });
  }, []);

  /* ── FIN-V2-DESEMPENHO-01b — A GRADE É A PÁGINA DO SERVIDOR (`fn_fin_v2_lista_pagina`, a RPC do 01a) ──────────────────────
     Filtros, busca, ordem, contagem e os totais do topo saem do banco, sobre o recorte INTEIRO; a tela pede só a página (50 | 100
     | 200, lembrado no navegador). Trocar filtro, ordem ou "por página" volta à primeira. */
  const [porPagina, setPorPaginaEstado] = useState<PorPaginaV2>(() => lerPorPaginaV2(null));
  const [paginaV2, setPaginaV2] = useState(0);
  const escolherPorPagina = useCallback((v: PorPaginaV2) => { setPorPaginaEstado(v); guardarPorPaginaV2(null, v); }, []);
  /* FIN-PRONTO-PAGAR-01 — o seletor "Pagamento" (Todos · Prontos · Faltando); a contagem vem do banco, do recorte sem ele */
  const [prontoPagarFiltro, setProntoPagarFiltro] = useState<FiltroPronto>('todos');
  /* LANC-FILTROS-02a — a caixa de filtros recolhida (só os ativos em chips) e o BPO do cliente (o "sem BPO" do resumo) */
  const [filtrosRecolhidos, setFiltrosRecolhidos] = useState(false);
  const bpoAtivo = useBpoAtivo(clienteAtual?.id);
  /* LIVRO CAIXA F1 (L1 = (a), Gabriel 25/11) — a coluna "LC" e o seletor "Livro caixa" só com produtor rural cadastrado no cliente */
  const [livroFiltro, setLivroFiltro] = useState<FiltroDoLivro>('todos');
  const [comLivro, setComLivro] = useState(false);
  useEffect(() => {
    let vivo = true;
    const cli = clienteAtual?.id;
    if (!cli) { setComLivro(false); return; }
    void temProdutorRural(cli).then((sim) => { if (vivo) setComLivro(sim); });
    return () => { vivo = false; };
  }, [clienteAtual?.id]);
  /* a aba em que o modal do lançamento abre (o ponto abre na Pagamento); limpa ao fechar */
  const [abaDoLancamento, setAbaDoLancamento] = useState<'pagamento' | 'documentos' | undefined>(undefined);
  /* FORN-FORMA-PELO-EXTRATO-01 — o atalho do "Faltando" */
  const [formaPeloExtrato, setFormaPeloExtrato] = useState(false);
  const filtrosV2 = useMemo(() => filtrosDaPaginaV2({
    fazendaId, anos: anosSelecionados, meses: mesesSelecionados, periodo, dimensao: dataPor, tipoOperacao, status: statusSelecionados,
    contaOrigem, contaDestino, macro: macroFiltro, grupo: grupoFiltro, centro: centroFiltro, subcentro: subcentroFiltro,
    safra: safraFiltro, cultura: culturaFiltro, atividade: atividadeFiltro, produto: produtoFiltro, documento: documentoFiltro,
    fornecedor: fornecedorUnico, fornecedores: conjuntoDoFornecedor, modoSemCaixa, prontoPagar: prontoPagarFiltro,
    livro: comLivro ? livroFiltro : 'todos',
  }), [fazendaId, anosSelecionados, mesesSelecionados, periodo, dataPor, tipoOperacao, statusSelecionados, contaOrigem, contaDestino, macroFiltro,
       grupoFiltro, centroFiltro, subcentroFiltro, safraFiltro, culturaFiltro, atividadeFiltro, produtoFiltro, documentoFiltro, fornecedorUnico, conjuntoDoFornecedor, modoSemCaixa, prontoPagarFiltro, comLivro, livroFiltro]);
  /* FIN-ORDENAR-TODAS-01 — a Conta e a Forma ordenam pela ordem que a TELA mostra (o apelido; o catálogo) */
  const contasEmOrdem = useMemo(() => contasNaOrdemDoApelido(contaDaColuna), [contaDaColuna]);
  const ordemV2 = useMemo(() => ordemDaPaginaV2(sortField, sortDir, nivelClassif, { contasEmOrdem, formasEmOrdem: FORMAS_PAGAMENTO_V2 }),
    [sortField, sortDir, nivelClassif, contasEmOrdem]);
  const chaveDoRecorte = JSON.stringify([filtrosV2, ordemV2, porPagina]);
  useEffect(() => { setPaginaV2(0); }, [chaveDoRecorte]);
  /* FIN-V2-DESEMPENHO-01c — com o cadastro carregado, a página não busca os nomes de novo */
  const idsDoCadastro = useMemo(() => new Set(hook.fornecedores.map((f) => f.id)), [hook.fornecedores]);
  const conhecidoNoCadastro = useCallback((id: string) => idsDoCadastro.has(id), [idsDoCadastro]);
  const listaV2 = useListaPaginaV2(clienteAtual?.id, { filtros: filtrosV2, ordem: ordemV2, pagina: paginaV2, porPagina },
    podeConsultar && mode === 'list', conhecidoNoCadastro);
  const paginaDaLista = listaV2.pagina;
  const paginaRef = useRef(paginaDaLista);
  paginaRef.current = paginaDaLista;
  useEffect(() => { setIdsDaPagina(paginaDaLista ? paginaDaLista.linhas.map((l) => l.id) : []); }, [paginaDaLista]);
  /* FIN-V2-LISTA-RELE-APOS-CADASTRO-01 (Gabriel 22/10, Agnaldo: editou o fornecedor pelo modal e a lista ficou com o nome antigo
     até o F5) — o nome da coluna sai do cadastro da TELA; quem grava um fornecedor avisa (com os ids) e a tela relê SÓ esses; sem
     ids, os da página. A página e os totais não se releem (o nome não muda valor nem classificação). */
  const atualizarFornecedoresPorId = hook.atualizarFornecedoresPorId;
  useEffect(() => {
    const cli = clienteAtual?.id;
    if (!cli) return;
    return leitorDeFornecedores.inscrever(cli, (ids) => {
      const alvo = ids && ids.length > 0 ? ids
        : [...new Set((paginaRef.current?.linhas ?? []).map((l) => l.favorecido_id).filter((x): x is string => !!x))];
      void atualizarFornecedoresPorId(alvo);
    });
  }, [clienteAtual?.id, atualizarFornecedoresPorId]);
  /* desfazer um vínculo: o detalhe E a marca da página voltam (a pílula sai da página) */
  const recarregarVinculos = useCallback(() => { recarregarSoVinculos(); void listaV2.recarregar(); }, [recarregarSoVinculos, listaV2.recarregar]);
  /* FORN-BUSCA-UNICA-01 — o filtro é o seletor padrão (`FavorecidoSelect`, a busca única). FIN-V2-FILTRO-FORNECEDOR-01: os ATIVOS; o
     inativo só com lançamento no recorte; o mesclado nunca (o nome antigo acha o destino pelos apelidos); o uso é o do SERVIDOR no
     recorte sem o filtro de fornecedor (`usoPorFornecedor`, na mesma ida da página) — a lista não encolhe ao escolher. */
  const fornecedoresDoFiltro = useMemo(() => fornecedoresDoFiltroV2(hook.fornecedores, paginaDaLista?.usoPorFornecedor ?? null, fornecedoresEscolhidos),
    [hook.fornecedores, paginaDaLista, fornecedoresEscolhidos]);
  /* FIN-FILTROS-02 — as opções do Fornecedor múltiplo: o nome; à direita o uso no recorte ("12 lanç.") ou "inativo"; no title CNPJ ·
     cidade/UF; a busca acha também pelos dígitos do documento */
  /* FIN-FILTROS-03 adendo (Chat 08:12) — UMA linha de 24px: o nome, logo depois "CNPJ · Cidade/UF" (9, apagado), "N lanç." à direita; e
     quem tem lançamento nos filtros de agora PRIMEIRO (`ordemDoFiltroDeFornecedor`) — os de 0 lanç. vão para o fim */
  const opcoesDoFiltroDeFornecedor = useMemo(() => ordemDoFiltroDeFornecedor(fornecedoresDoFiltro).map((f) => ({
    value: f.id, label: f.nome, detalhe: linhaDoDocumentoDoFornecedor(f) || undefined,
    hint: f.ativo === false ? 'inativo' : f.uso != null ? `${f.uso.toLocaleString('pt-BR')} lanç.` : undefined,
    titulo: [f.nome, linhaDoDocumentoDoFornecedor(f)].filter(Boolean).join(' · '),
  })), [fornecedoresDoFiltro]);
  /* a busca do Fornecedor múltiplo é a ÚNICA do sistema (FORN-BUSCA-UNICA-01: razão social, fantasia, apelidos dos mesclados e, busca só
     de número, o documento) — `montarOpcoes` + `casaComABusca`, as mesmas do `FavorecidoSelect` */
  const buscaDoFornecedor = useMemo(() => {
    const preparadas = new Map(montarOpcoes(fornecedoresDoFiltro, true).map((o) => [o.f.id, o]));
    return (id: string, termo: string) => { const o = preparadas.get(id); return !!o && casaComABusca(o, termo); };
  }, [fornecedoresDoFiltro]);

  /* ── P94 — FIN-V2-FILTRO-FANTASMA-01: A TELA NUNCA FILTRA O QUE NÃO MOSTRA ──────────────────────────────────────────────────────
     (1) o que volta (memória, instantâneo da OC, drill, troca de cliente) se confere UMA vez contra as opções do cliente, carregadas:
         o inexistente volta ao padrão e o mesclado vira o destino, com o aviso na faixa dos totais;
     (2) o seletor cujo valor não está nas SUAS opções (as que ele mostra) diz "valor inexistente (limpar)" em vermelho, nunca "Todos". */
  const filtrosDeCadastro: FiltrosDeCadastro = {
    fazendaId, contaOrigem, contaDestino, macroFiltro, grupoFiltro, centroFiltro, subcentroFiltro, fornecedorFiltro, safraFiltro,
    culturaFiltro, atividadeFiltro,
  };
  const opcoesDoCliente: OpcoesDoCliente = useMemo(() => ({
    fazendas: fazOperacionais.map(f => f.id), contas: hook.contasBancarias.map(c => c.id), plano: hook.classificacoes,
    fornecedores: hook.fornecedores, safras: (hook.safras ?? []).map(sf => sf.id), culturas: CULTURAS_LANCAMENTO.map(c => c.valor),
    atividades: ATIVIDADES.map(a => a.valor), sentinelas: [SEM_SAFRA, SEM_CULTURA],
  }), [fazOperacionais, hook.contasBancarias, hook.classificacoes, hook.fornecedores, hook.safras]);
  const opcoesDaBarra: OpcoesDoCliente = useMemo(() => ({
    ...opcoesDoCliente, contas: sortedContas.map(c => c.id), fornecedores: fornecedoresDoFiltro, safras: safrasDoFiltro.map(sf => sf.id),
    plano: [...macrosUnicos.map(m => ({ macro_custo: m })), ...gruposUnicos.map(g => ({ grupo_custo: g })),
      ...centrosUnicos.map(c => ({ centro_custo: c })), ...subcentrosUnicos.map(x => ({ subcentro: x }))],
  }), [opcoesDoCliente, sortedContas, fornecedoresDoFiltro, safrasDoFiltro, macrosUnicos, gruposUnicos, centrosUnicos, subcentrosUnicos]);
  const camposInexistentes = useMemo(
    () => new Set<CampoDeCadastro>(prontoParaConferir ? camposForaDasOpcoes(filtrosDeCadastro, opcoesDaBarra) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [prontoParaConferir, opcoesDaBarra, fazendaId, contaOrigem, contaDestino, macroFiltro, grupoFiltro, centroFiltro, subcentroFiltro,
      fornecedorFiltro, safraFiltro, culturaFiltro, atividadeFiltro]);
  const inexistente = (c: CampoDeCadastro) => camposInexistentes.has(c);
  const aplicarConferencia = (c: Conferencia) => {
    const t = c.trocas;
    if (t.fazendaId !== undefined) setFazendaId(t.fazendaId);
    if (t.contaOrigem !== undefined) setContaOrigem(t.contaOrigem);
    if (t.contaDestino !== undefined) setContaDestino(t.contaDestino);
    if (t.macroFiltro !== undefined) { setMacroFiltro(t.macroFiltro); setMacroLocked(false); }
    if (t.grupoFiltro !== undefined) setGrupoFiltro(t.grupoFiltro);
    if (t.centroFiltro !== undefined) setCentroFiltro(t.centroFiltro);
    if (t.subcentroFiltro !== undefined) setSubcentroFiltro(t.subcentroFiltro);
    if (t.fornecedorFiltro !== undefined) setFornecedorFiltro(t.fornecedorFiltro);
    if (t.safraFiltro !== undefined) setSafraFiltro(t.safraFiltro);
    if (t.culturaFiltro !== undefined) setCulturaFiltro(t.culturaFiltro);
    if (t.atividadeFiltro !== undefined) setAtividadeFiltro(t.atividadeFiltro);
    setAvisosDoFiltro(c.avisos);
  };
  const conferencia = useConferenciaDosFiltros({ pronto: prontoParaConferir, filtros: filtrosDeCadastro, opcoes: opcoesDoCliente, aplicar: aplicarConferencia });
  const chipsDaOC = chipsVindosDaOC(vindoDaOC, { dataPor, mostrarSemCaixa: modoSemCaixa !== 'ocultar' });
  const tirarChipDaOC = (campo: 'dataPor' | 'semCaixa') => {
    if (campo === 'dataPor') setDataPor('financeira'); else setModoSemCaixa('ocultar');
    setVindoDaOC(v => (campo === 'dataPor' ? { ...v, dataPor: undefined } : { ...v, mostrarSemCaixa: undefined }));
  };
  const fornecedoresMap = useMemo(
    /* FIN-V2-DESEMPENHO-01b: os nomes da página (`listaV2.nomes`, uma ida por id) valem até o cadastro inteiro chegar */
    () => new Map([...listaV2.nomes, ...hook.fornecedores.map((f): [string, string] => [f.id, f.nome])]),
    [hook.fornecedores, listaV2.nomes],
  );  const totalLancamentosFiltrados = paginaDaLista?.total ?? 0;
  const totalDePaginas = paginasDaListaV2(totalLancamentosFiltrados, porPagina);
  /* a página passou do fim (o recorte encolheu): volta à última real */
  useEffect(() => { if (paginaV2 > totalDePaginas - 1) setPaginaV2(Math.max(0, totalDePaginas - 1)); }, [paginaV2, totalDePaginas]);
  /* as reservas do rodapé: o maior total já lido deste cliente (nada se desloca ao trocar de página, de filtro ou de "por página") */
  const maiorTotalRef = useRef(0);
  if (totalLancamentosFiltrados > maiorTotalRef.current) maiorTotalRef.current = totalLancamentosFiltrados;
  const reservasDoRodape = reservasDaPaginaV2(Math.max(maiorTotalRef.current, 99999));

  // Filtros que a lista, os totais e a exportacao enxergam: o estado corrente da barra (FIN-V2-LISTA-FLAG-01: a barra filtra ao vivo;
  // o "rascunho x aplicado" da flag LISTA_PAGINADA_V2 saiu com ela).
  const filtrosAplicados = useMemo(() => filtrosAplicadosDaLista(filtros, {
    contaOrigem, contaDestino,
    produto: produtoFiltro, documento: documentoFiltro,
    fornecedor: fornecedorUnico, fornecedores: conjuntoDoFornecedor, atividade: unicoOuTodos(atividadeFiltro), grupo: unicoOuTodos(grupoFiltro),
  }), [filtros, contaOrigem, contaDestino, produtoFiltro, documentoFiltro, fornecedorUnico, conjuntoDoFornecedor, atividadeFiltro, grupoFiltro]);
  const incluirSemVencimentoAplicado = false;

  /* FIN-V2-DESEMPENHO-01b: a página do servidor (no máximo `porPagina` linhas, já filtradas e ordenadas no banco) */
  const linhasDaGrade = useMemo(() => paginaDaLista?.linhas ?? [], [paginaDaLista]);
  /* LANC-DUPLICATA-01 — os pares "a mesma compra em outra conta" só da página (a regra do banco); o "2×" âmbar ao lado do clipe abre o Juntar */
  const idsDuplicatas = useMemo(() => linhasDaGrade.map((l) => l.id), [linhasDaGrade]);
  const duplicatasDaPagina = useDuplicatasDaPagina(clienteAtual?.id ?? null, idsDuplicatas);
  const [juntandoDaLista, setJuntandoDaLista] = useState<{ linha: LancamentoV2; par: ParDuplicata } | null>(null);
  /** VENCIDOS-RESOLVER-01 — a lista de resolver (o botão "Vencidos ▸" do cabeçalho) */
  const [resolverVencidosAberto, setResolverVencidosAberto] = useState(false);
  /* CONC-IDA-VOLTA-01 · A — o "Conciliar…" da linha: a Conferência da conta/mês POR CIMA da lista (nada desmonta; fechar = voltar aqui) */
  const [conciliarDe, setConciliarDe] = useState<string | null>(null);
  const conciliarAberto = useMemo(() => {
    const l = conciliarDe ? linhasDaGrade.find((x) => x.id === conciliarDe) : undefined;
    const alvo = l ? alvoDoLancamento(l) : null;
    if (!l || !alvo) return null;
    const pendentes = pendentesDaContaMes(linhasDaGrade, alvo, conciliados);
    const ordem = linhasDaGrade.map((x) => x.id);
    const i = pendentes.indexOf(l.id);
    const conta = hook.contasBancarias.find((c) => c.id === alvo.contaId);
    const entra = (l.tipo_operacao ?? '').startsWith('1-');
    return { l, alvo, pendentes, posicao: i >= 0 ? i + 1 : null, nomeConta: conta ? (conta.nome_exibicao || conta.nome_conta) : '—',
      valor: entra ? Math.abs(Number(l.valor ?? 0)) : -Math.abs(Number(l.valor ?? 0)),
      anterior: vizinhoPendente(pendentes, l.id, -1, ordem), proximo: vizinhoPendente(pendentes, l.id, 1, ordem) };
  }, [conciliarDe, linhasDaGrade, conciliados, hook.contasBancarias]);

  // Busca o conjunto inteiro SO no clique de exportar. Nunca na renderizacao.
  const carregarConjuntoExportacao = useCallback(async (): Promise<LancamentoV2[]> => {
    /* FIN-V2-LISTA-FLAG-01 (parte 3) — a exportacao sai da MESMA RPC da tela (filtros, ordem e modo sem caixa da grade), pagina a
       pagina, e o lancamento DIVIDIDO sai pela parte (`abrirDivididasParaExportar`). Com a chave "mostrar", as linhas sem caixa vem da
       MESMA fonte da secao sem caixa da tela, depois das de caixa (decisao do Gabriel: a exportacao segue a TELA). */
    const cli = clienteAtual?.id;
    if (!cli) return [];
    const pedir: PedirPaginaDaLista = async (pagina, por) => {
      const { data, error } = await (supabase as any).rpc('fn_fin_v2_lista_pagina', {
        p_cliente: cli, p_filtros: filtrosV2, p_ordem: { ...ordemV2, so_linhas: true }, p_pagina: pagina, p_por_pagina: por });
      if (error) throw error;
      return data;
    };
    const caixa = abrirDivididasParaExportar(await lerListaInteira(pedir));
    if (modoSemCaixa !== 'mostrar') return caixa;
    const sem = await hook.buscarConjuntoFiltrado(filtrosAplicados, { incluirSemVencimento: incluirSemVencimentoAplicado, caixa: 'sem' });
    return [...caixa, ...filtrarEmMemoria(sem).filter(l => l.sem_movimentacao_caixa === true)];
  }, [clienteAtual?.id, filtrosV2, ordemV2, modoSemCaixa, hook.buscarConjuntoFiltrado, filtrosAplicados, incluirSemVencimentoAplicado, filtrarEmMemoria]);

  /* A secao sem caixa: no caminho em memoria ja' esta' filtrada (`semCaixaLocal`); no paginado vem do servidor, pelo MESMO plano
     da lista com `caixa: 'sem'`, so' com a chave ligada. Sem paginacao (poucas linhas). */
  const [semCaixaServidor, setSemCaixaServidor] = useState<{ linhas: LancamentoV2[]; carregando: boolean; erro: string | null }>(
    { linhas: [], carregando: false, erro: null });
  /* FIN-V2-DESEMPENHO-01b — sem a flag também: só as linhas SEM CAIXA vêm do servidor (`caixa: 'sem'`, poucas) e passam pela
     MESMA conferência de memória de antes (`filtrarEmMemoria`); a lista inteira não é mais lida para achá-las. */
  const versaoDaPagina = paginaDaLista;
  useEffect(() => {
    if (!mostrarSemCaixa || !podeConsultar) return;
    let vivo = true;
    setSemCaixaServidor(s => ({ ...s, carregando: true, erro: null }));
    hook.buscarConjuntoFiltrado(filtrosAplicados, { incluirSemVencimento: incluirSemVencimentoAplicado, caixa: 'sem' })
      .then(linhas => { if (vivo) setSemCaixaServidor({ linhas: filtrarEmMemoria(linhas).filter(l => l.sem_movimentacao_caixa === true), carregando: false, erro: null }); })
      .catch(e => { if (vivo) setSemCaixaServidor({ linhas: [], carregando: false, erro: e instanceof Error ? e.message : 'Falha ao carregar os lançamentos sem caixa.' }); });
    return () => { vivo = false; };
  }, [mostrarSemCaixa, podeConsultar, filtrosAplicados, incluirSemVencimentoAplicado, filtrarEmMemoria, versaoDaPagina]); // eslint-disable-line react-hooks/exhaustive-deps
  const linhasSemCaixa = semCaixaServidor.linhas;


  // ── Bulk selection (depends on sortedLancamentos) ──
  /* FIN-V2-DESEMPENHO-01b: a seleção é da PÁGINA (trocar de página limpa); "selecionar todos" = as linhas à vista */
  useEffect(() => { setSelectedIds(new Set()); }, [paginaV2, porPagina]);
  const allSelected = useMemo(() => selectedIds.size > 0 && linhasDaGrade.length > 0 && linhasDaGrade.every(l => selectedIds.has(l.id)), [selectedIds, linhasDaGrade]);
  const someSelected = selectedIds.size > 0;

  /* FORN-TROCAR-LOTE-01 — "Marcar todos os N do filtro": os ids do recorte INTEIRO, pela MESMA RPC da grade (`so_linhas`, como a
     exportacao); so' para o "Trocar fornecedor" (Excluir e Marcar realizado seguem so' na pagina). Trocar o recorte desmarca. */
  const [todosDoFiltro, setTodosDoFiltro] = useState(false);
  const [marcandoTodos, setMarcandoTodos] = useState(false);
  const [trocarAberto, setTrocarAberto] = useState(false);
  /* BPO-FUNCIONAR-01 — o "Enviar para aprovação" SAIU: toda saída a pagar entra sozinha na aprovação pela regra (118500) */
  const idsMarcados = useMemo(() => [...selectedIds], [selectedIds]);   // estavel: o modal simula de novo so' quando a selecao muda
  const todosDoFiltroRef = useRef(false);
  todosDoFiltroRef.current = todosDoFiltro;
  useEffect(() => { if (todosDoFiltroRef.current) { setSelectedIds(new Set()); setTodosDoFiltro(false); } }, [chaveDoRecorte, paginaV2]);
  const marcarTodosDoFiltro = async () => {
    const cli = clienteAtual?.id;
    if (!cli) return;
    setMarcandoTodos(true);
    try {
      const pedir: PedirPaginaDaLista = async (pagina, por) => {
        const { data, error } = await (supabase as any).rpc('fn_fin_v2_lista_pagina', {
          p_cliente: cli, p_filtros: filtrosV2, p_ordem: { ...ordemV2, so_linhas: true }, p_pagina: pagina, p_por_pagina: por });
        if (error) throw error;
        return data;
      };
      const todas = await lerListaInteira(pedir, { teto: 20000 });
      setSelectedIds(new Set(todas.map((l) => l.id)));
      setTodosDoFiltro(true);
    } catch (e) {
      toast.error(e instanceof Error && e.message ? e.message : 'Não foi possível marcar todos do filtro.');
    } finally { setMarcandoTodos(false); }
  };

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(linhasDaGrade.map(l => l.id)));
    }
  };

  const selectedLancamentos = useMemo(() => linhasDaGrade.filter(l => selectedIds.has(l.id)), [linhasDaGrade, selectedIds]);
  const bloqueadosInfo = useMemo(() => {
    // Fechamento mensal financeiro descontinuado: nenhum lançamento é bloqueado
    // por mês fechado. Todos os selecionados são deletáveis.
    const deletaveis = selectedLancamentos;
    const origens = new Set(selectedLancamentos.map(l => l.origem_lancamento));
    return { deletaveis, origens: Array.from(origens) };
  }, [selectedLancamentos]);

  // PR-FIN-V2-AÇÕES-LOTE-01 — elegibilidade para "Marcar realizado".
  //   Elegíveis: previsto/agendado/programado, não conciliado, não cancelado e com conta
  //   válida (mesma regra do modal: saída exige conta origem; transferência exige origem+destino;
  //   entrada exige destino). Demais são inelegíveis e não são alterados.
  const realizarInfo = useMemo(() => {
    const elegiveis: LancamentoV2[] = [];
    let jaRealizado = 0;
    let jaConciliado = 0;
    let semConta = 0;
    let outroStatus = 0;
    let semVencimento = 0;
    for (const l of selectedLancamentos) {
      if (l.cancelado) { outroStatus++; continue; }
      if (l.conciliado_em) { jaConciliado++; continue; }
      const st = (l.status_transacao || '').toLowerCase();
      if (st === 'realizado') { jaRealizado++; continue; }
      if (st !== 'previsto' && st !== 'agendado' && st !== 'programado') { outroStatus++; continue; }
      if (!contaSimpleValid(l.tipo_operacao, l.conta_bancaria_id ?? '', l.conta_destino_id ?? '')) { semConta++; continue; }
      if (!l.data_vencimento) semVencimento++;
      elegiveis.push(l);
    }
    const inelegiveis = jaRealizado + jaConciliado + semConta + outroStatus;
    const partes: string[] = [];
    if (jaRealizado > 0) partes.push(`${jaRealizado} já realizado${jaRealizado !== 1 ? 's' : ''}`);
    if (jaConciliado > 0) partes.push(`${jaConciliado} já conciliado${jaConciliado !== 1 ? 's' : ''}`);
    if (semConta > 0) partes.push(`${semConta} sem conta`);
    if (outroStatus > 0) partes.push(`${outroStatus} em outro status`);
    const mensagem = partes.length > 0
      ? `${selectedLancamentos.length} selecionado${selectedLancamentos.length !== 1 ? 's' : ''}. ${partes.join(', ')} — ${inelegiveis !== 1 ? 'não serão alterados' : 'não será alterado'}.`
      : '';
    return { elegiveis, jaRealizado, jaConciliado, semConta, outroStatus, semVencimento, inelegiveis, mensagem };
  }, [selectedLancamentos]);

  const handleBulkDelete = async () => {
    setBulkDeleting(true);
    try {
      const ids = bloqueadosInfo.deletaveis.map(l => l.id);
      const result = await hook.excluirLancamentosEmLote(ids, motivoLote);
      if (result.puladosOC.length > 0) {
        /* O lote PULOU e diz por que: titulo de OC sai pelo "Desfazer compromisso". */
        toast.warning(`${result.puladosOC.length} título${result.puladosOC.length !== 1 ? 's' : ''} de operação comercial não ${result.puladosOC.length !== 1 ? 'foram cancelados' : 'foi cancelado'}. ${MOTIVO_BLOQUEIO_TITULO_OC}.`);
      }
      if (result.puladosParcela.length > 0) {
        /* PARC-CADEIA-01 — parcela de compra parcelada não sai em lote: cada uma muda o contrato. */
        toast.warning(fraseDoLote(result.puladosParcela.length));
      }
      if (result.puladosSplit.length > 0) {
        /* CONC-SPLIT-FILHO-CANCELADO-01 — parte de desmembramento não sai em lote: desfaz-se o desmembramento inteiro. */
        toast.warning(fraseDoLoteDeSplit(result.puladosSplit.length));
      }
      if (result.excluidos > 0) {
        toast.success(`${result.excluidos} lançamento${result.excluidos !== 1 ? 's' : ''} excluído${result.excluidos !== 1 ? 's' : ''}`);
      }
      if (result.bloqueados.length > 0) {
        toast.error(`${result.bloqueados.length} importado(s) não puderam ser excluídos`);
      }
      setSelectedIds(new Set());
      await listaV2.recarregar();
    } finally {
      setBulkDeleting(false);
      setConfirmDeleteOpen(false);
    }
  };

  /* LANC-ACOES-MASSA-01 fatia 1 (lote 113880) — "Marcar realizado" em massa: a data escolhida vira a PRÉVIA do banco
     (`fn_lancamentos_realizar_lote`, simular) e o "Aplicar" grava NUM gesto (uma transação). Era o UPDATE direto em blocos de 100. */
  const handleBulkRealizar = () => {
    const hoje = format(new Date(), 'yyyy-MM-dd');
    const itens = realizarInfo.elegiveis
      .map(l => ({ id: l.id, data_pagamento: dataPagamentoModo === 'unica' ? dataPagamentoUnica : (l.data_vencimento || hoje) }))
      .filter(it => !!it.data_pagamento);
    if (itens.length === 0) { toast.error('Nenhuma data de pagamento válida para os itens selecionados.'); return; }
    setConfirmRealizarOpen(false);
    setPreviaRealizar(itens);
  };
  const realizarNoBanco = async (itens: { id: string; data_pagamento: string }[], simular: boolean): Promise<RespostaDoLote> => {
    const { data, error } = await (supabase as any).rpc('fn_lancamentos_realizar_lote', { p_cliente: clienteAtual?.id, p_itens: itens, p_simular: simular });
    if (error) throw error;
    return lerRespostaDoRealizar(data);
  };
  /* LANC-ACOES-MASSA-01 fatia 1 — "Excluir" em massa pela PORTA DECIDIDA `fn_lancamentos_cancelar` (119790, Code 5, D3' = A; Chat 16:50: a
     `fn_lancamentos_cancelar_lote` antiga NÃO — duas portas = duas verdades): a prévia do banco, motivo obrigatório, pago/conciliado só com
     "Entendi". A porta é tudo ou nada: o Aplicar manda SÓ os que a prévia deu como "mudam" (os recusados ficam de fora, com a frase). */
  const previaDoCancelar = useRef<RespostaDoLote | null>(null);
  const cancelarNoBanco = async (ids: string[], motivo: string, simular: boolean, entendi: boolean): Promise<RespostaDoLote> => {
    const alvo = simular ? ids : (previaDoCancelar.current?.mudam ?? []);
    const { data, error } = await (supabase as any).rpc('fn_lancamentos_cancelar', { p_ids: alvo, p_motivo: motivo, p_entendi: entendi, p_simular: simular });
    if (error) throw error;
    const r = lerRespostaDoCancelar(data);
    if (simular) { previaDoCancelar.current = r; return r; }
    const p = previaDoCancelar.current;
    return { ...r, mudam: p?.mudam ?? r.mudam, recusas: p?.recusas ?? [] };
  };
  const aposOLote = (n: number, um: string, varios: string) => {
    if (n > 0) toast.success(`${n} lançamento${n !== 1 ? 's' : ''} ${n !== 1 ? varios : um}`);
    setSelectedIds(new Set());
    if (clienteAtual?.id) notificarLancamentosMudaram(clienteAtual.id);
    void listaV2.recarregar();
  };




  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir(field === 'valor' ? 'desc' : 'asc');
    }
  };
  const SortIndicator = ({ field }: { field: Exclude<SortField, 'default'> }) => {
    if (sortField !== field) return <ArrowUpDown className="inline h-2.5 w-2.5 ml-0.5 opacity-40" />;
    return sortDir === 'asc'
      ? <ArrowUp className="inline h-2.5 w-2.5 ml-0.5" />
      : <ArrowDown className="inline h-2.5 w-2.5 ml-0.5" />;
  };

  /**
   * O PONTO DE VISTA DA LISTA — PR-V2-TRANSF-DESTINO-01.
   *
   * ⚠ ELE DECIDE O SINAL DE TODA TRANSFERÊNCIA DA TELA. Filtrando por "Conta Destino =
   * Bradesco", os resgates de LCA/CDB ENTRAM naquela conta e têm de aparecer positivos; a
   * coluna `sinal` do lançamento só conhece o lado da origem.
   */
  /* FIN-FILTROS-03 (3): o ponto de vista existe só com UMA conta de UM lado (a mesma regra do banco no lote 115700) */
  const foco = contaEmFoco(unicoOuTodos(contaOrigem), unicoOuTodos(contaDestino));

  /**
   * ⚠ TRÊS BALDES, NÃO DOIS — e é o que conserta o "Entradas 961.008,30 · Saídas 0" com os
   * cinco resgates sumidos. Os totais liam `l.sinal` e ainda ZERAVAM à força o lado oposto
   * ao filtro (`hasContaDestinoAtiva ? 0 : …`): a transferência, negativa por `sinal`, não
   * era contada como entrada — e a saída, forçada a zero, também não a contava. Ela caía
   * fora dos dois. Agora o balde sai do SENTIDO, e o sentido sai da conta em foco.
   * ⚠ O TERCEIRO SÓ EXISTE SEM FOCO: com uma conta escolhida, toda transferência é entrada
   * ou saída dela. Sem foco, somá-la a qualquer lado inflaria o mês com dinheiro que apenas
   * mudou de bolso — por isso ela fica à parte, e o rodapé a mostra à parte.
   */
  /* OC-VENDA-ENTREGAS-01b (D2): "Entradas"/"Saidas" sao SO' CAIXA; o sem caixa (entrega, barter, consumo, funrural) tem
     total proprio. A regra mora em `totaisDaListaV2` — nada contado duas vezes. */
  /* FIN-V2-DESEMPENHO-01b: os totais são do SERVIDOR, sobre o recorte inteiro (a mesma regra, `totaisDaListaV2`, reescrita na RPC
     e conferida no teste 01a/01b); sem resposta, zeros — e a faixa diz "—" pelo `paginaDaLista` nulo. */
  const totais = paginaDaLista?.totais ?? TOTAIS_VAZIOS;
  /* O `foco` é o mesmo dos totais: a linha e o rodapé não podem discordar sobre o que é
     entrada. Uma função só, um foco só. */
  const valorDaLinha = (l: LancamentoV2) => formatarValorLinha(l, foco);

  /* FIN-V2-COLUNAS-02: no So' c/ DRE a grade e' so' sem caixa, e os totais do topo sao os dela. */
  const totalEntradas = modoSemCaixa === 'so_dre' ? totais.entradasSemCaixa : totais.entradas;
  const totalSaidas = modoSemCaixa === 'so_dre' ? totais.saidasSemCaixa : totais.saidas;
  const totalTransferencias = totais.transferencias;

  const toggleMes = (val: string) => {
    setMesesSelecionados(prev =>
      prev.includes(val) ? prev.filter(m => m !== val) : [...prev, val]
    );
  };

  const mesLabel = mesesSelecionados.length === 0
    ? 'Todos'
    : mesesSelecionados.length <= 3
      ? mesesSelecionados.map(m => MESES_LIST.find(x => x.value === m)?.label).join(', ')
      : `${mesesSelecionados.length} meses`;

  // PR-FIN-STATUS-UX-03A-1 — filtro Status multisseleção (mesmo padrão inline do filtro de meses).
  const toggleStatus = (val: StatusFiltroFinanceiro) => {
    setStatusSelecionados(prev =>
      prev.includes(val) ? prev.filter(s => s !== val) : [...prev, val]
    );
  };

  const statusLabel = statusSelecionados.length === 0
    ? 'Todos'
    : statusSelecionados.length === 1
      ? STATUS_FILTRO_LABEL[statusSelecionados[0]]
      : `${statusSelecionados.length} selecionados`;

  /* P94 — os campos ao padrão, sem tocar na memória: é o "Limpar" e é a troca de cliente (que depois aplica a memória do NOVO) */
  const voltarAoPadrao = () => {
    const d = getDefaults();
    setAnosSelecionados(d.anosSelecionados);
    setMesesSelecionados([]);
    setStatusSelecionados([]);   // PR-FIN-STATUS-UX-03A-1 — Todos
    setFazendaId(d.fazendaId);
    setTipoOperacao('__all__');
    setContaOrigem('__all__');
    setContaDestino('__all__');
    setMacroFiltro('__all__');
    setGrupoFiltro('__all__');
    setCentroFiltro('__all__');
    setSubcentroFiltro('__all__');
    setProdutoFiltro('');
    setDocumentoFiltro('');
    setFornecedorFiltro('__all__');
    setProntoPagarFiltro('todos');
    setLivroFiltro('todos');
    setAtividadeFiltro('__all__');
    setSafraFiltro('__all__');
    setCulturaFiltro('__all__');
    setAnosSelecionados([String(currentYear)]);
    setMacroLocked(false);
    /* ⚠ O RETRATO DOS PAIS TAMBÉM SE APAGA — FIN-CABECALHO-CASCATA-01. Sem isto, "Limpar"
       zeraria a tela e deixaria guardado o que os filtros valiam antes de um subcentro que
       não existe mais: o próximo cancelamento devolveria valores de outra sessão de filtro. */
    restaurarPlanoRef.current = null;
    setDataPor('financeira');   // PR-FIN-GRADE-DATAS-03 — volta à dimensão padrão ao limpar filtros
    setSortField('default');
    setSortDir('asc');
  };

  const handleLimparFiltros = () => {
    voltarAoPadrao();
    /* ⚠ "Limpar" LIMPA A BUSCA TAMBEM. Zerar o fornecedor selecionado e deixar
       "wilson" digitado no combobox deixaria a tela dizendo "Todos" com uma lista
       de seis nomes — o filtro limpo e a busca suja. */
    limparBuscasLembradas(PREFIXO_BUSCA);
    /* ⚠ "Limpar" APAGA A MEMÓRIA, não só os campos. Zerar a tela e deixar o filtro guardado
       faria o próximo retorno ressuscitar exatamente o que o operador acabou de limpar. */
    if (clienteAtual?.id) esquecerFiltros(clienteAtual.id);
    setAvisosDoFiltro([]);
    setVindoDaOC({});
  };

  /**
   * ⚠ TROCAR DE CLIENTE COM A LISTA ABERTA — P94. O `V2Index` NÃO remonta esta tela na troca (sem `key` de cliente): todo `useState` dos
   * filtros sobrevivia, e a fazenda/fornecedor/conta do cliente anterior ia ao banco no novo (Agnaldo × NJ: 45 → 0 lançamentos). Agora a
   * troca volta tudo ao padrão, esquece a busca digitada, aplica a memória DO NOVO cliente (se houver) e pede a conferência — que roda
   * quando as opções dele carregarem.
   */
  const clienteDaTelaRef = useRef(clienteAtual?.id);
  useEffect(() => {
    const cli = clienteAtual?.id;
    if (clienteDaTelaRef.current === cli) return;
    clienteDaTelaRef.current = cli;
    voltarAoPadrao();
    setFazendaId('__all__');   /* a do topo (`fazendaAtual`) entra pelo efeito dela, já a do novo cliente */
    limparBuscasLembradas(PREFIXO_BUSCA);
    setAvisosDoFiltro([]);
    setVindoDaOC({});
    const memoria = cli ? lerFiltros(cli) : null;
    if (memoria) aplicarFiltrosGuardados(memoria, false);
    conferencia.pedir();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clienteAtual?.id]);

  // Determine which fazenda_id to pass to loadLancamentos

  // Liga a limpeza dos campos ao botao Limpar do 2C-4 (declarado acima).

  const queryFazendaId = fazendaId !== '__all__' ? fazendaId : undefined;

  /* ⚠ UMA LEITURA POR RENDER, não uma por linha: `new Date()` dentro do `map` de quatro mil
     linhas seria quatro mil objetos por render, e — pior — a lista poderia virar o dia no meio
     da varredura, com as primeiras linhas comparadas contra ontem e as últimas contra hoje. */
  const hojeISO = hojeLocal();

  const selCls = "h-6 text-[10px]";
  const lblCls = "text-[9px] font-semibold leading-none mb-0.5 block text-[hsl(213_52%_24%)]";

  const isMobile = useIsMobile();
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);

  // Count active advanced filters for badge
  const advancedFilterCount = [
    contaOrigem !== '__all__',
    contaDestino !== '__all__',
    macroFiltro !== '__all__',
    grupoFiltro !== '__all__',
    centroFiltro !== '__all__',
    subcentroFiltro !== '__all__',
    produtoFiltro !== '',
    documentoFiltro !== '',
    fornecedorFiltro !== '__all__',
    atividadeFiltro !== '__all__',
  ].filter(Boolean).length;

  const [modoIntensivo, setModoIntensivo] = useState(false);
  /* FIN-LISTA-CONTA-01 (opção A) — a coluna Conta sempre, menos no Ampliado com C. Origem/C. Destino ligadas (a mesma informação) */
  const comConta = !(modoIntensivo && contasAmpliado);
  const toggleIntensivo = useCallback((val?: boolean) => {
    const next = val !== undefined ? val : !modoIntensivo;
    setModoIntensivo(next);
    onIntensiveToggle?.(next);
  }, [modoIntensivo, onIntensiveToggle]);
  /* TABELA-ALTURA-FIXA-01 — na lista normal o quadro vai do topo dele até o fim da janela, com qualquer número de linhas (no Ampliado
     o `flex-1` da coluna já faz isso) */
  const quadroAteOFim = useAlturaAteOFim({ ativo: !modoIntensivo });

  /* UI-BOTOES-LUGAR-FIXO-01 — O BLOCO DE AÇÕES DO DESKTOP É UMA GRADE FIXA de 2 colunas × 3 linhas, 190px, células iguais:
         Novo ▾  | Exportar
         (vazia) | Ampliar (ou Retornar)
         Voltar  | Limpar
     BOLETO-DDA-API-01 D1c (Gabriel 15/11 07:28): "+ Novo" e "+ Da nota" viraram UM botão "+ Novo ▾" (`NovoMenuLancamentos`: em branco ·
     da nota fiscal · dos boletos); a célula do "Da nota" ficou VAZIA e reservada — nenhum outro botão muda de lugar.
     BOTÃO PONTUAL TEM LUGAR RESERVADO: a célula do Voltar existe SEMPRE; sem `onBack` fica vazia, fora da tabulação. Com
     `onBack` eram TRÊS botões numa linha de 190px (Voltar + Do XML + Ampliar) e o bloco vazava por cima dos filtros Fazenda e
     Documento. A entrada do Voltar não muda posição, tamanho nem linha de nenhum outro botão, e o cabeçalho tem a mesma altura
     com e sem ele. */
  const menuNovo = (className?: string) => (
    <NovoMenuLancamentos className={className} boletosPedemAcao={boletosPedemAcao} notasDaReceita={notasPedemAcao} estadoReceita={estadoReceita}
      onEmBranco={openNew} onDaNota={() => setXmlAberto(true)} onDosBoletos={() => setCaixaAberta(true)} />
  );
  /* ⚠ `actionButtons` (o bloco em linhas) ficou SÓ para o ramo MOBILE, que não foi redesenhado; com a flag ligada ele é o gêmeo. */
  const actionButtons = (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-1">
        {menuNovo()}
        <FinanceiroV2ExportMenu
          carregarConjunto={carregarConjuntoExportacao}
          fornecedores={hook.fornecedores}
          ano={ano}
          fazendaNome={fazOperacionais.find(f => f.id === fazendaId)?.nome}
          totalCount={totalLancamentosFiltrados}
          dimensao={dataPor}
          fazendas={fazendas}
          contas={contasParaExportar}
          safras={hook.safras}
          livroCaixa={comLivro}
          paraOPdf={() => contextoDoPdf()}
        />
      </div>
      <div className="flex items-center gap-1">
        {onBack && (
          <Button size="sm" variant="outline" onClick={onBack} className="h-6 text-[10px] gap-0.5 px-1.5" title="Voltar">
            <ChevronLeft className="h-3 w-3" /> Voltar
          </Button>
        )}
        {/* BOLETO-DDA-API-01 D1c — o "Da nota" (FIN-NFE-XML-01d) mora no menu do "+ Novo ▾" (o mesmo do desktop). */}
        <Button
          size="sm"
          variant={modoIntensivo ? "default" : "outline"}
          onClick={() => toggleIntensivo()}
          className={cn("h-6 text-[10px] gap-0.5 px-1.5", modoIntensivo && "bg-primary text-primary-foreground")}
          title={modoIntensivo ? "Retornar à lista normal" : "Ampliar a lista (mais colunas)"}
        >
          {modoIntensivo ? <Minimize2 className="h-3 w-3" /> : <Maximize2 className="h-3 w-3" />}
          {/* "Ampliar"/"Retornar" — FIN-LISTA-FILTROS-01b. "Intensivo" não dizia o que o
              botão faz; "Ampliar" diz, e o par com "Retornar" fecha o gesto. */}
          {modoIntensivo ? 'Retornar' : 'Ampliar'}
        </Button>
      </div>
    </div>
  );

  /* FIN-MODAL-FAZENDA-TRAVA-01 (Gabriel 21/10/2026) — A LISTA NÃO SE REDESENHA PELO MODAL. Com o NJ em Global a lista desenha
     5.279 linhas, e abrir o Novo lançamento (estado `dialogOpen` aqui no pai) redesenhava todas: 2,85 s numa máquina livre,
     16,8 s na do Gabriel. As linhas moram em `CorpoDaListaMemo`, que só redesenha quando um item da `chaveDaLista` muda — o
     que as linhas LEEM (dado, mapas, filtros de exibição, seleção). Estado do modal NÃO entra na chave. As ações das linhas
     passam por `acoesDaLista`, estável: o clique sempre chama a versão atual (filtros de agora), sem redesenhar. Quem
     acrescentar uma leitura nova às linhas a põe na chave. FIN-V2-LISTA-VIRTUAL-01: o corpo só desenha a FATIA à vista
     (`desenhar(inicio, fim)`), com linha de 19px fixos; totais, contagens e seleção seguem sobre todos os lançamentos. */
  const acoesDaListaRef = useRef({ openEdit, toggleSelect, handleDuplicate, abrirOCFinanceiro, abrirFinanciamentoDaParcela, recarregarVinculos });
  acoesDaListaRef.current = { openEdit, toggleSelect, handleDuplicate, abrirOCFinanceiro, abrirFinanciamentoDaParcela, recarregarVinculos };
  const acoesDaLista = useMemo(() => ({
    openEdit: (l: LancamentoV2) => acoesDaListaRef.current.openEdit(l),
    toggleSelect: (id: string) => acoesDaListaRef.current.toggleSelect(id),
    handleDuplicate: (l: LancamentoV2) => acoesDaListaRef.current.handleDuplicate(l),
    abrirOCFinanceiro: (operacaoId: string, tipo?: string | null) => acoesDaListaRef.current.abrirOCFinanceiro(operacaoId, tipo),
    abrirFinanciamentoDaParcela: (l: LancamentoV2) => acoesDaListaRef.current.abrirFinanciamentoDaParcela(l),
    recarregarVinculos: () => acoesDaListaRef.current.recarregarVinculos(),
  }), []);
  const chaveDaLista: readonly unknown[] = [
    linhasDaGrade, modoIntensivo, contasAmpliado, fornecedoresMap, rotulosDoRecorte, parcelasDosLancamentos, conciliados,
    hojeISO, coberturaExtrato, documentosPorLancamento, selectedIds, lancamentosComOC, contratosDoCliente,
    podeAbrirFinanciamento, onAbrirFinanciamento, podeAbrirOC, nivelClassif, fazendaNameMap, fazendaCodigoMap,
    safraCodigoMap, safraEscopoMap, contaNomeMap, foco, paginaDaLista, comLivro,
  ];
  /* LANC-FILTROS-02a — o Período: o escolhido no seletor, ou o ano × mês de hoje quando é um intervalo só ("2026", "out/2026") */
  const valorDoPeriodo = periodo ?? periodoDosAnosEMeses(anosSelecionados, mesesSelecionados);
  const anosDoPadrao = getDefaults().anosSelecionados;
  const periodoAtivo = periodo
    ? !(anosDoPadrao.length === 1 && periodo.de === `${anosDoPadrao[0]}-01-01` && periodo.ate === `${anosDoPadrao[0]}-12-31`)
    : !(mesesSelecionados.length === 0 && anosSelecionados.length === anosDoPadrao.length && anosSelecionados.every((a, i) => a === anosDoPadrao[i]));
  const anoMaisAntigoDaLista = anos.length > 0 ? Math.min(...anos.map(Number).filter(Number.isFinite)) : null;
  /* PERIODO-MESES-ANOS-01 — o "Todos" do Período = sem de/ate: todos os anos e meses (o "Todos os anos" de sempre; a RPC não muda) */
  const todosOsAnos = {
    ativo: !periodo && anosSelecionados.length === 0 && mesesSelecionados.length === 0,
    aoEscolher: () => { setAnosSelecionados([]); setMesesSelecionados([]); },
  };
  /* FIN-FILTROS-03 (3) — as OPÇÕES de cada filtro múltiplo (o campo e o chip usam as mesmas) */
  const OP_TIPO = [{ value: '1-Entradas', label: 'Entradas' }, { value: '2-Saídas', label: 'Saídas' }, { value: '3-Transferências', label: 'Transferências' }];
  const opFazenda = fazOperacionais.map(f => ({ value: f.id, label: f.nome }));
  const opAtividade = ATIVIDADES.map(a => ({ value: a.valor, label: a.rotulo }));
  const opSafra = [{ value: SEM_SAFRA, label: 'Sem safra' }, ...safrasDoFiltro.map(sf => ({ value: sf.id, label: sf.codigo || sf.nome || '—',
    titulo: [sf.codigo || sf.nome, sf.escopo_negocio ? ATIVIDADES.find(a => a.valor === sf.escopo_negocio)?.rotulo ?? sf.escopo_negocio : null].filter(Boolean).join(' · ') }))];
  const opCultura = [{ value: SEM_CULTURA, label: 'Sem cultura (rateia)' }, ...CULTURAS_LANCAMENTO.map(c => ({ value: c.valor, label: c.label }))];
  const opConta = sortedContas.map(c => ({ value: c.id, label: c.nome_exibicao || c.nome_conta }));
  const opTexto = (xs: readonly string[]) => xs.map(x => ({ value: x, label: x }));
  /** o chip de um filtro múltiplo: um = o nome; vários = "N" com os nomes no title */
  const chipMultiplo = (v: string, opcoes: readonly { value: string; label: string }[]) => {
    const l = listaDoValor(v);
    return l.length > 1 ? { texto: String(l.length), titulo: tituloDoCampoMultiplo(l, opcoes) } : { texto: opcoes.find(o => o.value === l[0])?.label ?? (l[0] ?? '—') };
  };
  const filtrosDaCaixa: FiltroDaCaixa[] = [
    { campo: 'periodo', rotulo: 'Período', texto: valorDoPeriodo ? rotuloDoIntervalo(valorDoPeriodo) : textoDosAnosEMeses(anosSelecionados, mesesSelecionados), ativo: periodoAtivo },
    { campo: 'dataPor', rotulo: 'Data por', texto: ROTULO_DATA_POR[dataPor] ?? dataPor, ativo: dataPor !== 'financeira' },
    { campo: 'tipo', rotulo: 'Tipo', ...chipMultiplo(tipoOperacao, OP_TIPO), ativo: tipoOperacao !== '__all__' },
    { campo: 'status', rotulo: 'Status', texto: statusLabel, ativo: statusSelecionados.length > 0 },
    { campo: 'fazenda', rotulo: 'Fazenda', ...chipMultiplo(fazendaId, opFazenda), ativo: fazendaId !== '__all__' },
    { campo: 'atividade', rotulo: 'Atividade', ...chipMultiplo(atividadeFiltro, opAtividade), ativo: atividadeFiltro !== '__all__' },
    { campo: 'safra', rotulo: 'Safra', ...chipMultiplo(safraFiltro, opSafra), ativo: safraFiltro !== '__all__' },
    { campo: 'cultura', rotulo: 'Cultura', ...chipMultiplo(culturaFiltro, opCultura), ativo: culturaFiltro !== '__all__' },
    { campo: 'contaOrigem', rotulo: 'Conta', ...chipMultiplo(contaOrigem, opConta), ativo: contaOrigem !== '__all__' }, /* LANC-CONTA-COLUNA-01 (D2) */
    { campo: 'contaDestino', rotulo: 'Conta destino', ...chipMultiplo(contaDestino, opConta), ativo: contaDestino !== '__all__' },
    { campo: 'documento', rotulo: 'Documento', texto: documentoFiltro.trim(), ativo: documentoFiltro.trim() !== '' },
    { campo: 'macro', rotulo: 'Macro', ...chipMultiplo(macroFiltro, opTexto(macrosUnicos)), ativo: macroFiltro !== '__all__' },
    { campo: 'grupo', rotulo: 'Grupo', ...chipMultiplo(grupoFiltro, opTexto(gruposUnicos)), ativo: grupoFiltro !== '__all__' },
    { campo: 'centro', rotulo: 'Centro', ...chipMultiplo(centroFiltro, opTexto(centrosUnicos)), ativo: centroFiltro !== '__all__' },
    { campo: 'subcentro', rotulo: 'Subcentro', ...chipMultiplo(subcentroFiltro, opTexto(subcentrosUnicos)), ativo: subcentroFiltro !== '__all__' },
    { campo: 'produto', rotulo: 'Produto', texto: produtoFiltro.trim(), ativo: produtoFiltro.trim() !== '' },
    /* FIN-FILTROS-02: vários = "Fornecedor: 3", os nomes no title do chip */
    { campo: 'fornecedor', rotulo: 'Fornecedor', ativo: fornecedoresEscolhidos.length > 0,
      texto: fornecedoresEscolhidos.length > 1 ? String(fornecedoresEscolhidos.length) : (fornecedoresMap.get(fornecedorUnico) ?? '—'),
      titulo: fornecedoresEscolhidos.length > 1 ? tituloDoCampoMultiplo(fornecedoresEscolhidos, fornecedoresEscolhidos.map(id => ({ value: id, label: fornecedoresMap.get(id) ?? '—' }))) : undefined },
  ];
  const chipsDaCaixa = chipsDosFiltros(filtrosDaCaixa);
  /* FIN-EXPORT-PDF-03 — o PDF do Exportar: o cabeçalho pelos MESMOS chips (o período sempre; os ativos, menos o período, o "Data por" e as
     contas, que têm campo próprio) e as traduções pelos MESMOS mapas das colunas. Lido só no clique (o menu é montado antes destes chips). */
  const contextoDoPdf = (): ContextoDoPdf => {
    const ativos = filtrosDaCaixa.filter(f => f.ativo && f.campo !== 'periodo' && f.campo !== 'dataPor' && f.campo !== 'contaOrigem' && f.campo !== 'contaDestino');
    const contas = filtrosDaCaixa.filter(f => f.ativo && (f.campo === 'contaOrigem' || f.campo === 'contaDestino')).map(f => `${f.rotulo}: ${f.titulo ?? f.texto}`);
    return {
      fornecedor: (id) => fornecedoresMap.get(id || '') ?? '',
      conta: (id) => (id ? contaDaColuna.get(id) ?? null : null),
      codigoDaFazenda: (id) => (id ? fazendaCodigoMap.get(id) ?? '' : ''),
      cliente: clienteAtual?.nome ?? '',
      filtros: ativos.map(f => `${f.rotulo}: ${f.titulo ?? f.texto}`).join(' · '),
      periodo: filtrosDaCaixa.find(f => f.campo === 'periodo')?.texto ?? '',
      contas: contas.length ? contas.join(' · ') : 'todas',
      quem: '',
    };
  };
  /* o ✕ do chip volta AQUELE filtro ao padrão (o mesmo valor do Limpar) */
  const limparFiltroDaCaixa = (campo: string) => {
    switch (campo) {
      case 'periodo': setAnosSelecionados(getDefaults().anosSelecionados); setMesesSelecionados([]); break;
      case 'dataPor': setDataPor('financeira'); break;
      case 'tipo': setTipoOperacao('__all__'); break;
      case 'status': setStatusSelecionados([]); break;
      case 'fazenda': setFazendaId('__all__'); break;
      case 'atividade': setAtividadeFiltro('__all__'); break;
      case 'safra': setSafraFiltro('__all__'); break;
      case 'cultura': setCulturaFiltro('__all__'); break;
      case 'contaOrigem': setContaOrigem('__all__'); break;
      case 'contaDestino': setContaDestino('__all__'); break;
      case 'documento': setDocumentoFiltro(''); break;
      case 'macro': setMacroFiltro('__all__'); setGrupoFiltro('__all__'); setCentroFiltro('__all__'); setSubcentroFiltro('__all__'); break;
      case 'grupo': setGrupoFiltro('__all__'); setCentroFiltro('__all__'); setSubcentroFiltro('__all__'); break;
      case 'centro': setCentroFiltro('__all__'); setSubcentroFiltro('__all__'); break;
      case 'subcentro': setSubcentroFiltro('__all__'); break;
      case 'produto': setProdutoFiltro(''); break;
      case 'fornecedor': setFornecedorFiltro('__all__'); break;
    }
  };
  return (
    /* ⚠ O AFASTAMENTO MORA AQUI, NO RAIZ — FIN-LISTA-VISUAL-03. A seção do /v2 não tem
       padding lateral (`w-full min-w-0 pb-16`), então tudo encostava na borda da tela. Pôr
       `px-3` aqui empurra a barra de filtros, a tabela e o rodapé JUNTOS: os três alinham na
       mesma linha vertical por construção, e nenhum deles precisa conhecer a medida.
       ⚠ E O CARD RECUA COM A BORDA, que era o pedido: antes o padding estava dentro do
       scrollport, então o conteúdo recuava e o traço do card continuava colado.
       ⚠ 8px, E O MESMO DA `BarraSecao` — FIN-LISTA-VISUAL-05 (o VISUAL-04 fixou 12). O que
       não muda é a REGRA: o recuo da lista é o recuo da faixa azul do "Financeiro /
       Lançamentos", senão a página fica com dois recuos parecidos e diferentes, que é pior
       que um recuo errado. O que mudou foi o número dos DOIS, juntos, no mesmo PR.
       ⚠ 8 E NÃO 4: com `px-1` o traço do card fica a um fio da borda da tela e a sombra do
       card não tem onde cair. 8px é o menor recuo em que ainda se vê que é um card.
       FIN-V2-DESEMPENHO-01b: o Ampliado desconta a barra do topo (32px) — com 100vh−8 a página rolava 24px e o rodapé da página
       (agora DENTRO do quadro) ficava abaixo da janela. */
    /* UI-ESPACO-01 (E1, Gabriel 09:37): o recuo vai a 4px (px-1), o MESMO da `BarraSecao` — a regra de um recuo só segue */
    <div className={cn("relative", isMobile ? "px-2" : "px-1", modoIntensivo ? "flex flex-col gap-1 h-[calc(100vh-40px)]" : "space-y-1 pb-20")}>
      {/* UI-MESES-PADRAO-01 (D1; revisão 11:33) — o cabeçalho navy da casa em UMA linha (título + subtítulo curto). Os filtros ficam COMO
          ESTÃO (Gabriel 11:25), no card branco logo abaixo. `-mx-2` encosta a faixa nas bordas. No Ampliado ele não entra (a altura é da tabela). */}
      {!modoIntensivo && (
        isMobile
          ? <CabecalhoDaTela className="-mx-2" titulo="Lançamentos financeiros" subtitulo="Previsto, programado e realizado" />
          /* LANC-FILTROS-02a — no desktop o topo navy é só o título e o "+ Novo" (o menu de hoje) */
          /* VENCIDOS-RESOLVER-01 (Gabriel 12:22) — o "Vencidos ▸" (a mesma lista da CPR e da Conferência), em lugar fixo ao lado do "+ Novo" */
          : <CabecalhoDaTela className="-mx-2.5" titulo="Lançamentos" acoes={<span className="flex items-center gap-1">
              <button type="button" onClick={() => setResolverVencidosAberto(true)} data-testid="lanc-resolver-vencidos"
                title="Resolver vencidos: o sistema propõe a baixa de cada um (extrato, duplicado, cartão, contrato, sem pista)"
                className="h-6 w-[92px] flex-none whitespace-nowrap rounded-md border border-primary-foreground/40 px-2 text-[10.5px] font-medium text-primary-foreground hover:bg-primary-foreground/10">Vencidos ▸</button>
              {menuNovo()}</span>} />
      )}
      {/* FILTERS */}
      {/* ⚠ CANTO RETO NOS DOIS CARDS — FIN-LISTA-VISUAL-05. O raio de 8px comia a largura
          justamente nas pontas, onde moram a primeira e a última coluna, e um card
          arredondado sobre uma tabela de cantos vivos parecia dois desenhos. Se um dia
          voltar o raio, volta nos dois — meio arredondado é a única saída errada. */}
      {isMobile ? (
      <Card data-testid="filtros-da-lista" className="filtros-uma-linha rounded-none bg-white shrink-0" style={{ border: '1px solid #D6DEE8', boxShadow: '0 2px 6px rgba(0,0,0,0.04)' }}>
        {/* Padding interno pequeno: o afastamento da borda da tela é do container raiz. */}
        <CardContent className="p-2 space-y-1">
            <>
              {/* MOBILE: Row 1 — Ano | Mês | Data por | Tipo | Status */}
              <div className="grid grid-cols-5 gap-1 items-end">
                <div>
                  <label className={lblCls}>Ano</label>
                  {/* ⚠ MESMO PADRÃO DO MÊS — Popover + Checkbox, não um Select novo. Os dois
                      respondem a mesma pergunta ("quais?") e um Select multi seria um terceiro
                      idioma de multisseleção na mesma barra. */}
                  <Popover open={anoPopoverOpen} onOpenChange={setAnoPopoverOpen}>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="h-6 w-full justify-between truncate bg-white px-1.5 text-[10px] font-normal border-[#C9D4E2] hover:border-[#AFC2D8]">
                        {anoLabel}
                        <ChevronsUpDown className="h-2.5 w-2.5 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-32 p-1.5" align="start">
                      <div className="mb-0.5 flex justify-between">
                        <button className="text-[9px] text-primary hover:underline" onClick={() => setAnosSelecionados([])}>Todos</button>
                      </div>
                      <div className="grid grid-cols-2 gap-0.5">
                        {anos.map(a => (
                          <label key={a} className="flex cursor-pointer items-center gap-0.5 rounded px-0.5 py-0.5 text-[10px] hover:bg-muted">
                            <Checkbox checked={anosSelecionados.includes(a)} onCheckedChange={() => toggleAno(a)} className="h-2.5 w-2.5" />
                            {a}
                          </label>
                        ))}
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
                <div>
                  <label className={lblCls}>Mês</label>
                  <Popover open={mesPopoverOpen} onOpenChange={setMesPopoverOpen}>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="h-6 text-[10px] justify-between font-normal px-1.5 w-full bg-white border-[#C9D4E2]">
                        {mesLabel}
                        <ChevronsUpDown className="h-2.5 w-2.5 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-44 p-1.5" align="start">
                      <div className="flex justify-between mb-0.5">
                        <button className="text-[9px] text-primary hover:underline" onClick={() => setMesesSelecionados([])}>Todos</button>
                        <button className="text-[9px] text-primary hover:underline" onClick={() => setMesesSelecionados(MESES_LIST.map(m => m.value))}>Marcar todos</button>
                      </div>
                      <div className="grid grid-cols-3 gap-0.5">
                        {MESES_LIST.map(m => (
                          <label key={m.value} className="flex items-center gap-0.5 text-[10px] cursor-pointer hover:bg-muted rounded px-0.5 py-0.5">
                            <Checkbox checked={mesesSelecionados.includes(m.value)} onCheckedChange={() => toggleMes(m.value)} className="h-2.5 w-2.5" />
                            {m.label}
                          </label>
                        ))}
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
                {/* PR-FIN-GRADE-DATAS-03 — Data por (mobile): mesma dimensão temporal soberana do desktop. */}
                <div>
                  <label className={lblCls}>Data por</label>
                  <Select value={dataPor} onValueChange={handleDataPorChange}>
                    <SelectTrigger className={`${selCls} w-full bg-white border-[#C9D4E2]`}><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="financeira">Financeira</SelectItem>
                      <SelectItem value="competencia">Competência</SelectItem>
                      <SelectItem value="vencimento">Vencimento</SelectItem>
                      <SelectItem value="pagamento">Pagamento</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className={lblCls}>Tipo</label>
                  <Select value={tipoOperacao} onValueChange={v => { setTipoOperacao(v); setContaOrigem('__all__'); setContaDestino('__all__'); setMacroLocked(false); }}>
                    <SelectTrigger className={`${selCls} bg-white border-[#C9D4E2]`}><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__all__">Todos</SelectItem>
                      <SelectItem value="1-Entradas">Entradas</SelectItem>
                      <SelectItem value="2-Saídas">Saídas</SelectItem>
                      <SelectItem value="3-Transferências">Transf.</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className={lblCls}>Status</label>
                  {/* PR-FIN-STATUS-UX-03A-1 — Status multisseleção (mesmo padrão do filtro de meses). */}
                  <Popover open={statusPopoverOpen} onOpenChange={setStatusPopoverOpen}>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="h-6 text-[10px] justify-between font-normal px-1.5 w-full bg-white border-[#C9D4E2]">
                        {statusLabel}
                        <ChevronsUpDown className="h-2.5 w-2.5 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-44 p-1.5" align="start">
                      <div className="flex justify-between mb-0.5">
                        <button className="text-[9px] text-primary hover:underline" onClick={() => setStatusSelecionados([])}>Todos</button>
                        <button className="text-[9px] text-primary hover:underline" onClick={() => setStatusSelecionados(STATUS_FINANCEIRO_OPCOES_FILTRO.map(o => o.value))}>Marcar todos</button>
                      </div>
                      <div className="grid grid-cols-1 gap-0.5">
                        {STATUS_FINANCEIRO_OPCOES_FILTRO.map(o => (
                          <label key={o.value} className="flex items-center gap-0.5 text-[10px] cursor-pointer hover:bg-muted rounded px-0.5 py-0.5">
                            <Checkbox checked={statusSelecionados.includes(o.value)} onCheckedChange={() => toggleStatus(o.value)} className="h-2.5 w-2.5" />
                            {o.label}
                          </label>
                        ))}
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
              </div>

              {/* MOBILE: Row 2 — Conta Origem | Conta Destino | Macro */}
              <div className="grid grid-cols-3 gap-1 items-end">
                <div>
                  {/* LANC-CONTA-COLUNA-01 (D2) — a conta DO LANÇAMENTO (a entrada pelo destino; a transferência pelas duas pontas) */}
                  <label className={lblCls}>Conta</label>
                  {/* PR-H2 — ContaBancariaSelect compartilhado. */}
                  <ContaBancariaSelect
                    value={contaOrigem}
                    valorInexistente={inexistente('contaOrigem')}
                    onValueChange={setContaOrigem}
                    contas={sortedContas}
                    placeholder="Todas"
                    showBankDetails="agencia"
                    prependItems={[{ value: '__all__', label: 'Todas' }]}
                    className={`${selCls} bg-white border-[#C9D4E2]`}
                  />
                </div>
                <div>
                  <label className={lblCls}>Conta Destino</label>
                  <ContaBancariaSelect
                    value={contaDestino}
                    valorInexistente={inexistente('contaDestino')}
                    onValueChange={setContaDestino}
                    contas={sortedContas}
                    placeholder="Todas"
                    disabled={isSaida}
                    showBankDetails="agencia"
                    prependItems={[{ value: '__all__', label: 'Todas' }]}
                    className={`${selCls} bg-white border-[#C9D4E2] ${isSaida ? 'opacity-40' : ''}`}
                  />
                </div>
                <div>
                  <label className={lblCls}>Macro</label>
                  <SearchableSelect
                    value={macroFiltro}
                    valorInexistente={inexistente('macroFiltro')}
                    persistKey={CHAVE_BUSCA_MACRO}
                    onValueChange={v => { setMacroFiltro(v); setGrupoFiltro('__all__'); setCentroFiltro('__all__'); setSubcentroFiltro('__all__'); setMacroLocked(false); }}
                    options={macrosUnicos.map(m => ({ value: m, label: m }))}
                    disabled={macroLocked}
                    placeholder="Todos"
                  />
                </div>
              </div>

              {/* MOBILE: Row 3 — Produto | Fornecedor | Documento */}
              <div className="grid grid-cols-3 gap-1 items-end">
                <div>
                  <label className={lblCls}>Produto</label>
                  <Input
                    value={produtoFiltro}
                    onChange={e => setProdutoFiltro(e.target.value)}
                    name="filtro-produto" autoComplete="off"
                    placeholder="Buscar..."
                    className="h-6 !text-[10px] placeholder:!text-[10px] leading-tight px-1.5 bg-white border-[#C9D4E2]"
                    autoCorrect="off" autoCapitalize="none" spellCheck={false}
                  />
                </div>
                <div>
                  {/* FIN-FILTRO-FILIAIS-01: a caixinha na linha do rótulo (a barra não cresce); some sem filial, com o lugar reservado */}
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <label className={`${lblCls} !mb-0`}>Fornecedor</label>
                    <label data-testid="filtro-fornecedor-filiais"
                      className={`flex flex-none items-center gap-0.5 text-[9px] leading-none text-[hsl(213_52%_24%)] cursor-pointer ${filiaisDoEscolhido.length > 1 ? '' : 'invisible'}`}
                      title={filiaisDoEscolhido.length > 1
                        ? `${filiaisDoEscolhido.length} cadastros com a mesma raiz do CNPJ (inativos entram) — desmarque para ver só o escolhido`
                        : undefined}>
                      <Checkbox checked={!soOEscolhido} onCheckedChange={(v) => setSoOEscolhido(v !== true)} className="h-2.5 w-2.5"
                        aria-label="Incluir filiais (mesma raiz)" disabled={filiaisDoEscolhido.length <= 1} />
                      <span className="tabular-nums">+ filiais ({Math.max(filiaisDoEscolhido.length, 2)})</span>
                    </label>
                  </div>
                  <FavorecidoSelect
                    value={fornecedorUnico === '__all__' ? '' : fornecedorUnico}
                    onChange={(id) => setFornecedorFiltro(id || '__all__')}
                    fornecedores={fornecedoresDoFiltro}
                    situacao="todos" nomeInteiro mostrarUso={!!paginaDaLista} mostrarIguais={false} limpavel
                    rotuloDoVazio={fornecedoresEscolhidos.length > 1 ? `${fornecedoresEscolhidos.length} fornecedores` : 'Todos'} placeholder="Todos"
                    linhaDoDocumento={false} size="compact" triggerClassName="h-6 bg-white border-[#C9D4E2] !text-[10px]"
                    valorInexistente={inexistente('fornecedorFiltro')} marcarInativo
                  />
                </div>
                <div>
                  <label className={lblCls}>Documento</label>
                  <Input
                    value={documentoFiltro}
                    onChange={e => setDocumentoFiltro(e.target.value)}
                    name="filtro-documento" autoComplete="off"
                    placeholder={PLACEHOLDER_FILTRO_DOCUMENTO}
                    className="h-6 !text-[10px] placeholder:!text-[10px] leading-tight px-1.5 bg-white border-[#C9D4E2]"
                    autoCorrect="off" autoCapitalize="none" spellCheck={false}
                  />
                </div>
              </div>

              {/* MOBILE: Collapsible advanced filters */}
              <Collapsible open={moreFiltersOpen} onOpenChange={setMoreFiltersOpen}>
                <CollapsibleTrigger asChild>
                  <Button variant="ghost" className="h-5 text-[9px] gap-1 px-1 text-muted-foreground w-full justify-center">
                    <SlidersHorizontal className="h-2.5 w-2.5" />
                    Mais filtros
                    {advancedFilterCount > 0 && (
                      <Badge variant="secondary" className="h-3.5 px-1 text-[8px] ml-0.5">{advancedFilterCount}</Badge>
                    )}
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="space-y-1 pt-1">
                  <div className="grid grid-cols-3 gap-1 items-end">
                    <div>
                      <label className={lblCls}>Grupo</label>
                      <SearchableSelect
                        value={grupoFiltro}
                        valorInexistente={inexistente('grupoFiltro')}
                        persistKey={CHAVE_BUSCA_GRUPO}
                        onValueChange={v => { setGrupoFiltro(v); setCentroFiltro('__all__'); setSubcentroFiltro('__all__'); setMacroLocked(false); }}
                        options={gruposUnicos.map(g => ({ value: g, label: g }))}
                        disabled={macroLocked}
                        placeholder="Todos"
                      />
                    </div>
                    <div>
                      <label className={lblCls}>Centro</label>
                      <SearchableSelect
                        value={centroFiltro}
                        valorInexistente={inexistente('centroFiltro')}
                        persistKey={CHAVE_BUSCA_CENTRO}
                        onValueChange={v => { setCentroFiltro(v); setSubcentroFiltro('__all__'); setMacroLocked(false); }}
                        options={centrosUnicos.map(c => ({ value: c, label: c }))}
                        disabled={macroLocked}
                        placeholder="Todos"
                      />
                    </div>
                    <div>
                      <label className={lblCls}>Subcentro</label>
                      <SearchableSelect
                        value={subcentroFiltro}
                        valorInexistente={inexistente('subcentroFiltro')}
                        persistKey={CHAVE_BUSCA_SUBCENTRO}
                        onValueChange={handleSubcentroChange}
                        options={subcentrosUnicos.map(s => ({ value: s, label: s }))}
                        placeholder="Todos"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1 items-end">
                    <div>
                      <label className={lblCls}>Fazenda</label>
                      <SearchableSelect value={fazendaId} valorInexistente={inexistente('fazendaId')} onValueChange={setFazendaId} options={fazOperacionais.map(f => ({ value: f.id, label: f.nome }))}
                        allValue="__all__" allLabel="Todas" placeholder="Buscar fazenda..." triggerClassName={`${selCls} bg-white border-[#C9D4E2]`} />
                    </div>
                    <div>
                      <label className={lblCls}>Atividade</label>
                      <Select value={atividadeFiltro} onValueChange={setAtividadeFiltro}>
                        <SelectTrigger className={cn(`${selCls} bg-white border-[#C9D4E2]`, inexistente('atividadeFiltro') && CLASSE_DO_INEXISTENTE)}><SelectValue>{inexistente('atividadeFiltro') ? <ValorInexistente onLimpar={() => setAtividadeFiltro('__all__')} /> : undefined}</SelectValue></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__all__">Todas</SelectItem>
                          {/* ⚠ O VALOR É O `escopo_negocio`, o texto é o do card. A comparação
                              em `getAtividade` é sempre pelo valor — rótulo é para ler. */}
                          {ATIVIDADES.map((a) => (
                            <SelectItem key={a.valor} value={a.valor}>{a.rotulo}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className={lblCls}>Safra</label>
                      <Select value={safraFiltro} onValueChange={setSafraFiltro}>
                        <SelectTrigger className={cn(`${selCls} bg-white border-[#C9D4E2]`, inexistente('safraFiltro') && CLASSE_DO_INEXISTENTE)}><SelectValue>{inexistente('safraFiltro') ? <ValorInexistente onLimpar={() => setSafraFiltro('__all__')} /> : undefined}</SelectValue></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__all__">Todas</SelectItem>
                          {/* ⚠ "Sem safra" NÃO é "Todas": é a pergunta oposta, e é a que acha o
                              torto — financiamento e administrativo não têm safra por regra. */}
                          <SelectItem value={SEM_SAFRA}>Sem safra</SelectItem>
                          {safrasDoFiltro.map(sf => (
                            <SelectItem key={sf.id} value={sf.id}>
                              {sf.codigo || sf.nome}
                              {sf.escopo_negocio && (
                                <span className="text-muted-foreground">
                                  {' · '}{ATIVIDADES.find(a => a.valor === sf.escopo_negocio)?.rotulo ?? sf.escopo_negocio}
                                </span>
                              )}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CollapsibleContent>
              </Collapsible>

              {/* MOBILE: Actions + Summary row */}
              <div className="flex items-center justify-between pt-0.5">
                <div className="flex gap-1 items-center">
                  {actionButtons}
                  <Button size="sm" variant="ghost" onClick={handleLimparFiltros} className="h-6 text-[9px] gap-0.5 px-1 text-muted-foreground">
                    <FilterX className="h-3 w-3" />
                  </Button>
                </div>
                <div className="flex gap-1.5 text-[9px] items-center">
                  <span className="text-success font-bold">{formatMoeda(totalEntradas)}</span>
                  <span className="text-destructive font-bold">{formatMoeda(totalSaidas)}</span>
                  {/* ⚠ NO MOBILE A REGRA É A MESMA — FIN-LISTA-TOTAIS-FAIXA-01: o terceiro
                      total não some quando zera. A linha é horizontal aqui desde sempre, então
                      o sumiço não movia a tabela; movia os números ao lado, que é o mesmo
                      defeito em escala menor. */}
                  <span className="font-bold text-sky-700 dark:text-sky-400"
                    title="Transferências entre contas do próprio cliente — fora dos dois totais.">
                    {formatMoeda(totalTransferencias)}
                  </span>
                  <span className="text-muted-foreground">{totalLancamentosFiltrados}</span>
                </div>
              </div>
            </>
        </CardContent>
      </Card>
      ) : (
            /* LANC-FILTROS-02a (Gabriel 25/11, mock lancamentos-filtros-ref/mock-aprovado.html) — a CAIXA DE FILTROS do desktop: branca,
               cantos de 10px, os MESMOS filtros na MESMA ordem de hoje numa grade de 6 colunas (campos de 24px a 10 — FIN-FILTROS-03, a régua do CPR; rótulo 9,5 —
               UI-FONTES-REGUA-01). Campo no padrão em cinza; filtro ativo em azul claro. O cabeçalho: "Filtros" · N ativos · Limpar · a faixa
               reservada dos avisos (P94: chips da OC, frases da conferência, os 2 avisos; recolhida, também os chips dos ativos) · recolher/abrir ·
               Exibir ▾ (Class., Sem caixa, Pagamento — D5) · Colunas (as contas do Ampliado) · Exportar · Ampliar. Período no lugar de Ano/Mês
               (o MESMO `SeletorDePeriodo compacto` do DRE; vai ao banco como `de`/`ate`, lote 118770). */
            <CaixaDeFiltros ativos={chipsDaCaixa.ativos} onLimpar={handleLimparFiltros} recolhida={filtrosRecolhidos} meio={<>
                {/* P94 — O LUGAR DOS AVISOS DO FILTRO, RESERVADO (veio da faixa dos totais): sempre desenhado, com a largura que sobra; o aviso que
                    aparece ou some não move nada. Recolhida, os chips dos filtros ativos (até 3 e "+N") moram no começo dele. */}
                <span data-testid="avisos-do-filtro" data-desloca className="flex h-5 min-w-0 flex-1 items-center"
                  title={[...chipsDaOC.map(ch => ch.texto), ...avisosDoFiltro].join('\n') || undefined}>
                 <span data-desloca-livre className="uma-linha-que-rola flex min-w-0 flex-1 items-center gap-1">
                  {filtrosRecolhidos && chipsDaCaixa.chips.map(ch => (
                    <button key={ch.campo} type="button" data-testid="chip-do-filtro" onClick={() => limparFiltroDaCaixa(ch.campo)}
                      title={`${ch.rotulo}: ${ch.titulo ?? ch.texto} — clique para limpar`}
                      className="inline-flex h-5 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[#9fb3d6] bg-[#eef3fb] px-2 text-[10px] text-[#1a2742]">
                      {ch.rotulo}: {ch.texto} <X className="h-2.5 w-2.5 text-[#5b6577]" />
                    </button>
                  ))}
                  {filtrosRecolhidos && chipsDaCaixa.mais > 0 && <span className="shrink-0 text-[10px] text-[#5b6577]" data-testid="chips-mais">+{chipsDaCaixa.mais}</span>}
                  {podeConsultar && <CorrecaoTransferenciasBanner contas={hook.contasBancarias} onFixed={() => { void listaV2.recarregar(); }} />}
                  {podeConsultar && <SeloRegraFazenda clienteId={clienteAtual?.id} fazendas={fazendas} onCorrigido={() => { void listaV2.recarregar(); }}
                    contasAdm={contasAdministrativas}
                    camada={{ coberta: camadas.coberta('regra'), retorno: camadas.retornoPara('regra'), aoAbrir: () => camadas.abrir('regra'),
                      aoFechar: () => camadas.fechar('regra'), abrirLancamento: (id) => { void abrirLancamentoDaRegra(id); } }} />}
                  {avisosDoFiltro.map((frase, i) => (
                    <span key={frase} data-testid="aviso-do-filtro" className="inline-flex shrink-0 items-center gap-0.5 text-[9.5px] text-amber-800">
                      {frase}
                      <button type="button" aria-label="Fechar o aviso" onClick={() => setAvisosDoFiltro(av => av.filter((_, j) => j !== i))}>
                        <X className="h-2.5 w-2.5" />
                      </button>
                    </span>
                  ))}
                  {chipsDaOC.map(ch => (
                    <button key={ch.campo} type="button" data-testid="chip-vindo-da-oc" onClick={() => tirarChipDaOC(ch.campo)}
                      title="Este filtro veio da Operação Comercial. Clique para voltar ao padrão."
                      className="inline-flex h-4 shrink-0 items-center gap-0.5 rounded border border-amber-400 bg-amber-50 px-1 text-[9.5px] text-amber-900">
                      {ch.texto} <X className="h-2.5 w-2.5" />
                    </button>
                  ))}
                 </span>
                </span>
              </>} acoes={
                <span className="flex flex-none items-center gap-1.5" data-testid="bloco-acoes">
                  <button type="button" data-testid="recolher-filtros" aria-expanded={!filtrosRecolhidos} onClick={() => setFiltrosRecolhidos(v => !v)}
                    className="w-[58px] flex-none text-left text-[10px] text-[#2d5fb8] hover:underline">{filtrosRecolhidos ? '▾ abrir' : '▴ recolher'}</button>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button size="sm" variant="outline" data-testid="btn-exibir" className="h-6 gap-0.5 px-2 text-[10px] font-normal">Exibir <ChevronDown className="h-3 w-3" /></Button>
                    </PopoverTrigger>
                    <PopoverContent align="end" className="w-auto p-2 text-[10px]" data-testid="painel-exibir">
                      <div className="grid grid-cols-[auto_auto] items-center gap-x-2 gap-y-1.5">
                        <span className="text-muted-foreground" title="Classificação: o nível mostrado na coluna">Class.</span>
                        <Segmentado altura={20} valor={nivelClassif} onEscolher={setNivelClassif}
                          opcoes={NIVEIS_CLASSIFICACAO.map(n => ({ valor: n, rotulo: ROTULO_NIVEL[n] }))} />
                        <span className="text-muted-foreground">Sem caixa</span>
                        <Segmentado altura={20} valor={modoSemCaixa} onEscolher={setModoSemCaixa} opcoes={[
                          { valor: 'ocultar', rotulo: 'Ocultar', title: 'Só o que movimenta caixa' },
                          { valor: 'mostrar', rotulo: 'Mostrar', title: mostrarSemCaixa
                            ? `Sem caixa (só DRE): ${paginaDaLista ? formatMoeda(paginaDaLista.semCaixa.total) : '—'} — na seção abaixo da lista`
                            : 'Também o sem caixa (entregas, barter, consumo), na seção abaixo da lista' },
                          { valor: 'so_dre', rotulo: 'Só c/ DRE', title: 'Só os lançamentos sem caixa que compõem o DRE' },
                        ]} />
                        <span className="text-muted-foreground">Pagamento</span>
                        <Segmentado altura={20} valor={valorDoSegmentado(prontoPagarFiltro)} onEscolher={setProntoPagarFiltro} opcoes={[
                          { valor: 'todos', rotulo: 'Todos', title: 'Todos os lançamentos' },
                          { valor: 'prontos', rotulo: <>Prontos <TextoReservado reserva={RESERVA_CONTAGEM_PRONTO} alinhar="direita" texto={paginaDaLista?.prontoPagar ? paginaDaLista.prontoPagar.prontos.toLocaleString('pt-BR') : '—'} /></>,
                            title: 'Saídas a pagar com o que a forma de pagamento precisa (boleto ligado, chave PIX, dados bancários) ou que não precisam de nada' },
                          { valor: 'faltando', rotulo: <>Faltando <TextoReservado reserva={RESERVA_CONTAGEM_PRONTO} alinhar="direita" texto={paginaDaLista?.prontoPagar ? paginaDaLista.prontoPagar.faltando.toLocaleString('pt-BR') : '—'} /></>,
                            title: 'Saídas a pagar em que falta algo: a forma, o boleto, a chave PIX ou os dados bancários' },
                        ]} />
                        {/* PAGAR-O-QUE-FALTA-01 D2/D5: "Falta para pagar" (o filtro é do banco, lote 113900; as contagens do resumo, a NF = "ver") */}
                        <FaltaParaPagarSelect valor={prontoPagarFiltro} onEscolher={setProntoPagarFiltro} resumo={paginaDaLista?.prontoPagar ?? null} />
                        {/* LIVRO CAIXA F1 sobre o LANC-FILTROS-02a (D6): no desktop o seletor "Livro caixa" mora aqui, junto do Pagamento (no mobile segue
                            na faixa de totais) — o MESMO estado, filtro do BANCO; só com produtor rural no cliente */}
                        {comLivro && (<>
                          <span className="text-muted-foreground" title="Livro caixa do produtor rural (a base do LCDPR)">Livro caixa</span>
                          <span className="inline-flex" data-testid="filtro-livro-caixa">
                            <Segmentado altura={20} valor={livroFiltro} onEscolher={setLivroFiltro} opcoes={[
                              { valor: 'todos', rotulo: 'Todos', title: 'Todos os lançamentos' },
                              { valor: 'entra', rotulo: 'Entra', title: 'Os que entram no livro caixa (alguma parte)' },
                              { valor: 'fora', rotulo: 'Fora', title: 'Os que ficam fora do livro caixa (alguma parte)' },
                              { valor: 'pendente', rotulo: 'Pendente', title: 'Os que o contador ainda confirma (alguma parte no "confirmar")' },
                            ]} />
                          </span>
                        </>)}
                      </div>
                    </PopoverContent>
                  </Popover>
                  {/* Colunas: a única escolha de colunas de hoje são as contas de origem/destino do Ampliado (o chip saiu da faixa) */}
                  <Button size="sm" variant="outline" data-testid="chip-contas" aria-pressed={modoIntensivo && contasAmpliado} disabled={!modoIntensivo}
                    onClick={alternarContasAmpliado}
                    title={modoIntensivo ? 'Mostrar ou esconder as colunas C. Origem e C. Destino' : 'As colunas C. Origem e C. Destino: só no Ampliado'}
                    className={cn('h-6 px-2 text-[10px] font-normal', modoIntensivo && contasAmpliado && 'border-primary bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground')}>
                    Colunas
                  </Button>
                  <FinanceiroV2ExportMenu
                    carregarConjunto={carregarConjuntoExportacao}
                    fornecedores={hook.fornecedores}
                    ano={ano}
                    fazendaNome={fazOperacionais.find(f => f.id === fazendaId)?.nome}
                    totalCount={totalLancamentosFiltrados}
                    dimensao={dataPor}
                    fazendas={fazendas}
                    contas={contasParaExportar}
                    safras={hook.safras}
                    livroCaixa={comLivro}
                    paraOPdf={() => contextoDoPdf()}
                  />
                  <Button size="sm" variant={modoIntensivo ? 'default' : 'outline'} onClick={() => toggleIntensivo()}
                    className={cn('h-6 w-[76px] gap-0.5 px-1.5 text-[10px] font-normal', modoIntensivo && 'bg-primary text-primary-foreground')}
                    title={modoIntensivo ? 'Retornar à lista normal' : 'Ampliar a lista (mais colunas)'}>
                    {modoIntensivo ? <Minimize2 className="h-3 w-3" /> : <Maximize2 className="h-3 w-3" />}
                    {modoIntensivo ? 'Retornar' : 'Ampliar'}
                  </Button>
                  {onBack && (
                    <Button size="sm" variant="outline" onClick={onBack} data-testid="btn-voltar" className="h-6 gap-0.5 px-1.5 text-[10px] font-normal" title="Voltar">
                      <ChevronLeft className="h-3 w-3" /> Voltar
                    </Button>
                  )}
                  {/* no Ampliado o cabeçalho navy não entra: o "+ Novo" mora aqui */}
                  {modoIntensivo && menuNovo()}
                </span>
              }>

              {/* a grade (FIN-FILTROS-LAYOUT-01, Gabriel 01/12 09:44): L1 Período (1) · Data por · Atividade · Tipo · Status · Fazenda (FIN-FILTROS-04, Gabriel 05/12 08:04) | L2 Safra ·
                  Cultura · Conta origem · Conta destino · Documento · Produto | L3 Macro · Grupo · Centro · Subcentro · Fornecedor (2, com a linha
                  CNPJ · cidade/UF SEMPRE reservada). Só a POSIÇÃO mudou: os blocos são os mesmos (filtros salvos/URL iguais).
                  `min-w-0` em cada célula: a faixa manda, o texto não empurra o vizinho (FIN-LISTA-LAYOUT-01). */}
              {!filtrosRecolhidos && (
              <div className="mt-1 grid grid-cols-6 items-start gap-x-2 gap-y-1" data-testid="grade-dos-filtros">
                <div className="min-w-0" data-testid="filtro-periodo">
                  <label className={LBL}>Período</label>
                  <SeletorDePeriodo testid="lanc-periodo" compacto valor={valorDoPeriodo} onChange={setPeriodo}
                    rotuloVazio={textoDosAnosEMeses(anosSelecionados, mesesSelecionados)} atividades={AS_DUAS_ATIVIDADES}
                    anoMaisAntigo={anoMaisAntigoDaLista} todos={todosOsAnos}
                    className={cn('w-full', periodoAtivo ? 'border-[#9fb3d6] bg-[#eef3fb]' : 'border-[#1a2742] bg-white', 'text-[10px] text-[#1a2742]')} />
                </div>
                <div className="min-w-0" data-testid="filtro-data-por">
                  {/* FIN-FILTROS-04 (Gabriel 08:04): o "Data por" é do PERÍODO — fica ao lado dele; escolha ÚNICA (o único filtro não múltiplo) */}
                  <label className={LBL}>Data por</label>
                  <Select value={dataPor} onValueChange={handleDataPorChange}>
                    <SelectTrigger className={campoCls(dataPor !== 'financeira')}><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="financeira">Financeira</SelectItem>
                      <SelectItem value="competencia">Competência</SelectItem>
                      <SelectItem value="vencimento">Vencimento</SelectItem>
                      <SelectItem value="pagamento">Pagamento</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="min-w-0">
                  <label className={LBL}>Atividade</label>
                  {/* FIN-FILTROS-03 (3, lote 115700) — ESCOLHA MÚLTIPLA em todo filtro: o SelectMultiplo de Status e Fornecedor */}
                  <SelectMultiplo testid="filtro-atividade" valores={listaDoValor(atividadeFiltro)} plural="atividades"
                    onValoresChange={(v) => setAtividadeFiltro(valorDaLista(v))} opcoes={opAtividade} semBusca
                    valorInexistente={inexistente('atividadeFiltro')}
                    triggerClassName={cn(campoCls(atividadeFiltro !== '__all__'), 'hover:bg-[#e6eaf1]')} />
                </div>
                <div className="min-w-0">
                  <label className={LBL}>Tipo</label>
                  <SelectMultiplo testid="filtro-tipo" valores={listaDoValor(tipoOperacao)} plural="tipos"
                    onValoresChange={(v) => { setTipoOperacao(valorDaLista(v)); setContaOrigem('__all__'); setContaDestino('__all__'); setMacroLocked(false); }} opcoes={OP_TIPO} semBusca
                    triggerClassName={cn(campoCls(tipoOperacao !== '__all__'), 'hover:bg-[#e6eaf1]')} />
                </div>
                <div className="min-w-0">
                  <label className={LBL}>Status</label>
                  {/* FIN-FILTROS-02 (4): o Status no MESMO componente dos outros (campo, ⇅, painel escuro, caixinha + "Marcar todos"); [] = Todos */}
                  <SelectMultiplo testid="filtro-status" valores={statusSelecionados} plural="selecionados"
                    onValoresChange={(v) => setStatusSelecionados(v.filter(isStatusFiltroFinanceiro))}
                    opcoes={STATUS_FINANCEIRO_OPCOES_FILTRO.map(o => ({ value: o.value, label: o.label }))} semBusca
                    triggerClassName={cn(campoCls(statusSelecionados.length > 0), 'hover:bg-[#e6eaf1]')} />
                </div>
                <div className="min-w-0">
                  <label className={LBL}>Fazenda</label>
                  <SelectMultiplo testid="filtro-fazenda" valores={listaDoValor(fazendaId)} plural="fazendas"
                    onValoresChange={(v) => setFazendaId(valorDaLista(v))} opcoes={opFazenda} placeholder="Buscar fazenda…"
                    valorInexistente={inexistente('fazendaId')}
                    triggerClassName={cn(campoCls(fazendaId !== '__all__'), 'hover:bg-[#e6eaf1]')} />
                </div>

                <div className="min-w-0">
                  <label className={LBL}>Safra</label>
                  {/* ⚠ "Sem safra" NÃO é "Todas": é a pergunta oposta, e é a que acha o torto (entra na lista como opção) */}
                  <SelectMultiplo testid="filtro-safra" valores={listaDoValor(safraFiltro)} plural="safras"
                    onValoresChange={(v) => setSafraFiltro(valorDaLista(v))} opcoes={opSafra} placeholder="Buscar safra…"
                    valorInexistente={inexistente('safraFiltro')}
                    triggerClassName={cn(campoCls(safraFiltro !== '__all__'), 'hover:bg-[#e6eaf1]')} />
                </div>
                {/* Cultura: com outra atividade a célula FICA (desabilitada, "—"): a grade não pula ao trocar a atividade */}
                <div className="min-w-0" data-testid="filtro-cultura">
                  <label className={LBL}>Cultura</label>
                  {mostraCultura ? (
                    <SelectMultiplo testid="filtro-cultura" valores={listaDoValor(culturaFiltro)} plural="culturas"
                    onValoresChange={(v) => setCulturaFiltro(valorDaLista(v))} opcoes={opCultura} semBusca
                    valorInexistente={inexistente('culturaFiltro')}
                    triggerClassName={cn(campoCls(culturaFiltro !== '__all__'), 'hover:bg-[#e6eaf1]')} />
                  ) : (
                    <div className={cn(campoCls(false), 'flex items-center text-muted-foreground opacity-60')} title="A cultura é da Agricultura: escolha a atividade Agricultura (ou Todas)">—</div>
                  )}
                </div>
                <div className="min-w-0" title="A conta do lançamento: saída = a de saída, entrada = a de entrada, transferência = qualquer das duas pontas">
                  {/* LANC-CONTA-COLUNA-01 (D2) — "Conta" = a conta DO LANÇAMENTO (saída = a de saída · entrada = a de entrada · transferência pelas
                      DUAS pontas), a mesma regra da coluna; vale também com o tipo Entradas */}
                  <label className={LBL}>Conta</label>
                  <SelectMultiplo testid="filtro-conta-origem" valores={listaDoValor(contaOrigem)} plural="contas"
                    onValoresChange={(v) => setContaOrigem(valorDaLista(v))} opcoes={opConta} todos="Todas" placeholder="Buscar conta…"
                    valorInexistente={inexistente('contaOrigem')}
                    triggerClassName={cn(campoCls(contaOrigem !== '__all__'), 'hover:bg-[#e6eaf1]')} />
                </div>
                <div className="min-w-0">
                  <label className={LBL}>Conta destino</label>
                  <SelectMultiplo testid="filtro-conta-destino" valores={listaDoValor(contaDestino)} plural="contas"
                    onValoresChange={(v) => setContaDestino(valorDaLista(v))} opcoes={opConta} todos="Todas" placeholder="Buscar conta…" disabled={isSaida}
                    valorInexistente={inexistente('contaDestino')}
                    triggerClassName={cn(campoCls(contaDestino !== '__all__'), 'hover:bg-[#e6eaf1]')} />
                </div>
                <div className="min-w-0">
                  <label className={LBL}>Documento</label>
                  <Input value={documentoFiltro} onChange={e => setDocumentoFiltro(e.target.value)} name="filtro-documento" autoComplete="off" placeholder={PLACEHOLDER_FILTRO_DOCUMENTO}
                    className={cn(campoCls(documentoFiltro.trim() !== ''), '!text-[10px] placeholder:!text-[10px] leading-tight', documentoFiltro.trim() === '' && 'bg-white')}
                    autoCorrect="off" autoCapitalize="none" spellCheck={false} />
                </div>

                <div className="min-w-0">
                  <label className={LBL}>Produto</label>
                  <Input value={produtoFiltro} onChange={e => setProdutoFiltro(e.target.value)} name="filtro-produto" autoComplete="off" placeholder="Buscar..."
                    className={cn(campoCls(produtoFiltro.trim() !== ''), '!text-[10px] placeholder:!text-[10px] leading-tight', produtoFiltro.trim() === '' && 'bg-white')}
                    autoCorrect="off" autoCapitalize="none" spellCheck={false} />
                </div>
                <div className="min-w-0">
                  <label className={LBL}>Macro</label>
                  <SelectMultiplo testid="filtro-macro" valores={listaDoValor(macroFiltro)} plural="macros"
                    onValoresChange={(v) => { setMacroFiltro(valorDaLista(v)); setGrupoFiltro('__all__'); setCentroFiltro('__all__'); setSubcentroFiltro('__all__'); setMacroLocked(false); }} opcoes={opTexto(macrosUnicos)} disabled={macroLocked} placeholder="Buscar macro…"
                    valorInexistente={inexistente('macroFiltro')}
                    triggerClassName={cn(campoCls(macroFiltro !== '__all__'), 'hover:bg-[#e6eaf1]')} />
                </div>
                <div className="min-w-0">
                  <label className={LBL}>Grupo</label>
                  <SelectMultiplo testid="filtro-grupo" valores={listaDoValor(grupoFiltro)} plural="grupos"
                    onValoresChange={(v) => { setGrupoFiltro(valorDaLista(v)); setCentroFiltro('__all__'); setSubcentroFiltro('__all__'); setMacroLocked(false); }} opcoes={opTexto(gruposUnicos)} disabled={macroLocked} placeholder="Buscar grupo…"
                    valorInexistente={inexistente('grupoFiltro')}
                    triggerClassName={cn(campoCls(grupoFiltro !== '__all__'), 'hover:bg-[#e6eaf1]')} />
                </div>
                <div className="min-w-0">
                  <label className={LBL}>Centro</label>
                  <SelectMultiplo testid="filtro-centro" valores={listaDoValor(centroFiltro)} plural="centros"
                    onValoresChange={(v) => { setCentroFiltro(valorDaLista(v)); setSubcentroFiltro('__all__'); setMacroLocked(false); }} opcoes={opTexto(centrosUnicos)} disabled={macroLocked} placeholder="Buscar centro…"
                    valorInexistente={inexistente('centroFiltro')}
                    triggerClassName={cn(campoCls(centroFiltro !== '__all__'), 'hover:bg-[#e6eaf1]')} />
                </div>
                <div className="min-w-0">
                  <label className={LBL}>Subcentro</label>
                  <SelectMultiplo testid="filtro-subcentro" valores={listaDoValor(subcentroFiltro)} plural="subcentros"
                    onValoresChange={(v) => handleSubcentroChange(valorDaLista(v))} opcoes={opTexto(subcentrosUnicos)} placeholder="Buscar subcentro…"
                    valorInexistente={inexistente('subcentroFiltro')}
                    triggerClassName={cn(campoCls(subcentroFiltro !== '__all__'), 'hover:bg-[#e6eaf1]')} />
                </div>
                {/* FORN-CAMPO-01 — embaixo do Fornecedor, "CNPJ · Cidade/UF", linha SEMPRE presente (vazia com "Todos"): a grade não pula ao
                    escolher ou limpar o fornecedor. Nome longo: "…" e o inteiro no `title`. */}
                <div className="col-span-2 min-w-0" data-testid="filtro-fornecedor-largo">
                  <label className={LBL}>Fornecedor</label>
                  {/* FIN-FILTROS-02 (adendo 12:58) — ESCOLHA MÚLTIPLA: o campo não cresce ("3 fornecedores", os nomes no title); a linha de
                      baixo é a de sempre (FORN-CAMPO-01: 10px reservados) — "CNPJ · cidade/UF" com um, "N escolhidos" com vários */}
                  <SelectMultiplo testid="filtro-fornecedor" valores={fornecedoresEscolhidos} plural="fornecedores" placeholder="Buscar nome ou CNPJ…"
                    onValoresChange={(v) => setFornecedorFiltro(filtroDaLista(v))} opcoes={opcoesDoFiltroDeFornecedor} casa={buscaDoFornecedor}
                    triggerClassName={cn(campoCls(fornecedoresEscolhidos.length > 0), '!text-[10px]')}
                    valorInexistente={inexistente('fornecedorFiltro')} />
                  <div data-testid="favorecido-documento" className="mt-px flex h-[10px] items-center overflow-hidden text-[8.5px] leading-[10px] text-muted-foreground">
                    <span className="whitespace-nowrap tabular-nums" data-testid="favorecido-linha-texto">
                      {linhaSobOsEscolhidos(fornecedoresEscolhidos, fornecedoresDoFiltro, linhaDoDocumentoDoFornecedor)}
                    </span>
                  </div>
                </div>
              </div>
              )}
            </CaixaDeFiltros>
      )}

      {/**
        * A FAIXA DE TOTAIS — FIN-LISTA-TOTAIS-FAIXA-01.
        *
        * ⚠ ALTURA FIXA E PRESENÇA FIXA, e é o ponto inteiro desta faixa: ela ocupa o mesmo
        * espaço com qualquer filtro, inclusive com zero lançamentos. Antes os totais eram uma
        * coluna empilhada ao lado dos botões, e o terceiro deles só existia quando havia
        * transferência — filtrar algo sem transferência encolhia o bloco e a TABELA SUBIA.
        * ⚠ "Transf." NÃO SOME MAIS, e isto DESFAZ a decisão do PR-V2-TRANSF-DESTINO-01, que
        * argumentava que um "R$ 0,00" permanente ensinaria a ignorar a linha. O argumento é
        * bom e perde para a A23: um número que se lê e se ignora custa menos que uma tela que
        * se move sozinha — e quem procura o total aprende a posição, não o valor.
        * ⚠ FORA DE TODO CONDICIONAL de carregamento, filtro ou resultado: ela é desenhada
        * sempre que a tela está no modo lista. É a única forma de a tabela ter sempre o mesmo
        * ponto de partida vertical.
        */}
      {/* LANC-FILTROS-02a — no desktop o RESUMO em dois blocos (Caixa · A pagar), colunas de largura fixa; os controles e os avisos da faixa
          foram para o cabeçalho da caixa de filtros (D5). O mobile segue com a faixa de antes. */}
      {mode === 'list' && !isMobile && (
        <ResumoDaListaV2 totais={paginaDaLista ? { entradas: totalEntradas, saidas: totalSaidas, transferencias: totalTransferencias } : null}
          pronto={paginaDaLista?.prontoPagar ?? null} bpoAtivo={bpoAtivo} carregando={!paginaDaLista && listaV2.carregando && !listaV2.erro}
          peloExtrato={<button type="button" data-testid="atalho-forma-pelo-extrato" disabled={!clienteAtual?.id} onClick={() => setFormaPeloExtrato(true)}
            title="Falta a forma? Sugerir a forma de pagamento de cada fornecedor pelo extrato conciliado"
            className="h-[13px] shrink-0 rounded border border-[#E08A00] px-1 text-[9.5px] leading-[11px] text-[#9a5b00] hover:bg-amber-50">pelo extrato</button>} />
      )}
      {mode === 'list' && isMobile && (
        /* FIN-V2-DESEMPENHO-01b — a faixa SOBREPUNHA a de baixo: `h-6` fixo com `flex-wrap` — numa janela estreita os controles
           desciam para uma segunda linha DENTRO de 24px e transbordavam por cima do que vinha depois (a barra "Classificação ·
           Sem caixa" coberta pelo cabeçalho azul da tabela). Agora a altura é a do conteúdo (`min-h-6`, sem teto) e cada total
           tem LARGURA RESERVADA (`TextoReservado`, o maior valor possível): se a faixa quebra, quebra pela largura da janela,
           nunca porque um número cresceu — e o que vem embaixo desce junto, sem nada por cima.
           P122 (Gabriel 28/10): UMA linha — os "|" saíram (o espaço entre os totais separa), espaço de 6px, "Class." e a contagem
           reservada para 5 algarismos; cabe com ~1.090px de faixa (janela de ~1.250px para cima). Mais estreito ainda quebra, porque os
           160px do aviso do filtro (P94) ficam: sem eles o aviso de filtro inexistente sumiria. */
        <div className="flex min-h-6 shrink-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 px-1 py-0.5 text-[10px] tabular-nums" data-testid="faixa-totais">
          {/* FIN-V2-SEM-CAIXA-01: no padrao so' dinheiro — Entradas, Saidas, Transf. e a contagem. O total sem caixa so' existe
              com a chave ligada, e e' o mesmo numero do rodape da secao (`totalSemCaixa`). */}
          <span className="font-bold text-success" title={modoSemCaixa === 'so_dre' ? 'Só os lançamentos sem caixa que compõem o DRE.' : 'Só o que movimenta caixa.'}>Entradas: <TextoReservado reserva={RESERVA_TOTAL} texto={paginaDaLista ? formatMoeda(totalEntradas) : '—'} /></span>
          <span className="font-bold text-destructive" title={modoSemCaixa === 'so_dre' ? 'Só os lançamentos sem caixa que compõem o DRE.' : 'Só o que movimenta caixa.'}>Saídas: <TextoReservado reserva={RESERVA_TOTAL} texto={paginaDaLista ? formatMoeda(totalSaidas) : '—'} /></span>
          <span className="font-bold text-sky-700 dark:text-sky-400"
            title="Transferências entre contas do próprio cliente: não são entrada nem saída do caixa, por isso ficam fora dos dois totais.">
            Transf.: <TextoReservado reserva={RESERVA_TOTAL} texto={paginaDaLista ? formatMoeda(totalTransferencias) : '—'} />
          </span>
          {/* FIN-PRONTO-PAGAR-01 — Prontos/Faltando do recorte (as saídas ainda a pagar), ao lado de Entradas/Saídas; "—" = o banco não mandou */}
          <span className="inline-flex shrink-0 items-center gap-1.5 font-semibold" data-testid="totais-pronto"
            title="Saídas ainda a pagar neste recorte: prontas (a forma de pagamento tem o que precisa) e faltando algo. Passe o mouse no ponto de cada linha.">
            <span className="inline-flex items-center gap-1 text-[#1F7A4D]"><span aria-hidden className="inline-block h-2 w-2 rounded-full bg-[#1F7A4D]" />Prontos{' '}
              <TextoReservado reserva={RESERVA_CONTAGEM_PRONTO} alinhar="direita" texto={paginaDaLista?.prontoPagar ? paginaDaLista.prontoPagar.prontos.toLocaleString('pt-BR') : '—'} />
              <TextoReservado reserva={RESERVA_TOTAL} texto={paginaDaLista?.prontoPagar ? formatMoeda(paginaDaLista.prontoPagar.prontosValor) : '—'} /></span>
            <span className="inline-flex items-center gap-1 text-[#9a5b00]"><span aria-hidden className="inline-block h-2 w-2 rounded-full bg-[#E08A00]" />Faltando{' '}
              <TextoReservado reserva={RESERVA_CONTAGEM_PRONTO} alinhar="direita" texto={paginaDaLista?.prontoPagar ? paginaDaLista.prontoPagar.faltando.toLocaleString('pt-BR') : '—'} />
              <TextoReservado reserva={RESERVA_TOTAL} texto={paginaDaLista?.prontoPagar ? formatMoeda(paginaDaLista.prontoPagar.faltandoValor) : '—'} /></span>
            {/* FORN-FORMA-PELO-EXTRATO-01 — o atalho: a forma de cada fornecedor pelo extrato (lugar fixo, sempre desenhado) */}
            <button type="button" data-testid="atalho-forma-pelo-extrato" disabled={!clienteAtual?.id} onClick={() => setFormaPeloExtrato(true)}
              title="Falta a forma? Sugerir a forma de pagamento de cada fornecedor pelo extrato conciliado"
              className="h-4 shrink-0 rounded border border-[#E08A00] px-1 text-[9.5px] font-medium text-[#9a5b00] hover:bg-amber-50">pelo extrato</button>
          </span>
          <span className="text-muted-foreground"><TextoReservado reserva={reservaDeNumero(5)} alinhar="direita" texto={paginaDaLista ? totalLancamentosFiltrados.toLocaleString('pt-BR') : '—'} /> lanç.</span>
          {/* P94 — O LUGAR DOS AVISOS DO FILTRO, RESERVADO: sempre desenhado (vazio sem aviso), com a largura que sobra (`flex-1`), numa
              linha que rola no lugar; mínimo de 160px, para caber ao menos o começo do aviso numa janela estreita — o aviso que
              aparece ou some não move a barra, os totais nem a tabela. Os chips do que veio da OC
              ("Vindo da OC: Data por = Competência ✕") e as frases da conferência ("… não existe neste cliente — removido.") moram aqui. */}
          <span data-testid="avisos-do-filtro" data-desloca className="flex h-5 min-w-40 flex-1 basis-40 items-center"
            title={[...chipsDaOC.map(ch => ch.texto), ...avisosDoFiltro].join('\n') || undefined}>
           <span data-desloca-livre className="uma-linha-que-rola flex min-w-0 flex-1 items-center gap-1">
            {podeConsultar && <CorrecaoTransferenciasBanner contas={hook.contasBancarias} onFixed={() => { void listaV2.recarregar(); }} />}
            {/* FIN-REGRA-VARIAVEL-FAZENDA-01 — o que já está fora da regra fazenda × conta: o mesmo aviso pequeno, o conserto em modal */}
            {podeConsultar && <SeloRegraFazenda clienteId={clienteAtual?.id} fazendas={fazendas} onCorrigido={() => { void listaV2.recarregar(); }}
              contasAdm={contasAdministrativas}
              camada={{ coberta: camadas.coberta('regra'), retorno: camadas.retornoPara('regra'), aoAbrir: () => camadas.abrir('regra'),
                aoFechar: () => camadas.fechar('regra'), abrirLancamento: (id) => { void abrirLancamentoDaRegra(id); } }} />}
            {avisosDoFiltro.map((frase, i) => (
              <span key={frase} data-testid="aviso-do-filtro" className="inline-flex shrink-0 items-center gap-0.5 text-[9.5px] text-amber-800">
                {frase}
                <button type="button" aria-label="Fechar o aviso" onClick={() => setAvisosDoFiltro(av => av.filter((_, j) => j !== i))}>
                  <X className="h-2.5 w-2.5" />
                </button>
              </span>
            ))}
            {chipsDaOC.map(ch => (
              <button key={ch.campo} type="button" data-testid="chip-vindo-da-oc" onClick={() => tirarChipDaOC(ch.campo)}
                title="Este filtro veio da Operação Comercial. Clique para voltar ao padrão."
                className="inline-flex h-4 shrink-0 items-center gap-0.5 rounded border border-amber-400 bg-amber-50 px-1 text-[9.5px] text-amber-900">
                {ch.texto} <X className="h-2.5 w-2.5" />
              </button>
            ))}
           </span>
          </span>
          {/* FIN-V2-COLUNAS-02: o total sem caixa saiu da faixa (com os dois seletores ela não cabe numa linha, medido: 846px dos
              ~919 sem ele, ~1.040 com ele no pior número). Ele é o MESMO número do rodapé da seção sem caixa, e vai no `title`
              do "Mostrar". */}
          {/* FIN-V2-COLUNAS-02 — os controles da lista, na MESMA linha dos totais (altura 20 numa faixa de 24): no Ampliado o chip
              das contas; a Classificação por nível; o "sem caixa" em três posições. Alinhados à direita: o chip que muda de
              largura ("✓") cresce para a esquerda e não move os seletores. */}
          <span className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-x-1.5 gap-y-0.5" data-testid="controles-da-lista">
            {modoIntensivo && (
              <button type="button" data-testid="chip-contas" aria-pressed={contasAmpliado} onClick={alternarContasAmpliado}
                title="Mostrar ou esconder as colunas C. Origem e C. Destino"
                className={`h-5 shrink-0 rounded-md border px-2 text-[10px] font-medium ${contasAmpliado ? 'border-primary bg-primary text-primary-foreground' : 'bg-card text-muted-foreground'}`}>
                {contasAmpliado ? '✓ ' : ''}Contas origem/destino
              </button>
            )}
            {/* FIN-PRONTO-PAGAR-01 — cada par rótulo + seletor é UM bloco: numa janela estreita os blocos descem inteiros (nada sai da faixa) */}
            <span className="inline-flex shrink-0 items-center gap-1.5">
            <span className="text-muted-foreground" title="Classificação: o nível mostrado na coluna">Class.</span>
            <Segmentado altura={20} valor={nivelClassif} onEscolher={setNivelClassif}
              opcoes={NIVEIS_CLASSIFICACAO.map(n => ({ valor: n, rotulo: ROTULO_NIVEL[n] }))} />
            </span>
            <span className="inline-flex shrink-0 items-center gap-1.5">
            <span className="text-muted-foreground">Sem caixa</span>
            <Segmentado altura={20} valor={modoSemCaixa} onEscolher={setModoSemCaixa} opcoes={[
              { valor: 'ocultar', rotulo: 'Ocultar', title: 'Só o que movimenta caixa' },
              { valor: 'mostrar', rotulo: 'Mostrar', title: mostrarSemCaixa
                ? `Sem caixa (só DRE): ${paginaDaLista ? formatMoeda(paginaDaLista.semCaixa.total) : '—'} — na seção abaixo da lista`
                : 'Também o sem caixa (entregas, barter, consumo), na seção abaixo da lista' },
              { valor: 'so_dre', rotulo: 'Só c/ DRE', title: 'Só os lançamentos sem caixa que compõem o DRE' },
            ]} />
            </span>
            {/* FIN-PRONTO-PAGAR-01 — o seletor "Pagamento"; a contagem é a do recorte sem ele (não encolhe ao escolher) */}
            <span className="inline-flex shrink-0 items-center gap-1.5">
            <span className="text-muted-foreground">Pagamento</span>
            <Segmentado altura={20} valor={valorDoSegmentado(prontoPagarFiltro)} onEscolher={setProntoPagarFiltro} opcoes={[
              { valor: 'todos', rotulo: 'Todos', title: 'Todos os lançamentos' },
              { valor: 'prontos', rotulo: <>Prontos <TextoReservado reserva={RESERVA_CONTAGEM_PRONTO} alinhar="direita" texto={paginaDaLista?.prontoPagar ? paginaDaLista.prontoPagar.prontos.toLocaleString('pt-BR') : '—'} /></>,
                title: 'Saídas a pagar com o que a forma de pagamento precisa (boleto ligado, chave PIX, dados bancários) ou que não precisam de nada' },
              { valor: 'faltando', rotulo: <>Faltando <TextoReservado reserva={RESERVA_CONTAGEM_PRONTO} alinhar="direita" texto={paginaDaLista?.prontoPagar ? paginaDaLista.prontoPagar.faltando.toLocaleString('pt-BR') : '—'} /></>,
                title: 'Saídas a pagar em que falta algo: a forma, o boleto, a chave PIX ou os dados bancários' },
            ]} />
            {/* PAGAR-O-QUE-FALTA-01 D2/D5: "Falta para pagar" (o filtro é do banco, lote 113900; as contagens do resumo, a NF = "ver") */}
            <FaltaParaPagarSelect valor={prontoPagarFiltro} onEscolher={setProntoPagarFiltro} resumo={paginaDaLista?.prontoPagar ?? null} />
            </span>
            {/* LIVRO CAIXA F1 — o seletor "Livro caixa" é do BANCO (`livro` da `fn_fin_v2_lista_pagina`): contagem, totais e páginas seguem
                o recorte; troca de cliente volta a "Todos" (P94). Só com produtor rural no cliente. */}
            {comLivro && (
            <span className="inline-flex shrink-0 items-center gap-1.5" data-testid="filtro-livro-caixa">
            <span className="text-muted-foreground" title="Livro caixa do produtor rural (a base do LCDPR)">Livro caixa</span>
            <Segmentado altura={20} valor={livroFiltro} onEscolher={setLivroFiltro} opcoes={[
              { valor: 'todos', rotulo: 'Todos', title: 'Todos os lançamentos' },
              { valor: 'entra', rotulo: 'Entra', title: 'Os que entram no livro caixa (alguma parte)' },
              { valor: 'fora', rotulo: 'Fora', title: 'Os que ficam fora do livro caixa (alguma parte)' },
              { valor: 'pendente', rotulo: 'Pendente', title: 'Os que o contador ainda confirma (alguma parte no "confirmar")' },
            ]} />
            </span>
            )}
          </span>
        </div>
      )}

      {(!queryFazendaId && fazendaId !== '__all__') && (
        <div className="text-center text-muted-foreground py-6 text-[10px]">
          Selecione uma fazenda e um ano para carregar os lançamentos.
        </div>
      )}

      {/* ⚠ ESTADO VAZIO QUE PEDE, EM VEZ DE TRAVAR — FIN-LISTA-PERF-01. Sem filtro limitante a
          consulta leria 30.065 linhas do NJ em 31 idas em série, e a tela ficava presa até o
          fim de uma busca que ninguém pediu. Agora ela não sai, e diz o que falta.
          ⚠ A FRASE NOMEIA QUATRO DOS NOVE CAMINHOS, de propósito: listar os nove viraria um
          parágrafo que ninguém lê. Período, safra, fornecedor e conta são os que o operador
          usa; produto, centro e subcentro também destravam, e quem os usa já sabe. */}
      {mode === 'list' && podeConsultar === false && (
        <div className="rounded-lg border border-dashed py-10 text-center">
          <div className="text-[12px] font-medium text-foreground">{FRASE_SEM_FILTRO}</div>
          <div className="mt-1 text-[10px] text-muted-foreground">
            Sem nenhum recorte, a lista precisaria ler a base inteira — e o que se procura
            quase nunca está nela toda.
          </div>
        </div>
      )}


      {mode === 'rapido' && (fazendaId === '__all__' || fazendaId) && (
        <ModoRapidoGrid
          /* FIN-FAZENDA-PADRAO-01 — em "todas" o lote nasce SEM fazenda, e o seletor do cabecalho a pede; nunca a
             primeira da lista. */
          fazendaId={fazendaId !== '__all__' ? fazendaId : ''}
          fazendas={fazendas}
          contas={hook.contasBancarias}
          classificacoes={hook.classificacoes}
          onSaveBatch={hook.criarLancamentosEmLote}
          onDone={() => { void listaV2.recarregar(); }}
        />
      )}

      {mode === 'list' && podeConsultar && (
        <>
          {/* UI-MESES-PADRAO-01 (11:33): o bloco amarelo das transferências virou o aviso pequeno da faixa dos totais (abre o modal) */}
           {/* ⚠ `rolagem-fina rolagem-sem-tampar` — FIN-LISTA-SCROLLBAR-01. A barra desenhava
                POR CIMA da última linha e da coluna de ações, e clicar no lançamento de baixo
                virava clicar na barra. As duas classes resolvem coisas diferentes: a fina é a
                estética (A24), a "sem tampar" reserva o gutter E faz o conteúdo terminar antes
                da borda — que é o único jeito de escapar da barra em overlay do macOS, que não
                obedece a `scrollbar-gutter`. Ver o bloco no `index.css`.
                ⚠ VALE NOS DOIS MODOS: é o mesmo container no normal e no Ampliado. */}
           {/* ⚠ `bg-card` — FIN-LISTA-VISUAL-IGUAL-FINANCAS-01, e a ausência dele era a causa do
                "as linhas perderam o fundo branco". No Finanças a tabela vive dentro de um
                `<Card>` (`bg-card`), e aqui o container não tinha fundo nenhum: herdava a
                `--background` da página. Medido, os dois repos têm os MESMOS tokens —
                `--background: 220 17% 97%` (cinza) e `--card: 0 0% 100%` (branco) —, então a
                diferença não era de tema, era o card que faltava. */}
           {/* FIN-V2-DESEMPENHO-01b — O QUADRO: a tabela que rola e, DENTRO dele, a barra da página (régua de Recorrências). O
               scrollport continua sendo o mesmo `scrollContainerRef` (a lista virtual mede por ele). */}
           {/* TABELA-ALTURA-FIXA-01 (Gabriel, 22/10): o quadro tem ALTURA FIXA até o fim da tela, independente do número de linhas — com 6, 1
               ou 0 lançamentos o espaço vazio fica DENTRO do quadro e a barra da página não sobe. Antes: `maxHeight: calc(100vh − 264px)`
               no scrollport, e o quadro encolhia com a lista. */}
           <div ref={quadroAteOFim.ref} className={cn("relative flex min-h-0 flex-col overflow-hidden border bg-card", isMobile ? "border-[hsl(var(--border))]" : "rounded-[10px] border-[#c5cdd9]", modoIntensivo && "flex-1")}
             style={modoIntensivo ? undefined : { height: quadroAteOFim.altura ?? 'calc(100vh - 264px)' }} data-testid="quadro-lancamentos">
           {/* UI-ATUALIZANDO-01 fatia 1 — lendo a página: o véu da marca SOBRE a tabela (a barra da página, 23px, fica de fora), camada
               por cima (nada se desloca) e por cima das linhas velhas na troca de página/filtro; o "Carregando…" em texto saiu */}
           <VeuDoCarregando ativo={listaV2.carregando && !listaV2.erro} testid="veu-lancamentos" className="bottom-[23px]" />
           <div ref={scrollContainerRef} className="min-h-0 flex-1 bg-card overflow-auto relative rolagem-fina rolagem-sem-tampar respiro-lista">
              {/*
                Larguras das colunas:
                - Modo normal: Produto (col 4) usa flex (sem width); Doc 100; demais mantidas.
                - Modo intensivo: Produto fixo em 280 (deixa de dominar com truncate);
                  Doc sobe para 110 para caber NF/série completa.
              */}
            <TabelaDaLista larguras={[
                28,
                /* PR-CONC-B-1 — ícone de origem. 22px fixos; as demais larguras ficam
                    intactas e a tabela apenas cresce 22px dentro do container que rola. */
                /* ⚠ PARC-FECHA-02 item 6 (Gabriel, 07/10): a coluna de 14px do CLIPE SAIU DAQUI e foi para entre VALOR e DOC. — o
                    clipe fala do documento e fica ao lado dele. Nada ficou no lugar (nenhuma coluna vazia): as três datas andaram
                    14px para a esquerda e a cadeia congelada passou a 0/28/68/108. A soma do colgroup segue 874. */
                /* PR-FIN-GRADE-DATAS-03 — COMP. | VENC. | PGTO. (3 colunas de data).
                    45→40 cada em FIN-LISTA-VISUAL-06. Foram a 34 no FIN-TABELA-GEOMETRIA-01
                    e VOLTARAM: a fonte de 7px que justificava os 34 foi revertida, e — o que
                    importa mais — os 34 quebraram a CADEIA das colunas congeladas, que
                    continuou em 0/28/42/82/122. Sobravam 12px entre a última data e o
                    Produto: faixa branca parada, e o começo do texto coberto ao rolar
                    ("iuste Manual"). Com 40, a cadeia fecha exata.
                    A data renderiza com
                    `letter-spacing: -0.4px` (regra `.celula-data` do index.css), e "31/12/26"
                    pede ~32px — 40 ainda sobra para o padding de 1px de cada lado. */
                /* FIN-V2-DESEMPENHO-01b: 40→46 cada, para dd/mm/aaaa ("31/12/2026" ~41px a 9px com o -0,4 da `.celula-data`);
                    a cadeia congelada passou a 0/28/74/120 (as três datas) */
                46,
                46,
                46,
                /* Produto 175→150 na lista normal — FIN-LISTA-LAYOUT-01. É a coluna mais
                    larga e a que mais tolera truncar: o texto inteiro está no `title`.
                    ⚠ NO AMPLIADO, 170→140: a célula renderiza a 9px (`.table-financeiro td`
                    vence o `text-[12px]` do JSX), e os nomes típicos — "Encerramento Conta -
                    Manual", "Seguro de Vida Colaboradores", 28 caracteres — pedem ~132px com o
                    padding. 140 mostra os dois inteiros e devolve 30px à grade.
                    ⚠ E ELA NÃO É CONGELADA: Produto é a 6ª coluna, depois das cinco `sticky`
                    (check, origem, Comp., Venc., Pgto.). Mexer nela NÃO desloca nenhum offset —
                    conferido antes de aplicar, porque foi exatamente o oposto disso que
                    quebrou a lista hoje. */
                /* ⚠ A GRADE FOI MEDIDA NA TELA — PR-FIN-V2-STATUS-PGTO-01-fix1. A conta do PR anterior
                    (968px contra ~1.011 úteis) saiu do código e supunha janela de 1280; a do Gabriel
                    tem 1.135px de CSS (`innerWidth`), e o scroller úteis 909 − 20 do `respiro-lista` =
                    889. A tabela rolava 79px e o "…" fixo cobria o status.
                    Produto 150→111 (Ampliado 140→125), Fornecedor 120→100, Macro e Centro 80→66: são
                    as colunas que truncam com o texto inteiro no `title`. Valor, datas e status não
                    cederam. Soma normal 874 (cabe em 889, e em 874 com barra clássica de 15).
                    ⚠ FIN-V2-COLUNAS-OC-01 (as larguras de HOJE): 28·14·40·40·40·OC 16·Produto 136·Fornecedor 100·Macro 56·
                    Centro 56·Faz. 30·Safra 66·Valor 90·Doc. 70·Status 64·ações 28 = 874. */
                /* FIN-V2-COLUNAS-OC-01 — coluna OC: 16px (o ícone de 12 + os 4 da margem dele). Não congelada. */
                /* FIN-V2-COLUNAS-02: a coluna "Vínc." (era "OC") leva TODOS os selos de vínculo lado a lado, 36px (até dois selos de 13). */
                36,
                /* ⚠ FIN-V2-COLUNAS-OC-01 (Gabriel, 05/10): Produto 111→136 (Ampliado 125→150) — recebe o que Status, Faz., Macro e
                    Centro devolveram, menos os 16 da coluna OC. A soma normal segue 874. */
                /* PARC-LIVRES-01 passo 3: Produto 136→130 (Ampliado 150→144) e Macro/Centro 56→49 devolvem 20px à coluna Doc. */
                /* FIN-V2-COLUNAS-02 — larguras novas (normal 906; Ampliado 1.088 com e sem as contas: desligadas, os 184px delas vão para
                    Produto, Fornecedor e Classificação). Produto, Fornecedor e Classificação são as únicas que cortam (inteiro no `title`). */
                /* FIN-V2-DESEMPENHO-01b: no Ampliado 140→128 e 202→190 (com Fornecedor 116→104 e 177→165): as datas em dd/mm/aaaa
                    tomaram 18px e o Valor 6; a soma do Ampliado volta à de antes. Na normal, Produto 128→123, Fornecedor 122→117 e
                    Classificação 124→120: a soma vai a 916, dentro dos 919 medidos na janela do Gabriel (nomes cortam com o `title`) */
                /* FIN-PRONTO-PAGAR-02 (Gabriel 08:27): +6 da Forma (52→40), aqui e no Ampliado. */
                /* LIVRO CAIXA F1 (mock v2): com a coluna LC (22px), Produto −8, Fornecedor −7 e Classificação −7 — a soma não muda */
                /* FIN-LISTA-CONTA-01 (opção A, Gabriel 02/12 10:06): com a coluna Conta (56), Produto −19, Fornecedor −19, Classificação −18 —
                    a soma não muda; valor, datas, Doc., Forma e Status não perdem 1 px */
                /* LANC-CONTA-COLUNA-01 (D1): a Conta 56→100 ("BRAD → BBIF" inteiro na transferência); −15 aqui, −15 no Fornecedor, −14 na Classificação */
                (modoIntensivo ? (contasAmpliado ? 108 : 170) : 103) - (comLivro ? 8 : 0) - (comConta ? 34 : 0),
                /* Fornecedor 140→120 — FIN-LISTA-VISUAL-06; 120→100 no fix1. Trunca com o nome inteiro no `title`. */
                /* ⚠ 100 → 124 — PARC-LIVRES-01 fechamento C (pedido do Gabriel: Fornecedor mais largo). Os 24px saem de Macro (49→33,
                    que já cortava em 5.250 de 5.251 linhas do NJ) e de Centro (49→41). Medido no NJ a 1.126. */
                /* FIN-PRONTO-PAGAR-02 (Gabriel 08:27): +6 da Forma (52→40), aqui e no Ampliado. */
                (modoIntensivo ? (contasAmpliado ? 86 : 147) : 99) - (comLivro ? 7 : 0) - (comConta ? 34 : 0),
                /* Macro e Centro 66→56, a 8,5px (`.celula-classe`, exceção ao piso só nesta lista): cortam com o texto inteiro no
                    `title`, como já cortavam — medido no NJ: 3 das 11 macros cabiam em 66 a 9px, e as mesmas 3 cabem em 56 a 8,5. */
                /* FIN-V2-COLUNAS-02: Macro e Centro viram UMA coluna, a Classificação no nível escolhido. */
                (modoIntensivo ? (contasAmpliado ? 92 : 153) : 96) - (comLivro ? 7 : 0) - (comConta ? 32 : 0),
                /* FIN-V2-HOMOLOG-FIX-01: a coluna OC (58px, do FIN-V2-SEM-CAIXA-01) SAIU — empurrava a tabela para a rolagem
                    horizontal e escondia o "…" (onde mora "Criar OC a partir deste lançamento"). A OC continua a um clique: o
                    icone ao lado do produto abre a operacao na aba Financeiro, e o "…" ganhou "Abrir OC". */
                /* Fazenda 50→44→38: a célula mostra o CÓDIGO (PUR, RET, ADM), nunca o nome —
                    o nome inteiro está no `title`. Chegou a 30 no FIN-TABELA-GEOMETRIA-01 e
                    voltou junto com as datas, no mesmo revert de geometria. */
                /* ⚠ 38→30 — FIN-V2-COLUNAS-OC-01, MEDIDO: o pior código dos 13 do cadastro é "ADM", 21,1px a 9px/500; com o
                    padding de 2px de cada lado (`px-0.5`) sobram 4,9px. O código nunca corta. */
                30,
                /* Safra 56→66 — FIN-LISTA-VISUAL-06, a ÚNICA coluna que CRESCE neste corte.
                    ⚠ NO AMPLIADO NÃO HÁ ESTICAMENTO: a tabela transborda o container, então
                    cada faixa vale exatamente o que está escrito aqui — e "25/26-MAND", o
                    código mais longo do cadastro (medido: 10 caracteres, os demais têm 9),
                    não cabia nos 56 e saía "25/26-M…". Na lista normal a diferença é nenhuma,
                    porque lá as faixas esticam. */
                /* FIN-V2-COLUNAS-02: Safra 66→50, em duas linhas (o período + a atividade embaixo). */
                50,
                /* As duas contas só no Ampliado: 130→105 (VISUAL-06), 78 e de volta a 105 no
                    revert da geometria, agora 92 — e o 92 sai dos NOMES REAIS, medidos no
                    proto, não de estimativa: a célula renderiza a 9px, e dos nomes do NJ os
                    típicos têm 15 a 19 caracteres ("Banco do Brasil", "Sicredi PJ Pecuária"),
                    que pedem ~79 a 97px com o padding. 92 mostra os curtos inteiros e corta os
                    de 19+ por uma letra ou duas, com o nome completo no `title`.
                    ⚠ OS DE 32 CARACTERES SEMPRE TRUNCARAM ("Investimento Sicredi Agricultura"
                    pede ~158px): a coluna responde QUAL conta, e o banco se reconhece nas
                    primeiras palavras. Alargar até caber o maior custaria 60px de grade para
                    um caso que o hover já resolve.
                    ⚠ E ELAS NÃO SÃO CONGELADAS: vêm depois das cinco `sticky`, então a largura
                    não desloca offset nenhum — conferido antes e depois da edição.
                    ⚠ O COMENTÁRIO ANTIGO DIZIA 150 E A LARGURA ERA 130 — o texto ficou para
                    trás de um corte anterior. Agora são 105, e o nome longo ("Cartão Banco do
                    Brasil - Pecuária") passa a truncar mais cedo; o nome inteiro está no
                    `title`, e o que a coluna precisa responder é QUAL conta, não o nome todo. */
                ...(modoIntensivo && contasAmpliado ? [92] : []),
                ...(modoIntensivo && contasAmpliado ? [92] : []),
                /* FIN-V2-COLUNAS-02: Valor 90→88. */
                /* FIN-V2-DESEMPENHO-01b: 88→94 — o maior valor da casa, "-R$ 99.999.999,99", pede 93px (medido pelo gate) */
                94,
                /* LIVRO CAIXA F1 (L1 = (a), Gabriel 25/11) — a coluna "LC", 22px, logo depois do Valor (é a coluna do dinheiro) */
                ...(comLivro ? [22] : []),
                /* PARC-FECHA-02 item 6 — o CLIPE, 14px, entre Valor e Doc. (vale também no Ampliado). Não é congelada. */
                /* DOC-ANEXO-E-IMPORT-01 F2 (mock D1): 14→36, a coluna "Anexo" (o rótulo a 8px e o clipe com o número "3"). Os 22px saem das
                    três que cortam com o `title`: Produto −8, Fornecedor −7, Classificação −7 (normal e Ampliado); a soma não muda. */
                36,
                /* Doc: 55 na normal, 90→60 no Ampliado — FIN-LISTA-VISUAL-06.
                    ⚠ A FONTE NÃO MUDA, e o briefing pedia 10px: a célula JÁ renderiza a 9px,
                    porque `.celula-doc` no index.css tem `font-size: 9px !important` e vence
                    o `text-[10px]` do JSX. Subir para 10 seria AUMENTAR a fonte dentro de uma
                    coluna que está encolhendo 30px — o contrário do pedido. */
                /* ⚠ 55/60 → 70 — PR-FIN-V2-STATUS-PGTO-01: o documento cabe INTEIRO no formato
                    "000.000.000". Medido com a fonte real (mono 8px, a `.celula-doc`): 53px de
                    texto + 8 de padding + 8 de folga = 69. */
                /* ⚠ 70 → 90 — PARC-LIVRES-01 passo 3: a coluna passou a escrever o TIPO antes do número ("NF 000.000.518",
                    "Doc. 21474298649"). Medido no NJ com um Range (mono 8px): NF 67,4px; "Doc." + 11 dígitos 77,1; + 12 dígitos
                    81,9 — os mesmos números que cabiam sem o prefixo em 70 cabem com ele em 90 (82 úteis). 13 dígitos ou mais
                    já cortavam e seguem cortando (dívida FIN-V2-DOC-CORTA-01). */
                /* FIN-V2-COLUNAS-02: Doc. 90→78. */
                78,
                /* FIN-LISTA-CONTA-01 — a coluna Conta (o apelido ≤ 8, "SIC 3114" pede ~44px a 9px/600 + o padding), entre Doc. e Forma */
                ...(comConta ? [100] : []),
                /* FIN-PRONTO-PAGAR-01 PR B (Gabriel 24/11 09:01) — a coluna FORMA (ponto + sigla: Bol · Pix · DA · TED · Créd · Déb · Din · Out · —),
                    52px. A soma NÃO cresce: Produto −18, Fornecedor −17 e a Classificação −17 (as três cortam com o texto inteiro no `title`). */
                /* FIN-PRONTO-PAGAR-02 (Gabriel 08:27: "Forma um pouco menor, o que sobrar para Produto e Fornecedor"): 52→40. O aviso foi para a
                    dica e o minimodal; na linha ficam o ponto (6) + 4 + a sigla mais larga ("Créd", ~20 a 9px) + o `px-1` (8) = 38. Os 12px vão
                    para Produto +6 e Fornecedor +6; a soma não muda. */
                40,
                /* ⚠ 64 → 84 → 77. Com 64 o status saía cortado colado nos pontinhos ("Ag"); o
                    PR-FIN-V2-STATUS-PGTO-01 foi a 84 pela pílula em "Programado", e o fix1 a 77: previsto, programado e agendado viraram
                    TEXTO (sem o padding da pílula), e a caixa ficou só para realizado e conciliado.
                    Medido na tela: o maior com caixa é "Conciliado", 46,2px + 14 da pílula + 8 do `td`
                    = 68,2; o maior sem caixa, "Programado", 53,3 + 8 = 61,3. Com 8 de folga, 77. */
                /* ⚠ 77→64 — FIN-V2-COLUNAS-OC-01, a 8px (`.celula-status`), MEDIDO na tela: o maior é "Conciliado" com o selo,
                    55,1px; "Realizado" com a caixa 51,7; "Programado" (texto) 47,4. Com `px-0.5` a célula tem 60 úteis: folga de
                    4,9px. O status NUNCA corta. Os dois LEGADOS: "Meta (legado)" 54,3 cabe; "Conciliado (legado)" pede 75,7 e CORTA
                    com o rótulo inteiro no `title` (uma linha por registro — antes quebrava em duas). */
                /* FIN-V2-COLUNAS-02: Status 64→60 (o maior, "Conciliado" com o selo, 55,1px em 56 úteis). */
                60,
                /* Ações 36→28: um botão "…" em vez de dois ícones. */
                28,
              ]} cabecalho={<>
                  <ThDaLista recuo="px-1" semTexto fixa="bg-primary sticky left-0 z-30">
                    <Checkbox checked={allSelected} onCheckedChange={toggleSelectAll} className="h-3 w-3 border-primary-foreground data-[state=checked]:bg-primary-foreground data-[state=checked]:text-primary" />
                  </ThDaLista>
                  <ThDaLista recuo="px-0.5" ordenar={() => toggleSort('data')} fixa="sticky left-[28px] z-30 bg-primary">Comp.<SortIndicator field="data" /></ThDaLista>
                  {/* ⚠ A CADEIA DE `sticky left` É A SOMA DAS COLUNAS ANTERIORES, e agora bate —
                      PARC-FECHA-02 item 6: 0 (check 28) → 28 (comp. 40) → 68 (venc. 40) → 108 (pgto. 40). Era
                      0/28/42/82/122 enquanto a coluna de 14px do clipe morava depois do checkbox. Estava 0/28/50/95/140 contra colunas de 28+14+45+45:
                      8px de sobra na primeira data e 5 e 10 nas outras, herdados de um corte
                      anterior que mexeu na largura e não na cadeia.
                      ⚠ ISSO SÓ APARECE NO AMPLIADO, que é o único modo que rola na horizontal:
                      cada folga vira uma fresta por onde passa o conteúdo que está rolando por
                      baixo das colunas congeladas. Na lista normal não há rolagem lateral, e por
                      isso o defeito viveu escondido.
                      ⚠ QUEM MEXER NA LARGURA DE UMA DESTAS CINCO refaz a conta aqui. São quatro
                      números em oito lugares (th + td). */}
                  <ThDaLista recuo="px-0.5" ordenar={() => toggleSort('venc')} fixa="sticky left-[74px] z-30 bg-primary">Venc.<SortIndicator field="venc" /></ThDaLista>
                  <ThDaLista recuo="px-0.5" ordenar={() => toggleSort('pgto')} fixa="sticky left-[120px] z-30 bg-primary">Pgto.<SortIndicator field="pgto" /></ThDaLista>
                  <ThDaLista recuo="px-0" ordenar={() => toggleSort('vinc')} title="Vínculos: O operação comercial · F financiamento · R recorrência · P parcelamento">Vínc.<SortIndicator field="vinc" /></ThDaLista>
                  <ThDaLista recuo="px-1" ordenar={() => toggleSort('produto')}>Produto<SortIndicator field="produto" /></ThDaLista>
                  <ThDaLista recuo="px-1" ordenar={() => toggleSort('fornecedor')}>Fornecedor<SortIndicator field="fornecedor" /></ThDaLista>
                  <ThDaLista recuo="px-1" ordenar={() => toggleSort('centro')} data-testid="th-classificacao">{ROTULO_NIVEL[nivelClassif]}<SortIndicator field="centro" /></ThDaLista>
                  <ThDaLista recuo="px-1" ordenar={() => toggleSort('faz')} title="Fazenda">Faz.<SortIndicator field="faz" /></ThDaLista>
                  <ThDaLista recuo="px-1" ordenar={() => toggleSort('safra')}>Safra<SortIndicator field="safra" /></ThDaLista>
                  {modoIntensivo && contasAmpliado && (
                    <ThDaLista recuo="px-1" ordenar={() => toggleSort('corig')}>C. Origem<SortIndicator field="corig" /></ThDaLista>
                  )}
                  {modoIntensivo && contasAmpliado && (
                    <ThDaLista recuo="px-1" ordenar={() => toggleSort('cdest')}>C. Destino<SortIndicator field="cdest" /></ThDaLista>
                  )}
                  <ThDaLista recuo="px-1" ordenar={() => toggleSort('valor')}>Valor<SortIndicator field="valor" /></ThDaLista>
                  {comLivro && (
                    <ThDaLista recuo="px-0" title="Livro caixa: ✓ entra · ○ fora · ? confirmar com o contador · ± partes em lados diferentes · ◆ tem exceção" data-testid="th-livro-caixa" ordenar={() => toggleSort('lc')}>LC<SortIndicator field="lc" /></ThDaLista>
                  )}
                  {/* PARC-FECHA-02 item 6 — o clipe entre Valor e Doc.; DOC-ANEXO-E-IMPORT-01 F2 (mock D1): a coluna "Anexo", com o separador
                      de grupo antes dela e antes do Status */}
                  <ThDaLista recuo="px-0.5" separador ordenar={() => toggleSort('anexo')} title="Documentos anexados: clique no clipe para abrir">Anexo<SortIndicator field="anexo" /></ThDaLista>
                  <ThDaLista recuo="px-1" ordenar={() => toggleSort('doc')}>Doc.<SortIndicator field="doc" /></ThDaLista>
                  {comConta && <ThDaLista recuo="px-1" title="Conta do lançamento: saída = a de saída · entrada = a de entrada · transferência = origem → destino (o nome inteiro no mouse)" data-testid="th-conta" ordenar={() => toggleSort('conta')}>Conta<SortIndicator field="conta" /></ThDaLista>}
                  <ThDaLista recuo="px-1" title="Forma de pagamento · ponto verde = pronto para pagar, laranja = falta algo (passe o mouse na linha: diz o quê)" ordenar={() => toggleSort('forma')}>Forma<SortIndicator field="forma" /></ThDaLista>
                  <ThDaLista recuo="px-1" separador ordenar={() => toggleSort('status')}>Status<SortIndicator field="status" /></ThDaLista>
                  {/* ⚠ O "…" NÃO É FIXO — decisão soberana do Gabriel, 30/09 (PR-FIN-V2-STATUS-PGTO-01-fix1),
                      e revoga a do FIN-V2-HOMOLOG-FIX-01 ("fixo à direita, nunca some na rolagem"). Fixo, ele
                      ficava POR CIMA do status sempre que a lista rolava. É a última coluna, no fim da linha;
                      se a tabela rolar, ele rola junto. */}
                  <ThDaLista recuo="px-1" aria-label="Ações"></ThDaLista>
              </>} flexiveis={modoIntensivo ? undefined : COLUNAS_FLEXIVEIS_DA_LISTA}>
                {/* FIN-MODAL-FAZENDA-TRAVA-01 — as linhas só se redesenham quando a CHAVE muda (dado, filtro, seleção); abrir o
                    modal ou mexer nele não as toca. As ações entram por referência estável (`acoesDaLista`). */}
                <CorpoDaListaMemo chave={chaveDaLista} total={linhasDaGrade.length} colunas={(modoIntensivo && contasAmpliado ? 17 : 16) + (comLivro ? 1 : 0)}
                  rolagem={scrollContainerRef} desenhar={(inicio, fim) => {
                  const { openEdit, toggleSelect, handleDuplicate, abrirOCFinanceiro, abrirFinanciamentoDaParcela, recarregarVinculos } = acoesDaLista;
                  return (<>
                {linhasDaGrade.length === 0 ? (
                  <tr className="border-b">
                    <td colSpan={(modoIntensivo && contasAmpliado ? 18 : 17) + (comLivro ? 1 : 0)} className="text-center text-muted-foreground py-4 text-[10px]">
                      {paginaDaLista ? 'Nenhum lançamento neste filtro' : (listaV2.erro ?? ' ')}
                    </td>
                  </tr>
                ) : (
                  linhasDaGrade.slice(inicio, fim).map((l, k) => {
                    const fornNome = fornecedoresMap.get(l.favorecido_id || '');
                    const rotuloForn = rotulosDoRecorte.get(l.favorecido_id || '');
                    // PR-OC-FIN-EDIT-FIX-01 — apresentação: título de OC não exibe o fornecedor no Produto.
                    //   Só display (histórico intacto). Remove o sufixo " — <contraparte>" do formato de
                    //   compromisso legado; NÃO mexe no formato por-parcela ("… — Parc. x/y") nem nos novos.
                    const descExibida = (l.origem_lancamento === 'operacao_comercial' && l.descricao
                        && !l.descricao.includes('Parc.') && l.descricao.includes(' — '))
                      ? l.descricao.slice(0, l.descricao.indexOf(' — '))
                      : l.descricao;
                    /* PARC-LIVRES-01 passo 5 — parcela de parcelamento: o "i/N" vem do CONTRATO e fica numa parte que nunca corta;
                       o nome corta antes dele. Sem parcela de contrato a célula é a de sempre. */
                    const np = nomeEParcela(descExibida, parcelasDosLancamentos?.get(l.id));
                    const vinculo = conciliados.get(l.id);
                    /* CONC-SUGESTOES-TABELA-01 — o status da linha (conciliado DERIVADO do vínculo, a pílula) mora em `statusDaLinha` */
                    const temVinculo = !!paginaDaLista?.conciliados.has(l.id);
                    const st = statusDaLinha(l.status_transacao, temVinculo);
                    const { stLabel, stPilula, stEstagio } = st;
                    /* Vencido é fato de duas colunas: venceu no passado E não foi pago. */
                    const vencido = !!l.data_vencimento && !l.data_pagamento && l.data_vencimento < hojeISO;
                    /* A EVIDÊNCIA, sem UUID: o operador confere pelo que
                       reconhece — a data e o histórico do extrato. */
                    const stTitle = vinculo
                      ? `Vinculado a ${vinculo.dataMovimento ? vinculo.dataMovimento.slice(0, 10).split('-').reverse().join('/') : '—'}`
                        + ` · ${vinculo.descricaoMovimento ?? 'movimento sem histórico'}`
                        + ` · aplicado ${formatMoeda(vinculo.valorAplicado)}`
                      : undefined;
                    /* PR-CONC-B-1 — o mesmo `vinculo` que decide a pílula de status decide o
                       ícone; nenhuma consulta a mais por linha. */
                    const icone = iconeOrigemLancamento(l, vinculo, coberturaExtrato);
                    const doc = docDaLinha(lancamentoParaDoc(l), documentosPorLancamento?.get(l.id));
                    const isHistoricoReadOnly = l.origem_lancamento === 'importacao_historica';
                    const isParcelaFinanciamento = l.origem_lancamento === 'parcela_financiamento' || (l as any).origem_tipo === 'financiamento_captacao' || (l.origem_lancamento === 'financiamento' && !!(l as any).financiamento_id);
                    const isImported = !!l.lote_importacao_id;
                    const canEditRow = !isHistoricoReadOnly && !isParcelaFinanciamento;
                    const dividida = valorDividido(l);

                    /* ⚠ A LINHA INTEIRA ABRE O LANÇAMENTO — FIN-LISTA-VISUAL-01. O alvo de
                       clique era um ícone de 20px no fim de uma linha de 21px de altura, e
                       errar a mira custava uma rolagem para reencontrar a linha.
                       ⚠ O CHECKBOX E O MENU PARAM O CLIQUE (`stopPropagation` nas células
                       deles): marcar para excluir em lote e abrir para editar são gestos
                       opostos, e um não pode disparar o outro por vizinhança.
                       ⚠ E A LINHA QUE NÃO PODE SER EDITADA NÃO VIRA BOTÃO: parcela de
                       financiamento e histórico antigo ficam sem cursor e sem `onClick` —
                       um clique que não faz nada ensina a desconfiar do resto da tela. */
                    return (
                      <LinhaDaLista key={l.id} marcada={selectedIds.has(l.id)} abrir={canEditRow ? () => openEdit(l) : undefined} zebra={(inicio + k) % 2 === 1}>
                        {/* ⚠ A FAIXA CINZA COMEÇA NA BORDA — FIN-LISTA-DENSIDADE-01, e isto
                            DESFAZ o `bg-card` que estas duas células ganharam no c9cefcf3.
                            Lá o objetivo era não ter cinza avulso sobre o card branco; aqui o
                            cinza passa a ser uma FAIXA CONTÍNUA, da borda esquerda até o fim
                            das datas — checkbox, ícone de origem e as três datas no mesmo tom.
                            Faixa inteira se lê como bloco; retalho se lê como defeito. */}
                        <CelulaCaixinha marcada={selectedIds.has(l.id)} alternar={() => toggleSelect(l.id)} desabilitada={isParcelaFinanciamento} />
                        {/* ⚠ DATA CINZA POR PADRÃO, VENCIDA EM VERMELHO — e só a data, não a
                            linha: pintar a linha inteira faria o atraso competir com o valor e
                            o status, que são o que se lê primeiro. Vencido = tem vencimento no
                            passado E não tem pagamento; um lançamento pago ontem com
                            vencimento anteontem não está atrasado, está resolvido. */}
                        <CelulaData iso={l.data_competencia} coluna="comp" />
                        {/* PR-FIN-GRADE-DATAS-03 — VENC. e PGTO. em colunas separadas, cada uma a sua coluna real
                            (nunca fundidas, nunca a data financeira derivada). fmtDate(null) já rende o sentinela '-'.
                            VENC. permanece visível mesmo quando há PGTO. */}
                        <CelulaData iso={l.data_vencimento} coluna="venc" vencido={vencido} estimado={l.vencimento_origem === 'estimado'} />
                        <CelulaData iso={l.data_pagamento} coluna="pgto" />
                        {/* FIN-V2-COLUNAS-OC-01 — A MARCA DA OC TEM COLUNA PRÓPRIA, antes do Produto (Gabriel, 05/10: "o ícone vem depois do
                            texto e some quando o texto é longo"). O bloco abaixo é o que estava no fim da célula do Produto, MOVIDO
                            VERBATIM: com acesso, o botão que abre a operação (e para a propagação — a linha não abre); sem acesso, só a
                            marca (ACESSOS-02b). Sem OC, célula vazia. ⚠ NÃO É CONGELADA: vem depois das cinco `sticky` e rola com o
                            Produto; a cadeia congelada (hoje 0/28/68/108) não passa por ela. */}
                        <td className="px-0.5 py-1 align-middle text-left" data-testid="celula-oc">
                          {/* FIN-V2-COLUNAS-02 — TODOS os selos de vínculo (F financiamento · R recorrência · P parcelamento · O OC), do que
                              JÁ existe no dado (`vinculosDaLinha`). O da OC abre a operação (com acesso; sem acesso, só a marca —
                              ACESSOS-02b); F e P abrem o contrato para quem tem a tela; R só tem o nome. */}
                          {(() => {
                            const oc = lancamentosComOC.get(l.id);
                            const parcela = parcelasDosLancamentos?.get(l.id);
                            /* `financiamento_id` vem no `select('*')` mas não está no tipo da linha: lido sem cast. */
                            const fid = Reflect.get(l, 'financiamento_id');
                            const contratoId = typeof fid === 'string' && fid ? fid : null;
                            const vinculos = vinculosDaLinha({
                              financiamentoId: contratoId || (isParcelaFinanciamento ? 'origem' : null),
                              recorrenciaId: l.recorrencia_id,
                              parcelaDeParcelamento: parcela ? `${parcela.numero}/${parcela.total}` : null,
                              oc: oc ? rotuloOrigemOC(oc) : null,
                              contrato: contratoId ? contratosDoCliente?.get(contratoId) ?? null : null,
                            });
                            if (vinculos.length === 0) return null;
                            const abrirContrato = podeAbrirFinanciamento ? onAbrirFinanciamento : undefined;
                            return (
                              <CelulaVinculos vinculos={vinculos} abrir={{
                                O: oc && podeAbrirOC ? () => abrirOCFinanceiro(oc.operacaoId, oc.tipo) : undefined,
                                F: abrirContrato ? () => { void abrirFinanciamentoDaParcela(l); } : undefined,
                                P: abrirContrato && contratoId ? () => abrirContrato(contratoId) : undefined,
                              }} />
                            );
                          })()}
                        </td>
                        <CelulaProduto title={isParcelaFinanciamento ? `Parcela de financiamento (origem automática) — ${np.inteiro || ''}` : (np.inteiro || '')}>
                          {np.parcela ? (
                            <span className="flex min-w-0 items-baseline gap-1" data-testid="nome-com-parcela">
                              <span className="min-w-0 truncate pr-0.5">{np.nome || '-'}</span>
                              <span className="shrink-0 whitespace-nowrap tabular-nums" data-testid="parcela-i-n">{np.parcela}</span>
                            </span>
                          ) : <>{descExibida || '-'}</>}
                          {l.movimentacao_rebanho_id && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Beef className="inline h-3 w-3 text-muted-foreground ml-1 shrink-0 align-middle" />
                              </TooltipTrigger>
                              <TooltipContent>Gerado a partir de lançamento zootécnico</TooltipContent>
                            </Tooltip>
                          )}
                        </CelulaProduto>
                        <CelulaFornecedor title={rotuloForn?.title ?? fornNome ?? ''}>
                          {/* FIN-V2-FORNECEDOR-SEM-SUFIXO-01 (Gabriel, 22/10: "não ficou legal! esconde o nome") — na TABELA, SÓ o nome
                              (uma linha, "…"); o CNPJ inteiro ou "sem CNPJ", a cidade/UF e o "inativo" vão no `title`. O final da filial
                              ("…0007-69", "sem CNPJ") fica no seletor/busca, onde ele separa as filiais (FORN-FILIAL-01). */}
                          {fornNome ? <NomeNaCelula nome={fornNome} /> : (!l.favorecido_id ? '-' : hook.fornecedores.length === 0 ? <span className="text-muted-foreground">…</span> : <span className="text-warning">n/c</span>)}
                        </CelulaFornecedor>
                        {/* FIN-V2-COLUNAS-02 — a Classificação no nível escolhido; o caminho inteiro no `title`. */}
                        {/* FIN-CLASSIF-DIVIDIDA-01c — o lancamento dividido: o selo "1 de 2 contas" (o filtro pega parte) ou "dividido" (sem filtro
                            de conta), sempre a' vista; quem corta e' o texto da classificacao */}
                        {/* LANC-CONTA-COLUNA-01: na linha dividida quem corta é SÓ o texto (o `truncate` de dentro do `ClassificacaoComSelo`); o selo fica
                            inteiro — a célula não corta (o gate lia "Suplementação1 de 2 contas" como um texto só) */}
                        <td className={cn('celula-classe px-1 py-1 align-middle text-[11px] leading-tight text-muted-foreground', dividida ? 'overflow-hidden whitespace-nowrap' : 'truncate')} data-testid="celula-classificacao"
                          title={dividida ? `${caminhoDaClassificacao(l)} · ${textoDoSeloDaDivisao(dividida)}` : caminhoDaClassificacao(l)}>{dividida
                            ? <ClassificacaoComSelo texto={textoDaClassificacao(l, nivelClassif)} dividida={dividida} />
                            : textoDaClassificacao(l, nivelClassif)}</td>
                        <CelulaFaz codigo={fazendaCodigoMap.get(l.fazenda_id)} nome={fazendaNameMap.get(l.fazenda_id)} />
                        {/* ⚠ "—" É AUSÊNCIA, e aqui ela é informação: financiamento de
                            investimento e administrativo NÃO têm safra por regra. Um traço
                            nessas linhas é o esperado; um código é o que se veio caçar. */}
                        {/* ⚠ A CULTURA MORA NA COLUNA DA SAFRA — FIN-AUDITORIA-CULTURA-01, e não
                            numa coluna nova: medida a grade, o Ampliado já soma 1.168px contra
                            1.194 disponíveis em 1440, e uma faixa de 60px o faria rolar de novo
                            (o FIN-LISTA-VISUAL-06 acabou de tirá-lo de lá). Safra e cultura são
                            o mesmo assunto em dois níveis — o ciclo e o que se plantou nele.
                            ⚠ UMA LINHA SÓ — PR-FIN-V2-STATUS-PGTO-01-fix1, e revoga a segunda linha da
                            cultura: ela dobrava a altura das linhas de lavoura ("26/27-Lav" / "Mandioca")
                            numa lista que se lê pela densidade. Safra e cultura vão na MESMA linha e
                            truncam; o texto inteiro fica no `title`. Safra pode truncar; valor, status e
                            data não. */}
                        <td className="px-0.5 py-[1px] align-middle text-[10px] leading-tight text-muted-foreground" data-testid="celula-safra">
                          {/* FIN-V2-COLUNAS-02 — o período + a atividade DA SAFRA; embaixo a fase / cultura do lançamento SÓ quando existe
                              (sem fase não é rateio). A altura da linha da tabela não muda. */}
                          <CelulaSafra safra={safraNaLista({
                            codigo: l.safra_id ? safraCodigoMap.get(l.safra_id) : null,
                            escopo: l.safra_id ? safraEscopoMap.get(l.safra_id) : null,
                            fase: l.fase, cultura: l.cultura,
                          })} />
                        </td>
                        {modoIntensivo && contasAmpliado && (
                          <td className="truncate px-1 py-1 align-middle text-[10px] leading-tight text-muted-foreground"
                            title={l.conta_bancaria_id ? (contaNomeMap.get(l.conta_bancaria_id) || '') : ''}>
                            {l.conta_bancaria_id ? (contaNomeMap.get(l.conta_bancaria_id) || '—') : '—'}
                          </td>
                        )}
                        {modoIntensivo && contasAmpliado && (
                          <td className="truncate px-1 py-1 align-middle text-[10px] leading-tight text-muted-foreground"
                            title={l.conta_destino_id ? (contaNomeMap.get(l.conta_destino_id) || '') : ''}>
                            {l.conta_destino_id ? (contaNomeMap.get(l.conta_destino_id) || '—') : '—'}
                          </td>
                        )}
                        {/* ⚠ O SINAL É O DA CONTA EM FOCO, não o da coluna `sinal` — que só
                            conhece o lado da origem. Ver `sentidoNaConta`.
                            ⚠ E TEXTO E COR VÊM DA MESMA CHAMADA — FIN-LISTA-TRANSF-SINAL-01.
                            Eram duas expressões, cada uma reavaliando `sentidoNaConta`, e
                            entre elas cabia o estado impossível: valor em módulo pintado de
                            vermelho. Uma chamada, uma decisão. */}
                        {/* ⚠ A ÚNICA DIFERENÇA DELIBERADA EM RELAÇÃO AO FINANÇAS: a coluna Valor
                            ganha o MESMO fundo das colunas de data — `bg-background`, medido no
                            `LancamentosTabela.tsx` da referência, que é o cinza
                            `--background: 220 17% 97%` sobre o branco do card. */}
                        <CelulaValor classe={valorDaLinha(l).classe}>
                          {/* FIN-CLASSIF-DIVIDIDA-01c — o filtro pega PARTE do lancamento dividido: a parte (o que entra no total do filtro) e, embaixo,
                              "de R$ <o lancamento>" — sem coluna nova, a linha segue com 19px */}
                          {dividida && dividida.parte != null
                            ? <ValorDaParte textoDaParte={valorDaLinha({ ...l, valor: (Math.sign(Number(l.valor)) || 1) * dividida.parte }).texto} total={dividida.total} />
                            : valorDaLinha(l).texto}
                        </CelulaValor>
                        {/* LIVRO CAIXA F1 — o lado do livro (as partes juntas), o porquê no `title`; o "Mudar…" mora no modal */}
                        {comLivro && <CelulaDoLivro livro={Reflect.get(l, 'livro')} />}
                        {/* O CLIPE (PARC-LIVRES-01 passo 3), entre Valor e Doc. desde o PARC-FECHA-02 item 6: aceso quando há documento —
                            arquivo anexado OU a nota da compra ligada —, com o que tem no `title`. Coluna de 14px, não congelada. */}
                        {/* DOC-ANEXO-E-IMPORT-01 F2 — o clipe ABRE: 1 documento = o arquivo; 2+ = o número e o popover (lidos no clique) */}
                        <td className="border-l border-[#c9d1dc] px-0 py-1 align-middle text-center" data-testid="celula-clipe">
                          {/* FIN-PRONTO-PAGAR-02: o clipe fica âmbar quando falta o DOCUMENTO (o código do banco); sem documento, "Anexar" abre a aba */}
                          <ClipeDaLinha clienteId={clienteAtual?.id ?? null} lancamentoId={l.id}
                            qtd={doc.clipe ? Math.max(1, quantasLinhasDoClipe(documentosPorLancamento?.get(l.id))) : 0} resumo={doc.resumo}
                            falta={faltaDoDocumentoDaLinha(l)} onAnexar={() => { setAbaDoLancamento('documentos'); openEdit(l); }}
                            /* PAGAR-O-QUE-FALTA-01 D3: a linha "Para pagar" do popover, pelo MESMO código da bolinha */
                            codigoPronto={codigoProntoDaLinha(l)} semNfMotivo={semNfDaLinha(l)} onResolver={(aba) => { setAbaDoLancamento(aba); openEdit(l); }} />
                          {duplicatasDaPagina.get(l.id) && (() => {
                            const par = duplicatasDaPagina.get(l.id);
                            return par ? (
                              <button type="button" className="ml-0.5 inline-flex h-[14px] items-center rounded-[3px] bg-[#fff1d6] px-[2px] text-[9px] font-bold leading-none text-[#8a5a00]"
                                title={`Possível duplicata — ${fraseDoPar(par, (id) => contaNomeMap.get(id))}. Clique para ver o par e juntar.`}
                                onClick={(ev) => { ev.stopPropagation(); setJuntandoDaLista({ linha: l, par }); }} data-testid="duplicata-2x">2×</button>
                            ) : null;
                          })()}
                        </td>
                        {/* Doc. à direita: é número, e número se lê alinhado pela unidade. */}
                        <CelulaDoc rotulo={doc.rotulo} titulo={doc.titulo} />
                        {/* FIN-LISTA-CONTA-01 — a conta pelo APELIDO (≤ 8; sem cadastro, a sigla automática), o nome inteiro no `title` */}
                        {comConta && (() => {
                          /* LANC-CONTA-COLUNA-01 (D1) — a conta DO LANÇAMENTO (`textoDaConta`): saída = a de saída · entrada = a de ENTRADA (lia só
                             a de saída: a entrada saía "—") · transferência = "origem → destino" (azul); os nomes inteiros no title */
                          const c = textoDaConta(l, contaDaColuna);
                          return (
                            <td className={cn('whitespace-nowrap px-1 py-1 align-middle text-[9px] font-semibold tabular-nums',
                              c.transferencia ? 'text-sky-700' : 'text-foreground/80')} title={c.titulo} data-testid="celula-conta">{c.texto}</td>
                          );
                        })()}
                        {/* FIN-PRONTO-PAGAR-01 PR B — a coluna Forma: o ponto do pronto para pagar + a sigla; o clique abre na aba Pagamento */}
                        <td className="px-1 py-1 align-middle text-[10px] leading-tight whitespace-nowrap" data-testid="celula-forma">
                          <PontoProntoPagar codigo={codigoProntoDaLinha(l)} cor={corProntoDaLinha(l)} forma={formaEfetivaDaLinha(l) ?? l.forma_pagamento ?? null}
                            vencimento={l.data_vencimento ?? null} status={l.status_transacao ?? null} semNfMotivo={semNfDaLinha(l)}
                            clienteId={clienteAtual?.id ?? null} lancamentoId={l.id} descricao={l.descricao ?? ''}
                            onAbrir={(aba) => { setAbaDoLancamento(aba); openEdit(l); }} />
                        </td>
                        {/* `truncate` também aqui: a tabela é `tableLayout: fixed`, então a
                            faixa não cede — sem truncar, "Realizado" transbordaria a célula em
                            vez de a alargar. É o mesmo raciocínio do `min-w-0` da barra, do
                            outro lado da mesma regra. */}
                        {/* ⚠ CAIXA SÓ EM REALIZADO E CONCILIADO — PR-FIN-V2-STATUS-PGTO-01-fix1 (Gabriel,
                            30/09). Previsto, programado e agendado são TEXTO colorido; realizado ganha a
                            caixa verde clara e o conciliado o selo oval. Revoga SÓ PARA ESSES DOIS o
                            FIN-LISTA-VISUAL-01 ("a caixa em toda linha compete com o valor"). Forma e cor
                            vêm de `statusFinanceiro.ts`, a mesma da conta corrente da OC.
                            ⚠ 8px E UMA LINHA — FIN-V2-COLUNAS-OC-01: o tamanho vem da classe da tabela (`.celula-status`, index.css),
                            não do dono (outras telas seguem com o delas). Os estágios e as duas pílulas cabem inteiros na coluna
                            medida; só o legado "Conciliado (legado)" não cabe e CORTA (`truncate`), com o rótulo no `title`. */}
                        {/* PARC-LIVRES-01 passo 3 — A ORIGEM (cru do banco, substituído, enriquecido, manual, sem par) saiu da coluna e veio
                            para CÁ: o `title` do Status a diz por extenso, e o clique no Status abre o mesmo minimodal do vínculo que o
                            marcador abria. Sem origem a marcar, o Status é o de sempre. */}
                        <CelulaStatus separador title={[stTitle ?? (stPilula || stEstagio ? null : stLabel), icone ? `origem: ${icone.significado}` : null].filter(Boolean).join(' · ') || undefined}
                            onClick={icone ? (e) => e.stopPropagation() : undefined}>
                          {(() => {
                            const rotulo = <RotuloDoStatus st={st} />;
                            if (!icone) return rotulo;
                            return (
                              <MinimodalOrigemLancamento
                                lancamento={l}
                                icone={icone}
                                nomeFavorecido={(id) => fornecedoresMap.get(id || '')}
                                onAbrirLancamento={() => openEdit(l)}
                                onVinculoDesfeito={recarregarVinculos}
                              >
                                <button type="button" className="block w-full cursor-pointer" aria-label={`${stLabel} · origem: ${icone.significado}`}>{rotulo}</button>
                              </MinimodalOrigemLancamento>
                            );
                          })()}
                        </CelulaStatus>
                        {/* ⚠ UM BOTÃO "…" NO LUGAR DE DOIS ÍCONES — FIN-LISTA-LAYOUT-01. Dois
                            botões de 20px numa coluna de 36 disputavam espaço com a tabela
                            inteira, e o que eles faziam só se descobria no `title`. O menu diz
                            o nome de cada ação e devolve 8px à largura.
                            ⚠ TRÊS OPÇÕES, NÃO DUAS: parcela de financiamento troca "Editar" por
                            "Ver contrato" — ela não se edita aqui, edita-se no contrato. E
                            "Duplicar" continua desabilitado nela, com o motivo escrito no item,
                            que é a regra da casa para botão cinza. */}
                        <td className="!py-0 px-0 align-middle" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-center">
                            {/* FIN-MODAL-FAZENDA-TRAVA-01 — o menu do Radix só monta na linha aberta (`MenuDaLinhaSobDemanda`): montado nas 5.279
                                linhas, cada um registrava um ouvinte de tecla no documento e cada tecla do modal rodava todos. */}
                            <MenuDaLinhaSobDemanda itens={() => (<>
                                {isParcelaFinanciamento ? (
                                  /* ACESSOS-02b — "Ver contrato" leva a Financiamentos: so' para quem acessa a tela. */
                                  podeAbrirFinanciamento ? (
                                  <DropdownMenuItem data-testid="menu-ver-contrato"
                                    onClick={() => abrirFinanciamentoDaParcela(l)}>
                                    <ExternalLink className="mr-1.5 h-3 w-3" /> Ver contrato
                                  </DropdownMenuItem>
                                  ) : null
                                ) : (
                                  <DropdownMenuItem disabled={!canEditRow}
                                    title={isHistoricoReadOnly ? 'Histórico antigo: somente leitura' : undefined}
                                    onClick={() => openEdit(l)}>
                                    <Pencil className="mr-1.5 h-3 w-3" /> Editar
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem disabled={isParcelaFinanciamento}
                                  title={isParcelaFinanciamento ? 'Parcela de financiamento — não duplicável' : undefined}
                                  onClick={() => handleDuplicate(l)}>
                                  <Copy className="mr-1.5 h-3 w-3" /> Duplicar
                                </DropdownMenuItem>
                                {/* CONC-IDA-VOLTA-01 · A — a Conferência da conta/mês do lançamento, por cima, no dia dele */}
                                <DropdownMenuItem data-testid="menu-conciliar" disabled={!!motivoSemConciliar(l)}
                                  title={motivoSemConciliar(l) ?? 'Abrir o extrato desta conta e mês por cima da lista'}
                                  onClick={() => setConciliarDe(l.id)}>
                                  <ArrowLeftRight className="mr-1.5 h-3 w-3" /> Conciliar…
                                </DropdownMenuItem>
                                {/* FIN-V2-HOMOLOG-FIX-01: "Abrir OC" quando a linha tiver OC (a coluna OC saiu) — mesma porta do icone. */}
                                {podeAbrirOC && lancamentosComOC.get(l.id) && (
                                  <DropdownMenuItem data-testid="menu-abrir-oc"
                                    onClick={() => { const oc = lancamentosComOC.get(l.id); if (oc) abrirOCFinanceiro(oc.operacaoId, oc.tipo); }}>
                                    <ExternalLink className="mr-1.5 h-3 w-3" /> Abrir OC
                                  </DropdownMenuItem>
                                )}
                                {/* OC-CRIAR-DO-LEGADO-01 — so' onde o banco aceitaria o recebimento (1110-1140, sem OC, vivo, fora do modal antigo).
                                    OC-CRIAR-DO-LEGADO-COMPRA-01: e o pagamento de compra de gado (saida nas duas contas de compra). */}
                                {podeAbrirOC && podeCriarOCDoLegado(l, !!lancamentosComOC.get(l.id)) && (
                                  <DropdownMenuItem onClick={() => setCriarOCDe(l.id)}>
                                    <FilePlus2 className="mr-1.5 h-3 w-3" /> Criar OC a partir deste lançamento
                                  </DropdownMenuItem>
                                )}
                                {/* RATEIO-HIGINO-01 — a transferência para uma conta comum: conferir a relação contra os itens de lá */}
                                {l.tipo_operacao === '3-Transferências' && !!l.conta_destino_id && (
                                  <DropdownMenuItem data-testid="menu-conferir-rateio" onClick={() => setConferirRateioDe(l)}>
                                    <ListChecks className="mr-1.5 h-3 w-3" /> Conferir rateio
                                  </DropdownMenuItem>
                                )}
                            </>)} />
                          </div>
                        </td>
                      </LinhaDaLista>
                    );
                  })
                )}
                  </>);
                }} />
            </TabelaDaLista>
          </div>
            {/* a barra da página: intervalo, "por página" e Anterior/Próxima, com lugar reservado (nada se desloca) */}
            <div className={cn(RODAPE_REGUA, 'flex h-[23px] items-center gap-1.5 whitespace-nowrap px-1.5')} data-testid="rodape-lancamentos">
              <TextoReservado testid="intervalo-lancamentos" reserva={reservasDoRodape.intervalo}
                texto={paginaDaLista ? intervaloDaPaginaV2(totalLancamentosFiltrados, paginaV2, porPagina) : (listaV2.erro ? '—' : '…')} />
              <span className="flex flex-none items-center gap-1" title="Lançamentos por página">Por pág.
                <Segmentado<PorPaginaV2Texto> valor={textoDoPorPaginaV2(porPagina)} onEscolher={(v) => escolherPorPagina(porPaginaV2DoTexto(v))} altura={20} fonte={10} className="bg-card"
                  opcoes={POR_PAGINA_V2.map((v) => ({ valor: textoDoPorPaginaV2(v), rotulo: String(v) }))} />
              </span>
              <span className="min-w-0 flex-1 truncate text-primary-foreground/80" title={listaV2.erro ?? undefined} data-testid="estado-lancamentos">
                {listaV2.erro ?? (listaV2.carregando ? <CarregandoMini fundo="escuro" testid="estado-lancamentos-carregando" /> : '')}
              </span>
              {/* LANC-FILTROS-02a — o total do recorte no rodapé (o Resultado do Caixa: Entradas − Saídas do banco), lugar reservado. Abaixo de
                 900px ele sai (a paginação não cabe com ele; o Resultado segue no resumo de cima e, no mobile, na faixa de totais) — gate 750/814 */}
              <span className="flex flex-none items-center gap-1 max-[900px]:hidden" data-testid="total-do-rodape" title="Resultado do recorte: Entradas − Saídas (as transferências ficam fora)">Total
                <b className="tabular-nums"><TextoReservado reserva={`−${RESERVA_TOTAL}`} alinhar="direita"
                  texto={paginaDaLista ? moedaComSinal(totalEntradas - Math.abs(totalSaidas)) : '—'} /></b>
              </span>
              <div className="flex flex-none items-center gap-1">
                <button type="button" data-testid="pagina-anterior" className="h-[18px] rounded px-1.5 hover:bg-white/10 disabled:opacity-40 disabled:hover:bg-transparent"
                  disabled={paginaV2 <= 0 || listaV2.carregando} onClick={() => setPaginaV2(p => Math.max(0, p - 1))} title="Página anterior" aria-label="Página anterior">←<span className="max-[820px]:hidden"> Anterior</span></button>
                <TextoReservado testid="pagina-lancamentos" alinhar="direita" reserva={reservasDoRodape.pagina}
                  texto={`Página ${(paginaV2 + 1).toLocaleString('pt-BR')} de ${totalDePaginas.toLocaleString('pt-BR')}`} />
                <button type="button" data-testid="pagina-proxima" className="h-[18px] rounded px-1.5 hover:bg-white/10 disabled:opacity-40 disabled:hover:bg-transparent"
                  disabled={paginaV2 >= totalDePaginas - 1 || listaV2.carregando} onClick={() => setPaginaV2(p => Math.min(totalDePaginas - 1, p + 1))} title="Próxima página" aria-label="Próxima página"><span className="max-[820px]:hidden">Próxima </span>→</button>
              </div>
            </div>
           </div>

          {mostrarSemCaixa && (
            <SecaoSemCaixa linhas={linhasSemCaixa} carregando={semCaixaServidor.carregando}
              erro={semCaixaServidor.erro}
              ocDe={id => lancamentosComOC.get(id)} onAbrirOC={podeAbrirOC ? abrirOCFinanceiro : undefined} />
          )}

          {/* Bulk action bar */}
          {someSelected && (
            <div className="flex flex-wrap items-center gap-2 px-2 py-1.5 bg-muted border border-border rounded-lg" data-testid="barra-lote">
              <span className="text-[11px] font-semibold" data-testid="lote-contagem">{selectedIds.size} selecionado{selectedIds.size !== 1 ? 's' : ''}{todosDoFiltro ? ' · todos do filtro' : ''}</span>
              {allSelected && !todosDoFiltro && totalLancamentosFiltrados > linhasDaGrade.length && (
                <Button size="sm" variant="ghost" className="h-6 text-[10px] px-2 underline underline-offset-2" disabled={marcandoTodos}
                  onClick={() => { void marcarTodosDoFiltro(); }} data-testid="lote-marcar-todos-filtro">
                  {marcandoTodos ? 'Marcando…' : `Marcar todos os ${totalLancamentosFiltrados.toLocaleString('pt-BR')} do filtro`}
                </Button>
              )}
              <Button
                size="sm"
                variant="default"
                className="h-6 text-[10px] gap-1 px-2"
                disabled={realizarInfo.elegiveis.length === 0 || todosDoFiltro}
                title={todosDoFiltro ? 'Com "todos do filtro" marcado, só o Trocar fornecedor vale (as outras ações são da página).' : undefined}
                onClick={() => { setDataPagamentoModo('vencimento'); setDataPagamentoUnica(''); setConfirmRealizarOpen(true); }}
              >
                <CheckCircle2 className="h-3 w-3" /> Marcar realizado{realizarInfo.elegiveis.length > 0 ? ` (${realizarInfo.elegiveis.length})` : ''}
              </Button>
              <Button size="sm" variant="destructive" className="h-6 text-[10px] gap-1 px-2" disabled={todosDoFiltro}
                title={todosDoFiltro ? 'Com "todos do filtro" marcado, só o Trocar fornecedor vale (as outras ações são da página).' : undefined}
                onClick={() => setPreviaExcluir(true)} data-testid="lote-excluir">
                <Trash2 className="h-3 w-3" /> Excluir selecionados
              </Button>
              {/* LANC-ACOES-MASSA-01 fatia 1 — o "…" virou o menu "Ações ▾" do mock v2 (grupos; o que não está nesta fatia, desligado com o porquê).
                  FORN-TROCAR-LOTE-01: Trocar fornecedor segue valendo com "todos do filtro"; as outras são da página. */}
              <MenuAcoesEmMassa
                desligarTodas={(k) => (todosDoFiltro && k !== 'fornecedor' ? 'Com "todos do filtro" marcado, só o Trocar fornecedor vale (as outras ações são da página).' : null)}
                onAcao={(k) => { if (k === 'fornecedor') setTrocarAberto(true); else if (k === 'excluir') setPreviaExcluir(true); }} />
              <Button size="sm" variant="ghost" className="h-6 text-[10px] gap-1 px-2" onClick={() => setSelectedIds(new Set())}>
                <X className="h-3 w-3" /> Cancelar seleção
              </Button>
              {realizarInfo.mensagem && (
                <span className="text-[10px] text-muted-foreground">{realizarInfo.mensagem}</span>
              )}
            </div>
          )}

          {/* FIN-V2-DESEMPENHO-01b: a contagem ("N lançamentos encontrados") virou o intervalo na barra da página, dentro do quadro. */}
        </>
      )}

      {previaRealizar && clienteAtual?.id && (
        <PreviaDoLoteDialog titulo="Marcar realizado · prévia" rotuloDoBotao="Marcar realizado" testId="previa-realizar"
          selecionados={selectedLancamentos} executar={(simular) => realizarNoBanco(previaRealizar, simular)}
          onFeito={(r) => { setPreviaRealizar(null); aposOLote(r.mudam.length, 'marcado como realizado', 'marcados como realizado'); }}
          onClose={() => setPreviaRealizar(null)} />
      )}
      {previaExcluir && clienteAtual?.id && (
        <PreviaDoLoteDialog titulo="Excluir · prévia" rotuloDoBotao="Excluir" destrutivo pedeMotivo testId="previa-excluir"
          selecionados={selectedLancamentos} executar={(simular, motivo, entendi) => cancelarNoBanco(selectedLancamentos.map((l) => l.id), motivo, simular, entendi)}
          onFeito={(r) => { setPreviaExcluir(false); aposOLote(r.mudam.length, 'excluído', 'excluídos'); }}
          onClose={() => setPreviaExcluir(false)} />
      )}
      {trocarAberto && clienteAtual?.id && (
        <TrocarFornecedorDialog clienteId={clienteAtual.id} ids={idsMarcados} onClose={() => setTrocarAberto(false)}
          onTrocado={() => { setSelectedIds(new Set()); setTodosDoFiltro(false); void listaV2.recarregar(); }} />
      )}

      <ResolverVencidosDialog clienteId={clienteAtual?.id ?? null} aberto={resolverVencidosAberto}
        aoFechar={() => { setResolverVencidosAberto(false); if (clienteAtual?.id) notificarLancamentosMudaram(clienteAtual.id); }}
        nomeDaConta={(id) => contaNomeMap.get(id)}
        abrirLancamento={async (id) => {
          setResolverVencidosAberto(false);
          /* fora da página: lê o lançamento inteiro pelo leitor de sempre (o mesmo do Painel/Extrato) */
          const l = linhasDaGrade.find((x) => x.id === id) ?? await lerLancamentoDaLinha<LancamentoV2>(id);
          if (l) openEdit(l);
        }} />
      {/* LANC-DUPLICATA-01 — o "2×" da lista abre o par: fica o que tem o documento (D4), a prévia e o Juntar são do banco */}
      {juntandoDaLista && clienteAtual?.id && (() => {
        const { linha: l, par } = juntandoDaLista;
        const docDaL = docDaLinha(lancamentoParaDoc(l), documentosPorLancamento?.get(l.id));
        const temDoc = !!docDaL.rotulo || docDaL.clipe;
        const q = quemFica(l.id, temDoc, par);
        const daLinha = { id: l.id, descricao: l.descricao ?? null, fornecedor: par.fornecedor, valor: Math.abs(Number(l.valor) || 0),
          documento: docDaL.rotulo || null, contaId: l.conta_bancaria_id ?? null, status: l.status_transacao ?? null, vencimento: l.data_vencimento ?? null };
        const doPar = { id: par.parId, descricao: par.descricao, fornecedor: par.fornecedor, valor: par.valor,
          documento: par.numeroDocumento ? `NF ${par.numeroDocumento}` : null, contaId: par.contaId, status: par.status, vencimento: par.vencimento };
        return (
          <JuntarLancamentosDialog fica={q.fica === l.id ? daLinha : doPar} sai={q.sai === l.id ? daLinha : doPar}
            nomeDaConta={(id) => contaNomeMap.get(id)} aoFechar={() => setJuntandoDaLista(null)}
            aoJuntou={() => { toast.success('Juntados: ficou um lançamento só.'); setJuntandoDaLista(null); notificarLancamentosMudaram(clienteAtual.id); }} />
        );
      })()}
      <LancamentoV2Dialog
        open={dialogOpen}
        abaInicial={abaDoLancamento}
        onClose={() => {
          const idAberto = editingLanc?.id ?? null;
          setDialogOpen(false); setEditingLanc(null); setPrefillDuplicar(null); setPrefillXml(null); setLinhaXmlAberta(null); setAbaDoLancamento(undefined); onCloseDialog?.();
          if (caixaDepoisDoLancamento.current) { caixaDepoisDoLancamento.current = false; setCaixaAberta(true); }
          if (boletoDoNovo.current) {
            const chave = boletoDoNovo.current; const criado = criadoDoBoleto.current;
            boletoDoNovo.current = null; criadoDoBoleto.current = null; setNovoPeloBoleto(false);
            if (criado) setLigarBoletoAoAbrir({ chave, lancamentoId: criado });
            setCaixaAberta(true);
          }
          const salvou = salvouPorCimaDaRegra.current;
          if (camadas.aberta('lanc')) { camadas.fechar('lanc', salvou ? 'salvou' : 'fechou', idAberto); salvouPorCimaDaRegra.current = false; }
          if (lancSobreANota.current) {
            lancSobreANota.current = false;
            if (salvou) {
              setNotaAberta(null); camadas.fechar('nota', 'salvou', idAberto);
              if (vinculoDaReceita.current || camadas.aberta('receita')) { vinculoDaReceita.current = false; void receita.refetch(); }
            }
          }
        }}
        onSave={async (form, id, onErroDeCampo) => {
          const r = await handleSave(form, id, onErroDeCampo);
          if (r !== false && camadas.aberta('lanc')) salvouPorCimaDaRegra.current = true;
          /* CAIXA-BOLETO-CRIA-01 D1 — o Novo aberto pelo boleto devolveu o id (documentosAntesDeSalvar): a Caixa liga ao fechar */
          if (boletoDoNovo.current && !id && typeof r === 'string') criadoDoBoleto.current = r;
          return r;
        }}
        onLancamentoCriado={() => { if (linhaXmlAberta) setLinhasXmlLancadas(antes => new Set([...antes, linhaXmlAberta])); }}
        doBoleto={novoPeloBoleto}
        documentosAntesDeSalvar
        onDelete={handleDelete}
        /* PARC-CADEIA-01 — "Abrir o contrato" do aviso de parcela: só para quem acessa Financiamentos; os filtros ativos
           já ficam na memória da sessão (FIN-LISTA-FILTROS-01a) e voltam na remontagem. */
        onAbrirContrato={podeAbrirFinanciamento ? onAbrirFinanciamento : undefined}
        /* P143 (D1) — abrir outra parcela da compra no mesmo modal: a linha inteira, pelo id, como na abertura */
        onTrocarLancamento={async (id) => { const obj = await hook.buscarLancamentoPorId(id); if (obj) setEditingLanc(obj); }}
        /* P128a (porta 2) — a NF lida no Documentos do Editar abre a MESMA previa do "+ Da nota" por cima, partindo deste lancamento */
        onLerNotaFiscal={clienteAtual?.id ? async (arquivo, lancamentoId) => {
          const cli = clienteAtual.id;
          const r = await notaParaAPrevia(cli, arquivo, hook.fornecedores, fazOperacionais);
          if (r.ok === false) return r.frase;
          setNotaAberta({ nota: r.nota, linhaId: 'porta-2', partindoDe: lancamentoId });
          return null;
        } : undefined}
        lancamento={editingLanc}
        fazendas={fazendas}
        contas={hook.contasBancarias}
        contasInativas={inativasDoCliente}
        classificacoes={hook.classificacoes}
        fornecedores={hook.fornecedores}
        safras={hook.safras}
        /* FIN-FAZENDA-PADRAO-01 — "todas" nao e' fazenda: o novo lancamento nasce com a fazenda VAZIA e obrigatoria,
           nunca com a primeira da lista (antes: `fazOperacionais[0]`, gravada sem ninguem a ter escolhido). */
        defaultFazendaId={fazendaId !== '__all__' ? fazendaId : ''}
        onCriarFornecedor={hook.criarFornecedor}
        permiteEditarFavorecidoOC={favOCEdit}
        onAbrirOperacaoOC={abrirOCFinanceiro}
        prefill={prefillXml ?? prefillDuplicar ?? undefined}
      />

      {/* FIN-NFE-XML-01d — a lista de notas. Fica montada (e escondida) enquanto o lancamento de uma delas esta' aberto. */}
      {caixaAberta && clienteAtual?.id && (
        <CaixaDeBoletosDialog clienteId={clienteAtual.id} clienteNome={clienteAtual.nome} aoFechar={() => setCaixaAberta(false)}
          /* BOLETO D3d (D3) — "Lançar nota": a MESMA prévia do "+ Da nota", com o arquivo que chegou por e-mail */
          aoLancarNota={(arquivo) => { setCaixaAberta(false); voltarParaCaixa.current = true; setXmlDaReceita([arquivo]); setXmlAberto(true); }}
          /* CAIXA-VINCULAR-01 (Gabriel 09:04): o "No sistema" abre o lançamento; ao fechar ele, a Caixa volta */
          aoAbrirLancamento={async (id) => { const obj = await hook.buscarLancamentoPorId(id); if (obj) { setCaixaAberta(false); caixaDepoisDoLancamento.current = true; openEdit(obj); } }}
          /* CAIXA-BOLETO-CRIA-01 D1 — "Criar lançamento": o Novo de verdade pré-preenchido pelo boleto (a porta da nota); ao salvar, a Caixa liga o boleto */
          aoCriarLancamento={(l) => { setCaixaAberta(false); boletoDoNovo.current = l.chave; criadoDoBoleto.current = null; setNovoPeloBoleto(true);
            setEditingLanc(null); setPrefillDuplicar(null); setPrefillXml(prefillDoBoleto(l, hook.fornecedores)); setDialogOpen(true); }}
          ligarAoAbrir={ligarBoletoAoAbrir} aoLigado={() => setLigarBoletoAoAbrir(null)} />
      )}
      {/* NOTA-ABRIR-RAPIDO-01 — enquanto "Abrindo a nota…" está na tela, o "Da nota fiscal" lê por baixo, INVISÍVEL (a camada coberta da casa) */}
      <Camada coberta={abrindoNota}>
      <NovoDeXmlDialog
        open={xmlAberto && !dialogOpen && !notaAberta}
        onClose={() => {
          camadas.fechar('xml', linhasXmlLancadas.size > 0 ? 'salvou' : 'fechou');
          if (xmlDaReceita && linhasXmlLancadas.size > 0) marcarLancadaAgora(xmlDaReceita);
          setXmlAberto(false); setLinhasXmlLancadas(new Set()); if (xmlDaReceita) void receita.refetch(); setXmlDaReceita(null);
          if (voltarParaCaixa.current) { voltarParaCaixa.current = false; setCaixaAberta(true); }
        }}
        clienteId={clienteAtual?.id ?? null}
        fazendas={fazOperacionais}
        fornecedores={hook.fornecedores}
        onAbrirLancamento={abrirLancamentoDoXml}
        onAbrirNota={(nota, linhaId) => setNotaAberta({ nota, linhaId })}
        lancadas={linhasXmlLancadas}
        arquivosIniciais={xmlDaReceita}
        notasDaReceita={receita.data?.lista.length ?? null}
        onNotasDaReceita={() => { setXmlAberto(false); setReceitaAberta(true); camadas.abrir('receita'); void receita.refetch(); }}
        estadoReceita={estadoReceita}
        manifestarReceita={chipManifestar ? { ...chipManifestar, onAbrir: () => {
          setXmlAberto(false); setAbaReceitaInicial('a_manifestar'); setReceitaAberta(true); camadas.abrir('receita'); void receita.refetch();
        } } : null}
        aoTerminarLeitura={() => setAbrindoNota(false)}
        podeCadastrarCertificado={podeCadastrarCertificado && !!onIrParaProdutores}
        onCadastrarCertificado={onIrParaProdutores ? () => { setXmlAberto(false); onIrParaProdutores(); } : undefined}
      />
      </Camada>
      <AbrindoANota aberto={abrindoNota} aoFechar={() => setAbrindoNota(false)} />
      {receitaAberta && (
        <Camada coberta={camadas.coberta('receita')}>
        {formaPeloExtrato && clienteAtual?.id && (
          <FormaPeloExtratoDialog aberto clienteId={clienteAtual.id} aoFechar={() => setFormaPeloExtrato(false)} />
        )}
        <NotasDaReceitaDialog lancadasAgora={lancadasAgora} retorno={camadas.retornoPara('receita')} abaInicial={abaReceitaInicial}
          manifestacao={clienteAtual?.id ? { clienteId: clienteAtual.id } : undefined} clienteNome={clienteAtual?.nome ?? null} dados={receita.data} carregando={receita.isLoading}
          erro={receita.error ? (receita.error as Error).message : null}
          aoFechar={() => { setReceitaAberta(false); setAbaReceitaInicial(undefined); camadas.fechar('receita'); }}
          /* NOTAS-RECEITA-SEM-LANCAMENTO-01 — "Registrar bem de terceiro" (lote 25; simular = a prévia) */
          registrarBem={clienteAtual?.id ? (chave, previsao, observacao, simular) => registrarBemDeTerceiro(clienteAtual.id, chave, previsao, observacao, simular) : undefined}
          /* NAV-VOLTA-ORIGEM-01: a lista NÃO fecha — o "Da nota fiscal" abre POR CIMA dela */
          aoLancar={(arquivo) => { setXmlDaReceita([arquivo]); setXmlAberto(true); camadas.abrir('xml', 'receita', { passagem: true }); }}
          aoAbrindo={setAbrindoNota}
          /* ENTREGA-FUTURA-LIGAR-01 — a remessa de entrega futura guardada na compra (sem lançamento novo); ligou = a lista relê */
          ligarACompra={clienteAtual?.id ? { clienteId: clienteAtual.id, buscarFaturamento: buscarNaReceitaPelaChave, aoLigar: () => { void receita.refetch(); } } : undefined}
          /* NOTA-IGNORAR-01 — ignorar/desfazer pelas funções do banco (lote 33); gravou = a lista relê */
          ignorar={clienteAtual?.id ? {
            ignorar: async (n, motivo, texto) => { const f = await ignorarNotaDaReceita(clienteAtual.id, n.id, motivo, texto); if (!f) void receita.refetch(); return f; },
            desfazer: async (n) => { const f = await desfazerIgnorarDaReceita(clienteAtual.id, n.id); if (!f) void receita.refetch(); return f; },
          } : undefined}
          /* NOTA-RECEITA-CASAR-01 — "Vincular a este" = a porta 2 (P128a): a MESMA prévia do "+ Da nota", partindo do lançamento escolhido */
          aoVincular={async (arquivo, lancamentoId) => {
            if (!clienteAtual?.id) return 'Escolha o cliente.';
            const r = await notaParaAPrevia(clienteAtual.id, arquivo, hook.fornecedores, fazOperacionais);
            if (r.ok === false) return r.frase;
            camadas.abrir('nota', 'receita');
            vinculoDaReceita.current = true;
            setNotaAberta({ nota: r.nota, linhaId: 'porta-2', partindoDe: lancamentoId });
            return null;
          }} />
        </Camada>
      )}

      {notaAberta && clienteAtual?.id && (
        <Camada coberta={camadas.coberta('nota')}>
        <NotaFiscalDialog
          open
          onClose={() => { setNotaAberta(null); camadas.fechar('nota'); if (vinculoDaReceita.current) { vinculoDaReceita.current = false; void receita.refetch(); } }}
          clienteId={clienteAtual.id}
          clienteNome={clienteAtual.nome ?? null}
          nota={notaAberta.nota}
          partindoDe={notaAberta.partindoDe ?? null}
          fazendas={fazendas}
          contas={hook.contasBancarias}
          classificacoes={hook.classificacoes}
          fornecedores={hook.fornecedores}
          onCriarFornecedor={hook.criarFornecedor}
          safras={hook.safras}
          onCriarLancamento={async (form) => { const r = await handleSave(form); return typeof r === 'string' ? r : null; }}
          onAbrirNoLancamento={(prefill) => {
            /* NADA ESCOLHIDO NO MODAL SE PERDE: o Novo lancamento abre com a nota E as escolhas — e POR CIMA dela (DA-NOTA-ETAPAS-01: a nota
               não fecha; fechar o lançamento sem salvar volta a ela) */
            const linha = notaAberta.linhaId;
            if (!camadas.aberta('nota')) camadas.abrir('nota', camadas.pilha[camadas.pilha.length - 1] ?? null);
            camadas.abrir('lanc', 'nota'); lancSobreANota.current = true; salvouPorCimaDaRegra.current = false;
            setEditingLanc(null); setPrefillDuplicar(null); setPrefillXml(prefill); setLinhaXmlAberta(linha); setDialogOpen(true);
          }}
          onAbrirRegistrada={abrirOcorrenciaDaNota}
          onCriado={() => {
            const linha = notaAberta.linhaId;
            /* P128a (porta 2) — gravado pela previa: o Editar de baixo esta' velho (documentos, nº) — fecha, para nao gravar por cima */
            if (notaAberta.partindoDe) { setDialogOpen(false); setEditingLanc(null); return; }
            setLinhasXmlLancadas((antes) => new Set([...antes, linha]));
          }}
        />
        </Camada>
      )}

      {criarOCDe && clienteAtual?.id && (
        <CriarOCDoLegadoDialog
          clienteId={clienteAtual.id}
          lancamentoId={criarOCDe}
          fornecedores={hook.fornecedores}
          onFechar={() => setCriarOCDe(null)}
          onCriada={(operacaoId, tipo) => {
            setCriarOCDe(null);
            notificarLancamentosMudaram(clienteAtual.id);
            abrirOCFinanceiro(operacaoId, tipo);
          }}
        />
      )}

      {conciliarAberto && clienteAtual?.id && (
        <ConciliarDoLancamento aberto aoFechar={() => setConciliarDe(null)} clienteId={clienteAtual.id}
          contaId={conciliarAberto.alvo.contaId} nomeConta={conciliarAberto.nomeConta}
          ano={conciliarAberto.alvo.ano} mes={conciliarAberto.alvo.mes} dia={conciliarAberto.alvo.dia}
          descricao={conciliarAberto.l.descricao ?? '—'} valor={conciliarAberto.valor}
          posicao={conciliarAberto.posicao} totalPendentes={conciliarAberto.pendentes.length}
          aoAnterior={conciliarAberto.anterior ? () => setConciliarDe(conciliarAberto.anterior) : null}
          aoProximo={conciliarAberto.proximo ? () => setConciliarDe(conciliarAberto.proximo) : null} />
      )}
      {conferirRateioDe?.conta_destino_id && clienteAtual?.id && (
        <ConferirRateioDialog
          clienteId={clienteAtual.id}
          pagamento={{
            id: conferirRateioDe.id, descricao: conferirRateioDe.descricao ?? null,
            valorCent: Math.round(Math.abs(Number(conferirRateioDe.valor)) * 100),
            vencimento: conferirRateioDe.data_vencimento ?? conferirRateioDe.data_competencia,
            contaDestinoId: conferirRateioDe.conta_destino_id,
            status: conferirRateioDe.status_transacao, dataPagamento: conferirRateioDe.data_pagamento,
          }}
          nomeDaConta={contaNomeMap.get(conferirRateioDe.conta_destino_id) || 'conta comum'}
          fazendas={fazOperacionais.map((f) => ({ id: f.id, codigo: f.codigo ?? null, nome: f.nome }))}
          contasDoPlano={hook.classificacoes.flatMap((c) => (c.id ? [{ id: c.id, subcentro: c.subcentro ?? null, centro_custo: c.centro_custo ?? null, tipo_operacao: c.tipo_operacao ?? null }] : []))}
          criarItem={(n) => criarItemDoRateio(conferirRateioDe, n)}
          onClose={() => setConferirRateioDe(null)}
          onGravou={(ids) => { notificarLancamentosMudaram(clienteAtual.id, null, ids); listaV2.recarregar(); }}
        />
      )}


      {/* Bulk delete confirmation */}
      <AlertDialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir lançamentos em lote</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm">
                <p><strong>{selectedIds.size}</strong> lançamento{selectedIds.size !== 1 ? 's' : ''} selecionado{selectedIds.size !== 1 ? 's' : ''}.</p>
                <p><strong>{bloqueadosInfo.deletaveis.length}</strong> lançamento{bloqueadosInfo.deletaveis.length !== 1 ? 's serão' : ' será'} cancelado{bloqueadosInfo.deletaveis.length !== 1 ? 's' : ''} (exclusão lógica).</p>
                <p className="text-[11px] text-muted-foreground">Origens: {bloqueadosInfo.origens.join(', ')}</p>
                <p className="text-[11px] text-muted-foreground">Títulos de operação comercial serão pulados — o caminho deles é o Desfazer compromisso na OC.</p>
                <Textarea value={motivoLote} onChange={e => setMotivoLote(e.target.value)} rows={2}
                  data-testid="motivo-lote" placeholder="Motivo do cancelamento (obrigatório — um para o lote)"
                  className="text-[12px]" />
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={bulkDeleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBulkDelete}
              disabled={bulkDeleting || bloqueadosInfo.deletaveis.length === 0 || motivoLote.trim() === ''}
              title={motivoLote.trim() === '' ? 'Informe o motivo do cancelamento' : undefined}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {bulkDeleting ? 'Excluindo...' : `Excluir ${bloqueadosInfo.deletaveis.length} lançamento${bloqueadosInfo.deletaveis.length !== 1 ? 's' : ''}`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk "marcar realizado" confirmation */}
      <AlertDialog open={confirmRealizarOpen} onOpenChange={setConfirmRealizarOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Marcar como realizado em lote</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3 text-sm">
                <p>
                  <strong>{realizarInfo.elegiveis.length}</strong> lançamento{realizarInfo.elegiveis.length !== 1 ? 's' : ''} elegí{realizarInfo.elegiveis.length !== 1 ? 'veis serão' : 'vel será'} marcado{realizarInfo.elegiveis.length !== 1 ? 's' : ''} como <strong>realizado</strong>.
                </p>
                {realizarInfo.inelegiveis > 0 && (
                  <p className="text-[11px] text-muted-foreground">{realizarInfo.mensagem}</p>
                )}
                <div className="space-y-2">
                  <p className="font-medium text-foreground">Data de pagamento</p>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="dtpgto-modo"
                      checked={dataPagamentoModo === 'vencimento'}
                      onChange={() => setDataPagamentoModo('vencimento')}
                    />
                    <span>Usar o vencimento de cada lançamento <span className="text-muted-foreground">(recomendado)</span></span>
                  </label>
                  {dataPagamentoModo === 'vencimento' && realizarInfo.semVencimento > 0 && (
                    <p className="pl-6 text-[11px] text-amber-600 dark:text-amber-500">
                      {realizarInfo.semVencimento} sem vencimento — {realizarInfo.semVencimento !== 1 ? 'usarão' : 'usará'} a data de hoje.
                    </p>
                  )}
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="dtpgto-modo"
                      checked={dataPagamentoModo === 'unica'}
                      onChange={() => setDataPagamentoModo('unica')}
                    />
                    <span>Informar uma data única para todos</span>
                  </label>
                  {dataPagamentoModo === 'unica' && (
                    <DatePicker
                      value={dataPagamentoUnica}
                      onChange={setDataPagamentoUnica}
                      className="ml-6 h-8 w-44 text-xs"
                    />
                  )}
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={bulkRealizando}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBulkRealizar}
              disabled={bulkRealizando || realizarInfo.elegiveis.length === 0 || (dataPagamentoModo === 'unica' && !dataPagamentoUnica)}
            >
              {bulkRealizando ? 'Aplicando...' : `Marcar ${realizarInfo.elegiveis.length} como realizado`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>


    </div>
  );
}
