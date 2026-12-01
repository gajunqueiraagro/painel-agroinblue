import { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { usePastos, pastosMudaramPorFora, type Pasto } from '@/hooks/usePastos';
import { useFazenda } from '@/contexts/FazendaContext';
import { usePermissions } from '@/hooks/usePermissions';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { formatNum } from '@/lib/calculos/formatters';
import { formatAnoMes } from '@/lib/dateUtils';
import { ERROS_REGENERAR, somarFamilias, type FalhaLote, type LoteRelatorio } from '@/lib/pastos/regenerarArea';
import { Button } from '@/components/ui/button';
import { FichaDoPasto } from '@/components/pastos/FichaDoPasto';
import { Switch } from '@/components/ui/switch';
import { Plus, MapPin, AlertTriangle, History, CheckCircle, MoreHorizontal } from 'lucide-react';
import { Ajuda } from '@/components/ui/ajuda';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import { ListaDosPastos } from '@/components/pastos/ListaDosPastos';
import { useFichaDosPastos } from '@/hooks/useFichaDosPastos';
import { hojeLocal } from '@/lib/datas/hojeLocal';
import { useAreaDosPastosNoMes } from '@/lib/pastos/areaDoPastoNoMes';
import { GruposDePastejo, useGruposDePastejo } from '@/components/pastos/GruposDePastejo';
import { AreasDosPastos } from '@/components/pastos/AreasDosPastos';
import { ArrumarPiquetesDialog, DesfazerPiquetesDialog, podeVirarPiquete, rodadaDoPai } from '@/components/pastos/ArrumarPiquetesDialog';
import { usePastoGeometrias } from '@/hooks/usePastoGeometrias';
import { useCliente } from '@/contexts/ClienteContext';
import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { arrayMove } from '@dnd-kit/sortable';

/* PASTO-FICHA-01 PR B — o "Editar Pasto" de antes (PastoForm, com o UPDATE direto em `pastos`) SAIU: o "+ Novo" e o lápis abrem a
   FICHA do pasto (`FichaDoPasto`), que grava pelos escritores do banco com prévia. */
/**
 * PR-FIX-PASTOS-RODAPE-01 — lê a área da MATRÍCULA do cadastro da fazenda.
 *
 * Antes daqui saía a soma das SEIS colunas de família de fazenda_cadastros. Elas não
 * são editáveis por tela nenhuma desde o 77cec994 — o dono do produto as classificou
 * como lixo, e a CadastrosTab legada perdeu os campos no 26217942. Eram números
 * congelados que ninguém mantém, e o rodapé acusava divergência contra dado morto:
 * na Retiro Agricultura dizia "68,67 ha a menos nos pastos" enquanto a aba Cadastro,
 * ao lado, mostrava diferença zero.
 *
 * A referência viva é `area_total_ha`, digitada na aba Cadastro desde o 3576814f.
 *
 * Validação de forma em runtime porque a linha vem sem tipo (types.ts defasado).
 * null quando não há cadastro ou o valor não é numérico: ausência de dado NÃO é
 * zero, e o rodapé precisa distinguir "matrícula não informada" de "zero hectares".
 */
function lerMatriculaCadastro(bruto: unknown): number | null {
  if (typeof bruto !== 'object' || bruto === null) return null;
  const linha: Record<string, unknown> = Object.fromEntries(Object.entries(bruto));
  const v = Number(linha['area_total_ha']);
  return Number.isFinite(v) ? v : null;
}

/**
 * PR-FIX-PASTOS-RODAPE-02 — a matrícula foi CONFERIDA contra o documento?
 *
 * As 12 fazendas herdaram em area_total_ha o resíduo do cálculo antigo, e
 * matricula_conferida_em está NULL em todas. Sem esta leitura o rodapé pintava
 * "confere" de verde comparando contra número que ninguém conferiu — exatamente o
 * defeito que a coluna foi criada para impedir na aba Cadastro (20260904120000).
 *
 * Mesma disciplina de validação em runtime: a linha vem sem tipo.
 */
function lerMatriculaConferida(bruto: unknown): boolean {
  if (typeof bruto !== 'object' || bruto === null) return false;
  const linha: Record<string, unknown> = Object.fromEntries(Object.entries(bruto));
  const v = linha['matricula_conferida_em'];
  return typeof v === 'string' && v.trim() !== '';
}

/** PASTO-CADASTRO-GEO-01 P2 — a volta do Geo reabre a MESMA ficha (`fichaInicial`, uma vez) e o "Ver/editar no mapa" da ficha leva ao Geo
 *  (`aoAbrirPastoNoMapa`; quem não passa — o CadastrosTab antigo — fica sem o botão). */
export interface PastosTabProps {
  hostBarra?: HTMLElement | null;
  /** CADASTRO-PASTOS-LAYOUT: dentro da ficha da fazenda — sem recuo lateral nem de topo (a régua das outras abas), a barra no topo do miolo */
  semRecuo?: boolean;
  fichaInicial?: string | null;
  onFichaInicialAberta?: () => void;
  aoAbrirPastoNoMapa?: (pastoId: string, desenhar: boolean) => void;
}
export function PastosTab({ hostBarra, semRecuo = false, fichaInicial = null, onFichaInicialAberta, aoAbrirPastoNoMapa }: PastosTabProps = {}) {
  const { pastos, loading, criarPasto, toggleAtivo, reorderPastos } = usePastos();
  const { isGlobal, fazendaAtual } = useFazenda();
  const { canEdit } = usePermissions();
  /* FECH-PASTO-UNIDADE-01 F2b (D1 a · D4 a) — "É piquete de outro pasto…" e o desfazer, no cadastro do pasto; só o admin (o banco recusa os outros) */
  const { isAdmin } = useCliente();
  const { geometrias: geometriasDaFazenda } = usePastoGeometrias();
  const [arrumarDe, setArrumarDe] = useState<Pasto | null>(null);
  const [desfazerDe, setDesfazerDe] = useState<{ rodada: string; nome: string } | null>(null);
  const [rodadaDoEditado, setRodadaDoEditado] = useState<string | null>(null);
  const paisDaFazenda = useMemo(() => new Set(pastos.flatMap((p) => (p.pai_id ? [p.pai_id] : []))), [pastos]);

  /* PR-AREA-REGENERAR-01J — o lote de regeneracao de area mora AQUI, no cadastro de
     pastos, e nao no fechamento de um mes: ele varre TODOS os meses da fazenda. */
  const [confirmLoteOpen, setConfirmLoteOpen] = useState(false);
  const [lotePreparando, setLotePreparando] = useState(false);
  const [loteMeses, setLoteMeses] = useState<string[]>([]);
  const [loteProgresso, setLoteProgresso] = useState(0);
  const [loteRodando, setLoteRodando] = useState(false);
  const [loteRelatorio, setLoteRelatorio] = useState<LoteRelatorio | null>(null);
  /* a FICHA aberta: `pastoId` nulo = pasto novo */
  const [ficha, setFicha] = useState<{ pastoId: string | null } | null>(() => (fichaInicial ? { pastoId: fichaInicial } : null));
  /* a volta do Geo é esquecida só quando a ficha reaberta SAI (fechada, gravada, trocada): o pai pode remontar esta tela no meio
     (a V2Fazendas passa pelo "carregando") e a ficha tem de reabrir de novo */
  useEffect(() => {
    if (fichaInicial && ficha?.pastoId !== fichaInicial) onFichaInicialAberta?.();
  }, [fichaInicial, ficha, onFichaInicialAberta]);
  const editado = useMemo(() => (ficha?.pastoId ? pastos.find(p => p.id === ficha.pastoId) : undefined), [ficha, pastos]);
  /* F2b (Code 4): o pai criado pelo gesto tem rodada na trilha → o "Voltar a pastos soltos…" (agora no cabeçalho da FICHA) */
  useEffect(() => {
    let vivo = true;
    setRodadaDoEditado(null);
    if (isAdmin && editado && paisDaFazenda.has(editado.id)) void rodadaDoPai(editado.id).then((r) => { if (vivo) setRodadaDoEditado(r); });
    return () => { vivo = false; };
  }, [isAdmin, editado, paisDaFazenda]);
  const [showInativos, setShowInativos] = useState(false);
  const [criandoDivergencia, setCriandoDivergencia] = useState(false);
  // PR-PASTOS-LISTA-01 — dois modos, porque são dois usos distintos: "destino"
  // serve para CONFERIR a repartição; "manual" serve para a ordem operacional de
  // campo. Fundir os dois num único gesto de arrastar produziria um arrasto que
  // às vezes não tem efeito (o grupo manda sobre ordem_exibicao). O modo manual
  // preserva o comportamento atual intacto — e, com ele, o significado de
  // ordem_exibicao, que é a ordenação de usePastos e alimenta outras 12 telas.
  /* PASTO-AREA-OFICIAL-01 — o 4º modo, "Áreas": a área oficial × a do mapa e o "Usar área do mapa" (`AreasDosPastos`) */
  /* S2 (piloto Fazendas e pastos, Gabriel 29/11): o modo "Ordem manual" (cartões) SAIU — a ordem de campo se arrasta na própria Lista (⠿) */
  const [modo, setModo] = useState<'lista' | 'grupos' | 'areas'>('lista');
  /* FECH-ROTACAO-01 fatia 2 — os grupos de pastejo da fazenda (a lista do modo "Grupos" e a etiqueta do pasto nos outros dois) */
  const fazendaDosGrupos = fazendaAtual && fazendaAtual.id !== '__global__' ? fazendaAtual.id : null;
  const gruposDePastejo = useGruposDePastejo(fazendaDosGrupos);
  /** Área total do cadastro da fazenda, para o comparativo do rodapé. */
  const [areaTotalFazenda, setAreaTotalFazenda] = useState<number | null>(null);
  const [matriculaConferida, setMatriculaConferida] = useState(false);


  const filtered = useMemo(
    () => (showInativos ? pastos : pastos.filter(p => p.ativo)),
    [pastos, showInativos],
  );

  // Área total do cadastro. Query própria em vez de prop: acoplar PastosTab à aba
  // Área tornaria duas abas hoje independentes dependentes uma da outra; a leitura
  // duplicada é o custo menor e mais reversível.
  useEffect(() => {
    if (!fazendaAtual?.id || fazendaAtual.id === '__global__') { setAreaTotalFazenda(null); setMatriculaConferida(false); return; }
    let cancelado = false;
    // area_total_ha existe no banco mas NÃO em types.ts (o arquivo está defasado —
    // o V2Fazendas carrega 2 erros de baseline exatamente por isso). Idioma do
    // repositório para coluna sem tipo gerado, com leitura validada em runtime para
    // não propagar `any`. Sai no lote da regeneração de types.
    void (supabase as any)
      .from('fazenda_cadastros')
      .select('area_total_ha, matricula_conferida_em')
      .eq('fazenda_id', fazendaAtual.id)
      .maybeSingle()
      .then(({ data }: { data: unknown }) => {
        if (cancelado) return;
        setAreaTotalFazenda(lerMatriculaCadastro(data));
        setMatriculaConferida(lerMatriculaConferida(data));
      });
    return () => { cancelado = true; };
  }, [fazendaAtual?.id]);

  // Agrupamento: família → tipo de uso. Fora da taxonomia, DOIS destinos distintos:
  // 'divergencia' ganha bloco próprio, o resto fica no balde genérico. Todo pasto de
  // `filtered` cai em exatamente um dos três — taxonomia, divergência ou legado.
  //
  // PR-AREA-EXTRAIR-01 — o corpo saiu daqui para lib/pastos/agruparPorFamilia.ts,
  // verbatim: a aba Área do V2Fazendas vai consumir a MESMA repartição, e duas
  // cópias divergiriam. O filtro de `ativo` fica aqui, em `filtered`, porque só
  // esta tela tem o modo "Inativos".
  //
  // PR-PASTOSTAB-01 item 1 — MÊS CORRENTE, declarado, no mesmo idioma do
  // V2Fazendas:88-93. Esta tela NÃO tem seletor de mês nem de ano: o único mês
  // que ela pode oferecer honestamente é o de hoje, e é o certo, porque é
  // cadastro ATUAL. A comparação é contra o mês CONSULTADO e nunca contra
  // now() dentro do predicado — daí o mês entrar como valor, não como default
  // escondido em `isPastoAtivoNoMes`.
  const mesCorrente = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }, []);

  // Vigência (data_inicio/data_fim) no MÊS ESCOLHIDO é da lista (PASTOS-CAD-02): o rodapé e o topo somam SÓ os vigentes do mês — o
  // "Total" nunca conta pasto encerrado (foi assim que a Pureza acusava 4.725,96 contra a matrícula de 4.656,20: IND.05 e IND.06,
  // desmembrados em 2025-05-31). `ativo` continua em `filtered`, separado: vigência e ativo são coisas diferentes.

  /* PASTO-FICHA-01 PR B — o que a lista mostra além do cadastro (forrageira, avaliação, suporte, lotação do mês fechado, reforma),
     lido de uma vez para a fazenda; relê quando a ficha grava (`versaoDaFicha`). */
  const hoje = hojeLocal();
  const [versaoDaFicha, setVersaoDaFicha] = useState(0);
  /* PASTOS-CAD-02 — a lista é de TODOS os pastos ativos; ela mesma separa Vigentes / Encerrados / Todos no MÊS ESCOLHIDO (`mesDaLista`).
     A área é a oficial desse mês (vigência), a mesma do Fechamento; sem vigência lida, a do cadastro. */
  const [mesDaLista, setMesDaLista] = useState(mesCorrente);
  const areaDoMes = useAreaDosPastosNoMes(fazendaDosGrupos ? [fazendaDosGrupos] : [], mesDaLista, mesDaLista);
  const linhasDaLista = useMemo(() => filtered.map(p => {
    const a = areaDoMes.areaDe(p.id, mesDaLista);
    return { id: p.id, nome: p.nome, tipo_uso: p.tipo_uso, ativo: p.ativo, pai_id: p.pai_id ?? null, posse: p.posse ?? null,
      data_inicio: p.data_inicio, data_fim: p.data_fim ?? null, area_ha: a !== undefined && a !== null ? a : p.area_produtiva_ha };
  }), [filtered, areaDoMes.areaDe, mesDaLista]);
  const fichaDosPastos = useFichaDosPastos({
    fazendaId: fazendaDosGrupos, clienteId: fazendaAtual?.cliente_id ?? null, pastos: filtered, hoje, mes: mesDaLista, versao: versaoDaFicha,
  });

  const jaTemDivergencia = useMemo(
    () => pastos.some(p => p.tipo_uso === 'divergencia'),
    [pastos],
  );

  if (isGlobal) return <div className="p-6 text-center text-muted-foreground">Selecione uma fazenda para gerenciar pastos.</div>;


  const handleCriarDivergencia = async () => {
    if (!fazendaAtual) return;
    setCriandoDivergencia(true);
    const ok = await criarPasto({
      fazenda_id: fazendaAtual.id,
      nome: '⚠️ Divergência do Campeiro',
      lote_padrao: null,
      area_produtiva_ha: 0,
      tipo_uso: 'divergencia',
      qualidade: null,
      entra_conciliacao: true,
      ativo: true,
      observacoes: 'Pasto especial para registrar divergências de contagem do campeiro.',
      ordem_exibicao: 0,
    } as any);
    setCriandoDivergencia(false);
    if (ok) toast.success('Pasto de divergência criado');
  };

  /* Descobre a serie ANTES de abrir o dialogo — sem numero concreto o operador nao tem
     como consentir com o tamanho do que pediu.
     A lista sai de fechamento_area_snapshot, UMA linha por fazenda+mes. O caminho
     sem cast seria fechamento_pastos (typed, ja usado no statusPorMes), mas ele tem uma
     linha por PASTO por mes: 6.617 linhas na Pureza contra 79 aqui, e cinco fazendas
     passam de mil. Este projeto ja bateu no teto de 1000 linhas do PostgREST antes
     (ProdutoAutocomplete, P0-3), e ali a truncagem e SILENCIOSA — o lote regeneraria
     meia serie achando que fez tudo. Entre um cast e uma lista incompleta sem aviso,
     o cast. Mais um item para a regeneracao de types.ts. */
  const handleAbrirLote = async () => {
    if (!fazendaAtual || fazendaAtual.id === '__global__') return;
    setLotePreparando(true);
    try {
      const { data, error } = await (supabase as any)
        .from('fechamento_area_snapshot')
        .select('ano_mes')
        .eq('fazenda_id', fazendaAtual.id)
        .order('ano_mes', { ascending: true });
      if (error) {
        console.error('fechamento_area_snapshot', error);
        toast.error(`Não foi possível listar os meses: ${error.message || 'tente novamente'}`);
        return;
      }
      // ano_mes ali e DATE (dia 1); a RPC quer 'YYYY-MM'. O regex e o mesmo do SQL.
      const meses: string[] = [];
      for (const linha of Array.isArray(data) ? data : []) {
        const mes = String(linha?.ano_mes ?? '').slice(0, 7);
        if (/^[0-9]{4}-(0[1-9]|1[0-2])$/.test(mes) && !meses.includes(mes)) meses.push(mes);
      }
      if (meses.length === 0) {
        toast.error('Esta fazenda não tem nenhum mês com área gravada.');
        return;
      }
      setLoteMeses(meses);
      setLoteProgresso(0);
      setConfirmLoteOpen(true);
    } finally {
      setLotePreparando(false);
    }
  };

  /* SEQUENCIAL, do mais antigo para o mais recente. Promise.all poria 79 chamadas
     disputando o mesmo fn_lock_p1 da fazenda, e o resultado seria imprevisivel. */
  const handleRegenerarLote = async () => {
    if (!fazendaAtual || fazendaAtual.id === '__global__') return;
    setLoteRodando(true);
    setLoteProgresso(0);
    const falhas: FalhaLote[] = [];
    let regenerados = 0;
    let inalterados = 0;
    for (let i = 0; i < loteMeses.length; i++) {
      const mes = loteMeses[i];
      try {
        const { data, error } = await (supabase as any).rpc('fn_regenerar_area_do_mes', {
          p_fazenda_id: fazendaAtual.id,
          p_ano_mes: mes,
        });
        if (error) {
          const msg = String(error.message ?? '');
          const conhecido = ERROS_REGENERAR.find(([codigo]) => msg.startsWith(codigo));
          if (!conhecido) console.error('fn_regenerar_area_do_mes', mes, error);
          falhas.push({ anoMes: mes, motivo: conhecido ? conhecido[1] : (msg || 'Erro desconhecido') });
        } else {
          const antes = somarFamilias(data?.area_anterior);
          const depois = somarFamilias(data?.area_nova);
          // Valor igual e RESULTADO, nao falha: a fotografia ja refletia os pastos.
          if (antes !== null && depois !== null && Math.abs(depois - antes) < 0.01) inalterados++;
          else regenerados++;
        }
      } catch (e: any) {
        console.error('fn_regenerar_area_do_mes', mes, e);
        falhas.push({ anoMes: mes, motivo: e?.message || 'Erro inesperado' });
      }
      setLoteProgresso(i + 1);
    }
    // Sem recarga de tela de mes: aqui nao ha uma. E o lote nao altera cadastro de
    // pasto — mexe em area e conjunto —, entao a lista desta tela segue valida.
    setLoteRodando(false);
    setConfirmLoteOpen(false);
    setLoteRelatorio({ total: loteMeses.length, regenerados, inalterados, falhas });
  };

  /* a mesma regra do arrasto de antes (a ordem de `filtered`, gravada em ordem_exibicao), agora vinda da Lista */
  const moverPasto = (ativo: string, sobre: string) => {
    const oldIndex = filtered.findIndex(p => p.id === ativo);
    const newIndex = filtered.findIndex(p => p.id === sobre);
    if (oldIndex === -1 || newIndex === -1) return;
    const reordered = arrayMove(filtered, oldIndex, newIndex);
    reorderPastos(reordered.map(p => p.id));
  };

  // PR-UI-PASTOS-BARRA-01 — a barra é publicada como valor, não movida para o pai.
  // PastosTab tem DOIS pais (V2Fazendas e CadastrosTab); mover o JSX duplicaria a
  // barra em dois arquivos, e duas cópias divergem. Um componente, dois destinos.
  /* CADASTRO-PASTOS-LAYOUT: título e ações nunca encolhem (nada corta); sem lugar numa linha (o pai antigo a 750) as ações descem para a 2ª
     linha — na ficha da fazenda (≥ 1126, no topo do miolo) cabe numa linha só */
  const barra = (
    <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-1" data-testid="pastos-barra">
      <div className="flex flex-none items-center gap-2">
        <h2 className="text-xs font-bold">Pastos</h2>
        {/* S2 (D3): UM número de pastos — o do topo da Lista (vigentes no mês, com o ⓘ); os selos "N ativos"/"N total" saíram */}
      </div>
      <div className="flex flex-none items-center gap-2">
        <div className="flex rounded border overflow-hidden">
          {/* PASTO-FICHA-01 PR B — a lista de verdade (uma linha por pasto, piquetes embaixo do pai) é o padrão */}
          <button
            type="button"
            onClick={() => setModo('lista')}
            className={`px-2 py-0.5 text-[10px] font-semibold ${modo === 'lista' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/70'}`}
            data-testid="pastos-modo-lista"
          >
            Lista
          </button>
          <button
            type="button"
            onClick={() => setModo('grupos')}
            className={`px-2 py-0.5 text-[10px] font-semibold ${modo === 'grupos' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/70'}`}
            title="Grupos de pastejo: pastos que já existem, juntos (a área do grupo é a soma)"
            data-testid="pastos-modo-grupos"
          >
            Grupos
          </button>
          <button
            type="button"
            onClick={() => setModo('areas')}
            className={`px-2 py-0.5 text-[10px] font-semibold ${modo === 'areas' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/70'}`}
            title="Área oficial × área do mapa: a diferença e o “Usar área do mapa” (de um mês em diante, com prévia)"
            data-testid="pastos-modo-areas"
          >
            Áreas
          </button>
        </div>
        {/* S2: o ⓘ dos dois modos que pedem explicação (Grupos de pastejo · Áreas) */}
        <Ajuda titulo="Grupos de pastejo"
          oQueE="Pastos que já existem, usados juntos como um só na rotação. A área do grupo é a soma das áreas dos pastos."
          porQue="O lote anda pelo grupo, mas a área e o histórico continuam de cada pasto; o nome do pasto não muda."
          comoFazer="Clique em Grupos, crie o grupo e marque os pastos dele (com prévia antes de gravar)." />
        <Ajuda titulo="Áreas"
          oQueE="A área OFICIAL de cada pasto (a que o rebanho usa, mês a mês) ao lado da área medida no mapa, e a diferença."
          porQue="O mapa é uma medida; a oficial só muda quando você decide, de um mês em diante — nunca sozinha."
          comoFazer="Clique em Áreas; onde a diferença importa, use “Usar área do mapa”, escolha o mês de início e confira a prévia." />
        <label className="text-[10px] text-muted-foreground flex items-center gap-1">
          <Switch checked={showInativos} onCheckedChange={setShowInativos} className="scale-75" />
          Inativos
        </label>
        {!jaTemDivergencia && (
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs border-amber-500 text-amber-700 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-950/30"
            onClick={handleCriarDivergencia}
            disabled={criandoDivergencia}
          >
            <AlertTriangle className="h-3 w-3 mr-1" />
            {criandoDivergencia ? 'Criando...' : 'Criar pasto de divergência'}
          </Button>
        )}
        {/* PR-AREA-REGENERAR-01J — vindo do cabecalho do FechamentoTab. A condicao la era
            `fechadosCount > 0`, que aqui nao tem sujeito: esta tela nao tem mes. Quem
            responde "nao ha o que regenerar" e o proprio clique, pelo toast de
            handleAbrirLote. Metrica e cores preservadas do lugar de origem. */}
        {/* S2 (D5): "Regenerar histórico" é raro — saiu do botão para o ⋯ da barra; a prévia (o tamanho, a confirmação) e o ⓘ ficam */}
        {(canEdit('pastos') || canEdit('zootecnico')) && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="outline" className="h-7 w-7 px-0" aria-label="Mais ações dos pastos" title="Mais ações dos pastos" data-testid="pastos-mais">
                <MoreHorizontal className="h-3.5 w-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => { void handleAbrirLote(); }} disabled={lotePreparando} data-testid="pastos-regenerar">
                <History className="mr-1 h-3 w-3" /> {lotePreparando ? 'Lendo meses…' : 'Regenerar histórico…'}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <Button size="sm" className="h-7 flex-none text-xs" onClick={() => setFicha({ pastoId: null })} disabled={!canEdit('pastos')} data-testid="pastos-novo">
          {/* CADASTRO-PASTOS-LAYOUT: o nome diz o que cria (um PASTO desta fazenda, a mesma ficha do lápis) */}
          <Plus className="h-3 w-3 mr-1" />Novo pasto
        </Button>
        {arrumarDe && (
          <ArrumarPiquetesDialog pastoInicial={{ ...arrumarDe, area_ha: arrumarDe.area_produtiva_ha }} pastos={pastos.map((p) => ({ ...p, area_ha: p.area_produtiva_ha }))}
            geometrias={geometriasDaFazenda} pais={paisDaFazenda}
            onFechar={() => setArrumarDe(null)}
            aoGravar={() => { toast.success('Os pastos viraram piquetes'); setFicha(null); if (fazendaAtual?.cliente_id) pastosMudaramPorFora(fazendaAtual.cliente_id); }} />
        )}
        {desfazerDe && (
          <DesfazerPiquetesDialog rodada={desfazerDe.rodada} nomeDoPai={desfazerDe.nome} onFechar={() => setDesfazerDe(null)}
            aoGravar={() => { toast.success('Os pastos voltaram a valer'); setFicha(null); if (fazendaAtual?.cliente_id) pastosMudaramPorFora(fazendaAtual.cliente_id); }} />
        )}
      </div>
    </div>
  );

  return (
    /* PASTO-CADASTRO-GEO-01 (1): na Lista e nas Áreas a tabela vai até o fim da janela (`useAlturaAteOFim`, folga 28 = este pb-3 + o pé do pai, medido);
       os pb-20 de antes (e a folga 96 que os descontava) deixavam um vão sob o quadro. Os outros modos seguem com o pb-20. */
    /* LIMPEZA-TELAS-01 C5: dentro do Fazendas e pastos (com hostBarra) sem recuo lateral nem de topo — a mesma régua do Cadastro e do Rebanho inicial */
    <div className={`${hostBarra || semRecuo ? 'px-0 pt-0' : 'p-3 pt-1'} space-y-2 ${modo === 'lista' || modo === 'areas' ? 'pb-3' : 'pb-20'}`} data-aba-miolo="">
      {/* A barra é a MESMA em qualquer lugar; só o destino do render muda. Pai que
          passa hostBarra a recebe ao lado das abas; pai que não passa (CadastrosTab)
          continua com ela no topo do próprio conteúdo, como sempre. O portal preserva
          a árvore React — estado, contexto e eventos seguem dentro do PastosTab. */}
      {hostBarra ? createPortal(barra, hostBarra) : barra}

      {/* Grid */}
      {/* o miolo troca INTEIRO com o modo (destino, manual, grupos, áreas): é conteúdo, não controle (UI-SEM-DESLOCAR-01) */}
      <div data-desloca-livre="">
      {modo === 'areas' ? (
        fazendaDosGrupos && fazendaAtual ? (
          <AreasDosPastos
            fazendaId={fazendaDosGrupos}
            fazendaCodigo={fazendaAtual.codigo ?? null}
            podeEditar={canEdit('pastos')}
            aoGravar={() => { if (fazendaAtual.cliente_id) pastosMudaramPorFora(fazendaAtual.cliente_id); }}
          />
        ) : (
          <p className="rounded border bg-card px-3 py-6 text-center text-[11px] text-muted-foreground" data-testid="areas-sem-fazenda">
            Escolha uma fazenda para comparar a área oficial com a do mapa.
          </p>
        )
      ) : modo === 'grupos' && fazendaAtual ? (
        <GruposDePastejo
          fazendaId={fazendaAtual.id}
          fazendaCodigo={fazendaAtual.codigo ?? null}
          pastos={pastos}
          grupos={gruposDePastejo.grupos}
          carregando={gruposDePastejo.carregando}
          erro={gruposDePastejo.erro}
          mostrarInativos={showInativos}
          podeEditar={canEdit('pastos')}
          aoGravar={() => { void gruposDePastejo.recarregar(); if (fazendaAtual.cliente_id) pastosMudaramPorFora(fazendaAtual.cliente_id); }}
        />
      ) : loading ? (
        <div className="text-center text-muted-foreground py-8 text-xs">Carregando...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center text-muted-foreground py-12">
          <MapPin className="h-10 w-10 mx-auto mb-2 opacity-30" />
          <p className="text-xs">Nenhum pasto cadastrado</p>
        </div>
      ) : (
        /* PASTO-FICHA-01 PR B — a LISTA (e o "Por destino", a mesma tabela agrupada): uma linha por pasto, piquetes recuados embaixo do
           pai, toda coluna ordenável, cabeçalho e rodapé presos (`ListaDosPastos`). Substitui a lista agrupada de antes. */
        <ListaDosPastos
          pastos={linhasDaLista}
          ficha={fichaDosPastos.ficha}
          mes={mesDaLista}
          onMes={setMesDaLista}
          mesDeHoje={mesCorrente}
          erroDaFicha={fichaDosPastos.erro}
          onEditar={(id) => setFicha({ pastoId: id })}
          onMover={canEdit('pastos') ? moverPasto : undefined}
          onAtivo={canEdit('pastos') ? (id, v) => { void toggleAtivo(id, v); } : undefined}
          matricula={areaTotalFazenda}
          matriculaConferida={matriculaConferida}
        />
      )}
      </div>

      {ficha && fazendaAtual && fazendaDosGrupos && (
        <FichaDoPasto
          pastoId={ficha.pastoId}
          fazendaId={fazendaDosGrupos}
          fazendaNome={fazendaAtual.codigo ? `${fazendaAtual.codigo} · ${fazendaAtual.nome}` : fazendaAtual.nome}
          clienteId={fazendaAtual.cliente_id ?? null}
          mesDeHoje={mesCorrente}
          hoje={hoje}
          piquetes={ficha.pastoId ? pastos.filter(x => x.pai_id === ficha.pastoId).length : 0}
          podeEditar={canEdit('pastos')}
          acoesDoCabecalho={isAdmin && editado ? (<>
            {podeVirarPiquete({ ...editado, area_ha: editado.area_produtiva_ha }, paisDaFazenda) && (
              <Button variant="outline" size="sm" className="h-6 border-white/40 bg-transparent text-[10.5px] text-white hover:bg-white/10" data-testid="abrir-arrumar-piquetes"
                onClick={() => setArrumarDe(editado)}>É piquete de outro pasto…</Button>
            )}
            {rodadaDoEditado && (
              <Button variant="outline" size="sm" className="h-6 border-white/40 bg-transparent text-[10.5px] text-white hover:bg-white/10" data-testid="abrir-desfazer-piquetes"
                onClick={() => setDesfazerDe({ rodada: rodadaDoEditado, nome: editado.nome })}>Voltar a pastos soltos…</Button>
            )}
          </>) : undefined}
          aoAbrirNoMapa={aoAbrirPastoNoMapa && ficha.pastoId ? (desenhar) => { const id = ficha.pastoId; setFicha(null); if (id) aoAbrirPastoNoMapa(id, desenhar); } : undefined}
          aoFechar={() => setFicha(null)}
          aoGravar={() => { setFicha(null); setVersaoDaFicha(v => v + 1); if (fazendaAtual.cliente_id) pastosMudaramPorFora(fazendaAtual.cliente_id); }}
        />
      )}

      {/* Regenerar histórico — confirmação com o TAMANHO */}
      <AlertDialog open={confirmLoteOpen} onOpenChange={(o) => { if (!loteRodando) setConfirmLoteOpen(o); }}>
        <AlertDialogContent className="max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <History className="h-5 w-5 text-amber-600" />
              Regenerar histórico
              <Ajuda titulo="Regenerar histórico"
                oQueE="Recalcula a área gravada de cada mês fechado a partir dos pastos daquele mês."
                porQue="Quando a área de um pasto foi corrigida para trás, os meses já fechados guardam a área antiga."
                comoFazer="Confira aqui quantos meses entram; Regenerar processa um mês por vez e, no fim, mostra o que deu certo e o que não deu." />
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm leading-relaxed">
              Isso vai regenerar <strong>{loteMeses.length} {loteMeses.length === 1 ? 'mês' : 'meses'}</strong>
              {fazendaAtual ? ` da "${fazendaAtual.nome}"` : ''}
              {loteMeses.length > 0 ? <>, de <strong>{formatAnoMes(loteMeses[0])}</strong> a <strong>{formatAnoMes(loteMeses[loteMeses.length - 1])}</strong></> : null}.
              <br /><br />
              A área gravada de cada mês será <strong>apagada e recalculada</strong> a partir dos pastos do
              conjunto fechado.
              <br /><br />
              Para refazer a área, cada mês é conciliado antes: pasto aplicável sem card ganha um card já
              fechado, e card vazio que esteja aberto é fechado. Card aberto com dados interrompe a
              operação — nada é apagado.
              <br /><br />
              O rebanho não é afetado. Mês oficializado não regenera: reabra formalmente antes.
              <br /><br />
              <span className="text-muted-foreground text-xs">
                Cada mês é processado <strong>separadamente</strong>, um por vez. Uma falha no meio do lote
                <strong> não desfaz</strong> os meses já regenerados — no fim você recebe o relatório do que
                deu certo e do que não deu.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={loteRodando}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={(e) => { e.preventDefault(); handleRegenerarLote(); }} disabled={loteRodando}>
              {loteRodando ? `Regenerando… ${loteProgresso} de ${loteMeses.length}` : `Regenerar ${loteMeses.length} ${loteMeses.length === 1 ? 'mês' : 'meses'}`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Relatório do lote — dialogo, nao toast: com falhas, a lista E o conteudo */}
      <AlertDialog open={loteRelatorio !== null} onOpenChange={(o) => { if (!o) setLoteRelatorio(null); }}>
        <AlertDialogContent className="max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              {loteRelatorio && loteRelatorio.falhas.length > 0
                ? <AlertTriangle className="h-5 w-5 text-amber-600" />
                : <CheckCircle className="h-5 w-5 text-emerald-600" />}
              Histórico regenerado
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm leading-relaxed">
              {loteRelatorio ? (
                <>
                  <strong>{loteRelatorio.total}</strong> {loteRelatorio.total === 1 ? 'mês processado' : 'meses processados'}:
                  {' '}<strong>{loteRelatorio.regenerados}</strong> com valor novo,
                  {' '}<strong>{loteRelatorio.inalterados}</strong> sem mudança de valor,
                  {' '}<strong>{loteRelatorio.falhas.length}</strong> com falha.
                  {loteRelatorio.falhas.length === 0 && loteRelatorio.inalterados > 0 && (
                    <><br /><br />
                    <span className="text-muted-foreground text-xs">
                      Mês sem mudança de valor não é falha: a área gravada já refletia os pastos.
                    </span></>
                  )}
                </>
              ) : null}
            </AlertDialogDescription>
          </AlertDialogHeader>

          {loteRelatorio && loteRelatorio.falhas.length > 0 && (
            <div className="rounded-md border border-amber-300 bg-amber-50/60 dark:bg-amber-950/20 p-2 max-h-[40vh] overflow-y-auto">
              <div className="text-[11px] font-bold text-amber-800 dark:text-amber-300 mb-1">
                Meses que não regeneraram
              </div>
              <div className="flex flex-col gap-0.5">
                {loteRelatorio.falhas.map(f => (
                  <div key={f.anoMes} className="flex items-start gap-2 text-[11px] leading-tight">
                    <span className="font-bold shrink-0 w-[64px]">{formatAnoMes(f.anoMes)}</span>
                    <span className="text-muted-foreground">{f.motivo}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setLoteRelatorio(null)}>Fechar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
