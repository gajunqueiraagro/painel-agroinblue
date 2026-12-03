/**
 * A CLASSIFICAÇÃO DE UM LANÇAMENTO — Atividade, Subcentro, Safra, Cultura e Fase.
 * PAR-01a-ii, passo 2 de 2 do extract.
 *
 * ⚠ ESTE CÓDIGO NÃO É NOVO: saiu inteiro do `LancamentoV2Dialog`, movido byte a byte. Se algo
 * aqui parece estranho, a explicação está no comentário ao lado — todos vieram junto.
 *
 * ⚠ POR QUE EXTRAIR: o parcelamento precisa da MESMA classificação, e a regra é grande e
 * cruzada — trocar a atividade limpa o subcentro de outro escopo e a safra cruzada; escolher um
 * subcentro sobrescreve a atividade (o plano manda sobre o card); administrativo limpa a safra;
 * cultura só em lavoura, fase só em pecuária. Copiar isso para a segunda tela seria garantir que
 * as duas divergissem na primeira regra nova — foi o que o 133g já custou com o seletor de conta.
 *
 * ⚠ CONTROLADO, E O ESTADO DO DADO FICA NO PAI. Os quatro fluxos que escrevem a classificação de
 * fora — hidratar ao editar, transferência, prefill e reset — são do ciclo de vida do diálogo, e
 * continuam lá. Aqui mora só o estado de INTERAÇÃO (`subcentroLimpoPelaAtividade`): memória de quem
 * está digitando, não dado gravado. P138: a safra NÃO se preenche sozinha — a da competência é do
 * banco (`useSafraDaCompetencia`) e aqui só se MOSTRA.
 *
 * ⚠ MONTE-O EM BLOCO SIMPLES — NUNCA DENTRO DE UMA GRADE. Ele devolve um Fragment cujos dois
 * filhos de topo são `grid grid-cols-12 gap-2 items-start` COMPLETAS (:237 e :370): as colunas
 * já vêm com ele. Envolvê-lo em outra `grid grid-cols-12` faz cada uma dessas duas grades virar
 * um ITEM de UMA coluna do envelope — 1/12 da largura, ~24px — e o cluster colapsa: as pílulas
 * de atividade viram bolinhas de 18px e os rótulos se sobrepõem. Passa em TSC e em build — só a
 * tela pega. O `LancamentoV2Dialog` o monta depois de as grades DELE fecharem (:1750 fecha,
 * :1767 monta), e é esse o padrão.
 *
 * ⚠ ESTE AVISO DIZIA O CONTRÁRIO ATÉ 19/09/2026, e o preço foi um defeito visível em tela
 * (OBRIGACAO-UI-03). Ele descrevia o estado ANTERIOR à extração, quando os campos eram mesmo
 * filhos soltos da grade do modal; o passo 2 do PAR-01a-ii trouxe as duas grades para cá e o
 * texto não acompanhou. Quem escreveu o parcelamento leu o aviso, embrulhou numa
 * `grid grid-cols-12` e mediu num harness montado à mão, que não reproduzia estas duas grades —
 * e o harness confirmou o engano. Comentário obsoleto em regra de layout não é ruído: é uma
 * instrução errada que passa nos gates.
 *
 * ⚠ `ehAdministrativo` É CALCULADO AQUI E TAMBÉM NO PAI, e não é duplicação de regra: os dois
 * chamam `escopoDoSubcentro`, a função pura da casa, que saiu do modal justamente para a Mesa
 * reusá-la. O pai precisa dela para o payload (`safraParaGravar`) e para travar a Fazenda.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { Segmentado, type OpcaoSegmentada } from '@/components/ui/segmentado';
import { REGUA_ROTULO } from '@/components/ui/bloco-formulario';
import { PlanoSubcentroSelect } from '@/components/shared/PlanoSubcentroSelect';
import { ATIVIDADES, lembrarAtividade, type Atividade } from '@/lib/financeiro/ultimaAtividade';
import { useSafraDaCompetencia } from '@/hooks/useSafraDaCompetencia';
import { useFaseSugerida } from '@/hooks/useFaseSugerida';
import { fraseDaFaseSugerida, proximaFase, type ItemParaFase } from '@/lib/financeiro/faseSugerida';
import { escopoDoSubcentro, AVISO_ADMIN_SEM_SAFRA, AVISO_ADMIN_SAFRA_SAI } from '@/lib/financeiro/escopoDoSubcentro';
import { CULTURAS_LANCAMENTO, FASES, SEM_CULTURA } from '@/lib/agri/rateioLancamento';
import type { ClassificacaoItem, Safra } from '@/hooks/useFinanceiroV2';

/** Os dez campos de classificação — os mesmos nomes que o save usa. */
export interface ClassificacaoValor {
  atividade: Atividade | null;
  safra_id: string;
  cultura: string;
  fase: string;
  subcentro: string;
  macro_custo: string;
  grupo_custo: string;
  centro_custo: string;
  escopo_negocio: string;
  plano_conta_id: string | null;
}

/* ⚠ A MESMA STRING DE CLASSES DO MODAL, exportada daqui para não virar duas: o pai a usa nos
   campos dele (valor, datas, contas) e o cluster nos seus. Uma cópia divergiria no dia em que
   alguém ajustasse o foco de um lado só. */
export const CAMPO_BG = "bg-background border-[hsl(210_20%_80%)] focus-visible:border-primary focus-visible:ring-primary/20 focus-visible:shadow-[0_0_0_3px_hsl(var(--primary)/0.08)]";

/** Converte texto livre em atividade conhecida — `null` quando não reconhece. */
export const atividadeValida = (v: string | null | undefined): Atividade | null =>
  ATIVIDADES.some((a) => a.valor === v) ? (v as Atividade) : null;

/** As quatro atividades no segmentado de uma linha (régua 'linha'); o vazio ('') é "nenhuma escolhida". */
const OPCOES_ATIVIDADE: ReadonlyArray<OpcaoSegmentada<Atividade | ''>> = ATIVIDADES.map((a) => ({ valor: a.valor, rotulo: a.rotulo }));

export function ClassificacaoLancamento({
  value, onChange, classificacoes, safras, dataCompetencia,
  culturasDaSafra = [], subcentroDesabilitado = false, tipoOperacao, travado = false, motivoTravado, motivoSubcentroDesabilitado, erroSubcentro = null,
  ocultarCulturaFase = false, ocultarLinhaDaSafra = false, regua, novo = true, clienteId = null,
  favorecidoId = null, itensDaNota = null,
}: {
  value: ClassificacaoValor;
  /**
   * ⚠ ACEITA OBJETO **OU** UPDATER FUNCIONAL, e é o updater que importa — PAR-01a-ii-fix1.
   * Quem resolve a função é o `useState` do PAI, sobre o estado VIVO. Resolvê-la aqui, sobre o
   * `value` que este render recebeu, foi o defeito: ver a nota do `setClassificacao` abaixo.
   */
  onChange: (proximo: ClassificacaoValor | ((anterior: ClassificacaoValor) => ClassificacaoValor)) => void;
  classificacoes: ClassificacaoItem[];
  safras?: Safra[];
  /** A competência que dispara a sugestão de safra. */
  dataCompetencia: string;
  /**
   * As culturas com área plantada naquela safra — ORDENAM, nunca filtram.
   * ⚠ VEM POR PROP porque `useCulturasDaSafra` não tem cache: o pai também a usa (no aviso de
   * rateio) e chamar dos dois lados seria duas consultas por safra. Quem montar este componente
   * sem ela passa `[]` e perde só o atalho de "plantada primeiro".
   */
  culturasDaSafra?: string[];
  /** O `disabled` do subcentro — é do pai (título de OC, transferência travada). */
  subcentroDesabilitado?: boolean;
  /**
   * ⚠ DOIS ACRÉSCIMOS QUE A EXTRAÇÃO EXIGIU, e estão aqui declarados em vez de puxados por
   * dentro:
   * `tipoOperacao` — o `PlanoSubcentroSelect` filtra a lista por ele (entrada × saída ×
   *   transferência); sem ele o seletor ofereceria contas do lado errado.
   * `travado` — é o `subcentroTravado` do pai (transferência com plano fixo). Ele desabilita
   *   TAMBÉM as pílulas de Atividade, e por isso não dá para reaproveitar o
   *   `subcentroDesabilitado`: aquele inclui `isOCTitulo`, que hoje NÃO trava a atividade.
   *   Fundi-los mudaria comportamento.
   */
  tipoOperacao: string;
  travado?: boolean;
  /** UI-MODAL-BLOCOS-01 — 'compacta': os campos na régua dos modais em blocos (28px, 11px). Sem a prop, o de sempre (32px).
   *  'linha' (LANCAMENTO COMPACTO, Gabriel 18/10/2026): a régua compacta e a Atividade num `Segmentado` de UMA linha (28px, 11px)
   *  ao lado do Subcentro, com "Macro · Grupo · Centro" logo abaixo — a grade 2×2 de 50px saiu. Só o `LancamentoV2Dialog` a pede:
   *  a recorrência e a obrigação (colunas mais estreitas) seguem na 'compacta'. */
  regua?: 'compacta' | 'linha';
  /** OC-CC-MODAL-FINANCEIRO-01 — por que esta' travado, quando NAO e' a transferencia (ex.: a conta do principal e' a da OC). Sem a prop, a frase de sempre. */
  motivoTravado?: string;
  /** OC-CORRECOES-01 C (P3): por que o subcentro esta' apagado e onde mudar (vira `title` do campo). */
  motivoSubcentroDesabilitado?: string;
  /** A recusa do save sobre o subcentro (direcao x conta do plano) — mora embaixo do campo. */
  erroSubcentro?: string | null;
  /**
   * Esconde Cultura e Fase — PR-FIN-RECORRENCIA-MODAL-01. A RECORRÊNCIA usa este componente e a
   * `financeiro_recorrencias` só guarda `subcentro` e `safra_id` (medido em 30/09): mostrar Cultura/Fase
   * ali seria pedir um dado que se descarta calado. Default `false` = o lançamento e a obrigação
   * continuam idênticos. Quando a regra ganhar as colunas (frente própria), a prop sai.
   */
  ocultarCulturaFase?: boolean;
  /**
   * Tira a linha inteira de Safra · Cultura/Fase — PARC-OBRIGACAO-EDICAO-01a. Na EDIÇÃO de um parcelamento esses campos são das
   * PARCELAS, não do contrato: o Salvar do contrato não os grava, e a tela os mostra em leitura (o diálogo desenha a linha
   * dele). Com a prop, o cluster também NÃO SUGERE safra — sugestão num campo que ninguém vê seria estado escondido.
   * Default `false` = lançamento, recorrência e a CRIAÇÃO da obrigação continuam idênticos.
   */
  ocultarLinhaDaSafra?: boolean;
  /**
   * P138 — o que vai ser GRAVADO ainda não existe (Novo lançamento, recorrência, obrigação): sem safra escolhida, o banco grava a da
   * competência na criação (`trg_safra_da_competencia`), e a linha diz qual. Na EDIÇÃO (`false`) o banco não mexe na safra: a da
   * competência é só sugestão, com "Usar" — gravada só se o operador aceitar. Default `true`.
   */
  novo?: boolean;
  /** P138 — o cliente para perguntar ao banco a safra da competência; sem ele, nada se mostra (e o banco ainda grava na criação). */
  clienteId?: string | null;
  /** FASE-SUGERIDA-01 — o fornecedor e os itens da nota (o produto) para a fase sugerida no NOVO lançamento de pecuária. */
  favorecidoId?: string | null;
  itensDaNota?: readonly ItemParaFase[] | null;
}) {
  /* ⚠ O ADAPTADOR QUE FEZ ESTE PR SER UM *MOVE*: com `setClassificacao` aqui e os campos
     desestruturados com os nomes antigos, os handlers e o JSX abaixo entraram VERBATIM, sem uma
     edição. Reescrevê-los para `onChange({...value, x})` em cada ponto seria a chance de errar
     um — e este PR não pode mudar comportamento.
     ⚠ ELE SÓ REPASSA, E ISSO É O CONSERTO — PAR-01a-ii-fix1. Antes ele resolvia a função aqui:
     `onChange(fn(value))`. E `value` é o do CLOSURE deste render — não o estado vivo do pai.
     No primeiro mount (a `key` remonta este bloco a cada abertura), `value` ainda é o vazio: o
     efeito de sugestão rodava, fazia `fn(vazio)` e devolvia ao pai o objeto VAZIO inteiro com só
     a `safra_id` trocada — apagando os dez campos que a hidratação tinha acabado de pôr. O modal
     abria em branco sobre um lançamento cheio.
     ⚠ QUEM RESOLVE AGORA É O `useState` DO PAI, que aplica o updater sobre o valor mais recente.
     O `...c` de cada handler passa a mesclar com o estado vivo, não com uma foto velha. */
  const setClassificacao = (fn: ClassificacaoValor | ((c: ClassificacaoValor) => ClassificacaoValor)) =>
    onChange(fn);
  const {
    atividade, safra_id: safraId, cultura, fase, subcentro,
    macro_custo: macroCusto, grupo_custo: grupoCusto, centro_custo: centroCusto,
    escopo_negocio: escopoNegocio,
  } = value;
  /* O nome que o JSX movido usa — ver a nota da interface. */
  const subcentroTravado = travado;
  const fieldBg = CAMPO_BG;
  const compacta = regua === 'compacta' || regua === 'linha';
  const alturaCampo = compacta ? 'h-7 text-[11px]' : 'h-8 text-xs';
  const rotuloCls = regua === 'linha' ? REGUA_ROTULO : compacta ? 'text-[10px] text-muted-foreground' : 'text-[10px]';
  const [subcentroSearch, setSubcentroSearch] = useState('');

  const [subcentroLimpoPelaAtividade, setSubcentroLimpoPelaAtividade] = useState(false);
  /**
   * O subcentro com que o modal ABRIU — PR-FIN-DRE-BADGE-01.
   *
   * ⚠ NÃO É REDUNDANTE COM `lancamento.subcentro`: o valor de abertura pode vir do plano da
   * transferência (que o modal resolve ao abrir) e não do que está gravado. O badge precisa
   * saber se o operador MEXEU, e mexer é diferente de divergir do banco.
   */

  const aplicarAtividade = (v: Atividade) => {
    const nova = atividade === v ? null : v;
    lembrarAtividade(nova);
    /* ⚠ UM `set` SÓ PARA A REGRA INTEIRA — PAR-01a-i. Eram até oito setters em sequência; o
       React os agrupava no mesmo render, mas o leitor tinha de juntá-los de cabeça para saber
       em que estado o formulário ficava. Agora a regra se lê como uma transição: do objeto
       atual para o próximo. */
    /* ⚠ O EIXO DA OUTRA ATIVIDADE SAI NA HORA — AGRI-MODAL-CULTURA-01. Escolher Amendoim e
       depois trocar para Pecuária deixaria um custo de pecuária marcado como custo direto de
       amendoim no DRE da lavoura. O `culturaParaGravar`/`faseParaGravar` também protege o
       payload; limpar aqui é para a TELA não mostrar o que não vai gravar. */
    setClassificacao((c) => ({
      ...c,
      atividade: nova,
      cultura: nova !== 'agricultura' ? '' : c.cultura,
      fase: nova !== 'pecuaria' ? '' : c.fase,
    }));
    if (!nova) { setSubcentroLimpoPelaAtividade(false); return; }
    /* Mesma comparação do save: aparar e ignorar caixa. */
    const alvo = (subcentro || '').trim().toLowerCase();
    const atual = classificacoes.find((c) => (c.subcentro || '').trim().toLowerCase() === alvo);
    const escopoAtual = (atual?.escopo_negocio || '').trim();
    if (atual && escopoAtual && escopoAtual !== nova) {
      setClassificacao((c) => ({
        ...c, subcentro: '', macro_custo: '', grupo_custo: '', centro_custo: '',
        escopo_negocio: '', plano_conta_id: null,
      }));
      setSubcentroLimpoPelaAtividade(true);
    }
    /* ⚠ A SAFRA DE OUTRA ATIVIDADE TAMBÉM SAI, e volta a ser sugerida — PR-FIN-SAFRA-ESCOPO-01.
       Mantê-la seria guardar o conflito para o operador descobrir no save, depois de ter
       preenchido o resto. Limpar aqui devolve o campo ao ciclo da sugestão, que é onde ele
       estava antes de a atividade mudar. */
    const safraAtual = (safras ?? []).find((sf) => sf.id === safraId);
    const escopoSafra = (safraAtual?.escopo_negocio || '').trim();
    if (safraAtual && escopoSafra && escopoSafra !== nova) {
      setClassificacao((c) => ({ ...c, safra_id: '' }));
    }
  };

  const safrasDoCard = useMemo(() => {
    const todas = safras ?? [];
    if (!atividade) return todas;
    return todas.filter(sf =>
      (sf.escopo_negocio || '').trim() === atividade || sf.id === safraId);
  }, [safras, atividade, safraId]);

  /* ⚠ ELAS ORDENAM, NUNCA FILTRAM — AGRI-MODAL-CULTURA-01/02. Filtrar pela área cadastrada
     escondeu "Mandioca" de um lançamento de "Catação de Raiz - Mandioca" na 25/26, porque a
     única área plantada da safra era de amendoim: o operador ficou sem como classificar um
     custo que existe. O custo chega ANTES do talhão. O que sobra do estreitamento é o atalho:
     quem já tem área na safra vem primeiro. */
  const culturasOferecidas = useMemo(() => {
    const plantadas = CULTURAS_LANCAMENTO.filter(c => culturasDaSafra.includes(c.valor));
    const demais = CULTURAS_LANCAMENTO.filter(c => !culturasDaSafra.includes(c.valor));
    return [...plantadas, ...demais];
  }, [culturasDaSafra]);

  /* ⚠ NUNCA DEVOLVE O UUID — FIN-AUDITORIA-CULTURA-01 item 2. `loadSafras` só traz as ativas,
     e a consolidação de 12/09 inativou cinco: um lançamento que aponte para uma delas não acha
     o nome, e o `title` exibiria o UUID. "safra inativa" explica por que o campo parece vazio
     num lançamento que TEM safra gravada. */
  const safraNome = (id: string) => (safras ?? []).find((s) => s.id === id)?.nome ?? 'safra inativa';

  /* ⚠ A MESMA REGRA DO PAI, PELA MESMA FUNÇÃO PURA — `escopoDoSubcentro` é da casa (saiu do
     modal para a Mesa reusá-la). O pai a chama para o payload e para travar a Fazenda; aqui ela
     desabilita a Safra. Duas chamadas, uma regra. */
  const escopoDoPlano = escopoDoSubcentro(classificacoes, subcentro, escopoNegocio);
  const ehAdministrativo = escopoDoPlano === 'administrativo' || atividade === 'administrativo';

  /* P138 (Gabriel 27/10/2026) — A SAFRA DA COMPETÊNCIA É DO BANCO, E A TELA SÓ A MOSTRA. Antes, este efeito ESCREVIA a sugestão no campo
     (regra própria: temporada pelo código da safra): o lançamento gravado sem safra abria mostrando uma safra que o banco não tinha, e o
     Salvar a gravava sem o operador decidir. Agora o campo mostra o GRAVADO; a da competência vem de `_fn_safra_da_competencia` e aparece
     embaixo — na criação, "ao salvar: <safra>" (o banco a grava); na edição, "sugestão: <safra> · Usar". */
  const safraDaCompetencia = useSafraDaCompetencia(clienteId, atividade, dataCompetencia, !ocultarLinhaDaSafra && !ehAdministrativo && !safraId);
  const sugeridaNoCampo = !!novo && !safraId && !!safraDaCompetencia && !ehAdministrativo;
  /* SAFRA-NAO-PASSA-01 (C) (Gabriel 01/12 10:34: "a sugestão passa despercebida e não salva") — na EDIÇÃO também: campo vazio + a safra da
     competência → o campo RECEBE a sugerida (âmbar + selo "sugerida", o mesmo do novo) e o Salvar a grava (na edição quem grava é a tela; o
     gatilho do banco só age na criação). Trocar = vale a escolha. Com a classificação presa (`travado`: OC/transferência) nada é escrito.
     Antes era "sugestão: … · Usar" embaixo — o operador não via e salvava sem safra. */
  const [safraAplicada, setSafraAplicada] = useState<string | null>(null);
  /* o operador tocou no campo Safra (inclusive para "Sem safra"): a sugestão NUNCA mais escreve nesta abertura — vale a escolha */
  const [safraTocada, setSafraTocada] = useState(false);
  useEffect(() => {
    if (novo || travado || ocultarLinhaDaSafra || ehAdministrativo || safraTocada || safraId || !safraDaCompetencia) return;
    setSafraAplicada(safraDaCompetencia);
    setClassificacao((c) => (c.safra_id ? c : { ...c, safra_id: safraDaCompetencia }));
  }, [safraDaCompetencia]); // eslint-disable-line react-hooks/exhaustive-deps -- só a RESPOSTA nova escreve; a escolha do operador não
  const sugeridaNaEdicao = !novo && !!safraId && safraId === safraAplicada && !ehAdministrativo;

  /* FASE-SUGERIDA-01 (Gabriel 01/12 08:30; D1–D4) — no NOVO de pecuária, a fase do último lançamento COM fase do mesmo produto → fornecedor +
     subcentro → fornecedor (`fn_fase_sugerida`, 24 meses). D3: o sugerido ENTRA no campo (o banco não tem fase padrão) e grava ao Salvar, com
     o selo enquanto for dele; o que o operador (ou a nota) escolheu nunca é trocado (`proximaFase`). Sem resposta = "Todas (rateia)". */
  /* só com o campo NA TELA: `ocultarLinhaDaSafra` tira a linha inteira (Safra · Fase) — nunca escrever num campo que o operador não vê */
  const pedeFase = !!novo && atividade === 'pecuaria' && !ocultarCulturaFase && !ocultarLinhaDaSafra && !travado;
  const faseSugerida = useFaseSugerida(clienteId, favorecidoId, value.plano_conta_id, itensDaNota, pedeFase);
  const [faseAplicada, setFaseAplicada] = useState<string | null>(null);
  useEffect(() => {
    if (!pedeFase) return;
    const r = proximaFase(fase, faseAplicada, faseSugerida);
    if (r.aplicada !== faseAplicada) setFaseAplicada(r.aplicada);
    if (r.fase !== fase) setClassificacao((c) => (c.fase === fase ? { ...c, fase: r.fase } : c));
  }, [faseSugerida, pedeFase]); // eslint-disable-line react-hooks/exhaustive-deps -- só a RESPOSTA nova move o campo; a escolha do operador não
  const faseSugeridaNoCampo = pedeFase && !!faseSugerida && !!fase && fase === faseAplicada;
  const fraseDaFase = faseSugeridaNoCampo && faseSugerida ? fraseDaFaseSugerida(faseSugerida) : null;
  return (
    <>
            {/* ── LINHA 4 — Classificação INCORPORADA: Safra + Subcentro ──
                Resumo automático (Macro · Grupo · Centro) SOMENTE LEITURA abaixo do Subcentro,
                a partir dos derivados já existentes. Mesmos estados/ids/handlers/validação da
                antiga aba Classificação (movida verbatim). */}
            <div className={regua === 'linha' ? 'grid grid-cols-[max-content_minmax(0,1fr)] gap-x-2 items-start' : 'grid grid-cols-12 gap-2 items-start'}>
              {/* ── Atividade — PR-FIN-ATIVIDADE-01 (D13). Vem ANTES do Subcentro porque é o
                     que encolhe a lista dele: o plano passou de 137 para 206 subcentros em
                     10/09 e continua crescendo; digitar "combust" devolvia pecuária,
                     agricultura e silvicultura juntas.
                     ⚠ A VERSÃO QUE ROLAVA NUMA LINHA SÓ MORREU na homologação de 10/09: em
                     coluna estreita as quatro pílulas saíam ilegíveis ou cortadas. Viraram
                     grade 2×2 de 50px, e a altura do campo é DECLARADA pela grade — não
                     depende do rótulo, que é o que a A16 pede. */}
              {regua === 'linha' ? (
              <div data-testid="atividade-em-linha">
                <Label className={rotuloCls}>Atividade</Label>
                {/* ⚠ UMA LINHA, 28px, 11px — LANCAMENTO COMPACTO. O segmentado da casa (navy = escolhida); a opção travada fica
                    apagada (o `subcentroTravado` de sempre). Clicar na escolhida desmarca, como a pílula fazia. */}
                <Segmentado altura={28} fonte={11} valor={atividade ?? ''}
                  onEscolher={(v) => { if (v) aplicarAtividade(v); }} opcoes={OPCOES_ATIVIDADE.map((o) => ({ ...o, desabilitada: subcentroTravado }))} />
              </div>
              ) : (
              <div className="col-span-4">
                <Label className={rotuloCls}>Atividade</Label>
                {/* ⚠ 2×2 EM 50px, E ESTA É A ÚNICA LINHA DO MODAL MAIS ALTA QUE 32 — decisão
                    do Gabriel na homologação de 10/09. A versão anterior espremia as quatro
                    pílulas em 32px com entrelinha de 11: cabia, mas ninguém lia. Aqui a
                    pílula tem 24px de altura e 11px de texto, e a linha cresce para 50 —
                    os vizinhos alinham pelo topo (`items-start`), então os rótulos ficam na
                    mesma altura e só o campo da atividade é mais alto. */}
                <div className="grid grid-cols-2 gap-0.5">
                  {ATIVIDADES.map((a) => {
                    const marcada = atividade === a.valor;
                    return (
                      <button
                        key={a.valor}
                        type="button"
                        disabled={subcentroTravado}
                        onClick={() => aplicarAtividade(a.valor)}
                        aria-pressed={marcada}
                        className={cn(
                          'h-6 rounded-full border text-center text-[11px] transition-colors',
                          subcentroTravado && 'opacity-45',
                          'truncate px-2',
                          marcada
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-border bg-card text-muted-foreground hover:bg-muted',
                        )}
                      >
                        {a.rotulo}
                      </button>
                    );
                  })}
                </div>
              </div>
              )}
              {/* Subcentro — PR-U2c-1D: <PlanoSubcentroSelect /> (fonte única). OC-CORRECOES-01 C (P3): apagado, o `title` diz por que. */}
              <div className={regua === 'linha' ? 'min-w-0' : 'col-span-8'} title={subcentroDesabilitado ? motivoSubcentroDesabilitado : undefined}>
                <PlanoSubcentroSelect
                  value={subcentro}
                  onChange={(v) => setClassificacao((c) => ({ ...c, subcentro: v }))}
                  onSelected={(_sub, cls) => {
                    if (cls) {
                      /* ⚠ O PLANO MANDA — a precedência do card. Escolher um subcentro de
                         outro escopo (possível com a lista completa, ou com "Mostrar todos")
                         move a pílula para o escopo que veio. O card é preferência de quem
                         olha; o plano é o dado.
                         ⚠ A chave da linha ESCOLHIDA vai junto. `?? null` porque nem toda
                         entrada da lista tem uma: as combinações legadas e os dividendos não
                         têm.
                         ⚠ CONTA ADMINISTRATIVA LIMPA A SAFRA NO MESMO `set` — PR-FIN-SAFRA-
                         ADM-01. Antes eram dois setters em pontos diferentes do mesmo `if`;
                         agora a transição inteira se lê de uma vez. */
                      const ehAdm = (cls.escopo_negocio || '').trim() === 'administrativo';
                      setClassificacao((c) => ({
                        ...c,
                        macro_custo: cls.macro_custo,
                        grupo_custo: cls.grupo_custo || '',
                        centro_custo: cls.centro_custo,
                        escopo_negocio: cls.escopo_negocio || '',
                        plano_conta_id: cls.id ?? null,
                        atividade: atividadeValida(cls.escopo_negocio),
                        safra_id: ehAdm ? '' : c.safra_id,
                      }));
                      setSubcentroLimpoPelaAtividade(false);
                      /* ⚠ É o mesmo gesto de quando o card muda: escolher no meio da sessão
                         é decisão de agora, e o campo esvazia. O RISCADO fica reservado para o
                         que já estava gravado — ali o operador precisa ver o que vai sair. */
                    } else {
                      /* ⚠ SEM ITEM, SEM CHAVE — nunca a anterior. Hoje não acontece (o
                         seletor só oferece o que está no seu próprio mapa), mas um `id`
                         velho ao lado de um subcentro novo é o único par que o trigger
                         resolveria para o lado errado, e ele obedece à chave. */
                      setClassificacao((c) => ({ ...c, plano_conta_id: null }));
                    }
                  }}
                  escopoNegocio={atividade ?? undefined}
                  classificacoes={classificacoes}
                  tipoOperacao={tipoOperacao}
                  search={subcentroSearch}
                  onSearchChange={setSubcentroSearch}
                  label="Subcentro *"
                  triggerClassName={compacta ? cn(fieldBg, 'h-7 text-[11px]') : fieldBg}
                  tabIndex={11}
                  disabled={subcentroDesabilitado}
                />
                {/* ⚠ CAMPO LIMPO DIZ POR QUÊ — mesma regra do campo travado abaixo. Trocar a
                    atividade apaga um subcentro de outro escopo, e um campo que esvazia
                    sozinho sem explicação parece defeito. Este modal não tem idioma de
                    "obrigatório vazio" (a validação é por toast no save), então a frase ao
                    lado é o idioma que existe aqui. */}
                {erroSubcentro && (
                  <div className="mt-0.5 text-[10px] leading-snug text-destructive" role="alert">
                    {erroSubcentro}
                  </div>
                )}
                {subcentroLimpoPelaAtividade && !subcentro && (
                  <div className="mt-0.5 text-[10px] leading-snug text-destructive">
                    o subcentro anterior era de outra atividade — escolha um novo
                  </div>
                )}
                {/* ⚠ CAMPO TRAVADO DIZ POR QUÊ, ao lado — a mesma regra do botão
                    desabilitado. Sem a frase, o operador vê um select apagado com um valor
                    que ele não escolheu e procura o defeito. */}
                {subcentroTravado && (
                  <div className="mt-0.5 text-[10px] leading-snug text-muted-foreground">
                    {motivoTravado ?? <>transferência entre contas usa esta conta do plano e nenhuma outra (fora
                    da DRE); troque o Tipo Operação para liberar</>}
                  </div>
                )}
                {/* Resumo automático dos derivados (Macro › Grupo › Centro). Somente leitura;
                    sem estado novo, sem recálculo, sem edição. "—" quando não houver derivação. */}
                <div className={cn(regua === 'linha' ? 'mt-0.5' : 'mt-1', 'text-[10px] leading-snug text-muted-foreground')}>
                  {(macroCusto || grupoCusto || centroCusto) ? (
                    <>
                      Macro: <span className="font-medium text-foreground/70">{macroCusto || '—'}</span>
                      {' · '}Grupo: <span className="font-medium text-foreground/70">{grupoCusto || '—'}</span>
                      {' · '}Centro: <span className="font-medium text-foreground/70">{centroCusto || '—'}</span>
                    </>
                  ) : '—'}
                </div>
              </div>
            </div>

            {/* ── LINHA B — Safra. Ela não cabe na linha da classificação: medido, o nome
                 mais longo do subcentro pede 291,5px e a pílula "Administrativo" 90,4, e as
                 doze colunas de 666px não comportam os três inteiros (4+6+4 = 14). Entre
                 truncar dois nomes e usar uma linha a mais, a linha a mais é mais barata. */}
            {!ocultarLinhaDaSafra && (
            <div className="grid grid-cols-12 gap-2 items-start">
              <div className="col-span-4">
                <Label className={rotuloCls}>Safra</Label>
                <Select
                  value={safraId || '__none_safra__'}
                  disabled={ehAdministrativo}
                  onValueChange={v => { setSafraTocada(true); setClassificacao((c) => ({ ...c, safra_id: v === '__none_safra__' ? '' : v })); }}
                >
                  {/* ⚠ 12px E `truncate` COM `title` — o nome inteiro cabe nesta largura
                      (medido: "Safra 26/27 Amendoim" pede 132,9px e a coluna dá 216,7),
                      mas nomes futuros podem não caber, e aí o title é quem responde. */}
                  {/* RESUMO-LANC-02 (D1, Gabriel 30/11) — no NOVO com o campo vazio, a safra da competência aparece NO CAMPO (fundo âmbar + "sugerida"):
                      é o que o banco grava ao salvar (P138: o estado segue vazio; a tela só mostra). Escolher outra vale a escolhida. */}
                  <SelectTrigger
                    title={sugeridaNaEdicao ? `${safraNome(safraId)} · sugerida pela competência (grava ao salvar)`
                      : safraId ? safraNome(safraId) : sugeridaNoCampo ? `${safraNome(safraDaCompetencia)} · sugerida pela competência` : undefined}
                    data-sugerida={sugeridaNoCampo || sugeridaNaEdicao || undefined}
                    className={cn(alturaCampo, '[&>span]:truncate', fieldBg, (sugeridaNoCampo || sugeridaNaEdicao) && 'border-[#e8cf8a] bg-[#fdf3dc] [&>span]:text-foreground',
                      /* ⚠ RISCADO SÓ QUANDO HÁ O QUE RISCAR. O traço diz "este valor não vai
                         sobreviver ao save"; num campo vazio ele não diria nada. */
                      ehAdministrativo && safraId && 'line-through opacity-60')}>
                    {/* o estado é o item "Sem safra": o nome sugerido entra no lugar do SelectValue (só o que se VÊ muda) */}
                    {sugeridaNoCampo ? <span className="min-w-0 truncate" data-testid="safra-sugerida-nome">{safraNome(safraDaCompetencia)}</span>
                      : <SelectValue placeholder="Sem safra" />}
                    {(sugeridaNoCampo || sugeridaNaEdicao) && <span className="ml-auto mr-1 shrink-0 rounded-[7px] bg-[#f6e3b0] px-1.5 text-[9.5px] font-semibold leading-[14px] text-[#7a5a06]"
                      data-testid="safra-selo-sugerida">sugerida</span>}
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none_safra__">Sem safra</SelectItem>
                    {/* ⚠ ORDEM CRONOLÓGICA PURA — FIN-SAFRA-ORDEM-02 (decisão do Gabriel,
                        11/09/2026), desfazendo o "candidatas primeiro" do FIN-ATIVIDADE-01b.
                        A lista sai na ordem em que a fonte a entrega (`ordem_exibicao` asc,
                        desempate por `nome`, em `loadSafras`): 21/22 no topo, 26/27 embaixo,
                        em qualquer competência.
                        ⚠ PÔR DUAS SAFRAS AO ALCANCE DA MÃO CUSTOU A ORDEM DE TODAS. Com
                        25/26 Amendoim e Mandioca no topo e 21/22 logo abaixo, quem procura
                        uma safra pela posição não acha nenhuma — e procurar pela posição é o
                        que se faz numa lista que já está ordenada.
                        ⚠ A SUGESTÃO NÃO MUDOU: a safra sugerida continua pré-selecionada e
                        marcada (borda tracejada + "sugerida"), agora no seu lugar
                        cronológico. O que saiu foi o empilhamento, não a sugestão. */}
                    {safrasDoCard.map(s => (
                      <SelectItem key={s.id} value={s.id}>{s.nome}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {/* P138 — A DA COMPETÊNCIA SE MOSTRA, NÃO SE PREENCHE. Campo vazio + a safra que o banco dá para a competência: na criação o
                    banco a grava ("ao salvar"); na edição ela só é gravada se o operador clicar "Usar". */}
                {/* SAFRA-NAO-PASSA-01 (C) — a sugerida já no campo, na edição: a linha diz que ela GRAVA */}
                {sugeridaNaEdicao && (
                  <div data-testid="safra-da-competencia" className="mt-0.5 text-[10px] leading-snug text-muted-foreground">
                    pela competência · grava ao salvar
                  </div>
                )}
                {!safraId && safraDaCompetencia && !ehAdministrativo && (novo ? (
                  <div data-testid="safra-da-competencia" className="mt-0.5 text-[10px] leading-snug text-muted-foreground">
                    pela competência · troque se quiser
                  </div>
                ) : (
                  <div data-testid="safra-da-competencia" className="mt-0.5 text-[10px] leading-snug text-primary">
                    sugestão: {safraNome(safraDaCompetencia)} ·{' '}
                    <button type="button" data-testid="safra-usar-sugestao" className="underline"
                      onClick={() => setClassificacao((c) => (c.safra_id ? c : { ...c, safra_id: safraDaCompetencia }))}>Usar</button>
                  </div>
                ))}
                {/* ⚠ LISTA VAZIA DIZ POR QUÊ. Silvicultura não tem nenhuma safra cadastrada
                    hoje (medido: 37 de pecuária, 9 de lavoura, zero de silvicultura), e um
                    dropdown só com "Sem safra" parece defeito da tela em vez de ausência no
                    cadastro. */}
                {!ehAdministrativo && atividade && safrasDoCard.length === 0 && (
                  <div className="mt-0.5 text-[10px] leading-snug text-muted-foreground">
                    Nenhuma safra de {ATIVIDADES.find(a => a.valor === atividade)?.rotulo} cadastrada.
                  </div>
                )}
                {/* ⚠ CAMPO DESABILITADO DIZ POR QUÊ — mesmo idioma do subcentro travado da
                    transferência, dez linhas acima. Um campo que apaga sozinho e fica cinza
                    sem explicação parece defeito, e o operador vai procurá-lo em outro lugar.
                    ⚠ DUAS FRASES PORQUE SÃO DOIS FATOS: com safra, o que importa é avisar que
                    ela SAI ao salvar; sem safra, o que importa é dizer que o campo não se
                    aplica. Uma frase só teria de mentir num dos dois casos. */}
                {ehAdministrativo && (
                  <div className="mt-0.5 text-[10px] leading-snug text-muted-foreground">
                    {safraId ? AVISO_ADMIN_SAFRA_SAI : AVISO_ADMIN_SEM_SAFRA}
                  </div>
                )}
              </div>

              {/* ── CULTURA (lavoura) ou FASE (pecuária) — AGRI-MODAL-CULTURA-01.
                   ⚠ AO LADO DA SAFRA, e não numa linha nova: safra e cultura são a mesma
                   pergunta em dois níveis ("de qual ciclo" e "de qual parte dele"), e quem
                   preenche uma confere a outra.
                   ⚠ SILVICULTURA E ADMINISTRATIVO NÃO TÊM CAMPO NENHUM: eucalipto não é
                   cultura de lavoura (é atividade própria) e administrativo não é de
                   ninguém. Campo que não se aplica não fica cinza — não existe.
                   ⚠ E A FRASE É O PULO DO GATO: "vazio" aqui não é esquecimento, é a escolha
                   de ratear. Sem ela, o operador leria o campo em branco como pendência e
                   preencheria por via das dúvidas — transformando custo compartilhado em
                   custo direto da primeira cultura da lista. */}
              {!ocultarCulturaFase && atividade === 'agricultura' && (
                <div className="col-span-4">
                  <Label className={rotuloCls}>Cultura</Label>
                  <Select value={cultura || SEM_CULTURA}
                    onValueChange={v => setClassificacao((c) => ({ ...c, cultura: v === SEM_CULTURA ? '' : v }))}>
                    <SelectTrigger className={cn(alturaCampo, '[&>span]:truncate', fieldBg)}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={SEM_CULTURA}>Todas (rateia)</SelectItem>
                      {culturasOferecidas.map(c => (
                        <SelectItem key={c.valor} value={c.valor}>
                          {c.label}
                          {/* A marca diz por que ela está no topo — sem ela, a ordem pareceria
                              arbitrária, e ordem sem motivo se lê como bug. */}
                          {culturasDaSafra.includes(c.valor) && (
                            <span className="ml-1 text-[10px] text-muted-foreground">· plantada</span>
                          )}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {!ocultarCulturaFase && atividade === 'pecuaria' && (
                <div className="col-span-4">
                  <Label className={rotuloCls}>Fase</Label>
                  <Select value={fase || SEM_CULTURA}
                    onValueChange={v => { setFaseAplicada(null); setClassificacao((c) => ({ ...c, fase: v === SEM_CULTURA ? '' : v })); }}>
                    {/* FASE-SUGERIDA-01 — a sugerida: o MESMO âmbar e o MESMO selo da safra sugerida (RESUMO-LANC-02 D1) */}
                    <SelectTrigger className={cn(alturaCampo, '[&>span]:truncate', fieldBg,
                      faseSugeridaNoCampo && 'border-[#e8cf8a] bg-[#fdf3dc] [&>span]:text-foreground')}
                      title={faseSugeridaNoCampo && fraseDaFase ? `${FASES.find((f) => f.valor === fase)?.label ?? fase} · sugerida: ${fraseDaFase}` : undefined}
                      data-sugerida={faseSugeridaNoCampo || undefined}>
                      <SelectValue />
                      {faseSugeridaNoCampo && <span className="ml-auto mr-1 shrink-0 rounded-[7px] bg-[#f6e3b0] px-1.5 text-[9.5px] font-semibold leading-[14px] text-[#7a5a06]"
                        data-testid="fase-selo-sugerida">sugerida</span>}
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={SEM_CULTURA}>Todas (rateia)</SelectItem>
                      {FASES.map(f => (
                        <SelectItem key={f.valor} value={f.valor}>{f.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {/* FASE-SUGERIDA-01 — a linha embaixo, como a da safra ("pela competência · troque se quiser"): curta, com a frase inteira no
                      title. LUGAR RESERVADO no NOVO de pecuária (a resposta chega depois: nada se desloca). Medido 01/12: a frase inteira na faixa do
                      aviso quebrava em 2–3 linhas (fornecedor longo, produto de 120 letras da nota) e empurrava a tela. */}
                  {pedeFase && (
                    <div className="mt-0.5 h-[14px] whitespace-nowrap text-[10px] leading-[14px] text-muted-foreground" data-testid="fase-de-onde"
                      title={fraseDaFase ?? undefined}>
                      {fraseDaFase && faseSugerida ? `pelo histórico (${faseSugerida.data.split('-').reverse().join('/')}) · troque se quiser` : ' '}
                    </div>
                  )}
                </div>
              )}
            </div>
            )}
    </>
  );
}
