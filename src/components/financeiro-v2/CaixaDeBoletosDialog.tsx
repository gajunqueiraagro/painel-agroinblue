/**
 * BOLETO D3d — A CAIXA DE BOLETOS E NOTAS QUE CHEGARAM (mock boleto-caixa-email-v2, aprovado pelo Gabriel 18/11 07:50, "D1–D7 sim").
 *
 * ⚠ TRÊS ABAS (D1): A resolver · Resolvidos · Ignorados. Em "A resolver", um GRUPO por e-mail (os anexos juntos), os arrastados nesta
 *   sessão e os boletos guardados sem lançamento. A regra das linhas é a de `caixaPorEmail.ts` (pura, testada).
 * ⚠ VER O ARQUIVO NUM CLIQUE (D2): clicar na linha mostra o PDF ao lado (a partir de 1366 de largura) ou por cima (o
 *   `VisualizadorDeDocumento` das notas, abaixo disso). O XML sem PDF mostra o resumo da nota.
 * ⚠ A NOTA VAI PARA O CAMINHO DAS NOTAS (D3): "Lançar nota" devolve o arquivo à tela de Lançamentos (`aoLancarNota`), que abre a MESMA
 *   prévia do "+ Da nota". Sem `aoLancarNota` (a caixa aberta do Editar lançamento), a linha diz onde lançar.
 * ⚠ IGNORAR PEDE O MOTIVO (D6) e volta pelo "Ignorados"; nada se apaga.
 * ⚠ LINHA ÚNICA EM TODA TABELA (Gabriel 18/11 07:50, "muitos textos quebrados"): texto corta com "…" e o inteiro no `title`; número,
 *   valor e data nunca cortam; o cabeçalho do grupo é uma linha só (o assunto cede).
 * ⚠ VER E BAIXAR EM TODA LINHA DE ARQUIVO (Gabriel 18/11 11:59, "salvo quando a tela permitir visualizar e salvar"): nas 3 abas, a coluna
 *   👁 ⤓ — Ver abre ao lado (≥ 1366) ou por cima (o PDF no `VisualizadorDeDocumento`; o XML sem PDF, o resumo da nota); Baixar salva o
 *   arquivo com o nome de origem (a linha com XML + PDF pergunta qual, no menu da casa). Os guardados na caixa baixam o PDF deles.
 * ⚠ MODAL DE TAMANHO FIXO, UM SCROLLPORT (a tabela); a faixa, a área de soltar e o rodapé no MESMO lugar em todas as abas.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Download, Eye } from 'lucide-react';
import { EnderecoDeBoletosDialog } from './EnderecoDeBoletosDialog';
import { VisualizadorDeDocumento } from './VisualizadorDeDocumento';
import {
  MOTIVOS_DE_IGNORAR, rotuloDoMotivo, type EntradaDoEmail, type EntradaEmailApi, type MotivoDeIgnorar,
} from '@/lib/financeiro/boleto/entradaEmailApi';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Ajuda } from '@/components/ui/ajuda';
import { Segmentado } from '@/components/ui/segmentado';
import { AreaDeArquivo } from '@/components/ui/area-de-arquivo';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { TH_REGUA, TD_REGUA, TD_REGUA_NUM, TD_REGUA_TEXTO, TextoReservado } from '@/components/ui/regua-tabela';
import { TAMANHO_MAXIMO } from '@/hooks/useLancamentoDocumentos';
import { useLarguraDaJanela } from '@/hooks/useLarguraDaJanela';
import { fraseDeFormatoNaoAceito, type RegraDeAceite } from '@/lib/arquivo/aceitarArquivo';
import { cn } from '@/lib/utils';
import { useCaixaDeBoletos, type LeituraDaCaixa, type LerArquivoDaCaixa, type VinculoApi } from '@/hooks/useCaixaDeBoletos';
import { FolhaDaCaixaDialog } from './FolhaDaCaixaDialog';
import { ResumoDoContadorDialog } from './ResumoDoContadorDialog';
import type { EntradaDoResumo } from '@/hooks/useResumoDaCaixa';
import { toast } from 'sonner';
import type { FolhaCaixaApi, ResumoCaixaApi } from '@/lib/folha/folhaCaixaApi';
import type { EntradaDaFolha } from '@/hooks/useFolhaDaCaixa';
import type { Divisao } from '@/lib/pdf/dividirPdf';
import type { CaixaApi, ItemDaCaixa } from '@/lib/financeiro/boleto/caixaApi';
import type { ParcelaApi } from '@/lib/financeiro/boleto/boletoDaParcela';
import { dataBR, valorBR, type Selo, type Tom } from '@/lib/financeiro/boleto/caixaDeBoletos';
import { formatarNF, formatMoeda } from '@/lib/calculos/formatters';
import { textoDaChegada, textoDoAtualizar } from '@/lib/financeiro/boleto/chegadasDaCaixa';
import { fraseDaSugestao, numeroDoNomeDoArquivo, virouDoVinculado } from '@/lib/financeiro/boleto/vincularDaCaixa';
import { lancamentosParaVincular, lancamentosPerto } from '@/lib/financeiro/boleto/vincularApi';
import { casaNaCaixa, filtrarGrupos, termoDaCaixa, textoDeNDeM } from '@/lib/financeiro/boleto/buscaDaCaixa';
import { useSugestoesDeVinculo, lidoDaLinha, numeroDoArquivoDaLinha, type SugestaoDaLinha } from '@/hooks/useSugestoesDeVinculo';
import { VincularALancamentoDialog } from '@/components/financeiro-v2/VincularALancamentoDialog';
import { FRASE_HEIC, ehFoto, paraACaixa } from '@/lib/pdf/fotoComoPdf';
import { ConfirmarAlvoDialog, MinicardDoAlvo, type LidoDaLinha, type OpcoesDoConfirmar, type PedidoDeConfirmacao } from '@/components/financeiro-v2/AlvoDaCaixa';
import { documentoDaLinha, oQueFaltou } from '@/lib/financeiro/boleto/documentoLido';
import { lerAlvos } from '@/lib/financeiro/boleto/vincularApi';
import {
  ABAS_DA_CAIXA_V2, ROTULO_DA_ACAO, boletoJaLigado, contarAResolver, nomeDoRemetente, rotuloDaAcaoNaLinha, tituloDaAcao, virouDaEntrada,
  type AbaDaCaixaV2, type Acao, type GrupoDaCaixa, type LinhaDaCaixa, type ResumoDaNota,
} from '@/lib/financeiro/boleto/caixaPorEmail';

/** PDF e XML (o boleto e a nota) e FOTO (PNG/JPG, CAIXA-IMAGEM-01: vira PDF de 1 página e o OCR lê), vários de uma vez; HEIC diz como fazer. */
export const REGRA_DA_CAIXA: RegraDeAceite = {
  tipos: ['pdf', 'xml', 'png', 'jpg'], varios: true, tamanhoMaxBytes: TAMANHO_MAXIMO,
  frases: { tipo: (a) => (a && /\.hei[cf]$/i.test(a.name) ? FRASE_HEIC : fraseDeFormatoNaoAceito(['pdf', 'xml', 'png', 'jpg'])) },
};
/** A partir desta largura da janela o arquivo aparece AO LADO da lista (abaixo, por cima). */
export const LARGURA_DO_PAINEL_AO_LADO = 1366;

const TOM: Record<Tom, string> = {
  ok: 'bg-green-100 text-green-800', ambar: 'bg-amber-100 text-amber-800', vermelho: 'bg-red-100 text-red-800',
  cinza: 'bg-gray-200 text-gray-700', azul: 'bg-blue-100 text-blue-800',
};
function SeloDaCaixa({ s }: { s: Selo }) {
  return <span className={cn('mr-1 inline-block shrink-0 rounded-[3px] px-1 text-[9.5px] font-semibold leading-[15px]', TOM[s.tom])} data-testid="selo-da-caixa">{s.texto}</span>;
}
const TH = cn(TH_REGUA, 'sticky top-0 z-10 bg-primary text-left');
const TH_NUM = cn(TH, 'text-right');
const LINHA = 'h-[19px] border-b border-border/40';
const TIPO: Record<LinhaDaCaixa['tipo'], Selo> = {
  nota: { texto: 'Nota fiscal', tom: 'azul' }, servico: { texto: 'NFS-e', tom: 'azul' }, boleto: { texto: 'Boleto', tom: 'ok' }, folha: { texto: 'Folha', tom: 'azul' }, fatura: { texto: 'Fatura', tom: 'azul' }, posicao: { texto: 'Posição', tom: 'cinza' }, guia: { texto: 'Guia', tom: 'ok' }, nada: { texto: 'Não sei', tom: 'cinza' },
  lendo: { texto: 'lendo…', tom: 'cinza' }, senha: { texto: 'Boleto?', tom: 'ambar' }, erro: { texto: 'Erro', tom: 'vermelho' },
  sem_anexo: { texto: 'Sem anexo', tom: 'cinza' }, recusado: { texto: 'Recusado', tom: 'vermelho' }, gmail: { texto: 'Gmail', tom: 'ambar' },
};
const BOTAO = 'h-[16px] shrink-0 rounded-[3px] border px-1.5 text-[9.5px] font-medium leading-[14px] disabled:opacity-50';
const BOTAO_P = cn(BOTAO, 'border-[#E7C873] bg-[#E7C873] font-semibold text-foreground hover:bg-[#D9B95F]');
const BOTAO_S = cn(BOTAO, 'border-border bg-card hover:bg-muted');
const BOTAO_X = cn(BOTAO, 'border-border bg-card text-muted-foreground hover:bg-muted');

/* ── as colunas (px medidos: a 918 o modal tem ~900 e a tabela ~880; "No sistema" é a elástica) ── */
/* CAIXA-VINCULAR-01: o "O que fazer" ganhou "Vincular…" (e "Anexar" com a sugestão única): 176 → 250 (o guardado antigo tem 4 botões);
   cedem Tipo 86→72, Arquivo 150→128 e Emitente 136→120, para o "No sistema" seguir com ~114 px a 918 */
/* Chat 11:03 (3): "Ligar a este" / "Escolher outro…" são mais largos que "Vincular"/"Vincular…": O que fazer 250 → 300; cedem Arquivo 128 → 106
   e Emitente 120 → 100 (cortam com "…" + title); o "No sistema" fica com ~106 px a 918 */
const COLS_A_RESOLVER = [72, 106, 40, 100, 76, 86, null, 300] as const;
/** Chat 11:03 (3): dois botões com o MESMO verbo confundem — o sugerido (o ligar ao alvo que a linha já mostra) é "Ligar a este" e o
 *  modal de escolher é "Escolher outro…" (o rótulo do leitor fica; a tela troca só estes) */
/* CAIXA-BOLETO-CRIA-01 D2 — o achado LONGE troca os rótulos da linha ("Ligar e mover para dd/mm", "Criar mesmo assim"): `rotuloDaAcaoNaLinha` */
const rotuloNaCaixa = (a: Acao, l: LinhaDaCaixa): string =>
  rotuloDaAcaoNaLinha(a, l) ?? (a === 'vincular_boleto' || a === 'vincular_nota' ? 'Ligar a este' : ROTULO_DA_ACAO[a]);
const ROTULO_ESCOLHER_OUTRO = 'Escolher outro…';

/** CAIXA-VINCULAR-01: o arquivo anexado a um lançamento (Resolvidos) */
const SELO_ANEXADO: Selo = { texto: 'Anexado', tom: 'ok' };
/** CAIXA-VINCULAR-01: "Vincular…" em TODA linha que tem arquivo e ainda pede gesto (a sem anexo / Gmail / recusada / lendo não têm o que anexar) */
const SEM_ARQUIVO: ReadonlySet<LinhaDaCaixa['tipo']> = new Set(['lendo', 'senha', 'sem_anexo', 'recusado', 'gmail']);
export const podeVincularALinha = (l: LinhaDaCaixa): boolean => !l.feito && l.acoes.length > 0 && !SEM_ARQUIVO.has(l.tipo);
/** o boleto/nota que o BANCO já ligou a um candidato: o "Vincular" dele manda (a sugestão nova não aparece por cima) */
const temVinculoDoBanco = (l: LinhaDaCaixa): boolean => l.acoes.includes('vincular_boleto') || l.acoes.includes('vincular_nota');
const COLS_RESOLVIDOS = [86, 190, 40, 150, 116, null, 116, 120] as const;
const COLS_IGNORADOS = [86, 190, 40, 150, 116, null, 116, 140] as const;
/** As colunas de cada tabela (o cabeçalho do grupo e a linha vazia ocupam todas). */
const N_COLUNAS = 8;
function Colunas({ larguras }: { larguras: readonly (number | null)[] }) {
  return <colgroup>{larguras.map((w, i) => <col key={i} style={w ? { width: w } : undefined} />)}</colgroup>;
}

/** Um arquivo de uma linha da caixa (uma linha de nota pode ter o XML e o PDF). */
export interface ArquivoDaLinha { fonte: string; nome: string; tipo: 'xml' | 'pdf' }

/** 👁 Ver · ⤓ Baixar — em TODA linha com arquivo. Com mais de um arquivo, o Baixar pergunta qual (menu da casa). */
function VerEBaixar({ arquivos, aoVer, aoBaixar }: { arquivos: readonly ArquivoDaLinha[]; aoVer: () => void; aoBaixar: (fonte: string) => void }) {
  const nenhum = arquivos.length === 0;
  const icone = 'inline-flex h-[16px] w-[16px] items-center justify-center rounded-[3px] text-primary hover:bg-muted disabled:opacity-30';
  return (
    <span className="flex items-center justify-center gap-0.5" onClick={(e) => e.stopPropagation()}>
      <button type="button" className={icone} disabled={nenhum} onClick={aoVer} aria-label="Ver o arquivo"
        title={nenhum ? 'sem arquivo' : 'ver o arquivo'} data-testid="ver-arquivo"><Eye className="h-3 w-3" /></button>
      {arquivos.length > 1 ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" className={icone} aria-label="Baixar" title="baixar: escolha o arquivo" data-testid="baixar-arquivo"><Download className="h-3 w-3" /></button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="max-w-[360px]">
            {arquivos.map((a) => (
              <DropdownMenuItem key={a.fonte} className="text-[10px]" title={a.nome} onSelect={() => aoBaixar(a.fonte)} data-testid="baixar-opcao">
                <span className="shrink-0 font-semibold">{a.tipo === 'xml' ? 'XML' : 'PDF'}</span><span className="min-w-0 truncate">{a.nome}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <button type="button" className={icone} disabled={nenhum} onClick={() => arquivos[0] && aoBaixar(arquivos[0].fonte)} aria-label="Baixar"
          title={nenhum ? 'sem arquivo' : `baixar ${arquivos[0]?.nome ?? ''}`} data-testid="baixar-arquivo"><Download className="h-3 w-3" /></button>
      )}
    </span>
  );
}
const TH_VER = cn(TH_REGUA, 'sticky top-0 z-10 bg-primary text-center');

function CelulaDaSenha({ nome, sugestoes, aoTentar }: { nome: string; sugestoes: string[]; aoTentar: (senha: string) => void }) {
  const [senha, setSenha] = useState('');
  return (
    <span className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
      <Input value={senha} onChange={(e) => setSenha(e.target.value)} type="password" autoComplete="new-password" name="senha-do-pdf" placeholder="senha"
        onKeyDown={(e) => { if (e.key === 'Enter') aoTentar(senha); }}
        className="h-[16px] w-[56px] px-1 text-[10px]" aria-label={`senha de ${nome}`} data-testid="senha-do-boleto" />
      {sugestoes.slice(0, 2).map((s) => (
        <button key={s} type="button" className={BOTAO_S} title="sugestão: os 5 primeiros dígitos do CPF/CNPJ de um titular"
          onClick={() => { setSenha(s); aoTentar(s); }} data-testid="sugestao-de-senha">{s}</button>
      ))}
      <button type="button" className={BOTAO_P} onClick={() => aoTentar(senha)}>abrir</button>
    </span>
  );
}

/** Os botões da linha: o 1º dourado; "Vincular" com mais de um candidato abre a escolha (menu da casa). */
/** Chat 30/11 12:15: a linha que o leitor não entendeu ("Não sei", "PDF é imagem") pode ser lida DE NOVO (o OCR de hoje; nada se duplica) */
export const podeLerDeNovo = (l: LinhaDaCaixa): boolean => (l.tipo === 'nada' || l.tipo === 'erro') && !l.feito && l.fontes.length > 0;

function AcoesDaLinha({ l, ocupado, sugestoes, aoAgir, aoTentarSenha, vinculo, aoVincular, aoAnexar, alvo, aoLerDeNovo }: {
  l: LinhaDaCaixa; ocupado: boolean; sugestoes: string[];
  aoLerDeNovo?: () => void;
  aoAgir: (a: Acao, lancamentos?: string[]) => void; aoTentarSenha: (s: string) => void;
  /** CAIXA-VINCULAR-01: a sugestão de vínculo da linha (a única exata vira "Anexar"); o modal e o anexar */
  vinculo?: SugestaoDaLinha; aoVincular?: () => void; aoAnexar?: (lancamentoId: string) => void;
  /** CAIXA-VINCULAR-01 (Gabriel 09:04): o minicard do alvo ao passar o mouse nos botões de ligar (o cliente, o lido, a leitura) */
  alvo?: { clienteId: string; lido: LidoDaLinha; carregar?: typeof lerAlvos };
}) {
  if (l.acoes.includes('senha')) return <CelulaDaSenha nome={l.arquivo} sugestoes={sugestoes} aoTentar={aoTentarSenha} />;
  const candidatos = l.previa?.ok === true && !(l.previa.jaExiste && l.previa.situacao.lancamentos.length) ? l.previa.candidatos : [];
  /* CAIXA-BOLETO-CRIA-01 (o mock aprovado 17:41): a linha com "Criar" mostra só os seus 3 botões — o "Escolher outro…" não entra (não cabe nos 300 px) */
  const podeVincular = !!aoVincular && podeVincularALinha(l) && !l.acoes.includes('criar_boleto');
  const unica = podeVincular && !l.rateio && !temVinculoDoBanco(l) ? vinculo?.unica ?? null : null;
  const anexarTitulo = unica ? `anexa ao lançamento ${fraseDaSugestao(unica).titulo} e vai para Resolvidos (desfaz em Resolvidos)` : '';
  /* o alvo de cada botão de ligar (o minicard e a confirmação leem estes ids) */
  const idsDoVincularBoleto = boletoJaLigado(l.previa) && l.previa?.ok === true ? l.previa.situacao.lancamentos.map((x) => x.id) : (candidatos[0]?.lancamentos.map((x) => x.id) ?? []);
  const idsDa = (a: Acao): string[] => (a === 'vincular_boleto' ? idsDoVincularBoleto : a === 'vincular_nota' && l.notaNoSistema?.lancamentoId ? [l.notaNoSistema.lancamentoId] : []);
  const comCard = (ids: string[], botao: JSX.Element) => (alvo && ids.length
    ? <MinicardDoAlvo key={botao.key ?? undefined} clienteId={alvo.clienteId} ids={ids} lido={alvo.lido} carregar={alvo.carregar}>{botao}</MinicardDoAlvo> : botao);
  return (
    <span className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
      {aoLerDeNovo && podeLerDeNovo(l) && (
        <button type="button" className={BOTAO_S} disabled={ocupado} onClick={aoLerDeNovo} data-testid="acao-ler-de-novo"
          title="baixa o mesmo arquivo e lê de novo (com o OCR do PDF escaneado); nada se duplica">Ler de novo</button>
      )}
      {unica && aoAnexar && comCard([unica.id], (
        <button key="anexar" type="button" className={BOTAO_P} disabled={ocupado} aria-label={anexarTitulo} onClick={() => aoAnexar(unica.id)} data-testid="acao-anexar">Ligar a este</button>
      ))}
      {l.acoes.map((a, i) => {
        const cls = i === 0 && !unica ? BOTAO_P : a === 'ignorar' ? BOTAO_X : BOTAO_S;
        /* o "Vincular…" vai logo antes do "Ignorar" — exceto quando o Ignorar é o 1º (o antigo: ele segue sendo o dourado), aí vai depois */
        const vincularAntes = podeVincular && a === 'ignorar' ? (
          <button key="vincular-a-lancamento" type="button" className={BOTAO_S} disabled={ocupado} onClick={aoVincular}
            title="escolher o lançamento para anexar este arquivo (os mais prováveis no topo; nada escolhido sozinho)" data-testid="acao-vincular-a-lancamento">{ROTULO_ESCOLHER_OUTRO}</button>
        ) : null;
        if (vincularAntes) {
          const ignorar = (
            <button key={a} type="button" className={cls} disabled={ocupado} title={tituloDaAcao(a, l)} data-testid={`acao-${a}`}
              onClick={() => aoAgir(a)}>{rotuloNaCaixa(a, l)}</button>
          );
          if (i === 0) return [ignorar, vincularAntes];
          return [vincularAntes, (
            <button key={a} type="button" className={cls} disabled={ocupado} title={tituloDaAcao(a, l)} data-testid={`acao-${a}`}
              onClick={() => aoAgir(a)}>{rotuloNaCaixa(a, l)}</button>
          )];
        }
        if (a === 'vincular_boleto' && candidatos.length > 1) {
          return (
            <DropdownMenu key={a}>
              <DropdownMenuTrigger asChild>
                <button type="button" className={cls} disabled={ocupado} title="escolha o lançamento" data-testid="acao-vincular_boleto">Vincular ▾</button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="max-w-[420px]">
                {candidatos.map((c, k) => {
                  const t = c.lancamentos.map((x) => `${x.descricao ?? '—'} · ${dataBR(x.vencimento)} · ${valorBR(x.valor)}`).join(' + ');
                  return (
                    <DropdownMenuItem key={k} className="text-[10px]" title={t} onSelect={() => aoAgir(a, c.lancamentos.map((x) => x.id))}>
                      <span className="truncate">{t}</span>
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          );
        }
        const ids = idsDa(a);
        return comCard(ids, (
          <button key={a} type="button" className={cls} disabled={ocupado} title={ids.length ? undefined : tituloDaAcao(a, l)} data-testid={`acao-${a}`}
            onClick={() => aoAgir(a, a === 'vincular_boleto' ? ids : undefined)}>
            {rotuloNaCaixa(a, l)}
          </button>
        ));
      })}
    </span>
  );
}

function LinhaAResolver({ l, selecionada, ocupado, sugestoes, arquivos, aoVer, aoBaixar, aoAgir, aoTentarSenha, vinculo, aoVincular, aoAnexar, guia, alvo, aoAbrirLancamento, aoLerDeNovo }: {
  aoLerDeNovo?: () => void;
  l: LinhaDaCaixa; selecionada: boolean; ocupado: boolean; sugestoes: string[]; arquivos: readonly ArquivoDaLinha[];
  aoVer: () => void; aoBaixar: (fonte: string) => void; aoAgir: (a: Acao, lancamentos?: string[]) => void; aoTentarSenha: (s: string) => void;
  vinculo?: SugestaoDaLinha; aoVincular?: () => void; aoAnexar?: (lancamentoId: string) => void;
  /** CAIXA-VINCULAR-01 (Chat 08:12): o boleto de arrecadação (DARF/guia) — o selo diz "Guia" */
  guia?: boolean;
  alvo?: { clienteId: string; lido: LidoDaLinha; carregar?: typeof lerAlvos };
  /** CAIXA-VINCULAR-01 (Gabriel 09:04): o "No sistema" é link — abre o lançamento */
  aoAbrirLancamento?: (id: string) => void;
}) {
  /* CAIXA-VINCULAR-01 (Gabriel 06:03): a linha mostra PARA ONDE vai — o lançamento sugerido (data, valor, status) e o porquê no title.
     Só quando o banco não achou candidato (o "Vincular" do boleto/nota de hoje manda) e a linha não é de rateio. */
  const sug = vinculo?.melhor && !l.rateio && !temVinculoDoBanco(l) && podeVincularALinha(l) ? fraseDaSugestao(vinculo.melhor) : null;
  const noSistema = sug ? { selo: { texto: sug.selo, tom: sug.tom } satisfies Selo, texto: sug.texto, titulo: sug.titulo } : l.noSistema;
  /* o lançamento que o "No sistema" mostra (o link abre ele) */
  const idDoSistema = (sug ? vinculo?.melhor?.id : null)
    ?? (l.previa?.ok === true ? (l.previa.situacao.lancamentos[0]?.id ?? l.previa.candidatos[0]?.lancamentos[0]?.id) : null)
    ?? l.notaNoSistema?.lancamentoId ?? null;
  return (
    <tr className={cn(LINHA, 'cursor-pointer hover:bg-muted/50', selecionada && 'bg-blue-50', l.antigo && 'text-muted-foreground')} onClick={aoVer}
      data-testid="linha-da-caixa" data-chave={l.chave}>
      <td className={TD_REGUA}><SeloDaCaixa s={guia ? TIPO.guia : TIPO[l.tipo]} /></td>
      {/* o title leva o texto INTEIRO da célula ("NF721-3, 4.pdf · 1 de 2") e, se o nome do arquivo é outro, ele também */}
      <td className={TD_REGUA_TEXTO} title={l.arquivoTitulo && !l.arquivo.includes(l.arquivoTitulo) ? `${l.arquivo} — ${l.arquivoTitulo}` : l.arquivo}>{l.arquivo}</td>
      <td className={TD_REGUA}><VerEBaixar arquivos={arquivos} aoVer={aoVer} aoBaixar={aoBaixar} /></td>
      <td className={TD_REGUA_TEXTO} title={l.emitente ?? undefined}>{l.emitente ?? '—'}</td>
      <td className={cn(TD_REGUA_NUM, 'text-left')}>{dataBR(l.vencimento)}</td>
      {/* NF-FORMATO-01: o valor no formatador da casa, "R$ 0.000,00" */}
      <td className={TD_REGUA_NUM}>{l.valor == null ? '—' : formatMoeda(l.valor)}</td>
      <td className={TD_REGUA} title={noSistema.titulo} data-testid="no-sistema">
        <span className="flex min-w-0 items-center">
          {noSistema.selo && <SeloDaCaixa s={noSistema.selo} />}
          {idDoSistema && aoAbrirLancamento ? (
            <button type="button" className="min-w-0 truncate text-left underline decoration-dotted underline-offset-2 hover:text-primary"
              onClick={(e) => { e.stopPropagation(); aoAbrirLancamento(idDoSistema); }} data-testid="abrir-lancamento-do-sistema">{noSistema.texto}</button>
          ) : <span className="min-w-0 truncate">{noSistema.texto}</span>}
        </span>
      </td>
      <td className={TD_REGUA}>
        <AcoesDaLinha l={l} ocupado={ocupado} sugestoes={sugestoes} aoAgir={aoAgir} aoTentarSenha={aoTentarSenha}
          vinculo={vinculo} aoVincular={aoVincular} aoAnexar={aoAnexar} alvo={alvo} aoLerDeNovo={aoLerDeNovo} />
      </td>
    </tr>
  );
}

function CabecalhoDoGrupo({ g, ocupado, aoIgnorarAntigos }: { g: GrupoDaCaixa; ocupado: boolean; aoIgnorarAntigos: () => void }) {
  const faltam = g.linhas.filter((l) => l.acoes.length > 0).length;
  const antigos = g.linhas.filter((l) => l.antigo && !l.feito).length;
  return (
    <tr className="h-[20px] border-b border-border/60 bg-muted" data-testid="grupo-da-caixa">
      <td colSpan={N_COLUNAS} className={cn(TD_REGUA, 'h-[20px]')} title={g.assunto ? `${g.titulo} · ${g.assunto}` : g.titulo}>
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="shrink-0 font-semibold tabular-nums">{g.titulo}</span>
          {g.assunto && <span className="min-w-0 flex-1 truncate text-muted-foreground">· {g.assunto}</span>}
          {!g.assunto && <span className="flex-1" />}
          <span className="shrink-0 text-muted-foreground">
            {g.linhas.length} {g.linhas.length === 1 ? 'item' : 'itens'} · {faltam} a resolver
          </span>
          {g.fontesAntigas.length > 0 && (
            <button type="button" className={BOTAO_S} disabled={ocupado} onClick={aoIgnorarAntigos} data-testid="ignorar-antigos"
              title="ignora de uma vez os boletos antigos deste grupo (pede o motivo; volta pelo Ignorados)">Ignorar os {antigos} antigos</button>
          )}
        </span>
      </td>
    </tr>
  );
}

/** O minimodal do Ignorar (D6): o motivo é obrigatório; "Outro" pede o texto (UX-OBRIGATORIOS-01: o campo fica vermelho). */
function IgnorarDialog({ quantos, sugerido, aoCancelar, aoConfirmar }: {
  quantos: number; sugerido: MotivoDeIgnorar | null; aoCancelar: () => void; aoConfirmar: (m: MotivoDeIgnorar, d: string | null) => void;
}) {
  const [motivo, setMotivo] = useState<MotivoDeIgnorar | null>(sugerido);
  const [detalhe, setDetalhe] = useState('');
  const [tentou, setTentou] = useState(false);
  const faltaMotivo = !motivo;
  const faltaDetalhe = motivo === 'outro' && !detalhe.trim();
  const confirmar = () => {
    setTentou(true);
    if (!motivo || faltaDetalhe) return;
    aoConfirmar(motivo, detalhe.trim() || null);
  };
  return (
    <Dialog open onOpenChange={(v) => { if (!v) aoCancelar(); }}>
      <DialogContent className="w-[min(400px,calc(100vw-16px))] max-w-none gap-0 overflow-hidden p-0 [&>button]:top-1.5 [&>button]:text-primary-foreground" data-testid="ignorar-dialog">
        <div className="flex h-[30px] items-center justify-between bg-primary px-3 pr-9 text-primary-foreground">
          <DialogTitle className="text-[11px] font-semibold">Ignorar {quantos === 1 ? '1 item' : `${quantos} itens`}</DialogTitle>
          <DialogDescription className="text-[10px] text-primary-foreground/85">nada é apagado</DialogDescription>
        </div>
        <div className="grid gap-1.5 px-3 py-2.5 text-[10.5px]">
          {MOTIVOS_DE_IGNORAR.map((m) => (
            <button key={m.valor} type="button" onClick={() => setMotivo(m.valor)} data-testid={`motivo-${m.valor}`}
              className={cn('flex h-[20px] items-center gap-2 rounded px-1 text-left hover:bg-muted', motivo === m.valor && 'bg-muted font-medium')}>
              <span className={cn('inline-block h-[10px] w-[10px] shrink-0 rounded-full border', motivo === m.valor ? 'border-primary bg-primary' : 'border-muted-foreground')} />
              <span className="truncate">{m.rotulo}</span>
            </button>
          ))}
          <Input value={detalhe} onChange={(e) => setDetalhe(e.target.value)} maxLength={300} data-testid="detalhe-do-motivo"
            placeholder={motivo === 'outro' ? 'escreva o motivo' : 'detalhe (opcional)'}
            className={cn('h-[22px] px-2 text-[10.5px]', tentou && faltaDetalhe && 'border-red-600')} />
          <span className={cn('h-[13px] text-[9.5px]', tentou && (faltaMotivo || faltaDetalhe) ? 'text-red-700' : 'text-muted-foreground')} data-testid="dica-do-motivo">
            {tentou && faltaMotivo ? 'Escolha o motivo.' : tentou && faltaDetalhe ? 'Escreva o motivo.' : 'O arquivo continua guardado. Volta pelo "Ignorados".'}
          </span>
        </div>
        <div className="flex h-[32px] items-center justify-end gap-2 border-t px-3">
          <Button variant="outline" size="sm" className="h-[22px] text-[10px]" onClick={aoCancelar}>Cancelar</Button>
          <Button size="sm" className="h-[22px] bg-[#E7C873] text-[10px] text-foreground hover:bg-[#D9B95F]" onClick={confirmar} data-testid="confirmar-ignorar">
            Ignorar {quantos}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** O que se vê no painel: a linha escolhida (de qualquer aba) e os arquivos dela. */
interface Vista { chave: string; rotulo: string; nota: ResumoDaNota | null; arquivos: readonly ArquivoDaLinha[] }

/** O arquivo AO LADO (≥ 1366; abaixo, o mesmo painel por cima para o que não é PDF): o PDF no visualizador do navegador; o XML sem PDF,
 *  o resumo da nota. A faixa tem Baixar e Nova aba. */
function PainelDoArquivo({ vista, arquivo, carregando, aoNovaAba, aoBaixar, largura = 'w-[400px]', comFechar = false }: {
  vista: Vista | null; arquivo: File | null; carregando: boolean; aoNovaAba: () => void; aoBaixar: (fonte: string) => void; largura?: string;
  /** por cima: a faixa deixa o lugar do ✕ do diálogo */
  comFechar?: boolean;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const ehPdf = !!arquivo && arquivo.type === 'application/pdf';
  useEffect(() => {
    if (!arquivo || !ehPdf || typeof URL.createObjectURL !== 'function') { setUrl(null); return undefined; }
    const u = URL.createObjectURL(arquivo);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [arquivo, ehPdf]);
  let corpo: ReactNode;
  if (!vista) corpo = <span className="m-auto text-[10px] text-muted-foreground">Clique numa linha para ver o arquivo.</span>;
  else if (carregando) corpo = <span className="m-auto text-[10px] text-muted-foreground">abrindo…</span>;
  else if (ehPdf && url) corpo = <iframe title={arquivo?.name ?? 'arquivo'} src={url} className="h-full w-full border-0" data-testid="pdf-ao-lado" />;
  else if (vista.nota) {
    const n = vista.nota;
    corpo = (
      <div className="grid content-start gap-1 p-3 text-[10px]" data-testid="nota-ao-lado">
        <b className="text-[11px]">NF {formatarNF(n.numero)} · {n.emitente ?? '—'}</b>
        <span>Valor: {n.valor == null ? '—' : formatMoeda(n.valor)} · 1º vencimento: {dataBR(n.vencimento)}</span>
        <span className="break-all text-muted-foreground">Chave: {n.chave}</span>
        <span className="text-muted-foreground">O XML não abre cru: "Lançar nota" mostra a nota inteira na prévia do "+ Da nota".</span>
      </div>
    );
  } else if (arquivo) corpo = <span className="m-auto px-3 text-center text-[10px] text-muted-foreground">Este arquivo não se mostra aqui: use "Baixar".</span>;
  else corpo = <span className="m-auto text-[10px] text-muted-foreground">Sem arquivo para ver.</span>;
  return (
    <div className={cn('flex h-full shrink-0 flex-col overflow-hidden rounded-md border border-border bg-card', largura)} data-testid="painel-do-arquivo">
      <div className={cn('flex h-[22px] shrink-0 items-center gap-2 bg-primary px-2 text-[9.5px] text-primary-foreground', comFechar && 'pr-8')}>
        {/* o nome do arquivo na faixa de 22px: a exceção DECLARADA (P71) — "…" com o nome inteiro no title */}
        <span className="min-w-0 flex-1 truncate" data-reticencias-com-title title={arquivo?.name ?? vista?.rotulo ?? undefined}>
          {arquivo?.name ?? (vista ? vista.rotulo : 'o arquivo')}
        </span>
        {vista && vista.arquivos.length > 1 ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" className="shrink-0 hover:underline" data-testid="painel-baixar">Baixar ▾</button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="max-w-[360px]">
              {vista.arquivos.map((a) => (
                <DropdownMenuItem key={a.fonte} className="text-[10px]" title={a.nome} onSelect={() => aoBaixar(a.fonte)}>
                  <span className="shrink-0 font-semibold">{a.tipo === 'xml' ? 'XML' : 'PDF'}</span><span className="min-w-0 truncate">{a.nome}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <button type="button" className="shrink-0 hover:underline disabled:opacity-50" disabled={!vista?.arquivos[0]}
            onClick={() => vista?.arquivos[0] && aoBaixar(vista.arquivos[0].fonte)} data-testid="painel-baixar">Baixar ⤓</button>
        )}
        <button type="button" className="shrink-0 hover:underline disabled:opacity-50" disabled={!arquivo} onClick={aoNovaAba}>Nova aba ↗</button>
      </div>
      <div className="flex min-h-0 flex-1">{corpo}</div>
    </div>
  );
}

function LinhaResolvida({ e, virou: v, quem, ocupado, selecionada, arquivos, aoVer, aoBaixar, aoDesfazer }: {
  e: EntradaDoEmail; virou: ReturnType<typeof virouDaEntrada>; quem: string | null; ocupado: boolean; selecionada: boolean; arquivos: readonly ArquivoDaLinha[];
  aoVer: () => void; aoBaixar: (fonte: string) => void; aoDesfazer: () => void;
}) {
  const virou = v.texto;
  return (
    <tr className={cn(LINHA, 'cursor-pointer hover:bg-muted/50', selecionada && 'bg-blue-50')} onClick={aoVer} data-testid="linha-resolvida">
      <td className={TD_REGUA}><SeloDaCaixa s={e.estado === 'nota' ? TIPO.nota : e.estado === 'folha' ? TIPO.folha : e.estado === 'vinculado' ? SELO_ANEXADO : TIPO.boleto} /></td>
      <td className={TD_REGUA_TEXTO} title={e.arquivoNome ?? undefined}>{e.arquivoNome ?? '—'}</td>
      <td className={TD_REGUA}><VerEBaixar arquivos={arquivos} aoVer={aoVer} aoBaixar={aoBaixar} /></td>
      {/* 118610: o arrastado não tem remetente — "arrastado · quem" */}
      <td className={TD_REGUA_TEXTO} title={e.origem === 'arrastado' ? `arrastado na Caixa${quem ? ` por ${quem}` : ''}` : (e.remetente ?? undefined)}>
        {e.origem === 'arrastado' ? `arrastado${quem ? ` · ${quem}` : ''}` : nomeDoRemetente(e.remetente)}
      </td>
      <td className={cn(TD_REGUA_NUM, 'text-left')}>{dataBR(e.recebidoEm)}</td>
      <td className={TD_REGUA_TEXTO} title={`${virou} · ${e.assunto ?? '—'}`}>{v.selo ? <SeloDaCaixa s={v.selo} /> : virou} · {e.assunto ?? '—'}</td>
      <td className={cn(TD_REGUA_NUM, 'text-left')} title={quem ? `por ${quem}` : undefined}>{dataBR(e.resolvidoEm)}</td>
      <td className={TD_REGUA}>
        <span className="flex justify-end" onClick={(x) => x.stopPropagation()}>
          <button type="button" className={BOTAO_X} disabled={ocupado} onClick={aoDesfazer} data-testid="desfazer-resolvido"
            title={v.guardadoId ? 'volta para A resolver e o boleto sai da caixa (nada se apaga); "Guardar" de novo reabre o mesmo boleto'
              : e.estado === 'vinculado' ? 'volta para A resolver e o arquivo sai do lançamento (o anexo é cancelado com o motivo; nada se apaga)'
                : 'volta para A resolver; o boleto fica na caixa e o lançamento fica como está'}>Desfazer</button>
        </span>
      </td>
    </tr>
  );
}

function LinhaIgnorada({ tipo, arquivo, de, chegou, motivo, em, ocupado, selecionada, arquivos, aoVer, aoBaixar, aoVoltar }: {
  tipo: Selo; arquivo: string; de: string; chegou: string | null; motivo: string; em: string | null; ocupado: boolean;
  selecionada: boolean; arquivos: readonly ArquivoDaLinha[]; aoVer: () => void; aoBaixar: (fonte: string) => void; aoVoltar: () => void;
}) {
  return (
    <tr className={cn(LINHA, 'cursor-pointer hover:bg-muted/50', selecionada && 'bg-blue-50')} onClick={aoVer} data-testid="linha-ignorada">
      <td className={TD_REGUA}><SeloDaCaixa s={tipo} /></td>
      <td className={TD_REGUA_TEXTO} title={arquivo}>{arquivo}</td>
      <td className={TD_REGUA}><VerEBaixar arquivos={arquivos} aoVer={aoVer} aoBaixar={aoBaixar} /></td>
      <td className={TD_REGUA_TEXTO} title={de}>{de}</td>
      <td className={cn(TD_REGUA_NUM, 'text-left')}>{dataBR(chegou)}</td>
      <td className={TD_REGUA_TEXTO} title={motivo}>{motivo}</td>
      <td className={cn(TD_REGUA_NUM, 'text-left')}>{dataBR(em)}</td>
      <td className={TD_REGUA}>
        <span className="flex justify-end" onClick={(x) => x.stopPropagation()}>
          <button type="button" className={BOTAO_P} disabled={ocupado} onClick={aoVoltar} data-testid="voltar-ignorado">Voltar para A resolver</button>
        </span>
      </td>
    </tr>
  );
}

const motivoSugerido = (ls: readonly LinhaDaCaixa[]): MotivoDeIgnorar | null =>
  ls.every((l) => l.antigo) ? 'antigo' : ls.every((l) => l.tipo === 'nada' || l.tipo === 'sem_anexo' || l.tipo === 'gmail') ? 'nao_e_documento' : null;

export function CaixaDeBoletosDialog({ clienteId, clienteNome, aoFechar, api, parcela, ler, lerImagem, entrada, hoje, aoLancarNota, folha, intervaloMs, vincular, aoAbrirLancamento, arquivosIniciais, aoCriarLancamento, ligarAoAbrir, aoLigado }: {
  clienteId: string; clienteNome?: string | null; aoFechar: () => void;
  /** a bancada sintética injeta a API e o leitor; a tela de verdade usa os do banco e do pdfjs */
  api?: CaixaApi; parcela?: ParcelaApi; ler?: LerArquivoDaCaixa; entrada?: EntradaEmailApi; hoje?: string;
  /** o OCR do PDF-imagem (os testes passam um falso) */
  lerImagem?: (bytes: ArrayBuffer) => Promise<LeituraDaCaixa>;
  /** D3 — a tela de Lançamentos recebe o arquivo da nota e abre a prévia do "+ Da nota". Sem ele, a nota só se ignora daqui. */
  aoLancarNota?: (arquivo: File) => void;
  /** CAIXA-ATUALIZAR-01: a pergunta automática "chegou algo?" (padrão 30 s; a bancada passa 0) */
  intervaloMs?: number;
  /** FOLHA-NA-CAIXA-01: a bancada e o teste injetam o banco da folha e o divisor de PDF */
  folha?: { api?: FolhaCaixaApi; dividir?: (b: Uint8Array, g: number[][]) => Promise<Divisao>; resumo?: ResumoCaixaApi };
  /** CAIXA-VINCULAR-01: a bancada e o teste injetam as leituras dos lançamentos (sugestão da linha e o modal) */
  vincular?: { perto?: typeof lancamentosPerto; lista?: typeof lancamentosParaVincular; vinculo?: VinculoApi; alvos?: typeof lerAlvos };
  /** CAIXA-VINCULAR-01 (Gabriel 09:04): o "No sistema" abre o lançamento (a tela de Lançamentos passa quem abre) */
  aoAbrirLancamento?: (id: string) => void;
  /** FOLHA-FONTE-UNICA-01: o "Arrastar" da Folha do mês abre a Caixa com os arquivos — o MESMO caminho (entrada arrastada, leitor, pacote) */
  arquivosIniciais?: readonly File[];
  /** CAIXA-BOLETO-CRIA-01 D1 — "Criar lançamento": a tela de Lançamentos abre o Novo pré-preenchido pelo boleto (a linha vai junto). Sem ele, o boleto
   *  só se guarda/liga daqui. */
  aoCriarLancamento?: (l: LinhaDaCaixa) => void;
  /** CAIXA-BOLETO-CRIA-01 D1 — a Caixa reabre depois do Novo salvo e LIGA o boleto da linha ao lançamento criado (o mesmo `vincularBoleto` de hoje:
   *  entra na caixa, liga, programa pelo documento, anexa o PDF); `aoLigado` avisa a tela que já ligou. */
  ligarAoAbrir?: { chave: string; lancamentoId: string } | null;
  aoLigado?: () => void;
}) {
  const caixa = useCaixaDeBoletos(clienteId, { api, parcela, ler, lerImagem, entrada, hoje, podeLancar: !!aoLancarNota, intervaloMs, vinculo: vincular?.vinculo });
  const recebeuIniciais = useRef(false);
  useEffect(() => {
    if (recebeuIniciais.current || !arquivosIniciais || arquivosIniciais.length === 0) return;
    recebeuIniciais.current = true;
    caixa.receber(arquivosIniciais);
  }, [arquivosIniciais, caixa]);
  const largura = useLarguraDaJanela();
  const aoLado = largura >= LARGURA_DO_PAINEL_AO_LADO;
  const [aba, setAba] = useState<AbaDaCaixaV2>('a_resolver');
  /* Chat 11:05: a busca da Caixa (as 3 abas; o cursor já dentro) */
  const [busca, setBusca] = useState('');
  const buscaRef = useRef<HTMLInputElement>(null);
  const [enderecoAberto, setEnderecoAberto] = useState(false);
  const [frase, setFrase] = useState<string | null>(null);
  const [selecionada, setSelecionada] = useState<string | null>(null);
  const [arquivoVisto, setArquivoVisto] = useState<{ chave: string; arquivo: File | null; carregando: boolean } | null>(null);
  const [porCima, setPorCima] = useState<{ bytes: ArrayBuffer; nome: string; arquivo: File; fonte: string } | null>(null);
  const [vista, setVista] = useState<Vista | null>(null);
  const [painelPorCima, setPainelPorCima] = useState(false);
  const [aIgnorar, setAIgnorar] = useState<LinhaDaCaixa[] | null>(null);
  const [folhaAberta, setFolhaAberta] = useState<{ linha: LinhaDaCaixa; entrada: EntradaDaFolha; desfazer?: boolean } | null>(null);
  const [resumoAberto, setResumoAberto] = useState<{ linha: LinhaDaCaixa; entrada: EntradaDoResumo } | null>(null);
  /* CAIXA-VINCULAR-01: a linha cujo modal "Vincular a um lançamento" está aberto */
  const [vinculando, setVinculando] = useState<LinhaDaCaixa | null>(null);
  /* CAIXA-VINCULAR-01 (Gabriel 09:04): o gesto de ligar ESPERA a confirmação lado a lado (nada grava antes) */
  const [confirmando, setConfirmando] = useState<{ linha: LinhaDaCaixa; pedido: PedidoDeConfirmacao; executar: (o: OpcoesDoConfirmar) => Promise<string | null> } | null>(null);
  const lidoDe = (l: LinhaDaCaixa): LidoDaLinha => ({ arquivo: l.arquivo, ...lidoDaLinha(l, caixa.beneficiarioDaFonte(l.fontes[0] ?? '')) });
  const pedir = (l: LinhaDaCaixa, rotulo: string, ids: string[], executar: (o: OpcoesDoConfirmar) => Promise<string | null>) =>
    setConfirmando({ linha: l, pedido: { rotulo, ids, lido: lidoDe(l),
      /* Chat 10:33: o documento lido (fatura/guia/nota) mostra o que muda; o arquivo não lido diz o que faltou e pede o tipo */
      /* a NOTA não muda valor/vencimento da parcela (a NF manda pelo cadastro da compra): sem o "o que muda"; ela oferece ligar a TODAS as parcelas */
      documento: l.boleto || l.nota ? null : documentoDaLinha(l), faltou: ids.length ? oQueFaltou(l) : [], notaSoberana: !!l.nota,
      nomeDoArquivo: l.arquivo }, executar });

  const linhas = useMemo(() => caixa.grupos.flatMap((g) => g.linhas), [caixa.grupos]);
  /* CAIXA-BOLETO-CRIA-01 D1 — voltou do Novo salvo: liga o boleto da linha ao lançamento criado, pelo `vincularBoleto` de hoje (entra na caixa, liga,
     programa pelo documento, anexa o PDF), depois que a prévia do banco da linha chegou; a linha sumiu (outra pessoa resolveu) = a frase do caminho */
  const ligando = useRef<string | null>(null);
  useEffect(() => {
    if (!ligarAoAbrir || ligando.current === ligarAoAbrir.lancamentoId) return;
    const l = linhas.find((x) => x.chave === ligarAoAbrir.chave && !!x.boleto);
    if (!l || !l.previa || l.previa.ok !== true) return;
    ligando.current = ligarAoAbrir.lancamentoId;
    void caixa.vincularBoleto(l, [ligarAoAbrir.lancamentoId]).then((r) => {
      setFrase(r ?? 'Lançamento criado e boleto ligado: programado pelo documento (vencimento, valor, forma Boleto e linha digitável).');
      aoLigado?.();
    });
  }, [ligarAoAbrir, linhas, caixa, aoLigado]);
  useEffect(() => {
    if (!ligarAoAbrir) return;
    const t = setTimeout(() => {
      if (ligando.current === ligarAoAbrir.lancamentoId) return;
      ligando.current = ligarAoAbrir.lancamentoId;
      setFrase('O lançamento foi criado, mas não achei o boleto na Caixa para ligar: use "Escolher outro…" na linha dele.');
      aoLigado?.();
    }, 20_000);
    return () => clearTimeout(t);
  }, [ligarAoAbrir, aoLigado]);
  const vinculos = useSugestoesDeVinculo(clienteId, linhas, caixa.beneficiarioDaFonte, vincular?.perto ?? lancamentosPerto);
  const linhaSel = linhas.find((l) => l.chave === selecionada) ?? null;
  /** Os arquivos de uma linha (os que têm arquivo guardado), na ordem das fontes: o PDF já vem à frente (`linhasDasFontes`) e é ele
   *  que o "Ver" abre. */
  const arquivosDe = (fontes: readonly string[]): ArquivoDaLinha[] => fontes
    .map((f) => { const n = caixa.nomeDaFonte(f); return n ? { fonte: f, ...n } : null; })
    .filter((a): a is ArquivoDaLinha => !!a);
  const termo = useMemo(() => termoDaCaixa(busca), [busca]);
  const cnpjDaFonte = (f: string) => caixa.beneficiarioDaFonte(f)?.documento ?? null;
  const filtrados = useMemo(() => filtrarGrupos(caixa.grupos, termo, cnpjDaFonte),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `beneficiarioDaFonte` acompanha `grupos`
    [caixa.grupos, termo]);
  const resolvidosVistos = caixa.resolvidos.filter((e) => casaNaCaixa({
    textos: [e.remetente, e.assunto, e.arquivoNome, caixa.detalhes[e.id]?.nota?.descricao],
    documentos: [e.arquivoNome], valores: [caixa.detalhes[e.id]?.nota?.valor] }, termo));
  const ignoradosVistos = caixa.ignorados.filter((e) => casaNaCaixa({
    textos: [e.remetente, e.assunto, e.arquivoNome, e.ignoradoDetalhe], documentos: [e.arquivoNome], valores: [] }, termo));
  const descartadosVistos = caixa.descartados.filter((i: ItemDaCaixa) => casaNaCaixa({
    textos: [i.boleto.beneficiarioNome, i.boleto.arquivoNome], documentos: [i.boleto.arquivoNome, i.boleto.codigoBarras], valores: [i.boleto.valor] }, termo));
  const nDeM = aba === 'a_resolver' ? textoDeNDeM(filtrados.n, filtrados.de)
    : aba === 'resolvidos' ? textoDeNDeM(resolvidosVistos.length, caixa.resolvidos.length)
      : textoDeNDeM(ignoradosVistos.length + descartadosVistos.length, caixa.ignorados.length + caixa.descartados.length);
  const contagem: Record<AbaDaCaixaV2, number | null> = {
    a_resolver: caixa.entradas ? contarAResolver(caixa.grupos) : null,
    resolvidos: caixa.entradas ? caixa.resolvidos.length : null,
    ignorados: caixa.entradas ? caixa.ignorados.length + caixa.descartados.length : null,
  };

  /** Ver (qualquer aba): o PDF da linha ao lado (≥ 1366) ou por cima; sem PDF, o painel (o resumo da nota) por cima. */
  const ver = async (v: Vista) => {
    setSelecionada(v.chave);
    setVista(v);
    const fonte = v.arquivos[0]?.fonte;
    if (!fonte) {
      setArquivoVisto({ chave: v.chave, arquivo: null, carregando: false });
      if (!aoLado) { if (v.nota) setPainelPorCima(true); else setFrase('Esta linha não tem arquivo.'); }
      return;
    }
    setArquivoVisto({ chave: v.chave, arquivo: null, carregando: true });
    const arquivo = await caixa.arquivoDe(fonte);
    setArquivoVisto({ chave: v.chave, arquivo, carregando: false });
    if (aoLado) { if (!arquivo) setFrase('Não consegui abrir o arquivo.'); return; }
    if (arquivo && arquivo.type === 'application/pdf') setPorCima({ bytes: await arquivo.arrayBuffer(), nome: arquivo.name, arquivo, fonte });
    else if (arquivo || v.nota) setPainelPorCima(true);
    else setFrase('Não consegui abrir o arquivo.');
  };
  const vistaDaLinha = (l: LinhaDaCaixa): Vista => ({ chave: l.chave, rotulo: l.arquivo, nota: l.nota, arquivos: arquivosDe(l.fontes) });
  const vistaDaEntrada = (e: EntradaDoEmail): Vista => ({ chave: `entrada:${e.id}`, rotulo: e.arquivoNome ?? '—', nota: null, arquivos: arquivosDe([e.id]) });
  const vistaDoGuardado = (i: ItemDaCaixa): Vista => ({
    chave: `guardado:${i.boleto.id ?? ''}`, rotulo: i.boleto.arquivoNome ?? 'boleto na caixa', nota: null, arquivos: arquivosDe([`guardado:${i.boleto.id ?? ''}`]),
  });
  /** Baixar: o arquivo com o nome de origem (o navegador salva); nada muda no banco. */
  const baixar = async (fonte: string) => {
    const arquivo = await caixa.arquivoDe(fonte);
    if (!arquivo || typeof URL.createObjectURL !== 'function') { setFrase('Não consegui baixar o arquivo.'); return; }
    const u = URL.createObjectURL(arquivo);
    const a = document.createElement('a');
    a.href = u; a.download = arquivo.name; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 60_000);
  };
  const novaAba = (arquivo: File | null) => {
    if (!arquivo || typeof URL.createObjectURL !== 'function') return;
    const u = URL.createObjectURL(arquivo);
    window.open(u, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(u), 60_000);
  };

  const agir = async (l: LinhaDaCaixa, a: Acao, lancamentos?: string[]) => {
    setFrase(null);
    if (a === 'ignorar') { setAIgnorar([l]); return; }
    if (a === 'abrir_folha') {
      const fonte = l.fontes[0];
      const arquivo = fonte ? await caixa.arquivoDe(fonte) : null;
      if (!arquivo || !l.folha) { setFrase('Não consegui abrir o arquivo da folha.'); return; }
      const doEmail = caixa.entradas?.some((e) => e.id === fonte) ?? false;
      setFolhaAberta({ linha: l, entrada: { clienteId, entradaId: doEmail ? fonte : null, bytes: await arquivo.arrayBuffer(), nomeDoArquivo: arquivo.name, folha: l.folha } });
      return;
    }
    if (a === 'abrir_resumo') {
      const fonte = l.fontes[0];
      const arquivo = fonte ? await caixa.arquivoDe(fonte) : null;
      if (!arquivo || !l.resumo) { setFrase('Não consegui abrir o arquivo do resumo.'); return; }
      setResumoAberto({ linha: l, entrada: { clienteId, bytes: await arquivo.arrayBuffer(), nomeDoArquivo: arquivo.name, resumo: l.resumo } });
      return;
    }
    if (a === 'criar_boleto') {
      if (!aoCriarLancamento) { setFrase('Crie o lançamento pela tela de Lançamentos e ligue o boleto depois.'); return; }
      aoCriarLancamento(l);
      return;
    }
    if (a === 'lancar_nota') {
      /* o XML manda (o "+ Da nota" lê o XML inteiro); sem XML, o PDF */
      const fonte = l.fontes.find((f) => /\.xml$/i.test(caixa.entradas?.find((e) => e.id === f)?.arquivoNome ?? '')) ?? l.fontes[0];
      const arquivo = fonte ? await caixa.arquivoDe(fonte) : null;
      if (!arquivo) { setFrase('Não consegui abrir o arquivo da nota.'); return; }
      aoLancarNota?.(arquivo);
      return;
    }
    if (a === 'desfazer') { if (l.boletoGuardadoId) setFrase(await caixa.desfazerGuardado(l.boletoGuardadoId)); return; }
    /* CAIXA-VINCULAR-01 (Gabriel 09:04): ligar/guardar só depois da confirmação lado a lado */
    if (a === 'vincular_nota') {
      pedir(l, `ligar a nota ao lançamento`, l.notaNoSistema?.lancamentoId ? [l.notaNoSistema.lancamentoId] : [], () => caixa.vincularNota(l));
      return;
    }
    if (a === 'vincular_boleto') {
      const ids = lancamentos ?? [];
      pedir(l, ids.length > 1 ? `ligar o boleto a ${ids.length} lançamentos` : 'ligar o boleto ao lançamento', ids, () => caixa.vincularBoleto(l, ids));
      return;
    }
    if (a === 'guardar') { pedir(l, 'guardar na Caixa, sem lançamento', [], () => caixa.guardar(l)); return; }
    const r = a === 'anexar_rateio' ? await caixa.anexarRateio(l) : null;
    setFrase(r);
  };

  /* curta (cabe a 918, fora de tabela não corta): o detalhe dos verbos está no title de cada botão */
  const dica = aba === 'a_resolver' ? 'um grupo por e-mail · clique na linha para ver o arquivo'
    : aba === 'resolvidos' ? '"Desfazer" volta para A resolver' : 'o arquivo continua guardado';
  const rodape = frase ?? caixa.erro ?? (linhaSel ? `${linhaSel.arquivo} · ${linhaSel.noSistema.titulo}` : '');

  return (
    <Dialog open onOpenChange={(v) => { if (!v) aoFechar(); }}>
      <DialogContent className="flex h-[min(560px,calc(100vh-16px))] w-[min(1500px,calc(100vw-16px))] max-w-none flex-col gap-0 overflow-hidden p-0 [&>button]:top-2.5 [&>button]:text-primary-foreground"
        data-testid="caixa-de-boletos" onOpenAutoFocus={(e) => { e.preventDefault(); buscaRef.current?.focus(); }}>
        <div className="flex h-[34px] shrink-0 items-center justify-between gap-3 bg-primary px-3 pr-10 text-primary-foreground">
          <DialogTitle className="min-w-0 truncate text-[11px] font-semibold" title={clienteNome ?? undefined}>
            Caixa de entrada{clienteNome ? ` · ${clienteNome}` : ''}
          </DialogTitle>
          <DialogDescription className="shrink-0 text-[10px] text-primary-foreground/85">nada entra sozinho</DialogDescription>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-1.5 bg-muted p-2">
          <div className="flex h-[26px] shrink-0 items-center gap-2">
            <Segmentado valor={aba} onEscolher={setAba} fonte={10}
              opcoes={ABAS_DA_CAIXA_V2.map((a) => ({
                valor: a.valor,
                rotulo: <span>{a.rotulo} <TextoReservado texto={contagem[a.valor] == null ? '—' : String(contagem[a.valor])} reserva="999" /></span>,
              }))} />
            <Input ref={buscaRef} name="busca-da-caixa" autoComplete="off" value={busca} onChange={(e) => setBusca(e.target.value)}
              placeholder="Busca nome, nº, CNPJ, valor" className="h-[24px] w-[136px] flex-none bg-card px-1.5 text-[10px]" data-testid="caixa-busca"
              onKeyDown={(e) => { if (e.key === 'Escape' && busca) { e.stopPropagation(); setBusca(''); } }} />
            <TextoReservado texto={termo ? nDeM : ''} reserva="999 de 999" className="flex-none text-[9.5px] text-muted-foreground" testid="caixa-busca-n-de-m" />
            {/* a dica foi para o ⓘ: a busca (11:05) ocupa a linha e fora de tabela nada corta com "…" */}
            <Ajuda titulo="Caixa de entrada" oQueE={dica} porQue="Nada entra sozinho: cada arquivo pede um gesto." comoFazer="Use a busca para achar pelo emitente, CNPJ, nº ou valor." />
            <span className="min-w-0 flex-1" />
            {/* CAIXA-ATUALIZAR-01: a chegada num lugar FIXO (largura reservada: o aviso de novo e a última chegada não empurram nada) */}
            {/* CAIXA-ATUALIZAR-02: depois do clique, o resultado dele no MESMO lugar fixo ("atualizado às hh:mm · N novos / nada novo", ou o erro);
                a chegada volta quando chega e-mail novo */}
            <TextoReservado texto={caixa.doAtualizar && !(caixa.avisoDeNovo && Date.now() - caixa.avisoDeNovo.em < 60_000) ? textoDoAtualizar(caixa.doAtualizar)
              : textoDaChegada(caixa.avisoDeNovo, Date.now(), caixa.ultimaChegada, caixa.ultimoArrastado)} reserva="atualizado às 00:00 · nada novo"
              className={cn('flex-none text-[9.5px]', caixa.doAtualizar && 'erro' in caixa.doAtualizar ? 'font-semibold text-red-700'
                : caixa.avisoDeNovo ? 'font-semibold text-amber-700' : 'text-muted-foreground')} testid="chegada-da-caixa" />
            <Button variant="outline" size="sm" className="h-[22px] flex-none gap-1 px-2 text-[10px]" onClick={() => void caixa.atualizar()} disabled={caixa.atualizando}
              title="relê o que chegou (a aba e a seleção ficam)" data-testid="atualizar-caixa" aria-busy={caixa.atualizando || undefined}>
              <span className={cn('inline-block w-[10px] text-center', caixa.atualizando && 'animate-spin')} data-testid="atualizar-caixa-icone" aria-hidden>↻</span>Atualizar
            </Button>
            {/* Chat 12:15: reler de uma vez as que o leitor não entendeu (o OCR de hoje alcança o que já estava na Caixa) */}
            {/* NADA SE DESLOCA (01/12, achado do check:ui-desloca): o lugar do "Reler N" é RESERVADO em toda aba — fora da A ler (ou sem
                nada a reler) ele fica invisível e sem clique, e o "Atualizar" não anda 69,5 px ao trocar de aba */}
            {(() => {
              const releveis = aba === 'a_resolver' ? linhas.filter(podeLerDeNovo) : [];
              const ativo = releveis.length > 0;
              return (
                <Button variant="outline" size="sm" className={cn('h-[22px] flex-none px-2 text-[10px]', !ativo && 'invisible')}
                  data-testid={ativo ? 'reler-nao-lidos' : 'reler-nao-lidos-reservado'} disabled={!ativo} tabIndex={ativo ? undefined : -1} aria-hidden={!ativo || undefined}
                  title="lê de novo os arquivos que o leitor não entendeu (PDF escaneado: o OCR); nada se duplica"
                  onClick={() => { if (!ativo) return; setFrase(`Lendo de novo ${releveis.length} arquivo${releveis.length === 1 ? '' : 's'}…`); caixa.lerDeNovo(releveis); }}>
                  Reler <TextoReservado texto={String(releveis.length)} reserva="99" /></Button>
              );
            })()}
            <Button variant="outline" size="sm" className="h-[22px] flex-none px-2 text-[10px]" onClick={() => setEnderecoAberto(true)} data-testid="abrir-endereco-de-boletos">
              E-mail de entrada
            </Button>
          </div>
          <AreaDeArquivo modo="lote" regra={REGRA_DA_CAIXA} className="h-7 shrink-0" testId="soltar-na-caixa" inputTestId="input-da-caixa"
            convite="Clique ou arraste PDFs de boletos ou notas, XML de nota ou foto (PNG/JPG)" rotuloDoBotao="Escolher arquivos"
            onArquivos={(_a, vereditos) => {
              const bons = vereditos.filter((v) => !v.motivo).map((v) => v.arquivo);
              const ruim = vereditos.find((v) => v.motivo);
              setFrase(ruim ? `${ruim.arquivo.name}: ${ruim.motivo}` : null);
              /* CAIXA-IMAGEM-01: a foto vira PDF de 1 página antes de entrar (a Caixa e o banco só conhecem PDF/XML; o OCR lê o PDF-imagem) */
              if (bons.length && !bons.some((b) => ehFoto(b.name))) { caixa.receber(bons); setAba('a_resolver'); }
              else if (bons.length) void paraACaixa(bons).then(({ aceitos, recusada }) => {
                if (aceitos.length) { caixa.receber(aceitos); setAba('a_resolver'); }
                if (recusada) setFrase(recusada);
              });
            }} />
          <div className="flex min-h-0 flex-1 gap-1.5">
            <div className="min-h-0 min-w-0 flex-1 overflow-auto rounded-md border border-border bg-card" data-testid="quadro-da-caixa" data-desloca-livre>
              {aba === 'a_resolver' ? (
                <table className="w-full min-w-[860px] table-fixed border-collapse" data-testid="tabela-a-resolver">
                  <Colunas larguras={COLS_A_RESOLVER} />
                  <thead><tr className="h-[22px]">
                    <th className={TH}>Tipo</th><th className={TH}>Arquivo</th><th className={TH_VER} title="ver · baixar o arquivo">Ver</th><th className={TH}>Emitente</th><th className={TH}>Venc.</th>
                    <th className={TH_NUM}>Valor</th><th className={TH}>No sistema</th><th className={cn(TH, 'text-right')}>O que fazer</th>
                  </tr></thead>
                  <tbody>
                    {filtrados.grupos.map((g) => [
                      <CabecalhoDoGrupo key={g.chave} g={g} ocupado={!!caixa.ocupado}
                        aoIgnorarAntigos={() => setAIgnorar(g.linhas.filter((l) => l.antigo && !l.feito))} />,
                      ...g.linhas.map((l) => (
                        <LinhaAResolver key={`${g.chave}|${l.chave}`} l={l} selecionada={selecionada === l.chave} ocupado={!!caixa.ocupado}
                          sugestoes={caixa.sugestoes} arquivos={arquivosDe(l.fontes)} aoVer={() => void ver(vistaDaLinha(l))}
                          aoBaixar={(f) => void baixar(f)} aoAgir={(a, ls) => void agir(l, a, ls)}
                          aoTentarSenha={(s) => caixa.tentarSenha(l.fontes[0], s)}
                          vinculo={vinculos[l.chave]} guia={caixa.ehGuiaDaLinha(l)} aoVincular={() => { setFrase(null); setVinculando(l); }}
                          aoAnexar={(id) => { setFrase(null); pedir(l, 'anexar o arquivo ao lançamento', [id], (o) => caixa.vincularALancamento(l, id, o)); }}
                          alvo={{ clienteId, lido: lidoDe(l), carregar: vincular?.alvos }} aoAbrirLancamento={aoAbrirLancamento}
                          aoLerDeNovo={() => { setFrase('Lendo de novo…'); caixa.lerDeNovo([l]); }} />
                      )),
                    ])}
                    {termo && caixa.grupos.length > 0 && filtrados.grupos.length === 0 && (
                      <tr className={LINHA}><td colSpan={N_COLUNAS} className={cn(TD_REGUA, 'py-4 text-center text-muted-foreground')}>Nada casa com “{busca.trim()}”.</td></tr>
                    )}
                    {caixa.grupos.length === 0 && (
                      <tr className={LINHA}><td colSpan={N_COLUNAS} className={cn(TD_REGUA, 'py-4 text-center text-muted-foreground')}>
                        {caixa.entradas ? 'Nada a resolver. O que chegar no e-mail de entrada aparece aqui.' : (caixa.erro ?? 'Carregando…')}
                      </td></tr>
                    )}
                  </tbody>
                </table>
              ) : aba === 'resolvidos' ? (
                <table className="w-full min-w-[860px] table-fixed border-collapse" data-testid="tabela-resolvidos">
                  <Colunas larguras={COLS_RESOLVIDOS} />
                  <thead><tr className="h-[22px]">
                    <th className={TH}>Tipo</th><th className={TH}>Arquivo</th><th className={TH_VER} title="ver · baixar o arquivo">Ver</th><th className={TH}>De</th><th className={TH}>Chegou em</th>
                    <th className={TH}>O que virou</th><th className={TH}>Resolvido em</th><th className={TH} />
                  </tr></thead>
                  <tbody>
                    {resolvidosVistos.map((e) => {
                      const v = e.estado === 'vinculado' ? virouDoVinculado(caixa.detalhes[e.id]?.nota) : virouDaEntrada(e, caixa.lista?.itens ?? null, caixa.detalhes[e.id]);
                      return (
                        <LinhaResolvida key={e.id} e={e} virou={v} quem={caixa.detalhes[e.id]?.quem ?? null} ocupado={!!caixa.ocupado} selecionada={selecionada === `entrada:${e.id}`}
                          arquivos={arquivosDe([e.id])} aoVer={() => void ver(vistaDaEntrada(e))} aoBaixar={(f) => void baixar(f)}
                          aoDesfazer={() => void (v.guardadoId ? caixa.desfazerGuardado(v.guardadoId) : caixa.voltar({ entradaId: e.id })).then(setFrase)} />
                      );
                    })}
                    {caixa.resolvidos.length === 0 && (
                      <tr className={LINHA}><td colSpan={N_COLUNAS} className={cn(TD_REGUA, 'py-4 text-center text-muted-foreground')}>Nada resolvido ainda.</td></tr>
                    )}
                  </tbody>
                </table>
              ) : (
                <table className="w-full min-w-[860px] table-fixed border-collapse" data-testid="tabela-ignorados">
                  <Colunas larguras={COLS_IGNORADOS} />
                  <thead><tr className="h-[22px]">
                    <th className={TH}>Tipo</th><th className={TH}>Arquivo</th><th className={TH_VER} title="ver · baixar o arquivo">Ver</th><th className={TH}>De</th><th className={TH}>Chegou em</th>
                    <th className={TH}>Motivo</th><th className={TH}>Ignorado em</th><th className={TH} />
                  </tr></thead>
                  <tbody>
                    {ignoradosVistos.map((e) => (
                      <LinhaIgnorada key={e.id} tipo={e.tipo === 'xml' ? TIPO.nota : e.tipo === 'pdf' ? { texto: 'PDF', tom: 'cinza' } : TIPO.sem_anexo}
                        arquivo={e.arquivoNome ?? (e.assunto ?? '—')} de={nomeDoRemetente(e.remetente)} chegou={e.recebidoEm}
                        motivo={[rotuloDoMotivo(e.ignoradoMotivo), e.ignoradoDetalhe].filter(Boolean).join(' · ')} em={e.ignoradoEm}
                        ocupado={!!caixa.ocupado || !e.storagePath} selecionada={selecionada === `entrada:${e.id}`}
                        arquivos={arquivosDe([e.id])} aoVer={() => void ver(vistaDaEntrada(e))} aoBaixar={(f) => void baixar(f)} aoVoltar={() => void caixa.voltar({ entradaId: e.id }).then(setFrase)} />
                    ))}
                    {descartadosVistos.map((i: ItemDaCaixa) => (
                      <LinhaIgnorada key={i.boleto.id ?? i.boleto.codigoBarras} tipo={TIPO.boleto} arquivo={i.boleto.arquivoNome ?? 'boleto na caixa'}
                        de={i.boleto.beneficiarioNome ?? '—'} chegou={i.boleto.criadoEm} motivo="boleto da caixa ignorado" em={null}
                        ocupado={!!caixa.ocupado || !i.boleto.id} selecionada={selecionada === `guardado:${i.boleto.id ?? ''}`}
                        arquivos={arquivosDe([`guardado:${i.boleto.id ?? ''}`])} aoVer={() => void ver(vistaDoGuardado(i))} aoBaixar={(f) => void baixar(f)} aoVoltar={() => void caixa.voltar({ boletoId: i.boleto.id ?? '' }).then(setFrase)} />
                    ))}
                    {caixa.ignorados.length + caixa.descartados.length === 0 && (
                      <tr className={LINHA}><td colSpan={N_COLUNAS} className={cn(TD_REGUA, 'py-4 text-center text-muted-foreground')}>Nada ignorado.</td></tr>
                    )}
                  </tbody>
                </table>
              )}
            </div>
            {aoLado && (
              <PainelDoArquivo vista={vista?.chave === selecionada ? vista : null} arquivo={arquivoVisto?.chave === selecionada ? arquivoVisto.arquivo : null}
                carregando={arquivoVisto?.chave === selecionada && arquivoVisto.carregando} aoNovaAba={() => novaAba(arquivoVisto?.arquivo ?? null)}
                aoBaixar={(f) => void baixar(f)} />
            )}
          </div>
        </div>
        <div className="flex h-[34px] shrink-0 items-center gap-2 border-t bg-card px-3">
          <span className={cn('min-w-0 flex-1 truncate text-[10px]', frase ? 'text-red-700' : 'text-muted-foreground')} data-testid="rodape-da-caixa" title={rodape || undefined}>
            {rodape}
          </span>
          <Button variant="outline" size="sm" className="h-[24px] text-[10px]" onClick={aoFechar}>Fechar</Button>
        </div>
      </DialogContent>
      {enderecoAberto && (
        <EnderecoDeBoletosDialog clienteId={clienteId} clienteNome={clienteNome} api={entrada} aoFechar={() => setEnderecoAberto(false)} />
      )}
      {folhaAberta && (
        <FolhaDaCaixaDialog entrada={folhaAberta.entrada} clienteNome={clienteNome} api={folha?.api} dividir={folha?.dividir} aoFechar={() => setFolhaAberta(null)}
          comDesfazerAberto={folhaAberta.desfazer} aoAplicado={() => { void caixa.folhaFeita(folhaAberta.linha).then((r) => setFrase(r)); }}
          aoConcluir={(n) => {
            /* Gabriel 24/11 14:03 ("sucesso tem que ser óbvio"): o aviso fica alguns segundos com o Desfazer — por isso a duração própria (P158) */
            const aberta = folhaAberta;
            const rotulo = aberta.entrada.folha.tipo === 'mensal' ? 'Folha aplicada' : '13º aplicado';
            toast.success(`${rotulo} · ${n} ${n === 1 ? 'lançamento' : 'lançamentos'}`, {
              duration: 6000, action: { label: 'Desfazer', onClick: () => setFolhaAberta({ ...aberta, desfazer: true }) },
            });
          }} />
      )}
      {resumoAberto && (
        <ResumoDoContadorDialog entrada={resumoAberto.entrada} clienteNome={clienteNome} api={folha?.resumo} folhaApi={folha?.api} aoFechar={() => setResumoAberto(null)}
          aoAplicado={() => { void caixa.folhaFeita(resumoAberto.linha).then((r) => setFrase(r)); }} />
      )}
      {confirmando && (
        <ConfirmarAlvoDialog clienteId={clienteId} pedido={confirmando.pedido} carregar={vincular?.alvos}
          aoConfirmar={async (o) => { const r = await confirmando.executar(o); setFrase(r); return null; }}
          aoEscolherOutro={podeVincularALinha(confirmando.linha) ? () => { const l = confirmando.linha; setConfirmando(null); setVinculando(l); } : undefined}
          aoFechar={() => setConfirmando(null)} />
      )}
      {caixa.trocaPendente && (() => {
        const t = caixa.trocaPendente;
        const linha = linhas.find((x) => x.chave === t.linhaChave);
        return (
          /* CAIXA-VINCULAR-01 (Gabriel 09:18): o boleto já ligado a OUTRO — mostra a qual (o "Ligado hoje") e o escolhido, lado a lado */
          <ConfirmarAlvoDialog clienteId={clienteId} carregar={vincular?.alvos}
            pedido={{ rotulo: `trocar o boleto de lançamento (hoje: ${t.de.length} · vai para: ${t.para.length})`, ids: [...t.de, ...t.para],
              lido: linha ? lidoDe(linha) : { arquivo: 'boleto', valor: null, vencimento: null, documento: null, nome: null } }}
            aoConfirmar={async () => { setFrase(await caixa.trocarPara()); return null; }}
            aoFechar={() => caixa.limparTroca()} rotuloConfirmar="Trocar para este" titulos={['Ligado hoje', 'Vai para']} />
        );
      })()}
      {caixa.valorAConfirmar && (
        /* CAIXA-VINCULAR-01 (113640, Gabriel 06:24): a diferença de valor é MOSTRADA e confirmada — nunca silenciosa */
        <Dialog open onOpenChange={(v) => { if (!v) void caixa.confirmarValor(false).then(setFrase); }}>
          <DialogContent className="w-[min(440px,calc(100vw-24px))] max-w-none gap-0 overflow-hidden p-0 [&>button:last-child]:hidden" data-testid="confirmar-valor-do-documento">
            <div className="flex h-[30px] items-center bg-primary px-3">
              <DialogTitle className="text-[12px] font-semibold leading-none text-primary-foreground">O valor do documento é diferente</DialogTitle>
            </div>
            <DialogDescription className="sr-only">Trocar o valor do lançamento para o do documento ou manter.</DialogDescription>
            <table className="mx-3 my-2.5 w-[calc(100%-24px)] table-fixed border-collapse text-[11px] leading-[18px]">
              <tbody>
                <tr><td className="w-[150px] text-muted-foreground">Documento</td><td className="text-right tabular-nums" data-testid="valor-do-documento">{valorBR(caixa.valorAConfirmar.valorDocumento)}</td></tr>
                <tr><td className="text-muted-foreground">Lançamento hoje</td><td className="text-right tabular-nums">{valorBR(caixa.valorAConfirmar.valorLancamento)}</td></tr>
                <tr><td className="text-muted-foreground">Diferença</td><td className="text-right font-semibold tabular-nums text-amber-700">
                  {caixa.valorAConfirmar.valorDocumento != null && caixa.valorAConfirmar.valorLancamento != null
                    ? valorBR(Math.round((caixa.valorAConfirmar.valorDocumento - caixa.valorAConfirmar.valorLancamento) * 100) / 100) : '—'}</td></tr>
              </tbody>
            </table>
            <div className="flex justify-end gap-1.5 px-3 pb-2.5">
              <Button type="button" variant="outline" className="h-[26px] px-3 text-[11px]" onClick={() => void caixa.confirmarValor(false).then(setFrase)}
                data-testid="manter-valor">Manter como está</Button>
              <Button type="button" className="h-[26px] px-3 text-[11px]" onClick={() => void caixa.confirmarValor(true).then(setFrase)}
                data-testid="trocar-valor">Programar com o valor do documento</Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
      {vinculando && (
        <VincularALancamentoDialog clienteId={clienteId} carregar={vincular?.lista}
          lido={{ arquivo: vinculando.arquivo, ...lidoDaLinha(vinculando, caixa.beneficiarioDaFonte(vinculando.fontes[0] ?? '')),
            motivoSemLeitura: /escanead|imagem/i.test(vinculando.noSistema.texto) ? 'PDF escaneado' : null,
            numeroDoc: numeroDoArquivoDaLinha(vinculando) }}
          aoFechar={() => setVinculando(null)}
          /* CAIXA-VINCULAR-01 (Gabriel 09:18): o modal FECHA depois do gesto e a frase vai ao rodapé da Caixa — o aviso que voltava como "erro"
             deixava o modal aberto e o 2º clique batia em "já está ligado" */
          aoEscolher={async (id) => {
            /* Chat 10:33: a escolha do modal também passa pela confirmação LADO A LADO (o que muda no lançamento) */
            const l = vinculando; setVinculando(null);
            pedir(l, 'anexar o arquivo ao lançamento', [id], async (o) => (await caixa.vincularALancamento(l, id, o)) ?? 'Anexado ao lançamento escolhido; a linha foi para Resolvidos.');
            return null;
          }} />
      )}
      {aIgnorar && (
        <IgnorarDialog quantos={new Set(aIgnorar.flatMap((l) => l.fontes)).size} sugerido={motivoSugerido(aIgnorar)} aoCancelar={() => setAIgnorar(null)}
          aoConfirmar={(m, d) => { const ls = aIgnorar; setAIgnorar(null); void caixa.ignorar(ls, m, d).then(setFrase); }} />
      )}
      {porCima && (
        <VisualizadorDeDocumento open bytes={porCima.bytes} nome={porCima.nome} onFechar={() => setPorCima(null)} onNovaAba={() => novaAba(porCima.arquivo)}
          onBaixar={() => void baixar(porCima.fonte)} />
      )}
      {painelPorCima && vista && (
        <Dialog open onOpenChange={(v) => { if (!v) setPainelPorCima(false); }}>
          <DialogContent className="h-[min(420px,calc(100vh-16px))] w-[min(440px,calc(100vw-16px))] max-w-none gap-0 overflow-hidden p-0 [&>button]:top-1 [&>button]:text-primary-foreground"
            data-testid="painel-por-cima">
            <DialogTitle className="sr-only">{vista.rotulo}</DialogTitle>
            <DialogDescription className="sr-only">o arquivo da linha</DialogDescription>
            <PainelDoArquivo vista={vista} arquivo={arquivoVisto?.chave === vista.chave ? arquivoVisto.arquivo : null} largura="w-full" comFechar
              carregando={arquivoVisto?.chave === vista.chave && arquivoVisto.carregando} aoNovaAba={() => novaAba(arquivoVisto?.arquivo ?? null)}
              aoBaixar={(f) => void baixar(f)} />
          </DialogContent>
        </Dialog>
      )}
    </Dialog>
  );
}

/** Para o teste e a bancada: o motivo sugerido do Ignorar. */
export { motivoSugerido as motivoSugeridoDoIgnorar };
