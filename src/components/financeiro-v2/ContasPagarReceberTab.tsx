/**
 * ContasPagarReceberTab — PR-CPR-2A (esqueleto).
 *
 * A tela anti-surpresa: "o que vence, quando, somando TODAS as contas". O eixo é
 * `data_vencimento` e nada mais — é o que a separa do resto do Financeiro.
 *
 * ⚠ O TOTAL DESTA TELA NÃO CASA COM A LISTA DO FINANCEIRO, E É DE PROPÓSITO. A lista
 * recorta pela data FINANCEIRA (`COALESCE(data_pagamento, data_vencimento)`, contrato do
 * PR-FIN-OC-CONTRATO-01); esta recorta pelo VENCIMENTO. São perguntas diferentes, e fazer
 * os dois números baterem exigiria que uma das duas parasse de responder a sua.
 *
 * ⚠ CENÁRIO REAL APENAS. `cenario='meta'` fica fora — meta é planejamento, e uma obrigação
 * planejada listada ao lado das reais é exatamente a surpresa que a tela existe para evitar.
 * Não há filtro escrito aqui para isso: quem exclui `meta`, `cancelado` e `conciliado` é o
 * `aplicarPlanoNaView`, o MESMO caminho da lista paginada. Reusar é o ponto.
 *
 * Frontend puro: sem RPC, sem migration, sem tabela nova.
 */
import { motivoDaFalhaDoPdf } from '@/lib/pdf/cpr/falhaDoPdf';
import { importarDoApp } from '@/lib/app/falhaDeVersao';
import { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useCliente } from '@/contexts/ClienteContext';
import { useFazenda } from '@/contexts/FazendaContext';
import { EtapasDaAprovacao } from '@/components/financeiro-v2/EtapasDaAprovacao';
import { GuiaDaAprovacao } from '@/components/financeiro-v2/GuiaDaAprovacao';
import { BarraDaAprovacao, CartoesDaAprovacao, LARGURA_DOS_CARTOES, type LinhaDaEtapa } from '@/components/financeiro-v2/ListaDaAprovacao';
import { PainelDeDecisao } from '@/components/financeiro-v2/PainelDeDecisao';
import { Checkbox } from '@/components/ui/checkbox';
import { useLarguraDaJanela } from '@/hooks/useLarguraDaJanela';
import { useAprovacaoDaCpr } from '@/hooks/useAprovacaoDaCpr';
import { chipDaAprovacao, contarEtapas, entraNaEtapa, lancadoPorTexto, motivoSemSelecao, type EtapaCpr, type TomDoChip } from '@/lib/financeiro/aprovacaoNaCpr';
import { supabase } from '@/integrations/supabase/client';
import { notificarLancamentosMudaram, useFinanceiroV2, type LancamentoV2 } from '@/hooks/useFinanceiroV2';
import { LancamentoV2Dialog } from '@/components/financeiro-v2/LancamentoV2Dialog';
import { PageHeader } from '@/components/ui/page-header';
import { Segmentado } from '@/components/ui/segmentado';
import { TextoReservado, reservaDeNumero } from '@/components/ui/regua-tabela';
import { ChipsDeStatus, STATUS_DISPONIVEIS, STATUS_INICIAIS, alternarNaLista, pilulasDosStatus } from '@/components/financeiro-v2/ChipsDeStatus';
import { CprFluxoPrevisto } from '@/components/financeiro-v2/CprFluxoPrevisto';
import { esperarGraficoNoDom, AVISO_PDF_SEM_GRAFICO, TAMANHO_DO_GRAFICO_NO_PDF } from '@/lib/pdf/cpr/graficoDoDom';
import { lerEstimadosDaCpr } from '@/lib/financeiro/estimadosDaCprBanco';
import { origensPresentes, SEM_ESTIMADOS, tituloDoEstimado } from '@/lib/financeiro/estimadosDaCpr';
import { SeletorDePeriodo } from '@/components/ui/seletor-de-periodo';
import { dataCurta, type AtividadeDaSafra } from '@/lib/periodo/intervaloDeDatas';
/* UI-PERIODO-01b (Gabriel 04/11 18:03): a CPR soma as contas das duas atividades — "Esta safra" = os vencimentos da safra (do cadastro) */
const AS_DUAS_ATIVIDADES: readonly AtividadeDaSafra[] = ['pecuaria', 'agricultura'];
import {
  ATALHOS_CPR, periodoDoAtalho, recortarCpr, ramoDaConsultaCpr, doSegmentoCpr, contaEmAberto,
  ehReceberCpr, contaDaConta, resumoPorContaCpr, contasDaFaixaCpr, SEM_CONTA, ehTransferenciaCpr, chaveDaLinhaCpr, type ContaCpr,
  ancorasDoCaixaCpr, serieDoSaldoCpr, realizadoComCartoesCpr, ordenarDoDiaCpr, totaisDeHojeCpr, linhasDoSaldoCpr, resumoPorSemanaCpr, saldoPorContaCpr, contaEstimadaCpr, somarDiasIso,
  rodapeDoPeriodoCpr, contagemDoRodapeCpr, diaDaLinhaCpr,
  type AtalhoCpr, type PeriodoCpr, type FiltroContaCpr,
} from '@/lib/financeiro/cprRecorte';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { aplicarPlanoNaView, type LinhaViewDoc } from '@/lib/financeiro/listaPaginadaV2';
import { montarPlanoBaseV2 } from '@/lib/financeiro/filtrosBaseV2';
import { paginarTudo } from '@/lib/financeiro/paginarTudo';
import {
  contaSemExtrato, estimarSaldoEmCaixa, grupoDoTipoConta, serieDoSaldoPassado, realizadoDoCaixa, contasComRealizadoNoPeriodo,
  type ContaEmCaixa, type SaldoEmCaixa, type SeriePassado,
} from '@/lib/financeiro/saldoEmCaixa';
import { movimentoNaConta, type LinhaDaPosicao } from '@/hooks/useExtratoDaConta';
import { rotuloOrigem } from '@/v2/lib/origemLancamento';
import { useNomesDeFornecedores } from '@/hooks/useNomesDeFornecedores';
import { ChevronDown, Maximize2, Minimize2 } from 'lucide-react';
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import {
  GRUPOS_DO_FILTRO_CPR, ROTULO_DO_GRUPO_CPR, SEM_FILTROS_CPR, algumFiltroCpr, alternarFiltroCpr, apelidoCurtoDaContaCpr, chipsDosFiltrosCpr,
  fraseDosFiltrosCpr, marcadoNoFiltroCpr, opcoesDoGrupoCpr, passaNosFiltrosCpr, prontaDoCodigoCpr, type FiltrosCpr, type GrupoDoFiltroCpr,
} from '@/lib/financeiro/cprFiltros';
import { montarModeloCpr, nomeDoArquivoCpr, type EntradaDoModelo } from '@/lib/pdf/cpr/modeloCpr';
import { useParcelasDosLancamentos } from '@/hooks/useParcelasDosLancamentos';
import { nomeEParcela } from '@/lib/financiamentos/nomeDaParcela';
import { montarPayloadExcelCpr } from '@/lib/financeiro/cprExcel';
import { triggerXlsxDownload } from '@/lib/xlsxDownload';
import { COR_SINAL } from '@/lib/oc/contaCorrente';
import { STATUS_FILTRO_COR, STATUS_FILTRO_LABEL } from '@/lib/financeiro/statusFinanceiro';
import { formatMoeda } from '@/lib/calculos/formatters';
import { larguraMinimaCpr, maiorValorCpr, reguaDaCpr, FORNECEDOR_MAXIMO_CPR, SUBCENTRO_MAXIMO_CPR, type Regua } from '@/lib/financeiro/cprLargura';
import { ORDEM_PADRAO_CPR, ROTULO_DA_COLUNA_CPR, faixaDosVencidosCpr, numeroCurtoDoDocCpr, ordenarLinhasCpr, proximaOrdemCpr, saldoPorLinhaCpr, saldoAntesDoGrupoCpr, type ChavesDaLinhaCpr, type ColunaCpr, type OrdemCpr } from '@/lib/financeiro/cprOrdem';
import { CprVencidosDialog } from '@/components/financeiro-v2/CprVencidosDialog';
import { MOTIVO_NAO_VAI_ACONTECER_CPR, MOTIVO_NAO_VAI_DESLIGADO, formDoNovoVencimentoCpr } from '@/lib/financeiro/cprConfirmarVencido';
import { hojeLocal as hojeNoClique } from '@/lib/datas/hojeLocal';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { docDaLinha, type DocumentoDaLinha } from '@/lib/financeiro/documentoHelper';
import { CelulaVinculos } from '@/components/financeiro-v2/ColunasDaListaV2';
import { vinculosDaLinha } from '@/lib/financeiro/colunasDaListaV2';
import { consumirRetornoCpr, guardarRetornoCpr } from '@/lib/financeiro/cprRetorno';

import { SearchableSelect } from '@/components/ui/searchable-select';
// ─────────────────────────────────────────────────────────────────────────────
// Vocabulário da tela
// ─────────────────────────────────────────────────────────────────────────────

/** A linha da view, mais a PONTA quando é transferência (posta pelo dono do recorte, `pontasCpr`). */
type LinhaCpr = LinhaViewDoc & Pick<ContaCpr, 'ponta' | 'chave'>;
type Segmento = 'pagar' | 'receber' | 'ambos';
/** As duas visões da tela. A Lista é o default; o Fluxo é a mesma pergunta acumulada. */
type Visao = 'lista' | 'fluxo';

/**
 * ⚠ A UNIÃO PRECISA DAS DUAS PONTAS mesmo com só uma viva. O `Segmentado` resolve o seu `T`
 * pelo `valor` (é o que o `NoInfer` das opções garante), então declarar a constante como
 * `'vencimento'` faria a opção desligada de "categoria" virar erro de compilação. Nomear a
 * união é o que permite a opção existir desligada — que é o idioma da casa para dizer para
 * onde a tela vai sem fingir que já chegou.
 */
type Agrupamento = 'vencimento' | 'categoria';
const agrupamento: Agrupamento = 'vencimento';

/** Os três status que a tela liga de saída. `realizado` existe e nasce DESLIGADO. */
/* P79 — as pílulas de status e o padrão moram no componente compartilhado (a Visão Geral usa o MESMO) */
const PILULAS_DA_CPR = pilulasDosStatus(STATUS_DISPONIVEIS);

/**
 * O corte do destaque — R$ 100.000.
 *
 * ⚠ MEDIDO, NÃO ARBITRADO: no NJ ele marca 3 das 110 linhas dos 90 dias (a amortização
 * Sicredi de 500k, os juros de 100,5k e mais uma). Em R$ 50.000 seriam 4. Um corte que
 * marca metade da lista não destaca nada.
 */
const CORTE_DESTAQUE = 100_000;

/**
 * A RÉGUA TIPOGRÁFICA DA LISTA — PR-CPR-2A.3.1, e ela é um NÚMERO, não um gosto.
 *
 * ⚠ A HIERARQUIA ESTAVA INVERTIDA (A18): a linha de lançamento vinha em 11px com a descrição
 * em peso 500 e o valor do grande em 12px/600, enquanto a faixa do dia — o resumo — ficava em
 * 10px. O detalhe gritava mais alto que o agrupamento, e o olho tinha de LER para achar onde o
 * dia começa. Quem manda numa lista agrupada é a faixa.
 *
 *   faixa do dia      11px / 500 / altura 20   ← o único texto acima de 10px
 *   total do grupo    11px / 500               ← acompanha a faixa, é parte dela
 *   linha inteira     10px / 400 / altura 18   ← todas as células, valor incluído
 *   cabeçalho coluna  10px / 400 / altura 22
 *
 * ⚠ PISO 10px NESTA TELA, e ele é mais alto que o piso global de 9,5px do CLAUDE.md por
 * decisão do briefing. A pílula de status subiu de 9,5 para 10 por causa dele.
 * ⚠ E NENHUMA CÉLULA EM NEGRITO. Peso é hierarquia, e a hierarquia desta lista já está dita
 * pela faixa; repeti-la na linha é desfazê-la.
 */

/**
 * A RÉGUA DE COLUNAS — uma só, para o cabeçalho, as linhas e o total do grupo.
 *
 * ⚠ TRÊS LUGARES DESENHAM A MESMA GRADE, e é por isso que as larguras moram aqui: o cabeçalho
 * de coluna, a linha do lançamento e o total da faixa de data têm de ficar alinhados no pixel.
 * Três listas de classes copiadas divergem no primeiro ajuste — e aí o total do grupo deixa de
 * cair embaixo da coluna Valor, que é a única razão de ele estar à direita.
 *
 * ⚠ AS LARGURAS FORAM MEDIDAS, NÃO ARBITRADAS. A 1168px a barra lateral (`w-52` = 208px) deixa
 * 960px para a tela; menos `px-4` do container, a borda do cartão e o `px-3` da linha, sobram
 * ~899px. Com os fixos abaixo (624px) e os oito vãos (48px), a Descrição fica com ~227px —
 * cerca de 45 caracteres a 10px. Sobre 1.175 lançamentos visíveis no proto: descrição p95 49
 * (mediana 18), fornecedor p95 37 (mediana 20), banco p95 16 (máximo 25).
 *
 * ⚠ A DESCRIÇÃO ENCOLHEU DE PROPÓSITO em PR-CPR-2A.3.2 — ela tinha ~331px e comia as vizinhas,
 * que truncavam cedo. Agora ela cobre a mediana com folga e trunca (com `title`) acima de 45
 * caracteres, enquanto Fornecedor, Origem e Status ganharam o que ela devolveu e a coluna Doc
 * coube no que sobrou.
 * ⚠ FORNECEDOR E BANCO CONTINUAM SEPARADOS — a fusão foi vetada pelo Gabriel na 2A.3.2, e não
 * foi necessária: a conta fecha sem rolagem horizontal a 1168px.
 */
/**
 * CPR-SALDO-DIA-01 — A RÉGUA, em px, uma por modo. Cabeçalho, "Saldo hoje", faixa do dia, linha e rodapé leem a MESMA.
 * 0 = a coluna não existe no modo. Número, data e status NUNCA cortam.
 * CPR-LARGURA-01 (Gabriel 03/11 19:50): a régua é do dono (`reguaDaCpr`, `cprLargura.ts`) — datas, NF e Status justos, os três valores
 * na largura do MAIOR VALOR do período (em degraus) e Descrição, Fornecedor e Subcentro dividem a sobra (`ESTICA`); a lista cabe a
 * 1.280px, sem barra horizontal. Era P152 (Fornecedor 176 e Subcentro 166 fixos, NF 60 e os valores 80/94/94): 1.161px de mínimo.
 */
/** A sobra em partes iguais: Descrição, Fornecedor e Subcentro (a largura mínima da lista garante o piso de cada uma). */
const ESTICA: CSSProperties = { flex: '1 1 0', minWidth: 0 };
const larg = (px: number): CSSProperties => ({ width: px, flexShrink: 0 });
/** As três células de valor de uma faixa (dia, vencidos, saldo hoje, rodapé): a MESMA grade das linhas. */
const moedaComSinal = (v: number) => `${v < 0 ? '−' : ''}${formatMoeda(Math.abs(v))}`;
/** Fundo OPACO da faixa do dia: 12 % de primary sobre o cartão (sticky pede opaco — `bg-primary/12` deixaria a linha passar por baixo). */
const FUNDO_DIA = 'bg-[color-mix(in_srgb,hsl(var(--primary))_12%,hsl(var(--card)))]';
const FUNDO_VENCIDOS = 'bg-[color-mix(in_srgb,#b91c1c_9%,hsl(var(--card)))]';
const MOTIVO_SALDO_DOIS_LADOS = 'saldo considera a pagar e a receber';

/**
 * AS TRÊS EXCEÇÕES AO PISO DE 10px DESTA TELA — autorizadas nominalmente, PR-CPR-2A.3.2.
 *
 * O piso da lista é 10px (2A.3.1) e continua valendo para todo o resto. Estas três descem, e
 * cada uma tem motivo próprio:
 *
 *   `doc`     8px — é um NÚMERO de conferência, não texto de leitura corrida. Só 46 dos 1.144
 *                   lançamentos visíveis têm um, e ele existe para bater com o papel na mão,
 *                   não para ser lido varrendo a lista.
 *   `status`  9px — "Programado" é a palavra mais longa do vocabulário e em 10px não cabia na
 *                   coluna sem virar "Program…". Truncar um estado é pior que reduzi-lo: meia
 *                   palavra não diz em que etapa o lançamento está.
 *   `quando`  9px — o "em 17 dias" da faixa é o SUFIXO do rótulo do dia, não o rótulo. Mantê-lo
 *                   em 11px fazia a contagem competir com a data, que é o que identifica o
 *                   grupo. O dia e a data continuam em 11px.
 *
 * ⚠ NENHUMA OUTRA CÉLULA DESCE. Se algo novo não couber em 10px, a saída é a largura da
 * coluna, nunca a fonte — e se a largura não houver, reporta-se.
 */
/** CPR-CONTA-01: quantas contas a faixa do resumo desenha antes do "+N" — MEDIDO a 1.126px (ver CLAUDE.md). */
const MAX_CONTAS_NA_FAIXA = 4;
/* P80 (Gabriel 23/10) — o valor de cada conta da faixa "A pagar por conta" ocupa SEMPRE a largura do maior valor possível (até
   R$ 9.999.999.999,99): trocar o período ("Mês atual") mudava o valor e a largura do botão, e os vizinhos andavam (ui-desloca). */
const RESERVA_DO_VALOR_NA_FAIXA = `R$\u00a0${reservaDeNumero(10)},99`;
/* CPR-LAYOUT-03 (mock aprovado 15/11 11:25) — a régua tipográfica do mock: a linha a 12px; DATAS a 10,5px e a NF a 10px (ponto 1); o
   status a 10,5px; a linha do dia e o fim do período a 12px negrito (ponto 7), nada maior. Safra e Faz. (ampliado) com as datas. */
/* CPR-LAYOUT-04 (Gabriel 24/11 07:28) — a linha a 11px e 22px de altura; as DATAS a 10px cinza; o cabeçalho a 10,5; as faixas seguem a
   12px negrito. O status a 10px (abaixo da linha, como as datas). */
const FONTE_LINHA = 'text-[11px]';
const FONTE_STATUS = 'text-[10px]';
const FONTE_DATA = 'text-[10px]';
const FONTE_NF = 'text-[10px]';
const FONTE_FINA = FONTE_DATA;
const FONTE_QUANDO = 'text-[10.5px]';
/** CPR-LAYOUT-03 (ponto 8) — a Descrição fica com a sobra: o dobro do Fornecedor e do Subcentro, que param no tamanho do mock. */
const ESTICA_DESCRICAO: CSSProperties = { flex: '2 1 0', minWidth: 0 };
const ESTICA_FORNECEDOR: CSSProperties = { flex: '1 1 0', minWidth: 0, maxWidth: FORNECEDOR_MAXIMO_CPR };
const ESTICA_SUBCENTRO: CSSProperties = { flex: '1 1 0', minWidth: 0, maxWidth: SUBCENTRO_MAXIMO_CPR };
/** Fundo do fim do período (o mock: azul claro, filete navy em cima) — a cor do saldo lê nele. */
/* BPO-FUNCIONAR-01 — o chip da coluna Aprovação: âmbar aguardando, verde aprovado, vermelho recusado */
const COR_DO_CHIP: Record<TomDoChip, string> = {
  aguardando: 'bg-amber-50 text-amber-800', aprovado: 'bg-emerald-50 text-emerald-700', recusado: 'bg-rose-50 text-rose-700', neutro: 'text-muted-foreground',
};
const ROTULO_ETAPA_MINUSCULO: Record<Exclude<EtapaCpr, 'tudo'>, string> = { aprovar: 'para aprovar', pagar: 'para pagar', agendados: 'agendados', pagos: 'pagos' };
const FUNDO_FIM = 'bg-[color-mix(in_srgb,hsl(var(--primary))_16%,hsl(var(--card)))]';
/** CPR-LAYOUT-03 (ponto 5) — saldo positivo VERDE, negativo VERMELHO, em toda linha (regra do sistema, Gabriel 15/11 11:25). */
const corDoSaldo = (v: number) => (v < 0 ? COR_SINAL.neg : COR_SINAL.pos);
/** O valor com o sinal do lado: "+447.261,84" (a receber) · "−1.893,33" (a pagar) — sem "R$", como no mock. */
const valorComSinal = (v: number) => `${v < 0 ? '−' : v > 0 ? '+' : ''}${formatMoeda(Math.abs(v)).replace(/^R\$\s?/, '')}`;
/** CPR-LAYOUT-03 — a linha-resumo dos vencidos no dia de hoje. */
const textoDosVencidosNoDia = (n: number) => `${n} ${n === 1 ? 'conta vencida' : 'contas vencidas'} em aberto · fora da tabela (faixa do topo) · contam no saldo de hoje`;
/** O saldo sem "R$" ("1.102.483,83" · "−252.098,38"). */
const saldoSemMoeda = (v: number) => `${v < 0 ? '−' : ''}${formatMoeda(Math.abs(v)).replace(/^R\$\s?/, '')}`;


/**
 * Quantos meses para trás procurar a âncora conciliada de cada conta.
 *
 * ⚠ SEIS, E O NÚMERO FOI MEDIDO: nesta janela o cliente mais pesado (NJ) tem 3.155 realizados,
 * que cabem em quatro levas do PostgREST, e as 20 contas de todos os clientes do proto acharam
 * âncora dentro dela. Uma janela maior tornaria o card caro para atender a um caso que não
 * existe; uma menor deixaria conta sem âncora — e conta sem âncora fica FORA do total.
 */
const MESES_BUSCA_ANCORA = 6;

/** O `YYYY-MM` deslocado de N meses a partir de hoje. */
export function mesRelativoAoHoje(hoje: Date, deslocamento: number): string {
  const d = new Date(hoje.getFullYear(), hoje.getMonth() + deslocamento, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/** O `YYYY-MM` de N meses atrás — o piso da busca pela âncora. */
function mesDeCorte(hoje: Date, meses: number): string {
  const d = new Date(hoje.getFullYear(), hoje.getMonth() - meses, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Datas — tudo em horário LOCAL, nunca em UTC
// ─────────────────────────────────────────────────────────────────────────────

/**
 * ⚠ `toISOString()` NÃO SERVE AQUI. Ele converte para UTC, e a três horas de fuso o "hoje"
 * do Brasil vira "amanhã" depois das 21h — a janela inteira anda um dia, e o operador vê a
 * lista mudar à noite sem nada ter mudado. As datas do banco são `date` (sem fuso), então
 * a comparação tem de nascer local.
 */
function isoLocal(d: Date): string {
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

function hojeLocal(): Date {
  const agora = new Date();
  return new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
}

/** Dias entre duas datas locais (positivo = no futuro). */
function diasAte(iso: string, hoje: Date): number {
  const alvo = parseISO(iso);
  const base = new Date(alvo.getFullYear(), alvo.getMonth(), alvo.getDate());
  return Math.round((base.getTime() - hoje.getTime()) / 86_400_000);
}

/**
 * A faixa que encabeça cada grupo, em DUAS partes: "Sexta · 19 set" e "em 3 dias".
 *
 * ⚠ SEPARADAS PORQUE TÊM TAMANHOS DIFERENTES — PR-CPR-2A.3.2. O dia e a data identificam o
 * grupo e ficam em 11px; a contagem é contexto e vai a 9px. Numa string só, reduzir o sufixo
 * exigiria recortá-lo no JSX por índice — que quebra no dia em que o texto mudar de forma.
 * ⚠ E A PRIMEIRA LETRA SOBE AQUI, não no CSS. `format` do date-fns devolve "sexta" minúsculo, e
 * o `capitalize` do CSS agiria sobre CADA palavra do elemento; a faixa tem três ("sexta · 19
 * set"), e "19 Set" não é o que se quer.
 */
function faixaDaData(iso: string, hoje: Date): { dia: string; quando: string } {
  const d = parseISO(iso);
  /* CPR-AJUSTES-20-10: a data COMPLETA (dd/mm/aaaa) — "Quarta-feira · 21/10/2026" */
  const cru = format(d, "EEEE · dd/MM/yyyy", { locale: ptBR });
  const dia = cru.charAt(0).toUpperCase() + cru.slice(1);
  const n = diasAte(iso, hoje);
  const quando = n === 0 ? 'hoje'
    : n === 1 ? 'amanhã'
    : n === -1 ? 'ontem'
    : n > 0 ? `em ${n} dias`
    : `vencido há ${Math.abs(n)} dias`;
  return { dia, quando };
}

// ─────────────────────────────────────────────────────────────────────────────
// Tela
// ─────────────────────────────────────────────────────────────────────────────

interface Grupo {
  chave: string;
  /** CPR-SALDO-DIA-01: os dois subgrupos de vencidos, o intervalo "entre hoje e de", os dias do período, e "Sem vencimento". */
  /** CPR-CAIXA-INICIAL-SEMPRE-01: 'hoje' é a MARCA de hoje no meio da lista (o saldo em caixa), no lugar dela no tempo. */
  /* CPR-AJUSTES-20-10: o "Saldo hoje" e os dois grupos de vencidos sairam — hoje e' um DIA (com os vencidos dentro); 'vencidos' so'
     existe fora de um período que contém hoje. */
  /* CPR-AJUSTES-20-10c: 'saem_hoje' — período encerrado, os vencidos em aberto do período, DEPOIS da linha "Fim do período". */
  tipo: 'vencidos' | 'entre' | 'dia' | 'sem_vencimento' | 'saem_hoje';
  titulo: string;
  /** O sufixo de contagem ("em 3 dias"). Vazio fora dos dias. */
  quando: string;
  dica?: string;
  /** As linhas LISTADAS (o segmento governa a listagem). */
  linhas: LinhaCpr[];
  /** Totais das contas EM ABERTO do grupo, dos DOIS lados (o saldo é da conta, não do segmento). */
  pagar: number;
  receber: number;
  /** O saldo depois do grupo; `undefined` = o grupo não tem saldo (vencidos fora do período, sem vencimento); `null` = não há saldo em caixa. */
  saldo: number | null | undefined;
  /** dia antes de hoje: os totais e o saldo são os REALIZADOS (do dono do caixa) */
  passado?: boolean;
  /** o dia de hoje (os vencidos entram nele) */
  hoje?: boolean;
  /** o aviso dos vencidos anteriores à conciliação (a faixa de hoje o escreve em âmbar) */
  avisoHoje?: string;
  /** CPR-AJUSTES-20-10b — o bloco vem ANTES da linha do Caixa inicial (os vencidos do período futuro: o Caixa inicial já os desconta) */
  antesDoCaixaInicial?: boolean;
  /** CPR-AJUSTES-20-10c — o bloco vem DEPOIS da linha "Fim do período" e fica fora da soma dela (o grupo "Saem hoje") */
  depoisDoFim?: boolean;
  /** a frase curta sob o título do bloco */
  frase?: string;
  /** CPR-LAYOUT-03 — hoje: os vencidos SAÍRAM da tabela (faixa no topo + "Ver e confirmar"); eles seguem contando no saldo de hoje,
   *  então o dia abre com UMA linha-resumo deles (quantos e o líquido), para o saldo de cada linha fechar no "Saldo em". */
  vencidosHoje?: { contas: number; liquido: number };
}

export function ContasPagarReceberTab({ onIntensiveToggle, onAbrirFinanciamento, onAbrirRecorrencia, etapaInicial = 'tudo' }: {
  /** BPO-FUNCIONAR-01 — "Aprovar pagamentos" do menu abre a CPR já em "Para aprovar" (sem aprovação ligada, a etapa não aparece). */
  etapaInicial?: EtapaCpr;
  /** CPR-SALDO-DIA-01: o MESMO mecanismo do "Ampliar" da lista de Lançamentos — o shell esconde a lateral. */
  onIntensiveToggle?: (ativo: boolean) => void;
  /** PARC-CADEIA-01 — "Abrir o contrato" do aviso de parcela de compra parcelada. Ausente = a pessoa não acessa a tela do
   *  contrato: o atalho não é oferecido. O shell volta para cá ao sair do contrato. */
  onAbrirFinanciamento?: (financiamentoId: string) => void;
  /** P152 — o selo R abre a regra da recorrência (ida e volta: a tela volta com o mesmo recorte). Ausente = o R é só a marca. */
  onAbrirRecorrencia?: (recorrenciaId: string) => void;
} = {}) {
  const { clienteAtual, isAdmin } = useCliente();
  const clienteId = clienteAtual?.id ?? null;
  const { fazendaAtual, fazendas } = useFazenda();
  const fazScope = fazendaAtual?.id && fazendaAtual.id !== '__global__' ? fazendaAtual.id : null;
  const queryClient = useQueryClient();
  const fin = useFinanceiroV2();

  /* PARC-CADEIA-01 — o instantâneo da ida ao contrato, lido UMA vez na montagem (e apagado): a volta reabre no mesmo recorte. */
  const [retorno] = useState(consumirRetornoCpr);
  const [visao, setVisao] = useState<Visao>(retorno?.visao ?? 'lista');
  /* CPR-PERIODO-VENCIDOS-01 — UM PERÍODO, igual nas duas visões. O atalho dá as datas; editar uma data vira "Escolher datas".
     CPR-AJUSTES-20-10c: os vencidos não têm caixa — o dono diz onde cada um mora.
     P106 (Gabriel 26/10) — a tela ABRE SEMPRE em "Mês atual" e em "Ambos": período e lado NÃO se restauram (nem do instantâneo da
     volta do contrato); os outros filtros (visão, conta, status, ampliado) seguem como antes. Dentro da tela, trocar é livre. */
  const [atalho, setAtalho] = useState<AtalhoCpr>('atual');
  const [datas, setDatas] = useState<PeriodoCpr | null>(null);
  /* CPR-CONTA-01 — o filtro de conta: `null` = todas; um id; ou `SEM_CONTA`. Trocar de cliente volta a "Todas". */
  const [contaSel, setContaSel] = useState<FiltroContaCpr>(retorno?.contaSel ?? null);
  /* trocar de CLIENTE volta a "Todas"; a montagem não é troca (senão a conta restaurada da ida ao contrato seria apagada) */
  const clienteDaConta = useRef(clienteId);
  useEffect(() => {
    if (clienteDaConta.current === clienteId) return;
    clienteDaConta.current = clienteId;
    setContaSel(null);
  }, [clienteId]);
  const [segmento, setSegmento] = useState<Segmento>('ambos');
  /** CPR-LAYOUT-03 — toda coluna ordena; abre (e volta) pelo vencimento crescente, dentro de cada grupo. */
  const [ordem, setOrdem] = useState<OrdemCpr>(ORDEM_PADRAO_CPR);
  /** CPR-LAYOUT-04 — os filtros do botão "Filtros" (Origem · Forma · Pagamento); cada um ativo vira um chip com ✕. */
  const [filtros, setFiltros] = useState<FiltrosCpr>(SEM_FILTROS_CPR);
  /** CPR-LAYOUT-03 (pontos 2–3) — a lista dos vencidos, aberta pelo "Ver e confirmar" da faixa. */
  const [vencidosAbertos, setVencidosAbertos] = useState(false);
  const [statusLigados, setStatusLigados] = useState<string[]>(retorno?.statusLigados ?? STATUS_INICIAIS);
  const [lancEdicao, setLancEdicao] = useState<LancamentoV2 | null>(null);
  /* P152 — o "NF nnnn" abre o lançamento direto na aba Documentos (a regra de abrir a nota mora lá) */
  const [abaDoModal, setAbaDoModal] = useState<'documentos' | undefined>(undefined);
  const [abrindo, setAbrindo] = useState(false);
  /* Ampliar/Recolher — estado LOCAL; sair da tela desliga (o shell volta a mostrar a lateral). */
  const [ampliado, setAmpliado] = useState(retorno?.ampliado ?? false);
  useEffect(() => { onIntensiveToggle?.(ampliado); }, [ampliado, onIntensiveToggle]);
  useEffect(() => () => { onIntensiveToggle?.(false); }, [onIntensiveToggle]);

  /**
   * ⚠ OS CATÁLOGOS CARREGAM COM A TELA, NÃO COM O CLIQUE — a lição está escrita em
   * `ExtratoGerencialTab:120-129`: sem `fornecedores`/`contas`/`safras`/`classificacoes` o
   * `LancamentoV2Dialog` abre com os selects em branco e o Salvar grava nulo por cima do que
   * havia. Lista vazia é lista válida — nenhum tipo acusa, e o estrago só aparece depois.
   * ⚠ O SINAL É "AS QUATRO CARGAS TERMINARAM", NUNCA "os arrays têm conteúdo". Medir por
   * `length > 0` travaria para sempre a tela de um cliente que legitimamente ainda não tem
   * fornecedor cadastrado — e "vazio porque acabou de carregar" e "vazio porque não existe"
   * são exatamente as duas coisas que este guarda precisa distinguir.
   */
  const [catalogosProntos, setCatalogosProntos] = useState(false);
  useEffect(() => {
    let vivo = true;
    setCatalogosProntos(false);
    void Promise.all([
      fin.loadContas(), fin.loadClassificacoes(), fin.loadFornecedores(), fin.loadSafras(),
    ]).then(() => { if (vivo) setCatalogosProntos(true); });
    return () => { vivo = false; };
  }, [fin.loadContas, fin.loadClassificacoes, fin.loadFornecedores, fin.loadSafras]);

  /* CPR-SALDO-DIA-01 (G): o Fluxo NÃO força mais "Ambos" ao entrar. A única razão era proteger a linha de saldo, que seguia o
     segmento; agora o saldo do gráfico é SEMPRE dos dois lados (a série do dono) e o segmento só decide as barras. */

  const hoje = useMemo(() => hojeLocal(), []);
  const hojeIso = useMemo(() => isoLocal(hoje), [hoje]);
  const periodo = useMemo<PeriodoCpr>(
    () => (atalho === 'datas' && datas ? datas : periodoDoAtalho(atalho === 'datas' ? 'atual' : atalho, hojeIso)),
    [atalho, datas, hojeIso]);
  /* UI-PERIODO-01 — "Escolher datas" é o componente único de período (atalhos + dois calendários): aplicar passa a "Escolher datas" */
  const escolherDatas = (i: { de: string; ate: string }) => { setDatas({ de: i.de, ate: i.ate }); setAtalho('datas'); };
  const escolherAtalho = (a: AtalhoCpr) => { if (a === 'datas') setDatas(periodo); setAtalho(a); };

  // ── Leitura ────────────────────────────────────────────────────────────────
  /**
   * ⚠ UMA CONSULTA SERVE OS TRÊS SEGMENTOS E OS DOIS NÚMEROS DO TOPO. O recorte por
   * pagar/receber acontece em memória, e não na ida: o card "A receber" tem de mostrar o
   * seu total mesmo com o segmento em "A Pagar". Filtrar por segmento no servidor obrigaria
   * a duas consultas para pintar a mesma barra.
   */
  const { data: linhas = [], isFetching } = useQuery({
    /* ⚠ SEM A VISÃO NA CHAVE: Lista e Fluxo leem a MESMA busca (período ∪ vencidos em aberto ∪ sem vencimento). */
    queryKey: ['cpr-lancs', clienteId, fazScope, periodo.de, periodo.ate, statusLigados.join(','), hojeIso],
    enabled: !!clienteId && statusLigados.length > 0,
    queryFn: async (): Promise<LinhaCpr[]> => {
      if (!clienteId) return [];
      const plano = montarPlanoBaseV2(
        clienteId,
        fazScope ? { fazenda_id: fazScope } : {},
        { relacao: 'view', semRecorteTemporal: true },
      );
      const ramo = ramoDaConsultaCpr(periodo, hojeIso);
      return paginarTudo<LinhaCpr>(async (de, tamanho) => {
        let q = aplicarPlanoNaView(fin.abrirView('*'), plano)
          .in('status_transacao', statusLigados)
          /* CPR-TRANSFERENCIAS-NO-FLUXO-01 (Gabriel, 09/10/2026): a tela mostra o FLUXO da conta — a transferência VEM, e o
             dono do recorte a abre nas duas pontas (`pontasCpr`: saída na origem, entrada no destino). */
          /* OC-VENDA-ENTREGAS-01b (D3): sem caixa nao e' conta a pagar nem a receber — a entrega da conta corrente, o
             barter e o consumo nascem `realizado` sem conta e sem dinheiro. Sai SEMPRE, inclusive com o filtro
             Realizado ligado. NULL conta como caixa, como na lista. */
          .or('sem_movimentacao_caixa.is.null,sem_movimentacao_caixa.eq.false');
        if (ramo) q = q.or(ramo);
        const { data, error } = await q
          .order('data_vencimento', { ascending: true, nullsFirst: false })
          .order('id', { ascending: true })
          .range(de, de + tamanho - 1);
        if (error) throw error;
        const leva = data ?? [];
        return { linhas: leva, brutas: leva.length };
      });
    },
  });

  /* BPO-FUNCIONAR-01 (mock aprovado 24/11; Code 6 07:13) — a APROVAÇÃO DENTRO DA CPR, na MESMA tabela: com o BPO ligado, as etapas no
     topo (recortes destas linhas), a caixa de seleção e as colunas Aprovação · Lançado por na régua (`reguaDaCpr(…, true)`), a barra de
     seleção no lugar da faixa do rodapé e, ao clicar em "Para aprovar", o painel de decisão. O estado vem pronto do banco
     (`fn_aprovacao_estados`, 118500). BPO desligado: nada é lido e a tela é a de sempre (a régua nem ganha as colunas). */
  const [etapa, setEtapa] = useState<EtapaCpr>(etapaInicial);
  const saidasDaTela = useMemo(() => {
    const vistos = new Set<string>();
    return linhas.filter((l) => l.tipo_operacao === '2-Saídas' && !vistos.has(l.id) && vistos.add(l.id));
  }, [linhas]);
  const idsDasSaidas = useMemo(() => saidasDaTela.map((l) => l.id), [saidasDaTela]);
  const aprovacao = useAprovacaoDaCpr(clienteId, idsDasSaidas);
  const soAsMinhas = aprovacao.config?.souAprovador === true;
  const euId = aprovacao.config?.euId ?? null;
  const contagensDaEtapa = useMemo(() => contarEtapas(saidasDaTela, aprovacao.estados, soAsMinhas), [saidasDaTela, aprovacao.estados, soAsMinhas]);
  const etapaAtiva = aprovacao.ligado && visao === 'lista' && etapa !== 'tudo';
  /* a etapa de recorte (sem "Tudo"), para quem só desenha recortes (os cartões do celular) */
  const etapaDeRecorte: Exclude<EtapaCpr, 'tudo'> | null = etapa === 'tudo' ? null : etapa;
  const naEtapa = (l: Pick<LinhaCpr, 'id' | 'status_transacao' | 'tipo_operacao'>) =>
    !etapaAtiva || entraNaEtapa(etapa, l, aprovacao.estados.get(l.id), soAsMinhas);
  const decidivel = (id: string) => {
    const a = aprovacao.estados.get(id);
    return etapaAtiva && etapa === 'aprovar' && motivoSemSelecao(a, !!euId && a?.lancadoPor === euId) === null;
  };
  const [marcadas, setMarcadas] = useState<ReadonlySet<string>>(new Set());
  const marcar = (id: string, v: boolean) => setMarcadas((m) => { const n = new Set(m); if (v) n.add(id); else n.delete(id); return n; });
  const [painel, setPainel] = useState<number | null>(null);
  /* a lista do painel é uma FOTO de quando ele abriu: decidir muda o estado, a lista não encolhe embaixo do ‹ › */
  const [listaDoPainel, setListaDoPainel] = useState<LinhaDaEtapa[]>([]);
  /* o guia ("Como funciona"; o admin liga e configura por ele — o passo 6) mora aqui desde que a tela própria saiu */
  const [guia, setGuia] = useState<{ aberto: boolean; passo: number }>({ aberto: false, passo: 0 });
  const largura = useLarguraDaJanela();

  // ── Saldo em caixa ─────────────────────────────────────────────────────────
  /**
   * ⚠ QUEM ENTRA NO CAIXA É `grupoDoTipoConta`, e a lista é BRANCA: corrente é disponível,
   * investimento e PERMUTA são aplicado, cartão e tipo desconhecido ficam fora. A permuta
   * entrou em PR-CPR-2A.2 — é dinheiro que se transfere para conta corrente, só não é dinheiro
   * livre. A régua mora na lib, não aqui, porque a tela não é lugar de decidir o que é caixa.
   *
   * ⚠ A SOMA MUDOU DE REGRA EM PR-CPR-2A.1, e o card antigo era um número fantasma: ele pegava
   * o MAIOR `ano_mes` de cada conta, e como as contas fecham em meses diferentes a soma
   * misturava competências. Na Vera dava R$ 462.109,65 — Itaú Personalite de setembro com Itaú
   * CDI de AGOSTO, quando o CDI já havia caído 205 mil em setembro. Agora cada conta parte do
   * último mês que CONCILIA e soma os realizados desde aquela posição: R$ 198.299,74, o mesmo
   * que a Conciliação mostra. Quem decide é `estimarSaldoEmCaixa`, que é puro e testado.
   */
  /* P82 — os cartões do cliente e o saldo deles hoje (a fatura em aberto), pela MESMA regra do banco que a Visão Geral usa
     (`fn_cpr_cartoes`): a ponta no cartão conta como dentro do caixa e o saldo entra na série em "todas as contas". */
  const { data: cartoesDoCliente } = useQuery({
    queryKey: ['cpr-cartoes', clienteId, isoLocal(hoje)],
    enabled: !!clienteId,
    queryFn: async (): Promise<{ ids: ReadonlySet<string>; saldo: number }> => {
      const { data, error } = await (supabase.rpc as any)('fn_cpr_cartoes', { p_cliente: clienteId, p_hoje: isoLocal(hoje) });
      if (error) throw error;
      return { ids: new Set<string>((data?.ids ?? []) as string[]), saldo: Number(data?.saldo ?? 0) };
    },
  });
  const cartoes = cartoesDoCliente?.ids;
  const { data: caixaTodas } = useQuery({
    queryKey: ['cpr-caixa', clienteId, isoLocal(hoje)],
    enabled: !!clienteId,
    queryFn: async (): Promise<(SaldoEmCaixa & { passado: SeriePassado; argumentos: Parameters<typeof estimarSaldoEmCaixa>[0] }) | null> => {
      if (!clienteId) return null;
      const { data: contasRaw } = await supabase
        .from('financeiro_contas_bancarias')
        .select('id, nome_conta, nome_exibicao, tipo_conta')
        .eq('cliente_id', clienteId)
        .eq('ativa', true);
      const doCaixa = (contasRaw ?? []).filter((c) => grupoDoTipoConta(c.tipo_conta) !== 'fora');
      if (doCaixa.length === 0) return null;

      /**
       * O acumulado de sempre das contas SEM extrato — só para a nota "a conferir".
       *
       * ⚠ UMA CONSULTA A MAIS, E SÓ PARA A PERMUTA: é a única conta sem extrato do proto (69
       * lançamentos). Ela NÃO entra no total — quem manda no número é o saldo declarado, o
       * mesmo que a tela de Saldos mostra. O que ela responde é se esse declarado explica a
       * conta: a permuta do NJ declara R$ 0,00 em ago/2026 e carrega R$ 264.875,89 de barter
       * entre 2023 e 2026. Sem esta pergunta, essa diferença ficaria invisível.
       */
      const idsSemExtrato = doCaixa.filter((c) => contaSemExtrato(c.tipo_conta)).map((c) => c.id);
      const acumulado = new Map<string, number>();
      if (idsSemExtrato.length > 0) {
        const historico = await paginarTudo<LinhaDaPosicao>(async (de, tamanho) => {
          const { data, error } = await supabase
            .from('financeiro_lancamentos_v2')
            .select('valor, sinal, tipo_operacao, data_pagamento, conta_bancaria_id, conta_destino_id')
            .eq('cliente_id', clienteId)
            .eq('cancelado', false)
            .eq('cenario', 'realizado')
            /* A mesma régua da consulta principal — ver a nota longa abaixo. Aqui o filtro é
               comprovadamente NEUTRO (as 69 linhas da permuta do NJ são todas `realizado`, e o
               acumulado segue 264.875,89); entra para as duas consultas não divergirem no dia
               em que alguém lançar uma permuta programada. */
            .eq('status_transacao', 'realizado')
            .or(`conta_bancaria_id.in.(${idsSemExtrato.join(',')}),`
              + `conta_destino_id.in.(${idsSemExtrato.join(',')})`)
            .order('id', { ascending: true })
            .range(de, de + tamanho - 1);
          if (error) throw error;
          const leva = data ?? [];
          return { linhas: leva, brutas: leva.length };
        });
        for (const id of idsSemExtrato) {
          acumulado.set(id, historico.reduce((soma, l) => soma + movimentoNaConta(l, id), 0));
        }
      }

      const contas: ContaEmCaixa[] = doCaixa.map((c) => ({
        id: c.id,
        nome: c.nome_exibicao || c.nome_conta || 'Conta sem nome',
        tipo: c.tipo_conta,
        acumuladoRealizados: acumulado.get(c.id) ?? null,
      }));

      const mesMinimo = mesDeCorte(hoje, MESES_BUSCA_ANCORA);

      const { data: saldos } = await supabase
        .from('financeiro_saldos_bancarios_v2')
        .select('conta_bancaria_id, ano_mes, saldo_inicial, saldo_final, saldo_data')
        .eq('cliente_id', clienteId)
        .gte('ano_mes', mesMinimo);

      /* Os realizados desde o primeiro mês candidato. `paginarTudo` porque o teto de mil do
         PostgREST não avisa: o NJ tem 3.155 linhas nesta janela, e uma soma silenciosamente
         truncada é o pior defeito possível num card de saldo. */
      const linhas = await paginarTudo<LinhaDaPosicao>(async (de, tamanho) => {
        const { data, error } = await supabase
          .from('financeiro_lancamentos_v2')
          .select('valor, sinal, tipo_operacao, data_pagamento, conta_bancaria_id, conta_destino_id')
          .eq('cliente_id', clienteId)
          .eq('cancelado', false)
          .eq('cenario', 'realizado')
          /**
           * ⚠ `status_transacao = 'realizado'` TAMBÉM — PR-CPR-2B.3.4, e é correção de SSoT.
           * `cenario` e `status_transacao` são eixos diferentes: o primeiro separa realidade de
           * planejamento, o segundo diz se a obrigação ACONTECEU. Existe linha com
           * `cenario='realizado'` e `status='programado'` — planejada como real, mas não paga —
           * e ela vinha para cá como se tivesse saído da conta.
           * ⚠ ISSO FAZIA O CARD DISCORDAR DA TELA DE CONCILIAÇÃO, que sempre filtrou os dois
           * (`ConciliacaoBancariaTab`: `.eq('status_transacao','realizado').eq('cenario',
           * 'realizado')`). No NJ era UMA linha — "Revisão Hilux 6/6", R$ 859,84, saída da
           * Caixa Carlos em 10/08, `programado`: ela sozinha impedia agosto de fechar naquela
           * conta, arrastava o "conciliado até" do cliente inteiro de 31/08 para 31/07 e
           * trocava o saldo âncora por um roll-forward de julho.
           * ⚠ MEDIDO EM 19/09/2026: 2 linhas no NJ e 5 no Teste Cliente em seis meses; Vera,
           * Santa Rita, Agnaldo e RRCC têm ZERO. Só o card do NJ muda — 1.832.544,83 →
           * 1.833.404,67, que é o número que a Conciliação já mostrava.
           */
          .eq('status_transacao', 'realizado')
          .gte('data_pagamento', `${mesMinimo}-01`)
          .lte('data_pagamento', isoLocal(hoje))
          .order('id', { ascending: true })
          .range(de, de + tamanho - 1);
        if (error) throw error;
        const leva = data ?? [];
        return { linhas: leva, brutas: leva.length };
      });

      /**
       * ⚠ A SÉRIE DO PASSADO SAI DAQUI, e não de uma consulta própria — PR-CPR-2B.3. Esta
       * query já tem as três coisas de que ela precisa (contas, saldos e os realizados dos
       * últimos seis meses), e é justamente por partilhar a MESMA entrada que a linha do
       * gráfico fecha no número do card. Buscar de novo abriria a porta para os dois
       * divergirem por um filtro de diferença.
       */
      const argumentos = {
        contas, saldos: saldos ?? [], linhas, hoje: isoLocal(hoje), mesMinimo,
      };
      const card = estimarSaldoEmCaixa(argumentos);
      return {
        ...card,
        /* CPR-CONTA-01: a ENTRADA do cálculo viaja junto — o saldo de UMA conta é a mesma função sobre a mesma entrada. */
        argumentos,
        /* A fronteira do verde é o MESMO "conciliado até" que o rótulo do card mostra — uma
           regra, dois lugares. */
        passado: serieDoSaldoPassado({ ...argumentos, conciliadoAte: card.ancoraMaisAtrasada }),
      };
    },
  });

  /**
   * CPR-CONTA-01 — O SALDO EM CAIXA DE UMA CONTA É O MESMO CÁLCULO, com a lista de contas reduzida àquela: `estimarSaldoEmCaixa`
   * e `serieDoSaldoPassado` já recebem as contas por parâmetro (âncora + movimentos, conta a conta). Nenhuma regra nova, nenhuma
   * consulta nova. Em "Todas" e em "Sem conta definida" vale o total — e o rótulo do cartão DIZ "todas as contas".
   */
  const caixaDeUmaConta = contaSel != null && contaSel !== SEM_CONTA;
  const caixa = useMemo(() => {
    if (!caixaTodas || !caixaDeUmaConta) return caixaTodas;
    const args = { ...caixaTodas.argumentos, contas: caixaTodas.argumentos.contas.filter((c) => c.id === contaSel) };
    const card = estimarSaldoEmCaixa(args);
    return { ...card, argumentos: caixaTodas.argumentos, passado: serieDoSaldoPassado({ ...args, conciliadoAte: card.ancoraMaisAtrasada }) };
  }, [caixaTodas, caixaDeUmaConta, contaSel]);

  /**
   * O rótulo do caixa — calmo. Divergência é informação, não alarme.
   *
   * ⚠ A DATA É O ELO FRACO, e é por isso que ela não é "a data de hoje" nem "o mês de
   * referência": com contas conferidas em datas diferentes, o número inteiro só é tão confiável
   * quanto a conta mais atrasada. Dizer "conciliado até 31/ago" quando uma conta fechou em
   * 17/09 é a leitura conservadora, e é a única que não promete mais do que se sabe.
   * ⚠ NÃO VEM DE `financeiro_conciliacoes`: a tabela está VAZIA (0 linhas, todos os clientes,
   * medido em 19/09/2026). Vem de onde a Conciliação de fato decide — o saldo declarado que
   * FECHA na sua posição, pela mesma `saldoConfere` de tolerância zero.
   * ⚠ E QUANDO TUDO ESTÁ EM DIA o aviso SOME: sobra só "conciliado até DD/mmm". Um alerta que
   * nunca desliga deixa de ser lido.
   */
  const rotuloCaixa = useMemo(() => {
    if (!caixa || !caixa.ancoraMaisAtrasada) return null;
    const ate = `conciliado até ${format(parseISO(caixa.ancoraMaisAtrasada), 'dd/MMM', { locale: ptBR })}`;
    const partes = [ate];
    /* "Inclui <mês> não conciliado" só quando o elo fraco ficou para trás do mês corrente —
       é literalmente o período que o roll-forward está estimando. */
    const mesDoElo = caixa.ancoraMaisAtrasada.slice(0, 7);
    const mesCorrente = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`;
    if (mesDoElo < mesCorrente) {
      partes.push(`inclui ${format(hoje, 'MMMM', { locale: ptBR })} não conciliado`);
    }
    /* A conta que ficou de fora é NOMEADA. Um total silenciosamente incompleto é pior que um
       total menor e declarado. */
    if (caixa.semAncora.length > 0) {
      partes.push(caixa.semAncora.length === 1
        ? `${caixa.semAncora[0]} sem saldo conferido, fora da soma`
        : `${caixa.semAncora.length} contas sem saldo conferido, fora da soma`);
    }
    return partes.join(' · ');
  }, [caixa, hoje]);

  /**
   * AS DUAS LINHAS DO CARD, uma por natureza — PR-CPR-SALDO-NATUREZA-01.
   *
   * ⚠ A CORRENTE MOSTRA DATA, O INVESTIMENTO MOSTRA REGRA. A corrente confere contra o extrato
   * do dia, então "conciliado DD/MM" responde exatamente o que se quer saber dela. O
   * investimento não tem extrato diário: o banco calcula o rendimento no fechamento, e no meio
   * do mês o saldo é base mais aplicações menos resgates, SEM rendimento. Isso não é atraso, é
   * a natureza do produto — e uma data ali faria parecer defeito o que é o normal.
   * ⚠ A LINHA SOME QUANDO A NATUREZA NÃO EXISTE. Um cliente sem investimento não precisa ler
   * "R$ 0,00 sem rendimento"; zero de uma coisa que não há é ruído, não informação.
   * ⚠ "INVESTIDO" INCLUI A PERMUTA, herdado do agrupamento da 2A.2 (`grupoDoTipoConta` manda
   * `inv` e `permuta` para o mesmo lado). Hoje é inofensivo — a única permuta do proto declara
   * R$ 0,00 —, mas se ela um dia carregar valor o rótulo estará estreito para o que soma.
   * Registrado; separá-la é frente própria.
   */
  const naturezasDoCaixa = useMemo(() => {
    if (!caixa || caixa.ancoradas === 0) return undefined;
    const linhas: { rotulo: string; valor: string; detalhe: string; aConferir?: string[] }[] = [];
    if (caixa.contasCorrente > 0) {
      linhas.push({
        rotulo: 'Corrente',
        valor: formatMoeda(caixa.disponivel),
        detalhe: caixa.conciliadoCorrenteAte
          ? `conciliado ${format(parseISO(caixa.conciliadoCorrenteAte), 'dd/MM')}`
          : 'sem conciliação',
      });
    }
    if (caixa.contasAplicado > 0) {
      linhas.push({
        rotulo: 'Investido',
        valor: formatMoeda(caixa.aplicado),
        detalhe: 'saldo sem rendimento · fecha no fim do mês',
        aConferir: caixa.aConferir,
      });
    }
    return linhas;
  }, [caixa]);

  const idsVisiveis = useMemo(() => linhas.map((l) => l.id).sort(), [linhas]);
  /* PARC-LIVRES-01 passo 5 — o "i/N" da parcela de parcelamento vem do CONTRATO, numa parte que nunca corta (lista, PDF e Excel). */
  const { data: parcelasDosLancamentos } = useParcelasDosLancamentos(clienteId);
  /* P152 — a MESMA leitura traz agora os documentos de cada linha (espécie, número, cancelado): o "NF nnnn" é o do dono (`docDaLinha`,
     o mesmo de Lançamentos), e com documento vivo o "NF" abre a aba Documentos do lançamento. */
  const { data: documentosPorLancamento } = useQuery({
    queryKey: ['cpr-anexos', clienteId, idsVisiveis.length, idsVisiveis[0] ?? ''],
    enabled: !!clienteId && idsVisiveis.length > 0,
    queryFn: async (): Promise<Map<string, DocumentoDaLinha[]>> => {
      const achados = await paginarTudo<{ lancamento_id: string | null; especie: string | null; numero: string | null; cancelado: boolean | null; chave_acesso: string | null }>(async (de, tamanho) => {
        const fatia = idsVisiveis.slice(de, de + tamanho);
        if (fatia.length === 0) return { linhas: [], brutas: 0 };
        const { data, error } = await supabase
          .from('vw_lancamento_documentos')
          .select('lancamento_id, especie, numero, cancelado, chave_acesso')
          .eq('cliente_id', clienteId ?? '')
          .in('lancamento_id', fatia);
        if (error) throw error;
        return { linhas: data ?? [], brutas: fatia.length };
      });
      const mapa = new Map<string, DocumentoDaLinha[]>();
      for (const d of achados) {
        if (!d.lancamento_id) continue;
        const lista = mapa.get(d.lancamento_id) ?? [];
        lista.push({ especie: d.especie, numero: d.numero, cancelado: d.cancelado, chave_acesso: d.chave_acesso });
        mapa.set(d.lancamento_id, lista);
      }
      return mapa;
    },
  });
  /* P152 — o selo R vem do VÍNCULO (`recorrencia_id`), nunca da descrição. A view da lista não traz a coluna: a mesma pergunta `.in()`
     sobre os ids já visíveis, só os que têm recorrência. */
  const { data: recorrenciaDaLinha } = useQuery({
    queryKey: ['cpr-recorrencias', clienteId, idsVisiveis.length, idsVisiveis[0] ?? ''],
    enabled: !!clienteId && idsVisiveis.length > 0,
    queryFn: async (): Promise<Map<string, string>> => {
      const achados = await paginarTudo<{ id: string; recorrencia_id: string | null }>(async (de, tamanho) => {
        const fatia = idsVisiveis.slice(de, de + tamanho);
        if (fatia.length === 0) return { linhas: [], brutas: 0 };
        const { data, error } = await supabase
          .from('financeiro_lancamentos_v2')
          .select('id, recorrencia_id')
          .eq('cliente_id', clienteId ?? '')
          .in('id', fatia)
          .not('recorrencia_id', 'is', null);
        if (error) throw error;
        return { linhas: data ?? [], brutas: fatia.length };
      });
      const mapa = new Map<string, string>();
      for (const r of achados) if (r.recorrencia_id) mapa.set(r.id, r.recorrencia_id);
      return mapa;
    },
  });
  /* CPR-LAYOUT-04 — o filtro Pagamento (Prontos · Faltando) lê a regra do banco (FIN-PRONTO-PAGAR-02: `fn_pronto_para_pagar_estado`, a MESMA
     regra da lista — o documento entra, o previsto não é pronto nem faltando), SÓ com o filtro ligado e
     sobre os ids já visíveis (uma ida por leva). Ainda não lido = não filtra; falhou = não filtra e o chip DIZ (P146). */
  const comPagamento = filtros.pagamento.length > 0;
  const { data: prontaPorId, isError: prontoFalhou } = useQuery({
    queryKey: ['cpr-pronto', clienteId, idsVisiveis.length, idsVisiveis[0] ?? ''],
    enabled: !!clienteId && idsVisiveis.length > 0 && comPagamento,
    queryFn: async (): Promise<Map<string, boolean | null>> => {
      const mapa = new Map<string, boolean | null>();
      for (let i = 0; i < idsVisiveis.length; i += 500) {
        const { data, error } = await (supabase as any).rpc('fn_pronto_para_pagar_estado', { p_ids: idsVisiveis.slice(i, i + 500) });
        if (error) throw error;
        const leva: { lancamento_id: string; pronto_pagar: string | null }[] = data ?? [];
        for (const r of leva) mapa.set(r.lancamento_id, prontaDoCodigoCpr(r.pronto_pagar));
      }
      return mapa;
    },
  });
  /* CPR-LAYOUT-04 — O FILTRO CORTA AS LINHAS ANTES DO RECORTE: cartões, lista, PDF e Excel leem o mesmo resultado. Com filtro, o saldo
     corrido fica vazio (ele é do caixa inteiro, não das contas filtradas) e o motivo vai no `title`. */
  const filtroLigado = algumFiltroCpr(filtros);
  const linhasDoRecorte = useMemo(() => (!filtroLigado ? linhas : linhas.filter((l) => passaNosFiltrosCpr(
    { ...l, recorrencia_id: recorrenciaDaLinha?.get(l.id) ?? null }, filtros,
    { ehParcela: parcelasDosLancamentos?.has(l.id) ?? false, pronta: !comPagamento || !prontaPorId ? undefined : (prontaPorId.get(l.id) ?? null) }))),
  [linhas, filtroLigado, filtros, recorrenciaDaLinha, parcelasDosLancamentos, comPagamento, prontaPorId]);
  // ── Recortes em memória ────────────────────────────────────────────────────
  /* CPR-PERIODO-VENCIDOS-01 — baldes, cartões e total saem do DONO (`recortarCpr`), dos mesmos dados nas duas visões. */
  const ehReceber = ehReceberCpr;
  /* CPR-SALDO-DIA-01 (D2): a âncora de CADA conta, LIDA do cartão Caixa (a data que o cálculo dele usou) — nenhuma consulta nova. */
  const ancoras = useMemo(() => (caixaTodas ? ancorasDoCaixaCpr(caixaTodas.ancoraPorConta) : undefined), [caixaTodas]);
  /* REC-VALOR-CERTO-02 — os lançamentos AINDA ESTIMADOS do cliente (recorrência a confirmar sem o valor do mês): o conjunto vem da
     regra única, em até duas leituras por cliente (nunca por linha; a segunda só existe se houver recorrência a confirmar). O
     dono reparte o total por ele; a tela só desenha o selo e os dois totais.
     FIN-POS-FIXADO-01a: o MESMO conjunto ganha os juros futuros de contrato pós-fixado (`fn_juros_estimados_do_cliente`, uma
     chamada por cliente), por UM dono (`lerEstimadosDaCpr`); a origem só muda o `title`. */
  const { data: estimadasDoCliente } = useQuery({
    queryKey: ['cpr-estimadas', clienteId],
    enabled: !!clienteId,
    queryFn: async () => (clienteId ? lerEstimadosDaCpr(clienteId) : SEM_ESTIMADOS),
  });
  const estimadas = estimadasDoCliente?.ids;
  /* A leitura das ocorrências estimadas tem teto (`TETO_OCORRENCIAS_ESTIMADAS`): batendo nele, a tela DIZ — no `title` do selo e dos
     dois totais — em vez de classificar calada. Só no `title`: o lugar dos totais (316px) fica cheio no pior número. */
  const avisoEstimadasIncompleto = estimadasDoCliente?.incompleto ? AVISO_ESTIMADAS_INCOMPLETO : '';
  /* o `title` dos totais: as origens presentes no conjunto; o do selo da linha: as origens DELA (as duas, se tiver as duas) */
  const tituloDoSelo = tituloDoEstimado(estimadasDoCliente ? origensPresentes(estimadasDoCliente) : undefined, avisoEstimadasIncompleto);
  const tituloDoSeloDaLinha = (id: string) => tituloDoEstimado(estimadasDoCliente?.origens.get(id), avisoEstimadasIncompleto);
  const recorte = useMemo(
    () => recortarCpr(linhasDoRecorte, { periodo, hoje: hojeIso, conta: contaSel, ancoras, estimadas, cartoes }),
    [linhasDoRecorte, periodo, hojeIso, contaSel, ancoras, estimadas, cartoes]);
  /* A SÉRIE DO SALDO — do dono, a partir do MESMO número do cartão Caixa. */
  /* CPR-PDF-ACABAMENTO-01 — o REALIZADO do período (Caixa inicial + o que entrou e saiu por dia, até hoje): do MESMO dono do cartão
     Caixa, sobre a MESMA entrada dele e as mesmas contas (uma, ou todas). Nulo quando o dono não responde na véspera do período. */
  const realizado = useMemo(() => {
    if (!caixaTodas) return null;
    const args = caixaDeUmaConta
      ? { ...caixaTodas.argumentos, contas: caixaTodas.argumentos.contas.filter((c) => c.id === contaSel) }
      : caixaTodas.argumentos;
    return realizadoDoCaixa(args, periodo.de, periodo.ate);
  }, [caixaTodas, caixaDeUmaConta, contaSel, periodo.de, periodo.ate]);
  /* P82 — em "todas as contas" a série é a do caixa + o saldo dos cartões (o conjunto da Visão Geral); o cartão Caixa segue sem ele */
  const saldoDosCartoes = contaSel == null ? (cartoesDoCliente?.saldo ?? 0) : 0;
  const serie = useMemo(
    () => serieDoSaldoCpr(recorte, caixa && caixa.ancoradas > 0 ? caixa.total + saldoDosCartoes : null, realizadoComCartoesCpr(realizado, saldoDosCartoes)),
    [recorte, caixa, realizado, saldoDosCartoes]);
  /* o resumo por conta (opções do seletor e a faixa): do MESMO dono, sobre os MESMOS dados, sempre de TODAS as contas */
  const recorteDeTodas = useMemo(
    () => (contaSel == null && !filtroLigado ? recorte : recortarCpr(linhas, { periodo, hoje: hojeIso, ancoras, estimadas, cartoes })),
    [recorte, contaSel, filtroLigado, linhas, periodo, hojeIso, ancoras, estimadas, cartoes]);
  /* quem teve movimento realizado no período (do dono do caixa, sempre de TODAS as contas): entra no seletor em qualquer pílula */
  const comRealizado = useMemo(
    () => (caixaTodas ? contasComRealizadoNoPeriodo(caixaTodas.argumentos, periodo.de, periodo.ate) : []),
    [caixaTodas, periodo.de, periodo.ate]);
  const resumoContas = useMemo(
    () => resumoPorContaCpr(linhas, { periodo, hoje: hojeIso, contaEscolhida: contaSel, comRealizado }),
    [linhas, periodo, hojeIso, contaSel, comRealizado]);
  /* a faixa só desenha conta com a pagar > 0 (do dono); o seletor segue com todas */
  const contasNaFaixa = useMemo(() => contasDaFaixaCpr(resumoContas), [resumoContas]);
  /* o que a lista desenha por dia: o período em aberto + as pagas do período (pílula Realizado), que nunca somam */
  const doPeriodoNaLista = useMemo(
    /* CPR-AJUSTES-20-10b: só as pagas que vencem DENTRO do período (num período futuro, a paga de hoje abria um dia "hoje") */
    () => [...recorte.periodoSoma.linhas, ...recorte.pagasNoPeriodo, ...recorte.foraDoCaixa].filter((l) => doSegmentoCpr(l, segmento)),
    [recorte, segmento]);
  /* as pontas de transferência em conta FORA do caixa (do dono): aparecem no dia, apagadas, e não somam */
  const chavesForaDoCaixa = useMemo(() => new Set(recorte.foraDoCaixa.map(chaveDaLinhaCpr)), [recorte]);
  /* o que o gráfico desenha: EXATAMENTE as contas em aberto que a série do saldo soma (vencidos que contam + entre hoje e "de" +
     período), dos DOIS lados, em qualquer segmento — o saldo é da conta. O segmento vai à parte e só decide as barras (G). */
  const doFluxo = useMemo(() => linhasDoSaldoCpr(recorte), [recorte]);
  /* CPR-LARGURA-01 — os três valores na largura do maior do período: do recorte e da série (o que a lista soma). ⚠ As pílulas de
     status filtram NA CONSULTA (`statusLigados`): o teto só CRESCE enquanto cliente, período e conta são os mesmos — desligar
     Previsto/Programado nunca estreita a régua (NADA SE DESLOCA); o segmento A pagar/A receber nem entra no recorte. */
  const tetoDoValor = useRef({ chave: '', valor: 0 });
  const maiorValor = useMemo(() => {
    const chave = `${clienteId ?? ''}|${periodo.de}|${periodo.ate}|${contaSel ?? ''}`;
    const agora = maiorValorCpr(recorte, serie);
    const valor = tetoDoValor.current.chave === chave ? Math.max(tetoDoValor.current.valor, agora) : agora;
    tetoDoValor.current = { chave, valor };
    return valor;
  }, [clienteId, periodo.de, periodo.ate, contaSel, recorte, serie]);
  const regua = useMemo(() => reguaDaCpr(ampliado, maiorValor, aprovacao.ligado), [ampliado, maiorValor, aprovacao.ligado]);

  /**
   * Os grupos de vencimento.
   *
   * ⚠ "SEM VENCIMENTO" VAI PARA O FIM, e vai SEMPRE — ele é o grupo que não pode faltar. A
   * chave de ordenação usa `'9999-99-99'` para que ele caia depois de qualquer data real
   * sem um segundo critério de ordenação por perto.
   */
  /**
   * Os NOMES dos favorecidos — hook existente, não consulta nova escrita aqui.
   *
   * ⚠ UUID NUNCA VAI À TELA, e a view só traz `favorecido_id`. O `useNomesDeFornecedores` já
   * resolve isso em levas (o `.in()` do PostgREST tem teto) e com uma `queryKey` que não
   * serializa o array a cada render. Escrever a consulta aqui seria a terceira cópia da mesma.
   */
  const nomesFornecedores = useNomesDeFornecedores(useMemo(
    () => linhas.map((l) => l.favorecido_id), [linhas]));

  /**
   * Quais lançamentos TÊM documento anexado.
   *
   * ⚠ A VIEW DA LISTA NÃO SABE DISSO — medido: `vw_financeiro_lancamentos_v2_doc` tem
   * `documento`, `numero_documento`, `tipo_documento` e `documento_formatado`, e os quatro são
   * o NÚMERO da nota, não um anexo. O anexo mora em `vw_lancamento_documentos`, a mesma fonte
   * que o modal já lê.
   * ⚠ E O CUSTO É MÍNIMO, por isso entrou sem virar item próprio: são 351 documentos em todo o
   * proto, 111 lançamentos distintos, e a pergunta é um `.in()` sobre os ids JÁ visíveis — o
   * mesmo padrão do mapa de conciliação do Extrato Gerencial. Nenhum join novo.
   */

  const nomeConta = (id: string | null): string => {
    if (!id) return '—';
    if (id === SEM_CONTA) return 'Sem conta definida';
    const c = fin.contasBancarias.find((x) => x.id === id);
    /* o catálogo da tela só traz contas ATIVAS: id que não resolve é conta inativa (0 casos em aberto no proto em 05/10/2026) */
    return c ? (c.nome_exibicao || c.nome_conta || '—') : 'Conta inativa';
  };
  /* por que NÃO há saldo em caixa (cartão de crédito, conta sem âncora) — escrito no `title` de todo "—" */
  const motivoSemCaixa = caixaDeUmaConta
    ? `${nomeConta(contaSel)} não entra no saldo em caixa (cartão ou conta sem saldo conferido)`
    : 'sem saldo em caixa conferido';
  /* CPR-AJUSTES-20-10 — as chaves das linhas VENCIDAS (todas contam no saldo de hoje): o selo "vencido" na linha */
  const chavesVencidas = useMemo(() => new Set(recorte.vencidos.contam.linhas.map(chaveDaLinhaCpr)), [recorte]);
  /* CPR-LAYOUT-03 — o que cada coluna compara quando o cabeçalho ordena: o MESMO texto que a célula mostra (fornecedor pelo nome, NF
     pelo número curto, status pelo rótulo) e o valor com o sinal do lado */
  const textoLancado = (id: string): string => {
    const a = aprovacao.estados.get(id);
    return lancadoPorTexto(a?.lancadoPor ? aprovacao.nomes.get(a.lancadoPor) ?? null : null, a?.lancadoEm ?? null);
  };
  /* CPR-LAYOUT-04 — a coluna Banco: o apelido curto da conta da linha (`apelidoCurtoDaContaCpr`), o nome inteiro no `title` */
  const bancoDaLinha = (l: LinhaCpr): { curto: string; inteiro: string } => {
    const id = contaDaConta(l);
    const c = id ? fin.contasBancarias.find((x) => x.id === id) : undefined;
    return { curto: (c && apelidoCurtoDaContaCpr(c.nome_exibicao || c.nome_conta)) || '—', inteiro: nomeConta(id) };
  };
  const chavesDaLinha = (l: LinhaCpr): ChavesDaLinhaCpr => {
    const st = (l.status_transacao ?? '').toLowerCase();
    const rot = docDaLinha({ tipo_documento: l.tipo_documento, numero_documento: l.numero_documento }, documentosPorLancamento?.get(l.id)).rotulo;
    return {
      comp: l.data_competencia, venc: l.data_vencimento, banco: bancoDaLinha(l).curto.replace('—', ''), descricao: l.descricao ?? '',
      fornecedor: (l.favorecido_id && nomesFornecedores.get(l.favorecido_id)) || '', subcentro: l.subcentro ?? '',
      nf: numeroCurtoDoDocCpr(rot), status: STATUS_FILTRO_LABEL[st] ?? st,
      valor: (ehReceber(l) ? 1 : -1) * Math.abs(Number(l.valor ?? 0)),
      ...(aprovacao.ligado ? { aprovacao: chipDaAprovacao(aprovacao.estados.get(l.id)).texto.replace('—', ''), lancado: textoLancado(l.id) } : {}),
    };
  };
  const grupos = useMemo((): Grupo[] => {
    const doSeg = (ls: readonly LinhaCpr[]) => ls.filter((l) => doSegmentoCpr(l, segmento));
    const mapa = new Map<string, LinhaCpr[]>();
    for (const l of doPeriodoNaLista) {
      /* P152 — o dia da linha é o do dinheiro (`diaDaLinhaCpr`): a paga no dia do PAGAMENTO, a em aberto no vencimento */
      const chave = diaDaLinhaCpr(l);
      /* ⚠ CONTA PAGA SEM VENCIMENTO (pílula Realizado ligada) NÃO TEM DIA: sem esta guarda ela abria um grupo de chave vazia e a
         faixa tentava formatar uma data que não existe — "Invalid time value", tela branca (CPR-SALDO-DIA-02). Ela não soma em
         lugar nenhum (é paga) e não é listada por dia. */
      if (!chave) continue;
      const atual = mapa.get(chave);
      if (atual) atual.push(l); else mapa.set(chave, [l]);
    }
    /* TODO DIA DA SÉRIE TEM LINHA DE SALDO, mesmo sem conta listada no segmento: é ela que faz a coluna Saldo fechar
       (anterior + a receber − a pagar). Dia só com contas PAGAS repete o saldo anterior: paga aparece e não soma. */
    /* CPR-PDF-ACABAMENTO-01 — os dias ANTES de hoje são os REALIZADOS do dono do caixa (o que saiu e o que entrou no dia, pela
       data do pagamento, e o saldo no fim dele), a partir do Caixa inicial; de hoje em diante, os projetados de sempre. */
    const passos = new Map([...serie.realizados, ...serie.dias].map((d) => [d.data, d]));
    const futuro = periodo.de > hojeIso;
    const hojeNoPeriodo = !serie.encerrado && !futuro;
    const temRealizado = serie.inicial != null && !futuro;
    /* a coluna Saldo parte do CAIXA INICIAL; sem ele (o dono não responde na véspera), os dias antes de hoje ficam sem saldo —
       nunca com o saldo de hoje */
    let corrente: number | null = serie.inicial ? serie.inicial.saldo : null;
    const vencidos = recorte.vencidos.contam;
    const nVencidos = vencidos.pagar.contas + vencidos.receber.contas;
    const ant = recorte.vencidos.anteriores;
    const nAnt = ant.pagar.contas + ant.receber.contas;
    /* CPR-AJUSTES-20-10 — o DIA: em cima, a faixa fina SÓ com a data e o quando; embaixo, a linha "Saldo em dd/mm/aaaa" com o total a
       receber, o total a pagar e o saldo — como extrato de banco. Dentro do dia: entradas, depois saídas, do maior valor ao menor. */
    const chaves = Array.from(new Set([...mapa.keys(), ...passos.keys(), ...(hojeNoPeriodo ? [hojeIso] : [])])).sort();
    const dias: Grupo[] = chaves.map((chave) => {
      const faixa = faixaDaData(chave, hoje);
      const p = passos.get(chave);
      if (hojeNoPeriodo && chave === hojeIso) {
        /* HOJE: o que já foi realizado hoje (está dentro do caixa), os VENCIDOS (todos contam no saldo de hoje: saem / entram hoje)
           e o que vence hoje. A linha de saldo fecha no saldo depois disso. */
        const th = totaisDeHojeCpr(serie);
        /* CPR-AJUSTES-20-10b — o vencido que entra no saldo aparece SEMPRE (no PDF e no Excel; a TELA o tira daqui: `gruposNaTela`) */
        const listados = ordenarDoDiaCpr([...doSeg(vencidos.linhas), ...(mapa.get(chave) ?? [])]);
        const datasAnt = ant.ancoras.length === 1 ? format(parseISO(ant.ancoras[0]), 'dd/MM/yyyy') : null;
        const aviso = nAnt === 0 ? '' : `${nAnt} ${nAnt === 1 ? 'vencido que não apareceu' : 'vencidos que não apareceram'} no extrato conciliado ${datasAnt ? `até ${datasAnt}` : 'de cada conta'} ${nAnt === 1 ? 'entra' : 'entram'} hoje · confirme se ainda vai acontecer`;
        corrente = serie.hoje == null ? null : (p ? p.saldo : serie.partida.saldo);
        return {
          chave, tipo: 'dia', hoje: true, titulo: faixa.dia, quando: 'hoje', linhas: listados,
          receber: th.receber.valor, pagar: th.pagar.valor,
          saldo: corrente, avisoHoje: aviso || undefined,
          vencidosHoje: nVencidos > 0 ? { contas: nVencidos, liquido: vencidos.receber.valor - vencidos.pagar.valor } : undefined,
        };
      }
      if (p) corrente = p.saldo;
      return {
        chave, tipo: 'dia', titulo: faixa.dia, quando: chave < hojeIso ? 'realizado' : faixa.quando, linhas: ordenarDoDiaCpr(mapa.get(chave) ?? []),
        pagar: p?.pagar.valor ?? 0, receber: p?.receber.valor ?? 0, saldo: chave < hojeIso && !temRealizado ? null : corrente, passado: chave < hojeIso,
      };
    });
    /* fora de um período que contém hoje os vencidos não têm dia: no encerrado saem HOJE, depois dele; no futuro já estão dentro do
       Caixa inicial previsto. Um grupo à parte, sem linha de saldo. */
    const topo: Grupo[] = [];
    /* CPR-AJUSTES-20-10b — período FUTURO: os vencidos entram no saldo (o Caixa inicial previsto já os desconta), então aparecem
       SEMPRE, num bloco ANTES da linha do Caixa inicial, com o total. (No PDF e no Excel; a TELA não o desenha: `gruposNaTela`.) */
    if (futuro && nVencidos > 0) topo.push({
      chave: 'vencidos', tipo: 'vencidos', quando: '', antesDoCaixaInicial: true,
      titulo: `Vencidos em aberto · ${contas(nVencidos)} · entram no saldo`,
      dica: 'vencidos em aberto: já estão descontados no Caixa inicial previsto, logo abaixo',
      linhas: ordenarDoDiaCpr(doSeg(vencidos.linhas)), pagar: vencidos.pagar.valor, receber: vencidos.receber.valor, saldo: undefined,
    });
    /* CPR-AJUSTES-20-10c (Gabriel, 20/10/2026: a caixa que escondia os vencidos saiu) — período ENCERRADO: os vencidos em aberto com
       vencimento DENTRO do período (do dono, `saemHoje`) aparecem SEMPRE, num grupo DEPOIS da linha "Fim do período", com o
       subtotal; não entram no rodapé nem no Saldo no fim (o encerrado mostra o que aconteceu). Na ordem do vencimento original. */
    const sh = recorte.saemHoje;
    const nSh = sh.pagar.contas + sh.receber.contas;
    const depois: Grupo[] = nSh === 0 ? [] : [{
      chave: 'saem-hoje', tipo: 'saem_hoje', quando: '', depoisDoFim: true,
      titulo: 'Saem hoje · fora do saldo do período', frase: 'Ainda não aconteceram; entram no saldo de hoje.',
      dica: `${contas(nSh)} em aberto com vencimento no período: não aconteceram, saem (ou entram) hoje, depois do período`,
      linhas: doSeg(sh.linhas), pagar: sh.pagar.valor, receber: sh.receber.valor, saldo: undefined,
    }];
    if (serie.entreHojeEDe) topo.push({
      chave: 'entre', tipo: 'entre', quando: '', linhas: [], antesDoCaixaInicial: true,
      titulo: `Entre hoje e ${format(parseISO(periodo.de), 'dd/MM/yyyy')} · ${contas(recorte.antesDoPeriodo.pagar.contas + recorte.antesDoPeriodo.receber.contas)}`,
      dica: 'contas em aberto que vencem antes do período: já estão no Caixa inicial previsto, não são listadas',
      pagar: serie.entreHojeEDe.pagar.valor, receber: serie.entreHojeEDe.receber.valor, saldo: undefined,
    });
    const sv = recorte.semVencimento;
    const fim: Grupo[] = sv.linhas.length === 0 ? [] : [{
      chave: 'sem-vencimento', tipo: 'sem_vencimento', quando: '', dica: 'sem data de vencimento: fora dos cartões e do saldo',
      titulo: `Sem vencimento · ${contas(sv.pagar.contas + sv.receber.contas)} · fora do saldo`,
      linhas: ordenarDoDiaCpr(doSeg(sv.linhas)), pagar: sv.pagar.valor, receber: sv.receber.valor, saldo: undefined,
    }];
    if (serie.encerrado) return [...dias, ...fim, ...depois];
    if (futuro) return [...topo, ...dias, ...fim];
    return [...dias, ...fim];
  }, [doPeriodoNaLista, recorte, serie, segmento, periodo.de, hoje, hojeIso]);
  /* CPR-LAYOUT-03 (pontos 2–3) — O QUE A TELA DESENHA: os grupos do dono SEM os vencidos (o PDF e o Excel seguem com `grupos`, como
     antes). Em mês futuro o bloco "Vencidos em aberto" não aparece (só o que vence no mês); no dia de hoje os vencidos saem da lista
     (moram na faixa do topo e no "Ver e confirmar") e o dia abre com a linha-resumo deles, porque seguem contando no saldo de hoje. */
  const gruposNaTela = useMemo((): Grupo[] => grupos
    .filter((g) => g.tipo !== 'vencidos')
    .map((g) => (g.hoje ? { ...g, linhas: g.linhas.filter((l) => !chavesVencidas.has(chaveDaLinhaCpr(l))), avisoHoje: undefined } : g)),
  [grupos, chavesVencidas]);
  /* CPR-LAYOUT-03 — a faixa dos vencidos: SÓ num período que contém hoje (no futuro não aparece; no encerrado eles vão no grupo
     "Saem hoje", depois do fim, como antes). Quantos, quanto de cada lado e quantos não apareceram no extrato já conciliado. */
  const faixaDosVencidos = useMemo(() => faixaDosVencidosCpr({
    periodoDe: periodo.de, hoje: hojeIso, encerrado: serie.encerrado, contam: recorte.vencidos.contam, anteriores: recorte.vencidos.anteriores,
  }), [recorte, serie.encerrado, periodo.de, hojeIso]);

  // ── Abrir o lançamento ─────────────────────────────────────────────────────
  /**
   * ⚠ A LINHA VEM DA TABELA, NÃO DA VIEW. O `LancamentoV2Dialog` não abre por id: ele pede a
   * linha inteira (`LancamentoV2`), e a view tem projeção própria — montar o modal com ela
   * entregaria um objeto parecido e incompleto. `buscarLancamentoPorId` é o mesmo
   * `select('*').eq('id',…)` que o Extrato Gerencial faz, já dentro do hook.
   */
  const abrir = async (id: string, aba?: 'documentos') => {
    if (!catalogosProntos) return;
    setAbaDoModal(aba);
    setAbrindo(true);
    try {
      const linha = await fin.buscarLancamentoPorId(id);
      if (linha) setLancEdicao(linha);
    } finally {
      setAbrindo(false);
    }
  };

  /**
   * Invalidar o que esta tela mostra — as TRÊS consultas, não só a lista.
   *
   * ⚠ O SALDO EM CAIXA MUDA quando um REALIZADO é cancelado: ele entra no roll-forward da
   * conta. Invalidar só `cpr-lancs` deixaria o topo afirmando um caixa que o próprio gesto
   * acabou de desfazer — e o operador não tem como saber que precisa de F5.
   * ⚠ E `cpr-anexos` vai junto porque a chave dela é o conjunto de ids visíveis; sem
   * invalidar, o clipe de uma linha que saiu continuaria no cache.
   */
  const invalidarTela = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['cpr-lancs'] }),
      queryClient.invalidateQueries({ queryKey: ['cpr-caixa'] }),
      queryClient.invalidateQueries({ queryKey: ['cpr-anexos'] }),
      queryClient.invalidateQueries({ queryKey: ['cpr-recorrencias'] }),
      queryClient.invalidateQueries({ queryKey: ['cpr-estimadas'] }),
      queryClient.invalidateQueries({ queryKey: ['cpr-pronto'] }),
    ]);
  };

  /**
   * Cancelar — pela RPC, nunca por UPDATE.
   *
   * ⚠ `fn_cancelar_lancamento_auditoria` NÃO É SÓ UM `cancelado = true`: ela desfaz o vínculo
   * de conciliação e recalcula o status do extrato. Um UPDATE cru deixaria o item do extrato
   * apontando para um lançamento que não existe mais para a tela, e o mês continuaria dizendo
   * "conciliado" contra um saldo que mudou.
   * ⚠ O MOTIVO VAI SEMPRE PREENCHIDO. O default da RPC é `'duplicado_auditoria'`, então omitir
   * o argumento grava esse motivo em todo cancelamento — inclusive nos que não são duplicidade.
   * Quem coleta o texto é a confirmação do modal.
   * ⚠ E O ERRO DO BANCO VAI CRU PARA O TOAST: o guard do zoo devolve P0001 com uma frase que
   * nomeia o invariante ("Altere pelo Financeiro Oficial"), mais precisa que qualquer texto
   * nosso. Mesma decisão do `useConciliarMes`.
   */
  const cancelarLancamento = async (id: string, motivo?: string): Promise<boolean> => {
    const { error } = await supabase.rpc('fn_cancelar_lancamento_auditoria', {
      p_lancamento_id: id,
      ...(motivo ? { p_motivo: motivo } : {}),
    });
    if (error) {
      toast.error(error.message || 'Não foi possível cancelar o lançamento.');
      return false;
    }
    await invalidarTela();
    toast.success('Lançamento cancelado. Ele sai da lista e fica na auditoria.');
    return true;
  };

  /**
   * CPR-D1 — o "Ainda vai acontecer" da lista dos vencidos: o vencimento passa para HOJE pelo gravador de hoje, só essa coluna
   * (`formDoNovoVencimentoCpr`: o form nasce da linha INTEIRA do banco). O aviso tem Desfazer: o mesmo gesto com o vencimento de antes.
   * ⚠ O erro do banco (pagamento agendado no banco, mês fechado…) vai ao aviso de erro e nada muda na tela.
   */
  const gravarVencimento = async (id: string, vencimento: string): Promise<{ ok: true; antes: string | null } | { ok: false }> => {
    const l = await fin.buscarLancamentoPorId(id);
    if (!l) { toast.error('Não consegui ler o lançamento agora. Tente de novo.'); return { ok: false }; }
    let erro: string | null = null;
    const ok = await fin.editarLancamento(id, formDoNovoVencimentoCpr(l, vencimento), { silent: true, onErro: (m) => { erro = m; } });
    if (!ok) { toast.error(erro ?? 'Não foi possível mudar o vencimento.'); return { ok: false }; }
    /* o `silent` (um aviso só, o nosso) também cala o canal: as outras telas abertas ficam sabendo por aqui (P73, com o id) */
    if (l.cliente_id) notificarLancamentosMudaram(l.cliente_id, null, [id]);
    await invalidarTela();
    return { ok: true, antes: l.data_vencimento };
  };
  const vaiAcontecer = async (l: LinhaCpr) => {
    const hojeTxt = hojeNoClique();
    const r = await gravarVencimento(l.id, hojeTxt);
    if (!r.ok) return;
    const antes = r.antes;
    toast.success(`Vencimento passou para hoje (${format(parseISO(hojeTxt), 'dd/MM/yyyy')}).`, antes ? {
      action: { label: 'Desfazer', onClick: () => { void gravarVencimento(l.id, antes).then((d) => { if (d.ok) toast.success(`Desfeito: o vencimento voltou para ${format(parseISO(antes), 'dd/MM/yyyy')}.`); }); } },
    } : undefined);
  };

  /**
   * CPR-D1 — o "Não vai acontecer": cancela pela RPC de hoje com o MOTIVO FIXO (`MOTIVO_NAO_VAI_ACONTECER_CPR`); o Desfazer do aviso é a
   * `fn_lancamento_descancelar` (118490), que só aceita esse motivo, no mês aberto e sem vínculo com o extrato desfeito pelo cancelamento.
   * ⚠ A recusa do banco (parcela da compra parcelada, desmembramento, pagamento agendado no banco…) vai ao aviso de erro, como no Excluir.
   */
  const naoVaiAcontecer = async (l: LinhaCpr) => {
    const { error } = await supabase.rpc('fn_cancelar_lancamento_auditoria', { p_lancamento_id: l.id, p_motivo: MOTIVO_NAO_VAI_ACONTECER_CPR });
    if (error) { toast.error(error.message || 'Não foi possível cancelar.'); return; }
    if (clienteId) notificarLancamentosMudaram(clienteId, null, [l.id]);
    await invalidarTela();
    toast.success('Cancelado: não vai acontecer. Saiu do saldo e fica na auditoria.', {
      action: { label: 'Desfazer', onClick: () => { void (async () => {
        const { error: e } = await (supabase as any).rpc('fn_lancamento_descancelar', { p_lancamento_id: l.id });
        if (e) { toast.error(e.message || 'Não foi possível desfazer.'); return; }
        if (clienteId) notificarLancamentosMudaram(clienteId, null, [l.id]);
        await invalidarTela();
        toast.success('Desfeito: a conta voltou.');
      })(); } },
    });
  };

  const alternarConta = (conta: string) => setContaSel((atual) => (atual === conta ? null : conta));

  /* sem o Caixa inicial COM saldo em caixa hoje: a véspera do período cai antes dos realizados carregados (a janela do cartão Caixa) */
  const foraDaJanela = serie.inicial == null && serie.hoje != null;
  const motivoSemSaldo = foraDaJanela
    ? `período anterior aos realizados carregados (a janela começa em ${caixaTodas ? format(parseISO(`${caixaTodas.argumentos.mesMinimo}-01`), 'dd/MM/yyyy') : '—'}): sem saldo nessa data`
    : motivoSemCaixa;
  /* O RODAPÉ: no período ENCERRADO não há em aberto — ele mostra as quantidades e os totais do REALIZADO do período (do dono) */
  /* CPR-AJUSTES-20-10b — o rodapé é do dono: soma só o que está depois da linha do Caixa inicial (Caixa inicial + a receber −
     a pagar = saldo no fim); tela, PDF e Excel leem o mesmo objeto. */
  const fimDoPeriodo = rodapeDoPeriodoCpr(recorte, serie);
  const rodape = {
    pagar: fimDoPeriodo.pagar.valor, receber: fimDoPeriodo.receber.valor, contas: fimDoPeriodo.contas,
    realizados: fimDoPeriodo.realizados, realizado: fimDoPeriodo.encerrado,
  };
  const tituloMenorSaldo = serie.menor ? (serie.encerrado ? 'menor saldo realizado da conta no período' : 'menor saldo da conta no período (realizado até hoje, previsto daí em diante)') : motivoSemSaldo;
  const codigoDaSafra = (id: string | null): string => (id && fin.safras.find((x) => x.id === id)?.codigo) || '—';
  const codigoDaFazenda = (id: string | null): string => (id && fazendas.find((x) => x.id === id)?.codigo) || '—';

  /* BPO-FUNCIONAR-01 — as linhas da etapa já prontas para o painel de decisão e os cartões do celular (a mesma ordem da consulta: vencimento) */
  const linhasDaEtapa = useMemo((): LinhaDaEtapa[] => (etapaAtiva ? saidasDaTela.filter(naEtapa) : [])
    .map((l) => {
      const a = aprovacao.estados.get(l.id);
      return {
        id: l.id, vencimento: l.data_vencimento ?? null, descricao: l.descricao ?? '', favorecidoId: l.favorecido_id ?? null,
        fornecedor: (l.favorecido_id && nomesFornecedores.get(l.favorecido_id)) || '—', subcentro: l.subcentro ?? '',
        fazenda: l.fazenda_id ? codigoDaFazenda(l.fazenda_id) : '', valor: Math.abs(Number(l.valor ?? 0)),
        doc: { nf: a?.temNota === true, boleto: a?.temBoleto === true },
      };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `naEtapa`/`codigoDaFazenda` derivam dos listados
    }), [saidasDaTela, etapaAtiva, etapa, aprovacao.estados, soAsMinhas, nomesFornecedores, fazendas]);
  const selecionadas = linhasDaEtapa.filter((l) => marcadas.has(l.id) && decidivel(l.id));
  const abrirNaEtapa = (id: string) => {
    if (etapa === 'aprovar' && etapaAtiva) { const i = linhasDaEtapa.findIndex((x) => x.id === id); if (i >= 0) { setListaDoPainel(linhasDaEtapa); setPainel(i); return; } }
    void abrir(id);
  };
  const ctlEtapas = aprovacao.ligado && visao === 'lista' ? (
    <div className="flex items-center gap-2" data-testid="cpr-etapas-no">
      <div className="min-w-0 flex-1">
        <EtapasDaAprovacao etapa={etapa} onEtapa={(e) => { setEtapa(e); setMarcadas(new Set()); }} contagens={contagensDaEtapa} compacto={largura < 1000}
          aprovadores={aprovacao.config?.aprovadores ?? []} desde={aprovacao.config?.desde ?? null} limite={aprovacao.config?.limite ?? null} />
      </div>
      {largura >= 1000 && <button type="button" onClick={() => setGuia({ aberto: true, passo: 0 })} data-testid="cpr-aprovacao-como-funciona"
        className="flex h-[22px] shrink-0 items-center rounded-md border px-2 text-[10.5px] text-muted-foreground hover:bg-muted">Como funciona</button>}
    </div>
  ) : null;

  const vazioTexto = segmento === 'receber'
    ? 'Nenhum recebimento previsto neste período'
    : segmento === 'pagar'
      ? 'Nenhum pagamento previsto neste período'
      : 'Nenhuma obrigação neste período';

  /* ── CPR-SALDO-DIA-01 (H) — OS CONTROLES SÃO UM NÓ SÓ, COM UM ESTADO SÓ. A tela normal e o Ampliado só os POSICIONAM:
        nenhum controle nem estado duplicado. ── */
  const ctlVisao = (
    <Segmentado
      valor={visao}
      onEscolher={setVisao}
      altura={22}
      opcoes={[
        { valor: 'lista', rotulo: 'Lista' },
        { valor: 'fluxo', rotulo: 'Fluxo' },
      ]}
    />
  );
  const ctlAtalho = (
    <Segmentado
      valor={atalho}
      onEscolher={escolherAtalho}
      altura={22}
      /* UI-PERIODO-01 (regra de 26/10): os 3 botões de mês ficam; o "Escolher datas" é o gatilho do componente (ctlDatas, logo ao lado) */
      opcoes={ATALHOS_CPR.filter((a) => a.valor !== 'datas').map((a) => ({ valor: a.valor, rotulo: a.rotulo }))}
    />
  );
  /* UI-PERIODO-01 — o gatilho do componente único: diz "Escolher datas" nos 3 atalhos de mês e o intervalo quando as datas foram
     escolhidas; o intervalo em vigor fica sempre à vista, pequeno, ao lado (as datas que o período cobre) */
  const ctlDatas = (
    <>
      <span data-testid="cpr-datas">
        <SeletorDePeriodo testid="cpr-periodo" valor={atalho === 'datas' ? periodo : null} onChange={escolherDatas} rotuloVazio="Escolher datas" atividades={AS_DUAS_ATIVIDADES}
          padrao={periodoDoAtalho('atual', hojeIso)}
          className={atalho === 'datas' ? 'border-primary bg-primary text-primary-foreground hover:border-primary [&_svg]:text-primary-foreground' : undefined} />
      </span>
      <span className="text-[10px] tabular-nums text-muted-foreground" data-testid="cpr-intervalo">{dataCurta(periodo.de)} – {dataCurta(periodo.ate)}</span>
    </>
  );
  /* o seletor de conta: cada opção diz o total A PAGAR e a contagem daquela conta no recorte atual */
  const ctlConta = (
    <div data-testid="cpr-conta" className="w-[114px] shrink-0" title={contaSel == null ? 'Todas as contas' : nomeConta(contaSel)}>
      {/* PASSO 8 do FIN-FINANC-28 — o seletor da casa COM BUSCA: o nome no gatilho, o a pagar e a contagem do dono ao lado de cada opção. */}
      <SearchableSelect value={contaSel ?? '__todas__'} onValueChange={(v) => setContaSel(v === '__todas__' ? null : v)} semTodos
        allValue="__todas__" allLabel="Todas as contas" placeholder="Buscar conta..." triggerClassName="h-[22px] px-2 text-[10px]"
        options={[{ value: '__todas__', label: 'Todas as contas', hint: `${formatMoeda(recorteDeTodas.total.pagar.valor)} · ${recorteDeTodas.total.pagar.contas}` },
          ...resumoContas.map((c) => ({ value: c.conta, label: nomeConta(c.conta), hint: `${formatMoeda(c.pagar.valor)} · ${c.pagar.contas}` }))]} />
    </div>
  );
  const ctlSegmento = (
    <Segmentado
      valor={segmento}
      onEscolher={setSegmento}
      altura={22}
      opcoes={[
        { valor: 'pagar', rotulo: 'A Pagar' },
        { valor: 'receber', rotulo: 'A Receber' },
        { valor: 'ambos', rotulo: 'Ambos' },
      ]}
    />
  );
  /* ── CPR-EXPORT-01 — EXPORTAR o que a tela mostra NESTE momento (período, conta, segmento, caixa de vencidos, status).
        Os números são os do dono, já calculados acima; o modelo só os escreve. Nenhuma consulta nova. ── */
  const [exportando, setExportando] = useState<null | 'pdf' | 'excel'>(null);
  const [recadoExport, setRecadoExport] = useState<{ erro: boolean; texto: string } | null>(null);
  const semDados = statusLigados.length === 0 || grupos.length === 0;
  /* O GRÁFICO DO FLUXO É UM NÓ SÓ: a aba Fluxo o desenha, e a exportação do PDF o monta fora da vista (tamanho fixo) para ler o
     desenho pronto (`lerGraficoDoDom`) — o mesmo componente, as mesmas props, a mesma série do dono. Nada é recalculado para o PDF. */
  const [graficoParaPdf, setGraficoParaPdf] = useState(false);
  const refGraficoPdf = useRef<HTMLDivElement | null>(null);
  /* o passado do gráfico é o MESMO realizado que a lista mostra (do dono do caixa, do início do período até hoje); sem ele (o dono
     não responde na véspera do período), a série de sempre do cartão */
  const passadoDoGrafico = realizado
    ? realizado.dias.map((d) => ({ data: d.data, saldo: d.saldo, conciliado: d.conciliado, entradas: d.entradas, saidas: -d.saidas }))
    : (caixa?.passado.pontos ?? []);
  const graficoDoFluxo = (paraFolha: boolean) => (
    <CprFluxoPrevisto
      folha={paraFolha}
      linhas={doFluxo}
      saldoInicial={serie.encerrado ? serie.fim : serie.hoje}
      encerradoEm={serie.encerrado ? periodo.ate : null}
      barras={segmento}
      caveat={rotuloCaixa}
      granularidade="dia"
      inicio={periodo.de}
      hoje={isoLocal(hoje)}
      passado={passadoDoGrafico}
      conciliadoAte={caixa?.passado.boundary ?? null}
    />
  );
  const resolvedores: EntradaDoModelo<LinhaCpr>['de'] = {
    fornecedor: (l) => (l.favorecido_id && nomesFornecedores.get(l.favorecido_id)) || '—',
    conta: (l) => nomeConta(contaDaConta(l)),
    nomeDaConta: (id) => nomeConta(id),
    subcentro: (l) => l.subcentro || '—',
    centro: (l) => l.centro_custo || '',
    macro: (l) => l.macro_custo || '',
    safra: (l) => codigoDaSafra(l.safra_id),
    faz: (l) => codigoDaFazenda(l.fazenda_id),
    status: (l) => { const k = (l.status_transacao ?? '').toLowerCase(); return { chave: k, rotulo: STATUS_FILTRO_LABEL[k] ?? (k || '—') }; },
    origem: (l) => rotuloOrigem(l.origem_lancamento),
    doc: (l) => docDaLinha({ tipo_documento: l.tipo_documento, numero_documento: l.numero_documento }, null).rotulo,
    receber: (l) => ehReceber(l),
    transferencia: (l) => ehTransferenciaCpr(l),
    foraDoCaixa: (l) => chavesForaDoCaixa.has(chaveDaLinhaCpr(l)),
    parcela: (l) => parcelasDosLancamentos?.get(l.id) ?? null,
    paga: (l) => !contaEmAberto(l),
    vencido: (l) => chavesVencidas.has(chaveDaLinhaCpr(l)),
  };
  const identidadeDoArquivo = {
    clienteNome: clienteAtual?.nome ?? 'cliente', contaNome: contaSel == null ? 'Todas as contas' : nomeConta(contaSel),
    todasAsContas: contaSel == null, periodo,
  };
  /* CPR-LAYOUT-04 — o arquivo segue a tela: com filtro, as linhas já vêm filtradas (do recorte) e o saldo corrido sai vazio */
  const gruposDoArquivo = filtroLigado ? grupos.map((g) => ({ ...g, saldo: g.saldo === undefined ? undefined : null })) : grupos;
  const exportarPdf = async () => {
    setExportando('pdf'); setRecadoExport(null);
    try {
      /* o saldo de cada conta (só em "Todas"): o MESMO cálculo do cartão Caixa, conta a conta, entregue ao dono */
      const caixaDe = (id: string): number | null => {
        if (!caixaTodas) return null;
        const c = estimarSaldoEmCaixa({ ...caixaTodas.argumentos, contas: caixaTodas.argumentos.contas.filter((x) => x.id === id) });
        return c.ancoradas > 0 ? c.total : null;
      };
      setGraficoParaPdf(true);
      const grafico = await esperarGraficoNoDom(() => refGraficoPdf.current);
      setGraficoParaPdf(false);
      const modelo = montarModeloCpr<LinhaCpr>({
        ...identidadeDoArquivo, grafico,
        fazendaNome: fazScope ? (fazendaAtual?.nome ?? undefined) : undefined,
        segmento, emitidoEm: format(new Date(), 'dd/MM/yyyy HH:mm'), filtros: fraseDosFiltrosCpr(filtros) || undefined,
        serie, grupos: gruposDoArquivo,
        cartoes: {
          vencidosContamPagar: recorte.cartoes.vencidosContam.pagar, vencidosContamReceber: recorte.cartoes.vencidosContam.receber,
          pagarNoPeriodo: recorte.cartoes.periodo.pagar, receberNoPeriodo: recorte.cartoes.periodo.receber,
          porStatus: recorte.cartoes.porStatus, transferencias: recorte.cartoes.transferencias,
          hoje: hojeIso, conciliadoAte: caixa?.ancoraMaisAtrasada ?? null,
        },
        rodape,
        semanas: resumoPorSemanaCpr(serie, periodo),
        porConta: contaSel == null
          ? saldoPorContaCpr(linhas, { periodo, hoje: hojeIso, ancoras }, caixaDe, (caixaTodas?.ancoraPorConta ?? []).map((a) => a.contaId))
          : null,
        motivoSemSaldo, de: resolvedores,
      });
      const { gerarPdfCpr } = await importarDoApp(() => import('@/lib/pdf/cpr/gerarPdfCpr'));
      const r = await gerarPdfCpr(modelo);
      if (r.ok === false) setRecadoExport({ erro: true, texto: r.frase });
      else if (r.aviso || !grafico) setRecadoExport({ erro: false, texto: [r.aviso, grafico ? null : AVISO_PDF_SEM_GRAFICO].filter(Boolean).join(' ') });
    } catch (e) {
      /* ⚠ A FRASE É A DO DONO, importado ESTATICAMENTE: o que cai aqui é sobretudo o `import()` do pedaço do PDF que não chegou
         (página aberta desde antes de uma publicação) — e a mensagem crua do navegador não diz o que fazer. */
      console.error('[PDF Contas a Pagar e Receber] falha antes de gerar:', e);
      setRecadoExport({ erro: true, texto: motivoDaFalhaDoPdf(e) });
    } finally {
      setGraficoParaPdf(false);
      setExportando(null);
    }
  };
  const exportarExcel = () => {
    setExportando('excel'); setRecadoExport(null);
    try {
      triggerXlsxDownload(montarPayloadExcelCpr<LinhaCpr>({
        arquivo: nomeDoArquivoCpr(identidadeDoArquivo), grupos: gruposDoArquivo, serie, de: resolvedores, hoje: hojeIso, inicio: periodo.de,
        fim: periodo.ate, rodape, filtros: fraseDosFiltrosCpr(filtros) || undefined,
      }));
    } catch (e) {
      setRecadoExport({ erro: true, texto: `Falha ao gerar Excel: ${e instanceof Error ? e.message : String(e)}` });
    } finally {
      setExportando(null);
    }
  };
  /* CPR-LAYOUT-04 — UM botão "Filtros ▾" (Origem · Forma · Pagamento: marcar várias; o menu fica aberto) e, ao lado, um chip com ✕ por
     grupo ativo. Os chips moram num lugar que encolhe (`min-w-0`, rola no lugar): os botões da direita não andam (NADA SE DESLOCA). */
  const tituloDoChip = (g: GrupoDoFiltroCpr, texto: string): string => (g === 'pagamento' && prontoFalhou
    ? `${texto} — não consegui verificar o "pronto para pagar" agora: o filtro de Pagamento não está valendo (tente de novo)`
    : g === 'pagamento' && !prontaPorId ? `${texto} — lendo o "pronto para pagar"…` : texto);
  const ctlFiltros = (
    <div className="flex min-w-0 shrink items-center gap-1" data-testid="cpr-filtros">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" data-testid="cpr-filtros-botao" title="Filtrar por origem, forma de pagamento e pronto para pagar"
            className={cn('flex h-[22px] shrink-0 items-center gap-1 rounded-md border px-2 text-[10px] font-medium transition-colors',
              filtroLigado ? 'border-primary bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted')}>
            Filtros <ChevronDown className="h-3 w-3" aria-hidden />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          {GRUPOS_DO_FILTRO_CPR.map((g, i) => (
            <Fragment key={g}>
              {i > 0 && <DropdownMenuSeparator />}
              <DropdownMenuLabel>{ROTULO_DO_GRUPO_CPR[g]}</DropdownMenuLabel>
              {opcoesDoGrupoCpr(g).map((o) => (
                <DropdownMenuCheckboxItem key={o.valor} data-filtro={`${g}:${o.valor}`}
                  checked={marcadoNoFiltroCpr(filtros, g, o.valor)}
                  onSelect={(e) => e.preventDefault()}
                  onCheckedChange={() => setFiltros((f) => alternarFiltroCpr(f, g, o.valor))}>
                  {o.rotulo}
                </DropdownMenuCheckboxItem>
              ))}
            </Fragment>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <div className="uma-linha-que-rola flex min-w-0 items-center gap-1" data-testid="cpr-filtros-chips">
        {chipsDosFiltrosCpr(filtros).map((c) => (
          <span key={c.grupo} data-chip-filtro={c.grupo} title={tituloDoChip(c.grupo, c.texto)}
            className={cn('flex h-[18px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-primary/10 pl-2 pr-1 text-[10px] text-primary',
              c.grupo === 'pagamento' && prontoFalhou && 'bg-amber-100 text-amber-800')}>
            {c.texto}
            <button type="button" aria-label={`Tirar o filtro ${c.texto}`} title="Tirar este filtro"
              onClick={() => setFiltros((f) => ({ ...f, [c.grupo]: [] }))}
              className="flex h-[14px] w-[14px] items-center justify-center rounded-full hover:bg-primary/20">✕</button>
          </span>
        ))}
      </div>
    </div>
  );
  /* UM nó: "Exportar ▾" (PDF · Excel). Gerando: desabilitado e "Gerando…"; sem dados no recorte: desabilitado com o motivo. */
  const ctlExportar = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" data-testid="cpr-exportar" disabled={semDados || exportando !== null}
          title={semDados ? 'Nada a exportar: o recorte não tem contas' : 'Exportar o que a tela mostra (PDF ou Excel)'}
          className="flex h-[22px] shrink-0 items-center gap-1 rounded-md border px-2 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-muted disabled:cursor-default disabled:opacity-50">
          {exportando ? 'Gerando…' : 'Exportar'}<ChevronDown className="h-3 w-3" aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem data-testid="cpr-exportar-pdf" onSelect={() => { void exportarPdf(); }}>PDF</DropdownMenuItem>
        <DropdownMenuItem data-testid="cpr-exportar-excel" onSelect={exportarExcel}>Excel</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
  /* a frase do erro (ou do aviso) fica ESCRITA ao lado do botão — nunca em toast; uma linha, inteira no `title` */
  const ctlRecadoExport = recadoExport ? (
    <span data-testid="cpr-exportar-recado" title={recadoExport.texto}
      className={cn('uma-linha-que-rola min-w-0 text-[10px]', recadoExport.erro ? 'text-destructive' : 'text-amber-600 dark:text-amber-400')}>
      {recadoExport.texto}
    </span>
  ) : null;

  /* AS PÍLULAS DE STATUS — UM nó, um estado (`statusLigados`), nos dois modos. No Ampliado elas moram numa TERCEIRA linha fixa de
     20px, menores (16px / 9,5px): na faixa dos cartões sobram ~245px ao lado do "Exportar ▾" e as quatro pedem quase isso —
     sem medida de tela que garanta folga, não se arrisca cortar número. */
  /* REC-VALOR-CERTO-02 — "confirmado ▼ X · estimado ▼ Y" do total A PAGAR do recorte (do dono, em centavos). LUGAR RESERVADO, de
     largura fixa: o bloco existe sempre e só se preenche quando há estimado — nada se move quando aparece. Só no Ampliado (terceira
     linha); na tela normal a faixa "A pagar por conta" tem 154px livres dos 316 que o par pede (medido no NJ a 1.126), e os dois
     números vão no `title` do cartão "A pagar". 316 = 154 + 144 (os dois pares com "▼ R$ 99.999.999,99") + 12 de vão + folga. */
  const temEstimado = recorte.aPagarEstimado.valor > 0;
  const ctlConfirmadoEstimado = (
    <div data-testid="cpr-confirmado-estimado" className="flex h-[16px] w-[316px] shrink-0 items-center justify-end gap-3 text-[9.5px]">
      {temEstimado && (
        <>
          <span className="flex shrink-0 items-baseline gap-1" title={`a pagar confirmado: ${recorte.aPagarConfirmado.qtd} ${recorte.aPagarConfirmado.qtd === 1 ? 'conta' : 'contas'}` + (avisoEstimadasIncompleto ? `\n${avisoEstimadasIncompleto}` : '')}>
            <span className="text-muted-foreground">confirmado</span>
            <span className={cn('whitespace-nowrap text-[10px] font-medium tabular-nums', COR_SINAL.neg)} data-valor-confirmado>▼ {formatMoeda(recorte.aPagarConfirmado.valor / 100)}</span>
          </span>
          <span className="flex shrink-0 items-baseline gap-1" title={`a pagar ainda estimado: ${recorte.aPagarEstimado.qtd} ${recorte.aPagarEstimado.qtd === 1 ? 'conta' : 'contas'} · ${tituloDoSelo}`}>
            <span className={COR_ESTIMADO}>estimado</span>
            <span className={cn('whitespace-nowrap text-[10px] font-medium tabular-nums', COR_ESTIMADO)} data-valor-estimado>▼ {formatMoeda(recorte.aPagarEstimado.valor / 100)}</span>
          </span>
        </>
      )}
    </div>
  );
  const ctlStatus = (
    <ChipsDeStatus pilulas={PILULAS_DA_CPR} ligados={statusLigados} compacto={ampliado}
      onAlternar={(st) => setStatusLigados((atual) => alternarNaLista(atual, st))} />
  );


  /* o índice do primeiro grupo que vem DEPOIS do Caixa inicial (o bloco dos vencidos do período futuro vem antes dele) */
  /* CPR-AJUSTES-20-10c — o grupo "Saem hoje" (período encerrado) é desenhado DEPOIS da linha "Fim do período" */
  const gruposAntesDoFim = gruposNaTela.filter((g) => !g.depoisDoFim);
  const gruposDepoisDoFim = gruposNaTela.filter((g) => g.depoisDoFim);
  const iCaixaInicial = gruposAntesDoFim.findIndex((g) => !g.antesDoCaixaInicial);
  /* CAIXA INICIAL — fixo sob o cabeçalho, em TODO filtro (R1): o saldo no fim do dia anterior ao período, do mesmo dono do cartão
     Caixa. Nunca o saldo de hoje. Período futuro: o previsto na véspera — que já desconta os vencidos do bloco acima dele. */
  /* CPR-LAYOUT-03 — a célula do cabeçalho que ordena: botão do tamanho da coluna, a seta do sentido só na coluna ativa (lugar
     reservado de 8px em todas: trocar a coluna não desloca o rótulo — NADA SE DESLOCA) */
  const cabecalhoOrdenavel = (coluna: ColunaCpr, estilo: CSSProperties, alinhar: 'left' | 'center' | 'right' = 'left') => {
    const ativa = ordem.coluna === coluna;
    const rotulo = ROTULO_DA_COLUNA_CPR[coluna];
    return (
      <button type="button" key={coluna} style={estilo} data-ordenar={coluna} aria-sort={ativa ? (ordem.sentido === 'asc' ? 'ascending' : 'descending') : 'none'}
        onClick={() => setOrdem((atual) => proximaOrdemCpr(atual, coluna))}
        title={`Ordenar por ${rotulo}${ativa ? (ordem.sentido === 'asc' ? ' (crescente — clique para decrescente)' : ' (decrescente — clique para crescente)') : ''}`}
        className={cn('flex h-full min-w-0 items-center gap-0.5 whitespace-nowrap hover:underline',
          alinhar === 'right' ? 'justify-end' : alinhar === 'center' ? 'justify-center' : 'justify-start')}>
        <span className="whitespace-nowrap">{rotulo}</span>
        <span className="inline-block w-[8px] shrink-0 text-[8px] leading-none" aria-hidden>{ativa ? (ordem.sentido === 'asc' ? '▲' : '▼') : ''}</span>
      </button>
    );
  };
  const linhaDoCaixaInicial = (
  <Faixa
    testId="cpr-caixa-inicial" regua={regua}
    className={cn('sticky top-[22px] z-20 h-[20px] border-b bg-card text-muted-foreground', FONTE_LINHA)}
    titulo={`Caixa inicial · ${format(parseISO(serie.inicial?.data ?? somarDiasIso(periodo.de, -1)), 'dd/MM/yyyy')} · ${caixaDeUmaConta ? nomeConta(contaSel) : 'todas as contas'}`}
    quando={serie.inicial && periodo.de > hojeIso ? 'previsto' : undefined}
    dica={!serie.inicial ? motivoSemSaldo
      : periodo.de > hojeIso ? 'previsto: o saldo em caixa de hoje, menos os vencidos que contam e o que vence até a véspera do período'
      : 'o saldo no fim do dia anterior ao período; os dias antes de hoje são o realizado'}
    valor={undefined}
    saldo={serie.inicial ? serie.inicial.saldo : null}
    motivoSemSaldo={motivoSemSaldo}
  />
  );
  /* um grupo da lista (faixa, linhas e, no dia, o "Saldo em"): o MESMO desenho antes e depois da linha "Fim do período" */
  /* BPO-FUNCIONAR-01 — numa etapa ≠ Tudo, só as linhas da etapa; grupo sem nenhuma some (o Caixa inicial fica). A faixa soma o que se vê e o
     saldo fica vazio com o motivo: o saldo corrido é do grupo inteiro. */
  const ehSaidaAprovavel = (l: Pick<LinhaCpr, 'tipo_operacao'>) => l.tipo_operacao === '2-Saídas';
  const chipDaLinha = (id: string): ReactNode => {
    const c = chipDaAprovacao(aprovacao.estados.get(id));
    return <span className={cn('inline-block whitespace-nowrap rounded-full px-1.5 text-[10px] font-semibold leading-[15px]', COR_DO_CHIP[c.tom])} title={c.titulo}>{c.texto}</span>;
  };
  const MOTIVO_SALDO_NA_ETAPA = 'numa etapa o saldo fica vazio: o saldo corrido é do grupo inteiro (volte a "Tudo")';
  /* CPR-LAYOUT-04 — com filtro, o saldo corrido fica vazio: ele é do caixa inteiro, não só das contas filtradas */
  const MOTIVO_SALDO_COM_FILTRO = 'com filtro o saldo fica vazio: o saldo é do caixa inteiro, não só das contas filtradas (limpe os filtros)';
  const semSaldo = etapaAtiva || filtroLigado;
  const motivoDoSaldoVazio = etapaAtiva ? MOTIVO_SALDO_NA_ETAPA : MOTIVO_SALDO_COM_FILTRO;
  const somaDaEtapa = (ls: readonly LinhaCpr[]) => ls.filter(naEtapa)
    .reduce((acc, l) => acc + (chavesForaDoCaixa.has(chaveDaLinhaCpr(l)) ? 0 : (ehReceber(l) ? 1 : -1) * Math.abs(Number(l.valor ?? 0))), 0);
  const desenharGrupo = (g: Grupo, i?: number): ReactNode => {
    if (etapaAtiva && !g.linhas.some(naEtapa)) return i === iCaixaInicial ? <Fragment key={g.chave}>{linhaDoCaixaInicial}</Fragment> : null;
    return (
    <Fragment key={g.chave}>
    {i === iCaixaInicial && linhaDoCaixaInicial}
    <div data-testid={`cpr-grupo-${g.tipo}`} data-total={Math.round((g.receber - g.pagar) * 100) / 100}
      data-saldo={g.saldo ?? ''}>
      {/* CPR-AJUSTES-20-10 — o DIA: em cima a faixa FINA só com a data e o quando (sem totais, sem saldo); os outros grupos
          (vencidos fora do período de hoje, "entre hoje e de", sem vencimento) seguem com os totais na faixa. Fundo OPACO e
          `z` acima das linhas (A21). */}
      {g.tipo === 'dia' ? (
        <FaixaDoDia titulo={g.titulo} quando={g.quando} hoje={!!g.hoje} />
      ) : (
        <Faixa
          regua={regua}
          /* o bloco ANTES do Caixa inicial prende logo abaixo do cabeçalho (22px): em 42 ele descia sobre a própria linha;
             o "Saem hoje" (depois do Fim do período, que é fixo no pé) não prende */
          className={cn(g.depoisDoFim ? 'relative' : 'sticky z-10', !g.depoisDoFim && (g.antesDoCaixaInicial ? 'top-[22px]' : 'top-[42px]'),
            g.tipo === 'entre' ? cn('h-[22px] border-t-[1.5px] border-t-primary/50 font-bold text-primary', FUNDO_DIA)
              : g.tipo === 'vencidos' || g.tipo === 'saem_hoje' ? cn('h-[22px] border-t-[1.5px] border-t-[#b91c1c]/40 font-bold', COR_SINAL.neg, FUNDO_VENCIDOS)
              : 'h-[20px] border-b bg-muted font-medium text-muted-foreground')}
          titulo={g.titulo} quando={g.quando} dica={g.dica}
          valor={etapaAtiva ? somaDaEtapa(g.linhas) : g.receber - g.pagar} saldo={semSaldo ? undefined : g.saldo}
          motivoSemSaldo={semSaldo ? motivoDoSaldoVazio : motivoSemSaldo}
        />
      )}
      {g.frase && (
        <div data-testid="cpr-frase-do-grupo" className="flex h-[18px] shrink-0 items-center border-b border-l-[3px] border-l-transparent px-3 text-[10px] text-muted-foreground">
          <span className="uma-linha-que-rola min-w-0 flex-1" title={g.frase}>{g.frase}</span>
        </div>
      )}

      {(() => {
        /* CPR-LAYOUT-03 — a ordem escolhida no cabeçalho (padrão: vencimento crescente), DENTRO do grupo; o desempate é a do dono */
        const ordenadas = ordenarLinhasCpr(etapaAtiva ? g.linhas.filter(naEtapa) : g.linhas, ordem, chavesDaLinha);
        /* o SALDO EM TODA LINHA (ponto 5): corre na ordem desenhada e fecha no "Saldo em" do dia (do dono). Só em "Ambos" — com um
           lado só, o saldo pularia as linhas escondidas. Grupo sem saldo (sem vencimento, entre, saem hoje): a célula fica vazia. */
        const comSaldo = !semSaldo && g.tipo === 'dia' && segmento === 'ambos' && g.saldo !== undefined;
        const efeito = (l: LinhaCpr) => (chavesForaDoCaixa.has(chaveDaLinhaCpr(l)) ? 0 : (ehReceber(l) ? 1 : -1) * Math.abs(Number(l.valor ?? 0)));
        const saldos = comSaldo ? saldoPorLinhaCpr(ordenadas, g.saldo, efeito) : ordenadas.map(() => undefined);
        const antes = comSaldo ? saldoAntesDoGrupoCpr(ordenadas, g.saldo, efeito) : undefined;
        return (<>
        {g.vencidosHoje && !etapaAtiva && (
          /* a linha-resumo dos vencidos (hoje): eles contam no saldo de hoje e moram na faixa do topo / "Ver e confirmar" */
          <div data-testid="cpr-vencidos-no-dia" role="button" tabIndex={0}
            onClick={() => setVencidosAbertos(true)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setVencidosAbertos(true); } }}
            title="Os vencidos em aberto contam no saldo de hoje. Clique para ver a lista."
            className={cn('flex h-[22px] w-full shrink-0 cursor-pointer items-center gap-1 border-b border-l-[3px] border-l-[#b91c1c]/60 px-3 hover:bg-muted/50', FONTE_LINHA)}>
            <span className={cn('min-w-0 flex-1 truncate', COR_SINAL.neg)} title={textoDosVencidosNoDia(g.vencidosHoje.contas)} data-reticencias-com-title="">
              {textoDosVencidosNoDia(g.vencidosHoje.contas)}
            </span>
            <CelValor largura={regua.valor} tipo="valor" valor={g.vencidosHoje.liquido} />
            <CelValor largura={regua.saldo} tipo="saldo" valor={comSaldo && antes != null ? Math.round((antes) * 100) / 100 : undefined} />
          </div>
        )}
        {ordenadas.map((l, k) => {
          const saldoDaLinha = saldos[k];
        const valor = Math.abs(Number(l.valor ?? 0));
        const receber = ehReceber(l);
        const grande = valor >= CORTE_DESTAQUE;
        const paga = !contaEmAberto(l);
        /* CPR-TRANSFERENCIAS-NO-FLUXO-01 — a ponta de transferência: a marca "Transf." da casa (a cor do total de
           transferências da lista de Lançamentos); a ponta em conta fora do caixa aparece apagada e não soma. */
        const transf = ehTransferenciaCpr(l);
        const { conta_bancaria_id: origemId, conta_destino_id: destinoId } = l;
        const foraDoCaixa = chavesForaDoCaixa.has(chaveDaLinhaCpr(l));
        const seloTransf = transf
          ? <span className="shrink-0 whitespace-nowrap font-medium text-sky-700 dark:text-sky-400" data-testid="cpr-selo-transf"
              title={`transferência · ${nomeConta(origemId)} → ${nomeConta(destinoId)} · esta linha é a ${l.ponta === 'entrada' ? 'entrada no destino' : 'saída da origem'}`}>Transf.</span>
          : null;
        const status = (l.status_transacao ?? '').toLowerCase();
        const fornecedor = (l.favorecido_id && nomesFornecedores.get(l.favorecido_id)) || '—';
        /* PARC-CONTRATO-01 item 4 — o texto do Doc é o do DONO (`docDaLinha`), o mesmo da lista de Lançamentos, do PDF e do Excel.
           P152: com os documentos da linha — o "NF nnnn" da coluna NF; com documento vivo (`clipe`), clicar abre a aba Documentos. */
        const docDaLinhaCpr = docDaLinha({ tipo_documento: l.tipo_documento, numero_documento: l.numero_documento }, documentosPorLancamento?.get(l.id));
        const doc = docDaLinhaCpr.rotulo;
        /* P152 — os selos do VÍNCULO (F financiamento · R recorrência · P parcelamento), o MESMO `CelulaVinculos` de Lançamentos */
        const parcelaDoContrato = parcelasDosLancamentos?.get(l.id);
        const recorrenciaId = recorrenciaDaLinha?.get(l.id) ?? null;
        const vinculos = vinculosDaLinha({
          financiamentoId: l.financiamento_id,
          recorrenciaId,
          parcelaDeParcelamento: parcelaDoContrato ? `${parcelaDoContrato.numero}/${parcelaDoContrato.total}` : null,
        });
        const abrirContratoDaLinha = onAbrirFinanciamento && l.financiamento_id ? (() => {
          const fid = l.financiamento_id;
          return () => { if (!fid) return; guardarRetornoCpr({ visao, atalho, datas, contaSel, segmento, statusLigados, ampliado }); onAbrirFinanciamento(fid); };
        })() : undefined;
        const abrirRecorrenciaDaLinha = onAbrirRecorrencia && recorrenciaId
          ? () => { guardarRetornoCpr({ visao, atalho, datas, contaSel, segmento, statusLigados, ampliado }); onAbrirRecorrencia(recorrenciaId); }
          : undefined;
        /* Origem, Doc e Conta saíram da grade: moram no `title` da Descrição. */
        const np = nomeEParcela(l.descricao, parcelasDosLancamentos?.get(l.id));
        const seloDaParcela = np.parcela
          ? <span className="shrink-0 whitespace-nowrap tabular-nums text-foreground" data-testid="cpr-parcela-i-n">{np.parcela}</span>
          : null;
        const dicaDescricao = `${np.inteiro || '—'}\norigem: ${rotuloOrigem(l.origem_lancamento)} · doc: ${doc || '—'} · conta: ${nomeConta(contaDaConta(l))}`;
        /* REC-VALOR-CERTO-02 — a conta ESTIMADA (pelo conjunto da regra única): selo depois da descrição e valor em âmbar. */
        const estimada = !paga && contaEstimadaCpr(l, estimadas);
        /* CPR-AJUSTES-20-10 — o vencido (conta no saldo de hoje): o selo "vencido", no estilo do "estimado" */
        const vencida = chavesVencidas.has(chaveDaLinhaCpr(l));
        const seloVencido = vencida
          ? <span data-testid="cpr-selo-vencido" title={`vencido em ${l.data_vencimento ? format(parseISO(l.data_vencimento), 'dd/MM/yyyy') : '—'}: conta no saldo de hoje · confirme se ainda vai acontecer`}
              className="h-[14px] shrink-0 whitespace-nowrap rounded bg-red-100 px-1 text-[9px] leading-[14px] text-red-700">vencido</span>
          : null;
        /* CPR-LAYOUT-03 (pontos 4+6) — UMA coluna Valor: a receber "+" verde, a pagar "−" vermelho (estimado em âmbar), sem "R$" */
        const celValor = (
          <span data-valor-da-linha style={larg(regua.valor)} className={cn('whitespace-nowrap text-right tabular-nums', estimada ? COR_ESTIMADO : receber ? COR_SINAL.pos : COR_SINAL.neg, foraDoCaixa && 'opacity-50')}
            title={paga ? 'já paga — está no realizado do dia do pagamento' : foraDoCaixa ? 'ponta em conta que não entra no saldo em caixa — não soma; a outra ponta é o que mexe no saldo' : undefined}>
            {valorComSinal(receber ? valor : -valor)}
          </span>
        );
        const nfCurta = numeroCurtoDoDocCpr(doc);
        const lancadoTxt = regua.lancado != null && ehSaidaAprovavel(l) ? textoLancado(l.id) : '—';
        return (
          /* P152 — a linha é `div role="button"` (era `<button>`): os selos de vínculo e o "NF nnnn" são botões DENTRO dela, e botão
             dentro de botão não é HTML válido. O teclado segue: Enter/Espaço abrem; desabilitada sem catálogos. */
          <div
            key={chaveDaLinhaCpr(l)}
            data-ponta={l.ponta}
            data-paga={paga || undefined}
            role="button"
            tabIndex={!catalogosProntos || abrindo ? -1 : 0}
            aria-disabled={!catalogosProntos || abrindo}
            onClick={() => { if (catalogosProntos && !abrindo) abrirNaEtapa(l.id); }}
            onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && catalogosProntos && !abrindo) { e.preventDefault(); abrirNaEtapa(l.id); } }}
            title={catalogosProntos ? (paga && l.data_pagamento ? `Abrir o lançamento · pago em ${format(parseISO(l.data_pagamento), 'dd/MM/yyyy')}` : 'Abrir o lançamento') : 'Carregando os catálogos…'}
            className={cn(
              'flex h-[22px] w-full shrink-0 cursor-pointer items-center gap-1 border-b px-3 text-left', FONTE_LINHA,
              'transition-colors hover:bg-muted/50 aria-disabled:cursor-default',
              /* A faixa de 3px do destaque: `border-l-[3px]` em TODAS as linhas, transparente nas comuns (A27). */
              'border-l-[3px]',
              grande ? (receber ? 'border-l-success' : 'border-l-destructive') : 'border-l-transparent',
              /* P152 — pago/recebido: a LINHA TODA mais clara (datas, selos, textos e o valor no mesmo tom do lado dele) */
              paga && '[&>*]:opacity-50',
              marcadas.has(l.id) && 'bg-sky-50 dark:bg-sky-950/30',
            )}
          >
            {/* BPO-FUNCIONAR-01 — a caixa (só em "Para aprovar" e só no que EU posso decidir; o motivo no title) */}
            {regua.sel != null && (
              <span style={larg(regua.sel)} className="flex items-center justify-center" onClick={(e) => e.stopPropagation()} data-celula-sel>
                {etapaAtiva && etapa === 'aprovar' && ehSaidaAprovavel(l) && (
                  <Checkbox checked={marcadas.has(l.id)} disabled={!decidivel(l.id)} onCheckedChange={(v) => marcar(l.id, v === true)}
                    aria-label="Selecionar para aprovar" className="h-3.5 w-3.5"
                    title={motivoSemSelecao(aprovacao.estados.get(l.id), !!euId && aprovacao.estados.get(l.id)?.lancadoPor === euId) ?? 'Selecionar'} />
                )}
              </span>
            )}
            {/* P152 — as datas em dd/mm/aa; Venc. em vermelho no vencido. CPR-LAYOUT-03 (ponto 1): 10,5px; a coluna Pgto. saiu (a data
                do pagamento vai no `title` da linha paga, que já está no dia do pagamento) */}
            <span style={larg(regua.comp)} className={cn(FONTE_DATA, 'whitespace-nowrap tabular-nums text-muted-foreground')} data-celula-data>
              {l.data_competencia ? format(parseISO(l.data_competencia), 'dd/MM/yy') : '—'}
            </span>
            {/* CPR-LAYOUT-04 — a coluna Venc. SAI (a data está na faixa do dia): só desenha com largura na régua */}
            {regua.venc > 0 && (
              <span style={larg(regua.venc)} className={cn(FONTE_DATA, 'whitespace-nowrap tabular-nums', vencida ? COR_SINAL.neg : 'text-muted-foreground')} data-celula-data>
                {l.data_vencimento ? format(parseISO(l.data_vencimento), 'dd/MM/yy') : '—'}
              </span>
            )}
            {/* A DESCRIÇÃO, numa linha: a marca "Transf.", o nome (P152: o que não cabe termina em "…", com o texto inteiro no `title`;
                era CPR-SEM-CORTE-01, rolava no lugar), o "i/N" do contrato e os selos "estimado" / "vencido" — marcas e selos nunca cortam; a linha segue com 18px. */}
            <span style={ESTICA_DESCRICAO} className="flex items-center gap-1" data-celula-descricao>
              {/* CPR-LAYOUT-03 — o selo do vínculo (F · R · P) na FRENTE da descrição, como no mock; a coluna dos selos saiu */}
              {vinculos.length > 0 && (
                <span className="flex shrink-0 items-center" data-celula-selo>
                  <CelulaVinculos vinculos={vinculos} pequeno abrir={{
                    F: abrirContratoDaLinha, P: abrirContratoDaLinha, R: abrirRecorrenciaDaLinha,
                  }} />
                </span>
              )}
              {seloTransf}
              {/* P152 (D6, Gabriel 16:04) — Descrição, Fornecedor e Subcentro cortam com "…" e o texto inteiro no `title`: a linha não é
                  `<table>`, então a célula se declara com a exceção do gate (`data-reticencias-com-title`, P71) */}
              <span className="min-w-0 truncate text-foreground" title={dicaDescricao} data-reticencias-com-title="">{(np.parcela ? np.nome : l.descricao) || '—'}</span>
              {seloDaParcela}
              {estimada && (
                <span data-testid="cpr-selo-estimado" title={tituloDoSeloDaLinha(l.id)}
                  className="h-[14px] shrink-0 whitespace-nowrap rounded bg-amber-100 px-1 text-[9px] leading-[14px] text-amber-700">
                  estimado
                </span>
              )}
              {seloVencido}
            </span>
            <span style={ESTICA_FORNECEDOR} className="truncate text-foreground" title={fornecedor} data-reticencias-com-title="">
              {fornecedor}
            </span>
            <span style={ESTICA_SUBCENTRO} className="truncate text-foreground" title={l.subcentro || '—'} data-reticencias-com-title="">
              {l.subcentro || '—'}
            </span>
            {regua.safra > 0 && (
              <span style={larg(regua.safra)} className={cn(FONTE_FINA, 'uma-linha-que-rola text-muted-foreground')} title={codigoDaSafra(l.safra_id)}>
                {codigoDaSafra(l.safra_id)}
              </span>
            )}
            {regua.faz > 0 && (
              <span style={larg(regua.faz)} className={cn(FONTE_FINA, 'uma-linha-que-rola text-muted-foreground')} title={codigoDaFazenda(l.fazenda_id)}>
                {codigoDaFazenda(l.fazenda_id)}
              </span>
            )}
            {/* CPR-LAYOUT-04 — o Banco: o apelido curto da conta ("Sic. Pes."), o nome inteiro no `title` */}
            {regua.banco > 0 && (() => {
              const b = bancoDaLinha(l);
              return (
                <span style={larg(regua.banco)} data-celula-banco className="truncate text-muted-foreground" title={b.inteiro} data-reticencias-com-title="">
                  {b.curto}
                </span>
              );
            })()}
            {/* P152 — "NF nnnn" (o do dono, `docDaLinha`), cinza, sem cor; com documento vivo é botão que abre a aba Documentos do
                lançamento (o PDF; sem PDF, os itens); sem documento é só o texto (D4). Substitui o clipe solto. */}
            {/* CPR-LAYOUT-03 (ponto 8) — a NF SÓ COM O NÚMERO ("9.232"), 10px; o rótulo inteiro ("NF 000.009.232") no `title` */}
            <span style={larg(regua.nf)} data-celula-nf className={cn(FONTE_NF, 'truncate tabular-nums text-muted-foreground')} title={docDaLinhaCpr.titulo || doc || undefined} data-reticencias-com-title="">
              {doc && (docDaLinhaCpr.clipe ? (
                <button type="button" data-testid="cpr-nf-abrir" title={`${docDaLinhaCpr.titulo || doc} — clique para abrir o documento`}
                  disabled={!catalogosProntos || abrindo}
                  onClick={(e) => { e.stopPropagation(); void abrir(l.id, 'documentos'); }}
                  className="whitespace-nowrap hover:underline disabled:cursor-default">{nfCurta}</button>
              ) : (
                <span data-testid="cpr-nf-texto" title={docDaLinhaCpr.titulo || doc}>{nfCurta}</span>
              ))}
            </span>
            {/* ⚠ PÍLULA SEM BORDA (FIN-LISTA-VISUAL-01): o mapa de COR marca o status; a palavra nunca corta. */}
            <span style={larg(regua.status)} className="text-center" data-celula-status>
              <span className={cn(
                'inline-block px-0.5 whitespace-nowrap', FONTE_STATUS,
                STATUS_FILTRO_COR[status] ?? 'text-muted-foreground',
              )}>
                {STATUS_FILTRO_LABEL[status] ?? (status || '—')}
              </span>
            </span>
            {/* BPO-FUNCIONAR-01 — Aprovação (o chip; a regra/o motivo no title) e Lançado por ("Amanda · 20/11") */}
            {regua.aprov != null && (
              <span style={larg(regua.aprov)} className="text-center" data-celula-aprovacao>
                {ehSaidaAprovavel(l) ? chipDaLinha(l.id) : <span className="text-muted-foreground">—</span>}
              </span>
            )}
            {regua.lancado != null && (
              <span data-celula-lancado style={larg(regua.lancado)} className={cn(FONTE_FINA, 'truncate text-muted-foreground')} title={lancadoTxt} data-reticencias-com-title="">
                {lancadoTxt}
              </span>
            )}
            {celValor}
            {/* CPR-LAYOUT-03 (ponto 5) — o SALDO EM TODA LINHA: verde ≥ 0, vermelho < 0 */}
            <CelValor largura={regua.saldo} tipo="saldo" valor={saldoDaLinha} />
          </div>
        );
      })}
        </>);
      })()}
      {/* CPR-AJUSTES-20-10 — a ÚLTIMA linha do dia: "Saldo em dd/mm/aaaa", o total a receber (▲), o total a pagar (▼) e o
          saldo. Fundo azul claro, texto navy em negrito, filete embaixo; a célula do saldo em vermelho quando negativo. */}
      {g.tipo === 'dia' && (
        <Faixa
          testId={g.hoje ? 'cpr-saldo-do-dia-hoje' : 'cpr-saldo-do-dia'} regua={regua}
          className={cn('h-[22px] border-b-[1.5px] border-b-primary/50 text-[12px] font-bold text-primary', FUNDO_DIA)}
          titulo={`Saldo em ${format(parseISO(g.chave), 'dd/MM/yyyy')}`}
          dica={g.hoje ? 'hoje: o realizado de hoje (já no caixa), os vencidos (contam no saldo de hoje) e o que vence hoje' : undefined}
          valor={etapaAtiva ? somaDaEtapa(g.linhas) : g.receber - g.pagar} saldo={semSaldo ? undefined : g.saldo}
          motivoSemSaldo={semSaldo ? motivoDoSaldoVazio : motivoSemSaldo}
        />
      )}
    </div>
    </Fragment>
  );
  };

  /* BPO-FUNCIONAR-01 (mock, tela 3) — CELULAR (< 900 px) numa etapa da aprovação: o topo da CPR (régua, cartões, filtros) não cabe; a tela é
     o cabeçalho do mock ("N para aprovar · R$ · vence o 1º em dd/mm"), as etapas e os cartões da mesma lista, a barra e o painel. */
  if (etapaAtiva && etapaDeRecorte && largura < LARGURA_DOS_CARTOES && clienteId) {
    const totalDaEtapa = linhasDaEtapa.reduce((acc, l) => acc + l.valor, 0);
    const primeiro = linhasDaEtapa.find((l) => l.vencimento)?.vencimento ?? null;
    return (
      <div className="flex h-full min-h-0 w-full flex-col bg-background" data-testid="cpr-celular-aprovacao">
        <div className="shrink-0 bg-primary px-3.5 pb-2.5 pt-3 text-primary-foreground">
          <div className="text-[11px] opacity-75">{clienteAtual?.nome ?? ''}</div>
          <div className="mt-0.5 text-[17px] font-bold">{linhasDaEtapa.length} {etapa === 'aprovar' ? 'para aprovar' : ROTULO_ETAPA_MINUSCULO[etapaDeRecorte]}</div>
          <div className="text-[12px] tabular-nums opacity-85">{formatMoeda(totalDaEtapa)}{primeiro ? ` · vence o 1º em ${primeiro.slice(8, 10)}/${primeiro.slice(5, 7)}` : ''}</div>
        </div>
        <div className="shrink-0 px-2 pt-1.5">{ctlEtapas}</div>
        <CartoesDaAprovacao etapa={etapaDeRecorte} linhas={linhasDaEtapa} estados={aprovacao.estados} euId={euId} marcadas={marcadas}
          onMarcar={marcar} onAbrir={(_i, id) => abrirNaEtapa(id)} />
        {etapa === 'aprovar' && selecionadas.length > 0 && (
          <BarraDaAprovacao clienteId={clienteId} selecionadas={selecionadas} className="h-[48px]"
            onFeito={() => { setMarcadas(new Set()); void aprovacao.recarregar(); }} />
        )}
        <PainelDeDecisao clienteId={clienteId} linhas={listaDoPainel} indice={painel}
          onIndice={setPainel} estados={aprovacao.estados} nomes={aprovacao.nomes} onFechar={() => setPainel(null)}
          onDecidido={() => { void aprovacao.recarregar(); }} />
      </div>
    );
  }

  return (
    /* ⚠ `h-full`, E NÃO `flex-1` — a mesma lição de `V2Recorrencias`: a altura vem do pai, e
       o `/v2` só a dá porque esta seção entrou em `SECOES_APP_SHELL`. Sem isso o `sticky`
       dos grupos não gruda em nada. `max-w-[1240px]` para a tela não encostar na margem (P152: a régua do mock, 1.161px de lista, não
       cabia nos 1.024px do `max-w-5xl` — rolaria na horizontal sempre). */
    /* CPR-SEM-CORTE-01: `filtros-uma-linha` — o texto de todo seletor da tela (conta, atalho) rola dentro do campo, nunca "…" */
    <div className={cn('filtros-uma-linha w-full min-w-0 h-full min-h-0 flex flex-col bg-background', !ampliado && 'max-w-[1240px] mx-auto')}>
      {/* o gráfico montado FORA DA VISTA, só enquanto o PDF é gerado: tamanho fixo, para a folha sair igual em qualquer janela */}
      {graficoParaPdf && (
        <div ref={refGraficoPdf} aria-hidden data-testid="cpr-grafico-para-pdf"
          style={{ position: 'fixed', left: -10000, top: 0, width: TAMANHO_DO_GRAFICO_NO_PDF.largura, height: TAMANHO_DO_GRAFICO_NO_PDF.altura, pointerEvents: 'none' }}>
          {graficoDoFluxo(true)}
        </div>
      )}

      {/* AMPLIADO — o modo principal: TRÊS linhas fixas. (1) a barra de filtros, 26px, com os MESMOS controles e o MESMO estado da
          tela normal; (2) a faixa dos cartões, 24px; (3) as pílulas de status, 20px (CPR-SALDO-DIA-02). Vale para Lista e Fluxo.
          O rótulo "Conta" sai — o seletor diz o nome. Barra e faixa medidas a 1.126 (1.094 úteis); a 3ª linha, NÃO medida. */}
      {ampliado && (
        <div className="shrink-0 space-y-1 px-4 pb-1 pt-1">
          <div data-testid="cpr-barra-ampliada" className="flex h-[26px] flex-nowrap items-center gap-1.5 whitespace-nowrap">
            {ctlVisao}
            {ctlAtalho}
            {ctlDatas}
            {ctlConta}
            {ctlSegmento}
            <div className="min-w-0 flex-1" />
            <button type="button" data-testid="cpr-recolher" onClick={() => setAmpliado(false)} title="Voltar à tela normal"
              className="flex h-[22px] shrink-0 items-center justify-center gap-1 rounded-md border border-primary bg-primary px-1.5 text-[10px] font-medium text-primary-foreground">
              <Minimize2 className="h-3 w-3" aria-hidden />Recolher
            </button>
          </div>
          <div data-testid="cpr-faixa-recolhida"
            className="grid h-[24px] grid-cols-[148px_142px_150px_136px_132px_minmax(0,1fr)_auto] items-center gap-2 rounded-md border bg-card px-2 text-[10px] whitespace-nowrap">
            <CelRecolhida rotulo="Vencidos" valor={formatMoeda(recorte.cartoes.vencidos.pagar.valor)} classe={recorte.cartoes.vencidos.pagar.valor > 0 ? COR_SINAL.neg : undefined} />
            <CelRecolhida rotulo="A receber" valor={formatMoeda(recorte.cartoes.periodo.receber.valor)} classe={recorte.cartoes.periodo.receber.valor > 0 ? COR_SINAL.pos : undefined} />
            <CelRecolhida rotulo="A pagar" valor={formatMoeda(recorte.cartoes.periodo.pagar.valor)} classe={COR_SINAL.neg} />
            <CelRecolhida rotulo="Mínimo" titulo={tituloMenorSaldo}
              valor={serie.menor ? moedaComSinal(serie.menor.valor) : '—'} classe={serie.menor ? (serie.menor.valor < 0 ? COR_SINAL.neg : COR_SINAL.pos) : undefined} />
            <CelRecolhida rotulo="Caixa" valor={serie.hoje != null ? moedaComSinal(serie.hoje) : '—'} titulo={serie.hoje == null ? motivoSemSaldo : undefined} />
            <span className="uma-linha-que-rola min-w-0 text-right text-muted-foreground">{isFetching ? 'carregando…' : ''}</span>
            {ctlExportar}
          </div>
          {/* (3) as pílulas de status, clicáveis — linha FIXA de 20px, sempre presente, com a frase do exportar à direita */}
          {/* CPR-SEM-CORTE-01: em janela estreita os totais confirmado / estimado descem para a linha de baixo (o lugar de 316px
              existe sempre: a quebra é a mesma com ou sem estimado), nunca ficam partidos */}
          <div data-testid="cpr-linha-status" className="flex min-h-[20px] flex-wrap items-center gap-x-2 whitespace-nowrap">
            <span className="shrink-0 text-[9.5px] text-muted-foreground">Status</span>
            {ctlStatus}
            {ctlFiltros}
            <div className="flex min-w-0 flex-1 basis-0 justify-end">{ctlRecadoExport}</div>
            {ctlConfirmadoEstimado}
          </div>
          {ctlEtapas}
        </div>
      )}

      {/* ── CABEÇALHO CONGELADO (A21 + A3 + A26) — `shrink-0`, fora do scrollport ── */}
      {!ampliado && (
      <div className="shrink-0 px-4 pt-2 pb-2 space-y-2">
        <div className="flex items-start justify-between gap-3">
          <PageHeader
            titulo="Contas a Pagar e Receber"
            subtitulo="O que vence, quando, somando todas as contas — pelo vencimento, não pelo pagamento"
          />
          <div className="flex shrink-0 items-center gap-2">
            {isFetching && <span className="text-[10px] text-muted-foreground">carregando…</span>}
            {/* a conta escolhida fica escrita no cabeçalho enquanto o filtro estiver ligado ("se escolher banco, tem que aparecer ali") */}
            {contaSel != null && (
              <span data-testid="cpr-conta-no-cabecalho" title={nomeConta(contaSel)}
                className="uma-linha-que-rola max-w-[260px] rounded-md bg-primary px-2 py-[2px] text-[11px] font-medium text-primary-foreground">
                Conta: {nomeConta(contaSel)}
              </span>
            )}
          </div>
        </div>

        {/* BARRA 1 — UMA linha, sem quebra: visão · período (atalho + as duas datas) · conta. */}
        <div className="flex flex-nowrap items-center gap-2 whitespace-nowrap" data-testid="cpr-barra-periodo">
          {ctlVisao}
          {ctlAtalho}
          {ctlDatas}
          <div className="min-w-0 flex-1" />
          <span className="text-[10px] text-muted-foreground">Conta</span>
          {ctlConta}
        </div>

        {/* CARTÕES — cinco, 40px, rótulo + valor; o valor NUNCA corta. Os números saem todos de `recorte` (o dono) e não
            dependem da visão nem do segmento. ZERO É R$ 0,00, nunca "—". */}
        <div className="grid grid-cols-[1.75fr_1fr_1fr_1fr_1.94fr] gap-1.5" data-testid="cpr-cartoes">
          <CardResumo
            testId="cpr-card-vencidos"
            rotulo="Vencidos"
            contagem={`· ${contas(recorte.cartoes.vencidos.pagar.contas)}`}
            titulo={`Vencidos a pagar: ${formatMoeda(recorte.cartoes.vencidos.pagar.valor)} em ${contas(recorte.cartoes.vencidos.pagar.contas)} · vencidos a receber: ${formatMoeda(recorte.cartoes.vencidos.receber.valor)} em ${contas(recorte.cartoes.vencidos.receber.contas)} · todos contam no saldo de hoje · ${recorte.vencidos.anteriores.pagar.contas + recorte.vencidos.anteriores.receber.contas} não apareceram no extrato já conciliado (confirme se ainda vão acontecer)`}
            valor={formatMoeda(recorte.cartoes.vencidos.pagar.valor)}
            classeValor={recorte.cartoes.vencidos.pagar.valor > 0 ? 'text-destructive' : 'text-muted-foreground'}
            borda="border-l-destructive"
            /* os DOIS lados à vista: o valor é o vencido a pagar; à direita do rótulo, o vencido a receber (some quando é zero).
               Não depende do segmento nem da visão. */
            lado={recorte.cartoes.vencidos.receber.valor > 0
              ? [{ rotulo: 'a receber', valor: '', classe: 'text-success' }, { rotulo: '', valor: formatMoeda(recorte.cartoes.vencidos.receber.valor), classe: 'text-success' }]
              : undefined}
          />
          <CardResumo
            testId="cpr-card-receber"
            rotulo="A receber"
            contagem={`· ${recorte.cartoes.periodo.receber.contas}`}
            titulo={`A receber no período: ${contas(recorte.cartoes.periodo.receber.contas)}, sem os vencidos`}
            valor={formatMoeda(recorte.cartoes.periodo.receber.valor)}
            classeValor={recorte.cartoes.periodo.receber.valor > 0 ? 'text-success' : 'text-muted-foreground'}
            borda="border-l-success"
          />
          <CardResumo
            testId="cpr-card-pagar"
            rotulo="A pagar"
            contagem={`· ${recorte.cartoes.periodo.pagar.contas}`}
            titulo={`A pagar no período: ${contas(recorte.cartoes.periodo.pagar.contas)}, sem os vencidos`
              + (temEstimado ? `\nno total a pagar do recorte: confirmado ${formatMoeda(recorte.aPagarConfirmado.valor / 100)} · estimado ${formatMoeda(recorte.aPagarEstimado.valor / 100)} (${recorte.aPagarEstimado.qtd})` : '')
              + (avisoEstimadasIncompleto ? `\n${avisoEstimadasIncompleto}` : '')}
            valor={formatMoeda(recorte.cartoes.periodo.pagar.valor)}
            classeValor="text-destructive"
            borda="border-l-destructive"
          />
          {/* MÍNIMO — o menor saldo da série (da partida ao fim), do dono. Rótulo curto que NÃO corta: "Mínimo ▼ · DD/MM" (a data
              é número). Sem saldo em caixa: "Mínimo" e "—". */}
          <CardResumo
            testId="cpr-card-saldo"
            rotulo="Mínimo"
            contagem={serie.menor ? `${serie.menor.valor < 0 ? '▼' : '▲'} · ${serie.menor.data ? format(parseISO(serie.menor.data), 'dd/MM') : 'hoje'}` : undefined}
            classeContagem={serie.menor ? (serie.menor.valor < 0 ? COR_SINAL.neg : COR_SINAL.pos) : undefined}
            titulo={tituloMenorSaldo}
            valor={serie.menor ? moedaComSinal(serie.menor.valor) : '—'}
            classeValor={serie.menor ? (serie.menor.valor < 0 ? COR_SINAL.neg : COR_SINAL.pos) : 'text-muted-foreground'}
            borda="border-l-muted-foreground"
          />
          <CardResumo
            testId="cpr-card-caixa"
            rotulo={caixaDeUmaConta ? `Caixa · ${nomeConta(contaSel)}` : contaSel === SEM_CONTA ? 'Caixa · todas as contas' : 'Caixa'}
            titulo={caixaDeUmaConta
              ? (caixa && caixa.ancoradas > 0 ? `Saldo em caixa só de ${nomeConta(contaSel)} (âncora conferida + movimentos)` : `${nomeConta(contaSel)} não entra no saldo em caixa (cartão ou conta sem saldo conferido)`)
              : 'Saldo em caixa de todas as contas'}
            valor={caixa && caixa.ancoradas > 0 ? formatMoeda(caixa.total) : '—'}
            classeValor="text-foreground"
            borda="border-l-primary"
            /* corrente e investido em DUAS linhas pequenas à direita do total — rótulo curto + valor, nunca cortados nem só em `title` */
            lado={(naturezasDoCaixa ?? []).map((n) => ({
              rotulo: n.rotulo === 'Corrente' ? 'corr.' : 'inv.',
              valor: n.valor,
              classe: (n.aConferir?.length ?? 0) > 0 ? 'text-amber-600 dark:text-amber-400' : undefined,
              title: `${n.rotulo} ${n.valor} — ${n.detalhe}${n.aConferir && n.aConferir.length > 0 ? ` · conferir: ${n.aConferir.join(', ')}` : ''}`,
            }))}
          />
        </div>

        {/* RESUMO POR CONTA — CPR-CONTA-01: UMA linha de altura fixa, que existe mesmo vazia. As contas em ordem de valor a pagar
            (do dono); clicar filtra, clicar de novo volta a "Todas". O valor nunca corta; o que não cabe vira "+N". */}
        <div data-testid="cpr-resumo-contas" className="flex h-[18px] flex-nowrap items-center gap-1 overflow-hidden whitespace-nowrap text-[10px]">
          <span className="shrink-0 text-muted-foreground">A pagar por conta</span>
          {contasNaFaixa.slice(0, MAX_CONTAS_NA_FAIXA).map((c) => (
            <button key={c.conta} type="button" data-testid={`cpr-resumo-conta-${c.conta}`} aria-pressed={contaSel === c.conta}
              onClick={() => alternarConta(c.conta)} title={`${nomeConta(c.conta)} · ${formatMoeda(c.pagar.valor)} · ${contas(c.pagar.contas)}`}
              className={cn('flex h-[16px] shrink-0 items-center gap-1 rounded px-1.5 transition-colors',
                contaSel === c.conta ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-muted')}>
              <span className="uma-linha-que-rola max-w-[96px]">{nomeConta(c.conta)}</span>
              <TextoReservado texto={formatMoeda(c.pagar.valor)} reserva={RESERVA_DO_VALOR_NA_FAIXA} alinhar="direita" testid="valor-da-faixa" />
            </button>
          ))}
          {contasNaFaixa.length > MAX_CONTAS_NA_FAIXA && (
            <span className="shrink-0 text-muted-foreground" data-testid="cpr-resumo-mais"
              title={contasNaFaixa.slice(MAX_CONTAS_NA_FAIXA).map((c) => `${nomeConta(c.conta)} · ${formatMoeda(c.pagar.valor)} · ${contas(c.pagar.contas)}`).join('\n')}>
              +{contasNaFaixa.length - MAX_CONTAS_NA_FAIXA}
            </span>
          )}
        </div>

        {/* BARRA 2 — SEGMENTO + STATUS + AMPLIAR + AGRUPAMENTO */}
        <div className="flex flex-wrap items-center gap-2">
          {ctlSegmento}

          {ctlStatus}
          {ctlFiltros}

          {/* o espaço entre os filtros e os botões carrega a frase do exportar (erro ou aviso), numa linha */}
          <div className="flex min-w-0 flex-1 basis-0 justify-end">{ctlRecadoExport}</div>

          {ctlExportar}
          {/* AMPLIAR — o mesmo mecanismo da lista de Lançamentos (o shell esconde a lateral). Na barra 2: a barra 1 não tem folga a 1.126px. */}
          <button type="button" data-testid="cpr-ampliar" onClick={() => setAmpliado(true)} title="Ampliar a lista (mais colunas)"
            className="flex h-[22px] shrink-0 items-center gap-1 rounded-md border px-2 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-muted">
            <Maximize2 className="h-3 w-3" aria-hidden />Ampliar
          </button>

          {/* ⚠ "Categoria" DESLIGADA E VISÍVEL — o idioma do `Segmentado`: diz para onde a
              tela vai sem fingir que já chegou. Ela entra num PR próprio. */}
          <Segmentado
            valor={agrupamento}
            onEscolher={() => { /* só há um agrupamento nesta fase */ }}
            altura={22}
            opcoes={[
              { valor: 'vencimento', rotulo: 'por vencimento' },
              { valor: 'categoria', rotulo: 'por categoria', desabilitada: true, title: 'Em breve' },
            ]}
          />
        </div>
        {ctlEtapas}
      </div>
      )}

      {/* ── CORPO — Lista ou Fluxo, no mesmo cartão e na mesma caixa ──
          ⚠ O CARTÃO É O MESMO PARA AS DUAS VISÕES, de propósito: trocar de visão não pode
          mudar a altura nem a largura do que está em volta (A27). O que troca é o conteúdo. */}
      {aprovacao.config && !aprovacao.ligado && etapaInicial === 'aprovar' && (
        <div className="flex shrink-0 flex-wrap items-center gap-2 px-4 pb-1 text-[12px] text-muted-foreground" data-testid="cpr-aprovacao-desligada">
          <span className="whitespace-nowrap">A aprovação de pagamentos não está ligada neste cliente.</span>
          <button type="button" onClick={() => setGuia({ aberto: true, passo: 0 })} className="h-[24px] rounded-md border px-2 text-[11px] hover:bg-muted">Como funciona</button>
          {isAdmin && <button type="button" onClick={() => setGuia({ aberto: true, passo: 5 })} data-testid="cpr-aprovacao-ligar"
            className="h-[24px] rounded-md bg-primary px-2 text-[11px] text-primary-foreground">Ligar neste cliente</button>}
        </div>
      )}
      {clienteId && (
        <GuiaDaAprovacao aberto={guia.aberto} passoInicial={guia.passo} onFechar={() => setGuia({ aberto: false, passo: 0 })} ehAdmin={isAdmin}
          clienteId={clienteId} ligado={aprovacao.ligado}
          onLigou={(t) => { toast.success(t); void queryClient.invalidateQueries({ queryKey: ['bpo-config-cpr', clienteId] }); }} />
      )}
      <div className="min-h-0 flex-1 px-4 pb-2">
        <div className="flex h-full min-h-0 flex-col rounded-lg border border-border bg-card shadow-[0_1px_3px_0_rgb(0_0_0/0.04)]">
          {visao === 'fluxo' ? (
            /* ⚠ AS MESMAS CONTAS EM ABERTO QUE A SÉRIE DO SALDO SOMA, dos dois lados; o segmento só escolhe as barras.
               O gráfico começa na data "de" do período. No Ampliado ele ocupa toda a área abaixo do cabeçalho. */
            graficoDoFluxo(false)
          ) : etapaAtiva && largura < LARGURA_DOS_CARTOES && etapaDeRecorte ? (
            /* BPO-FUNCIONAR-01 — celular: a etapa em cartões (a mesma lista, a mesma seleção); a barra embaixo quando há marcadas */
            <>
              <CartoesDaAprovacao etapa={etapaDeRecorte} linhas={linhasDaEtapa} estados={aprovacao.estados} euId={euId} marcadas={marcadas}
                onMarcar={marcar} onAbrir={(_i, id) => abrirNaEtapa(id)} />
              {etapa === 'aprovar' && selecionadas.length > 0 && clienteId && (
                <BarraDaAprovacao clienteId={clienteId} selecionadas={selecionadas} className="h-[44px]"
                  onFeito={() => { setMarcadas(new Set()); void aprovacao.recarregar(); }} />
              )}
            </>
          ) : (
          <>
          {/* CPR-LAYOUT-03 (pontos 2–3) — OS VENCIDOS SAEM DA TABELA: uma faixa de 1 linha no topo, com quantos e quanto, e o "Ver e
              confirmar" (abre a lista). Só num período que contém hoje: em mês futuro ela não aparece. Eles seguem contando no saldo de
              hoje (a linha-resumo no dia de hoje) até o Gabriel decidir o "confirmar" (D1 do relatório). */}
          {faixaDosVencidos && (
            <div data-testid="cpr-faixa-vencidos"
              className="flex h-[30px] shrink-0 items-center gap-2 border-b border-l-4 border-l-[#b42318] px-3 text-[12px]">
              <span className="h-[7px] w-[7px] shrink-0 rounded-full bg-[#b42318]" aria-hidden />
              <span className="uma-linha-que-rola min-w-0 flex-1"
                title={`${contas(faixaDosVencidos.contas)} vencida${faixaDosVencidos.contas === 1 ? '' : 's'} em aberto: a pagar ${formatMoeda(faixaDosVencidos.pagar)}${faixaDosVencidos.receber > 0 ? ` · a receber ${formatMoeda(faixaDosVencidos.receber)}` : ''} · contam no saldo de hoje${faixaDosVencidos.foraDoExtrato > 0 ? ` · ${faixaDosVencidos.foraDoExtrato} não apareceram no extrato já conciliado` : ''}`}>
                <b>{faixaDosVencidos.contas} {faixaDosVencidos.contas === 1 ? 'vencido' : 'vencidos'}</b>
                {' em aberto · '}
                <b className={COR_SINAL.neg}>{formatMoeda(faixaDosVencidos.pagar)}</b>
                {faixaDosVencidos.receber > 0 && <>{' · '}<b className={COR_SINAL.pos}>+{formatMoeda(faixaDosVencidos.receber)} a receber</b></>}
                {' · contam no saldo de hoje'}
                {faixaDosVencidos.foraDoExtrato > 0 && <span className="text-muted-foreground">{` · ${faixaDosVencidos.foraDoExtrato} fora do extrato conciliado`}</span>}
              </span>
              <button type="button" data-testid="cpr-ver-vencidos" onClick={() => setVencidosAbertos(true)}
                className="flex h-[22px] shrink-0 items-center rounded-md border px-2.5 text-[12px] hover:bg-muted">Ver e confirmar ▸</button>
            </div>
          )}

          {statusLigados.length === 0 ? (
            <Vazio texto="Nenhum status selecionado — ligue ao menos um acima" />
          ) : grupos.length === 0 ? (
            <Vazio texto={isFetching ? 'Carregando…' : vazioTexto} />
          ) : (
            /* ⚠ `rolagem-fina` (A24) E `rolagem-sem-tampar`: a barra grossa do sistema come
               ~15px de LARGURA DE COLUNA numa lista de 22px por linha, e o gutter estável
               impede que as linhas andem quando a rolagem aparece. Os dois utilitários já
               existem em `index.css`; aqui é só adesão. */
            /* CPR-SEM-CORTE-01: em janela mais estreita que a régua a lista ROLA NOS DOIS EIXOS dentro do cartão (a largura mínima é a
               da régua do modo), nunca corta coluna de valor */
            <div className="min-h-0 flex-1 overflow-auto rolagem-fina rolagem-sem-tampar !pb-0">
             {/* ⚠ UM SCROLLPORT SÓ, e TUDO o que é fixo mora DENTRO dele (cabeçalho, "Saldo hoje", faixas e o rodapé `sticky bottom-0`):
                 fora, o fixo teria a largura cheia e as linhas perderiam o gutter da barra — as colunas de valor desalinhariam. */}
             <div data-tabela-que-rola className="flex min-h-full flex-col" style={{ minWidth: larguraMinimaCpr(regua) }}>

              {/* CABEÇALHO DE COLUNA — navy, 22px, a régua do modo. */}
              <div data-testid="cpr-cabecalho" className={cn(
                'sticky top-0 z-20 flex h-[22px] shrink-0 items-center gap-1 px-3',
                'text-[10.5px] font-semibold bg-primary text-primary-foreground',
                'border-l-[3px] border-l-transparent',
              )}>
                {/* CPR-LAYOUT-03 — TODA coluna ordena (clique; de novo inverte); padrão: Venc. crescente. O Saldo corre na ordem desenhada. */}
                {regua.sel != null && (
                  <span style={larg(regua.sel)} className="flex items-center justify-center">
                    {etapaAtiva && etapa === 'aprovar' && (() => {
                      const todas = linhasDaEtapa.filter((x) => decidivel(x.id));
                      const tudo = todas.length > 0 && todas.every((x) => marcadas.has(x.id));
                      return <Checkbox checked={tudo} disabled={todas.length === 0} onCheckedChange={(v) => setMarcadas(v === true ? new Set(todas.map((x) => x.id)) : new Set())}
                        aria-label="Selecionar tudo o que eu posso aprovar" className="h-3.5 w-3.5 border-primary-foreground" data-testid="cpr-marcar-tudo" />;
                    })()}
                  </span>
                )}
                {cabecalhoOrdenavel('comp', larg(regua.comp))}
                {regua.venc > 0 && cabecalhoOrdenavel('venc', larg(regua.venc))}
                {cabecalhoOrdenavel('descricao', ESTICA_DESCRICAO)}
                {cabecalhoOrdenavel('fornecedor', ESTICA_FORNECEDOR)}
                {cabecalhoOrdenavel('subcentro', ESTICA_SUBCENTRO)}
                {regua.safra > 0 && <span style={larg(regua.safra)}>Safra</span>}
                {regua.faz > 0 && <span style={larg(regua.faz)}>Faz.</span>}
                {regua.banco > 0 && cabecalhoOrdenavel('banco', larg(regua.banco))}
                {cabecalhoOrdenavel('nf', larg(regua.nf))}
                {cabecalhoOrdenavel('status', larg(regua.status), 'center')}
                {regua.aprov != null && cabecalhoOrdenavel('aprovacao', larg(regua.aprov), 'center')}
                {regua.lancado != null && cabecalhoOrdenavel('lancado', larg(regua.lancado))}
                {cabecalhoOrdenavel('valor', larg(regua.valor), 'right')}
                <span style={larg(regua.saldo)} className="text-right"
                  title={semSaldo ? motivoDoSaldoVazio : segmento === 'ambos' ? 'o saldo depois de cada linha, na ordem da lista; fecha no "Saldo em" do dia' : MOTIVO_SALDO_DOIS_LADOS}>Saldo</span>
              </div>

              {/* CAIXA INICIAL — fixo sob o cabeçalho, em TODO filtro (R1): o saldo no fim do dia anterior ao período, do mesmo dono do
                  cartão Caixa. Nunca o saldo de hoje: hoje aparece no lugar dele, no meio da lista. Período futuro: o previsto na véspera. */}
              {/* CPR-AJUSTES-20-10b — a linha do Caixa inicial entra ANTES do primeiro grupo que não é do bloco "Vencidos em aberto ·
                  entram no saldo" (período futuro); sem grupos, ela fica sozinha */}
              {iCaixaInicial === -1 && linhaDoCaixaInicial}

              {gruposAntesDoFim.map((g, i) => desenharGrupo(g, i))}

              <div className="min-h-0 flex-1" />
              {/* FIM DO PERÍODO — navy, FIXO no pé do scrollport. Os totais do dono (`rodapeDoPeriodoCpr`) e o SALDO NO FIM, o último
                  ponto da série. */}
              {/* BPO-FUNCIONAR-01 — com algo marcado em "Para aprovar", a barra de seleção ocupa a faixa do rodapé (mesma altura, presa) */}
              {etapaAtiva && etapa === 'aprovar' && selecionadas.length > 0 && clienteId ? (
                <BarraDaAprovacao clienteId={clienteId} selecionadas={selecionadas} className="sticky bottom-0 z-20 h-[24px]"
                  onFeito={() => { setMarcadas(new Set()); void aprovacao.recarregar(); }} />
              ) : (
              <Faixa
                testId="cpr-total" regua={regua}
                className={cn('sticky bottom-0 z-20 h-[24px] border-t-2 border-t-primary text-[12px] font-bold text-primary', FUNDO_FIM)}
                titulo={`Fim do período · ${format(parseISO(periodo.ate), 'dd/MM/yyyy')} · ${contagemDoRodapeCpr(fimDoPeriodo)}`}
                dica={rodape.realizado ? 'período encerrado: o que saiu e o que entrou no período (realizado) e o saldo no fim dele'
                  : 'o que vem depois do Caixa inicial: Caixa inicial + a receber − a pagar = saldo no fim'}
                valor={rodape.receber - rodape.pagar} saldo={filtroLigado ? undefined : serie.fim}
                motivoSemSaldo={filtroLigado ? MOTIVO_SALDO_COM_FILTRO : motivoSemSaldo}
              />
              )}
              {/* CPR-AJUSTES-20-10c — período encerrado: os vencidos em aberto do período, DEPOIS do Fim do período e fora da soma dele */}
              {gruposDepoisDoFim.map((g) => desenharGrupo(g))}
             </div>
            </div>
          )}
          </>
          )}
        </div>
      </div>

      <CprVencidosDialog<LinhaCpr>
        aberto={vencidosAbertos}
        aoFechar={() => setVencidosAbertos(false)}
        linhas={faixaDosVencidos?.linhas ?? []}
        chaves={chavesDaLinha}
        chaveDaLinha={chaveDaLinhaCpr}
        foraDoExtrato={new Set(recorte.vencidos.anteriores.linhas.map(chaveDaLinhaCpr))}
        receber={ehReceber}
        abrir={(id) => { setVencidosAbertos(false); void abrir(id); }}
        vaiAcontecer={vaiAcontecer}
        naoVaiAcontecer={naoVaiAcontecer}
        motivoNaoVai={MOTIVO_NAO_VAI_DESLIGADO}
      />
      {clienteId && aprovacao.ligado && (
        <PainelDeDecisao clienteId={clienteId} linhas={listaDoPainel} indice={painel}
          onIndice={setPainel} estados={aprovacao.estados} nomes={aprovacao.nomes} onFechar={() => setPainel(null)}
          onDecidido={() => { void aprovacao.recarregar(); }} />
      )}
      <LancamentoV2Dialog
        open={!!lancEdicao}
        carregando={!catalogosProntos}
        onClose={() => { setLancEdicao(null); setAbaDoModal(undefined); }}
        abaInicial={abaDoModal}
        onSave={async (form, id) => {
          const ok = id ? await fin.editarLancamento(id, form) : await fin.criarLancamento(form);
          if (ok) await invalidarTela();
          return ok;
        }}
        onDelete={cancelarLancamento}
        onAbrirContrato={onAbrirFinanciamento ? (finId) => {
          guardarRetornoCpr({ visao, atalho, datas, contaSel, segmento, statusLigados, ampliado });
          onAbrirFinanciamento(finId);
        } : undefined}
        lancamento={lancEdicao}
        /* P143 (D1) — abrir outra parcela da compra no mesmo modal: pela mesma leitura da abertura (a linha da tabela, nunca a da view) */
        onTrocarLancamento={(id) => { void (async () => { const linha = await fin.buscarLancamentoPorId(id); if (linha) setLancEdicao(linha); })(); }}
        fazendas={fazendas}
        contas={fin.contasBancarias}
        classificacoes={fin.classificacoes}
        fornecedores={fin.fornecedores}
        safras={fin.safras}
        onCriarFornecedor={fin.criarFornecedor}
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

/**
 * Um slot do resumo. Largura vem do `grid-cols-3` do pai e NUNCA do conteúdo; a altura é
 * fixa para que a presença ou ausência do aviso não mexa na régua (A27).
 */
/** Uma natureza do caixa — o valor e o que explica a data dele. */
const contas = (n: number) => `${n} ${n === 1 ? 'conta' : 'contas'}`;

/**
 * O CARTÃO DO RESUMO — CPR-PERIODO-VENCIDOS-01: 40px. À esquerda o rótulo (texto: corta com o inteiro no `title`) e, embaixo,
 * o valor; à direita, até duas linhas pequenas (o "a receber" dos vencidos; corrente e investido do caixa). NENHUM VALOR CORTA
 * NEM FICA SÓ EM `title` (regra soberana): todo valor é `whitespace-nowrap`, sem `truncate`, e a coluna da esquerda é quem cede.
 * ⚠ 12px, `px-1`, `gap-1` E A GRADE 1.75fr·1fr·1fr·1fr·1.94fr SÃO MEDIDOS a 1.126px com "−R$ 99.999.999,99" em TODOS os
 * valores (os cinco totais, o "a receber" e as duas linhas do caixa). Quem mexer mede de novo. ⚠ A entrelinha é explícita (12px e 18px): com `leading-none` + `truncate` a descendente do "g" de "A pagar"
 * era cortada pela caixa do texto.
 */
function CardResumo({ rotulo, contagem, classeContagem, titulo, valor, classeValor, borda, lado, testId }: {
  rotulo: string;
  /** A contagem ("· 237") — NÚMERO: não corta; quem cede é o texto do rótulo. */
  contagem?: string;
  /** A cor da contagem (a seta do "Mínimo"). */
  classeContagem?: string;
  titulo?: string;
  valor: string;
  classeValor: string;
  borda: string;
  /** Até DUAS linhas pequenas à direita (rótulo curto + valor). Os valores nunca cortam. */
  lado?: { rotulo: string; valor: string; classe?: string; title?: string }[];
  testId?: string;
}) {
  return (
    <div data-testid={testId} className={cn('flex min-w-0 h-[40px] items-center gap-1 rounded-md border border-l-[3px] px-1 py-[3px]', borda)}>
      <div className="min-w-0 flex-1">
        <div className="flex text-[10px] leading-[12px] text-muted-foreground" title={titulo ?? rotulo}
          data-testid={testId ? `${testId}-rotulo` : undefined}>
          <span className="uma-linha-que-rola min-w-0">{rotulo}</span>
          {contagem && <span className={cn('shrink-0 whitespace-pre tabular-nums', classeContagem)} data-testid={testId ? `${testId}-contagem` : undefined}>{' '}{contagem}</span>}
        </div>
        <div data-testid={testId ? `${testId}-valor` : undefined} data-valor-do-cartao
          className={cn('whitespace-nowrap text-[12px] font-medium leading-[18px] tabular-nums', classeValor)}>
          {valor}
        </div>
      </div>
      {lado && lado.length > 0 && (
        <div className="shrink-0 text-right text-[9.5px] leading-[15px]">
          {lado.slice(0, 2).map((l, i) => (
            <div key={i} title={l.title} className={cn('whitespace-nowrap', l.classe ?? 'text-muted-foreground')}>
              {l.rotulo}{l.rotulo && l.valor ? ' ' : ''}
              {l.valor && <span data-valor-do-cartao data-testid={testId ? `${testId}-lado-${i}` : undefined} className="tabular-nums">{l.valor}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * UMA CÉLULA DE VALOR DE FAIXA — seta e número NO MESMO elemento. `undefined` = célula vazia; `null` = "—" (não há saldo).
 * ▼ a pagar (vermelho) · ▲ a receber (verde) · saldo ▲ verde se ≥ 0, ▼ vermelho se < 0, com "−" tipográfico colado.
 * Zero é 0,00 (apagado). As cores vêm de `COR_SINAL`.
 */
/* REC-VALOR-CERTO-02 — o âmbar do "ainda é estimativa"; as frases do selo, por origem, moram em `estimadosDaCpr.ts`. */
const COR_ESTIMADO = 'text-amber-600';
const AVISO_ESTIMADAS_INCOMPLETO = 'leitura incompleta: há mais ocorrências de recorrência a confirmar do que a tela lê de uma vez — pode haver conta estimada sem o selo';

function CelValor({ largura, tipo, valor, motivoSemSaldo }: {
  largura: number; tipo: 'valor' | 'saldo'; valor: number | null | undefined; motivoSemSaldo?: string;
}) {
  if (valor === undefined) return <span style={larg(largura)} aria-hidden />;
  if (valor === null) return <span style={larg(largura)} className="text-right font-normal opacity-70" title={motivoSemSaldo} data-celula-valor={tipo}>—</span>;
  /* CPR-LAYOUT-03 — Valor: "+" verde / "−" vermelho (zero apagado); Saldo: verde ≥ 0, vermelho < 0 (ponto 5) — sem seta e sem "R$" */
  const zero = tipo === 'valor' && valor === 0;
  return (
    <span style={larg(largura)} data-celula-valor={tipo} data-valor={valor}
      className={cn('whitespace-nowrap text-right tabular-nums', zero ? 'font-normal opacity-70' : tipo === 'saldo' ? corDoSaldo(valor) : valor < 0 ? COR_SINAL.neg : COR_SINAL.pos)}>
      {tipo === 'saldo' ? saldoSemMoeda(valor) : valorComSinal(valor)}
    </span>
  );
}

/**
 * CPR-AJUSTES-20-10 — A FAIXA DE CIMA DO DIA: fina, SÓ a data completa e o quando ("Quarta-feira · 21/10/2026 · amanhã"), sem
 * totais e sem saldo (eles moram na linha "Saldo em …", embaixo do dia). Em hoje, o aviso dos vencidos anteriores à conciliação
 * vai em âmbar. O que não cabe rola na própria linha, nunca "…".
 */
function FaixaDoDia({ titulo, quando, hoje }: { titulo: string; quando: string; hoje: boolean }): ReactNode {
  /* CPR-LAYOUT-03 (ponto 7) — o título do dia a 12px negrito, como no mock; o aviso dos vencidos saiu daqui (mora na faixa do topo) */
  return (
    <div data-faixa data-testid={hoje ? 'cpr-faixa-hoje' : 'cpr-faixa-dia'}
      className={cn('sticky top-[42px] z-10 flex h-[22px] shrink-0 items-end border-b border-l-[3px] border-l-transparent bg-card px-3 pb-[2px] text-[12px] font-bold text-primary',
        hoje && 'border-l-primary')}>
      <span className="uma-linha-que-rola min-w-0 flex-1" title={[titulo, quando].filter(Boolean).join(' · ')}>
        <span>{titulo}</span>
        {quando && <span className={cn(FONTE_QUANDO, 'font-normal text-muted-foreground')}> · {quando}</span>}
      </span>
    </div>
  );
}

/** UMA FAIXA DA LISTA (Caixa inicial, blocos, "Saldo em", fim do período): título à esquerda (texto: corta, inteiro no `title`) + a coluna
 *  Valor (o líquido: a receber − a pagar) e a Saldo — a MESMA régua das linhas (CPR-LAYOUT-03). */
function Faixa({ regua, className, titulo, quando, dica, valor, saldo, motivoSemSaldo, testId }: {
  regua: Regua; className: string; titulo: string; quando?: string; dica?: string;
  valor: number | undefined; saldo: number | null | undefined; motivoSemSaldo?: string; testId?: string;
}): ReactNode {
  return (
    <div data-testid={testId} data-faixa className={cn('flex shrink-0 items-center gap-1 px-3 text-[12px] border-l-[3px] border-l-transparent', className)}>
      <span className="uma-linha-que-rola min-w-0 flex-1" title={dica ? `${titulo}\n${dica}` : titulo}>
        {titulo}
        {quando && <span className={cn(FONTE_QUANDO, 'ml-1 font-normal opacity-80')}>· {quando}</span>}
      </span>
      <CelValor largura={regua.valor} tipo="valor" valor={valor} />
      <CelValor largura={regua.saldo} tipo="saldo" valor={saldo} motivoSemSaldo={motivoSemSaldo} />
    </div>
  );
}

/** Uma célula da faixa recolhida (Ampliado): rótulo (texto, corta) + número (nunca corta). */
function CelRecolhida({ rotulo, valor, texto, classe, titulo }: { rotulo: string; valor?: string; texto?: string; classe?: string; titulo?: string }) {
  return (
    <div className="flex min-w-0 items-baseline gap-1" title={titulo ?? `${rotulo}: ${valor ?? texto ?? ''}`}>
      <span className="shrink-0 text-muted-foreground">{rotulo}</span>
      {texto != null
        ? <span className="uma-linha-que-rola min-w-0 font-medium text-foreground">{texto}</span>
        : <span data-valor-recolhido className={cn('ml-auto shrink-0 font-medium tabular-nums', classe ?? 'text-foreground')}>{valor}</span>}
    </div>
  );
}

function Vazio({ texto }: { texto: string }) {
  return (
    <div className="flex min-h-0 flex-1 items-center justify-center px-3 py-10">
      <p className="text-center text-[11px] text-muted-foreground">{texto}</p>
    </div>
  );
}
