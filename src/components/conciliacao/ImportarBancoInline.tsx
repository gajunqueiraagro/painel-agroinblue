import { Fragment, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ContaBancariaSelect } from '@/components/shared/ContaBancariaSelect';
import { CheckCircle2, Loader2, X } from 'lucide-react';
import { AreaDeArquivo } from '@/components/ui/area-de-arquivo';
import { fraseDeFormatoNaoAceito, type RegraDeAceite, type TipoDeArquivo } from '@/lib/arquivo/aceitarArquivo';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { formatMoeda } from '@/lib/calculos/formatters';
import { useImportacaoExtrato } from '@/hooks/useImportacaoExtrato';
import { tituloDaGemea } from '@/lib/financeiro/duplicidadeImportacao';
import { detectarTipoArquivo, type TipoArquivoImport } from '@/lib/financeiro/parser/detectarTipoArquivo';
import type { FonteDoExtrato } from '@/lib/financeiro/parser/fonteDoExtrato';
import { V2ImportLancamentosExcel } from '@/v2/pages/V2ImportLancamentosExcel';
import CusteioTxtImportTab from '@/v2/pages/CusteioTxtImportTab';
import { AtualizarLucroRuralDialog } from '@/components/lucroRural/AtualizarLucroRuralDialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { decodeTxtParcial } from '@/v2/lib/custeio/parseCusteioTxt';
import { TrazerDoBanco, useContaLigadaAoBanco } from './TrazerDoBanco';
import { TrazerDaTecnoSpeed } from './TrazerDaTecnoSpeed';
import { ConferirComOBanco } from './ConferirComOBanco';
import { OpenFinanceDoAdmin, type PedidoOpenFinance } from '@/components/financeiro-v2/OpenFinanceDoAdmin';
import { ITEM_BANCOS, ITEM_CONFERIR } from '@/lib/openfinance/trazerDoBanco';
import type { ItemDoBanco } from '@/lib/openfinance/extratoDoBanco';
import { guardarOriginalDaImportacao } from '@/hooks/useArquivosDoMes';
import { useCliente } from '@/contexts/ClienteContext';

/**
 * ImportarBancoInline — a aba "Importar Extrato" do Financas, clonada INTEIRA:
 * casca E fluxo. FIN-CONCIL-INTEGRAR-01, correção do B-24.
 *
 * ⚠ A CASCA SOZINHA NÃO BASTAVA, e a homologação mostrou por quê: o botão
 * clonado abria o modal antigo ("Gerar preview", aviso de parser PDF, passos
 * numerados) — a linha era do original e o miolo era o legado. Igual = igual
 * inclui o GESTO: escolher o arquivo abre um `input file` ali mesmo, o arquivo é
 * lido no navegador e a prévia nasce NA PRÓPRIA ABA, sem modal nenhum.
 *
 * ⚠ O MOTOR É O NOSSO, e de propósito: `useImportacaoExtrato` já lê o OFX no
 * navegador, calcula o hash, marca o que já existe e grava. Portar o motor do
 * Financas seria trocar um mecanismo testado por outro para ganhar aparência —
 * e a aparência é o que se pediu para trocar. Aqui muda a APRESENTAÇÃO.
 *
 * ⚠ O MODAL ANTIGO NÃO ABRE MAIS DESTA ABA. Ele segue existindo nas telas
 * velhas, que só morrem na rodada 2 — nada é derrubado antes da homologação.
 */
/**
 * Os quatro formatos que este hub aceita — 133b. Um lugar só: a lista alimenta as
 * pílulas E o "?" que junta as quatro explicações.
 */
const FORMATOS: readonly { ext: string; dica: string }[] = [
  { ext: '.ofx', dica: 'Extrato do banco. Lido aqui no navegador; a prévia mostra o que é novo e o que já existe antes de gravar.' },
  { ext: '.xlsx', dica: 'Planilha de lançamentos, com de-para memorizado e atualização por ID.' },
  { ext: '.csv/.txt', dica: 'Extrato em texto — mesmo fluxo do .ofx.' },
  { ext: '.txt custeio', dica: 'Relatório de custeio: prévia e lançamento um a um pelo modal — conta, fornecedor e subcentro são escolha sua por linha.' },
];

interface Props {
  /* `tipo_conta` entrou em 132: é o que agrupa o dropdown como a aba Conciliação agrupa os
     saldos. Ausente, a conta cai em "Outros" — nunca some da lista. */
  contas: { id: string; label: string; tipo_conta?: string | null }[];
  contaId: string;
  onContaChange: (id: string) => void;
  /** Recarrega a lista do mês depois de gravar. */
  onImportado?: () => void;
  /** O "Ver importações (N)" que vive na mesma linha, montado por quem tem o modal. */
  acoes?: React.ReactNode;
  /** CONC-PAINEL-02 — o extrato arrastado no painel da conta: a prévia abre com ele (o mesmo caminho do "Escolher arquivo"); nada grava
   *  antes do "Importar". `aoUsarArquivoInicial` avisa que foi lido (quem passou o arquivo o esquece). */
  arquivoInicial?: File | null;
  aoUsarArquivoInicial?: () => void;
}

/**
 * O que o "Importar Banco" aceita — UI-ARRASTAR-ARQUIVO-01b. O dono do aceite julga pela extensão (o OFX e o CSV quase nunca
 * chegam com tipo próprio); o que o arquivo É de verdade quem diz é `detectarTipoArquivo`, lendo o conteúdo, depois.
 * ⚠ SEM `tamanhoMaxBytes`: os importadores nunca tiveram limite, e nenhum foi inventado (Gabriel, 05/10).
 */
/** O que a ÁREA diz quando o detector (ou o leitor) recusa: a frase inteira vai ao lado, na linha. */
const ARQUIVO_RECUSADO = 'Arquivo recusado';
const TIPOS_DO_IMPORTAR_BANCO: readonly TipoDeArquivo[] = ['ofx', 'xlsx', 'xls', 'csv', 'txt'];
const REGRA_DO_IMPORTAR_BANCO: RegraDeAceite = {
  tipos: TIPOS_DO_IMPORTAR_BANCO,
  frases: { tipo: fraseDeFormatoNaoAceito(TIPOS_DO_IMPORTAR_BANCO) },
};

export function ImportarBancoInline({ contas, contaId, onContaChange, onImportado, acoes, arquivoInicial = null, aoUsarArquivoInicial }: Props) {
  /* UI-ARRASTAR-ARQUIVO-01b — o que o DETECTOR (conteúdo) ou o leitor recusam aparece NA ÁREA, não em toast. */
  const [recusaDoArquivo, setRecusaDoArquivo] = useState<string | null>(null);
  /* FIN-LR-SYNC-01 passo b — o modal novo do Lucro Rural; o importador antigo (planilha) segue como está. */
  const [lrAberto, setLrAberto] = useState(false);
  const { clienteAtual } = useCliente();
  const { preview, loading, gerarPreview, gerarPreviewDaFonte, confirmarImportacao, reset,
    toggleImportar, marcarTodasImportaveis } = useImportacaoExtrato();
  const [arquivo, setArquivo] = useState<File | null>(null);
  /* OPENFINANCE-P3b — a prévia que veio do BANCO ("Buscar do banco"), não de um arquivo: o nome do lote e a frase do corte. */
  const [origemBanco, setOrigemBanco] = useState<{ nome: string; corte: string } | null>(null);
  /* OF-TRAZER-DO-BANCO-01 — a conta ligada ao Open Finance (só o admin no piloto), o "Conferir um período" e os "Bancos conectados" do ⋯ */
  const { ligada, itemId, provedor, permitidaId } = useContaLigadaAoBanco(contaId);
  const [pedidoConferir, setPedidoConferir] = useState(0);
  const [pedidoOF, setPedidoOF] = useState<PedidoOpenFinance | null>(null);
  const [situacaoDaConferencia, setSituacaoDaConferencia] = useState<ItemDoBanco | null>(null);
  const [gravando, setGravando] = useState(false);
  /* PR-CONC-IMPORT-BANCO-01B — o RESULTADO da gravação, escrito ao lado do botão (UX-TOAST-01), não em toast: o erro no
     rodapé da prévia, junto do "Importar N" (a prévia fica, para tentar de novo); o sucesso na linha do "Escolher
     arquivo", que é o que sobra na tela depois de gravar. Some ao escolher outro arquivo. */
  const [resultado, setResultado] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null);
  /**
   * O tipo do arquivo escolhido — B-36, o hub.
   *
   * ⚠ QUATRO FORMATOS, UM LUGAR. Antes o operador tinha de saber de antemão em
   * qual tela cada arquivo entrava: extrato aqui, planilha num item de menu,
   * custeio noutro. O arquivo é que diz o que é; a tela roteia.
   * ⚠ CONCENTRAÇÃO, NÃO UNIFORMIDADE: cada formato desagua no fluxo que já tem —
   * o extrato confirma em lote, o custeio abre o modal linha a linha. Uniformizar
   * seria inventar comportamento que nenhum deles pediu.
   */
  const [tipo, setTipo] = useState<TipoArquivoImport | null>(null);

  const escolher = async (a: File) => {
    setResultado(null);
    setRecusaDoArquivo(null);
    /* ⚠ SÓ O COMEÇO DO ARQUIVO É LIDO PARA DETECTAR: as âncoras do custeio e a
       tag do OFX vivem no topo, e ler um extrato inteiro em memória só para
       decidir o tipo seria caro à toa. O parser do fluxo escolhido lê o resto. */
    /* ⚠ `.text()` DECODIFICA SEMPRE COMO UTF-8, e o relatório de custeio vem em
       cp1252: os acentos viravam U+FFFD, "Família:" não casava com a âncora e o
       arquivo era mandado para o motor do extrato, que respondia "não está num
       layout reconhecido". `decodeTxtParcial` é a mesma decisão que o parser do
       custeio já tomava para o arquivo inteiro — faltava tomá-la aqui, onde se
       escolhe o caminho. */
    const cabeca = a.name.toLowerCase().endsWith('.xlsx') || a.name.toLowerCase().endsWith('.xls')
      ? ''
      : decodeTxtParcial(await a.slice(0, 64_000).arrayBuffer());
    const { tipo: t, aviso } = detectarTipoArquivo(a.name, cabeca);
    if (!t) {
      /* ⚠ O AVISO NOMEIA O QUE PARECE SER. "Formato não reconhecido" manda o
         operador adivinhar; "isto parece um relatório de custeio" diz o que
         fazer a seguir. */
      setRecusaDoArquivo(aviso ?? 'Formato não reconhecido.');
      return;
    }
    setTipo(t);
    setArquivo(a);
    /* Excel e custeio têm fluxo próprio e não passam pelo motor do extrato. */
    if (t !== 'ofx' && t !== 'csv-extrato') return;
    try { await gerarPreview({ arquivo: a, contaBancariaId: contaId }); }
    catch (e) { setRecusaDoArquivo(e instanceof Error ? e.message : 'Falha ao ler o arquivo.'); setArquivo(null); setTipo(null); }
  };

  const cancelar = () => { reset(); setArquivo(null); setTipo(null); setOrigemBanco(null); };

  /* OPENFINANCE-P3b — a fonte do banco entra na MESMA prévia do arquivo (gerarPreviewDaFonte → hash, dedupe, "Importar N"). */
  /* devolve a frase da falha (o passo 2 do modal a mostra) ou nulo */
  const doBanco = async (fonte: FonteDoExtrato, nome: string, corte: string): Promise<string | null> => {
    setResultado(null); setRecusaDoArquivo(null); setArquivo(null); setTipo(null);
    try { await gerarPreviewDaFonte({ fonte, contaBancariaId: contaId }); setOrigemBanco({ nome, corte }); return null; }
    catch (e) { return e instanceof Error ? e.message : 'Não consegui montar a prévia do banco.'; }
  };

  /* devolve verdadeiro quando gravou (o modal do "Trazer do banco" fecha; o resultado fica na linha) */
  const importar = async (): Promise<boolean> => {
    const nomeDoLote = arquivo?.name ?? origemBanco?.nome ?? null;
    if (!nomeDoLote || !preview) return false;
    setGravando(true);
    try {
      /* ⚠ O FORMATO GRAVADO É O QUE O PARSER USOU, não o que esta tela supôs.
         Enquanto só havia OFX aqui, o literal era verdadeiro; com o CSV entrando
         pelo mesmo botão, ele viraria mentira gravada em `tipo_arquivo`. O hook
         já detecta e devolve — a resposta certa é ler dele, não redecidir. */
      const r = await confirmarImportacao({ contaBancariaId: contaId, nomeArquivo: nomeDoLote, formato: preview.formato });
      const original = origemBanco ? null : arquivo;
      setResultado({ tipo: 'ok', texto: r.mensagem });
      cancelar();
      if (r.inseridos > 0) onImportado?.();
      /* CONC-PAINEL-ARQUIVOS-01 (b, lote 115620) — o ARQUIVO ORIGINAL vai ao `fin-documentos` depois de a importação gravar (o painel da
         conta passa a ter Ver/Baixar dele). Nunca desfaz a importação: falhou = a frase ao lado do resultado. O do Open Finance não tem arquivo. */
      if (original && r.importacaoId && clienteAtual?.id) {
        const falha = await guardarOriginalDaImportacao({ clienteId: clienteAtual.id, contaId, importacaoId: r.importacaoId, arquivo: original });
        if (falha) setResultado({ tipo: 'ok', texto: `${r.mensagem} · ${falha}` });
      }
      return true;
    } catch (e) {
      /* A recusa e a falha chegam autorais do hook (ErroUsuarioSeguro); a prévia fica para tentar de novo. */
      setResultado({ tipo: 'erro', texto: e instanceof Error ? e.message : 'Não foi possível gravar o extrato. Nada foi gravado.' });
      return false;
    } finally {
      setGravando(false);
    }
  };

  /* CONC-PAINEL-02 — o extrato arrastado no painel da conta entra pelo MESMO `escolher` do "Escolher arquivo" (detectar, ler, prévia);
     só depois de a conta estar escolhida (o painel a escolhe junto). */
  useEffect(() => {
    if (!arquivoInicial || !contaId) return;
    aoUsarArquivoInicial?.();
    void escolher(arquivoInicial);
  }, [arquivoInicial, contaId]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ⚠ UM COMPONENTE SÓ DE SELETOR DE CONTA — 133g item 9. Este dropdown montava a lista à
     mão (chamando `agruparContasPorTipo` direto) enquanto o `ContaBancariaSelect` fazia o
     MESMO agrupamento por dentro, com outro rótulo de grupo: dois vocabulários para as
     mesmas gavetas, na mesma tela. A regra agora é uma — quem agrupa é o componente.
     ⚠ O `label` DO CALLER VIRA `nome_conta`: esta tela já resolve o rótulo (`getContaLabel`)
     antes de passar a lista, e o componente exibe `nome_exibicao || nome_conta`. Sem
     `nome_exibicao`, o rótulo pronto do caller é o que aparece — sem reescrever regra de
     nome em dois lugares. */
  const seletor = (
    <div className="w-[190px]">
      <ContaBancariaSelect
        /* ⚠ A SENTINELA `__none__` FICA, e não é sobra do código antigo: `value=""` faria o
           Radix tratar o Select como NÃO-CONTROLADO, e voltar de uma conta para "todas"
           deixaria a escolha anterior na tela. Um valor sem item correspondente é
           controlado e mostra o placeholder — que é exatamente o comportamento de antes. */
        value={contaId || '__none__'}
        onValueChange={v => onContaChange(v === '__none__' ? '' : v)}
        contas={contas.map(c => ({
          id: c.id, nome_conta: c.label, nome_exibicao: null, tipo_conta: c.tipo_conta ?? null,
        }))}
        placeholder="Conta"
        className="h-7 text-xs"
      />
    </div>
  );

  return (
    <div className="space-y-2">
      {/* ⚠ O INPUT ESCONDIDO DESCEU PARA O FIM — PR-SISTEMA-BARRA-COMPACTA-01, e são 8px de
          altura que ninguém decidiu dar. `space-y-2` aplica `margin-top` do SEGUNDO filho em
          diante; com o input `hidden` ocupando a primeira posição, a linha do seletor era a
          segunda e ganhava 8px de margem — sobre um elemento que não ocupa espaço nenhum.
          ⚠ MEDIDO: o seletor desta aba começava a 8px do topo e o da aba Sistema a 0px, e foi
          essa diferença que o Gabriel viu na tela. Igualar por cima (dar 8px à Sistema) tiraria
          altura da Mesa, que é o que este PR veio devolver; igualar por baixo devolve os 8px às
          DUAS abas. Nada de comportamento mudou aqui: o input continua escondido e continua
          sendo o mesmo `ref`. */}

      {/* ⚠ UMA LINHA — o card de quatro linhas do legado explicava o que a prévia
          já mostra, e ocupava o topo da tela inclusive nas dezenas de vezes em
          que o operador já sabe o que é um OFX. O resto do texto virou `title`:
          continua disponível, deixa de custar altura. */}
      {/* ⚠ A LINHA DO SELETOR SÓ SAI QUANDO ALGO TOMA O LUGAR DELA: a prévia do
          extrato, ou o fluxo do Excel/custeio. Escondê-la por `tipo` sozinho
          deixaria a tela vazia entre escolher o OFX e a prévia chegar. */}
      {/* ⚠ LINHA, NÃO CARD — PR-IMPORTAR-CORPO-01. O card custava 46px (32 do mais alto + 12 de
          padding + 2 de borda) para dizer "escolha a conta e o arquivo", e essa altura saía da
          tabela de movimentos, que é a tela. A moldura não informava nada: o que está aqui já se
          entende sem borda em volta. Sem card e com os controles em 28px, a linha cai para 28px.
          ⚠ E OS 28px NÃO SÃO ESCOLHA SOLTA: é a altura do `h-7` do repo, a mesma do botão de
          voltar do cabeçalho e da régua de meses. */}
      {/* OF-TRAZER-DO-BANCO-01: com a prévia do BANCO (no modal do "Trazer do banco") a linha fica — é ela que hospeda o modal */}
      {(!preview || origemBanco) && tipo !== 'excel' && tipo !== 'custeio-txt' && (
        /* ⚠ DUAS LINHAS FIXAS — OF-IMPORTAR-BANCO-QUEBROU-01 (Gabriel 17/11 08:51). Com a conta ligada ao Open Finance os dois botões do
           banco entraram NA linha e ela estourou: as pílulas empilharam na vertical por cima da tela, o "Atualizar do Lucro Rural" foi
           empurrado e a frase de erro saiu da janela à direita. A 1000px a linha 1 já usa ~800 dos ~824 úteis SEM os botões do banco.
           Linha 1 (28px, nunca quebra): conta · arquivo · pílulas (sempre na horizontal) · Lucro Rural. Linha 2 (28px, SEMPRE reservada:
           a frase aparecer não empurra a tabela): a frase do resultado/recusa à esquerda, até duas linhas, inteira; os botões do banco
           à direita (aparecem depois da leitura da ligação e só estreitam o lugar da frase — nada anda). */
        <div className="space-y-1">
        <div className="flex h-7 flex-nowrap items-center gap-2" data-testid="linha-importar-banco">
          {seletor}
          {/* UI-ARRASTAR-ARQUIVO-01b — o botão virou a área do sistema, nos mesmos 28px: clicar ou arrastar. DUAS CAMADAS: o
              dono do aceite deixa passar pela EXTENSÃO; `detectarTipoArquivo` lê o conteúdo depois e a frase dele volta para
              a linha. Sem limite de tamanho, como sempre. Os formatos estão nas pílulas ao lado.
              ⚠ A FRASE DO DETECTOR É LONGA (pede ~620px) e a área tem 232: a área diz só "Arquivo recusado" e a frase INTEIRA
              vai para a linha 2 (Gabriel, 05/10; OF-IMPORTAR-BANCO-QUEBROU-01). */}
          <AreaDeArquivo regra={REGRA_DO_IMPORTAR_BANCO} className="h-7 w-[232px] shrink-0" testId="area-importar-banco"
            detalhe="" motivoExterno={recusaDoArquivo ? ARQUIVO_RECUSADO : null}
            desabilitado={!contaId || loading} motivoDesabilitado={contaId ? 'Lendo o arquivo…' : 'Escolha a conta primeiro'}
            onArquivos={([a]) => { if (a) void escolher(a); }} />
          {/* ⚠ QUATRO PÍLULAS NO LUGAR DO PARÁGRAFO — 133b. O texto dizia o que cada
              formato faz e ocupava três linhas da largura útil em TODA abertura da aba,
              inclusive nas dezenas em que o operador já sabe. A informação não some: cada
              pílula é o formato, e a explicação de uma linha mora no `title` dela e no "?".
              ⚠ SEM `flex-wrap` (OF-IMPORTAR-BANCO-QUEBROU-01): faltando largura elas empilhavam POR CIMA da tela. */}
          <span className="flex flex-none flex-nowrap items-center gap-1" data-testid="pilulas-importar-banco">
            {FORMATOS.map((f) => (
              <span key={f.ext} title={f.dica}
                className="cursor-help whitespace-nowrap rounded border border-border bg-muted/60 px-1.5 py-[1px] tabular-nums text-[10px] leading-tight text-muted-foreground">
                {f.ext}
              </span>
            ))}
            <span
              title={FORMATOS.map((f) => `${f.ext} — ${f.dica}`).join('\n')}
              className="flex h-[15px] w-[15px] cursor-help items-center justify-center rounded-full border border-border text-[9px] font-semibold text-muted-foreground">
              ?
            </span>
          </span>
          <div className="min-w-0 flex-1" />
          {/* CONC-PAINEL-ARQUIVOS-01 (D3, Gabriel 23/11) — o card "Atualizar do Lucro Rural" SAIU da linha; a porta do
              `AtualizarLucroRuralDialog` (FIN-LR-SYNC-01 passo b) é este menu ⋯, em lugar reservado (28px, shrink-0). */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="outline" size="sm" className="h-7 w-7 shrink-0 p-0 text-[13px]" data-testid="menu-importar-banco"
                title="Mais: Atualizar do Lucro Rural" aria-label="Mais ações do Importar banco">⋯</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-[300px]">
              {/* OF-TRAZER-DO-BANCO-01 — o que saiu da linha: conferir um período (só leitura) e os bancos conectados (reconectar, escolher contas) */}
              {ligada && contaId && (
                <>
                  <DropdownMenuItem onSelect={() => setPedidoConferir((n) => n + 1)} data-testid="menu-conferir-periodo" className="flex-col items-start gap-0">
                    <span>{ITEM_CONFERIR.titulo}</span><span className="text-[9.5px] text-muted-foreground">{ITEM_CONFERIR.sub}</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => setPedidoOF({ tipo: 'lista' })} data-testid="menu-bancos-conectados" className="flex-col items-start gap-0">
                    <span>{ITEM_BANCOS.titulo}</span><span className="text-[9.5px] text-muted-foreground">{ITEM_BANCOS.sub}</span>
                  </DropdownMenuItem>
                </>
              )}
              <DropdownMenuItem onSelect={() => setLrAberto(true)} data-testid="abrir-atualizar-lr">Atualizar do Lucro Rural</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          {/* montado SÓ aberto: os leitores dele (cliente, fazendas, plano) não rodam a cada abertura da aba */}
          {lrAberto && <AtualizarLucroRuralDialog open onOpenChange={setLrAberto} />}
          {ligada && contaId && clienteAtual?.id && (
            <>
              <ConferirComOBanco clienteId={clienteAtual.id} contaId={contaId} pedido={pedidoConferir} aoFrase={setResultado} aoSituacao={setSituacaoDaConferencia} />
              <OpenFinanceDoAdmin clienteId={clienteAtual.id} pedido={pedidoOF} onFechar={() => setPedidoOF(null)} />
            </>
          )}
          {acoes}
        </div>
        <div className="flex h-7 items-center gap-2" data-testid="linha-importar-banco-frase">
          {/* a frase: a recusa do arquivo, o resultado da importação ou a recusa do "Buscar/Conferir do banco" — nunca em toast;
              até duas linhas (cabe a do detector, ~620px), o texto inteiro também no `title` */}
          <span className="line-clamp-2 min-w-0 flex-1 text-[10px] leading-[13px]">
            {recusaDoArquivo ? (
              <span data-testid="recusa-do-arquivo" role="alert" title={recusaDoArquivo} className="text-destructive">{recusaDoArquivo}</span>
            ) : resultado?.tipo === 'ok' ? (
              <span data-testid="resultado-importacao" title={resultado.texto} className="text-muted-foreground">{resultado.texto}</span>
            ) : resultado?.tipo === 'erro' ? (
              /* OPENFINANCE-P3b — a recusa do "Buscar do banco" (sem prévia na tela) */
              <span data-testid="resultado-busca-erro" role="alert" title={resultado.texto} className="text-destructive">{resultado.texto}</span>
            ) : null}
          </span>
          {/* OF-TRAZER-DO-BANCO-01 — só o admin, só a conta ligada ao Open Finance: a situação numa linha + "Trazer do banco" (shrink-0, à
              direita); a prévia do banco abre no modal dele, a mesma do arquivo */}
          {/* OF-TECNOSPEED-F5c — a conta ligada pela TecnoSpeed abre o "Trazer do banco" dela (assíncrono), no MESMO lugar e com a MESMA prévia */}
          {contaId && ligada && provedor === 'tecnospeed' && permitidaId && (
            <span className="flex shrink-0 items-center gap-2">
              <TrazerDaTecnoSpeed contaId={contaId} contaNome={contas.find((c) => c.id === contaId)?.label ?? ''} permitidaId={permitidaId}
                desabilitado={loading || (!!preview && !origemBanco)}
                previa={origemBanco && preview ? { movimentos: preview.movimentos, novosParaSalvar: preview.novosParaSalvar } : null}
                gravando={gravando} erroDaGravacao={origemBanco && resultado?.tipo === 'erro' ? resultado.texto : null}
                aoFonte={doBanco} aoGravar={importar} aoCancelar={() => { setResultado(null); cancelar(); }} />
            </span>
          )}
          {contaId && ligada && provedor !== 'tecnospeed' && (
            <span className="flex shrink-0 items-center gap-2">
              <TrazerDoBanco contaId={contaId} contaNome={contas.find((c) => c.id === contaId)?.label ?? ''} itemId={itemId}
                desabilitado={loading || (!!preview && !origemBanco)}
                previa={origemBanco && preview ? { movimentos: preview.movimentos, novosParaSalvar: preview.novosParaSalvar } : null}
                gravando={gravando} erroDaGravacao={origemBanco && resultado?.tipo === 'erro' ? resultado.texto : null}
                aoFonte={doBanco} aoGravar={importar} aoCancelar={() => { setResultado(null); cancelar(); }} aoFrase={setResultado}
                aoReconectar={(id) => setPedidoOF({ tipo: 'reconectar', itemId: id })} situacaoExterna={situacaoDaConferencia} />
            </span>
          )}
        </div>
        </div>
      )}

      {/* ⚠ CADA FORMATO NO SEU FLUXO, INLINE — o padrão da prévia do OFX. O
          Excel monta a tela da Importação de Lançamentos (com de-para, dedup e
          modo update por ID); o custeio monta a prévia dele, que grava linha a
          linha pelo modal. Nenhum dos dois foi reescrito: são os motores que já
          existiam, agora alcançáveis daqui. */}
      {tipo === 'excel' && arquivo && (
        <div className="rounded-lg border border-border bg-card p-2">
          <div className="mb-1.5 flex items-center gap-2">
            <span className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
              Planilha de lançamentos
            </span>
            <span className="truncate tabular-nums text-[10px]">{arquivo.name}</span>
            <div className="flex-1" />
            <Button type="button" variant="outline" size="sm" className="h-6 gap-1 px-2 text-[10px]"
              onClick={cancelar}>
              <X className="h-3 w-3" /> Trocar arquivo
            </Button>
          </div>
          {/* ⚠ O ARQUIVO DESCE — 133b. Ela tinha seletor próprio e chegava VAZIA: o
              operador escolhia a planilha aqui em cima e precisava escolhê-la de novo lá
              dentro. Agora vale o mesmo contrato do custeio (L~223): com `arquivoInicial`,
              o seletor interno some e o "Trocar arquivo" desta linha é o único caminho. */}
          <V2ImportLancamentosExcel arquivoInicial={arquivo} />
        </div>
      )}

      {tipo === 'custeio-txt' && arquivo && (
        <div className="rounded-lg border border-border bg-card p-2">
          {/* ⚠ O CABEÇALHO DA SEÇÃO TAMBÉM NÃO ROLA — CUSTEIO-TXT-02b. Ele diz de qual
              arquivo é a prévia; rolar 43 itens sem ele é conferir números sem saber de
              onde vieram. `z-30` acima do bloco de números (z-20), que gruda logo abaixo
              em `top-[30px]` — 24px de altura + os 6px do `pb-1.5` que substituiu o `mb`,
              para o próprio espaçamento ficar coberto e as linhas não aparecerem na fresta. */}
          <div className="sticky top-0 z-30 flex items-center gap-2 bg-card pb-1.5">
            {/* CONC-CUSTEIO-FONTE-01 — rótulo fixo sem caixa alta (o nome do arquivo, ao lado, fica como veio) */}
            <span className="text-[10px] font-semibold text-muted-foreground">
              Relatório de custeio
            </span>
            <span className="truncate tabular-nums text-[10px]">{arquivo.name}</span>
            <div className="flex-1" />
            <Button type="button" variant="outline" size="sm" className="h-6 gap-1 px-2 text-[10px]"
              onClick={cancelar}>
              <X className="h-3 w-3" /> Trocar arquivo
            </Button>
          </div>
          {/* A conta da régua desce para o modal: é a mesma que o operador escolheu
              acima para conciliar, e pedir de novo seria perguntar o que já foi dito. */}
          <CusteioTxtImportTab arquivoInicial={arquivo} contaBancariaId={contaId} />
        </div>
      )}

      {preview && !origemBanco && (() => {
        /* ⚠ A COLUNA DA CAIXA SÓ APARECE QUANDO HÁ PROVÁVEL REIMPORTAÇÃO no arquivo — e o
           "marcar todos" do cabeçalho reflete o estado real das linhas, não um estado próprio. */
        /**
         * O PERFIL DO ARQUIVO — PR-IMPORTAR-PERFIL-01. Cada cliente usa o extrato de um jeito:
         * uns lançam tudo e o OFX só confere, outros não lançam nada e o extrato vira a base.
         * A tela lê o que aconteceu e diz — sem configuração de perfil.
         *
         * ⚠ NENHUM CÁLCULO NOVO: os quatro números já existiam em `PreviewResult` e nenhuma tela
         * os mostrava. O motor de candidatos roda em toda prévia e o resultado era descartado.
         *
         * ⚠ "PROVÁVEL", E NUNCA "JÁ LANÇADO" — e a diferença foi medida, não escolhida. O score
         * do candidato COMEÇA em 70 e o limiar é 50: todo candidato viável nasce acima do corte,
         * porque para entrar na lista ele já precisou ter o MESMO VALOR (tolerância 0,01) dentro
         * de 7 DIAS. Texto e proximidade de data só levam 70 a 100. Então `matchEncontrado` quer
         * dizer "existe um lançamento com o mesmo valor por perto", não "este movimento já está
         * lançado" — o vínculo só existe depois da conciliação. Escrever "já lançado" faria o
         * operador PULAR a conferência do passo 2.
         *
         * ⚠ E A BASE É `acionaveis`, NÃO O ARQUIVO INTEIRO: os quatro são contados sobre os
         * movimentos ainda não gravados ou gravados em aberto/parcial. Por isso a frase declara o
         * recorte quando ele existe — número que não fecha na cara do operador derruba a
         * confiança em todos os outros da tela.
         */
        const provaveis = preview.matchDireto + preview.matchAgrupados;
        const acionaveis = provaveis + preview.semMatch + preview.ambiguos;
        const perfilDoArquivo = ((): string => {
          if (acionaveis === 0) return '';
          /* O recorte só aparece quando há movimentos FORA da conta — senão ele seria ruído. */
          const sujeito = acionaveis < preview.movimentos.length
            ? `Dos ${acionaveis} movimentos ainda em aberto, `
            : '';
          const virarao = preview.semMatch === 1 ? 'virará' : 'virarão';
          /* Um movimento só é caso real (conta nova, primeiro arquivo do mês) e "dos 1 movimentos"
             é o tipo de frase que faz o operador desconfiar da tela inteira. */
          const um = acionaveis === 1;
          let frase: string;
          if (provaveis === 0) {
            frase = sujeito
              ? `${sujeito}nenhum tem lançamento no sistema — o extrato vai ser a base dos lançamentos.`
              : um
                ? 'O único movimento não tem lançamento no sistema — o extrato vai ser a base dos lançamentos.'
                : `Nenhum dos ${acionaveis} movimentos tem lançamento no sistema — o extrato vai ser a base dos lançamentos.`;
          } else if (preview.semMatch === 0) {
            frase = sujeito
              ? `${sujeito}todos têm um lançamento provável no sistema — o extrato vai conferir o que já foi lançado.`
              : um
                ? 'O único movimento tem um lançamento provável no sistema — o extrato vai conferir o que já foi lançado.'
                : `Os ${acionaveis} movimentos têm um lançamento provável no sistema — o extrato vai conferir o que já foi lançado.`;
          } else if (provaveis >= preview.semMatch) {
            /* A maioria tem candidato: o verbo é CONFERIR, e o resto vira lançamento novo. */
            frase = `${sujeito || ''}${sujeito ? provaveis : `${provaveis} dos ${acionaveis} movimentos`} têm um lançamento provável no sistema — o extrato vai conferir o que já foi lançado. ${preview.semMatch} sem candidato ${virarao} lançamento novo.`;
          } else {
            /* Metade a metade, ou mais sem candidato: a frase não escolhe verbo, diz os dois lados. */
            frase = `${sujeito || ''}${sujeito ? provaveis : `${provaveis} dos ${acionaveis} movimentos`} têm um lançamento provável no sistema; ${preview.semMatch} não têm e ${virarao} lançamento novo.`;
          }
          if (preview.ambiguos > 0) {
            frase += ` · ${preview.ambiguos} com mais de um candidato ${preview.ambiguos === 1 ? 'exigirá' : 'exigirão'} escolha no passo seguinte.`;
          }
          return frase;
        })();

        /* ⚠ DATA CRESCENTE, E DENTRO DO DIA O MAIOR VALOR PRIMEIRO — PR-IMPORT-DUPLICATA-LEITURA-01.
           A ordem de antes era a FÍSICA DO ARQUIVO (não havia `sort` nenhum): parecia por data
           porque o OFX do Itaú vem assim, não porque a tela decidia. Ordenar deixa os candidatos
           a duplicata vizinhos — mesmo dia e mesmo valor caem lado a lado, que é como o olho
           confere.
           ⚠ POR VALOR ABSOLUTO, não pelo sinal: com sinal, as SAÍDAS maiores — que é por onde o
           dinheiro sai — iriam para o fim da lista, e é justamente onde se olha primeiro.
           ⚠ E ISSO CUSTA O ALINHAMENTO COM O ARQUIVO, de propósito: não dá mais para conferir
           linha a linha contra o extrato em PDF. A conferência por TOTAL, que é a que importa,
           o portão do saldo já faz sozinho no painel abaixo. */
        const movimentosOrdenados = [...preview.movimentos].sort((a, b) => {
          const da = a.data.slice(0, 10), db = b.data.slice(0, 10);
          if (da !== db) return da < db ? -1 : 1;
          return Math.abs(b.valor) - Math.abs(a.valor);
        });
        /* ⚠ TODA LINHA IMPORTÁVEL TEM CAIXA — PR-CONC-OFX-LINHA-SALDO-01. Era só a suspeita: o "novo" entrava sem o
           operador poder impedir, e foi assim que o saldo do Itaú entrou. Marcada = entra no "Importar N"; o "novo"
           nasce marcado e o "duplicado?" desmarcado (o padrão continua sendo o do hook). */
        const importaveis = preview.movimentos.filter((m) => !m.existeNoDB && !m.jaExistenteChave);
        const todasImportaveisMarcadas = importaveis.length > 0 && importaveis.every((m) => m.dupImportar !== false);
        /* ⚠ AS LINHAS DE SALDO VÊM NA LISTA, APAGADAS, na data delas — PR-CONC-OFX-LINHA-SALDO-01. O operador vê que o
           banco as mandou e que não entram; esconder daria a impressão de arquivo menor que o do banco. */
        type LinhaTabela = { tipo: 'mov'; m: (typeof preview.movimentos)[number] } | { tipo: 'saldo'; s: (typeof preview.linhasSaldo)[number] };
        const linhasTabela: LinhaTabela[] = [
          ...movimentosOrdenados.map((m): LinhaTabela => ({ tipo: 'mov', m })),
          ...preview.linhasSaldo.map((s): LinhaTabela => ({ tipo: 'saldo', s })),
        ].sort((a, b) => {
          const da = (a.tipo === 'mov' ? a.m.data : a.s.data).slice(0, 10);
          const db = (b.tipo === 'mov' ? b.m.data : b.s.data).slice(0, 10);
          if (da !== db) return da < db ? -1 : 1;
          return (a.tipo === 'saldo' ? 1 : 0) - (b.tipo === 'saldo' ? 1 : 0); // o saldo fecha o dia
        });
        const conf = preview.conferenciaSaldo;
        /* ⚠ UM ARQUIVO SÓ → A DATA DELE; VÁRIOS → A CONTAGEM. Uma data escolhida entre
           três representaria mal o conjunto, e "já no extrato (arquivo de 18/08)" seria
           falso para as outras duas. */
        const datas = [...new Set(
          preview.movimentos
            .filter((m) => m.existeNoDB && m.criadoEmExistente)
            .map((m) => (m.criadoEmExistente ?? '').slice(0, 10)),
        )];
        const origemDosExistentes = datas.length === 1
          ? ` (arquivo de ${brData(datas[0])})`
          : datas.length > 1 ? ` (${datas.length} arquivos)` : '';
        return (
        <div className="rounded-lg border border-border bg-card">
          {/* cabeçalho da prévia — o seletor NÃO some: saber de qual conta é o
              arquivo prestes a ser gravado é o contexto mais importante agora */}
          <div className="flex flex-wrap items-center gap-2 border-b border-border bg-muted/40 px-3 py-1.5">
            {seletor}
            <span className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Prévia</span>
            <span className="truncate tabular-nums text-[10px] text-foreground">{arquivo?.name ?? origemBanco?.nome}</span>
            <div className="flex-1" />
            <Badge className="h-5 gap-1 px-1.5 text-[9px]">
              <CheckCircle2 className="h-2.5 w-2.5" />
              {preview.novosParaSalvar} novo{preview.novosParaSalvar === 1 ? '' : 's'}
            </Badge>
            {/* ⚠ "JÁ EXISTE" ASSUSTAVA SEM INFORMAR — parte C. O operador lia como "o
                sistema já lançou isto" e parava a importação; o fato é outro e é banal: a
                linha já está no extrato, veio de um arquivo anterior, e não será duplicada.
                Dizer QUANDO transforma o susto em informação. */}
            {/* ⚠ O NÚMERO DO MEIO — PR-IMPORT-REIMPORTACAO-01. Ele fica ENTRE o novo e o já
                existente porque é isso que ele é: nem um nem outro, e a decisão é do operador.
                O contador de "novos" à esquerda sobe conforme ele marca as caixas, então o
                botão de gravar sempre diz quantos vão entrar de verdade. */}
            {preview.suspeitasForaDaImportacao > 0 && (
              <Badge variant="secondary" className="h-5 border-warning/40 bg-warning/15 px-1.5 text-[9px] text-warning"
                title="Movimentos com a mesma data e o mesmo valor de linhas que já estão no extrato, e com histórico parecido ou documento igual. Por segurança NÃO entram; marque na lista o que for movimento novo mesmo.">
                {preview.suspeitasForaDaImportacao} duplicado?
              </Badge>
            )}
            {/* P140 — a GÊMEA de outro arquivo: o banco reescreveu a linha (texto E documento). Contador próprio, fora do "duplicado?"; por
                padrão não entra (D1), e a caixa da linha decide. */}
            {preview.gemeas > 0 && (
              <Badge variant="secondary" className="h-5 border-amber-400/60 bg-amber-50 px-1.5 text-[9px] text-amber-800"
                data-testid="importar-gemeas"
                title={`${preview.gemeas === 1 ? 'Esta linha parece repetida' : 'Estas linhas parecem repetidas'} de um arquivo anterior: o mesmo valor de uma linha que já está no extrato e que o arquivo novo não traz — o banco mudou o texto ou o documento, ou a data (o Open Finance usa a data da transação; o arquivo, a contábil: até 3 dias úteis). Por segurança NÃO entram; marque na lista o que for movimento novo mesmo.`}>
                {preview.gemeas} {preview.gemeas === 1 ? 'parece repetida' : 'parecem repetidas'} de um arquivo anterior (o banco mudou o texto, o documento ou a data)
              </Badge>
            )}
            {preview.existentesNoBanco > 0 && (
              <Badge variant="secondary" className="h-5 px-1.5 text-[9px]"
                title="Estas linhas já estão no extrato; não serão duplicadas.">
                {preview.existentesNoBanco} já no extrato{origemDosExistentes}
              </Badge>
            )}
          </div>

          {/* ⚠ O QUE O BANCO DECLAROU — e agora declara mesmo: FIN-OFX-LEDGERBAL-PARSER-01
              fez o `parseOFX` ler `LEDGERBAL/BALAMT` + `DTASOF`, que ele descartava.
              O número é do BANCO, atravessou o motor sem transformação e existe para
              ser comparado com o que a casa apurou — é a única conferência da
              prévia que confere com alguém de fora.
              ⚠ O TRAÇO CONTINUA SENDO TRAÇO quando o arquivo não traz a tag. Somar os
              movimentos aqui daria um número que bate consigo mesmo e não confere
              nada — pior que o vazio, porque parece conferência. */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 border-b border-border px-3 py-2 sm:grid-cols-4">
            {/* ⚠ O PERÍODO DECLARADO GANHA DO DERIVADO — carona da rodada 2. O
                arquivo diz de quando até quando ele cobre (`DTSTART`/`DTEND`);
                o primeiro e o último movimento só coincidem com isso quando o
                mês começa e termina com lançamento. Sem a tag, cai para os
                movimentos, que é o que se sabe. */}
            <Campo rotulo="Período">
              <span title={preview.periodoDeclaradoInicio || preview.periodoDeclaradoFim
                ? 'Período declarado pelo próprio arquivo (tags DTSTART e DTEND).'
                : 'O arquivo não declara período — este vem do primeiro e do último movimento lidos.'}>
                {periodoDoArquivo(preview)}
              </span>
            </Campo>
            <Campo rotulo="Movimentos">
              {preview.movimentos.length}
              {preview.linhasSaldo.length > 0 && (
                <span className="text-muted-foreground" title="Linhas de SALDO que o banco mandou como movimento — não entram na importação.">
                  {' '}+ {preview.linhasSaldo.length} de saldo
                </span>
              )}
            </Campo>
            <Campo rotulo="Saldo declarado pelo banco">
              {preview.saldoDeclarado == null ? (
                <span title="Este arquivo não traz a tag LEDGERBAL — o banco não declarou saldo nele. O traço é ausência, não zero: somar os movimentos daria um número nosso, não o do banco.">—</span>
              ) : (
                <span title="Tag LEDGERBAL/BALAMT do arquivo — o saldo contábil que o próprio banco afirma. Não é a soma dos movimentos acima nem o saldo gerencial da casa.">
                  {formatMoeda(preview.saldoDeclarado)}
                </span>
              )}
            </Campo>
            <Campo rotulo="Na data de">
              {preview.saldoDeclaradoData == null ? (
                <span title="Vem junto do saldo declarado (tag DTASOF). Sem LEDGERBAL no arquivo, não há data.">—</span>
              ) : (
                <span title="Tag LEDGERBAL/DTASOF — a data a que o saldo declarado se refere. Pode não ser o último dia do período acima.">
                  {brData(preview.saldoDeclaradoData)}
                </span>
              )}
            </Campo>
          </div>

          {/* ⚠ O SALDO DO EXTRATO CONFERE O DECLARADO — PR-CONC-OFX-LINHA-SALDO-01. A última linha de saldo que o banco
              mandou (data + valor) contra o `LEDGERBAL`. Só informa: não grava nada, e o saldo manual da conta continua
              soberano. Sem um dos dois lados, diz qual falta — nunca "confere" por ausência. */}
          {conf.ultimo && (
            <div className="border-b border-border px-3 py-1 text-[10px] text-muted-foreground" data-testid="conferencia-saldo">
              Saldo do extrato em {brData(conf.ultimo.data)}: <span className="tabular-nums text-foreground">{formatMoeda(conf.ultimo.valor)}</span>
              {' · '}
              {conf.confere === null ? 'sem saldo declarado no arquivo para conferir'
                : conf.confere ? <span className="text-success">confere com o saldo declarado</span>
                : <span className="text-warning">diverge do saldo declarado em {formatMoeda(conf.diferenca ?? 0)}</span>}
            </div>
          )}

          {/* ⚠ ALTURA RESERVADA, MESMO VAZIA — Lei de Estabilidade Visual. A frase muda de tamanho
              com o arquivo (dois dígitos viram três, o caso curto vira o longo) e some quando não
              há nada acionável; sem o `min-h` a tabela subiria e desceria entre um arquivo e
              outro. `truncate` mantém UMA linha sempre, e o texto inteiro fica no `title`. */}
          <div className="min-h-[18px] truncate px-3 pt-1 text-[10px] leading-tight text-muted-foreground"
            title={perfilDoArquivo || undefined}>
            {perfilDoArquivo}
          </div>

          {/* linha a linha, com o que já existe apagado */}
          <div className="max-h-[320px] overflow-auto">
            <table className="w-full border-collapse text-[11px]">
              <thead className="sticky top-0 z-10 bg-muted/60">
                <tr>
                  <Th className="text-left">Data</Th>
                  <Th className="text-left">Descrição</Th>
                  <Th className="text-left">Doc</Th>
                  <Th className="text-right">Valor</Th>
                  <Th className="text-center">Situação</Th>
                  {/* ⚠ A COLUNA EXISTE SEMPRE — PR-CONC-OFX-LINHA-SALDO-01 (antes só com suspeita). Toda linha
                      importável se marca e se desmarca aqui, e o "Importar N" conta o que está marcado. */}
                  <Th className="text-center">
                    <label className="flex cursor-pointer items-center justify-center gap-1"
                      title="Marcar ou desmarcar todas as linhas que podem entrar na importação.">
                      <input type="checkbox" className="h-3 w-3" aria-label="Importar todas"
                        checked={todasImportaveisMarcadas} disabled={importaveis.length === 0}
                        onChange={(e) => marcarTodasImportaveis(e.target.checked)} />
                      importar
                    </label>
                  </Th>
                </tr>
              </thead>
              <tbody>
                {linhasTabela.map((linha, i) => {
                  if (linha.tipo === 'saldo') {
                    const s = linha.s;
                    return (
                      <tr key={`saldo-${s.data}-${s.documento ?? i}-${i}`} className="border-b border-border/60 opacity-45" data-testid="linha-saldo">
                        <td className="whitespace-nowrap px-2 py-0.5 tabular-nums">{brData(s.data)}</td>
                        <td className="max-w-[280px] truncate px-2 py-0.5" title={s.descricao}>{s.descricao}</td>
                        <td className="px-2 py-0.5 tabular-nums text-muted-foreground">{s.documento ?? '—'}</td>
                        <td className="whitespace-nowrap px-2 py-0.5 text-right font-medium tabular-nums text-muted-foreground">{formatMoeda(s.valor)}</td>
                        <td className="px-2 py-0.5 text-center">
                          <span className="rounded bg-muted px-1 py-0 text-[9px] font-semibold uppercase text-muted-foreground"
                            title="Linha de SALDO que o banco mandou como movimento. Não entra na importação; o último saldo confere o declarado.">
                            saldo do banco · não importa
                          </span>
                        </td>
                        <td />
                      </tr>
                    );
                  }
                  const m = linha.m;
                  const repetido = m.existeNoDB || !!m.jaExistenteChave;
                  /* ⚠ APAGADA ENQUANTO NÃO FOR MARCADA: a provável reimportação não entra, então
                     ela se parece com o que já existe — e volta ao normal quando o operador diz
                     que é movimento novo. */
                  const suspeita = m.dupClassificacao ?? null;
                  /* Desmarcada (suspeita no padrão, ou "novo" que o operador tirou): apagada, como o que não entra. */
                  const suspeitaFora = !repetido && m.dupImportar === false;
                  const chave = `${m.data}-${m.documento ?? i}-${i}`;
                  return (
                    <Fragment key={chave}>
                    <tr className={cn((repetido || suspeitaFora) && 'opacity-45',
                      /* ⚠ A BORDA DE BAIXO SAI QUANDO HÁ LINHA DO PAR: ela pertence ao CONJUNTO
                         (movimento + par), e riscar entre os dois separaria o que é uma coisa só. */
                      suspeita ? '' : 'border-b border-border/60')}>
                      <td className="whitespace-nowrap px-2 py-0.5 tabular-nums">{brData(m.data)}</td>
                      <td className="max-w-[280px] truncate px-2 py-0.5" title={m.descricao}>{m.descricao || '—'}</td>
                      <td className="px-2 py-0.5 tabular-nums text-muted-foreground">{m.documento ?? '—'}</td>
                      <td className={cn('whitespace-nowrap px-2 py-0.5 text-right font-medium tabular-nums',
                        m.valor < 0 ? 'text-destructive' : 'text-success')}>
                        {formatMoeda(m.valor)}
                      </td>
                      <td className="px-2 py-0.5 text-center">
                        {/* ⚠ TRÊS ESTADOS — PR-IMPORT-REIMPORTACAO-01. O do meio PERGUNTA, e a
                            interrogação é o ponto: o sistema não tem como saber se aquilo é o
                            mesmo movimento com documento novo ou um pagamento igual repetido no
                            mesmo dia. Afirmar qualquer um dos dois seria prometer certeza que
                            não existe; perguntar devolve a decisão a quem sabe. */}
                        {/* ⚠ UM SELO, TRÊS GRAUS — PR-IMPORT-DUPLICATA-UNIFICA-01. A régua é a
                            suspeita por SEMELHANÇA, e o grau diz de quanta certeza se trata:
                            FORTE é o mesmo documento (o banco reenviou a mesma linha), duplicado?
                            é texto parecido com documento diferente, e "mesmo dia e valor" é só a
                            coincidência de data e valor — que na pecuária é rotina.
                            ⚠ O `title` MOSTRA O PAR, que o motor já guardava e ninguém exibia: é
                            o lado a lado que faltou quando "RESGATE CDB" entrou duplicando
                            "INT RESGATE CDB" na Vera Ligia. */}
                        <span className={cn('rounded px-1 py-0 text-[9px] font-semibold uppercase',
                          repetido ? 'bg-muted text-muted-foreground'
                            : suspeita === 'FORTE' ? 'bg-destructive/15 text-destructive'
                            : suspeita === 'PROVAVEL' ? 'bg-warning/15 text-warning'
                            : suspeita === 'GEMEA' ? 'bg-amber-100 text-amber-800'
                            : suspeita ? 'bg-muted text-muted-foreground'
                            : 'bg-success/15 text-success')}
                          data-testid={suspeita === 'GEMEA' ? 'selo-gemea' : undefined}
                          title={repetido ? 'esta linha já está no extrato; não será duplicada'
                            : suspeita === 'GEMEA'
                              ? tituloDaGemea({ descricao: m.dupExistenteDescricao ?? null, documento: m.dupExistenteDocumento ?? null,
                                  arquivo: m.dupExistenteArquivo ?? null, gravadaEm: m.dupExistenteGravadoEm ?? null,
                                  conciliada: !!m.dupExistenteConciliado, importar: m.dupImportar !== false, outraData: m.dupOutraData ?? null })
                            : suspeita
                              ? `${m.dupResumo ?? ''}\nJá no extrato: ${m.dupExistenteDescricao ?? '—'}${m.dupExistenteDocumento ? ` (doc ${m.dupExistenteDocumento})` : ''}.${m.dupImportar === false ? '\nNão será importado — marque se for movimento novo mesmo.' : '\nSerá importado — desmarque se for repetição.'}`
                              : undefined}>
                          {repetido
                            ? (m.criadoEmExistente ? `já importado ${brData(m.criadoEmExistente.slice(0, 10))}` : 'já no extrato')
                            : suspeita === 'FORTE' ? 'mesmo documento'
                            : suspeita === 'PROVAVEL' ? 'duplicado?'
                            : suspeita === 'GEMEA' ? (m.dupOutraData ? 'repetida? outra data' : 'repetida?')
                            : suspeita ? 'mesmo dia e valor'
                            : 'novo'}
                        </span>
                      </td>
                      <td className="px-2 py-0.5 text-center">
                        {!repetido && (
                          <input type="checkbox" className="h-3 w-3 cursor-pointer" aria-label={`Importar ${m.descricao || 'movimento'}`}
                            checked={m.dupImportar !== false}
                            onChange={() => toggleImportar(m.hash)}
                            title={suspeita ? 'Importar esta linha assim mesmo — é movimento novo, não repetição.'
                              : 'Desmarque para esta linha não entrar na importação.'} />
                        )}
                      </td>
                    </tr>
                    {/* ⚠ O PAR NA PRÓPRIA LINHA, E NÃO SÓ NO HOVER — PR-IMPORT-DUPLICATA-LEITURA-01.
                        O selo acusava sem mostrar a prova: para saber POR QUE a linha foi marcada,
                        o operador tinha de passar o mouse uma a uma. Na Vera Ligia, cinco marcadas
                        e a leitura foi "não achei valores iguais" — o sistema estava certo e a tela
                        não deixava ver.
                        ⚠ SEGUNDA `<tr>` COM `colSpan`, e a escolha foi MEDIDA: pôr o par dentro da
                        célula da descrição, ou numa coluna própria, re-largava TODAS as colunas
                        (a tabela é `table-layout: auto`) — a coluna Descrição ia de 325px para
                        396px numa, e caía para 232px na outra. Atravessando a largura toda, a linha
                        do par não disputa espaço com coluna nenhuma: as seis ficam idênticas. */}
                    {suspeita && (
                      <tr className={cn('border-b border-border/60', suspeitaFora && 'opacity-45')}>
                        <td colSpan={6}
                          className="truncate px-2 pb-0.5 pt-0 pl-6 text-[9px] text-muted-foreground">
                          ↳ já no extrato: {m.dupExistenteDescricao ?? '—'}
                          {m.dupExistenteDocumento ? ` (doc ${m.dupExistenteDocumento})` : ''}
                        </td>
                      </tr>
                    )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex items-center gap-2 border-t border-border bg-accent px-3 py-2">
            <Button type="button" variant="outline" size="sm" className="h-8 gap-1 text-xs" onClick={() => { setResultado(null); cancelar(); }}>
              <X className="h-3.5 w-3.5" /> Cancelar
            </Button>
            {/* O erro da gravação mora AQUI, ao lado do botão, em até duas linhas (sem reticência; a frase inteira no `title`).
                Vazio, o slot é só o espaçador que já estava. */}
            <span data-testid="erro-importacao" title={resultado?.tipo === 'erro' ? resultado.texto : undefined}
              className="min-w-0 flex-1 text-right text-[10px] leading-tight text-destructive">
              {resultado?.tipo === 'erro' ? resultado.texto : ''}
            </span>
            {/* ⚠ O BOTÃO DIZ QUANTOS VAI GRAVAR, e desabilita com o motivo quando
                não há nada novo — a regra do botão que explica. */}
            <Button type="button" size="sm" className="h-8 gap-1.5 px-5 text-xs font-semibold"
              disabled={gravando || preview.novosParaSalvar === 0}
              title={preview.novosParaSalvar === 0 ? 'Todos os movimentos já foram importados' : undefined}
              onClick={() => { void importar(); }}>
              {gravando && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Importar {preview.novosParaSalvar}
            </Button>
          </div>
        </div>
        );
      })()}
    </div>
  );
}

/**
 * O período do arquivo: o DECLARADO quando existe, o dos movimentos quando não.
 *
 * ⚠ AS DUAS PONTAS CAEM SEPARADO. Um OFX pode trazer `DTSTART` e não `DTEND`;
 * completar a que falta com a data do movimento é melhor que descartar a que
 * veio — e a que veio continua sendo a do arquivo.
 */
function periodoDoArquivo(p: {
  movimentos: readonly { data: string }[];
  periodoDeclaradoInicio: string | null;
  periodoDeclaradoFim: string | null;
}): string {
  const datas = p.movimentos.map(m => m.data).sort();
  const ini = p.periodoDeclaradoInicio ?? datas[0] ?? null;
  const fim = p.periodoDeclaradoFim ?? datas[datas.length - 1] ?? null;
  if (!ini && !fim) return '—';
  return `${brData(ini ?? '')} – ${brData(fim ?? '')}`;
}

function Th({ children, className }: { children?: React.ReactNode; className?: string }) {
  return (
    <th className={`px-2 py-1 text-[9px] font-semibold uppercase tracking-wide text-muted-foreground ${className ?? ''}`}>
      {children}
    </th>
  );
}

function Campo({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-[9px] uppercase tracking-wide text-muted-foreground">{rotulo}</p>
      <p className="truncate text-[11px] font-medium tabular-nums text-foreground">{children}</p>
    </div>
  );
}

const brData = (iso: string) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '—');
