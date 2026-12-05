import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useBpoAtivo } from '@/hooks/useBpoAtivo';
import { LancamentosTab } from '@/pages/LancamentosTab';
import { CentralOperacoesComerciais } from '@/components/operacao-comercial/central/CentralOperacoesComerciais';
import { paramsAberturaOC, semParamsOC, origemDaVolta } from '@/lib/oc/paramsAberturaOC';
import { opcoesDoAtalho, secaoDoAtalho, saiDoLancarComOC, TELAS_COM_VOLTA, type SecaoAtalhoProducao } from '@/v2/lib/atalhosProducao';
import { semFiltrosDeOutraTela } from '@/v2/lib/semFiltrosDeOutraTela';
import { Segmentado } from '@/components/ui/segmentado';
import { useLancamentos } from '@/hooks/useLancamentos';
import { useLancamento } from '@/hooks/useLancamento';
import type { Lancamento } from '@/types/cattle';
import { usePermissions } from '@/hooks/usePermissions';
import { ClienteSelector } from '@/components/ClienteSelector';
import { ResumoClientesPainel } from '@/components/consultor/ResumoClientesPainel';
import { EsteiraDoMes, type EtapaDaEsteira } from '@/components/consultor/EsteiraDoMes';
import { mesDaCobranca } from '@/lib/consultor/esteira';
import { AvisoPendenciasCliente, LARGURA_DO_AVISO } from '@/components/consultor/AvisoPendenciasCliente';
import { FazendaSelector } from '@/components/FazendaSelector';
import { useCliente } from '@/contexts/ClienteContext';
import { useBarraLateralRecolhida } from '@/hooks/useBarraLateralRecolhida';
/* PR-VALIDAR-01 — as tres telas da bancada do admin, embutidas como estao. */
import { AnaliseTrimestralTab } from '@/pages/AnaliseTrimestralTab';
import { AnaliseOperacionalTab } from '@/pages/AnaliseOperacionalTab';
import { PrecoMercadoTab } from '@/pages/PrecoMercadoTab';
import V2NaoEncontrada from '@/v2/pages/V2NaoEncontrada';
import V2SemAcesso from '@/v2/pages/V2SemAcesso';
import { usePodeAbrirRotaSoAdmin } from '@/v2/hooks/usePodeAbrir';
import { BotaoDocumentosDoMes } from '@/components/pecuaria/BotaoDocumentosDoMes';
import { mesLocal } from '@/lib/datas/hojeLocal';
import { MOTIVO_SEM_META, nivelDaTela, podeVerMeta, primeiraTelaPermitida } from '@/v2/lib/acessoTelas';
import { supabase } from '@/integrations/supabase/client';
import { useFazenda } from '@/contexts/FazendaContext';
import { V2Sidebar, type V2Section } from './components/V2Sidebar';
import { useAtualizando, VeuAtualizando } from '@/components/marca/Atualizando';
import { SECTION_TO_GROUP, TELA_OPERACAO_COMERCIAL, rotuloDaSecao } from './lib/navGrupos';

import { BarraSecao } from './components/BarraSecao';
import { V2MobileNav } from './components/V2MobileNav';
import { V2ContextDrawer } from './components/V2ContextDrawer';
import { V2Home } from './pages/V2Home';
import { V2AuditoriaAnual } from './pages/V2AuditoriaAnual';
import { V2AreasMeta } from './pages/V2AreasMeta';
import { V2PlanejamentoVisaoGeral } from './pages/V2PlanejamentoVisaoGeral';
import V2FechamentoPeriodo from './pages/V2FechamentoPeriodo';
import V2ExecutivePreview from './pages/V2ExecutivePreview';
import { META_VISUAL } from '@/lib/statusOperacional';
import { LancamentoZooModal } from './components/edicao/LancamentoZooModal';
import V2VisaoGeralRebanho from './pages/V2VisaoGeralRebanho';
import { PainelConsultorTab } from '@/pages/PainelConsultorTab';
import { MetaPrecoTab } from '@/pages/MetaPrecoTab';
import { EvolucaoMesTab } from '@/pages/EvolucaoMesTab';
import { FechamentoTab } from '@/pages/FechamentoTab';
import { FinanceiroV2Tab } from '@/pages/FinanceiroV2Tab';
import { PastosTab } from '@/pages/PastosTab';
import { ChuvasTab } from '@/pages/ChuvasTab';
import { MapaPastosTab } from '@/pages/MapaPastosTab';
import { MapaGeoPastosTab } from '@/pages/MapaGeoPastosTab';
import { LotesTab } from '@/pages/LotesTab';
import { DeclaracaoOrgaoTab } from '@/components/rebanho/orgao/DeclaracaoOrgaoTab';
import { AuditoriaTecnicaTab } from '@/pages/AuditoriaTecnicaTab';
import { AuditoriaZootecnicaTab } from '@/pages/AuditoriaZootecnicaTab';
import { ResumoPastosTab } from '@/pages/ResumoPastosTab';
import { MetaGmdTab } from '@/pages/MetaGmdTab';
import { V2ZootWrapper } from './components/V2ZootWrapper';
import { ValorRebanhoTab } from '@/pages/ValorRebanhoTab';
import { EvolucaoTab } from '@/pages/EvolucaoTab';
import { EvolucaoDoAnoTab } from '@/pages/EvolucaoDoAnoTab';
import { FinanceiroTab, type SubAba } from '@/pages/FinanceiroTab';
import { IndicadoresTab } from '@/pages/IndicadoresTab';
import { FinanceiroCaixaTab } from '@/pages/FinanceiroCaixaTab';
import { DividendosTab } from '@/pages/DividendosTab';
import { FinV2PlanoContasTab } from '@/pages/FinV2PlanoContasTab';
import { FinV2SaldosTab } from '@/pages/FinV2SaldosTab';
import { FinV2ContasTab } from '@/pages/FinV2ContasTab';
import { VisaoGeralFinanceiro, type RetornoVG } from '@/v2/pages/VisaoGeralFinanceiro';
import { inicialDaVisaoFinanceira } from '@/v2/pages/visaoGeral/caixaAbreVisaoFinanceira';
import type { FinV2DrillFilters } from '@/pages/FinanceiroV2Tab';
import { FiltrosBarraVG } from '@/components/financeiro-v2/visaoGeral/FiltrosBarraVG';
import { FinV2FornecedoresTab } from '@/pages/FinV2FornecedoresTab';
import { FinV2SubcentroAliasesTab } from '@/pages/FinV2SubcentroAliasesTab';
import { FinV2SafrasTab } from '@/pages/FinV2SafrasTab';
import { CadastroLocaisEstoqueTab } from '@/pages/CadastroLocaisEstoqueTab';
import { PatrimonioTela } from '@/components/patrimonio/PatrimonioTela';
import { FolhaTela, type EntradaDaFolha } from '@/components/folha/FolhaTela';
import { ProdutoresTela } from '@/components/fiscal/ProdutoresTela';
import { ContabilidadeTela } from '@/components/contabil/ContabilidadeTela';
import { LivroCaixaTela } from '@/components/fiscal/LivroCaixaTela';
import { FinV2RateioAdminTab } from '@/pages/FinV2RateioAdminTab';
import type { AbaDaReceita } from '@/lib/fiscal/notasDaReceita';
import { AgriDreLavouraTab } from '@/pages/AgriDreLavouraTab';
import { AgriColheitaTab } from '@/pages/AgriColheitaTab';
import { AgriBarterTab } from '@/pages/AgriBarterTab';
import { AgriEstoqueGraosTab } from '@/pages/AgriEstoqueGraosTab';
import { ContratosTab } from '@/pages/ContratosTab';
import FinanciamentosListaPage from '@/pages/FinanciamentosListaPage';
import ParcelamentosPage, { type AbaDosParcelamentos } from '@/pages/ParcelamentosPage';
import FinanciamentoDetalhe from '@/pages/FinanciamentoDetalhe';
import FinanciamentosPainelTab from '@/pages/FinanciamentosPainelTab';
import { ConciliacaoBancariaTab } from '@/pages/ConciliacaoBancariaTab';
import V2Recorrencias from '@/v2/pages/V2Recorrencias';
import { ExtratoGerencialTab } from '@/components/financeiro-v2/ExtratoGerencialTab';
import { PainelPeriodoTab } from '@/components/financeiro-v2/PainelPeriodoTab';
import { ContasPagarReceberTab } from '@/components/financeiro-v2/ContasPagarReceberTab';
import { AprovarPagamentosV3 } from '@/components/financeiro-v2/aprovar/AprovarPagamentosV3';
import { VisaoConsolidadaTab } from '@/components/financeiro-v2/VisaoConsolidadaTab';
// PR-CLEANUP-REFERENCIAS-OPERACIONAIS-01 — import de V2MesaOperacional removido: a tela saiu
// do menu e da rota. O arquivo continua no repo (quarentena), fora do bundle.
// PR-CLEANUP-MESA-CLASSIFICACAO-01 — import de V2MesaClassificacao removido: a tela legada
// saiu do menu e da rota. O arquivo continua no repo (quarentena), fora do bundle.
import { V2Configuracoes } from './pages/V2Configuracoes';
import { AcessosTab } from '@/pages/AcessosTab';
import { V2Fazendas } from './pages/V2Fazendas';
import { ClientesTab } from '@/pages/ClientesTab';
import { AuditoriaTab } from '@/pages/AuditoriaTab';
import { toast } from 'sonner';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { buscarOperacaoDoLancamento } from '@/hooks/useOperacaoDoLancamento';
/* `Sparkles` saiu com o selo "Lançar com IA" (PR-UI-LANCAR-CARDS-01): o icone de
   camera ja diz que a entrada e' por foto, e o brilho ao lado do rotulo era enfase
   sobre enfase. */
import { Camera, Loader2 } from 'lucide-react';
import { LogoAgroinblue } from '@/components/marca/LogoAgroinblue';
import { mesCurto } from '@/lib/pecuaria/fechamentoGlobal';
import type { EtapaDoFechamento } from '@/lib/fechamento/faixaDoFechamento';
import { AppDoBolso } from '@/v2/bolso/AppDoBolso';
import { LARGURA_DO_BOLSO, vaiProBolso } from '@/lib/bolso/bolso';
import { useLarguraDaJanela } from '@/hooks/useLarguraDaJanela';
import { GestaoAVista } from '@/components/gestao/GestaoAVista';

/**
 * V2 → Financeiro → Financiamentos.
 * Mesma orquestração do V1 (Index.tsx finView) — list / novo / detalhe.
 * Mantém estado local; troca de section desmonta e reseta.
 *
 * Quando `initialFinanciamentoId` é setado pelo parent, abre direto em detalhe
 * (entrada externa via lançamento de financiamento). Ao voltar desse detalhe
 * externo, chama `onVoltarParaOrigem` para retornar à section de origem.
 * Cliques internos (lista → detalhe) seguem fluxo padrão e voltam para list.
 */
/* ⚠ `'novo'` SAIU DA UNIAO (136b item 0). Desde o PR-PARC-04 a lista abre o
   `ObrigacaoDialog` por dentro e nunca mais chamou `onNovo`: o modo existia, o ramo
   renderizava, e nada levava ate' ele. Tirar do TIPO e' o que impede o ramo de voltar
   por engano — enquanto `'novo'` fosse um estado legal, o proximo a mexer aqui teria
   como cria-lo sem perceber que nao ha' tela do outro lado. */
type FinView = { mode: 'list' } | { mode: 'detalhe'; id: string };
interface FinanciamentosViewV2Props {
  initialFinanciamentoId?: string;
  onVoltarParaOrigem?: () => void;
}
function FinanciamentosViewV2({ initialFinanciamentoId, onVoltarParaOrigem }: FinanciamentosViewV2Props = {}) {
  const [view, setView] = useState<FinView>(
    initialFinanciamentoId ? { mode: 'detalhe', id: initialFinanciamentoId } : { mode: 'list' },
  );

  // Sincroniza quando o parent troca o id de origem (re-entrada por outro lançamento).
  useEffect(() => {
    if (initialFinanciamentoId) {
      setView({ mode: 'detalhe', id: initialFinanciamentoId });
    }
  }, [initialFinanciamentoId]);

  if (view.mode === 'detalhe') {
    const veioDeOrigemExterna = !!initialFinanciamentoId && view.id === initialFinanciamentoId;
    return (
      <FinanciamentoDetalhe
        id={view.id}
        onAbrirOutro={(outro) => setView({ mode: 'detalhe', id: outro })}
        onVoltar={() => {
          if (veioDeOrigemExterna && onVoltarParaOrigem) {
            onVoltarParaOrigem();
          } else {
            setView({ mode: 'list' });
          }
        }}
      />
    );
  }
  return (
    <FinanciamentosListaPage
      onDetalhe={(id) => setView({ mode: 'detalhe', id })}
    />
  );
}

interface V2LancamentosWrapperProps {
  /** Abate para abrir em modo edição (vindo da Conferência). */
  abateParaEditar?: Lancamento | null;
  /** Venda para abrir em modo edição (vindo da Conferência). */
  vendaParaEditar?: Lancamento | null;
  /** Callback chamado após cancelar/salvar edição vinda da Conferência. */
  onReturnFromEdit?: () => void;
  /** Atalho do card "Chuvas" — navega para a tela de Chuvas. */
  onNavegarChuvas?: () => void;
  /** Atalho do card "Rebanho em Pastos por Foto" — seta flag + navega para Fechamento Pastos. */
  onNavegarMapaRebanho?: () => void;
  /** Cenário inicial — 'meta' para Planejamento → Lançamentos META Zoo. */
  cenarioInicial?: 'realizado' | 'meta';
  /** Restringe cenários disponíveis no seletor de Status (ex.: ['meta']). */
  cenariosPermitidos?: Array<'realizado' | 'programado' | 'meta'>;
  /** PR-OC-NAV-01 — fecho do modal de Operação Comercial: retorna à Central e limpa a URL. */
  onFecharOperacaoOC?: () => void;
  /** PR-OC-ENTRYPOINT-COMPRA-01 — card "Compra" abre o CompraModalShell em modo OC (nova Compra). */
  onNovaCompraOC?: () => void;
  onNovaVendaOC?: () => void;
  onNovoAbateOC?: () => void;
  /** ACESSOS-OC-02 — a tela propria da Operacao Comercial: sem o cabecalho "Lançar movimentação", sem os atalhos de importacao
   *  por foto e com o `LancamentosTab` em modo "somente operação" (so' os modais da OC). */
  somenteOperacao?: boolean;
}
export function V2LancamentosWrapper({ abateParaEditar, vendaParaEditar, onReturnFromEdit, onNavegarChuvas, onNavegarMapaRebanho, cenarioInicial, cenariosPermitidos, onFecharOperacaoOC, onNovaCompraOC, onNovaVendaOC, onNovoAbateOC, somenteOperacao = false }: V2LancamentosWrapperProps = {}) {
  const navigate = useNavigate();
  const { isGlobal, fazendaAtual: fazendaDosDocumentos } = useFazenda();
  const clienteDosDocumentos = useCliente().clienteAtual?.id ?? null;
  const { canEdit, canEditMeta } = usePermissions();
  const {
    lancamentos,
    adicionarLancamento,
    editarLancamento,
    removerLancamento,
    countFinanceirosVinculados,
    loadData,
    invalidarZoot,
    revalidarListaEIndicadores,
    revalidando,
  /* OC-HOSPEDEIRO-LEVE-01 — na tela da OC (`somenteOperacao`) a lista do rebanho nao e' desenhada: os dois conjuntos (realizado e meta)
     NAO sao lidos. Os writers seguem os mesmos (o cache otimista so' mexe em cache que existe) e a releitura depois de salvar segue
     invalidando `lancamentos-zoo`: quem mostra a lista a le^ de novo ao montar. */
  } = useLancamentos({ cenario: 'realizado', enabled: !somenteOperacao });
  const { loadData: metaLoadData } = useLancamentos({ cenario: 'meta', enabled: !somenteOperacao });

  const noOp = async (_id?: string) => { toast.error('Selecione uma fazenda específica para editar lançamentos.'); };
  /* ⚠ `&& !isGlobal` SAIU (PR-OC-FIX-NASC-FAZENDA-NAO-SALVA-01). Ele trocava o writer
     por um `noOp` em contexto Global, entao NADA do formulario chegava ao banco — nem o
     lancamento que ESCOLHE a fazenda. O sintoma era um toast generico de "erro ao
     salvar" sem erro nenhum do Supabase, porque o Supabase nunca era chamado.
     ⚠ ISTO ALINHA COM A DOUTRINA QUE JA EXISTIA. PR-NAV-CONTEXTO-FAZENDA-01A decidiu
     que "a fazenda passa a ser exigida na PERSISTENCIA (formulario/save), nao na
     abertura" e tirou o bloqueio de tela em Global. Este `!isGlobal` era o resto do
     bloqueio antigo, sobrevivendo no writer.
     ⚠ QUEM RECUSA AGORA E' A GUARDA DE `adicionarLancamento`, que ja e' soberana e ja
     decide por `fazendaAlvo` — a fazenda escolhida vencendo a do contexto. Um lugar so.
     Os tipos SEM seletor seguem recusados, com aviso proprio no `handleRequestRegister`. */
  const canAddZoo = canEdit('zootecnico');
  const canEditZoo = canEdit('zootecnico');
  const canDeleteZoo = canEdit('zootecnico');

  const wrappedAdicionar = canAddZoo
    ? (async (lancamento: any) => {
        const result = await adicionarLancamento(lancamento);
        if (result && lancamento.statusOperacional === null) metaLoadData();
        return result;
      })
    : noOp;

  const wrappedEditar = canEditZoo
    ? (async (id: string, dados: any) => {
        const ok = await editarLancamento(id, dados);
        if (ok === false) return false;
        await Promise.all([loadData(), metaLoadData()]);
        return ok;
      })
    : noOp;

  const wrappedRemover = canDeleteZoo ? removerLancamento : noOp;

  const lancamentosVisiveis = useMemo(() => {
    // Inclui realizado + programado. Exclui somente meta (cenario='meta').
    const filtered = lancamentos.filter(l => l.cenario !== 'meta');
    if (!isGlobal) return filtered;
    return filtered.filter(l => l.tipo !== 'transferencia_entrada' && l.tipo !== 'transferencia_saida');
  }, [lancamentos, isGlobal]);

  const mostrarCardsIA = cenarioInicial !== 'meta';
  /* ACESSOS-FIN-01 — "Movimentações por foto" leva a `/caderno-importacao`, rota so' do admin (`SoAdmin`): atalho para onde a
     pessoa nao entra nao e' oferecido. */
  const podeAbrirCaderno = usePodeAbrirRotaSoAdmin();

  return (
    <div className="w-full">
      {/* ⚠ A TELA NAO TINHA TITULO (PR-UI-LANCAR-CABECALHO-01). O primeiro elemento era
          a faixa de atalhos de IA, entao quem chegava via um acessorio antes de saber
          onde estava. O cabecalho nomeia a tela e diz o que se faz nela.
          ⚠ `pb-[2px]` NAO E' ARBITRARIO: o respiro pedido entre o subtitulo e a faixa e'
          14px, e a propria faixa ja traz 12 no seu `pt-3`. Os 2 que faltam entram aqui,
          porque alterar a faixa esta fora do escopo. Mexeu no `pt` dela, revise este. */}
      {/* ⚠ META NAO PODE PARECER REALIZADO (PR-ZOO-META-IDENTIDADE-01). A rota
          `lancamentos-meta-zoo` montava esta MESMA tela, com o MESMO texto — "Registre
          o que aconteceu" — enquanto tudo ali vira projecao. O cabecalho e' o primeiro
          lugar onde a tela pode dizer em que caminho o operador esta.
          ⚠ SO OS SINAIS SAO LARANJA. Os cartoes de grupo nao mudam: lancar meta e'
          rotina, e fundo colorido o dia todo cansa. */}
      {/* ACESSOS-OC-02 — na tela propria da operacao o cabecalho da tela do rebanho e os atalhos de foto nao sao desenhados. */}
      {!somenteOperacao && (
      <div className="px-4 pt-3 pb-[2px]">
        <div className="flex items-center gap-2">
          <h1 className="text-[19px] font-medium leading-tight text-foreground">
            {cenarioInicial === 'meta' ? 'Lançar meta' : 'Lançar movimentação'}
          </h1>
          {cenarioInicial === 'meta' && (
            <span className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${META_VISUAL.badgeCls}`}>
              Planejamento
            </span>
          )}
          {/* ⚠ A ESPERA MUDOU DE LUGAR, NAO SUMIU. O modal fecha assim que o banco
              responde (~85 ms), mas a lista e os indicadores ainda estao chegando —
              `vw_zoot_fazenda_mensal` sozinha custa quase 12 s no NJ. Sem este aviso,
              o operador veria numeros velhos sem saber que vao mudar, e a espera
              visivel de antes teria virado uma mentira invisivel. */}
          {revalidando && (
            <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
              <Loader2 className="h-3 w-3 animate-spin" />
              atualizando lista e indicadores…
            </span>
          )}
        </div>
        <p className="mt-0.5 text-[12px] leading-snug text-muted-foreground">
          {cenarioInicial === 'meta'
            ? 'Projete o que espera que aconteça com o rebanho. Nada aqui entra no realizado.'
            : 'Registre o que aconteceu com o rebanho. Escolha o tipo e preencha os dados do lançamento.'}
        </p>
      </div>
      )}
      {mostrarCardsIA && !somenteOperacao && (
        /* ⚠ FAIXA DE UMA LINHA (PR-UI-LANCAR-CARDS-01). Eram dois cartoes altos, cada
           um com selo "Lançar com IA", titulo e subtitulo — tres niveis de texto para
           uma acao de um clique, ocupando o topo da tela de lancamento. O selo dizia o
           que o icone de camera ja diz, e o subtitulo explicava o que a tela de destino
           explica melhor.
           ⚠ `pb-[18px]` amarra o ritmo com os grupos de cartoes, que rolam em
           LancamentosTab com o mesmo respiro. Sao dois arquivos, uma tela so. */
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2 px-4 pt-3 pb-[18px]">
          {/* FECH-DOCS-01 — "Documentos do mês · N", antes dos atalhos de foto; sempre presente (apagado em Global).
              ⚠ Esta barra não tem mês selecionado (o período da lista mora na URL e nasce no ano inteiro): o mês é o CORRENTE. */}
          <BotaoDocumentosDoMes
            clienteId={clienteDosDocumentos}
            fazendaId={fazendaDosDocumentos?.id ?? null}
            fazendaNome={fazendaDosDocumentos?.nome ?? ''}
            anoMes={mesLocal()}
            classeDoIcone="h-[15px] w-[15px] shrink-0 text-primary"
            classeDoTexto="text-[11px] font-medium text-foreground"
            className="group flex items-center gap-2 text-left rounded-md border border-border bg-card px-2.5 py-1.5 hover:shadow-md transition-all"
          />
          {/* Card 1: Movimentações por Foto — navega para /caderno-importacao */}
          {podeAbrirCaderno && (
          <button
            type="button"
            data-testid="atalho-caderno-importacao"
            onClick={() => navigate('/caderno-importacao', { state: { from: 'v2-lancamentos-zoot' } })}
            aria-label="Movimentações por foto — extração automática via foto do caderno"
            title="Extração automática via foto do caderno do peão"
            className="group flex items-center gap-2 text-left rounded-md border border-amber-200 dark:border-amber-800/50 bg-gradient-to-br from-amber-50 to-amber-100/60 dark:from-amber-950/30 dark:to-amber-900/20 px-2.5 py-1.5 hover:shadow-md transition-all"
          >
            <Camera className="h-[15px] w-[15px] shrink-0 text-amber-700 dark:text-amber-400" />
            <span className="min-w-0 truncate text-[11px] font-medium text-foreground">Movimentações por foto</span>
          </button>
          )}

          {/* Card 2: Rebanho em Pastos por Foto — placeholder; handler real ainda aguarda confirmação */}
          <button
            type="button"
            onClick={() => {
              if (onNavegarMapaRebanho) onNavegarMapaRebanho();
              else alert('aguardando confirmação Gabriel — handler pendente');
            }}
            aria-label="Rebanho em pastos por foto — importar o Mapa do Rebanho via IA"
            title="Importar Mapa do Rebanho via IA"
            className="group flex items-center gap-2 text-left rounded-md border border-amber-200 dark:border-amber-800/50 bg-gradient-to-br from-amber-50 to-amber-100/60 dark:from-amber-950/30 dark:to-amber-900/20 px-2.5 py-1.5 hover:shadow-md transition-all"
          >
            <Camera className="h-[15px] w-[15px] shrink-0 text-amber-700 dark:text-amber-400" />
            <span className="min-w-0 truncate text-[11px] font-medium text-foreground">Rebanho em pastos por foto</span>
          </button>
        </div>
      )}

      <LancamentosTab
        lancamentos={lancamentosVisiveis}
        onAdicionar={wrappedAdicionar as any}
        onEditar={wrappedEditar as any}
        onRemover={wrappedRemover as any}
        onCountFinanceiros={countFinanceirosVinculados}
        /* ⚠ O DONO DO HOOK PASSA A INVALIDACAO PARA BAIXO — PR-OC-VENDA-REALIZADO-02.
           `oc_revalorar_lote` corrige `lancamentos.valor_total` no BANCO, fora do
           `useLancamentos`; sem isto a tela seguiria com o retrato antigo. O
           `LancamentosTab` nao usa aquele hook (recebe as escritas por prop), e um
           `invalidateQueries` solto la' dentro seria um SEGUNDO lugar decidindo quais
           chaves do zootecnico existem. A prop e' o caminho oficial. */
        onRealizadoAplicado={invalidarZoot}
        /* Fechar a OC relê a lista E os indicadores, com o aviso de "atualizando" —
           `invalidarZoot` sozinha não cobre `['lancamentos-zoo']`, que é justamente a
           query da lista de Lançamentos. */
        onOperacaoFechada={revalidarListaEIndicadores}
        abateParaEditar={abateParaEditar}
        vendaParaEditar={vendaParaEditar}
        onReturnFromEdit={onReturnFromEdit}
        onNavegarChuvas={onNavegarChuvas}
        cenarioInicial={cenarioInicial}
        cenariosPermitidos={cenariosPermitidos}
        abaInicial={(abateParaEditar || vendaParaEditar) ? 'saida' : undefined}
        onFecharOperacaoOC={onFecharOperacaoOC}
        onNovaCompraOC={onNovaCompraOC}
        onNovaVendaOC={onNovaVendaOC}
        onNovoAbateOC={onNovoAbateOC}
        somenteOperacao={somenteOperacao}
      />
    </div>
  );
}

/* ⚠ VALIDA SEM CAST — B-17 adendo. O `oc_return` chega da URL como `string`, e o
   `setSection` quer uma `V2Section`. `SECTION_TO_GROUP` e' o mapa VIVO das secoes do menu,
   entao a pergunta "isto e' uma secao?" ja tem uma fonte — nao ha lista nova para
   desalinhar com o tipo. O predicado (`v is V2Section`) e' a ferramenta do TS para
   estreitar; nao e' `as`, e o zero-cast do projeto continua valendo.
   ⚠ CONFERIDO no mapa: `lancamentos-zoot`, `financeiro-lanc` e `conferencia-lancamentos`
   estao la' — sao as origens que precisavam ser honradas. `operacoes-comerciais` NAO esta'
   (medido: aparece no tipo e no item de menu, nunca no mapa), entao a Central cai no
   fallback — e o fallback E' a Central. Mesmo destino, como o comentario original ja
   dizia; o `Partial` do mapa e' de proposito e ausencia nele nao quebra nada. */
/* ACESSOS-OC-02 — onde nasce uma OC NOVA. Pedida pelos cards de "Lançar movimentação", fica la' (o card abre o modal na mesma
   tela, como sempre: nada muda para o admin); pedida de qualquer outro lugar (os botoes da lista de Operações Comerciais), abre
   na tela propria da operacao, que a abre sozinha pelo tipo na URL. */
/** A faixa "Financeiro" do desktop (dashboard, fluxo, rateio, importacao). Lista num lugar so': a rota a filtra pelo acesso. */
const SUBNAV_FINANCEIRO: ReadonlyArray<{ id: V2Section; label: string }> = [
  { id: 'financeiro-dashboard', label: 'Dashboard' },
  { id: 'fluxo-caixa',          label: 'Fluxo de Caixa' },
  { id: 'rateio-adm',            label: 'Rateio ADM' },
  { id: 'importacao-extratos',   label: 'Importação' },
];

function telaDaOCNova(origem: V2Section): V2Section {
  return origem === 'lancamentos-zoot' ? 'lancamentos-zoot' : TELA_OPERACAO_COMERCIAL;
}

function ehSectionConhecida(v: string | null | undefined): v is V2Section {
  return !!v && Object.prototype.hasOwnProperty.call(SECTION_TO_GROUP, v);
}

export default function V2Index() {
  /* UI-ESPACO-01 — a barra lateral recolhida (só ícones) é escolha do usuário, guardada no banco (lote 119020) */
  const barraLateral = useBarraLateralRecolhida();
  // Restauração de section ao retornar de telas globais (ex: /caderno-importacao).
  // Mesmo padrão do flag 'fechamento:autoOpenMapaImport' já usado no projeto.
  const sectionInicial: V2Section = (() => {
    try {
      const auto = sessionStorage.getItem('v2:autoSection') as V2Section | null;
      if (auto) {
        sessionStorage.removeItem('v2:autoSection');
        return auto;
      }
    } catch { /* sessionStorage indisponível */ }
    // OPEN-01: URL com ?oc_compra=1 (abertura/hidratação de operação OC) força a seção de
    //   Lançamentos, garantindo que o RELOAD da URL reabra a mesma operação (oc_id no query).
    try {
      if (typeof window !== 'undefined') {
        const qs = new URLSearchParams(window.location.search);
        // Rota legada preservada: ?oc_compra=1 (&oc_id) reabre a operação de Compra em Lançamentos.
        /* ACESSOS-OC-02 — a OC abre na tela PROPRIA dela, nao mais na de lancamentos do rebanho. */
        if (qs.get('oc_compra') === '1') return TELA_OPERACAO_COMERCIAL;
        // FIN-MODAL-FECHO-01 item 2 — contrato genérico ?oc_id=<id> abre a Central de Operações
        // Comerciais, que localiza e abre a operação por tipo (compra hoje; venda/abate estáveis).
        if (qs.get('oc_id')) return 'operacoes-comerciais';
        /* CARTAO-VENC-FATURA-01 — o link "Abrir o cadastro do cartão" do lançamento abre a tela pedida numa aba nova (`?secao=`) */
        const secao = qs.get('secao');
        if (ehSectionConhecida(secao)) return secao;
      }
    } catch { /* URL indisponível */ }
    return 'home';
  })();
  const [section, setSection] = useState<V2Section>(sectionInicial);
  /* a aba com que Parcelamentos abre (o modal do bem abre direto em Seguros); o menu volta ao padrão */
  const [abaDosParcelamentos, setAbaDosParcelamentos] = useState<AbaDosParcelamentos>('parcelas');
  /* DRE-PAINEL-01 — o pedido "abra as Notas da Receita nesta aba", levado ao Financeiro e limpo quando ele o atende. */
  const [pedidoNotasDaReceita, setPedidoNotasDaReceita] = useState<AbaDaReceita | null>(null);
  // PR-B1-R5 — espelho da section ativa para captura sem closure stale.
  // O useEffect do flancId lê sectionRef.current ANTES de setSection('financeiro-lanc')
  // para preservar a section de ORIGEM do drill (Conferência, Visão Zoo etc.).
  const sectionRef = useRef(section);
  useEffect(() => { sectionRef.current = section; }, [section]);
  /* ⚠ A SECTION ESPELHADA PARA FORA — B-17 adendo. Ela e' estado interno e NAO vive na URL
     (conferido), entao quem navega para a OC por `window.location.assign` — o idioma que a
     compra usa desde PR-OC-ENTRYPOINT-UNIFY-01 — recarrega a pagina e perde a origem: o
     fechar cairia na Central, e o Gabriel voltaria para o resumo de OCs em vez da lista de
     onde saiu.
     ⚠ `sessionStorage` E O PRECEDENTE DA CASA para sobreviver a navegacao externa — e' o
     mesmo mecanismo do `v2:autoSection` logo acima, so' que para a ORIGEM em vez do
     destino. Chave propria para nao disputar com aquele.
     ⚠ ESPELHO, NAO FONTE: quem manda continua sendo o estado. Se o `sessionStorage` faltar
     (aba nova, modo restrito), o `oc_return` sai vazio e o fechar cai na Central — o
     comportamento de hoje, nunca um destino errado. */
  useEffect(() => {
    try { sessionStorage.setItem('v2:section', section); } catch { /* indisponivel */ }
  }, [section]);
  const mesAnterior = new Date().getMonth() === 0 ? 12 : new Date().getMonth();
  const anoMesAnterior = new Date().getMonth() === 0
    ? String(new Date().getFullYear() - 1)
    : String(new Date().getFullYear());
  const [ano, setAno] = useState(anoMesAnterior);
  const [mes, setMes] = useState(String(mesAnterior));
  const [viewMode, setViewMode] = useState<'mes' | 'periodo'>('mes');
  /* O mês do shell, já resolvido: `'0'` era o "ano inteiro" do 01b e não é um mês. */
  const mesVisivel = mes === '0' ? new Date().getMonth() + 1 : Number(mes);
  const [modo, setModo] = useState<'mes' | 'acum'>('mes');
  /* FECH-MES-SELECIONADO-01 — o mês do Fechamento, do Resumo por Atividade e do Mapa de Pastos É o ano/mês do shell (sem cópia). */
  const periodoDoFechamento = { ano, mes: mesVisivel };
  const mudarPeriodoDoFechamento = (a: string, m: number) => { setAno(a); setMes(String(m)); };
  /* RESUMO-CLIENTES-01 passo b — a aba do painel e o mês DA ESTEIRA (o da cobrança, o anterior ao de hoje; NÃO o do shell), aqui
     para sobreviverem à ida a uma etapa e à volta. `voltaAoResumoRef` = o mês da esteira de onde o operador saiu (a seta das três
     telas da etapa volta para lá); `periodoForcadoRef` = o mês que a troca de cliente deve respeitar. */
  /* GESTAO-VISTA-01 (G1, Gabriel 28/11 07:58): a área vira "Central do consultor" e a Gestão à vista é a 1ª aba (a de entrada) */
  const [abaResumo, setAbaResumo] = useState<'gestao' | 'esteira' | 'pendencias'>('gestao');
  const [mesDaEsteira, setMesDaEsteira] = useState(() => mesDaCobranca());
  const [filtroPendencias, setFiltroPendencias] = useState<string | null>(null);
  const voltaAoResumoRef = useRef<string | null>(null);
  const periodoForcadoRef = useRef<{ ano: string; mes: string } | null>(null);
  const abaAoEntrarRef = useRef<'gestao' | 'esteira' | 'pendencias' | null>(null);
  // Período do Fechamento — state global para sobreviver à navegação entre
  // seções. Default vazio; V2FechamentoPeriodo popula via calcularDefaultPeriodo
  // assim que statusPilDefault + fazendasComPecuaria carregam.
  const [periodo, setPeriodo] = useState<{ periodoInicio: string; periodoFim: string }>({
    periodoInicio: '',
    periodoFim: '',
  });
  const [intensivo, setIntensivo] = useState(false);
  const [drawerAtivo, setDrawerAtivo] = useState<string | null>(null);
  /** Origem da navegação para 'mapa-pastos': só há "voltar" quando veio do Fechamento. */
  const mapaPastosOriginRef = useRef(false);
  /* PR-V2-VOLTAR-ORIGEM-01 — de onde o operador veio ao clicar numa pendencia da faixa
     de status. null = nao veio de la, e a tela nao mostra seta (idioma de
     mapaPastosOriginRef). CONSUMIDO E ZERADO no primeiro uso: limpar em cada um dos
     dezenas de setSection do arquivo seria invasivo, e consumir basta para nao vazar
     entre navegacoes. */
  const origemPendenciaRef = useRef<V2Section | null>(null);
  /* VISAO-GERAL-02 (Gabriel 03/11/2026) — a tela aberta por um atalho da Visão Geral (cartão, tabela, atenção, atalho, bloco por
     atividade) mostra "‹ Voltar à Visão Geral" na barra do topo. Some ao voltar ou ao navegar pelo menu. */
  const [voltarAVisaoGeral, setVoltarAVisaoGeral] = useState(false);
  /* PEC-ABAS-01 — a tela de onde se veio pelas abas da Pecuária (ou pelo card "Chuvas" de Lançar movimentação): o "‹ Voltar" da barra */
  const [voltarPara, setVoltarPara] = useState<V2Section | null>(null);
  /* FECH-P2-TRAVA-AVISO-01 — a ida do pasto travado ao Valor do Rebanho: o mês com que ele abre e o pasto que a volta reabre.
     O pasto é estado (não ref): consumido, o Fechamento rerenderiza sem ele e não o reabre de novo. */
  const mesDoValorRebanhoRef = useRef<number | null>(null);
  const [voltaAoPasto, setVoltaAoPasto] = useState<string | null>(null);
  /* PASTO-CADASTRO-GEO-01 P2 — a ida da ficha do pasto (Cadastros › Pastos) ao Geo e a volta, que reabre a MESMA ficha */
  const [idaDoCadastroAoMapa, setIdaDoCadastroAoMapa] = useState<{ pastoId: string; desenhar: boolean } | null>(null);
  const [fichaDoPastoNaVolta, setFichaDoPastoNaVolta] = useState<string | null>(null);
  // Estado para edição completa de Abate/Venda vinda da Conferência.
  // Quando setado, navega para `lancamentos-zoot` e abre LancamentosTab em edit mode.
  const [abateParaEditar, setAbateParaEditar] = useState<Lancamento | null>(null);
  const [vendaParaEditar, setVendaParaEditar] = useState<Lancamento | null>(null);
  // Atalho arquitetural: entrypoint soberano de edição V2 (carrega por id).
  // Substitui setAbateParaEditar/setVendaParaEditar + setSection('lancamentos-zoot')
  // nos handlers de edição da Conferência. State legado preservado para
  // não quebrar V2LancamentosWrapper.
  const [zooEditId, setZooEditId] = useState<string | null>(null);
  // PR-B1-R2 — aba a aplicar ao abrir o LancamentoZooModal soberano. Default
  // 'dados'. Setada por `retornarAoZoo` no retorno do drill fin→zoo. Resetada
  // no onOpenChange ao fechar (não vaza para próxima abertura normal).
  const [zooAbaInicial, setZooAbaInicial] = useState<'dados' | 'custos' | 'itens' | 'auditoria'>('dados');
  // Drill filtrado vindo de EvolucaoCategoriaTab: navega para
  // 'conferencia-lancamentos' (FinanceiroTab) com subAba+ano+mês+categoria
  // +cenário pré-aplicados. Mesmo padrão do onNavigateToMovimentacao do
  // FluxoAnualTab (navegação filtrada, sem editor standalone).
  const [drillFiltro, setDrillFiltro] = useState<{
    subAba: SubAba;
    ano: string;
    mes: string;
    cenario: 'realizado' | 'meta';
    categoria: string;
    label: string;
    /* PROD-EVOLUCAO-01a — a tela de onde o drill saiu (a volta retorna a ela); sem ela, a Evolução por Categoria, como sempre */
    origem?: V2Section;
  } | null>(null);
  /* PROD-EVOLUCAO-01b — o mês que a Evolução por Categoria abre: o clicado na Evolução no Ano (ou o da volta de um drill); null = o último fechado */
  const [mesDaEvolucao, setMesDaEvolucao] = useState<{ ano: number; mes: number } | null>(null);
  // Quando um lançamento de financiamento é editado em Financeiro → Lançamentos,
  // setamos o id e trocamos para a section 'financiamentos' para abrir FinanciamentoDetalhe.
  // Voltar do detalhe externo limpa este state e retorna a 'financeiro-lanc'.
  const [financiamentoIdAlvo, setFinanciamentoIdAlvo] = useState<string | null>(null);
  /* PARC-CADEIA-01 — de onde se abriu o contrato: a volta retorna para lá (Lançamentos ou Contas a Pagar e Receber). */
  const [origemDoFinanciamento, setOrigemDoFinanciamento] = useState<V2Section>('financeiro-lanc');
  /* P152 — a regra de recorrência que abre ao chegar (selo R da Contas a Pagar e Receber; a volta é para lá) */
  const [recorrenciaIdAlvo, setRecorrenciaIdAlvo] = useState<string | null>(null);
  /* saiu de Recorrências por outro caminho (a barra lateral): a ida acabou — a próxima visita abre a lista, sem regra e sem volta */
  useEffect(() => { if (section !== 'recorrencias') setRecorrenciaIdAlvo(null); }, [section]);
  /* FECH-P2-TRAVA-AVISO-01 — fora do caminho Valor do Rebanho ⇄ Fechamento, a ida esquecida não vale mais */
  useEffect(() => {
    if (section !== 'valor-rebanho') mesDoValorRebanhoRef.current = null;
    if (section !== 'valor-rebanho' && section !== 'fechamento') setVoltaAoPasto(null);
    /* saiu do Geo por outro caminho (a barra lateral): a ida acabou; fora do cadastro, a volta pendente também */
    if (section !== 'mapa-geo-pastos') setIdaDoCadastroAoMapa(null);
    if (section !== 'config-fazendas') setFichaDoPastoNaVolta(null);
  }, [section]);
  // Quando o lápis do modal "Lançamentos do mês" da Conciliação Bancária é clicado,
  // navegamos para 'financeiro-lanc' com ano/mês do contexto e habilitamos onBack
  // para retornar a 'conciliacao'. Resetar ao redirecionar para outras sections.
  const [voltarParaConciliacao, setVoltarParaConciliacao] = useState(false);
  /* FIN-VISAO-GERAL-01 PR 5 — "Ver na lista de Lançamentos ›" da gaveta: os filtros equivalentes (à vista na barra da lista) e o
     LUGAR da Visão Geral; o Voltar da lista reabre a tela, o modal de análise e a gaveta onde estavam. Sair por outro caminho limpa. */
  const [drillDaVisaoGeral, setDrillDaVisaoGeral] = useState<FinV2DrillFilters | null>(null);
  const [retornoVG, setRetornoVG] = useState<RetornoVG | null>(null);
  useEffect(() => {
    if (section !== 'financeiro-lanc') setDrillDaVisaoGeral(null);
    if ((section !== 'fin-visao-geral' && section !== 'financeiro-lanc') || (section === 'financeiro-lanc' && !drillDaVisaoGeral)) setRetornoVG(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section]);
  const limparEdicaoAvancada = () => {
    setAbateParaEditar(null);
    setVendaParaEditar(null);
  };

  // PR-E — Redirect tático para form principal de venda/abate.
  //   - Caller dentro do V2Index (zooEditId modal) usa `redirecionarParaFormPrincipal`
  //     diretamente: set state + setSection.
  //   - Callers EXTERNOS (LancamentoDetalhe, LancamentoV2Dialog) navegam via URL
  //     `/v2?section=lancamentos-zoot&edit=<id>&tipo=<venda|abate>`. O useEffect
  //     abaixo lê os params, carrega o lançamento via useLancamento, e roteia.
  const redirecionarParaFormPrincipal = (lancamento: Lancamento) => {
    setZooEditId(null);
    if (lancamento.tipo === 'venda') setVendaParaEditar(lancamento);
    else if (lancamento.tipo === 'abate') setAbateParaEditar(lancamento);
    setSection('lancamentos-zoot');
  };

  // PR-VENDA-V2-2C-NAVEGAR — abre o Financeiro filtrado pelo ano/mês do
  // lançamento vinculado à venda. Read-only: apenas navega. Mesmo mecanismo
  // do redirecionarParaFormPrincipal (setZooEditId(null) + state + setSection).
  const abrirFinanceiroVinculado = (anoAlvo: string, mesAlvo: number) => {
    setZooEditId(null);
    setAno(anoAlvo);
    setMes(String(mesAlvo));
    setSection('financeiro-lanc');
  };

  // PR-B1-R2 — retorno fin→zoo (Opção A, memória). Chamado pelo onCloseDialog
  // de FinanceiroV2Tab quando há drillReturn pendente. Estado puro: sem
  // navigate, sem URL. Section + abaInicial + setZooEditId(...) — o mount
  // soberano <LancamentoZooModal> reabre direto no mesmo lançamento de origem
  // e na aba "Custos" (ou outra que o caller tenha pedido).
  /* ⚠ UM ESTADO, DOIS DESTINOS — e' UNIAO DISCRIMINADA, nao um objeto com campos
     opcionais. O `tab` e' tipado POR DESTINO: o Zoo nao aceita 'financeiro' e a OC nao
     aceita 'custos'. E' o TIPO que protege o drill do Zoo, nao a separacao em dois
     estados — um `ocReturn` irmao seria a terceira copia da mesma regra, e copia e' o
     que ja produziu dois defeitos nesta base (a paginacao de fornecedores corrigida num
     arquivo e esquecida no outro; o `principal/principal` corrigido na coluna e
     esquecido no cabecalho). Quem acrescentar um terceiro destino mexe AQUI e o
     compilador cobra os dois pontos de uso. */
  type DrillReturn =
    | { destino: 'zoo'; id: string; tab: 'dados' | 'custos' | 'itens' | 'auditoria'; section: V2Section }
    /* ⚠ O TIPO E' PARTE DO ENDERECO — PR-OC-VENDA-FIN-PREVISAO-01D. `abrirOperacaoOC`
       tem `tipo` com default 'compra', entao um retorno sem tipo reabria QUALQUER
       operacao como compra: a venda voltava com `oc_compra=1`, a hidratacao a recusava
       e o usuario caia em Lancamentos sem modal. Guardar o id sem o tipo era guardar
       meio endereco. */
    | { destino: 'oc'; id: string; tab: 'financeiro'; tipo: 'compra' | 'venda' | 'abate'; sub?: string };

  const retornarDoDrill = (ret: DrillReturn) => {
    if (ret.destino === 'zoo') {
      setSection(ret.section);
      setZooAbaInicial(ret.tab);
      setZooEditId(ret.id);
      return;
    }
    /* OC: `abrirOperacaoOC` ja sabe recompor a URL (oc_compra|oc_venda + oc_id + oc_aba)
       e trocar a secao. Reusar em vez de reescrever — e' a mesma funcao que a Central usa,
       e o terceiro argumento e' o mesmo que ela passa.
       ⚠ E A ORIGEM VAI JUNTO — OC-RECLASSIFICAR-ITEM-01. Sem o quarto argumento a funcao gravava
       `oc_return = sectionRef.current`, que aqui e' 'financeiro-lanc': a OC reabria, mas fechar a OC
       largava o operador no Financeiro em vez da Central (ou de onde ele a abriu). */
    /* OC-VENDA-FINANCEIRO-COMPLETO-01a-fix2 — e a SUB-ABA vai junto: abrir um lancamento pelas despesas e voltar reabre nas
       despesas, nao no extrato. */
    abrirOperacaoOC(ret.id, ret.tab, ret.tipo, origemDaVolta(window.location.search), ret.sub);
  };

  const [searchParams, setSearchParams] = useSearchParams();
  /* CHUVAS-LANCAR-01 (Gabriel 04/11/2026) — as telas de Chuvas não leem filtro de URL: o `f_*` de outra tela (o `?f_tipo=abate` das
     Operações Comerciais) não viaja com elas. Ao entrar numa delas, a barra perde os `f_*` (troca de endereço, `replace`). */
  useEffect(() => {
    if (section !== 'chuvas' && section !== 'chuvas-lancamento') return;
    const p = semFiltrosDeOutraTela(window.location.search);
    if (p) setSearchParams(p, { replace: true });
  }, [section, setSearchParams]);
  // PR-OC-NAV-01 — navegação SPA soberana da Central de Operações Comerciais (sem window.location.assign,
  //   sem sessionStorage). Abertura intencional (botão "Abrir" da Central ou link direto ?oc_id) sinaliza o
  //   modal de Compra (?oc_compra=1&oc_id) e troca a seção para Lançamentos, onde o CompraModalShell vive.
  /* ⚠ `tipo` COM DEFAULT 'compra' — PR-OC-VENDA-REABRIR-01. A compatibilidade nao e'
     cortesia: o drill do Financeiro chama `abrirOperacaoOC(ocId, 'financeiro')` sem tipo,
     e continua abrindo compra por omissao. So' a Central passa o tipo, porque so' ela sabe.
     ⚠ UM APAGA O OUTRO, como em `abrirNovaCompraOC`/`abrirNovaVendaOC`: os dois booleanos
     nao podem coexistir, e a impossibilidade e' garantida por quem ABRE. */

  /* ⚠ `retorno` — A ORIGEM VEM DE QUEM CLICA, NAO DA URL (OC-ABRIR-PERDE-ID-01). Omitido,
     vale a secao corrente (`sectionRef.current`), que e' onde o clique aconteceu. */
  const abrirOperacaoOC = useCallback((ocId: string, aba?: string, tipo: string = 'compra', retorno?: string, sub?: string) => {
    /* ── oc_return E' A ORIGEM, NAO O DESTINO (PR-OC-FIX-RETORNO-02) ─────────────
       O valor diz DE ONDE o usuario veio, para o fecho devolve-lo ao mesmo lugar. Derivar
       do DESTINO carimbava "voltar ao Financeiro" em qualquer abertura na aba financeira.

       ⚠ A PRESERVACAO CAIU — OC-ABRIR-PERDE-ID-01, 24/09/2026. Ate' aqui havia um
       `if (!p.get('oc_return'))`: um valor ja existente na URL NAO era reescrito. Ele
       transformava o parametro em CARONA — sobrevivia a aberturas seguintes e respondia
       por um clique que nunca aconteceu.
       ⚠ O ESTRAGO MEDIDO: com `oc_return=lancamentos-zoot` preso de uma abertura anterior
       (e' o que `abrirNovaVendaOC` grava quando a venda nasce em "Lancar movimentacao"),
       clicar numa OC na Central levava o usuario para "Lancar movimentacao", SEM MODAL e
       SEM TOAST — porque `fecharOperacaoOC` le' esse valor e `'lancamentos-zoot'` E' uma
       secao conhecida, enquanto `'operacoes-comerciais'` cai no fallback. A tela do clique
       nunca abriu e nada explicou por que.
       ⚠ E O MOTIVO ORIGINAL DA PRESERVACAO CONTINUA VALENDO — por isso ela virou EXPLICITA
       em vez de sumir. Na volta do drill do Financeiro, `sectionRef.current` e'
       'financeiro-lanc', e deixar a funcao adivinhar apagaria a Central de quem entrou por
       ela. Quem precisa preservar agora PASSA o valor (ver o call site do drill): a
       intencao fica escrita no chamador, que e' o unico que a conhece.
       ⚠ A MONTAGEM MORA EM `paramsAberturaOC` (src/lib/oc/paramsAberturaOC.ts): era regra
       de navegacao sem teste possivel dentro de um `useCallback`. */
    const p = paramsAberturaOC(window.location.search, {
      ocId, aba, tipo, retorno: retorno ?? sectionRef.current ?? undefined, sub,
    });
    setSearchParams(p, { replace: true });
    /* ACESSOS-OC-02 — a tela PROPRIA da operacao (so' os modais da OC), nao mais 'lancamentos-zoot'. O `oc_return` continua
       sendo a origem, e o fechar devolve o usuario a ela. */
    setSection(TELA_OPERACAO_COMERCIAL);
  }, [setSearchParams]);

  /* ⚠ QUEM DECIDE E O CAMPO QUE JA VEIO — B-17, correcao do B-16. `useLancamentos` carrega
     o elo EM LOTE (uma consulta por cliente, sem N+1) e entrega `operacaoId` em cada
     `Lancamento`, com a inconsistencia ja tratada: movimentacao ligada a mais de uma OC
     vira `null` com aviso, nunca uma escolha arbitraria. Consultar de novo no clique era
     refazer trabalho feito — e, pior, punha um `null` de ERRO DE REDE no mesmo lugar de um
     `null` de "nao tem elo".
     ⚠ A CONSULTA SOBROU PARA UMA COISA SO: descobrir o TIPO da operacao, que o
     `Lancamento` nao carrega e o `abrirOperacaoOC` precisa para escolher entre `oc_venda` e
     `oc_compra`. Ela roda SO' quando ja se sabe que ha elo — entao um erro dela nao decide
     mais nada, so' atrasa. Inferir o tipo de `l.tipo` seria adivinhar: hoje venda-de-venda
     bate 1:1, mas o abate vai ter tipo proprio e a inferencia quebraria calada.
     ⚠ SEM ELO, NADA MUDA: cai no `setZooEditId` de sempre — o caminho do lancamento avulso.
     ⚠ A ABA E 'negociacao' porque e' de la' que o numero vem: quem clicou no "i" de uma
     venda quer ver aquele lancamento, e na OC ele e' o lote. */
  const abrirEdicaoZootOuOC = useCallback(async (lanc: { id: string; operacaoId?: string | null }) => {
    if (!lanc.operacaoId) { setZooEditId(lanc.id); return; }
    const elo = await buscarOperacaoDoLancamento(lanc.id);
    abrirOperacaoOC(lanc.operacaoId, 'negociacao', elo?.tipoOperacao ?? 'venda');
  }, [abrirOperacaoOC]);
  // Fecho do modal OC: limpa os parâmetros transitórios (sem resíduo) e retorna à seção de origem.
  //   PR-OC-FIN-RETORNO-01 — aberto pelo Financeiro V2 (oc_return='financeiro-lanc') → volta ao
  //   Financeiro V2 (o restore-effect de filtros do FinanceiroV2Tab dispara no mount).
  //   PR-OC-FIX-RETORNO-02 — a Central TAMBEM registra origem agora ('operacoes-comerciais'), e ela
  //   cai aqui no fallback de propósito: o destino é o mesmo, e a lista branca segue sendo a de
  //   seções que precisam de tratamento próprio. Valor desconhecido → Central, como sempre.
  const fecharOperacaoOC = useCallback(() => {
    const retorno = new URLSearchParams(window.location.search).get('oc_return');
    /* ⚠ O TERCEIRO IRMAO — OC-ABATE-01. Fechar a OC tem de limpar os TRES, senao um
       parametro sobrevivente reabre o modal errado no proximo render.
       ⚠ A LIMPEZA MORA EM `semParamsOC` desde o ATALHOS-PRODUCAO-01 — os mesmos seis, na mesma
       ordem —, porque a saida de "Lancar movimentacao" (atalho e menu) limpa pelo MESMO caminho. */
    setSearchParams(semParamsOC(window.location.search), { replace: true });
    /* PR-OC-NAVEGACAO-RETORNO-02 — destino = seção de origem quando conhecida; fallback
       Central quando não há origem registrada.
       ⚠ A LISTA BRANCA DE DUAS SECOES CAIU — B-17 adendo, e a medicao mostrou por que: o
       "i" que o Gabriel usa mora em `conferencia-lancamentos`, que nao estava nela. Fechar
       a OC o largava na Central — preso no resumo, longe da lista de onde saiu.
       ⚠ A TROCA PRESERVA OS TRES CASOS QUE EXISTIAM: `financeiro-lanc` e `lancamentos-zoot`
       voltavam a si e continuam voltando; a Central grava `operacoes-comerciais` e cai no
       mesmo destino de antes, agora por identidade em vez de fallback. O que muda e' que
       QUALQUER origem passa a ser honrada, em vez de duas.
       ⚠ O VALOR SO' PODE SER UMA `V2Section`: quem escreve e' `sectionRef.current` (ou o
       espelho dele). Sem valor — aba nova, sessionStorage indisponivel — segue a Central. */
    setSection(ehSectionConhecida(retorno) ? retorno : 'operacoes-comerciais');
  }, [setSearchParams]);
  // PR-OC-ENTRYPOINT-COMPRA-01 — nova Compra: abre o CompraModalShell em MODO OC (?oc_compra=1, sem oc_id)
  //   direto na seção Lançamentos — mesma árvore da Central/deep-link; ausência de oc_id = criação nova.
  const abrirNovaCompraOC = useCallback(() => {
    // PR-OC-NAVEGACAO-RETORNO-02 — captura a seção de ORIGEM antes de abrir a OC, para o fecho reconduzir
    //   ao lugar onde o usuário estava (Lançamentos/Financeiro V2), em vez do destino fixo Central.
    const origem = sectionRef.current;
    const p = new URLSearchParams(window.location.search);
    p.set('oc_compra', '1');
    /* ⚠ APAGA O IRMAO. Os dois booleanos nao podem coexistir, e a impossibilidade e'
       garantida por quem ABRE — nao por convencao. Ver PR-OC-VENDA-ABA-01. */
    p.delete('oc_venda');
    p.delete('oc_abate');
    p.delete('oc_id');
    if (origem === 'financeiro-lanc' || origem === 'lancamentos-zoot') p.set('oc_return', origem);
    else p.delete('oc_return');
    setSearchParams(p, { replace: true });
    setSection(telaDaOCNova(origem));
  }, [setSearchParams]);
  /* PR-OC-VENDA-ABA-01 — espelho de `abrirNovaCompraOC`. Dois booleanos em vez de um
     `oc_tipo` porque `modoOCCompra` tem 21 leitores no LancamentosTab, e este PR nao
     pode tocar o caminho da compra.
     ⚠ DIVIDA REGISTRADA: PR-OC-PARAM-TIPO-01 troca os dois por `oc_tipo=compra|venda`,
     quando as seis abas estiverem prontas e a compra puder ser tocada. */
  const abrirNovaVendaOC = useCallback(() => {
    const origem = sectionRef.current;
    const p = new URLSearchParams(window.location.search);
    p.set('oc_venda', '1');
    p.delete('oc_compra');
    p.delete('oc_abate');
    p.delete('oc_id');
    if (origem === 'financeiro-lanc' || origem === 'lancamentos-zoot') p.set('oc_return', origem);
    else p.delete('oc_return');
    setSearchParams(p, { replace: true });
    setSection(telaDaOCNova(origem));
  }, [setSearchParams]);

  /* OC-ABATE-01 T1 — espelho de `abrirNovaVendaOC`, terceiro booleano.
     ⚠ OS TRES SE APAGAM ENTRE SI, e a impossibilidade de coexistirem e' garantida aqui,
     por quem ABRE — nao por quem le. O `LancamentosTab` tem 21 leitores de `modoOCCompra`
     e o caminho da compra segue intocado; a divida registrada em PR-OC-PARAM-TIPO-01
     (trocar os booleanos por `oc_tipo=compra|venda|abate`) agora tem um motivo a mais.
     ⚠ QUEM NAO PASSA POR AQUI CAI NO DIALOGO LEGADO, e e' assim que os 829 abates
     historicos seguem editaveis sem migracao — a substituicao e' o T3. */
  const abrirNovoAbateOC = useCallback(() => {
    const origem = sectionRef.current;
    const p = new URLSearchParams(window.location.search);
    p.set('oc_abate', '1');
    p.delete('oc_compra');
    p.delete('oc_venda');
    p.delete('oc_id');
    if (origem === 'financeiro-lanc' || origem === 'lancamentos-zoot') p.set('oc_return', origem);
    else p.delete('oc_return');
    setSearchParams(p, { replace: true });
    setSection(telaDaOCNova(origem));
  }, [setSearchParams]);

  // ID alvo lido da URL (?edit=...&tipo=...). Quando o lançamento carrega
  // pelo useLancamento, useEffect roteia. Limpa-se ao consumir.
  const [editFromUrlId, setEditFromUrlId] = useState<string | null>(null);
  const [editFromUrlTipo, setEditFromUrlTipo] = useState<'venda' | 'abate' | null>(null);
  useEffect(() => {
    const id = searchParams.get('edit');
    const tipo = searchParams.get('tipo');
    if (id && (tipo === 'venda' || tipo === 'abate')) {
      setEditFromUrlId(id);
      setEditFromUrlTipo(tipo);
      // Consome os params imediatamente — evita re-trigger em re-render.
      const next = new URLSearchParams(searchParams);
      next.delete('edit');
      next.delete('tipo');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // PR-VENDA-V2-2C-NAVEGAR-FIX-BUG1: useEffect IRMÃO para ?fano=&fmes=
  // (navegação read-only ao Financeiro filtrado por ano/mês, vindo dos mounts
  // alcançáveis do <LancamentoZooModal> fora do V2Index — LancamentoDetalhe,
  // FinanceiroCaixaTab, LancamentoV2Dialog).
  useEffect(() => {
    const fano = searchParams.get('fano');
    const fmes = searchParams.get('fmes');
    if (fano && fmes) {
      setAno(fano);
      setMes(String(Number(fmes)));
      setSection('financeiro-lanc');
      const next = new URLSearchParams(searchParams);
      next.delete('fano');
      next.delete('fmes');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // PR-VENDA-V2-FINVINC-ABRIR-POR-LANCAMENTO-B1: alvo de lançamento a abrir
  // no LancamentoV2Dialog ao chegar via ?flancId=. Consumido pelo callback
  // onLancamentoAlvoConsumido (zera após openEdit; sem timeout).
  const [flancIdAlvo, setFlancIdAlvo] = useState<string | null>(null);
  // PR-OC-FIN-EDIT-FIX-02 — marca que o alvo (flancId) veio da ação "Editar" da Programação da OC (?ocfin=1),
  //   habilitando a edição de favorecido no título OC. Consumido junto do flancId.
  const [flancOcEdit, setFlancOcEdit] = useState(false);
  // PR-B1-R2 — alvo de retorno fin→zoo (Opção A: memória, NÃO URL). Capturado
  // junto do flancId (mesmo gesto de drill). Consumido por FinanceiroV2Tab
  // onCloseDialog: V2Index decide reabrir o Zoo no `zooId` informado e na
  // aba `tab` informada. Estado puro — sem segundo navigate.
  const [drillReturn, setDrillReturn] = useState<DrillReturn | null>(null);
  useEffect(() => {
    const fl = searchParams.get('flancId');
    if (fl) {
      // PR-B1-R5 — captura ANTES de qualquer setSection. sectionRef sempre
      // reflete a section ativa no instante do consumo do flancId (origem
      // real do drill — Conferência, Visão Zoo, etc.).
      const origemSection = sectionRef.current;
      setSection('financeiro-lanc');
      setFlancIdAlvo(fl);
      setFlancOcEdit(searchParams.get('ocfin') === '1');   // PR-OC-FIN-EDIT-FIX-02 — contexto OC libera favorecido
      // PR-B1-R2 — captura do retorno (mesmo gesto de drill). Guard explícito
      // estreita rawTab para a union sem `as`. Default 'custos' se ausente
      // ou inválido (caminho principal vem de "Custos da Operação").
      const rzId = searchParams.get('returnZooId');
      const rawTab = searchParams.get('returnZooTab');
      const rzTab =
        rawTab === 'dados' || rawTab === 'custos' || rawTab === 'itens' || rawTab === 'auditoria'
          ? rawTab
          : 'custos';
      /* Dois destinos, UM ponto de captura. `returnOcId` chega do Editar da Programacao
         da OC; `returnZooId` do drill zootecnico. O Zoo tem precedencia so por ser o
         caminho antigo — na pratica os dois nunca chegam juntos, porque partem de telas
         diferentes. A OC nao carrega `section`: `abrirOperacaoOC` ja troca a secao. */
      const rocId = searchParams.get('returnOcId');
      /* Guard explicito, como o `rawTab` acima: estreita para a union sem `as`, e
         qualquer valor inesperado cai em 'compra' — o default historico. */
      /* ⚠ O ABATE ENTROU NO GUARD (ABATE-UX-01k). Sem ele, voltar do editor financeiro de
         uma OC de abate caia em 'compra' — o default historico —, e a hidratacao recusava
         com "Esta operacao nao e uma Compra", limpava os parametros e largava o operador
         em Lancamentos. E' o MESMO defeito que a venda ja pagou, e o comentario de
         `editarTitulo` ja o descrevia: um id sem tipo e' meio endereco. */
      const rocTipoBruto = searchParams.get('returnOcTipo');
      const rocTipo = rocTipoBruto === 'venda' ? 'venda' : rocTipoBruto === 'abate' ? 'abate' : 'compra';
      if (rzId) {
        setDrillReturn({ destino: 'zoo', id: rzId, tab: rzTab, section: origemSection });
      } else if (rocId) {
        setDrillReturn({ destino: 'oc', id: rocId, tab: 'financeiro', tipo: rocTipo, sub: searchParams.get('returnOcSub') ?? undefined });
      }
      const next = new URLSearchParams(searchParams);
      next.delete('flancId');
      next.delete('ocfin');
      next.delete('returnZooId');
      next.delete('returnZooTab');
      next.delete('returnOcId');
      next.delete('returnOcTipo');
      next.delete('returnOcSub');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);
  /* FOLHA-01 · PR B (D3) — o ↗ "Funcionário" do Editar lançamento chega por `?folhaFunc=<funcionário>&folhaLanc=<lançamento>`: abre a Folha ›
     Histórico da pessoa com "‹ Voltar ao lançamento", que reabre o lançamento em Lançamentos Financeiros (o `flancIdAlvo` de sempre). */
  const [folhaEntrada, setFolhaEntrada] = useState<EntradaDaFolha | null>(null);
  useEffect(() => {
    const func = searchParams.get('folhaFunc');
    if (!func) return;
    const lanc = searchParams.get('folhaLanc');
    setFolhaEntrada({
      aba: 'historico', funcionarioId: func,
      voltarAoLancamento: lanc ? () => { setFolhaEntrada(null); setFlancIdAlvo(lanc); setSection('financeiro-lanc'); } : null,
    });
    setSection('folha-pagamento');
    const next = new URLSearchParams(searchParams);
    next.delete('folhaFunc');
    next.delete('folhaLanc');
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);
  /* sair da Folha por outro caminho esquece o "voltar ao lançamento" */
  useEffect(() => { if (section !== 'folha-pagamento') setFolhaEntrada(null); }, [section]);

  const { lancamento: lancamentoFromUrl } = useLancamento(editFromUrlId);
  useEffect(() => {
    if (!lancamentoFromUrl || !editFromUrlTipo) return;
    if (lancamentoFromUrl.tipo !== editFromUrlTipo) return;
    redirecionarParaFormPrincipal(lancamentoFromUrl);
    setEditFromUrlId(null);
    setEditFromUrlTipo(null);
    // redirecionarParaFormPrincipal é estável o suficiente (setters + setSection).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lancamentoFromUrl, editFromUrlTipo]);
  // Limpa estado de edição se sair da seção `lancamentos-zoot` por qualquer
  // motivo (menu, drawer, navegação direta) — evita criação normal travada
  // em modo edição.
  useEffect(() => {
    if (section !== 'lancamentos-zoot' && (abateParaEditar || vendaParaEditar)) {
      limparEdicaoAvancada();
    }
    // drillFiltro vive em 'conferencia-lancamentos' — limpa ao sair de lá.
    if (section !== 'conferencia-lancamentos' && drillFiltro) {
      setDrillFiltro(null);
    }
  }, [section]); // eslint-disable-line react-hooks/exhaustive-deps
  const rotulo = rotuloDaSecao(section);
  const { clientes, clienteAtual, setClienteAtual, isAdmin, resumoClientes, setResumoClientes } = useCliente();
  const { fazendas, isGlobal, setFazendaAtual, fazendaAtual } = useFazenda();
  const { canEditMeta } = usePermissions();

  /* ═══ ACESSO POR PERFIL — ACESSOS-02a ═══════════════════════════════════════════════════════════════════════════════════
     O dono e' `nivelDaTela` (`src/v2/lib/acessoTelas.ts`): a marca `liberadaClientes` do menu + a matriz perfil × grupo. A rota
     so' CONSULTA, num ponto so' — a chamada unica de `renderContent()`, la' embaixo. O `AppRouter` so' monta esta tela depois de
     o cliente carregar, entao perfil e `isAdmin` ja' sao os de verdade aqui. Para o admin, nada muda. */
  const perfilAcesso = clienteAtual?.perfil ?? null;
  /* BPO-APROVACAO-01 P1: o menu e a rota sabem se o BPO está ligado no cliente (Aprovar pagamentos só existe com ele) */
  const bpoAtivo = useBpoAtivo(clienteAtual?.id);
  /* MOBILE-01 · 1ª entrega (Gabriel 29/11: D1 PWA, D2 dono primeiro) — no CELULAR a Visão geral do dono vira o app de bolso (Início ·
     Aprovar · Vencimentos · Resumo · Mais); fora dela, e no computador, nada muda. */
  const larguraDaJanela = useLarguraDaJanela();
  const noBolso = section === 'home' && larguraDaJanela < LARGURA_DO_BOLSO && !(isAdmin && resumoClientes) && !!clienteAtual
    && vaiProBolso(perfilAcesso, isAdmin);
  const semAcesso = nivelDaTela(perfilAcesso, isAdmin, section, { bpoAtivo }) === 'nao';
  /* ACESSOS-FIN-01 — ATALHO PARA TELA SEM ACESSO NAO E' OFERECIDO (a regra do 02b), agora tambem nas saidas que esta rota entrega
     por prop as telas liberadas: a tela so' desenha o botao quando recebe o callback, e quem decide se recebe e' o dono. */
  const podeAbrirTela = (s: V2Section): boolean => nivelDaTela(perfilAcesso, isAdmin, s, { bpoAtivo }) !== 'nao';
  const primeiraPermitida = primeiraTelaPermitida(perfilAcesso, isAdmin);
  /* A TELA INICIAL de quem nao tem a Visão Geral: ao entrar e ao trocar de cliente, quem esta' na 'home' cai na primeira tela
     permitida na ordem do menu (no piloto, Lançamentos Financeiros). ⚠ SO' A 'home' E' TROCADA: quem chegou a OUTRA tela sem
     acesso (endereco, parametro de URL, navegacao interna) ve^ o aviso, nunca um redirecionamento calado; e quem ja' esta' numa
     tela permitida fica nela. Sem nenhuma tela permitida, fica na 'home': a rota mostra o aviso. */
  useEffect(() => {
    if (isAdmin || !primeiraPermitida || primeiraPermitida === 'home') return;
    if (sectionRef.current === 'home') setSection(primeiraPermitida);
  }, [clienteAtual?.id, perfilAcesso, isAdmin, primeiraPermitida]);

  /* RESUMO-CLIENTES-01 passo b — entrar no "Resumo dos clientes" abre a Esteira (ou a aba que o gesto pediu). */
  useEffect(() => {
    if (!resumoClientes) return;
    setAbaResumo(abaAoEntrarRef.current ?? 'gestao');
    abaAoEntrarRef.current = null;
    voltaAoResumoRef.current = null;
  }, [resumoClientes]);

  useEffect(() => {
    if (!clienteAtual?.id) return;
    /* vindo da esteira: o mês é o da esteira, não o último fechado do cliente */
    const forcado = periodoForcadoRef.current;
    if (forcado) { periodoForcadoRef.current = null; setAno(forcado.ano); setMes(forcado.mes); return; }
    (async () => {
      const { data } = await supabase
        .from('fechamento_pastos')
        .select('ano_mes, fazendas!inner(status_operacional, tem_pecuaria)')
        .eq('cliente_id', clienteAtual.id)
        .eq('status', 'fechado')
        .eq('fazendas.status_operacional', 'ativa')
        .eq('fazendas.tem_pecuaria', true)
        .order('ano_mes', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (data?.ano_mes) {
        const [a, m] = data.ano_mes.split('-');
        setAno(a);
        setMes(String(Number(m)));
      } else {
        const hoje = new Date();
        let mes = hoje.getMonth();
        let ano = hoje.getFullYear();
        if (mes === 0) { mes = 12; ano = ano - 1; }
        setAno(String(ano));
        setMes(String(mes));
      }
    })();
  }, [clienteAtual?.id]);

  /* PR-HOME-STATUS-CHIP-NAV-01 — a faixa de status da Home e ACIONAVEL: o chip leva a
     onde a pendencia esta. A troca de fazenda vai JUNTO porque sem ela clicar no chip
     de outra fazenda estando em Global cairia na tela certa em contexto errado, e o
     operador teria de trocar a fazenda na mao — metade da navegacao.
     Fazenda nao encontrada NAO impede a navegacao: leva para a tela assim mesmo, em vez
     de o clique nao fazer nada. Idioma da busca copiado de V2FilterBar.tsx:37.
     So navega: nao corrige, nao fecha, nao reabre, nao grava. */
  const irParaPendencia = (destino: V2Section, fazendaId: string) => {
    const f = fazendas.find(x => x.id === fazendaId);
    if (f) setFazendaAtual(f);
    // A section CORRENTE, e nao o literal 'home': hoje a faixa so existe la, mas se ela
    // for reusada em outra tela a volta continua correta sem tocar neste handler.
    /* VISAO-GERAL-02 — da Visão Geral, a volta é UMA só: a da barra do topo (vale para toda tela de destino). A seta própria do
       Fechamento/Valor do rebanho (que lê `origemPendenciaRef`) não aparece junto, para não haver duas voltas na mesma tela. */
    if (section === 'home') setVoltarAVisaoGeral(true);
    else origemPendenciaRef.current = section;
    setSection(destino);
  };

  /* Volta para a origem registrada, consumindo o ref. Usado pelos dois destinos da
     faixa — sem os DOIS consumidores o ref vazaria: quem chegasse ao Valor do Rebanho
     pelo menu voltaria para a Home. */
  /* RESUMO-CLIENTES-01 passo b — a bolinha da esteira: troca o cliente (desliga o modo), põe o mês do shell = o da esteira e abre a
     tela da etapa; a seta da tela volta para a esteira, no mesmo mês. */
  const abrirEtapaDaEsteira = (clienteId: string, etapa: EtapaDaEsteira) => {
    const c = clientes.find(x => x.id === clienteId);
    if (!c) return;
    const a = mesDaEsteira.slice(0, 4); const m = String(Number(mesDaEsteira.slice(5, 7)));
    if (c.id !== clienteAtual?.id) { periodoForcadoRef.current = { ano: a, mes: m }; setClienteAtual(c); }
    else setResumoClientes(false);
    setAno(a); setMes(m);
    setDrawerAtivo(null);
    setSection(etapa === 'p1' ? 'fechamento' : etapa === 'p2' ? 'valor-rebanho' : 'conciliacao');
    voltaAoResumoRef.current = mesDaEsteira;
  };
  const voltarAoResumo = () => {
    const m = voltaAoResumoRef.current;
    voltaAoResumoRef.current = null;
    if (m) setMesDaEsteira(m);
    abaAoEntrarRef.current = 'esteira';
    setResumoClientes(true);
  };

  /* FECH-FAIXA-01 — as etapas da faixa do fechamento (Fechamento área → Valor do Rebanho → Mapa do rebanho): cada uma abre a tela dela no
     MESMO mês e fazenda (o ano/mês do shell é um só) e registra a origem, como a faixa de pendências — a seta de voltar retorna ao mesmo
     mês. Só existe a etapa que a pessoa pode abrir (ACESSOS-FIN-01: sem a tela, sem botão). */
  const etapasDoFechamento = (de: 'fechamento' | 'valor-rebanho' | 'mapa-pastos'): Partial<Record<EtapaDoFechamento, () => void>> => ({
    pastos: de !== 'fechamento' && podeAbrirTela('fechamento') ? () => { origemPendenciaRef.current = de; setSection('fechamento'); } : undefined,
    valor: de !== 'valor-rebanho' && podeAbrirTela('valor-rebanho') ? () => { origemPendenciaRef.current = de; setSection('valor-rebanho'); } : undefined,
    mapa: de !== 'mapa-pastos' && podeAbrirTela('mapa-pastos')
      ? () => { mapaPastosOriginRef.current = de === 'fechamento'; setSection('mapa-pastos'); } : undefined,
  });

  const voltarParaOrigem = (): V2Section | null => {
    const o = origemPendenciaRef.current;
    origemPendenciaRef.current = null;
    return o;
  };

  function renderContent() {
    if (section === 'home' && noBolso) return <AppDoBolso onIrPara={navegarPeloMenu} />;
    if (section === 'home') return <V2Home ano={ano} mes={mes} viewMode={viewMode} onViewModeChange={setViewMode} onIrPara={irParaPendencia} onMesChange={setMes} onAnoChange={setAno} />;
    /* Produção › Lançar › Agricultura — o lançamento de colheita, carga por carga. */
    if (section === 'lancamentos-agricultura') return <AgriColheitaTab />;
    /* Produção › Agricultura › Barter — os contratos de troca com a cooperativa. */
    if (section === 'barter-contratos') return <AgriBarterTab />;
    /* Produção › Agricultura › Estoque de Grãos — o que sobrou entre a colheita e a venda. */
    if (section === 'estoque-graos') return <AgriEstoqueGraosTab />;
    /* Executivo › DRE — a grade unica da lavoura, de fn_dre_lavoura.
       ⚠ AS DUAS CHAVES ANTIGAS CAEM AQUI (PR-DRE-LAVOURA-02): 'dre-cultura' e 'painel-safra'
       nao tem mais tela, e as telas que tinham foram apagadas. O redirect existe porque as
       chaves sobrevivem fora do nosso alcance — um favorito, um `sessionStorage['v2:section']`
       residual de quem estava numa delas quando o deploy subiu. Rota morta devolveria tela
       branca; aqui o operador cai na tela que responde a mesma pergunta. */
    if (section === 'dre' || section === 'dre-cultura' || section === 'painel-safra') {
      /* ⚠ A IDA REGISTRA A ORIGEM, como a faixa de pendências faz: sem `origemPendenciaRef` o
         `onBack` do Valor do Rebanho cairia na Home, e o operador perderia o DRE de onde saiu. O
         PERÍODO se preserva sozinho — ele mora na URL (`f_de`/`f_ate`), que esta troca não toca. */
      return <AgriDreLavouraTab onCorrigirPrecos={(a) => {
        setAno(String(a));
        origemPendenciaRef.current = section;
        setSection('valor-rebanho');
      }}
        /* CONC-SEM-CLASSIFICACAO-01 — a saída do aviso "sem plano de contas"; sem a Conciliação, o aviso só informa. */
        onIrParaConciliacao={podeAbrirTela('conciliacao') ? () => setSection('conciliacao') : undefined}
        /* DRE-PAINEL-01 — os links da leitura e do selo: Notas da Receita › A lançar (no Financeiro) e o fechamento do mês. */
        onIrParaNotasALancar={podeAbrirTela('financeiro-lanc') ? () => { setPedidoNotasDaReceita('lancar'); setSection('financeiro-lanc'); } : undefined}
        onIrParaFechamento={podeAbrirTela('fechamento') ? () => setSection('fechamento') : undefined} />;
    }
    if (section === 'painel-consultor') return (
      <PainelConsultorTab
        /* ACESSOS-FIN-01 — a seta leva a' Visão Geral: sem ela, a seta some (e nao cai calada em outra tela). */
        onBack={podeAbrirTela('home') ? () => setSection('home') : undefined}
        filtroGlobal={{ ano, mes: parseInt(mes) || new Date().getMonth() + 1 }}
        onPeriodoChange={(a, m) => { setAno(a); setMes(String(m)); }}
      />
    );
    if (section === 'auditoria-anual') return <V2AuditoriaAnual ano={ano} onAnoChange={setAno} />;
    if (section === 'conciliacao') return (
      <ConciliacaoBancariaTab
        /* RESUMO-CLIENTES-01 passo b — vindo da esteira: o mês dela e a seta de volta ao painel (props que a tela já tinha) */
        onBack={voltaAoResumoRef.current ? voltarAoResumo : undefined}
        initialAno={voltaAoResumoRef.current ? ano : undefined}
        initialMes={voltaAoResumoRef.current ? String(mesVisivel).padStart(2, '0') : undefined}
        /* ⚠ `'08'`, NÃO `8` — dívida do B-26, paga aqui. A prop é `string` e o
           `selectedMes` é comparado com `c.mes`, que nasce
           `String(m).padStart(2,'0')` (`ConciliacaoBancariaTab:183`). Um
           `Number(mes)` nunca casava: a tela abria no mês corrente em vez do mês
           da régua, calada — e o TS acusava desde sempre, na baseline. */
        onNavigateToLancamentos={(a, m) => {
          setAno(String(a));
          setMes(String(m));
          setVoltarParaConciliacao(true);
          setSection('financeiro-lanc');
        }}
      />
    );
    /* ⚠ RODADA 2 — AS ROTAS PARALELAS MORRERAM, E ESTE RAMO É A PONTE.
       `conciliacao-extrato` (a "Conciliação (novo)"), `extrato-gerencial` e
       `importacao-extratos` saíram do menu; os três caem na tela de Conciliação
       Bancária, que hoje tem tudo o que eles tinham — e o que eles nunca
       tiveram: palco do mês, vincular e lançar em massa, criar-da-linha atômico
       e enriquecer por planilha.
       ⚠ O RAMO FICA E O ITEM DE MENU É QUE SAIU: um valor residual em
       `sessionStorage 'v2:autoSection'`, um favorito antigo ou um estado salvo
       ainda chegam aqui, e sem a ponte cairiam no fallback genérico sem
       renderizar tela nenhuma. É o mesmo cuidado que a `mesa-operacional`
       registra logo abaixo.
       ⚠ O ANO E O MÊS ATRAVESSAM: quem tinha a URL salva volta ao mesmo recorte,
       não a uma tela em branco. */
    if (section === 'conciliacao-extrato' || section === 'extrato-gerencial'
        || section === 'importacao-extratos'
        /* B-36 — as duas importações avulsas viraram vizinhas do OFX na aba
           Importar; os ids seguem chegando por favorito e estado salvo. */
        || section === 'importacao-custeio-txt' || section === 'importacao-lanc-excel') return (
      <ConciliacaoBancariaTab
        /* Mesmo formato da rota principal: `'08'`, com padding. */
        onNavigateToLancamentos={(a, m) => {
          setAno(String(a));
          setMes(String(m));
          setVoltarParaConciliacao(true);
          setSection('financeiro-lanc');
        }}
      />
    );
    /* FIN-VISAO-GERAL-01 PR 3 — a Visão Geral (render-only; o modal de análise é o PR 4) */
    if (section === 'fin-visao-geral') return (
      <VisaoGeralFinanceiro retorno={retornoVG}
        /* VISAO-GERAL-03 — aberta do Início (o card Caixa): o mês e a fazenda de lá; pelo menu, o de sempre (mês vigente, a barra) */
        inicial={voltarAVisaoGeral ? inicialDaVisaoFinanceira(ano, mes, isGlobal ? null : fazendaAtual?.id ?? null) : undefined}
        onVerNaLista={(f, volta) => {
          setRetornoVG(volta);
          setDrillDaVisaoGeral({ tipo: f.tipo, anos: f.anos, meses: f.meses, statusSelecionados: f.status, fazendaId: f.fazendaId ?? undefined,
            contaOrigem: f.contaId ?? undefined, contaDestino: f.contaDestinoId ?? undefined, atividade: f.atividade ?? undefined, centro: f.centro ?? undefined, subcentro: f.subcentro ?? undefined });
          setVoltarParaConciliacao(false);
          setSection('financeiro-lanc');
        }} />
    );
    if (section === 'visao-consolidada') return (
      <VisaoConsolidadaTab clienteId={clienteAtual?.id ?? null} />
    );
    // PR-CLEANUP-MESA-CLASSIFICACAO-01 — rota 'mesa-classificacao' retirada de circulação.
    // Os arquivos da tela legada permanecem no repo (quarentena, nao remocao); o motor de
    // classificacao segue vivo servindo a aba Enriquecer da Conciliação Bancária.
    // PR-CLEANUP-REFERENCIAS-OPERACIONAIS-01 — rota 'mesa-operacional' retirada de circulação.
    // Sem este ramo, um valor residual em sessionStorage 'v2:autoSection', um estado salvo ou
    // uma URL antiga caem no fallback generico da Fase 2 — nao renderizam a tela.
    if (section === 'painel-financiamentos') return (
      <FinanciamentosPainelTab />
    );
    /* PARCELAMENTOS-01 — a tela nova (compras · consórcios · seguros); o detalhe da compra abre na tela dos Financiamentos de sempre */
    if (section === 'parcelamentos') return (
      <ParcelamentosPage key={abaDosParcelamentos} abaInicial={abaDosParcelamentos} onDetalhe={(id) => { setFinanciamentoIdAlvo(id); setSection('financiamentos'); }} />
    );
    if (section === 'financiamentos') return (
      <FinanciamentosViewV2
        initialFinanciamentoId={financiamentoIdAlvo ?? undefined}
        onVoltarParaOrigem={() => {
          setFinanciamentoIdAlvo(null);
          setSection(origemDoFinanciamento);
        }}
      />
    );
    if (section === 'saldos-mensais') return (
      <FinV2SaldosTab />
    );
    if (section === 'dividendos') return (
      <DividendosTab />
    );
    if (section === 'plano-contas') return (
      <FinV2PlanoContasTab onAbrirDividendos={() => setSection('dividendos')} />
    );
    if (section === 'safras') return (
      <FinV2SafrasTab />
    );
    /* Cadastros › Locais de estoque — onde o grão fica (EL-01). */
    if (section === 'locais-estoque') return <CadastroLocaisEstoqueTab />;
    /* Cadastros › Patrimônio — os bens ligados aos lançamentos de Investimento (PATR-01). */
    /* PATR-BEM-MODAL-02 (Chat 14:08): o seguro do bem mora na aba Seguros (dono único) — o modal do bem abre Parcelamentos › Seguros */
    if (section === 'patrimonio') return <PatrimonioTela aoAbrirSeguros={() => { setAbaDosParcelamentos('seguros'); setSection('parcelamentos'); }} />;
    /* Cadastros › Produtores — os titulares fiscais do cliente (FISCAL onda 1). */
    if (section === 'produtores') return <ProdutoresTela onIrParaContabilidade={() => setSection('contabilidade')} />;
    /* Cadastros › Contabilidade — o escritório e os contatos por área (CONTADOR-CONTATOS-01). */
    if (section === 'contabilidade') return <ContabilidadeTela />;
    /* Financeiro › Fiscal › Livro Caixa — por produtor e ano, Demonstrativo e a trava do exercício (LIVRO CAIXA F2). */
    if (section === 'livro-caixa') return <LivroCaixaTela />;
    if (section === 'rateio-admin') return (
      <FinV2RateioAdminTab />
    );
    if (section === 'fornecedores') return (
      <FinV2FornecedoresTab />
    );
    if (section === 'subcentro-aliases') return (
      <FinV2SubcentroAliasesTab />
    );
    if (section === 'contas-bancarias') return (
      <FinV2ContasTab />
    );
    /* BPO-APROVACAO-01 — a fila do aprovador (o BPO nasce desligado: sem a configuração ligada, a tela diz isso) */
    /* BPO-FUNCIONAR-01 — "Aprovar pagamentos" era a CPR aberta em "Para aprovar"; APROVAR-PAGAMENTOS-V3 (mock aprovado 24/11) — volta a ser a
       tela PRÓPRIA e enxuta do aprovador (a CPR continua sendo a lista completa, com as etapas da aprovação) */
    if (section === 'aprovar-pagamentos') return (
      <AprovarPagamentosV3 />
    );
    if (section === 'contratos') return (
      <ContratosTab />
    );

    if (section === 'recorrencias') return (
      <V2Recorrencias
        recorrenciaIdInicial={recorrenciaIdAlvo}
        onVoltarParaOrigem={() => { setRecorrenciaIdAlvo(null); setSection('contas-a-pagar-receber'); }}
      />
    );
    if (section === 'painel-periodo') return <PainelPeriodoTab />;
    /* FOLHA-01 · PR B — Financeiro › Folha de pagamento (a própria tela confere o `folha_ok`, D5) */
    if (section === 'folha-pagamento') return <FolhaTela entrada={folhaEntrada} />;
    if (section === 'contas-a-pagar-receber') return (
      <ContasPagarReceberTab
        onIntensiveToggle={setIntensivo}
        onAbrirFinanciamento={podeAbrirTela('financiamentos') ? (id) => {
          setOrigemDoFinanciamento('contas-a-pagar-receber');
          setFinanciamentoIdAlvo(id);
          setSection('financiamentos');
        } : undefined}
        onAbrirRecorrencia={podeAbrirTela('recorrencias') ? (id) => {
          setRecorrenciaIdAlvo(id);
          setSection('recorrencias');
        } : undefined}
      />
    );
    // PR-IMPORT-EXCEL-LANC-01 — passos 1-3 (ler, mapear, conferir). A gravação
    // (passo 4) entra depois, no mesmo PR; o botão fica desabilitado até lá.

    if (section === 'rateio-adm') return (
      <FinanceiroCaixaTab initialTab="rateio" hideInternalTabs  />
    );
    if (section === 'fluxo-caixa') return (
      <FinanceiroCaixaTab initialTab="fluxo" hideInternalTabs  />
    );
    if (section === 'financeiro-dashboard') return (
      <FinanceiroCaixaTab initialTab="dashboard" hideInternalTabs  modo={modo} />
    );
    if (section === 'indicadores-zoot') return (
      <V2ZootWrapper>
        {({ lancamentos, saldosIniciais }) => (
          <IndicadoresTab
            lancamentos={lancamentos}
            saldosIniciais={saldosIniciais}
          />
        )}
      </V2ZootWrapper>
    );
    if (section === 'valor-rebanho') return (
      <V2ZootWrapper>
        {({ lancamentos, saldosIniciais }) => (
          <ValorRebanhoTab
            lancamentos={lancamentos}
            saldosIniciais={saldosIniciais}
            /* FECH-FAIXA-01 — o MÊS ÚNICO do fechamento: o Valor do Rebanho lê e escreve o MESMO ano/mês do shell que o Fechamento e o
               Mapa de pastos (FECH-MES-SELECIONADO-01). A esteira e o "Preço do rebanho →" do Fechamento já põem o mês no shell. Antes só
               o ano vinha e o mês caía no de hoje (BG set/26 no Fechamento → Valor do Rebanho em nov/26). */
            periodo={periodoDoFechamento} onPeriodoChange={mudarPeriodoDoFechamento}
            etapasDoFechamento={etapasDoFechamento('valor-rebanho')}
            /* ⚠ A SETA SÓ EXISTE QUANDO HÁ ORIGEM PARA VOLTAR — VALOR-REBANHO-COMPACTO-01. O
               `onBack` era passado SEMPRE, então quem chegava pelo menu via um "voltar" que caía na
               Home: um caminho que ele não percorreu. É o mesmo idioma que a faixa de pendências já
               usa logo abaixo. */
            onBack={voltaAoResumoRef.current ? voltarAoResumo : origemPendenciaRef.current
              ? () => { const o = voltarParaOrigem(); setSection(o ?? 'rebanho-home'); }
              : undefined}
            /* FECH-TOPO-02 — vindo do Fechamento, a volta diz para onde: "← Fechamento set/26" (o mês da ida) */
            rotuloDaVolta={!voltaAoResumoRef.current && origemPendenciaRef.current === 'fechamento'
              ? `Fechamento ${mesCurto(`${ano}-${String(mesVisivel).padStart(2, '0')}`)}` : undefined}
          />
        )}
      </V2ZootWrapper>
    );
    if (section === 'evolucao') return (
      <V2ZootWrapper>
        {({ lancamentos, saldosIniciais }) => (
          <EvolucaoTab
            lancamentos={lancamentos}
            saldosIniciais={saldosIniciais}
            ocultarFiltroAno
          />
        )}
      </V2ZootWrapper>
    );
    if (section === 'conferencia-lancamentos') return (
      <V2ZootWrapper>
        {({ lancamentosTodosCenarios, removerLancamento, editarLancamento }) => (
          <FinanceiroTab
            emAppShell
            lancamentos={lancamentosTodosCenarios}
            // drillFiltro presente → filtros vêm do drill da Conferência Categoria.
            // Caso contrário, comportamento legado (ano global, status realizado).
            filtroStatusInicial={drillFiltro?.cenario ?? 'realizado'}
            filtroCategoriaInicial={drillFiltro?.categoria}
            subAbaInicial={drillFiltro?.subAba}
            /* PROD-EVOLUCAO-01a — o ano e o mês do drill CHEGAM à lista (antes iam no drillFiltro e ninguém os repassava: o selo dizia
               "mm/aaaa" e a lista abria no ano inteiro). Mês vazio = o ano. */
            filtroAnoInicial={drillFiltro?.ano}
            filtroMesInicial={drillFiltro?.mes || undefined}
            drillDownLabel={drillFiltro?.label}
            onBack={drillFiltro ? () => {
              const volta = drillFiltro.origem ?? 'evolucao-categoria';
              setDrillFiltro(null);
              setSection(volta);
            } : undefined}
            onRemover={removerLancamento}
            onEditar={editarLancamento}
            /* ACESSOS-FIN-02 — a lista recebe os lancamentos de TODOS os cenarios: quem nao ve^ meta nao a ve^ aqui. */
            motivoSemMeta={podeVerMeta(perfilAcesso, isAdmin) ? null : MOTIVO_SEM_META}
            /* ⚠ O "i" DE UMA VENDA DE OC ABRIA O MODELO MORTO — PR-OC-EDICAO-I-01. O
                `LancamentoZooModal` edita o LANCAMENTO; numa venda que nasceu de Operacao
                Comercial, o lancamento e' CONSEQUENCIA — quem manda sao os lotes, o boitel
                e o financeiro da OC. Editar la' gravava por fora de tudo que esta frente
                blindou (o realizado soberano, o denormalizado, as flags).
                ⚠ O ROTEAMENTO E POR ELO, e nao por tipo: venda avulsa continua existindo e
                continua abrindo o modal de sempre. Quem decide e' `zoo_operacao_movimentacoes`
                — ver `useOperacaoDoLancamento`.
                ⚠ ABATE JA VAI ROTEADO, e hoje isso e' inofensivo: medido, nenhum abate tem
                elo (a frente de Abates ainda nao migrou). Deixar o caminho pronto lendo o
                MESMO elo faz aquela frente herdar o roteamento sem tocar aqui — e evita que
                alguem escreva um segundo criterio quando a hora chegar. */
            onEditarAbate={(l) => abrirEdicaoZootOuOC(l)}
            onEditarVenda={(l) => abrirEdicaoZootOuOC(l)}
          />
        )}
      </V2ZootWrapper>
    );
    if (section === 'conferencia-mensal') return (
      <V2ZootWrapper>
        {() => (
          /* PROD-EVOLUCAO-01a — a Evolução no Ano do mock v4 (o v1 segue com a `FluxoAnualTab`). Todo número leva à origem. */
          <EvolucaoDoAnoTab
            onAbrirMes={(a, m) => { setAno(String(a)); setMes(String(m)); setMesDaEvolucao({ ano: a, mes: m }); setSection('evolucao-categoria'); }}
            onAbrirOrigem={(o) => {
              const mm = (m: number) => String(m).padStart(2, '0');
              const ini = o.mes ?? o.meses[0] ?? 1; const fim = o.mes ?? o.meses[o.meses.length - 1] ?? 12;
              if (o.destino === 'fech') { setAno(String(o.ano)); setMes(String(o.mes ?? fim)); setSection('fechamento'); return; }
              if (o.destino === 'oc') {
                /* as operações comerciais do tipo e do período, pelos filtros que a Central já lê da URL */
                const p = new URLSearchParams(window.location.search);
                p.set('f_tipo', o.tipo === 'compra' ? 'compra' : o.tipo === 'abate' ? 'abate' : 'venda');
                p.set('f_ini', `${o.ano}-${mm(ini)}-01`);
                p.set('f_fim', `${o.ano}-${mm(fim)}-${String(new Date(o.ano, fim, 0).getDate()).padStart(2, '0')}`);
                setSearchParams(p, { replace: true });
                setSection('operacoes-comerciais');
                return;
              }
              /* Lanç.: os lançamentos do tipo e do mês (o ano inteiro quando é o acumulado); a evolução de categoria vive em 'historico' */
              const rotuloDoTipo = o.tipo ? o.tipo.replace('_', ' ') : 'evolução de categoria';
              setDrillFiltro({
                subAba: (o.tipo ?? 'historico') as SubAba,
                ano: String(o.ano),
                mes: o.mes ? mm(o.mes) : '',
                cenario: 'realizado',
                categoria: '',
                label: `${rotuloDoTipo} · ${o.mes ? `${mm(o.mes)}/${o.ano}` : o.ano} · Realizado`,
                origem: 'conferencia-mensal',
              });
              setSection('conferencia-lancamentos');
            }}
          />
        )}
      </V2ZootWrapper>
    );
    if (section === 'meta-gmd') return (
      <MetaGmdTab ocultarFiltroAno />
    );
    // ÓRFÃO NO /v2 desde PR-UI-FECHAMENTO-CARD-MAPA-01 (19/08/2026): a única porta
    // de entrada era o card "Mapa de Pastos" do Fechamento, que apontava para cá
    // por engano e passou a apontar para 'mapa-pastos'. Não recebeu item de menu
    // porque a tela foi avaliada em runtime e considerada sem função — candidata à
    // faxina de telas do /v2. Segue acessível na tela antiga (Index.tsx:657).
    // Antes de reconectar: decidir se ela deve existir, não só como chegar nela.
    if (section === 'resumo-pastos') return (
      <ResumoPastosTab />
    );
    if (section === 'auditoria-zoot') return (
      <AuditoriaZootecnicaTab />
    );
    if (section === 'auditoria-tecnica') return (
      <AuditoriaTecnicaTab />
    );
    if (section === 'mapa-geo-pastos') return (
      /* MAPA-02a: o mapa geográfico lê o MESMO ano/mês do shell (FECH-MES-SELECIONADO-01) */
      <MapaGeoPastosTab periodo={periodoDoFechamento} onPeriodoChange={mudarPeriodoDoFechamento}
        idaDoCadastro={idaDoCadastroAoMapa}
        voltarAoCadastro={idaDoCadastroAoMapa ? () => {
          setFichaDoPastoNaVolta(idaDoCadastroAoMapa.pastoId);
          setIdaDoCadastroAoMapa(null);
          setSection('config-fazendas');
        } : undefined} />
    );
    /* LOTES-03 F1 — Produção › Lotes (lista + ficha + assistente) */
    if (section === 'lotes') return <LotesTab />;
    /* REBANHO-ORGAO-01 F3 — Produção › Declaração ao órgão */
    if (section === 'declaracao-orgao') return <DeclaracaoOrgaoTab />;
    if (section === 'mapa-pastos') return (
      <MapaPastosTab
        onBack={mapaPastosOriginRef.current ? () => { mapaPastosOriginRef.current = false; setSection('fechamento'); } : undefined}
        /* FECH-MES-SELECIONADO-01 — Fechamento, Resumo por Atividade e Mapa de Pastos leem e escrevem o MESMO ano/mês do shell. */
        periodo={periodoDoFechamento} onPeriodoChange={mudarPeriodoDoFechamento}
        etapasDoFechamento={etapasDoFechamento('mapa-pastos')}
      />
    );
    if (section === 'operacoes-comerciais') return (
      <CentralOperacoesComerciais
        initialOcId={(() => { try { return new URLSearchParams(window.location.search).get('oc_id') ?? undefined; } catch { return undefined; } })()}
        /* ⚠ ADAPTADOR EXPLICITO, e nao a funcao direto — PR-OC-VENDA-REABRIR-01D. A Central
           chama `(ocId, tipo)`; `abrirOperacaoOC` e' `(ocId, aba?, tipo?)`. Passada crua, a
           'venda' entrava como ABA, o tipo caia no default 'compra', e a hidratacao da
           compra recusava a operacao com toast, largando o usuario em Lancamentos.
           ⚠ O TSC NAO PEGA ISSO: dois parametros `string` opcionais em sequencia sao
           estruturalmente compativeis. Por isso o prop na Central passou a ser tipado com o
           contrato real — o proximo desencontro e' erro de compilacao, nao toast. */
        /* A Central e' a origem, e ela o DIZ — OC-ABRIR-PERDE-ID-01. Antes dependia de
           `sectionRef`, que so' acertava quando nenhum `oc_return` velho estava na URL. */
        onAbrirOperacao={(ocId, tipo) => abrirOperacaoOC(ocId, undefined, tipo, 'operacoes-comerciais')}
        /* OC-LISTA-LAYOUT-01 — a lista NAO cria OC (os botoes sairam): as `abrirNova*OC` seguem nos cards de "Lançar movimentação". */
      />
    );
    /* ACESSOS-OC-02 — A TELA PROPRIA DA OPERACAO COMERCIAL: o MESMO hospedeiro (`LancamentosTab`, onde vivem o estado e os tres
       modais), em modo "somente operação". Sem OC a abrir, ele chama o fecho e o usuario volta a' lista. */
    if (section === TELA_OPERACAO_COMERCIAL) return (
      <V2LancamentosWrapper
        somenteOperacao
        cenariosPermitidos={['realizado']}
        onFecharOperacaoOC={fecharOperacaoOC}
      />
    );
    if (section === 'lancamentos-zoot') return (
      <V2LancamentosWrapper
        abateParaEditar={abateParaEditar}
        vendaParaEditar={vendaParaEditar}
        cenariosPermitidos={['realizado']}
        onFecharOperacaoOC={fecharOperacaoOC}
        onNovaCompraOC={abrirNovaCompraOC}
        onNovaVendaOC={abrirNovaVendaOC}
        onNovoAbateOC={abrirNovoAbateOC}
        onReturnFromEdit={() => {
          limparEdicaoAvancada();
          setSection('conferencia-lancamentos');
        }}
        /* ACESSOS-FIN-01 — o cartao "Chuvas" so' existe com o callback (`itensVisiveis`, LancamentosTab): sem a tela, sem cartao. */
        onNavegarChuvas={podeAbrirTela('chuvas-lancamento') ? abrirChuvasComVolta : undefined}
        onNavegarMapaRebanho={() => {
          // Mesma estratégia do hub legado LancarZooHubTab:
          // seta flag em sessionStorage, FechamentoTab abre o modal ao montar.
          try {
            sessionStorage.setItem('fechamento:autoOpenMapaImport', '1');
          } catch { /* sessionStorage indisponível */ }
          setSection('fechamento');
        }}
      />
    );
    // Lançamentos META Zoo — mesma tela de Lançamentos Zootécnicos, mas travada em
    // cenário META: Realizado/Programado ficam desabilitados no seletor de Status.
    if (section === 'lancamentos-meta-zoo') return (
      <V2LancamentosWrapper
        cenarioInicial="meta"
        cenariosPermitidos={['meta']}
        onNavegarChuvas={abrirChuvasComVolta}
      />
    );
    if (section === 'chuvas') return (
      <ChuvasTab mode="analitico" onLancar={podeAbrirTela('chuvas-lancamento') ? abrirChuvasComVolta : undefined} />
    );
    if (section === 'chuvas-lancamento') return (
      <ChuvasTab mode="operacional" />
    );
    if (section === 'pastos') return (
      <PastosTab />
    );
    if (section === 'financeiro-lanc') return (
      <FinanceiroV2Tab
        onIntensiveToggle={setIntensivo}
        onAbrirFinanciamento={(id) => {
          // Ao redirecionar para Financiamentos, limpa o flag de retorno à Conciliação
          // para evitar que o "Voltar" do Detalhe → Lançamentos volte errado para Concilia.
          setVoltarParaConciliacao(false);
          setOrigemDoFinanciamento('financeiro-lanc');
          setFinanciamentoIdAlvo(id);
          setSection('financiamentos');
        }}
        onBack={drillDaVisaoGeral ? () => { setDrillDaVisaoGeral(null); setSection('fin-visao-geral'); }
          : voltarParaConciliacao ? () => {
          setVoltarParaConciliacao(false);
          setSection('conciliacao');
        } : undefined}
        drillFilters={drillDaVisaoGeral}
        lancamentoIdAlvo={flancIdAlvo}
        ocEditFavorecido={flancOcEdit}
        /* ⚠ O TIPO VAI JUNTO — OC-BOITEL-VALOR-01 · B3. Sem ele `abrirOperacaoOC` cai no
           default 'compra' e uma VENDA volta com `oc_compra=1`, que a hidratacao recusa. Era
           por isso que o link "Abrir" do modal so' aparecia em compra. */
        /* ⚠ O UNICO QUE PRESERVA, E AGORA POR ESCRITO — OC-ABRIR-PERDE-ID-01. Esta e' a
           VOLTA do drill: o usuario ja estava dentro da OC, foi ao Financeiro e volta. A
           origem verdadeira e' a de quem abriu a OC la' atras (a Central, tipicamente), e
           nao 'financeiro-lanc', que e' so' onde ele esta' de passagem. `editarTitulo`
           (AbaCompromissosOC) apaga `oc_compra` e `oc_id` e NAO toca em `oc_return` — e'
           por isso que ainda ha o que preservar aqui. */
        /* ⚠ SAIR PELO LINK LIMPA O RETORNO PENDENTE — OC-RECLASSIFICAR-ITEM-01. "Abrir →" e "corrigir na
           operação" levam a OC sem passar pelo `onClose` do modal (a tela troca e o Financeiro desmonta), e o
           `drillReturn` ficava PRESO: o proximo fechar de QUALQUER lancamento do Financeiro pulava para aquela OC. */
        /* DRE-PAINEL-01 — o "Ver notas" da leitura do DRE abre as Notas da Receita em "A lançar". */
        notasDaReceitaNaAba={pedidoNotasDaReceita}
        onNotasDaReceitaPedidoAtendido={() => setPedidoNotasDaReceita(null)}
        onIrParaProdutores={() => setSection('produtores')}
        onAbrirOperacaoOCFinanceiro={(ocId: string, tipo?: string | null) => {
          setDrillReturn(null);
          abrirOperacaoOC(ocId, 'financeiro', tipo ?? 'compra', origemDaVolta(window.location.search));
        }}
        onLancamentoAlvoConsumido={() => { setFlancIdAlvo(null); setFlancOcEdit(false); }}
        onCloseDialog={() => {
          if (drillReturn) {
            retornarDoDrill(drillReturn);
            setDrillReturn(null);
          }
        }}
      />
    );
    // Fluxo Caixa META / Lançamentos META Fin — ambos abrem a tela existente do
    // Fluxo de Caixa META (PlanejamentoFinanceiroTab), acessada via FinanceiroCaixaTab
    // já abrindo na subaba 'fluxo' com toggle META selecionado. Não usa FinanceiroV2Tab.
    if (section === 'fluxo-caixa-meta' || section === 'lancamentos-meta-fin') return (
      <FinanceiroCaixaTab
        initialTab="fluxo"
        initialFluxoCenario="meta"
        hideInternalTabs
      />
    );
    if (section === 'fechamento') return (
      <FechamentoTab
        periodo={periodoDoFechamento} onPeriodoChange={mudarPeriodoDoFechamento}
        etapasDoFechamento={etapasDoFechamento('fechamento')}
        onBack={voltaAoResumoRef.current ? voltarAoResumo : origemPendenciaRef.current
          ? () => { const o = voltarParaOrigem(); if (o) setSection(o); }
          : undefined}
        onNavigateToReclass={(filtro) => {
          if (filtro) { setAno(filtro.ano); setMes(String(filtro.mes)); }
          setSection('lancamentos-zoot');
        }}
        /* FECH-TOPO-02 (Gabriel 07/11 17:52) — "Preço do rebanho →" abre o Valor do Rebanho NO MÊS DO FILTRO desta tela (antes só o ano
           ia: a tela abria no mês atual) e com a volta "← Fechamento set/26", que retorna no mesmo mês e na mesma fazenda (o shell não muda) */
        onNavigateToValorRebanho={(filtro) => {
          setAno(filtro.ano);
          setMes(String(filtro.mes));
          mesDoValorRebanhoRef.current = filtro.mes;
          origemPendenciaRef.current = 'fechamento';
          setSection('valor-rebanho');
        }}
        /* FECH-P2-TRAVA-AVISO-01 — ida e volta: a seta do Valor do Rebanho volta ao Fechamento, que reabre o pasto */
        onReabrirValorRebanho={(alvo) => {
          setAno(alvo.ano);
          setMes(String(alvo.mes));
          mesDoValorRebanhoRef.current = alvo.mes;
          setVoltaAoPasto(alvo.pastoId);
          origemPendenciaRef.current = 'fechamento';
          setSection('valor-rebanho');
        }}
        pastoParaAbrir={voltaAoPasto}
        onPastoParaAbrirConsumido={() => setVoltaAoPasto(null)}
        /* ACESSOS-FIN-01 — "Conferência do GMD" e "Mapa de Pastos" so' se desenham com o callback (FechamentoTab): sem a tela de
           destino, sem botao. */
        onNavigateToConferenciaGmd={podeAbrirTela('conferencia-mensal') ? (filtro) => {
          setAno(filtro.ano);
          setMes(String(filtro.mes));
          setSection('conferencia-mensal');
        } : undefined}
        onNavigateToMapaPastos={podeAbrirTela('mapa-pastos') ? (filtro) => {
          setAno(filtro.ano);
          setMes(String(filtro.mes));
          mapaPastosOriginRef.current = true;
          setSection('mapa-pastos');
        } : undefined}
      />
    );
    /* PROD-EVOLUCAO-01b — o nível 2 do mock v4: o MÊS por categoria (a `EvolucaoCategoriaTab` sai do v2; ficou presa no mês corrente desde o
       c01a10e3). Abre no mês clicado na Evolução no Ano; sem mês dito, no último fechado. A volta de um drill reabre o MESMO mês. */
    if (section === 'evolucao-categoria') return (
      <EvolucaoMesTab
        key={mesDaEvolucao ? `${mesDaEvolucao.ano}-${mesDaEvolucao.mes}` : 'ultimo-fechado'}
        anoInicial={mesDaEvolucao?.ano ?? Number(ano)}
        mesInicial={mesDaEvolucao?.mes ?? null}
        onVoltar={podeAbrirTela('conferencia-mensal') ? () => setSection('conferencia-mensal') : undefined}
        onAbrirFechamento={(a, m) => { setAno(String(a)); setMes(String(m)); setSection('fechamento'); }}
        onEditarLancamento={async (id) => {
          /* com OC, a OC (a regra do "i" da lista: o elo em zoo_operacao_movimentacoes); avulso, o modal do lançamento */
          const elo = await buscarOperacaoDoLancamento(id);
          if (elo) abrirOperacaoOC(elo.operacaoId, 'negociacao', elo.tipoOperacao);
          else setZooEditId(id);
        }}
        onAbrirLancamentos={(o) => {
          const mm = String(o.mes).padStart(2, '0');
          const subAba: SubAba = o.tipo === 'reclassificacao' ? 'historico' : o.tipo;
          const rotulo = o.tipo === 'reclassificacao' ? 'evolução de categoria' : o.tipo.replace('_', ' ');
          setMesDaEvolucao({ ano: o.ano, mes: o.mes });
          setDrillFiltro({
            subAba,
            ano: String(o.ano),
            mes: mm,
            cenario: o.cenario,
            categoria: o.categoria ?? 'todas',
            label: `${rotulo} · ${mm}/${o.ano} · ${o.cenario === 'meta' ? 'Meta' : 'Realizado'}`,
            origem: 'evolucao-categoria',
          });
          setSection('conferencia-lancamentos');
        }}
      />
    );
    /* ⚠ `areas-meta` NÃO RECEBE MAIS O ANO — PR-BARRA-UNICA-01a. Medido: ela renomeia a prop
   para `anoInicial` e mantém o próprio estado — era SEMEADA, não controlada. */
    if (section === 'areas-meta') return <V2AreasMeta />;
    if (section === 'planejamento-home') return <V2PlanejamentoVisaoGeral ano={Number(ano)} mes={Number(mes)} onAnoChange={setAno} onMesChange={(m) => setMes(String(m))} />;
    if (section === 'fechamento-periodo') return <V2FechamentoPeriodo periodo={periodo} onPeriodoChange={setPeriodo} />;
    if (section === 'executive-preview') return <V2ExecutivePreview />;
    if (section === 'meta-precos') {
      if (isGlobal) {
        return (
          <div className="px-4 py-6 space-y-3">
            <h2 className="text-base font-semibold text-foreground">Preços META</h2>
            <div className="p-6 rounded-lg border border-dashed border-border text-center text-muted-foreground text-sm">
              Selecione uma fazenda específica para editar os preços da META.
            </div>
          </div>
        );
      }
      if (!canEditMeta) {
        return (
          <div className="px-4 py-6 space-y-3">
            <h2 className="text-base font-semibold text-foreground">Preços META</h2>
            <div className="p-6 rounded-lg border border-dashed border-border text-center text-muted-foreground text-sm">
              Sem permissão para editar META.
            </div>
          </div>
        );
      }
      return <MetaPrecoTab onBack={() => setSection('planejamento-home')} />;
    }
    /* ── VALIDAR — PR-VALIDAR-01 ──────────────────────────────────────────────
       ⚠ A GUARDA REPETE O MENU, e é de propósito: esconder o item impede o clique, não a
       URL. Sem ela, quem soubesse o endereço abriria a tela — e ela mostraria o que a RLS
       deixar, que é outra pergunta. Esconder E recusar não é redundância: são as duas
       metades de "isto não é para você".
       ⚠ AS TRÊS ENTRAM COMO ESTÃO, sem retrabalho: props todas opcionais, e a barra azul do
       layout já lhes dá o endereço ("Validar / …") a partir do `navGrupos`. */
    if (section === 'validar-trimestral' || section === 'validar-operacao' || section === 'validar-precos') {
      if (!isAdmin) return <V2NaoEncontrada />;
      if (section === 'validar-trimestral') return <AnaliseTrimestralTab />;
      if (section === 'validar-operacao') return <AnaliseOperacionalTab />;
      return <PrecoMercadoTab />;
    }
    if (section === 'configuracoes') return <V2Configuracoes onNavigate={setSection} />;
    if (section === 'config-clientes') return <ClientesTab />;
    if (section === 'config-bancario') return <FinV2ContasTab />;
    if (section === 'config-auditoria') return <AuditoriaTab />;
    /* ACESSOS-TELA-01 — so' admin: a secao nao tem a marca `liberadaClientes`, e a guarda unica da rota barra o resto. */
    if (section === 'config-acessos') return <AcessosTab />;
    if (section === 'config-fazendas') return (
      <V2Fazendas fichaDoPastoParaAbrir={fichaDoPastoNaVolta} onFichaDoPastoAberta={() => setFichaDoPastoNaVolta(null)}
        /* sem acesso ao Geo pastos, sem o botão (ACESSOS-FIN-01: sem a tela de destino, sem botão) */
        aoAbrirPastoNoMapa={podeAbrirTela('mapa-geo-pastos') ? (pastoId, desenhar) => { setIdaDoCadastroAoMapa({ pastoId, desenhar }); setSection('mapa-geo-pastos'); } : undefined} />
    );
    if (section === 'rebanho-home') return (
      /* ⚠ AS DUAS PROPS QUE FALTAVAM — PR-SELETOR-PERIODO-02. Esta montagem passava `ano` e
         `mes` sem os respectivos `onChange`, e ambos eram opcionais na tela: o seletor de lá
         caía no modo NÃO-CONTROLADO, escrevia na URL e a tela seguia lendo props que ninguém
         atualizava. Clicar num mês na Visão Geral do Rebanho não mudava o dado. Agora o
         período é uma prop obrigatória, e o compilador não deixa a omissão voltar. */
      <V2VisaoGeralRebanho
        periodo={{
          de: { ano: Number(ano), mes: viewMode === 'periodo' ? 1 : mesVisivel },
          ate: { ano: Number(ano), mes: mesVisivel },
        }}
        onPeriodoChange={(p) => {
          setAno(String(p.de.ano));
          setMes(String(p.ate.mes));
          setViewMode(p.de.mes === p.ate.mes && p.de.ano === p.ate.ano ? 'mes' : 'periodo');
        }}
      />
    );

    // ── Placeholders "Em construção" (PR Reorganização Sidebar) ──
    // Rotas existem no menu mas ainda não têm componente dedicado.
    // Substituir pelo wrapper real numa PR posterior.
    const PLACEHOLDERS: Partial<Record<V2Section, string>> = {
      // 'lancamentos-meta-zoo' implementado acima — abre LancamentosTab com cenarioInicial='meta'
      // 'lancamentos-meta-fin' / 'fluxo-caixa-meta' implementados acima — abrem FinanceiroCaixaTab em fluxo+meta
      'dre-executivo':        'DRE Executivo',
      'divergencias':         'Divergências',
      'logs':                 'Logs',
      'validacoes':           'Validações',
    };
    if (PLACEHOLDERS[section]) {
      const titulo = PLACEHOLDERS[section]!;
      return (
        <div className="px-4 py-6 space-y-3 max-w-3xl mx-auto">
          <h2 className="text-base font-semibold text-foreground">{titulo}</h2>
          <p className="text-sm text-muted-foreground">Em construção — esta seção será implementada em breve.</p>
          <div className="p-8 rounded-lg border border-dashed border-border text-center text-muted-foreground text-sm">
            🚧 Tela em desenvolvimento.
            <br />
            <span className="text-xs">Reorganização da sidebar — fase preparatória.</span>
          </div>
        </div>
      );
    }
    const labels: Record<string, string> = {
      financeiro: 'Financeiro', rebanho: 'Rebanho',
      movimentacoes: 'Movimentações', indicadores: 'Indicadores',
      'meta-cenario': 'Cenário META', 'meta-metas': 'Metas Mensais',
      'painel-consultor': 'Painel Consultor', configuracoes: 'Configurações',
    };
    const isPlan = ['meta-cenario', 'meta-metas', 'painel-consultor'].includes(section);
    return (
      <div className="px-4 py-6 space-y-3">
        <h2 className="text-base font-semibold text-foreground">{labels[section] ?? section}</h2>
        <p className="text-sm text-muted-foreground">
          {isPlan
            ? 'Módulo de planejamento — edição de META exclusiva nesta seção (Fase 2).'
            : 'Tela existente integrada aqui na Fase 2, sem modificação.'}
        </p>
        <div className="p-6 rounded-lg border border-dashed border-border text-center text-muted-foreground text-sm">
          Conteúdo integrado na Fase 2.
          <br />
          <span className="text-xs">Tela original continua em / sem alteração.</span>
        </div>
      </div>
    );
  }

  /* ACESSO-UM-CLIENTE-01 — o cliente aparece SEMPRE (com um só, travado: o `ClienteSelector` decide o desenho) */
  const clienteSelector = clientes.length > 0 ? <ClienteSelector /> : undefined;
  /* RESUMO-CLIENTES-01 — no "Resumo dos clientes" (só admin) nenhuma tela de cliente é montada (o desenho das seções não roda), o
     seletor de fazenda some e o menu do cliente vira a aba do painel. */
  const modoResumo = isAdmin && resumoClientes;
  const fazendaSelector = fazendas.length > 1 && !modoResumo ? <FazendaSelector /> : undefined;
  const abaDoPainel = (id: 'gestao' | 'esteira' | 'pendencias', rotuloAba: string) => (
    <button key={id} type="button" data-testid={`aba-${id}`} onClick={() => { setAbaResumo(id); if (id === 'esteira') setFiltroPendencias(null); }}
      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium text-left ${abaResumo === id
        ? 'bg-primary-foreground/15 text-primary-foreground' : 'text-primary-foreground/70 hover:bg-primary-foreground/10 hover:text-primary-foreground'}`}>
      <span className="min-w-0 truncate">{rotuloAba}</span>
    </button>
  );
  const menuDoPainel = modoResumo ? <>{abaDoPainel('gestao', 'Gestão à vista')}{abaDoPainel('esteira', 'Esteira do mês')}{abaDoPainel('pendencias', 'Pendências')}</> : undefined;
  const painelDoResumo = abaResumo === 'gestao'
    ? <GestaoAVista escopo="consultor" nomeDoCliente={(id) => clientes.find((c) => c.id === id)?.nome ?? null} />
    : abaResumo === 'esteira'
    ? <EsteiraDoMes mes={mesDaEsteira} onMes={setMesDaEsteira} clientes={clientes} onAbrirEtapa={abrirEtapaDaEsteira}
        onVerPendencias={(id) => { setFiltroPendencias(id); setAbaResumo('pendencias'); }} />
    : <ResumoClientesPainel filtroCliente={filtroPendencias} onLimparFiltro={() => setFiltroPendencias(null)} />;
  const avisoDoConsultor = isAdmin ? (modoResumo
    ? <span className="shrink-0" style={{ width: LARGURA_DO_AVISO }} aria-hidden />
    : <AvisoPendenciasCliente cliente={clienteAtual ? { id: clienteAtual.id, nome: clienteAtual.nome } : null}
        onVerNoResumo={() => { setDrawerAtivo(null); setFiltroPendencias(clienteAtual?.id ?? null); abaAoEntrarRef.current = 'pendencias'; setResumoClientes(true); }} />) : undefined;

  /* ⚠ SAIR DE "LANCAR MOVIMENTACAO" COM OC ABERTA LIMPA OS `oc_*` — ATALHOS-PRODUCAO-01, decisao do
     Gabriel. Pelo menu e pelo atalho, o mesmo limpador do fechar da OC (`semParamsOC`). Sem isto,
     os parametros sobreviviam e reabriam o modal sozinho na volta. */
  function limparOCAoSairDoLancar(para: V2Section) {
    if (saiDoLancarComOC(sectionRef.current, para, window.location.search)) {
      setSearchParams(semParamsOC(window.location.search), { replace: true });
    }
  }

  /* O clique do atalho da barra — a mesma via do antigo "Ver Operações Comerciais": o V2Index troca
     a secao; a barra so' avisa qual. */
  function irPeloAtalho(s: SecaoAtalhoProducao) {
    if (s !== section) setVoltarPara(section);
    limparOCAoSairDoLancar(s);
    setSection(s);
  }
  /* PEC-ABAS-01 — o card "Chuvas" de Lançar movimentação abre a planilha com a volta para lá */
  function abrirChuvasComVolta() {
    setVoltarPara(section);
    setSection('chuvas-lancamento');
  }

  /* ⚠ OS ATALHOS DIRETOS DA SIDEBAR ("Visao Geral", "Configuracoes") E A BARRA DO CELULAR TAMBEM SAO
     MENU LATERAL, e iam direto a `setSection` — escapavam da limpeza. Passam por aqui, e so' ganham
     isso: nada mais do `handleSelect` (drawer, intensivo, origem do mapa) muda para eles. */
  function navegarPeloMenu(s: V2Section) {
    voltaAoResumoRef.current = null;
    setVoltarAVisaoGeral(false);
    setVoltarPara(null);
    limparOCAoSairDoLancar(s);
    setAbaDosParcelamentos('parcelas');
    setSection(s);
  }

  function handleSelect(s: V2Section) {
    voltaAoResumoRef.current = null;
    setVoltarAVisaoGeral(false);
    setVoltarPara(null);
    limparOCAoSairDoLancar(s);
    setSection(s);
    setDrawerAtivo(null);
    setIntensivo(false);
    // Chegar pelo menu apaga a origem: sem isto, Fechamento → Mapa → menu → Mapa
    // traria a seta de volta apontando para um Fechamento de onde o operador não veio.
    mapaPastosOriginRef.current = false;
  }

  /* Seções em app-shell: a <section> não rola, o scroll vive dentro da aba.
     Ver o comentário no JSX da <section> para o porquê.
     ⚠ VIROU LISTA NA TERCEIRA, como o próprio comentário mandava — ZOOT-LISTA-02. Um
     terceiro `||` já seria a forma de nunca mais alguém notar o padrão. Entrar aqui é a
     única coisa que uma seção nova precisa fazer para que a altura pare de vir de
     `calc(100vh - N)` chutado e passe a vir do flex. */
  /* ⚠ 'financiamentos' ENTROU (PR-PARC-04b): a lista pedia altura com um
     `calc(100dvh - Npx)` que so' acertava enquanto a `V2FilterBar` coubesse em uma
     linha — ela e' `flex-wrap` e vira duas em janela estreita, e ai' a tela nascia
     mais alta que a area util e a section rolava. Com a secao no app-shell o PAI da'
     a altura e a tela deixa de conhecer numero magico. */
  /* ⚠ ESTA LISTA É O QUE DÁ ALTURA À PÁGINA, e sem ela nenhum `sticky` interno gruda. Fora
     dela o `<section>` entra com `overflow-auto` e o filho SEM altura: o `h-full` da tela não
     tem referência, a página inteira cresce, e quem rola é o `<section>` — então o cabeçalho
     "fixo" de qualquer lista interna sobe junto. Foi o caso da colheita
     (`lancamentos-agricultura`), que nasceu escrita para app-shell e estava fora da lista. */
  /* MAPA-02a: 'mapa-geo-pastos' — o mapa vai até a base da janela (a altura vem do pai flex, nunca de altura fixa) */
  const SECOES_APP_SHELL = new Set(['conciliacao', 'mapa-pastos', 'mapa-geo-pastos', 'conferencia-lancamentos', 'financiamentos', 'parcelamentos', 'recorrencias', 'lancamentos-agricultura', 'barter-contratos', 'contas-a-pagar-receber', 'config-acessos',
    /* FIN-VISAO-GERAL-01 PR 3 — a Visão Geral tem blocos de altura fixa e nada rola na página: a altura vem do pai */
    'fin-visao-geral',
    /* FORN-01b — a lista de Fornecedores vai até o fim da tela: a altura vem do pai, não de `calc(100dvh-120px)` */
    /* PATR-01 — a lista de bens vai até o fim da tela (a altura vem do pai) */
    'patrimonio',
    /* FOLHA-01 · PR B — a lista e a ficha da Folha vão até o fim da tela (a altura vem do pai) */
    'folha-pagamento',
    /* FISCAL onda 1 — a lista e a ficha dos produtores vão até o fim da tela (a altura vem do pai) */
    'produtores',
    /* CONTADOR-CONTATOS-01 — os contatos vão até o fim da tela (a altura vem do pai) */
    'contabilidade',
    /* LIVRO CAIXA F2 — a tabela dos meses rola por dentro (cabeçalho e Total presos): a altura vem do pai */
    'livro-caixa',
    /* BPO-NOMES-LARGURA-01 — Aprovar pagamentos usa a área inteira, como Lançamentos: a altura vem do pai e a lista vai até o fim */
    'aprovar-pagamentos',
    /* REBANHO-ORGAO-01 F3 (Gabriel 28/11 12:31: "a tela ainda rola") — a Declaração tem a linha dos passos, a tabela que rola por dentro
       (cabeçalho e Total presos) e a coluna de cards: a altura vem do pai, a página não cresce */
    'declaracao-orgao',
    'fornecedores']);
  const appShell = modoResumo || SECOES_APP_SHELL.has(section);
  const atualizando = useAtualizando();

  return (
    <div className="h-screen bg-corpo overflow-hidden flex">

      {/* SIDEBAR (desktop) — chrome lateral, oculto no mobile via className */}
      {!intensivo && (
        <V2Sidebar
          activeSection={section}
          onNavigate={navegarPeloMenu}
          drawerAtivo={drawerAtivo}
          onDrawerToggle={setDrawerAtivo}
          clienteSelector={clienteSelector}
          fazendaSelector={fazendaSelector}
          menuDoPainel={menuDoPainel}
          recolhida={barraLateral.recolhida}
          onAlternarRecolhida={barraLateral.alternar}
          className="hidden md:flex"
        />
      )}

      {/* MAIN COLUMN — chrome superior + conteúdo único + drawer overlay */}
      <div className="flex-1 min-w-0 flex flex-col relative">

        {/* HEADER MOBILE — o logo AGROinBLUE (MARCA-PADRAO-01) + seletores (oculto em desktop) */}
        <div className="md:hidden flex items-center justify-between px-3 py-2 bg-primary text-primary-foreground shrink-0 shadow-sm no-print">
          <LogoAgroinblue variante="compacto" fundo="escuro" alturaPx={18} className="shrink-0" />
          <div className="flex items-center gap-1">
            {clientes.length > 0 && (
              <div className="[&_button]:text-xs [&_button]:h-7 [&_button]:bg-primary-foreground/10 [&_button]:text-primary-foreground [&_button]:border-0">
                <ClienteSelector />
              </div>
            )}
            {fazendas.length > 1 && (
              <div className="[&_button]:text-xs [&_button]:h-7 [&_button]:bg-primary-foreground/10 [&_button]:text-primary-foreground [&_button]:border-0">
                <FazendaSelector />
              </div>
            )}
          </div>
        </div>

        {/* ⚠ BARRA ÚNICA — PR-BARRA-UNICA-01a. Aqui morava a `V2FilterBar`: uma fita de
            ano/mês igual nas 58 seções, alimentando um estado que — medido — só CINCO telas
            liam de verdade; vinte e quatro recebiam apenas o valor inicial e vinte e nove
            não recebiam nada e mesmo assim exibiam o seletor. Um controle que a maioria das
            telas ignora ensina que ele não faz nada, e foi por isso que cada tela acabou
            criando o seu ao lado — o filtro duplo que este envelope veio desmontar.
            ⚠ O QUE FICA É O ENDEREÇO: "Grupo / Tela", com os rótulos saindo do MESMO
            `navGrupos` que desenha o menu. O período passou a ser da tela. */}
        {/* ⚠ O ATALHO SO' EXISTE NAS TRES TELAS DE PRODUCAO — ATALHOS-PRODUCAO-01 (mock opcao A).
            `bg-card` para ler sobre a barra azul. ABAIXO DE md ELE SOME (`hidden md:inline-flex`):
            tres rotulos nao cabem numa barra de 32px no celular, e a regra e' nao quebrar a barra em
            duas linhas. */}
        <BarraSecao area={modoResumo ? 'Central do consultor' : rotulo.area} secao={modoResumo ? (abaResumo === 'gestao' ? 'Gestão à vista' : abaResumo === 'esteira' ? 'Esteira do mês' : 'Pendências') : rotulo.secao}
          aviso={avisoDoConsultor}
          voltar={voltarAVisaoGeral && section !== 'home' && !modoResumo
            ? { rotulo: 'Voltar à Visão Geral', onVoltar: () => { setVoltarAVisaoGeral(false); setSection('home'); } }
            /* PEC-ABAS-01 — nas abas da Pecuária e na planilha de Chuvas, a volta para a tela de onde se veio */
            : voltarPara && voltarPara !== section && TELAS_COM_VOLTA.includes(section) && !modoResumo
              ? { rotulo: 'Voltar', onVoltar: () => { const o = voltarPara; setVoltarPara(null); limparOCAoSairDoLancar(o); setSection(o); } }
              : undefined}
          reservarVoltar={TELAS_COM_VOLTA.includes(section) && !modoResumo}
          atalho={(() => {
            if (modoResumo) return undefined;
            /* ACESSOS-02a — sem acesso a' tela, nenhum atalho para as vizinhas. */
            if (semAcesso) return undefined;
            /* FIN-VISAO-GERAL-01 PR 3 — na Visão Geral, a barra leva os filtros dela: Contas · Fazenda · Safra · Atividade */
            if (section === 'fin-visao-geral') return <FiltrosBarraVG />;
            const ativa = secaoDoAtalho(section);
            /* ACESSOS-OC-02 (M7) — atalho para tela sem acesso nao e' oferecido: so' as opcoes que a pessoa abre; sobrando so' a
               propria tela, a faixa some. Para o admin, as tres de sempre. */
            const opcoes = opcoesDoAtalho((s) => nivelDaTela(perfilAcesso, isAdmin, s, { bpoAtivo }) !== 'nao');
            return ativa && opcoes.length > 1 ? (
              <Segmentado altura={22} valor={ativa} onEscolher={irPeloAtalho}
                opcoes={opcoes} className="hidden bg-card md:inline-flex" />
            ) : undefined;
          })()} />

        {/* SUB-NAV FINANCEIRO — desktop apenas */}
        {/* ACESSOS-FIN-01 — "Fluxo Caixa" passou a ser tela liberada, e a faixa oferecia tres vizinhas que nao sao: so' entram as
            telas que a pessoa abre (`SUBNAV_FINANCEIRO.filter`), e sobrando so' a propria a faixa some — a regra do atalho de
            Producao. Para o admin, as quatro de sempre. */}
        {!semAcesso && !modoResumo && SUBNAV_FINANCEIRO.some((o) => o.id === section)
          && SUBNAV_FINANCEIRO.filter((o) => podeAbrirTela(o.id)).length > 1 && (
          <div className="hidden md:flex shrink-0 items-center gap-1 px-4 py-1.5 border-b border-border bg-background" data-testid="subnav-financeiro">
            <span className="text-[11px] font-bold text-foreground mr-2">Financeiro</span>
            {SUBNAV_FINANCEIRO.filter((o) => podeAbrirTela(o.id)).map(({ id, label }) => (
              <button
                key={id}
                onClick={() => setSection(id)}
                className={`px-2.5 py-0.5 rounded text-[11px] transition-colors ${
                  section === id
                    ? 'bg-primary text-primary-foreground font-semibold'
                    : 'text-muted-foreground hover:bg-muted'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {/* SCROLL — chamada ÚNICA de renderContent().
            App-shell (desktop): a section deixa de rolar (overflow-hidden) para o scroll
            viver dentro da aba (Enriquecer = lista; Importar/Conciliação = wrapper;
            Mapa de Pastos = corpo da tabela). No mobile mantém overflow-auto (fallback
            empilhado).

            Sem isto, a tela que pede height:100% mede contra um pai sem altura, o
            `flex-1 min-h-0` interno não tem contra o que se medir e o `overflow-y-auto`
            da tabela nunca vira scroller: quem rola é a section inteira, e o `sticky`
            do cabeçalho gruda no topo de uma tabela que está saindo de cena junto.

            SEGUNDA seção neste padrão. A TERCEIRA não deve virar um terceiro `||` —
            vira lista de seções (Set/array) consultada aqui. */}
        {/* UI-ATUALIZANDO-01 — a tela já aberta relendo clientes/fazendas: o véu cobre SÓ a área da tela (o menu e a barra ficam
            nítidos). O embrulho `relative` é só a âncora do véu: ele repassa o flex-1/min-h-0 e a coluna à section, que não muda. */}
        <div className="relative flex min-h-0 min-w-0 flex-1 flex-col" aria-busy={atualizando || undefined}>
        <section className={
          appShell
            ? "flex-1 min-h-0 min-w-0 overflow-auto md:overflow-hidden md:flex md:flex-col bg-corpo"
            : intensivo
              ? "flex-1 min-h-0 w-full overflow-auto bg-corpo"
              : "flex-1 min-h-0 min-w-0 overflow-auto"
        }>
          <div className={
            appShell
              ? "w-full min-w-0 pb-16 md:pb-0 md:flex-1 md:min-h-0 md:flex md:flex-col"
              /* UI-TABELA-ROLA-01 P1 (Gabriel 15:42) — a seção FORA do app-shell também ganha ALTURA (md:h-full): a tela escrita para
                 rolar por dentro (h-full → flex-1 min-h-0 overflow-auto, cabeçalho e total sticky) tem referência e a página não cresce
                 (era o caso de Contas bancárias, Config › Bancário, Visão consolidada, Evolução no ano, PC-100, Painel financiamentos).
                 A tela que CRESCE de propósito segue rolando: o que passa de uma caixa sem corte rola no <section> (overflow-auto). */
              : "w-full min-w-0 pb-16 md:pb-0 md:h-full"
          }>
            {/* ⚠ A GUARDA DA ROTA, NUM PONTO SO' — ACESSOS-02a. Qualquer `section` com nivel 'nao' para a pessoa (endereco
                digitado, parametro de URL, `sessionStorage`, navegacao interna de outra tela) desenha o aviso, NUNCA a tela. */}
            {modoResumo ? painelDoResumo : semAcesso ? (
              <V2SemAcesso primeira={primeiraPermitida
                ? { rotulo: rotuloDaSecao(primeiraPermitida).secao, ir: () => navegarPeloMenu(primeiraPermitida) }
                : null} />
            ) : renderContent()}
          </div>
        </section>
        <VeuAtualizando ativo={atualizando} />
        </div>

        {/* Drawer overlay desktop — ancorado no MAIN (relative). No mobile drawerAtivo
            sempre é null (V2MobileNav não dispara onDrawerToggle), então retorna null. */}
        <V2ContextDrawer
          grupoAtivo={modoResumo ? null : drawerAtivo}
          activeSection={section}
          onSelect={handleSelect}
          onClose={() => setDrawerAtivo(null)}
        />
      </div>

      {/* MOBILE BOTTOM NAV — fixed bottom-0 + md:hidden internos no componente */}
      {!noBolso && <V2MobileNav activeSection={section} onNavigate={navegarPeloMenu} />}

      {/* Atalho arquitetural: modal soberano de edição zoo. Disponível em
          qualquer section. Carrega pelo lancamento.id — fazendaAtual não é
          fonte. Substitui navegação para 'lancamentos-zoot' nos handlers. */}
      {zooEditId && (
        <LancamentoZooModal
          /* A mesma funcao que a Central usa — um jeito so' de abrir a OC. */
          onAbrirOperacao={(ocId, tipo) => abrirOperacaoOC(ocId, 'negociacao', tipo)}
          open
          onOpenChange={(o) => { if (!o) { setZooEditId(null); setZooAbaInicial('dados'); } }}
          lancamentoId={zooEditId}
          abaInicial={zooAbaInicial}
          onEditSuccess={() => setZooEditId(null)}
          onAbrirNoFormPrincipal={redirecionarParaFormPrincipal}
          onAbrirFinanceiroVinculado={abrirFinanceiroVinculado}
          onAbrirLancamentoFin={(id: string) => {
            // PR-B1-R3-FIX — cabear o caminho do mount soberano via
            // setSearchParams (já no escopo do V2Index, L358). Mesma forma
            // de entrada do drill que o LancamentoDetalhe usa (3 params),
            // consumida pelo useEffect L399 com replace:true.
            //   - NÃO usa navigate (não existe useNavigate no V2Index).
            //   - NÃO seta 'section' na URL (section é state, não searchParam).
            //   - replace:true preserva coerência com o useEffect que limpa.
            const next = new URLSearchParams(searchParams);
            next.set('flancId', id);
            next.set('returnZooId', zooEditId);
            next.set('returnZooTab', 'custos');
            setSearchParams(next, { replace: true });
          }}
        />
      )}

    </div>
  );
}
