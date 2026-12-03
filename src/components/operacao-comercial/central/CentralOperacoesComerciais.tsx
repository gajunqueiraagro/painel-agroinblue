import { buscarFornecedores, type FornecedorBuscavel } from '@/lib/fornecedores/buscaDeFornecedor';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ResumoOperacoesModal, type FiltrosResumo } from '@/components/operacao-comercial/central/ResumoOperacoesModal';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useCliente } from '@/contexts/ClienteContext';
import { useAcessoOperacao } from '@/v2/hooks/usePodeAbrir';
import { useFazenda } from '@/contexts/FazendaContext';
import { useOperacaoComercial } from '@/hooks/useOperacaoComercial';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import {
  TableHeader, TableBody, TableRow, TableHead, TableCell, TableDensityContext,
} from '@/components/ui/table';
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select';
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { MoreVertical, Search, Eye, Filter, Ban, ArrowUp, ArrowDown, Lock, Trash2, FileText, Paperclip, Upload } from 'lucide-react';
import { ImportarAbateDialog } from '@/components/abate/ImportarAbateDialog';
import { ItemDeMenuOC } from '@/components/venda/AbaContaCorrenteOC';
import { normalizarErroRpc } from '@/hooks/useOcCompromissos';
import { useFiltroUrl } from '@/v2/hooks/useFiltroUrl';
import { FILTRO_DESPESAS_PENDENTES, passaFiltroPagamento, temDespesaPendente, pctPagoPeloLado } from '@/lib/oc/estadoPeloLado';
import {
  lerLoteContaCorrente, ladoDaOC, pagtoDaLinhaCC, financeiroDaLinhaCC, fraseDosDocumentos,
  totalDespesasEmAbertoCC, tituloDasDespesasEmAberto, numeroDoFinanceiro, FRASE_RESUMO_CC_INDISPONIVEL,
  type ResumoListaOC, type TomFinanceiroCC,
} from '@/lib/oc/listaContaCorrente';
import { classeDoSaldoNaTela } from '@/lib/oc/contaCorrente';
import { totaisDosLotes, pesoMedioPorCabeca } from '@/hooks/useCompraLotes';
import { categoriaDaOC, type CategoriaDaOC } from '@/lib/oc/categoriaDaOC';
import { formatKg } from '@/lib/calculos/formatters';
import { numeroDaOC } from '@/lib/oc/numeroDaOC';
import { dataBR } from '@/lib/datas/dataBR';
import { CaixaDeFiltros, LBL_DO_FILTRO, campoDoFiltro } from '@/components/filtros/CaixaDeFiltros';
import { SeletorDePeriodo } from '@/components/ui/seletor-de-periodo';
import { cn } from '@/lib/utils';

// Central de Operações Comerciais — PR-OC-CENTRAL-UX-01 (UX/operacional; sem backend novo).
//   Lê em LOTE (ZERO N+1): operações + 3 views soberanas + nomes, filtradas por cliente, mapeadas por
//   operacao_id. Eixos Financeiro/Recebimento/Liquidação vêm das views existentes (nunca somados no React);
//   quando a fonte não classifica um eixo com segurança → "—". Ações de escrita usam SÓ contratos vivos:
//   Abrir (CompraModalShell via onAbrirOperacao), Cancelar (oc_cancelar via useOperacaoComercial),
//   Reabrir recebimento (oc_reabrir_entrega — sem hook arg-based; chamada direta pelo mesmo idioma).

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = supabase as any;   // idioma existente do projeto (tabelas/views zoo_* ainda não tipadas)

interface OpRow {
  id: string; versao: number;
  tipo_operacao: string; data_operacao: string;
  contraparte_id: string | null; fazenda_id: string | null;
  status_comercial: string; rascunho: boolean; entrega_encerrada: boolean;
  qtd_negociada: number | null; peso_total_negociado_kg: number | null;
  valor_acordado: number | null; valor_total: number | null;
  /* OC-LISTA-FINANC-CC-01 — UMA FONTE POR MODELO: 'conta_corrente' le' o lote do dono; o resto (titulo, e fixture antigo sem a
     coluna) segue nas views, como sempre. */
  modelo_financeiro?: string | null;
  /* OC-LISTA-LAYOUT-01 — o NÚMERO humano da OC, sequencial por cliente (lote 115660); a tela nunca mostra o id */
  numero?: number | null;
}
interface LoteKgRow { operacao_id: string; qtd_negociada: number | null; peso_medio_negociado_kg: number | null; criterio_valor: string | null; valor_informado: number | null; categoria_negociada: string | null; }
interface FinRow {
  operacao_id: string; modo: string; n_compromissos: number;
  obrigacao_total: number; total_programado: number; total_materializado: number; total_liquidado: number;
  tem_compromissos: boolean; tem_partes_legadas: boolean;
  /* ⚠ OS QUATRO NIVEIS x DOIS SENTIDOS — PR-OC-VIEW-RESUMO-POR-SENTIDO-02. O sentido vem
     do plano de contas do compromisso e e' calculado NA VIEW: a regra do topo deste
     arquivo proibe somar estes eixos no React, e derivar o sentido aqui seria a mesma
     coisa com outro nome. */
  entrada_obrigacao: number; saida_obrigacao: number;
  entrada_liquidado: number; saida_liquidado: number;
  entrada_materializado: number; saida_materializado: number;
  entrada_programado: number; saida_programado: number;
}
/* OC-STATUS-LADO-01: o estado, a base e o liquidado sao do LADO da OC; `despesas_pendentes` e' o outro lado. */
interface LiqRow {
  operacao_id: string; estado_liquidacao: string | null;
  base: number | null; total_liquidado_valido: number | null; despesas_pendentes: number | null;
}
/* Fazenda na coluna e' o CODIGO (SM, ST, PUR...): o nome inteiro empurra a tabela
   para o scroll horizontal e nao acrescenta nada a quem opera. Nome completo no
   title. `codigo` NULL cai no nome — celula vazia nunca. */
interface FazendaRef { nome: string; codigo: string | null; }
interface RecLoteRow { operacao_id: string; estado_recebimento: string; }

const TIPO_LABEL: Record<string, string> = { compra: 'Compra', venda: 'Venda em Pé', abate: 'Abate' };
const PAGE_SIZE = 25;
/* OC-LISTA-LAYOUT-01: a data da lista é dd/mm/aaaa (a regra da casa, `dataBR`); o ano de dois dígitos de antes saiu */
const brl = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0, maximumFractionDigits: 0 });
/* ⚠ O NUMERO SEM "R$" E SEM CENTAVOS e' o que a CELULA mostra; `brlCent` e' o que o `title`
   guarda. Os dois existem porque a coluna serve para COMPARAR grandezas linha a linha, e o
   centavo nao se perde — muda de lugar. `Math.round` antes do locale para o sinal do negativo
   sair junto do numero, e nao do arredondamento. */
const num0 = (n: number) => Math.round(n).toLocaleString('pt-BR');
const brlCent = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/* ⚠ A DIVISÓRIA VERTICAL É BORDA DE CÉLULA, em todo `th` e `td` menos o último: com ela a
   linha de 26px deixa de ser uma faixa de texto solta e vira grade — o olho desce a coluna
   sem perder a linha. `last:border-r-0` evita a borda dupla contra a borda da tabela. */
const DIV = 'border-r border-border/60 last:border-r-0';
/* OC-LISTA-LAYOUT-01 — o divisor de GRUPO, antes de Entrega e antes de Financeiro: a operacao (o que, com quem, quanto), o gado
   (entrega e comercializacao) e o dinheiro (financeiro e pagamento). O filete da casa (o `DV` do extrato do conta corrente). */
const DIV_GRUPO = 'border-l-2 border-l-[#9aa7b6]';
/**
 * ⚠ CAIXA NORMAL — PR-OC-LISTA-02 item 1. "CONTRAPARTE" em versalete gasta ~18% mais
 * largura que "Contraparte" para dizer o mesmo, e nesta tabela largura é a moeda: era o
 * cabeçalho, e não o conteúdo, que fixava o piso de Fazenda e de Receb./Envio.
 * ⚠ `overflow-hidden` NÃO É ENFEITE, É A TRAVA DO DEFEITO A. Com `whitespace-nowrap` e sem
 * ele, o rótulo de uma coluna sem largura transborda e PINTA POR CIMA da vizinha — foi
 * exatamente o que se viu, "CONTRAPARTE" aparecendo sobre "FAZENDA". Cortado com
 * reticências, o pior caso vira um rótulo curto; sem corte, vira uma tela que mente.
 */
/* ⚠ `normal-case` EXPLÍCITO: o `uppercase` não morava aqui, mora no primitivo
   `TableHead` (ui/table.tsx). Só tirar a classe desta string deixaria o versalete intacto —
   quem desfaz é a classe oposta, que o `twMerge` resolve a favor da última. */
const TH = `px-1 h-4 py-0 leading-none text-[8px] font-medium normal-case tracking-wide text-primary-foreground whitespace-nowrap overflow-hidden text-ellipsis ${DIV}`;
/* ⚠ `TD` NÃO DECLARA TAMANHO, de propósito. Com `text-[11px]` aqui, um `text-[10px]` na
   célula NÃO vence: as duas são classes arbitrárias e quem ganha é a ordem no CSS gerado,
   não a ordem na string — medido, as células de OC e Data saíam em 11px. A régua fica no
   `<table>` e a célula que precisa de menos desce sozinha. */
/* ⚠ `py-[3px]` E NÃO `py-1`: a pílula de 10px mede 19px de altura, e 4+4 de padding punham
   a linha em 27 — um pixel acima da régua de 26. Com 3+3 fecha em 25, com folga de um. */
/* ⚠ `py-[2px]` E NÃO `py-[3px]` — PR-OC-LISTA-02 item 3, e a conta é a mesma de antes com
   outra régua: a pílula caiu para 9px (17px de altura) e 2+2 fecham a linha em 21, dentro
   dos 22 pedidos. Com 3+3 e a pílula de 10px eram 25/26. */
const TD = `px-1 h-[18px] py-0 align-middle text-[9px] leading-none ${DIV}`;

/* ⚠ PILULA DE LARGURA FIXA — OC-LISTA-COMPACTA-01. A largura sai da COLUNA, nao do texto:
   com `px` a pilula de "Paga" nascia menor que a de "Parcial" e a coluna inteira parecia
   desalinhada linha a linha. Os rotulos ficaram em <= 7 caracteres para caber nos 44px. */
const PILULA_FIXA = 'inline-block rounded text-[8px] font-medium leading-[12px] text-center align-middle w-[44px] overflow-hidden';
/* OC-LISTA-FINANC-CC-01c — PILULAS POR EXTENSO (Gabriel, 14/10): Comercializacao, Financeiro e Pagto numa pilula de 52px. Medido
   a 8px/500 no Chromium com a Inter: "Aguardando" 47,0, "Programado" 46,9 e "Programada" 46,6 sao as maiores. A Entrega segue na
   de 44 (rotulos curtos, fora do pedido). "Rasc." mede 21,0: 26px. */
const PILULA_LONGA = 'inline-block rounded text-[8px] font-medium leading-[12px] text-center align-middle w-[52px] overflow-hidden';
const PILULA_RASC = 'inline-block rounded text-[8px] font-medium leading-[12px] text-center align-middle w-[26px] overflow-hidden';
/* ⚠ PADDING MENOR NAS COLUNAS DE PILULA, e a conta explica: a coluna tem 50px e a pilula 44;
   com os 8px de `px-1` sobram 42 e a pilula NAO CABE. Medido na tela (Agnaldo): as celulas
   de Entrega e Pagto vinham com `scrollWidth` 52-62 contra `clientWidth` 49. Com `px-0.5`
   sobram 46 e a pilula entra com 2px de folga. */
const TD_PIL = `px-0.5 h-[18px] py-0 align-middle text-[9px] leading-none overflow-hidden ${DIV}`;

/* Rollup soberano do recebimento a partir do estado por lote (nunca soma quantidades).
   A coluna responde UMA pergunta: os animais chegaram?

   ⚠ `entregaEncerrada` SAIU daqui. Ele retornava 'Encerrado' antes de olhar os
   lotes e, com isso, ESCONDIA a resposta: toda operacao encerrada dizia so que
   fechou, nunca se recebeu tudo, parte ou nada. Encerramento e' outro eixo —
   virou o cadeado ao lado da pilula. Alem disso "Encerrado" e "Concluido" sao
   sinonimos em portugues e o operador nao distinguia os dois.
   Sem lotes → null ("—"): sem lote nao ha o que afirmar sobre a chegada. */
function recStatus(estados: string[] | undefined): string | null {
  if (!estados || estados.length === 0) return null;
  // 'Com diferença' e nao 'Diferença': a aba Recebimento tem uma COLUNA Diferença,
  //   e o mesmo nome para as duas coisas faria o operador ler numero onde ha estado.
  if (estados.some(e => e === 'excedente')) return 'Com diferença';
  if (estados.every(e => e === 'completo')) return 'Concluído';
  if (estados.every(e => e === 'nao_iniciado')) return 'Não iniciado';
  return 'Parcial';
}

/* Tons por TOKEN do design system (--success / --warning / --muted), nunca cor
   crua: a paleta literal acima e' idioma anterior desta tela e fica onde esta.
   EXCEDENTE nao e' sucesso — e' divergencia, entao ganha o warning com enfase
   (peso + anel), e nao um verde que faria o operador ler "deu certo". */
/* ⚠ UMA PÍLULA SÓ, EM 9px — PR-OC-LISTA-02 item 3. Havia uma segunda (`PILULA_10`) criada
   quando a do Financeiro precisava ser maior que as demais; com a régua nova todas as
   pílulas da tabela são 9px, e duas constantes para o mesmo objeto é como uma delas fica
   para trás na próxima mudança. */
const PILULA = 'inline-block rounded px-1.5 py-0.5 text-[9px] whitespace-nowrap';
const TOM_SUCESSO = 'bg-success text-success-foreground';
const TOM_ATENCAO = 'bg-warning text-warning-foreground';
const TOM_ATENCAO_FORTE = 'bg-warning text-warning-foreground font-semibold ring-1 ring-warning-foreground/40';
const TOM_NEUTRO = 'bg-muted text-muted-foreground';
/* OC-LISTA-FINANC-CC-01 — o tom da pilula do Financeiro em conta corrente, pelas CORES QUE JA' EXISTEM (nenhuma nova). */
const TOM_DO_FIN_CC: Record<TomFinanceiroCC, string> = {
  sucesso: TOM_SUCESSO, neutro: TOM_NEUTRO, atencao: TOM_ATENCAO, atencao_forte: TOM_ATENCAO_FORTE,
};
/* O clipe: 10px, a contagem no `title`. Sem documento o LUGAR fica (a celula nao danca); vazio = sem icone. */
function Clipe({ titulo, testid }: { titulo: string | null; testid: string }) {
  if (!titulo) return <span className="inline-block w-[10px]" aria-hidden data-testid={`${testid}-vazio`} />;
  return (
    <span className="inline-flex w-[10px] items-center justify-center text-muted-foreground" title={titulo} data-testid={testid}>
      <Paperclip className="h-2.5 w-2.5" />
    </span>
  );
}

/* Recebimento passou a falar a MESMA lingua de Comercial e Liquidacao. Era a
   unica coluna em cor literal (bg-slate/amber/emerald/rose/blue-100): duas
   linguagens de cor na mesma linha, e o operador traduzindo paleta.
   Precisa ficar DEPOIS dos TOM_* — const de modulo lida antes da declaracao e' TDZ.
   'Com diferença' leva o ATENCAO_FORTE pela mesma logica do excedente: divergencia
   nao e' sucesso, ainda que a entrega tenha acontecido. */
/* ⚠ OS ROTULOS ENCURTARAM, OS ESTADOS NAO — OC-LISTA-COMPACTA-01. A chave continua sendo o
   que `recStatus` devolve; so' o texto cabe em 7 caracteres. 'Com diferença' -> 'Difer.'
   MANTEM o TOM_ATENCAO_FORTE com anel: ali o tom E' o dado, e foi por isso que ele nasceu
   diferente dos outros tres. */
const REC_CURTO: Record<string, string> = {
  'Concluído': 'OK', Parcial: 'Parcial', 'Não iniciado': 'Pend.', 'Com diferença': 'Difer.',
};
/* O estagio do compromisso na coluna Financeiro — outro eixo que o estado de pagamento. */
/* OC-LISTA-FINANC-CC-01c — por extenso (a pilula passou a 52px). */
const FIN_ROTULO: Record<string, string> = {
  liquidado: 'Liquidado', 'lançado': 'Lançado', programado: 'Programado', 'obrigação': 'Obrigação',
};
const REC_TONE: Record<string, string> = {
  'Não iniciado': TOM_NEUTRO,
  Parcial: TOM_ATENCAO,
  'Com diferença': TOM_ATENCAO_FORTE,
  Concluído: TOM_SUCESSO,
};

const LIQ_TOM: Record<string, string> = {
  quitada: TOM_SUCESSO,
  parcial: TOM_ATENCAO,
  excedente: TOM_ATENCAO_FORTE,
  nao_liquidada: TOM_NEUTRO,
  em_aberto: TOM_NEUTRO,
  base_indefinida: TOM_NEUTRO,
  sem_base: TOM_NEUTRO,
};

/* Financeiro: figura soberana "mais avançada" da View 3 (nunca length de array). Sem modelo → null.
   ⚠ DOIS NUMEROS, E CADA UM RESPONDE UMA PERGUNTA — B-10 item 2, decisao do Gabriel.
     VALOR (linha de cima) = LIQUIDO DA OBRIGACAO: entrada menos saida do que foi ACORDADO.
       E' quanto a operacao vale no caixa quando ela fechar. Estavel: nao muda conforme o
       dinheiro anda, so' quando a negociacao muda.
     SUBLINHA = o PROGRESSO: o nivel mais avancado e o liquido DAQUELE nivel.
   ⚠ POR QUE NAO O LIQUIDO DO NIVEL VIGENTE NA LINHA DE CIMA. Medido na b58bf556: o nivel
   vigente e' `liquidado`, e so' as SAIDAS foram liquidadas (adiantamento, frete, taxas) —
   o liquido daquele nivel e' −107.150,94. Verdadeiro, mas como numero principal de uma
   venda de 686 mil ele responde a pergunta errada: "quanto ja andou" no lugar de "quanto
   vale". Os dois cabem, um em cima do outro.
   ⚠ A CELULA SOMAVA OS DOIS SENTIDOS ate' aqui: 686.857,46 + 107.150,94 = 794.008,40, um
   numero que nao e' nem o que entra, nem o que sai, nem o que sobra. Agora sao 579.706,52.
   ⚠ O NIVEL E ESCOLHIDO PELO TOTAL DOS DOIS SENTIDOS, e nao pelo liquido: com entradas e
   saidas parecidas o liquido pode ficar em zero enquanto ha dinheiro dos dois lados, e
   escolher por ele faria a celula cair para o nivel de baixo e mentir sobre em que pe a
   operacao esta'.
   ⚠ NEGATIVO E RESPOSTA, nao defeito: numa compra as saidas mandam e o liquido e' negativo
   de proposito — a operacao consome caixa. A celula imprime o sinal.
   ⚠ NO NIVEL `obrigacao` A SUBLINHA NAO REPETE O NUMERO: progresso e valor seriam o mesmo,
   e imprimir duas vezes faria parecer que sao coisas diferentes. Sai so' a palavra. */
function finResumo(f: FinRow | undefined): { valor: number; rotulo: string; progresso: number | null; modo: string } | null {
  if (!f || (!f.tem_compromissos && !f.tem_partes_legadas)) return null;
  const valor = f.entrada_obrigacao - f.saida_obrigacao;
  if (f.total_liquidado > 0) return { valor, rotulo: 'liquidado', progresso: f.entrada_liquidado - f.saida_liquidado, modo: f.modo };
  // "lancado" acompanha o vocabulario da tela; `total_materializado` segue sendo o nome da coluna.
  if (f.total_materializado > 0) return { valor, rotulo: 'lançado', progresso: f.entrada_materializado - f.saida_materializado, modo: f.modo };
  if (f.total_programado > 0) return { valor, rotulo: 'programado', progresso: f.entrada_programado - f.saida_programado, modo: f.modo };
  if (f.obrigacao_total > 0) return { valor, rotulo: 'obrigação', progresso: null, modo: f.modo };
  return { valor: 0, rotulo: '', progresso: null, modo: f.modo };
}

/* ⚠ `nao_liquidada` deixou de imprimir '—'. A view SABE que nao houve liquidacao:
   isso e' fato, e '—' e' reservado a dado ausente/desconhecido. Trocar os dois
   faz o operador ler "nao sei" onde a resposta existe.

   ⚠ A CHAVE ERA `nao_iniciada` E NUNCA DISPARAVA. `nao_iniciada` e' o valor
   INTERNO de _oc_estado_liquidacao; a view o renomeia antes de publicar
   (`WHEN 'nao_iniciada' THEN 'nao_liquidada'`, 20260722120000). Com a chave
   errada aqui, o rotulo com til ficava inerte e a celula caia no fallback,
   imprimindo "Nao liquidada" sem acento; o tom vinha do `?? TOM_NEUTRO`, certo
   por acidente. Vocabulario publicado desta view, medido no banco:
   nao_liquidada | parcial | quitada | excedente | base_indefinida.
   `em_aberto` e `sem_base` ficam como entradas inertes de outra fonte. */
/* PR-OC-VOCABULARIO-PAGAMENTO-01 — o produtor diz PAGA, nao "liquidada".
   ⚠ AS CHAVES NAO MUDAM: sao o vocabulario da view (`estado_liquidacao`), usado
   tambem como `value` do filtro e no mapa de gravidade abaixo. So o texto muda.
   ⚠ Muda JUNTO com `ESTADO_LABEL` de AbaLiquidacaoOC: e' o mesmo estado da mesma
   fonte, e chamar de "paga" num lugar e "quitada" no outro seria pior que o jargao. */
/* ⚠ ENCURTADO PARA A PILULA DE 44px, SEM TROCAR CHAVE — OC-LISTA-COMPACTA-01. As chaves sao
   o vocabulario publicado da view e tambem o `value` do filtro; mexer nelas repetiria o
   defeito do `nao_iniciada` documentado logo acima. */
const LIQ_LABEL: Record<string, string> = {
  quitada: 'Paga', parcial: 'Parcial', excedente: 'Excedente',
  nao_liquidada: 'N/ paga', base_indefinida: 'S/ base', sem_base: 'S/ base', em_aberto: 'Aberto',
};
function liqLabel(estado: string | null | undefined): string {
  if (!estado) return '—';
  /* Estado novo da view: o nome dele (a pilula corta com o inteiro no `title`). */
  return LIQ_LABEL[estado] ?? (estado.charAt(0).toUpperCase() + estado.slice(1).replace(/_/g, ' '));
}

/* ORDEM DOS EIXOS POR GRAVIDADE, nunca alfabetica: alfabetica poria "Liquidada"
   antes de "Nao liquidada" e faria o operador ler a lista ao contrario do risco.
   Crescente = do menos resolvido ao mais resolvido. Mapa EXPLICITO de posicao —
   nada inferido do nome do estado.

   AS CHAVES SAO O VOCABULARIO PUBLICADO, conferido no banco, nao o interno:
   - comercial: CHECK da tabela — programada | fechada | cancelada;
   - liquidacao: a view publica nao_liquidada | parcial | quitada | excedente |
     base_indefinida. `nao_iniciada` e `em_aberto` NAO sao publicados por ela
     (`nao_iniciada` e' o valor interno, renomeado na view) e por isso ficam fora;
   - recebimento: a chave e' o rotulo do ROLLUP (recStatus), nao o estado por lote
     da view — a view so tem nao_iniciado|completo, e quem a Central mostra e o
     rollup. Os QUATRO rotulos que ele emite estao mapeados; 'Encerrado' saiu
     porque encerramento deixou de ser estado de chegada e virou o cadeado, que
     NAO entra na ordenacao — e' outro eixo.

   DIVERGENCIA ANTES DO QUE JA FECHOU, nos dois eixos: `excedente` vem antes de
   `quitada` e `Diferenca` antes de `Concluido`. Quem diverge precisa ser visto;
   quem fechou pode esperar. `base_indefinida` fica logo depois de nao_liquidada:
   a base do calculo e' desconhecida, entao nao ha o que dar por resolvido. */
const ORD_COMERCIAL: Record<string, number> = { programada: 1, fechada: 2, cancelada: 3 };
const ORD_RECEBIMENTO: Record<string, number> = {
  'Não iniciado': 1, Parcial: 2, 'Com diferença': 3, Concluído: 4,
};
const ORD_LIQUIDACAO: Record<string, number> = {
  nao_liquidada: 1, base_indefinida: 2, parcial: 3, excedente: 4, quitada: 5,
};
// Rede de seguranca, nao rotina: hoje os tres mapas cobrem todo o vocabulario.
//   Vale para estado NOVO que a fonte passe a emitir sem passar por aqui.
const FIM_DA_ESCALA = 99;

/* Estado AUSENTE (null/vazio) → null, que a comparacao joga para o fim nas duas
   direcoes. Estado CONHECIDO fora do mapa → fim da escala, mas ainda ordenavel:
   ausencia e desconhecimento sao coisas diferentes e nao se confundem aqui. */
function posicao(mapa: Record<string, number>, estado: string | null | undefined): number | null {
  if (estado == null || estado === '') return null;
  return mapa[estado] ?? FIM_DA_ESCALA;
}

type ColunaOrd =
  | 'oc' | 'data' | 'tipo' | 'contraparte' | 'fazenda' | 'animais' | 'kgmedio'
  | 'valor' | 'comercial' | 'recebimento' | 'financeiro' | 'liquidacao';
interface Ordenacao { col: ColunaOrd; dir: 'asc' | 'desc'; }


const TEXTO = { ler: (b: string) => b, escrever: (v: string) => v };
const BOOL = { ler: (b: string) => b === '1', escrever: (v: boolean) => (v ? '1' : '0') };
const NUM = { ler: (b: string) => Number(b) || 1, escrever: (v: number) => String(v) };
/** A ordenação cabe num par "coluna:direção" — legível na barra de endereço. */
const ORD = {
  ler: (b: string): Ordenacao | null => {
    const [col, dir] = b.split(':');
    return col && (dir === 'asc' || dir === 'desc') ? { col: col as ColunaOrd, dir } : null;
  },
  escrever: (v: Ordenacao | null) => (v ? `${v.col}:${v.dir}` : ''),
};

/* Cabecalho ordenavel. O `th` INTEIRO e' a area de clique (o onClick no th pega
   tambem o padding, o que um button interno nao pegaria). A seta so aparece na
   coluna ativa; sobre o azul opaco ela herda text-primary-foreground, e o realce
   de hover e' o mesmo `primary-foreground/10` que o resto do /v2 usa sobre azul.
   AÇÕES nao usa este componente: nao ordena, nao tem cursor nem seta. */
function ThOrd({ col, rotulo, ord, onOrdenar, direita, grupo }: {
  col: ColunaOrd; rotulo: string; ord: Ordenacao | null;
  onOrdenar: (col: ColunaOrd) => void; direita?: boolean; grupo?: boolean;
}) {
  const dirAtiva = ord && ord.col === col ? ord.dir : null;
  return (
    <TableHead
      className={`${TH}${direita ? ' text-right' : ''}${grupo ? ` ${DIV_GRUPO}` : ''} cursor-pointer select-none hover:bg-primary-foreground/10`}
      onClick={() => onOrdenar(col)}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOrdenar(col); } }}
      tabIndex={0}
      aria-sort={dirAtiva === 'asc' ? 'ascending' : dirAtiva === 'desc' ? 'descending' : 'none'}
    >
      <span className="inline-flex items-center gap-0.5 leading-none align-middle">
        {rotulo}
        {dirAtiva === 'asc' && <ArrowUp className="h-2.5 w-2.5" />}
        {dirAtiva === 'desc' && <ArrowDown className="h-2.5 w-2.5" />}
      </span>
    </TableHead>
  );
}

function BadgeComercial({ status, rascunho, docs }: { status: string; rascunho: boolean; docs: string | null }) {
  // Mesmos tokens da Liquidação, para os dois eixos se lerem juntos sem traduzir paleta.
  const cor =
    status === 'fechada' ? TOM_SUCESSO
    : status === 'cancelada' ? TOM_NEUTRO
    : 'bg-secondary text-secondary-foreground';
  /* OC-LISTA-FINANC-CC-01c — por extenso, na pilula de 52px. */
  const label = status === 'fechada' ? 'Fechada' : status === 'cancelada' ? 'Cancelada' : 'Programada';
  /* ⚠ DUAS PILULAS, E O ESPACO DA SEGUNDA E' RESERVADO SEMPRE — OC-LISTA-COMPACTA-01. Rascunho
     e' EIXO SEPARADO do estado comercial (uma OC programada pode ser rascunho), entao colapsar
     os dois numa pilula so' apagaria um dos dois. A grade fixa 44+34 faz a celula ter a mesma
     largura com e sem rascunho: nada pula ao ordenar ou filtrar. */
  return (
    /* OC-LISTA-FINANC-CC-01c — o clipe COLADO na pilula (gap 4), o lugar dele reservado sempre; o "Rasc." depois, no lugar dele. */
    <span className="grid grid-cols-[52px_10px_26px] items-center gap-1 whitespace-nowrap" data-testid="comercial">
      <span className={`${PILULA_LONGA} ${cor}`} title={status}>{label}</span>
      {/* OC-LISTA-FINANC-CC-01 — o clipe dos documentos da OPERACAO */}
      <Clipe titulo={docs} testid="clipe-operacao" />
      {rascunho
        ? <span className={`${PILULA_RASC} ${TOM_ATENCAO}`} title="Rascunho">Rasc.</span>
        : <span />}
    </span>
  );
}

interface CentralOperacoesComerciaisProps {
  /** FIN-MODAL-FECHO-01 item 2 — ao receber ?oc_id=, a Central localiza a operação do tenant e a abre. */
  initialOcId?: string;
  /** PR-OC-NAV-01 — abertura SPA soberana (sem reload) via parent (V2Index → Lançamentos/CompraModalShell). */
  /* ⚠ O TIPO VAI JUNTO — PR-OC-VENDA-REABRIR-01. Sem ele, quem recebe so' sabia abrir
     compra, e a Central mandava toda linha para o modal de compra. Opcional no consumidor:
     quem nao passa continua caindo no default 'compra'. */
  /* ⚠ `tipo` OBRIGATORIO no contrato — PR-OC-VENDA-REABRIR-01D. Opcional, ele deixava
     passar quem recebesse `(ocId, aba)` na mesma forma: dois `string?` em sequencia sao
     estruturalmente compativeis e o TSC nao reclamava. Exigi-lo faz o desencontro virar
     erro de compilacao. */
  onAbrirOperacao?: (ocId: string, tipo: string) => void;
}

/** ACESSOS-OC-02 (M8) — "Excluir definitivamente" e' so' do administrador do AGROinBLUE; para os demais o item fica apagado com
 *  este motivo (gesto fica apagado com motivo, nunca some). */
export const MOTIVO_EXCLUIR_SO_ADMIN = 'só o administrador exclui definitivamente';

/* OC-LISTA-LAYOUT-01 — a barra de filtros: DUAS linhas fixas, todo controle a 24px e 11px. O `SelectTrigger` da casa nasce com
   h-8 e py-1.5: aqui vai h-6 com py-0 NO USO (o componente nao muda), senao o texto de 11px ficaria espremido em 12px uteis. */
const CTL = 'h-6 py-0 text-[11px]';

export function CentralOperacoesComerciais({ initialOcId, onAbrirOperacao }: CentralOperacoesComerciaisProps = {}) {
  const { clienteAtual } = useCliente();
  /* ACESSOS-OC-03a — excluir definitivamente e' CAPACIDADE do dono (`acessoOperacao.ts`), nao `if` de perfil.
     OC-LISTA-LAYOUT-01: criar OC SAIU desta lista — gestor e financeiro criam por "Lançar movimentação" (os tres cards). */
  const acessoOC = useAcessoOperacao();
  const clienteId = clienteAtual?.id ?? '';
  /* OC-FAZENDA-GLOBAL-01 — A CENTRAL SEGUE O SELETOR LATERAL, como o Lancar movimentacao e a
     Lista (`useLancamentos`): fazenda escolhida -> so' as OCs dela; Global -> todas. O filtro
     proprio `f_fazenda` saiu — eram duas perguntas de fazenda na mesma tela, e a do seletor ja'
     valia para as outras.
     ⚠ NO NAVEGADOR, sobre a carga por cliente: trocar de fazenda e' instantaneo e nao faz
     consulta nova. `fazendaAtual` ainda nulo (contexto carregando) conta como Global. */
  const { fazendaAtual, isGlobal, fazendas: fazendasDoCliente } = useFazenda();
  const fazendaSel: string | null = !isGlobal && fazendaAtual?.id ? fazendaAtual.id : null;
  const rpc = useOperacaoComercial();

  const [rows, setRows] = useState<OpRow[]>([]);
  const [fazendas, setFazendas] = useState<Record<string, FazendaRef>>({});
  const [contrapartes, setContrapartes] = useState<Record<string, string>>({});
  /* FORN-BUSCA-UNICA-01 — o filtro "Contraparte…" é a busca única (razão social, fantasia, CNPJ/CPF, apelidos) */
  const [contrapartesBusca, setContrapartesBusca] = useState<FornecedorBuscavel[]>([]);
  const [finMap, setFinMap] = useState<Record<string, FinRow>>({});
  /* A view do modelo titulo, crua; quem le' e' o `liqMap` efetivo (abaixo), que troca a linha em conta corrente pelo dono. */
  const [liqView, setLiqView] = useState<Record<string, LiqRow>>({});
  /* OC-LISTA-FINANC-CC-01 — o lote do conta corrente (envelope do dono + contagens do clipe) e o kg pelos lotes. */
  const [ccMap, setCcMap] = useState<Record<string, ResumoListaOC>>({});
  const [kgMap, setKgMap] = useState<Record<string, number>>({});
  const [catMap, setCatMap] = useState<Record<string, CategoriaDaOC>>({});
  const [recMap, setRecMap] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(false);

  const [busca, setBusca] = useFiltroUrl('f_busca', '', TEXTO.ler, TEXTO.escrever);
  const [fTipo, setFTipo] = useFiltroUrl('f_tipo', '__all__', TEXTO.ler, TEXTO.escrever);
  const [fComercial, setFComercial] = useFiltroUrl('f_comercial', '__all__', TEXTO.ler, TEXTO.escrever);
  /* ⚠ LINK ANTIGO COM `f_fazenda`: o parametro e' IGNORADO e sai da URL na montagem, para nao
     parecer que filtra. NAO vira troca do seletor lateral — a fazenda do seletor vale para as
     outras telas, e mudá-la calada por causa de um link seria o operador perder o contexto. */
  const [searchParamsUrl, setSearchParamsUrl] = useSearchParams();
  useEffect(() => {
    if (!searchParamsUrl.has('f_fazenda')) return;
    const p = new URLSearchParams(searchParamsUrl);
    p.delete('f_fazenda');
    setSearchParamsUrl(p, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- so' na montagem
  }, []);
  /* ⚠ O FILTRO PROMETIA MAIS DO QUE ENTREGAVA. Rotulado "Situação", filtrava so
     `status_comercial` enquanto a tabela mostra QUATRO eixos: quem escolhia
     "Programada" achava que filtrava a operacao e filtrava um eixo so. Agora o
     rotulo diz o eixo, e a Liquidacao ganhou o seu.
     Recebimento ganhou o seu em PR-OC-CENTRAL-UX-03, sobre o MESMO rollup que
     pinta a coluna (recStatus), nunca sobre uma segunda leitura da view.
     Financeiro segue SEM filtro — pendencia registrada. */
  const [fLiquidacao, setFLiquidacao] = useFiltroUrl('f_liq', '__all__', TEXTO.ler, TEXTO.escrever);
  const [fRecebimento, setFRecebimento] = useFiltroUrl('f_receb', '__all__', TEXTO.ler, TEXTO.escrever);
  /* OC-LISTA-LAYOUT-01 — o filtro de FAZENDA, em memoria, so' em Global (com a lateral numa fazenda quem recorta e' ela).
     ESTADO LOCAL, fora da URL (decisao do Gabriel, 14/10): o `f_fazenda` antigo continua sendo apagado na montagem. */
  const [fFazenda, setFFazenda] = useState('__all__');
  const [dtIni, setDtIni] = useFiltroUrl('f_ini', '', TEXTO.ler, TEXTO.escrever);   // '' = sem limite naquela ponta
  const [dtFim, setDtFim] = useFiltroUrl('f_fim', '', TEXTO.ler, TEXTO.escrever);
  const [mostrarRascunhos, setMostrarRascunhos] = useFiltroUrl('f_rasc', false, BOOL.ler, BOOL.escrever);
  /* null = ordem PADRAO (a que veio do banco, data_operacao desc) e TERCEIRO
     estado do ciclo asc -> desc -> padrao. Uma coluna ativa por vez. */
  const [ord, setOrd] = useFiltroUrl<Ordenacao | null>('f_ord', null, ORD.ler, ORD.escrever);
  const [resumoAberto, setResumoAberto] = useState(false);
  /* IMPORTAR-ABATE-01: os PDFs do frigorífico viram a OC de abate (prévia do banco antes de criar) */
  const [importarAberto, setImportarAberto] = useState(false);

  /* O que o cabeçalho do resumo escreve — os mesmos filtros da barra, em palavras. Sem
     filtro de fazenda a resposta é "todas as fazendas", nunca em branco. */
  const filtrosDoResumo: FiltrosResumo = useMemo(() => {
    const chips: string[] = [];
    if (busca.trim()) chips.push(`busca: ${busca.trim()}`);
    if (fComercial !== '__all__') chips.push(`comercial: ${fComercial}`);
    if (fLiquidacao !== '__all__') chips.push(`pagamento: ${fLiquidacao === FILTRO_DESPESAS_PENDENTES ? 'despesas pendentes' : fLiquidacao}`);
    if (fRecebimento !== '__all__') chips.push(`recebimento: ${fRecebimento}`);
    if (mostrarRascunhos) chips.push('inclui rascunhos');
    const br = (iso: string) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '');
    const nomeFaz = fazendaSel ? (fazendaAtual?.nome ?? '—')
      : fFazenda !== '__all__' ? (fazendas[fFazenda]?.nome ?? '—') : 'todas as fazendas';
    return {
      produtor: clienteAtual?.nome ?? '—',
      fazenda: nomeFaz,
      periodoIni: br(dtIni),
      periodoFim: br(dtFim),
      tipo: fTipo === '__all__' ? 'todas as operações' : (TIPO_LABEL[fTipo] ?? fTipo),
      chips,
    };
  }, [busca, fComercial, fLiquidacao, fRecebimento, mostrarRascunhos, fazendaSel, fazendaAtual?.nome, fFazenda, fazendas, dtIni, dtFim, fTipo, clienteAtual]);
  const [page, setPage] = useFiltroUrl('f_pag', 1, NUM.ler, NUM.escrever);
  /* OC-LISTA-LAYOUT-01 — o Período do filtro (o par de datas de sempre: '' = sem limite naquela ponta) e a contagem/limpeza da caixa */
  const periodoDoFiltro = dtIni || dtFim ? { de: dtIni || dtFim, ate: dtFim || dtIni } : null;
  const ativosDoFiltro = [dtIni || dtFim, busca.trim(), fTipo !== '__all__', !fazendaSel && fFazenda !== '__all__', fRecebimento !== '__all__',
    fComercial !== '__all__', fLiquidacao !== '__all__'].filter(Boolean).length;
  const limparFiltros = () => {
    setDtIni(''); setDtFim(''); setBusca(''); setFTipo('__all__'); setFFazenda('__all__');
    setFRecebimento('__all__'); setFComercial('__all__'); setFLiquidacao('__all__');
  };

  // Ação de escrita (menu): cancelar/reabrir com motivo obrigatório e saving anti-duplo-clique.
  /* PR-OC-EDICAO-POS-FECHAMENTO-02 — so 'cancelar'. "Reabrir recebimento" saiu daqui:
     ele JA EXISTIA dentro da aba Recebimento (AbaRecebimentoLotes:315), com o mesmo
     dialogo de motivo e a mesma RPC `oc_reabrir_entrega`. Eram duas copias da mesma
     acao; ficou a que mora ao lado do que ela reabre. */
  const [acao, setAcao] = useState<{ tipo: 'cancelar'; op: OpRow } | null>(null);
  const [motivo, setMotivo] = useState('');
  const [saving, setSaving] = useState(false);
  /* EXCLUSAO DEFINITIVA — estado PROPRIO, nao mais um `tipo` em `acao`. Aquele dialogo
     e' de uma etapa; este exige DUAS, no mesmo padrao do estorno em tres niveis: a
     primeira mostra o que sera removido, a segunda pede o motivo. Acao irreversivel
     nao pode compartilhar caminho com acao desfazivel. */
  const [excluirAlvo, setExcluirAlvo] = useState<OpRow | null>(null);
  const [excluirEtapa, setExcluirEtapa] = useState<1 | 2>(1);
  const [excluirMotivo, setExcluirMotivo] = useState('');
  const [excluindo, setExcluindo] = useState(false);

  // ZERO N+1, BOUNDED pelo conjunto carregado: FASE 1 = lista de operações; FASE 2 = auxiliares em lote,
  //   filtradas pelos IDs da lista (nunca por cliente inteiro; nunca .in([]); nunca consulta no render/map).
  //   Requests FIXOS: 1 (lista) + até 5 (auxiliares) — independentes do nº de linhas.
  /* OC-ABRIR-LENTO-01 — a leitura que termina DEPOIS de a lista sair da tela (ou de outra leitura comecar) nao escreve nada
     nem avisa: o toast do resumo chegou a aparecer em Cadastros › Fornecedores, uma tela que nao mostra resumo nenhum. */
  const leituraRef = useRef(0);
  const carregar = useCallback(async () => {
    const minha = ++leituraRef.current;
    const valendo = () => leituraRef.current === minha;
    if (!clienteId) { setRows([]); setFazendas({}); setContrapartes({}); setFinMap({}); setLiqView({}); setRecMap({}); setCcMap({}); setKgMap({}); return; }
    setLoading(true);
    try {
      // FASE 1 — lista de operações (bounded por cliente + limit).
      const ops = await sb.from('zoo_operacoes_comerciais')
        .select('id, numero, versao, data_operacao, tipo_operacao, contraparte_id, fazenda_id, status_comercial, rascunho, entrega_encerrada, qtd_negociada, peso_total_negociado_kg, valor_acordado, valor_total, modelo_financeiro')
        .eq('cliente_id', clienteId).order('data_operacao', { ascending: false }).limit(1000);
      if (ops?.error) throw new Error(ops.error.message);
      if (!valendo()) return;
      const operacoes = (ops.data as OpRow[] | null) ?? [];
      setRows(operacoes);

      const operacaoIds = operacoes.map(op => op.id);
      if (operacaoIds.length === 0) {
        setFazendas({}); setContrapartes({}); setFinMap({}); setLiqView({}); setRecMap({}); setCcMap({}); setKgMap({});
        return;   // sem operações → mapas vazios, sem chamar as views com .in([])
      }
      const fazendaIds = Array.from(new Set(operacoes.map(o => o.fazenda_id).filter((v): v is string => !!v)));
      const contraparteIds = Array.from(new Set(operacoes.map(o => o.contraparte_id).filter((v): v is string => !!v)));

      // FASE 2 — auxiliares em lote, filtradas pelo CONJUNTO FECHADO de IDs da lista carregada.
      const [faz, forn, fin, liq, rec, lotesKg, lote] = await Promise.all([
        fazendaIds.length ? sb.from('fazendas').select('id, nome, codigo').in('id', fazendaIds) : Promise.resolve({ data: [] }),
        contraparteIds.length ? sb.from('financeiro_fornecedores').select('id, nome, nome_fantasia, cpf_cnpj, ativo, aliases_norm, fundido_em_id').in('id', contraparteIds) : Promise.resolve({ data: [] }),
        sb.from('vw_oc_operacao_compromissos_resumo')
          .select('operacao_id, modo, n_compromissos, obrigacao_total, total_programado, total_materializado, total_liquidado, tem_compromissos, tem_partes_legadas, entrada_obrigacao, saida_obrigacao, entrada_liquidado, saida_liquidado, entrada_materializado, saida_materializado, entrada_programado, saida_programado')
          .eq('cliente_id', clienteId).in('operacao_id', operacaoIds),
        sb.from('vw_oc_operacao_liquidacao').select('operacao_id, estado_liquidacao, base, total_liquidado_valido, despesas_pendentes').eq('cliente_id', clienteId).in('operacao_id', operacaoIds),
        sb.from('vw_oc_lotes_recebimento').select('operacao_id, estado_recebimento').eq('cliente_id', clienteId).in('operacao_id', operacaoIds),
        sb.from('zoo_operacao_lotes').select('operacao_id, qtd_negociada, peso_medio_negociado_kg, criterio_valor, valor_informado, categoria_negociada').in('operacao_id', operacaoIds),
        sb.rpc('oc_conta_corrente_lote', { p_cliente_id: clienteId, p_operacao_ids: operacaoIds }),
      ]);
      if (!valendo()) return;

      const fmap: Record<string, FazendaRef> = {};
      ((faz?.data as { id: string; nome: string; codigo: string | null }[] | null) ?? [])
        .forEach(f => { fmap[f.id] = { nome: f.nome, codigo: f.codigo }; });
      setFazendas(fmap);
      const cmap: Record<string, string> = {};
      const lidasContrapartes: FornecedorBuscavel[] = (forn?.data as FornecedorBuscavel[] | null) ?? [];
      lidasContrapartes.forEach(c => { cmap[c.id] = c.nome; });
      setContrapartes(cmap);
      setContrapartesBusca(lidasContrapartes);
      const finmap: Record<string, FinRow> = {};
      ((fin?.data as FinRow[] | null) ?? []).forEach(x => { finmap[x.operacao_id] = x; });
      setFinMap(finmap);
      const liqmap: Record<string, LiqRow> = {};
      ((liq?.data as LiqRow[] | null) ?? []).forEach(x => { liqmap[x.operacao_id] = x; });
      setLiqView(liqmap);
      const recmap: Record<string, string[]> = {};
      ((rec?.data as RecLoteRow[] | null) ?? []).forEach(x => {
        if (!recmap[x.operacao_id]) recmap[x.operacao_id] = [];
        recmap[x.operacao_id].push(x.estado_recebimento);
      });
      setRecMap(recmap);
      /* O kg pelos LOTES, pelo dono dos totais (`totaisDosLotes`): `peso_total_negociado_kg` da OC so' o lote unico gravava.
         OC-LISTA-FINANC-CC-01c — a coluna mostra o PESO MEDIO (kg total ÷ cab), pelo dono da media (`pesoMedioPorCabeca`). */
      const porOp: Record<string, LoteKgRow[]> = {};
      ((lotesKg?.data as LoteKgRow[] | null) ?? []).forEach(l => { (porOp[l.operacao_id] ??= []).push(l); });
      const kgmap: Record<string, number> = {};
      Object.entries(porOp).forEach(([id, ls]) => {
        kgmap[id] = pesoMedioPorCabeca(totaisDosLotes(ls.map(l => ({
          quantidade: String(l.qtd_negociada ?? ''), pesoMedioKg: String(l.peso_medio_negociado_kg ?? ''),
          valorInformado: String(l.valor_informado ?? ''), criterioValor: l.criterio_valor,
        })))) ?? 0;
      });
      setKgMap(kgmap);
      /* OC-LISTA-LAYOUT-01 — a CATEGORIA pelos mesmos lotes (`categoriaDaOC`: "Vacas" · "Bois + Vacas" · "misto (N)"; sem lote "—") */
      const catmap: Record<string, CategoriaDaOC> = {};
      Object.entries(porOp).forEach(([id, ls]) => { catmap[id] = categoriaDaOC(ls); });
      setCatMap(catmap);
      /* Falha do lote nao derruba a lista: as linhas caem no modelo titulo, como antes. O erro do banco nunca vai cru a' tela
         (OC-ABRIR-LENTO-01: "canceling statement due to statement timeout"): a frase pronta, e o texto do banco no console. */
      if (lote?.error) {
        console.error('oc_conta_corrente_lote', lote.error);
        toast.error(FRASE_RESUMO_CC_INDISPONIVEL);
      }
      setCcMap(lote?.error ? {} : lerLoteContaCorrente(lote?.data));
    } catch (e) {
      if (valendo()) toast.error(e instanceof Error ? e.message : 'Falha ao carregar operações.');
    } finally {
      if (valendo()) setLoading(false);
    }
  }, [clienteId]);

  useEffect(() => { carregar(); return () => { leituraRef.current += 1; }; }, [carregar]);

  /* OC-LISTA-FINANC-CC-01 — o PAGTO EFETIVO: a linha em conta corrente le' o dono (`pagtoDaLinhaCC`, no vocabulario da view),
     a do modelo titulo segue na view. Celula, filtro "Pagamento", opcoes e ordenacao leem ESTE mapa — uma fonte so' por linha. */
  const liqMap = useMemo(() => {
    const m: Record<string, LiqRow> = { ...liqView };
    rows.forEach(r => {
      const res = r.modelo_financeiro === 'conta_corrente' ? ccMap[r.id] : undefined;
      const cc = res?.cc;
      const lado = ladoDaOC(r.tipo_operacao);
      if (!res || !cc || !lado) return;
      /* 01b — em conta corrente a despesa pendente e' a do DONO (status em aberto); a view devolve nulo para essas OCs. */
      const p = pagtoDaLinhaCC(cc, lado, totalDespesasEmAbertoCC(res));
      m[r.id] = { operacao_id: r.id, estado_liquidacao: p.estado_liquidacao, base: p.base ?? null,
        total_liquidado_valido: p.total_liquidado_valido ?? null, despesas_pendentes: p.despesas_pendentes ?? null };
    });
    return m;
  }, [rows, ccMap, liqView]);
  /* O Financeiro da linha em conta corrente (o saldo do dono e a pilula da situacao); nulo = a linha segue no modelo titulo. */
  const finCC = (r: OpRow) => {
    const cc = r.modelo_financeiro === 'conta_corrente' ? ccMap[r.id]?.cc : null;
    const lado = ladoDaOC(r.tipo_operacao);
    return cc && lado ? financeiroDaLinhaCC(cc, lado) : null;
  };

  /* Opcoes derivadas do que FOI CARREGADO: lista
     fixa criaria opcao morta (estado que a base nao tem) e esconderia estado novo. */
  const liquidacaoOptions = useMemo(
    () => Array.from(new Set(Object.values(liqMap).map(l => l.estado_liquidacao).filter((v): v is string => !!v))).sort(),
    [liqMap],
  );
  /* Recebimento nao tem coluna crua para derivar: o valor exibido e' o ROLLUP
     (recStatus). Entao as opcoes saem do mesmo rollup, linha a linha — assim opcao
     e coluna nunca discordam, e foi por isso que 'Encerrado' sumiu das opcoes
     sozinho quando recStatus parou de emiti-lo. */
  const recebimentoOptions = useMemo(
    () => Array.from(new Set(rows.map(r => recStatus(recMap[r.id])).filter((v): v is string => !!v))).sort(),
    [rows, recMap],
  );

  const contrapartesQueCasam = useMemo(
    () => new Set(buscarFornecedores(contrapartesBusca, busca, 'todos').map((f) => f.id)),
    [contrapartesBusca, busca]);
  const filtradas = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return rows.filter(r => {
      if (!mostrarRascunhos && r.rascunho) return false;
      // Canceladas ocultas da visão ativa padrão, salvo quando o filtro Situação pede 'cancelada'.
      if (r.status_comercial === 'cancelada' && fComercial !== 'cancelada') return false;
      if (fTipo !== '__all__' && r.tipo_operacao !== fTipo) return false;
      if (fComercial !== '__all__' && r.status_comercial !== fComercial) return false;
      /* ⚠ OC SEM FAZENDA (`fazenda_id` nulo): aparece em Global e some com uma fazenda
         escolhida — o criterio da Lista. 0 casos em 25/09/2026, e o schema os permite. */
      if (fazendaSel && r.fazenda_id !== fazendaSel) return false;
      if (!fazendaSel && fFazenda !== '__all__' && r.fazenda_id !== fFazenda) return false;
      if (!passaFiltroPagamento(fLiquidacao, liqMap[r.id])) return false;
      if (fRecebimento !== '__all__' && (recStatus(recMap[r.id]) ?? '') !== fRecebimento) return false;
      /* data_operacao e' 'yyyy-MM-dd' e o DatePicker devolve o mesmo formato:
         comparacao de string ja e' cronologica, sem Date nem fuso no meio.
         INCLUSIVO nas duas pontas. */
      if (dtIni && r.data_operacao < dtIni) return false;
      if (dtFim && r.data_operacao > dtFim) return false;
      if (q) {
        if (!r.contraparte_id || !contrapartesQueCasam.has(r.contraparte_id)) return false;
      }
      return true;
    });
  }, [rows, busca, fTipo, fComercial, fazendaSel, fFazenda, fLiquidacao, fRecebimento, dtIni, dtFim, mostrarRascunhos, contrapartesQueCasam, liqMap, recMap]);
  /* As opcoes do filtro de fazenda: as fazendas das OCs lidas (o mapa que a tela ja' carrega), por nome. */
  const fazendaOptions = useMemo(
    () => Object.entries(fazendas).map(([id, f]) => ({ id, nome: f.nome })).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
    [fazendas],
  );

  const nomeContraparte = (r: OpRow) => (r.contraparte_id ? contrapartes[r.contraparte_id] ?? '—' : '—');
  const fazendaRef = (r: OpRow): FazendaRef | null => (r.fazenda_id ? fazendas[r.fazenda_id] ?? null : null);
  const nomeFazenda = (r: OpRow) => fazendaRef(r)?.nome ?? '—';
  const siglaFazenda = (r: OpRow) => { const f = fazendaRef(r); return f ? (f.codigo ?? f.nome) : '—'; };

  const alternarOrd = (col: ColunaOrd) => setOrd(atual =>
    atual?.col !== col ? { col, dir: 'asc' }
    : atual.dir === 'asc' ? { col, dir: 'desc' }
    : null);

  /* ORDENA `filtradas` INTEIRA, ANTES da paginacao. Ordenar so a pagina visivel
     mostraria "o maior valor" que e' apenas o maior daquelas 25 linhas — mentira.
     Nada aqui toca o fetch: a leitura em lote continua identica, isto e' memoria.
     Copia antes de `sort` (filtradas e' resultado de memo, nao se mutila).
     `sort` estavel: empate mantem a ordem padrao que veio do banco.
     A CHAVE E' SEMPRE O QUE A CELULA MOSTRA — nome da contraparte e nao o uuid,
     codigo da fazenda e nao o id, valor do financeiro e nao o rotulo. */
  const ordenadas = useMemo(() => {
    if (!ord) return filtradas;
    const chave = (r: OpRow): string | number | null => {
      switch (ord.col) {
        case 'oc': return r.numero ?? 0;
        // Cronologica de verdade: 'yyyy-MM-dd' vira 20260731 (numero), sem Date e
        //   sem fuso no meio. Data vazia/invalida e' ausencia.
        case 'data': {
          const n = Number((r.data_operacao ?? '').replace(/-/g, ''));
          return Number.isFinite(n) && n > 0 ? n : null;
        }
        case 'tipo': return TIPO_LABEL[r.tipo_operacao] ?? r.tipo_operacao ?? null;
        case 'contraparte': return (r.contraparte_id ? contrapartes[r.contraparte_id] : null) ?? null;
        case 'fazenda': { const f = fazendaRef(r); return f ? (f.codigo ?? f.nome) : null; }
        case 'animais': return r.qtd_negociada ?? null;
        /* OC-LISTA-CAB-KG-COLUNAS-01 — o peso medio dos lotes (o mesmo mapa da celula); sem lote = ausencia. */
        case 'kgmedio': { const k = kgMap[r.id]; return k && k > 0 ? k : null; }
        case 'valor': return r.valor_acordado ?? r.valor_total ?? null;
        case 'comercial': return posicao(ORD_COMERCIAL, r.status_comercial);
        case 'recebimento': return posicao(ORD_RECEBIMENTO, recStatus(recMap[r.id]));
        /* Mesmo criterio da celula: ela imprime quando HA NIVEL (`rotulo` preenchido);
           fora disso mostra '—', e '—' ordena como ausencia.
           ⚠ O TESTE DEIXOU DE SER `valor > 0` — B-10 item 5c. Com o liquido, zero e'
           negativo sao RESPOSTAS (entradas e saidas se anulando; compra consumindo caixa),
           e o antigo `> 0` as trataria como ausencia. Quem diz se ha figura financeira e'
           o nivel, nao o sinal do numero. */
        case 'financeiro': {
          const c = finCC(r);
          if (c) return c.valor;
          const f = finResumo(finMap[r.id]); return f && f.rotulo ? f.valor : null;
        }
        case 'liquidacao': return posicao(ORD_LIQUIDACAO, liqMap[r.id]?.estado_liquidacao);
      }
    };
    const dir = ord.dir === 'asc' ? 1 : -1;
    return [...filtradas].sort((a, b) => {
      const ka = chave(a), kb = chave(b);
      /* AUSENCIA POR ULTIMO NAS DUAS DIRECOES. Nulo nao e' menor nem maior — e'
         ausencia, e ausencia fica por ultimo em qualquer leitura. E' por isso que
         estes tres retornos ficam FORA da multiplicacao por `dir`. */
      if (ka === null && kb === null) return 0;
      if (ka === null) return 1;
      if (kb === null) return -1;
      const base = typeof ka === 'number' && typeof kb === 'number'
        ? ka - kb
        : String(ka).localeCompare(String(kb), 'pt-BR');
      return base * dir;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `finCC` le' `ccMap`, que esta' na lista
  }, [filtradas, ord, contrapartes, fazendas, finMap, liqMap, recMap, ccMap, kgMap]);

  const totalPages = Math.max(1, Math.ceil(ordenadas.length / PAGE_SIZE));
  const pageSafe = Math.min(page, totalPages);
  const pageRows = ordenadas.slice((pageSafe - 1) * PAGE_SIZE, pageSafe * PAGE_SIZE);
  // Reordenar volta para a pagina 1 pelo mesmo motivo que filtrar volta: pagina 3
  //   de uma lista reordenada e' um recorte sem sentido.
  /* ⚠ NÃO NA PRIMEIRA MONTAGEM — adendo do PR-OC-LISTA-01. Todo `useEffect` roda depois do
     primeiro render, e enquanto a página era `useState` isso era inofensivo: ela já valia 1.
     Com a página na URL, voltar do modal em `f_pag=2` faria este efeito reescrever 1 e apagar
     justamente o que se foi preservar. O filtro que MUDA continua zerando a página; a
     montagem não é mudança. */
  const primeiraMontagem = useRef(true);
  useEffect(() => {
    if (primeiraMontagem.current) { primeiraMontagem.current = false; return; }
    setPage(1);
    /* ⚠ `setPage` FICA FORA DAS DEPS DE PROPÓSITO. Ele deriva de `setSearchParams`, cuja
       identidade muda a cada navegação do react-router; listado aqui, o efeito passaria a
       rodar a cada mudança de URL — inclusive na que o próprio `setPage` provoca — e
       zeraria a página que este PR existe para preservar. */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busca, fTipo, fComercial, fazendaSel, fFazenda, fLiquidacao, fRecebimento, dtIni, dtFim, mostrarRascunhos, ord]);

  /* Abertura soberana por tipo. Compra e VENDA vao para o parent, cada uma para o seu
     modal; abate segue indisponivel na Central, como antes.
     ⚠ O TIPO E' PASSADO ADIANTE, e nao inferido la' fora: quem sabe o que a linha e' e'
     esta lista, que ja o carrega em `OpRow`. */
  /* ⚠ A REGRA MORA AQUI, e nao repetida em cada guarda — PR-OC-VENDA-REABRIR-01B. Ela ja
     estava escrita em dois lugares (o clique da linha e o item do menu) e o 01 corrigiu
     so' um: a tubulacao passou a aceitar venda e a porta do menu continuou trancada.
     Duas copias da mesma condicao e' como um lado fica para tras sem ninguem notar. */
  /* ⚠ O ABATE ENTROU EM ABATE-T3a. Ate' aqui a Central LISTAVA a operacao de abate e
     recusava abri-la — quem saisse da tela perdia o caminho de volta ao proprio trabalho.
     ⚠ SO' OC: os 829 abates legados (`lancamentos.tipo='abate'` sem operacao comercial)
     continuam no `AbateDetalhesDialog`; esta lista so' mostra OC, entao nao ha como um
     legado cair aqui. O roteamento do legado e' o T3b. */
  const abrePorTipo = (tipo: string) => tipo === 'compra' || tipo === 'venda' || tipo === 'abate';

  const abrirOperacaoPorTipo = (r: OpRow) => {
    if (abrePorTipo(r.tipo_operacao)) onAbrirOperacao?.(r.id, r.tipo_operacao);
  };

  const ocIdHandledRef = useRef(false);
  useEffect(() => {
    if (!initialOcId || loading || ocIdHandledRef.current) return;
    const r = rows.find(x => x.id === initialOcId);
    if (r) { ocIdHandledRef.current = true; abrirOperacaoPorTipo(r); }
  }, [initialOcId, loading, rows]);

  // Ações de escrita — SÓ contratos vivos; versão explícita; motivo obrigatório; recarrega a lista (mantém filtros).
  const confirmarExclusao = async () => {
    if (!excluirAlvo || excluindo) return;
    const m = excluirMotivo.trim();
    if (m === '') { toast.error('Informe o motivo.'); return; }
    setExcluindo(true);
    try {
      const { data, error } = await sb.rpc('oc_excluir_definitivamente', {
        p_operacao_id: excluirAlvo.id, p_cliente_id: clienteId, p_motivo: m,
      });
      /* ⚠ ERRO DO GUARD INTEGRAL, sem mascarar. A RPC diz O QUE impede e QUANTOS
         ("2 titulo(s) financeiro(s) ativo(s)"); resumir isso para "nao foi possivel"
         devolveria o operador ao escuro que este PR veio tirar. */
      /* Conflito de versão pelo mapa canônico da OC: a mensagem crua do
         Postgres é verdadeira e inútil para quem não pode agir sobre ela. */
      if (error) throw normalizarErroRpc(error);
      void data;
      toast.success('Operação excluída definitivamente.');
      setExcluirAlvo(null); setExcluirMotivo(''); setExcluirEtapa(1);
      await carregar();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Falha ao excluir a operação.');
    } finally {
      setExcluindo(false);
    }
  };

  const confirmarAcao = async () => {
    if (!acao || saving) return;
    const m = motivo.trim();
    if (m === '') { toast.error('Informe o motivo.'); return; }
    setSaving(true);
    try {
      await rpc.cancelar(acao.op.id, clienteId, acao.op.versao, m);   // oc_cancelar (hook existente)
      toast.success('Operação cancelada.');
      setAcao(null); setMotivo('');
      await carregar();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Falha na ação.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-2 w-full px-3 pt-3">
      {/* Cabeçalho compacto (sem banner, sem botão do fluxo legado) */}
      {/* OC-LISTA-LAYOUT-01 — o titulo e, na MESMA linha, a contagem do recorte. Os botoes de criar OC sairam: gestor e financeiro
          criam pelos tres cards de "Lançar movimentação" (as mesmas `abrirNova*OC` do V2Index).
          Mock v2 aprovado (Gabriel 01/12 16:41, D4): Rascunhos · Resumo · Importar abate sobem para o cabeçalho, à direita, como o
          "+ Novo"/Exportar do Financeiro (os MESMOS botões, movidos). */}
      <div className="flex h-6 items-center justify-between gap-2">
        <div className="flex min-w-0 items-baseline gap-2">
          <h2 className="text-[15px] font-semibold leading-none">Operações Comerciais</h2>
          <span className="text-[12px] text-muted-foreground" data-testid="contador-oc">{filtradas.length} operação(ões)</span>
        </div>
        <div className="flex flex-none items-center gap-1.5" data-testid="acoes-do-cabecalho-oc">
            <Button variant={mostrarRascunhos ? 'secondary' : 'outline'} size="sm" className="h-6 gap-1 text-[11px]"
              onClick={() => setMostrarRascunhos(v => !v)}>
              <Filter className="h-3 w-3" /> Rascunhos
            </Button>
            {/* ⚠ O RESUMO HERDA O RECORTE, e é por isso que mora aqui e não num menu: o botão
                fica ao lado dos filtros que o alimentam. Vai `filtradas` — todas as linhas do
                recorte —, não `pageRows`: um resumo da página 2 não resume nada. */}
            <Button variant="outline" size="sm" className="h-6 gap-1 text-[11px]"
              disabled={filtradas.length === 0}
              title={filtradas.length === 0 ? 'Nenhuma operação no recorte' : 'Resumo do recorte atual'}
              onClick={() => setResumoAberto(true)}>
              <FileText className="h-3 w-3" /> Resumo
            </Button>
            <Button variant="outline" size="sm" className="h-6 gap-1 text-[11px]" disabled={!clienteId}
              title="Os PDFs do frigorífico (NF, acerto, romaneio) viram a OC de abate · prévia antes de criar"
              onClick={() => setImportarAberto(true)} data-testid="central-importar-abate">
              <Upload className="h-3 w-3" /> Importar abate
            </Button>
        </div>
      </div>

      {/* OC-LISTA-LAYOUT-01 (mock v2 aprovado, D3) — os filtros no PADRÃO DO FINANCEIRO: a MESMA caixa (`CaixaDeFiltros`, "Filtros · N
          ativos · Limpar") e a mesma régua de campo (`campoDoFiltro`: 24px, padrão cinza, ativo azul claro); os 7 campos numa linha:
          Período (o MESMO `SeletorDePeriodo compacto` dos Lançamentos, no lugar de "Data inicial / Data final") · Fazenda · Tipo ·
          Contraparte · Entrega · Comercial · Pagamento. Os valores (URL, vocabulário das views) não mudaram. */}
      <div className="sticky top-0 z-20 bg-background pb-1.5" data-testid="barra-filtros-oc">
        <CaixaDeFiltros ativos={ativosDoFiltro} onLimpar={limparFiltros} testid="filtros-oc">
          <div className="mt-1 grid grid-cols-7 items-start gap-x-2" data-testid="grade-dos-filtros-oc">
            <div className="min-w-0" data-testid="filtro-periodo-oc">
              <label className={LBL_DO_FILTRO}>Período</label>
              <SeletorDePeriodo testid="oc-periodo" compacto valor={periodoDoFiltro} rotuloVazio="Todos"
                onChange={(i) => { setDtIni(i.de); setDtFim(i.ate); }}
                todos={{ ativo: !dtIni && !dtFim, aoEscolher: () => { setDtIni(''); setDtFim(''); } }}
                className={cn('w-full', dtIni || dtFim ? 'border-[#9fb3d6] bg-[#eef3fb]' : 'border-[#1a2742] bg-white', 'text-[10.5px] text-[#1a2742]')} />
            </div>
            {/* a fazenda, em memoria. Com a lateral numa fazenda ela manda: o select mostra a dela, apagado. */}
            {/* com a lateral numa fazenda o campo fica apagado e mostra o CÓDIGO dela ("PUR"; sem código, o nome) — nunca o nome cortado com "…"
                fora de tabela (REGRA DE CORTE; gate a 1.093/1.126); o nome inteiro no title */}
            <div className="min-w-0" data-testid="filtro-fazenda"
              title={fazendaSel ? `${fazendas[fazendaSel]?.nome ?? fazendaAtual?.nome ?? '—'} — a fazenda vem do seletor lateral` : undefined}>
              <label className={LBL_DO_FILTRO}>Fazenda</label>
              <SearchableSelect value={fazendaSel ?? fFazenda} onValueChange={setFFazenda} disabled={!!fazendaSel} allValue="__all__" allLabel="Todas"
                options={fazendaSel
                  ? [{ value: fazendaSel, label: fazendas[fazendaSel]?.codigo || fazendas[fazendaSel]?.nome || fazendaAtual?.nome || '—' }]
                  : fazendaOptions.map(f => ({ value: f.id, label: f.nome }))}
                placeholder="Buscar fazenda..." triggerClassName={campoDoFiltro(!fazendaSel && fFazenda !== '__all__')} />
            </div>
            <div className="min-w-0">
              <label className={LBL_DO_FILTRO}>Tipo</label>
              <Select value={fTipo} onValueChange={setFTipo}>
                <SelectTrigger className={campoDoFiltro(fTipo !== '__all__')}><SelectValue placeholder="Tipo" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">Todos</SelectItem>
                  <SelectItem value="compra">Compra</SelectItem>
                  <SelectItem value="venda">Venda em Pé</SelectItem>
                  <SelectItem value="abate">Abate</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="min-w-0">
              <label className={LBL_DO_FILTRO}>Contraparte</label>
              <Input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar…" data-testid="filtro-contraparte-oc"
                className={cn(campoDoFiltro(busca.trim() !== ''), busca.trim() === '' && 'bg-white')} />
            </div>
            {/* na ordem das colunas: Entrega, Comercializacao, Pagamento */}
            <div className="min-w-0">
              <label className={LBL_DO_FILTRO}>Entrega</label>
              <Select value={fRecebimento} onValueChange={setFRecebimento}>
                <SelectTrigger className={campoDoFiltro(fRecebimento !== '__all__')}><SelectValue placeholder="Entrega" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">Toda</SelectItem>
                  {recebimentoOptions.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="min-w-0">
              <label className={LBL_DO_FILTRO}>Comercial</label>
              <Select value={fComercial} onValueChange={setFComercial}>
                <SelectTrigger className={campoDoFiltro(fComercial !== '__all__')}><SelectValue placeholder="Comercial" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">Todo</SelectItem>
                  <SelectItem value="programada">Programada</SelectItem>
                  <SelectItem value="fechada">Fechada</SelectItem>
                  <SelectItem value="cancelada">Cancelada</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="min-w-0">
              <label className={LBL_DO_FILTRO}>Pagamento</label>
              <Select value={fLiquidacao} onValueChange={setFLiquidacao}>
                <SelectTrigger className={campoDoFiltro(fLiquidacao !== '__all__')}><SelectValue placeholder="Pagamento" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">Todo</SelectItem>
                  {liquidacaoOptions.map(e => <SelectItem key={e} value={e}>{liqLabel(e)}</SelectItem>)}
                  {/* OC-STATUS-LADO-01: nao e' estado — e' o OUTRO lado (frete, taxas, adiantamento) em aberto. */}
                  <SelectItem value={FILTRO_DESPESAS_PENDENTES}>Despesas pendentes</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CaixaDeFiltros>
      </div>

      {/* ⚠ `<table>` CRU, e nao o primitivo `<Table>`: aquele embrulha a tabela num
          `div.overflow-auto` (ui/table.tsx:7). Esse div e' um scroll container, entao
          era ELE — e nao este container com max-h — o scrollport do `sticky` do thead.
          Como nunca rola, o cabecalho tinha zero curso e subia junto com a lista: era
          essa a causa do cabecalho que sumia, e nenhum ajuste de `top` a corrigiria.
          Sem o embrulho, o scroll e' DESTE container e o thead cola no topo da LISTA —
          que comeca imediatamente abaixo da barra de filtros, que e' onde ele deve
          ficar. `top-0` aqui NAO e' o topo da pagina: a pagina nao rola (V2Index e'
          h-screen + overflow-hidden), quem rola e' a lista.

          LARGURAS NO `<colgroup>`, nao nos `<th>`: o col rege a coluna inteira, corpo
          incluso, enquanto a largura declarada no th sticky so valia para o th. Era
          por isso que Contraparte invadia Fazenda enquanto Comercial e Recebimento
          sobravam. CONTRAPARTE e' a unica sem largura — fica com toda a sobra (nomes
          como "Eduardo Alves de Oliveira"), truncada, nome completo no title; os tres
          eixos ficam no tamanho da pilula e Fazenda, que mostra so o codigo, e estreita.

          ALTURA MEDIDA, nao arbitrada. Acima: V2FilterBar 45 (py-2 + h-7 + border) +
          pt-3 12 + titulo 15 + space-y-2 8 + barra 76 (32+6+32+6) + space-y-2 8 = 164.
          Abaixo: space-y-2 8 + paginacao h-6 24 + respiro 8 = 40. Total 204.
          ⚠ OC-LISTA-LAYOUT-01: a barra passou a 60 (24 + 6 + 24 + 6) e o titulo voltou a 15 (os botoes de 28px sairam):
          45 + 12 + 15 + 8 + 60 + 8 = 148 acima, 40 abaixo — 188. Por conta, NAO medido no navegador. */}
      {/* OC-LISTA-LAYOUT-01 (mock v2): o titulo virou faixa de 24 (os botoes) e os filtros a caixa da casa (84 = 78 + pb 6, no lugar dos 60):
          188 + 9 + 24 = 221. Por conta; o gate de tela mede. */}
      <div className="rounded-md border overflow-y-auto max-h-[calc(100vh-221px)]">
        {/* ⚠ A RÉGUA É DO `<table>`, e `text-sm` eram 14px vazando para toda célula que não
            declara tamanho — o mesmo defeito que a mesa do Espelho teve duas vezes hoje.
            11px aqui é o piso de leitura; quem precisa de menos desce, ninguém sobe. */}
        {/* ⚠ `min-w-[1000px]` É A CORREÇÃO DO DEFEITO A, e a causa é aritmética. Em
            `table-fixed`, a coluna SEM largura fica com a SOBRA — e quando as onze larguras
            fixas somam mais que a caixa, a sobra é ZERO. O PR-OC-LISTA-01 levou esse total
            de 802px para 916px (Tipo +28, Animais +42, Financeiro +52, Pagamento +12, Data
            −12, Fazenda −14): a Contraparte foi a única a pagar a conta e desapareceu,
            enquanto o `th` dela transbordava sobre a Fazenda. A régua nova devolve 852px de
            fixo, e o piso de 1000 garante ≥148px de Contraparte em QUALQUER janela — abaixo
            disso o container rola na horizontal, que é o comportamento honesto: uma coluna
            de 0px não é uma tabela mais estreita, é um dado que sumiu.
            ⚠ A RÉGUA É 10px — item 3. Era 11px; o que precisa de menos (OC, data, pílulas)
            desce na célula, e ninguém sobe. */}
        {/* ⚠ A DENSIDADE ENTRA PELO CONTEXTO — item 3. Sem ela, o `<td>` do primitivo nasce
            com `text-[11px]` e a régua declarada no `<table>` não pega: classe na célula
            vence classe no pai. É a MESMA régua 9/10/21 de `<Table density="dense">`; a
            tabela aqui é crua por causa do scrollport do `thead sticky`, não por régua. */}
        <TableDensityContext.Provider value="dense">
        <table className="w-full min-w-[955px] table-fixed caption-bottom text-[9px]">
          {/* ⚠ MEDIDO NO DOM, nao estimado — OC-LISTA-COMPACTA-01. Cada largura e' o maior
              entre o rotulo (8px) e o conteudo (9px). Somam 610 fixos; com o piso de 760 do
              `<table>` sobram >= 150 para a Contraparte, acima do minimo de 130.
              ⚠ FINANCEIRO SUBIU PARA JUNTO DO VALOR e os TRES estados ficaram juntos no fim:
              dinheiro com dinheiro, estado com estado. Antes o Comercial separava os dois
              numeros e o olho pulava a coluna do meio para comparar. */}
          <colgroup>
            {/* ⚠ OC-LISTA-LAYOUT-01 (Gabriel, 14/10): a ordem do PROCESSO — a operacao, [divisor] o gado (Entrega e
                Comercializacao), [divisor] o dinheiro (Financeiro e Pagto). [As larguras mudaram no 01c, logo abaixo.] */}
            {/* ⚠ OC-LISTA-FINANC-CC-01c (Gabriel, 14/10; mock mock-central-ajuste-v1): larguras MEDIDAS no Chromium com a Inter, com
                as pilulas por extenso, "Venda em Pé" e os piores numeros reais (2.505.586 / −396.975 com pilula; "779 · 880 kg").
                Fixos: 763 em Global, 729 numa fazenda (com as duas colunas do OC-LISTA-CAB-KG-COLUNAS-01); a Contraparte fica com o
                resto (130 no piso de 893, 163 numa tabela de 926). */}
            {/* OC-LISTA-LAYOUT-01 (mock v2 aprovado 01/12): Data primeiro (dd/mm/aaaa a 8px), depois o NÚMERO da OC ("0063", nunca o id) */}
            <col className="w-[56px]" />{/* Data — 31/07/2026 em 8px */}
            <col className="w-[38px]" />{/* OC — o número, 4 algarismos tabulares em 8px */}
            <col className="w-[66px]" />{/* Tipo — "Venda em Pé" mede 56,0 a 9px; 66 com o padding (o mock pedia 50: cortaria) */}
            <col />{/* Contraparte — TODA a sobra, e nunca menos que 130px */}
            {/* Faz — a sigla (PUR/SM/LUZ). SO' EM GLOBAL, como a Lista (FinanceiroTab:381): com uma
                fazenda escolhida a coluna repetiria a mesma sigla em toda linha. */}
            {!fazendaSel && <col className="w-[34px]" />}
            {/* OC-LISTA-CAB-KG-COLUNAS-01 (Gabriel, 14/10): UMA INFORMACAO POR COLUNA, numero a' direita, unidade no cabecalho. Medido no
                Chromium com a Inter: o cabecalho com a seta de ordenacao pede 27,4 ("Cab") e 42,6 ("kg méd."), + 8 de padding + 1 de
                borda; o pior numero real (779 / 880) mede 17,5. Os 13px a mais subiram o piso da tabela de 880 para 893. */}
            <col className="w-[37px]" />{/* Cab — quantidade, inteiro */}
            <col className="w-[84px]" />{/* Categoria (nova, D2) — "Novilhas + Garrotes" a 9px; "misto (N)" a partir de 3 */}
            <col className="w-[56px]" />{/* kg méd. — peso medio dos lotes, 2 CASAS (regra do peso, 01/12), sem "kg" na celula */}
            <col className="w-[70px]" />{/* Valor R$ — 2.505.586 (45,7) */}
            <col className="w-[66px]" />{/* Entrega — pilula 44 + gap + cadeado 8 */}
            <col className="w-[100px]" />{/* Comercializacao — pilula 52 + clipe 10 + "Rasc." 26 + gaps (o mock pedia 86: o "Rasc." nao cabia) */}
            <col className="w-[126px]" />{/* Financeiro — pilula 52 + clipe 10 + numero 45,7 + gaps + 2 de folga */}
            <col className="w-[70px]" />{/* Pagto — pilula 52 centralizada; o ponto ambar fica 0,5px a' direita dela */}
            <col className="w-[22px]" />{/* Ações */}
          </colgroup>
          <TableHeader className="sticky top-0 z-10 bg-primary">
            {/* ⚠ A ALTURA VAI NA `<tr>`, NAO NA `<th>` — medido: com `h-4` na celula o
                cabecalho media 21px; na linha, obedece. Vale para o corpo tambem. */}
            <TableRow className="h-4 hover:bg-primary">
              <ThOrd col="data" rotulo="Data" ord={ord} onOrdenar={alternarOrd} />
              <ThOrd col="oc" rotulo="OC" ord={ord} onOrdenar={alternarOrd} direita />
              <ThOrd col="tipo" rotulo="Tipo" ord={ord} onOrdenar={alternarOrd} />
              <ThOrd col="contraparte" rotulo="Contraparte" ord={ord} onOrdenar={alternarOrd} />
              {!fazendaSel && <ThOrd col="fazenda" rotulo="Faz" ord={ord} onOrdenar={alternarOrd} />}
              <ThOrd col="animais" rotulo="Cab" ord={ord} onOrdenar={alternarOrd} direita />
              <TableHead className={TH}>Categoria</TableHead>
              <ThOrd col="kgmedio" rotulo="kg méd." ord={ord} onOrdenar={alternarOrd} direita />
              <ThOrd col="valor" rotulo="Valor R$" ord={ord} onOrdenar={alternarOrd} direita />

              {/* ⚠ "Entrega" cobre os dois sentidos do animal — na COMPRA ele chega, na VENDA
                  ele sai. O rotulo longo ("Receb./Envio") nao cabe em 50px e dizia o mesmo. */}
              <ThOrd col="recebimento" rotulo="Entrega" ord={ord} onOrdenar={alternarOrd} grupo />
              <ThOrd col="comercial" rotulo="Comercialização" ord={ord} onOrdenar={alternarOrd} />
              <ThOrd col="financeiro" rotulo="Financeiro" ord={ord} onOrdenar={alternarOrd} grupo />
              <ThOrd col="liquidacao" rotulo="Pagto" ord={ord} onOrdenar={alternarOrd} />
              <TableHead className={`${TH} text-right`} />
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading && Array.from({ length: 6 }).map((_, i) => (
              <TableRow key={`sk-${i}`}><TableCell colSpan={14} className={TD}><Skeleton className="h-4 w-full" /></TableCell></TableRow>
            ))}
            {!loading && pageRows.length === 0 && (
              <TableRow><TableCell colSpan={14} className="py-6 text-center text-[11px] text-muted-foreground">
                Nenhuma operação comercial.
              </TableCell></TableRow>
            )}
            {!loading && pageRows.map(r => {
              const rec = recStatus(recMap[r.id]);
              const fin = finResumo(finMap[r.id]);
              const cc = finCC(r);
              const docsFin = fraseDosDocumentos(ccMap[r.id]?.docsFinanceiro ?? 0, 'financeiro');
              const kgMedio = kgMap[r.id] ?? 0;
              const valorOp = r.valor_acordado ?? r.valor_total ?? 0;
              return (
                <TableRow key={r.id}
                  className={abrePorTipo(r.tipo_operacao) ? 'h-[18px] cursor-pointer' : 'h-[18px]'}
                  /* PR-OC-EDICAO-POS-FECHAMENTO-02 — a LINHA abre a operacao, padrao do
                     resto do sistema. O menu de tres pontos fica para as acoes
                     destrutivas. Cursor e clique valem para o que de fato abre — hoje
                     Compra E Venda; os demais tipos seguem sem promessa, porque prometer
                     clique no que nao abre seria mentir.
                     ⚠ A CONDICAO E' `abrePorTipo`, e nao uma copia: ela estava escrita
                     tres vezes — aqui no clique, aqui no cursor e no item do menu — e o
                     PR-OC-VENDA-REABRIR-01 ensinou so' a funcao central a abrir venda. As
                     tres copias e' que fizeram o defeito. */
                  onClick={abrePorTipo(r.tipo_operacao) ? () => abrirOperacaoPorTipo(r) : undefined}>
                  {/* Identificador e data são CONTEXTO, não conteúdo: quem varre a lista
                      procura contraparte e valor. Recuam para 8px muted. */}
                  <TableCell className={`${TD} whitespace-nowrap text-[8px] text-muted-foreground`}>{dataBR(r.data_operacao)}</TableCell>
                  <TableCell className={`${TD} text-right tabular-nums whitespace-nowrap text-[8px] text-muted-foreground`} data-testid="oc-numero" data-oc-id={r.id}>{numeroDaOC(r.numero)}</TableCell>
                  <TableCell className={`${TD} whitespace-nowrap overflow-hidden`}>{TIPO_LABEL[r.tipo_operacao] ?? r.tipo_operacao}</TableCell>
                  {/* ⚠ A UNICA COLUNA QUE PODE NAO CABER, e por isso a unica com `truncate` e
                      `title`: todas as outras tem largura maior que o pior conteudo medido. */}
                  <TableCell className={`${TD} truncate`} title={nomeContraparte(r)}>{nomeContraparte(r)}</TableCell>
                  {!fazendaSel && <TableCell className={`${TD} whitespace-nowrap overflow-hidden`} title={nomeFazenda(r)}>{siglaFazenda(r)}</TableCell>}
                  {/* OC-LISTA-CAB-KG-COLUNAS-01 — Cab e kg méd. em colunas separadas, os dois a' direita; o "kg" so' no cabecalho. */}
                  <TableCell className={`${TD} text-right whitespace-nowrap tabular-nums overflow-hidden`} data-testid="cab">
                    {r.qtd_negociada != null ? r.qtd_negociada : '—'}
                  </TableCell>
                  {/* OC-LISTA-LAYOUT-01 — a CATEGORIA dos lotes (texto que pode não caber: "…" e o detalhe por categoria no title) */}
                  <TableCell className={`${TD} truncate`} title={catMap[r.id]?.title} data-testid="categoria">{catMap[r.id]?.texto ?? '—'}</TableCell>
                  {/* O PESO MEDIO dos lotes (kg/cab, 2 CASAS pelo formatador único de peso), pelo dono da media; OC sem lote = "—". */}
                  <TableCell className={`${TD} text-right whitespace-nowrap tabular-nums overflow-hidden text-muted-foreground`} data-testid="kg-medio">
                    {kgMedio > 0 ? formatKg(kgMedio, { semUnidade: true }) : '—'}
                  </TableCell>
                  {/* ⚠ SEM "R$" E SEM CENTAVOS na celula, os centavos no `title`: a coluna existe
                      para COMPARAR ordens de grandeza linha a linha, e o simbolo repetido doze
                      vezes rouba a largura que o digito precisa. O centavo nao se perde. */}
                  <TableCell className={`${TD} text-right whitespace-nowrap tabular-nums font-medium overflow-hidden`}
                    title={valorOp > 0 ? brlCent(valorOp) : undefined}>
                    {valorOp > 0 ? num0(valorOp) : '—'}
                  </TableCell>
                  <TableCell className={`${TD_PIL} ${DIV_GRUPO}`}>
                    {/* Cadeado = EIXO SEPARADO, ao lado da pilula e nunca dentro dela: o
                        encerramento nao responde "chegou?", so "ainda mexe?". Por isso
                        aparece igual sobre 'OK', 'Parcial' ou '—'. */}
                    <span className="inline-flex items-center gap-0.5 whitespace-nowrap">
                      {rec
                        ? <span className={`${PILULA_FIXA} ${REC_TONE[rec] ?? TOM_NEUTRO}`} title={rec}>{REC_CURTO[rec] ?? rec}</span>
                        : <span className="text-muted-foreground">—</span>}
                      {r.entrega_encerrada && (
                        <span title="Entrega encerrada" className="text-muted-foreground">
                          <Lock className="h-2 w-2" />
                        </span>
                      )}
                    </span>
                  </TableCell>
                  <TableCell className={TD_PIL}><BadgeComercial status={r.status_comercial} rascunho={r.rascunho}
                    docs={fraseDosDocumentos(ccMap[r.id]?.docsOperacao ?? 0, 'operacao')} /></TableCell>
                  <TableCell className={`${TD} whitespace-nowrap overflow-hidden ${DIV_GRUPO}`}>
                    {/* ⚠ GRADE, NÃO `inline-flex`: em linha, a pílula começava onde o valor
                        terminava e a coluna inteira parecia desalinhada.
                        OC-LISTA-FINANC-CC-01c — a PILULA A' ESQUERDA, o clipe colado nela e o NUMERO A' DIREITA (tabular), so' quando
                        ha' falta a receber/pagar: a regra e' UMA, `numeroDoFinanceiro`, para os dois modelos. */}
                    {cc
                      ? (
                        /* OC-LISTA-FINANC-CC-01 — conta corrente: o SALDO do dono (o liquido ja' esta' em Valor); quitado sem numero. */
                        <span className="grid grid-cols-[52px_10px_1fr] items-center gap-1 whitespace-nowrap" data-testid="fin-cc">
                          <span className={`${PILULA_LONGA} ${TOM_DO_FIN_CC[cc.tom]}`} title={cc.titulo}>{cc.pilula}</span>
                          <Clipe titulo={docsFin} testid="clipe-financeiro" />
                          <span className={`text-right tabular-nums font-medium ${cc.valor == null ? '' : classeDoSaldoNaTela(cc.valor)}`}
                            title={cc.valor == null ? undefined : brlCent(cc.valor)} data-testid="fin-numero">
                            {cc.valor == null ? '' : num0(cc.valor)}
                          </span>
                        </span>
                      )
                      : fin && fin.rotulo
                      ? (() => {
                          const est = liqMap[r.id]?.estado_liquidacao;
                          const pilula = est === 'parcial'
                            ? { texto: 'Parcial', tom: TOM_ATENCAO }
                            : fin.rotulo === 'liquidado'
                              ? { texto: FIN_ROTULO.liquidado, tom: TOM_SUCESSO }
                              : { texto: FIN_ROTULO[fin.rotulo] ?? fin.rotulo, tom: TOM_NEUTRO };
                          /* OC-LISTA-FINANC-CC-01c — a fonte (o liquido da obrigacao, das views) NAO muda; quitada pela view = sem numero. */
                          const numero = numeroDoFinanceiro(fin.valor, est === 'quitada');
                          return (
                            <span className="grid grid-cols-[52px_10px_1fr] items-center gap-1 whitespace-nowrap">
                              <span className={`${PILULA_LONGA} ${pilula.tom}`}>{pilula.texto}</span>
                              <Clipe titulo={docsFin} testid="clipe-financeiro" />
                              <span className={`text-right tabular-nums font-medium ${numero == null ? '' : numero < 0 ? 'text-destructive' : 'text-success'}`}
                                title={numero == null ? undefined : brlCent(numero)} data-testid="fin-numero">
                                {numero == null ? '' : num0(numero)}
                              </span>
                            </span>
                          );
                        })()
                      : (
                        /* ⚠ "S/ lanc." E' DO EIXO FINANCEIRO, nao do pagamento: ela diz que a
                           operacao nao tem compromisso NENHUM, o que e' diferente de ter e nao
                           ter pago. Sem ela, as duas ausencias virariam a mesma celula vazia. */
                        <span className="grid grid-cols-[52px_10px_1fr] items-center gap-1 whitespace-nowrap">
                          <span className={`${PILULA_LONGA} ${TOM_NEUTRO}`} title="Sem lançamento financeiro">S/ lanc.</span>
                          <Clipe titulo={docsFin} testid="clipe-financeiro" />
                          <span />
                        </span>
                      )}
                  </TableCell>
                  {/* OC-LISTA-FINANC-CC-01c — a pilula CENTRALIZADA na coluna. */}
                  <TableCell className={`${TD_PIL} relative text-center`} data-testid="pagto">{(() => {
                    const est = liqMap[r.id]?.estado_liquidacao;
                    // Sem estado = a fonte não classifica: '—' de texto, NUNCA pílula colorida.
                    if (!est) return <span className="text-muted-foreground">—</span>;
                    /* ⚠ OC-STATUS-LADO-01 (ADR-2026-20): o estado e' do LADO da OC. O que a OC deve pagar
                       do outro lado (frete, taxas, adiantamento, devolucao) nao move a pilula — ganha a
                       marca ambar ao lado, com o valor no `title`. Eixo separado, como o cadeado. */
                    /* ⚠ NO CANTO, ABSOLUTO — medido no preview: a celula tem 49px e "aguardando" + o ponto
                       em linha davam 58px; com o `overflow-hidden` da coluna o ponto saia CORTADO, invisivel
                       e presente no DOM. Absoluto ele nao disputa largura com a pilula. */
                    const desp = temDespesaPendente(liqMap[r.id])
                      ? <span data-testid="despesa-pendente" className="absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-amber-500"
                          title={(cc ? tituloDasDespesasEmAberto(ccMap[r.id]) : null)
                            ?? `Despesas pendentes: ${brlCent(Number(liqMap[r.id]?.despesas_pendentes ?? 0))}`} />
                      : null;
                    const comMarca = (pil: ReactNode) => (desp ? <>{pil}{desp}</> : pil);
                    /* ⚠ "NÃO PAGA" ERA UMA ACUSAÇÃO onde havia só uma espera. A operação
                        recém-fechada não está inadimplente: está aguardando. Texto muted, sem
                        pílula — pílula é para estado que exige leitura, e esperar não exige.
                        Decisão mantida em OC-LISTA-COMPACTA-01; só o texto encurtou. */
                    /* OC-LISTA-FINANC-CC-01c — "aguardando" passou a pilula NEUTRA por extenso (Gabriel, 14/10): o tom neutro segue
                       dizendo que esperar nao e' inadimplencia. */
                    if (est === 'nao_liquidada') {
                      return comMarca(<span className={`${PILULA_LONGA} ${TOM_NEUTRO}`} title="Aguardando pagamento">Aguardando</span>);
                    }
                    if (est === 'quitada') return comMarca(<span className={`${PILULA_LONGA} ${TOM_SUCESSO}`}>Paga</span>);
                    if (est === 'parcial') {
                      /* A porcentagem sai do MESMO dado que a coluna Financeiro já leu — nenhuma
                         consulta a mais. Sem obrigação conhecida, o title não inventa número.
                         ⚠ O % SAIU DA PÍLULA POR LARGURA, não por escolha de conteúdo: "paga 87%"
                         tem 9 caracteres e a pílula fixa comporta 7. Ele vive no `title`. */
                      /* OC-STATUS-LADO-01: liquidado do lado ÷ base do lado, os dois da view. Dividia
                         tudo por tudo, e a venda de boitel com so' o adiantamento pago saia "Paga 14%". */
                      const pct = pctPagoPeloLado(liqMap[r.id]);
                      return comMarca(<span className={`${PILULA_LONGA} ${TOM_ATENCAO}`}
                        title={pct == null ? 'Paga em parte' : `Paga ${pct}%`}>Parcial</span>);
                    }
                    return comMarca(<span className={`${PILULA_LONGA} ${LIQ_TOM[est] ?? TOM_NEUTRO}`} title={est}>{liqLabel(est)}</span>);
                  })()}</TableCell>
                  {/* stopPropagation: sem isto, abrir o menu abriria a operacao junto. */}
                  {/* ⚠ O BOTAO MANDAVA NA ALTURA DA LINHA INTEIRA. Com `h-6` (24px) a `<tr>`
                      media 25px por mais que as outras onze celulas coubessem em 18: numa
                      tabela, a celula mais alta rege a linha, e `h-[18px]` na `<td>` e' MINIMO,
                      nao maximo — a mesma armadilha do `leading-none` no resumo do abate. */}
                  <TableCell className={`${TD_PIL} !px-0 text-right`} onClick={e => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-[14px] w-[14px] min-w-0 p-0"><MoreVertical className="h-2.5 w-2.5" /></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {abrePorTipo(r.tipo_operacao)
                          ? <DropdownMenuItem onSelect={() => abrirOperacaoPorTipo(r)}><Eye className="h-3.5 w-3.5 mr-2" /> Abrir operação</DropdownMenuItem>
                          : <DropdownMenuItem disabled><Eye className="h-3.5 w-3.5 mr-2" /> Abrir (indisponível para este tipo)</DropdownMenuItem>}
                        {r.status_comercial !== 'cancelada' && (
                          <DropdownMenuItem className="text-destructive focus:text-destructive"
                            onSelect={() => { setMotivo(''); setAcao({ tipo: 'cancelar', op: r }); }}>
                            <Ban className="h-3.5 w-3.5 mr-2" /> Cancelar operação
                          </DropdownMenuItem>
                        )}
                        {/* SO para cancelada — o mesmo predicado que a RPC exige. Oferecer
                            em outro estado seria prometer o que o banco nega. */}
                        {/* ACESSOS-OC-02 (M8) — so' o admin exclui; para os demais o gesto fica apagado com o motivo. */}
                        {r.status_comercial === 'cancelada' && (acessoOC.excluir_definitivo ? (
                          <DropdownMenuItem className="text-destructive focus:text-destructive" data-testid="excluir-definitivamente"
                            onSelect={() => { setExcluirMotivo(''); setExcluirEtapa(1); setExcluirAlvo(r); }}>
                            <Trash2 className="h-3.5 w-3.5 mr-2" /> Excluir definitivamente
                          </DropdownMenuItem>
                        ) : (
                          <ItemDeMenuOC testid="excluir-definitivamente" texto="Excluir definitivamente" motivo={MOTIVO_EXCLUIR_SO_ADMIN} />
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </table>
        </TableDensityContext.Provider>
      </div>

      {/* Paginação */}
      <div className="flex items-center justify-between text-[10px] text-muted-foreground">
        <span>{filtradas.length} operação(ões)</span>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="h-6 text-[10px]" disabled={pageSafe <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>‹ Anterior</Button>
          <span>{pageSafe} / {totalPages}</span>
          <Button variant="outline" size="sm" className="h-6 text-[10px]" disabled={pageSafe >= totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))}>Próximo ›</Button>
        </div>
      </div>

      {/* EXCLUSAO DEFINITIVA — duas etapas, espelhando o dialogo de estorno.
          `onOpenChange` so fecha quando NAO esta rodando: Esc e clique fora ficam inertes
          durante a execucao, senao o usuario fica sem saber se a exclusao aconteceu. */}
      {excluirAlvo && (
        <Dialog open onOpenChange={(o) => { if (!o && !excluindo) { setExcluirAlvo(null); setExcluirMotivo(''); setExcluirEtapa(1); } }}>
          <DialogContent className="sm:max-w-md"
            onInteractOutside={(e) => { if (excluindo) e.preventDefault(); }}
            onEscapeKeyDown={(e) => { if (excluindo) e.preventDefault(); }}>
            <DialogHeader>
              <DialogTitle className="text-[14px]">Excluir definitivamente</DialogTitle>
            </DialogHeader>
            {excluirEtapa === 1 && (
              <div className="text-[12px] space-y-1.5 leading-snug">
                <p>
                  A <span className="tabular-nums">OC {numeroDaOC(excluirAlvo.numero)}</span> de{' '}
                  {dataBR(excluirAlvo.data_operacao)}, {nomeContraparte(excluirAlvo)}
                  {excluirAlvo.qtd_negociada != null ? `, ${excluirAlvo.qtd_negociada} cab` : ''}
                  {(excluirAlvo.valor_acordado ?? excluirAlvo.valor_total) ? ` de ${brl(excluirAlvo.valor_acordado ?? excluirAlvo.valor_total ?? 0)}` : ''}
                  {' '}será removida com lotes, compromissos, programações, parcelas, documentos,
                  liquidações, movimentações, partes e todo o histórico de eventos.
                </p>
                {/* Diz o que NAO sai, porque e' a duvida obvia de quem le a lista acima. */}
                <p className="text-muted-foreground">
                  Os lançamentos financeiros e zootécnicos <b>não</b> são apagados — some apenas o
                  vínculo com esta operação.
                </p>
                <p className="text-destructive font-medium">Não há como desfazer.</p>
              </div>
            )}
            {excluirEtapa === 2 && (
              <div className="space-y-2 text-[12px]">
                <div className="text-[11px] text-muted-foreground">
                  O motivo fica registrado na auditoria e sobrevive à exclusão.
                </div>
                <Textarea value={excluirMotivo} onChange={e => setExcluirMotivo(e.target.value)} rows={2}
                  disabled={excluindo} className="text-[12px]" placeholder="Justifique a exclusão" />
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" size="sm" disabled={excluindo}
                onClick={() => { setExcluirAlvo(null); setExcluirMotivo(''); setExcluirEtapa(1); }}>Voltar</Button>
              {excluirEtapa === 1 ? (
                <Button size="sm" variant="destructive" onClick={() => setExcluirEtapa(2)}>Continuar</Button>
              ) : (
                /* O ultimo clique diz a PALAVRA. "Confirmar" nao avisa ninguem. */
                <Button size="sm" variant="destructive" disabled={excluindo || excluirMotivo.trim() === ''}
                  onClick={confirmarExclusao}>
                  {excluindo ? 'Excluindo…' : 'Excluir definitivamente'}
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Dialog de cancelamento — motivo obrigatório, saving anti-duplo-clique */}
      <Dialog open={acao !== null} onOpenChange={o => { if (!o) { setAcao(null); setMotivo(''); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-[14px]">Cancelar operação</DialogTitle>
          </DialogHeader>
          <div className="space-y-2 text-[12px]">
            <div className="text-[11px] text-muted-foreground">
              A operação será cancelada (contrato oc_cancelar), sujeita às regras do backend.
              {acao && <> <span className="tabular-nums">OC {numeroDaOC(acao.op.numero)}</span>.</>}
            </div>
            <div>
              <div className="text-[11px] font-medium">Motivo *</div>
              <Textarea value={motivo} onChange={e => setMotivo(e.target.value)} rows={2} className="mt-0.5 text-[12px]" placeholder="Justifique a ação" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => { setAcao(null); setMotivo(''); }}>Voltar</Button>
            <Button size="sm" variant="destructive"
              disabled={saving || motivo.trim() === ''} onClick={confirmarAcao}>
              Cancelar operação
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <ImportarAbateDialog open={importarAberto} onOpenChange={setImportarAberto} clienteId={clienteId}
        fazendas={(fazendasDoCliente ?? []).filter(f => f.id !== '__global__').map(f => ({ id: f.id, nome: f.nome, codigo: f.codigo ?? null }))}
        fazendaInicialId={!isGlobal && fazendaAtual?.id ? fazendaAtual.id : null}
        onAbrirOperacao={id => { setImportarAberto(false); onAbrirOperacao?.(id, 'abate'); }} />
      <ResumoOperacoesModal
        open={resumoAberto}
        onClose={() => setResumoAberto(false)}
        clienteId={clienteId}
        operacoes={filtradas}
        contaCorrente={ccMap}
        filtros={filtrosDoResumo}
        nomeContraparte={(cid) => (cid ? contrapartes[cid] ?? '—' : '—')}
      />

    </div>
  );
}
