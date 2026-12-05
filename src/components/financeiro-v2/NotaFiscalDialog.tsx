/**
 * "NOVO LANCAMENTO · DA NOTA FISCAL" — FIN-NOTA-PDF-01, o mock aprovado pelo Gabriel (claude.ai/artifact/ANnN6PwtPMZEgfkm5kphNq).
 * O PDF a' esquerda, com o que foi lido em amarelo; a' direita, em blocos, Nota · Fornecedor · Parcelas · Itens · Lancamento; o
 * rodape FIXO diz o que falta e cria as N parcelas com o PDF anexado a todas como a NF. MODAL FIXO, SEM ROLAGEM.
 *
 * ⚠ NADA E' LIDO AQUI: a nota chega pronta (`lerNota` -> `proporLancamento` -> `resolverEmitente`, o caminho do XML). Aqui so' se
 *   escolhe o que a nota nao diz (subcentro, conta) e se grava pelo gravador de sempre (`criarDaNota.ts`).
 * ⚠ NUNCA ADIVINHA: subcentro e' escolha do operador ou a sugestao de sempre (o ultimo lancamento classificado do fornecedor).
 * ⚠ BARRA, NAO AVISA: chave que nao confere com o lido (campo vermelho) e nota ja' registrada no cliente (com o link) nao criam nada.
 * FIN-NOTA-PDF-01b — o que ficou fora do 01, NO MESMO MODAL: subcentro de lavoura pede Safra e Cultura (a sugestao de sempre do
 *   fornecedor, ou a safra pela data como no Novo lancamento; Cultura sem resposta ate' o operador escolher — "Todas (rateia)" e' uma
 *   resposta); nota de uma parcela (ou sem duplicata) cria UM lancamento ("Criar lancamento", vencimento editavel; sem duplicata =
 *   emissao, em ambar); lancamento a' vista existente + nota parcelada = "Atualizar e parcelar" (o existente vira 1/N, o pago nunca muda
 *   de valor: a diferenca aparece em R$ e o operador decide). NADA ESCOLHIDO AQUI SE PERDE: "Abrir no Novo lancamento" leva tudo
 *   (`prefillDoModal`).
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { BLOCO_FORMULARIO, REGUA_ROTULO, TituloDoBloco } from '@/components/ui/bloco-formulario';
import { ContaBancariaSelect } from '@/components/shared/ContaBancariaSelect';
import { EscolherConta } from '@/components/shared/EscolherConta';
import { FazendaSelect } from '@/components/shared/FazendaSelect';
import { PreviaDaNota } from './PreviaDaNota';
import {
  anexarAosJaLancados, formDaNota, GRAVADORES, parcelasDaNota,
  prefillDoModal, type EscolhasDaNota, type Gravadores,
} from './criarDaNota';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DatePicker } from '@/components/ui/date-picker';
import { CampoMoeda } from '@/components/ui/campo-moeda';
import { ROTULO_PELA_CHAVE, comDadosDigitados } from '@/lib/financeiro/nfe/chaveDigitada';
import { CULTURAS_LANCAMENTO, SEM_CULTURA } from '@/lib/agri/rateioLancamento';
import { useSafraDaCompetencia } from '@/hooks/useSafraDaCompetencia';
import { ATIVIDADES } from '@/lib/financeiro/ultimaAtividade';
import { useCulturasDaSafra } from '@/hooks/useAreaPlantada';
import { Input } from '@/components/ui/input';
import { Segmentado } from '@/components/ui/segmentado';
import { useLarguraDaJanela } from '@/hooks/useLarguraDaJanela';
import { GradeDeParcelas, type ModoDasParcelas } from '@/components/financiamentos/GradeDeParcelas';
import { motivoNaoSalva, parcelasDoMensal, type ParcelaLivre } from '@/lib/financiamentos/parcelasLivres';
import {
  FORMAS_DO_PARCELADO, FRASE_NOTA_SEM_DUPLICATAS, MIN_PARCELAS_DO_CARTAO, comPagamento, comoAbre, faturaDaCompra, fraseDoRodapeDoCartao,
  maxParcelasDe, pagaEmGrade, parcelasDoCartao, rotuloDaSugestao, type ComoFoiPago,
} from '@/lib/financeiro/pagamentoNoCartao';
import { useDiasDaFatura } from '@/hooks/useDiasDaFatura';
import type { ParcelaDoPayload } from '@/lib/financiamentos/montarPayloadParcelamento';
import { gravarParcelamento } from './LancamentoV2Dialog';
import { ondeEsta } from './LancamentoDoXml';
import type { DoXml } from '@/lib/financeiro/nfePrefill';
import { resolverEmitente } from '@/lib/financeiro/nfe/resolverEmitente';
import { fornecedorNaoEOEmitente } from '@/lib/financeiro/nfe/vendidoPor';
import { gravarItensSemTravar } from '@/lib/financeiro/itensDaNotaBanco';
import { completarODocumentoDaNota } from '@/lib/financeiro/completarDocumentoDaNota';
import { canceladosDaNota, casarJaLancados, comEscolhidos, contaUnicaDasIrmas, fracaoDaDescricao, fraseDoAchado, linhasSistemaNota, nDasParcelas, parcelasParaCasar,
  parcelasQueFaltamNoCartao, posicoesNoCartao, TEXTO_DA_SITUACAO, type LancamentoJaLancado,
  type LinhaSistemaNota, type SituacaoNaTabela, ficaDeForaPorPadrao, rotuloDoAplicar, soPelaJanela } from '@/lib/financeiro/nfe/jaLancada';
import { gruposDeEscolha, fraseDaEscolha, type GrupoDeEscolha } from '@/lib/financeiro/nfe/escolhaPorDuplicata';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Lock } from 'lucide-react';
import { ItensDaNota } from './ItensDaNota';
import { ContasDosItens } from './ContasDosItens';
import { VisualizadorDeDocumento } from './VisualizadorDeDocumento';
import { BarraDeEtapas, ResumoDoConfirmar, type CartaoDoConfirmar, type ChecagemDoConfirmar, type EtapaDaNota } from './EtapasDaNota';
import { SecaoOutraNota, type EscolhaDaOutraNota, type LinhaDaOutraNota } from './SecaoOutraNota';
import { achadoComOutraNota } from '@/lib/financeiro/nfe/achadoComOutraNota';
import { abrirAbaDoDanfe, mostrarDanfe } from '@/lib/fiscal/abrirDanfe';
import { useItensDaNotaDaTela } from '@/hooks/useItensDaNota';
import { diferencaDaNota, motivoQueVale, somaPassaDaNotaTrava, type EscolhaDaDiferenca } from '@/lib/financeiro/nfe/diferencaDaNota';
import { dividir, dividirPelosItens, percentuaisDosItens, porContaDosItens } from '@/lib/financeiro/divisaoDaClassificacao';
import { participacaoDoHistorico, previstosQueAtualizam, valorPelaParticipacao, type PrevistoQueAtualiza } from '@/lib/financeiro/nfe/atualizaPrevisto';
import type { EstadoDaPrevia } from './PreviaCompletar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { CompararCadastroDialog } from './CompararCadastroDialog';
import { PreviaCompletar } from './PreviaCompletar';
import { baseDaDescricao, descricaoSemInformacao, type AlvoDaPrevia } from '@/lib/financeiro/nfe/notaCompletar';
import { GravarIeDaFazendaDialog } from './GravarIeDaFazendaDialog';
import { propostaDoEmitente, type CadastroParaComparar } from '@/lib/fornecedores/compararCadastro';
import { lerNota, type NotaDoArquivo } from '@/lib/financeiro/nfe/lerNota';
import { ehSerieAvulsa, type CampoConferido, type CampoDaMarca } from '@/lib/financeiro/nfe/danfe';
import { avisoDaNatureza } from '@/lib/financeiro/nfe/remessaEntregaFutura';
import { DICA_DO_MOTIVO, ROTULO_DO_MOTIVO, classeDaNota, ehBemDeTerceiro } from '@/lib/fiscal/classeDaNota';
import { RegistrarBemDeTerceiro } from '@/components/fiscal/NotasDaReceitaDialog';
import { registrarBemDeTerceiro } from '@/hooks/useNotasDaReceita';
import { TD_REGUA_NUM, TD_REGUA_TEXTO, TH_REGUA } from '@/components/ui/regua-tabela';
import { OutrosLancamentosDaNota, periodoPadrao } from '@/components/financeiro-v2/OutrosLancamentosDaNota';
import { ORIGEM_FAZENDA_PELO_ENDERECO } from '@/lib/financeiro/nfe/proporLancamento';
import type { EmitenteNFe, NotaLida } from '@/lib/financeiro/nfe/tipos';
import { dataCurta, documentoFormatado, reais, soDigitos } from '@/lib/financeiro/nfe/formatos';
import { formatarNF } from '@/lib/calculos/formatters';
import { formatNFNumber } from '@/lib/financeiro/documentoHelper';
import {
  camposQueOEmitenteCompleta, completarCadastroPeloXml, desfazerIeDaFazenda, fornecedorPeloDocumento, iePorFazenda, inscreverEmFazendas,
  atualizarCamposDoCadastro, cadastroParaComparar, desfazerCamposDoCadastro, notaJaLancada, usoDoFornecedor, type CadastroComODocumento,
  type OcorrenciaDaNota, completarComANota, registrarNaOperacao, desfazerCompletar, cancelarCriados, cancelarComMotivo, comoEstaoHoje, historicoDaParticipacao, definirParticipacao, outraNotaEhReal, type ComoEstaHoje, type Consulta } from '@/lib/financeiro/nfeConsultas';
import { caixaDeTitulo, consultarCnpj, type DadosDoCnpj } from '@/lib/fornecedores/consultaCnpj';
import type { CampoDoEmitente } from '@/lib/fornecedores/cadastroDoFornecedor';
import type { ClassificacaoItem, ContaBancariaV2, FornecedorV2, LancamentoV2Form, Safra } from '@/hooks/useFinanceiroV2';
import type { Fazenda } from '@/contexts/FazendaContext';
import { useQueryClient } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import {
  fraseDaNfDigitada, GRAVADORES_DA_JUNCAO, juncaoDaNota, nfDigitadaDivergente, usarANotaLida,
  type DocumentoDaParcela, type GravadoresDaJuncao,
} from '@/lib/financeiro/juntarParcelas';

export type NotaLidaOk = Extract<NotaDoArquivo, { ok: true }>;

/** 'YYYY-MM-DD' -> 'dd/mm/aaaa' (a data sempre inteira). */
export const dataInteira = (iso: string | null | undefined) => (iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '—');
/** "2.0000" -> "2"; "1.5000" -> "1,5". */
export const quantidadeCurta = (q: string) => (q.includes('.') ? q.replace(/\.?0+$/, '').replace('.', ',') : q);

/** O que a chave contradiz -> as marcas do PDF que ficam vermelhas e os campos da direita. */
const MARCA_DO_CONFERIDO: Record<CampoConferido, CampoDaMarca[]> = {
  cnpj: ['emitente_cnpj'], numero: ['numero'], serie: ['serie'], mes: ['emissao'], modelo: ['chave'], digito: ['chave'],
};
const NOME_DO_CONFERIDO: Record<CampoConferido, string> = { cnpj: 'CNPJ', numero: 'nº', serie: 'série', mes: 'mês', modelo: 'modelo', digito: 'dígito da chave' };
/** A chave contradiz o lido: nada se cria (a frase da tela e da lista — NOTA-NOVA-MODAL-REAL: a lista recusa antes de abrir o Novo lançamento). */
export const fraseDaChaveNaoConfere = (d: readonly CampoConferido[]) => `A chave não confere com o lido (${d.map((x) => NOME_DO_CONFERIDO[x]).join(', ')}). Nada será criado.`;
/* NOTA-AVULSA-890-01 — a avulsa (serie 890–899) tem na chave o CNPJ do orgao emissor: o selo diz que o CNPJ nao foi comparado */
export const fraseDaChave = (d: readonly CampoConferido[], avulsa = false) => (d.length === 0
  ? (avulsa ? 'chave confere: nº, série e mês · nota avulsa' : 'chave confere: CNPJ, nº, série e mês')
  : `chave não confere: ${d.map((x) => NOME_DO_CONFERIDO[x]).join(', ')}`);

const ROTULO_DO_CAMPO: Partial<Record<CampoDoEmitente, string>> = {
  inscricao_estadual: 'IE', inscricao_municipal: 'IM', logradouro: 'endereço', numero: 'endereço', bairro: 'endereço', cep: 'endereço', municipio: 'cidade', uf: 'cidade',
  telefone: 'telefone', nome_fantasia: 'fantasia',
};
/** "IE, endereço e cidade" — os campos que a nota completa no cadastro (sem repetir; `tipo_pessoa` nao se fala). */
export function fraseDoCompletar(campos: readonly CampoDoEmitente[]): string {
  const nomes = [...new Set(campos.map((c) => ROTULO_DO_CAMPO[c]).filter((x): x is string => !!x))];
  return nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}` : (nomes[0] ?? '');
}

/** O emitente da nota com o endereco da Receita quando ela respondeu (o DANFE escreve em caixa alta e abrevia). */
export function emitenteComReceita(e: EmitenteNFe, r: DadosDoCnpj | null): EmitenteNFe {
  if (!r) return e;
  const end = e.endereco;
  return {
    ...e,
    fantasia: e.fantasia || r.fantasia || null,
    endereco: {
      logradouro: r.logradouro || end?.logradouro || null, numero: r.numero || end?.numero || null, complemento: r.complemento || end?.complemento || null,
      bairro: r.bairro || end?.bairro || null, municipio: r.municipio || end?.municipio || null, uf: r.uf || end?.uf || null,
      cep: soDigitos(r.cep) || end?.cep || null, telefone: end?.telefone ?? null,
    },
  };
}

const CHIP = 'inline-flex h-[15px] items-center whitespace-nowrap rounded-full px-1.5 text-[9.5px] font-medium leading-none';
const CHIP_OK = `${CHIP} bg-[#e5f4ea] text-[#1f7a45]`;
const CHIP_AVISO = `${CHIP} bg-amber-50 text-amber-800`;
const CHIP_ERRO = `${CHIP} bg-red-50 text-red-700`;
/* NOTA-CONTAS-NA-CRIACAO-01 D — o cancelado: cinza, sem cor de aviso (nao conta) */
const CHIP_CANCELADO = `${CHIP} bg-muted text-muted-foreground`;
/* P128a — a situacao de cada linha da tabela sistema x nota */
/** P128a — um dos três caminhos da nota que já está no sistema (o que faz e o que NÃO muda, como no mock) */
interface CaminhoDaNota { id: 'completar' | 'atualizar' | 'criar'; titulo: string; recomendado: boolean; perigo: boolean; faz: string; naoMuda: string }
const CHIP_DA_SITUACAO: Record<SituacaoNaTabela, string> = {
  conciliada: CHIP_OK, realizada: CHIP_OK, programada: `${CHIP} bg-blue-50 text-blue-800`, so_na_nota: CHIP_AVISO, so_no_sistema: CHIP_ERRO,
};
const TH = 'h-[19px] px-1.5 text-left text-[9.5px] font-medium text-primary-foreground truncate';
const TD = 'h-[19px] px-1.5 text-[10px] leading-none truncate';
const TDN = 'h-[19px] px-1.5 text-right text-[10px] leading-none whitespace-nowrap tabular-nums';
/* Ajuste 29/10 14:02 (itens 3 e 4) — as tabelas "No sistema hoje" e "Parcelas × sistema": fonte 9 px, linha 17 px (cabeçalho 9 px / 20 px) */
const TH9 = 'h-[20px] px-1 text-left text-[9px] font-medium text-primary-foreground truncate';
/** DA-NOTA-ETAPAS-01 — a atividade da conta, curta, para a coluna "Faz.·Ativ." ("ADM · Adm.") */
const ATIVIDADE_CURTA: Record<string, string> = { pecuaria: 'Pec.', agricultura: 'Lav.', silvicultura: 'Silv.', administrativo: 'Adm.' };
export const atividadeCurta = (escopo: string | null | undefined): string | null => (escopo ? ATIVIDADE_CURTA[escopo] ?? null : null);
/** DA-NOTA-ETAPAS-01 — o número da NF só o número ("000.011.300" → "11.300"; CPR-LAYOUT-03 (8)); sem algarismo, como veio */
export function numeroCurtoDaNf(nf: string): string {
  const d = nf.replace(/\D/g, '').replace(/^0+/, '');
  return d ? Number(d).toLocaleString('pt-BR') : nf;
}
/** DA-NOTA-ETAPAS-01 — dias entre o vencimento da nota e o pagamento (aaaa-mm-dd); null sem uma das datas */
export function diasDoPagamento(vencimento: string | null | undefined, pagamento: string | null | undefined): number | null {
  if (!vencimento || !pagamento) return null;
  const a = Date.parse(`${vencimento.slice(0, 10)}T00:00:00Z`); const b = Date.parse(`${pagamento.slice(0, 10)}T00:00:00Z`);
  return Number.isFinite(a) && Number.isFinite(b) ? Math.round((b - a) / 86_400_000) : null;
}
const TD9 = 'h-[17px] px-1 text-[9px] leading-none truncate';
const TDN9 = 'h-[17px] px-1 text-right text-[9px] leading-none whitespace-nowrap tabular-nums';
const BLOCO = cn(BLOCO_FORMULARIO, 'gap-0');

/** Rotulo + valor numa linha. Texto que nao cabe ROLA no lugar dele (fora de tabela, nada de "…"); numero, data e documento
 *  (`num`) nunca encolhem — a grade (`GRADE_KV`, colunas de 150px no minimo) e' que garante o lugar deles. */
function Kv({ k, v, titulo, erro, className, testid, num }: { k: string; v: ReactNode; titulo?: string; erro?: boolean; className?: string; testid?: string; num?: boolean }) {
  return (
    <div className={cn('flex min-w-0 items-baseline gap-1.5 whitespace-nowrap', className)} title={titulo} data-testid={testid}>
      <span className="shrink-0 text-[10px] text-muted-foreground">{k}</span>
      <span className={cn(num ? 'shrink-0 tabular-nums' : 'min-w-0 uma-linha-que-rola', 'text-[11px] font-medium', erro && 'rounded-sm bg-red-50 px-0.5 text-red-700')}>{v}</span>
    </div>
  );
}
const GRADE_KV = 'grid gap-x-3 gap-y-0.5 [grid-template-columns:repeat(auto-fill,minmax(150px,1fr))]';

type AbaDaNota = 'arquivo' | 'nota' | 'lancamento';
/** P163-2 — a nota JÁ LANÇADA em abas (o mock aprovado 28/10 11:51): 1 Nota e fornecedor · 2 No sistema hoje · 3 Como vai ficar · 4 Itens; o
 *  "Arquivo" (ver a nota) entra como aba só abaixo de 1000px — acima dele a nota fica à esquerda */
type AbaDaNotaJa = 'arquivo' | 'hoje' | 'sistema' | 'ficar' | 'itens' | 'lancamento';
/** Mock da nota já lançada (29/10) — a ação de cada linha da "Parcelas × sistema" */
/** NOTA-PAGA-A-VISTA-01 — 'jaPaga': a duplicata da nota paga à vista no lançamento de cima (não cria nada) */
/* NOTA-BOLETO-COMPOSTO-01 (PR 1): `substituir` (a programada vira a parcela da nota) e `excluir` (cancela a duplicata com motivo e trilha) */
type AcaoDaLinha = 'vincular' | 'substituir' | 'excluir' | 'deixar' | 'criar' | 'jaPaga';

export interface NotaParaLancar { arquivo: File; bytes: ArrayBuffer; lido: NotaLidaOk; doXml: DoXml }

export function NotaFiscalDialog({
  open, onClose, clienteId, clienteNome, nota, fazendas, contas, classificacoes, safras = [], fornecedores, onCriarFornecedor, onCriarLancamento,
  onAbrirNoLancamento, onAbrirRegistrada, onCriado, gravadores, consultarReceita = consultarCnpj, gravarItens = gravarItensSemTravar,
  gravadoresDaJuncao = GRAVADORES_DA_JUNCAO, partindoDe = null,
}: {
  open: boolean;
  /** P128a (porta 2) — a previa aberta pelo Documentos do Editar lancamento: o id dele (a linha "este lançamento" na tabela; sem ele
   *  entre os achados, nada se cria daqui — criaria a compra em dobro). `null` = o "+ Da nota" de sempre. */
  partindoDe?: string | null;
  onClose: () => void;
  clienteId: string;
  clienteNome: string | null;
  nota: NotaParaLancar;
  fazendas: Fazenda[];
  contas: ContaBancariaV2[];
  classificacoes: ClassificacaoItem[];
  safras?: Safra[];
  fornecedores: readonly FornecedorV2[];
  onCriarFornecedor: (nome: string, fazendaId: string | null, cpfCnpj?: string) => Promise<FornecedorV2 | null>;
  /** FIN-NOTA-PDF-01b — o gravador do lancamento UNICO: o da tela (`handleSave`), que devolve o id criado. */
  onCriarLancamento?: (form: LancamentoV2Form) => Promise<string | null>;
  /** O Novo lancamento de sempre, com TUDO o que foi lido e escolhido aqui (`prefillDoModal`). */
  onAbrirNoLancamento: (prefill: ReturnType<typeof prefillDoModal>) => void;
  onAbrirRegistrada: (o: OcorrenciaDaNota) => void;
  onCriado: () => void;
  /** So' para teste: os gravadores (padrao: os do banco). */
  gravadores?: Gravadores;
  /** P96a — so' para teste: juntar as soltas, ler e editar os documentos delas (padrao: os do banco). */
  gravadoresDaJuncao?: GravadoresDaJuncao;
  /** So' para teste: a consulta da Receita (padrao: `consultarCnpj`). */
  consultarReceita?: typeof consultarCnpj;
  /** ITENS-NOTA-01 — guarda os itens da nota depois de criar (padrao: `gravarItensSemTravar`; o teste troca). */
  gravarItens?: (clienteId: string, arquivo: ArrayBuffer) => Promise<string | null>;
}) {
  const qc = useQueryClient();
  /* P95 — a nota da CHAVE DIGITADA: o que a chave nao traz (emissao, valor) o operador preenche aqui; a nota e a proposta usadas daqui
     para baixo (busca, criar, anexar, abrir no Novo lancamento) ja' levam o que foi digitado */
  const [digitado, setDigitado] = useState<{ emissao: string; valorCent: number | null }>({ emissao: '', valorCent: null });
  const pelaChave = nota.lido.pelaChave === true;
  const efetiva = useMemo(() => (pelaChave ? comDadosDigitados(nota, digitado) : nota), [pelaChave, nota, digitado]);
  const { lido, doXml: doXmlLido, bytes, arquivo } = efetiva;
  /* P101 — abaixo de 1000px: as abas (Arquivo | Nota e fornecedor | Parcelas e lançamento) no lugar das duas colunas */
  const larguraDaJanela = useLarguraDaJanela();
  const estreito = larguraDaJanela < 1000;
  /* DA-NOTA ETAPA 2 — de 1100px para cima a razão social cabe INTEIRA em 2 linhas; abaixo, uma linha com "…" e o nome inteiro no title */
  const razaoEmDuasLinhas = larguraDaJanela >= 1100;
  /* DA-NOTA ETAPA 2 (6) — o aviso do rodapé SEM corte: de 1100px para cima quebra em até 3 linhas; abaixo, a linha que rola no lugar de sempre
     (a 750 o espaço entre os botões é estreito: quebrar empurrava o modal) */
  const avisoDoRodape = razaoEmDuasLinhas ? 'min-w-0 whitespace-normal leading-[11px]' : 'min-w-0 uma-linha-que-rola';
  const [aba, setAba] = useState<AbaDaNota>('nota');
  /* P163-2 — a aba da nota já lançada (abre em "No sistema hoje": é o que a pessoa confere primeiro) e as que já foram vistas (ganham ✓) */
  /* Gabriel 29/10 10:38 — abre em "No sistema hoje": o que foi achado, COMO ESTÁ (nada escondido) */
  /* DA-NOTA-ETAPAS-01 (Gabriel 19/11) — abre na etapa 1 "O que já existe" (o "No sistema hoje" entrou nela: as colunas do sistema na mesma tabela) */
  const [abaJa, setAbaJa] = useState<AbaDaNotaJa>('sistema');
  const [vistas, setVistas] = useState<ReadonlySet<AbaDaNotaJa>>(new Set<AbaDaNotaJa>(['sistema']));
  const irParaAba = (a: AbaDaNotaJa) => { setAbaJa(a); setVistas((v) => new Set(v).add(a)); };
  /* P163-2 (b) — a nota sem itens legíveis (o PDF escaneado; a NF 31776 da Vera): o XML anexado aqui traz os itens (o XML manda sobre o PDF) */
  const [itensDoXml, setItensDoXml] = useState<NotaLida['itens'] | null>(null);
  const [erroDoXml, setErroDoXml] = useState<string | null>(null);
  const [lendoXml, setLendoXml] = useState(false);
  const n = lido.nota;
  /* ── P74 — "COMO FOI PAGO?" (NOTA-CARTAO-PARCELADO-01): Duplicatas da nota | À vista | Cartão em N×. A escolha vira a PROPOSTA da nota
     (`comPagamento`) e daí para baixo é o caminho de sempre: criar, o PDF nas N, a busca de "já lançada" (procura as parcelas do cartão), o
     "No Novo lançamento" e o "Atualizar e parcelar". Abre em Duplicatas quando a nota as traz, senão À vista; só o operador muda. */
  const nDuplicatasDaNota = doXmlLido.proposta.duplicatas.length;
  const [como, setComo] = useState<ComoFoiPago>(() => comoAbre(nDuplicatasDaNota));
  /* NOTA-PAGTO-PARCELADO-01 — "Parcelado (boleto, PIX, transf., débito)": a MESMA grade do cartão, a conta normal e a forma escolhida */
  const emGrade = pagaEmGrade(como);
  const maxParcelas = maxParcelasDe(como);
  const [formaDoParcelado, setFormaDoParcelado] = useState('');
  const [cartaoId, setCartaoId] = useState('');
  const [nCartaoTexto, setNCartaoTexto] = useState('');
  const [primeira, setPrimeira] = useState('');
  const [primeiraEditada, setPrimeiraEditada] = useState(false);
  const [modoCartao, setModoCartao] = useState<ModoDasParcelas>('mensal');
  const [livresCartao, setLivresCartao] = useState<ParcelaLivre[]>([]);
  const [baseLivresCartao, setBaseLivresCartao] = useState<ParcelaLivre[] | null>(null);
  /* só as contas do tipo cartão (as ativas: a lista da tela já é a das ativas) */
  const cartoes = useMemo(() => contas.filter((c) => c.tipo_conta === 'cartao'), [contas]);
  const cartao = cartoes.find((c) => c.id === cartaoId) ?? null;
  const nomeDoCartao = cartao ? (cartao.nome_exibicao || cartao.nome_conta) : '';
  const nCartao = /^\d+$/.test(nCartaoTexto.trim()) ? Number(nCartaoTexto.trim()) : 0;
  const nCartaoValido = nCartao >= MIN_PARCELAS_DO_CARTAO && nCartao <= maxParcelas;
  /* CARTAO-VENC-FATURA-01 — a 1ª fatura SUGERIDA pela MESMA regra do Novo lançamento (`faturaDaCompra`): o cadastro do cartão (fechamento
     e vencimento; sem eles, o dia mais frequente das faturas) sobre a emissão; a parcela k na fatura k */
  const diasDoCartaoDaNota = useDiasDaFatura(cartaoId || null);
  const diaSugerido = diasDoCartaoDaNota.vencimento?.dia ?? null;
  /* a sugestão da 1ª fatura é só do cartão (no parcelado o 1º vencimento é digitado) */
  const primeiraSugerida = como === 'cartao' && diaSugerido ? faturaDaCompra(n.emissao, diaSugerido, diasDoCartaoDaNota.fechamento) : '';
  useEffect(() => { if (!primeiraEditada) setPrimeira(primeiraSugerida); }, [primeiraSugerida, primeiraEditada]);
  const sugeridaAtiva = !!primeiraSugerida && !primeiraEditada && primeira === primeiraSugerida;
  const mensalDoCartao = useMemo(() => (nCartaoValido && primeira
    ? parcelasDoMensal(parcelasDoCartao(n.totais.notaCent, nCartao, primeira, maxParcelas, sugeridaAtiva ? diaSugerido : null).map((x) => ({ numero: Number(x.numero), dataVencimento: x.vencimento, valor: x.valorCent / 100 })))
    : []), [nCartaoValido, primeira, n.totais.notaCent, nCartao, maxParcelas, sugeridaAtiva, diaSugerido]);
  const gradeDoCartao = modoCartao === 'livres' ? livresCartao : mensalDoCartao;
  const parcelasEscolhidas = useMemo(() => gradeDoCartao.map((x, i) => ({ numero: String(i + 1), vencimento: x.vencimento, valorCent: x.valorCent })), [gradeDoCartao]);
  const doXml = useMemo(() => comPagamento(doXmlLido, como, emGrade ? parcelasEscolhidas : [], formaDoParcelado), [doXmlLido, como, emGrade, parcelasEscolhidas, formaDoParcelado]);
  const trocarModoDoCartao = (m: ModoDasParcelas) => {
    if (m === 'livres') { setLivresCartao(mensalDoCartao); setBaseLivresCartao(mensalDoCartao); } else { setLivresCartao([]); setBaseLivresCartao(null); }
    setModoCartao(m);
  };
  const motivoDoCartao = !emGrade || modoCartao !== 'livres' ? null
    : livresCartao.length < MIN_PARCELAS_DO_CARTAO ? 'o parcelado pede ao menos duas parcelas' : motivoNaoSalva(livresCartao, n.totais.notaCent, 'a nota');
  const p = doXml.proposta;
  /* NOTA-FORNECEDOR-DUPLICA-01 — a resolucao e' refeita com a lista DE AGORA (a da leitura pode estar velha: o cadastro criado depois
     de ler a nota, a nota reaberta da lista). Pelo documento manda a de agora; senao, a da leitura (o resolvedor do banco); senao, a
     busca do cadastro entre os SEM documento (o nome, sem o prefixo de CNPJ do MEI, a fantasia, a razao social da Receita). */
  const [receitaNome, setReceitaNome] = useState<string | null>(null);
  const res = useMemo(() => {
    const deAgora = resolverEmitente(n.emitente, fornecedores, null, [receitaNome]);
    if (deAgora.achadoPor === 'documento') return deAgora;
    return doXml.resolucao.achadoPor ? doXml.resolucao : deAgora;
  }, [n.emitente, fornecedores, receitaNome, doXml.resolucao]);

  const [favorecidoId, setFavorecidoId] = useState<string | null>(() => resolverEmitente(n.emitente, fornecedores, null).propostoId ?? p.favorecidoId);
  /* "Cadastrar outro": criar e' escolha do operador, nunca o padrao quando ha' cadastro sem CNPJ com o mesmo nome */
  const [novoPorEscolha, setNovoPorEscolha] = useState(false);
  const [conflito, setConflito] = useState<CadastroComODocumento | null>(null);
  const [cnpjGravado, setCnpjGravado] = useState(false);
  const [uso, setUso] = useState<{ lancamentos: number; ultimo: string | null } | null>(null);
  const [fazendaId, setFazendaId] = useState<string>(p.fazendaId ?? '');
  /* NOTA-FAZENDA-PELA-IE-01 — a IE das fazendas (relida quando muda): a fazenda escolhida sem IE e a nota com a IE do destinatario =
     oferecer gravar; a fazenda com OUTRA IE = so' avisar (nunca sobrescrever) */
  const [iesDasFazendas, setIesDasFazendas] = useState<Record<string, string> | null>(null);
  const [gravarIeAberto, setGravarIeAberto] = useState(false);
  useEffect(() => {
    let vivo = true;
    const ler = () => { void iePorFazenda(clienteId).then((m) => { if (vivo) setIesDasFazendas(m); }, () => undefined); };
    ler();
    const sair = inscreverEmFazendas((c) => { if (c === clienteId) ler(); });
    return () => { vivo = false; sair(); };
  }, [clienteId]);
  const [contaId, setContaId] = useState<string>('__none__');
  const [planoId, setPlanoId] = useState<string>(p.classificacao?.plano_conta_id ?? '');
  const [receita, setReceita] = useState<DadosDoCnpj | null>(null);
  const [receitaFrase, setReceitaFrase] = useState<string | null>(null);
  const [completar, setCompletar] = useState<CampoDoEmitente[]>([]);
  const [ocupado, setOcupado] = useState<null | 'cadastrar' | 'completar' | 'criar' | 'atualizar' | 'juntar' | 'nota-lida' | 'guardar'>(null);
  /* FIN-NOTA-PDF-01b — lavoura: a safra e a cultura ('' = "Todas (rateia)"; `null` = ainda sem resposta) */
  const [safraId, setSafraId] = useState('');
  const [cultura, setCultura] = useState<string | null>(null);
  const [safraEditada, setSafraEditada] = useState(false);
  /* nota de UMA parcela: o vencimento da duplicata; sem duplicata, a emissao (em ambar, para conferir) */
  const [vencimento, setVencimento] = useState(p.duplicatas[0]?.vencimento ?? n.emissao);
  const [erro, setErro] = useState<string | null>(null);
  /* NOTA-JA-LANCADA-01 — os lancamentos que ja' parecem ser esta nota (qualquer status; cadastro parecido; numero; chave) */
  const [achados, setAchados] = useState<LancamentoJaLancado[] | null>(null);
  /* P146 — a consulta que FALHA nao vira "nada achado": o motivo fica aqui, a previa diz "Não consegui verificar…" e trava o Criar ate'
     "Tentar de novo" (`tentativa` refaz as consultas) responder. `abertosPendente`: a busca dos abertos ainda nao respondeu. */
  const [falhaJaLancada, setFalhaJaLancada] = useState<string | null>(null);
  /* Ajuste 11 — o esqueleto só na PRIMEIRA busca do modal; as seguintes (a emissão/valor digitados pela chave) não trocam a tela, só travam o botão */
  const [buscaRespondeu, setBuscaRespondeu] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  /* P128a — o caminho "Completar com a nota" sempre cria as que faltam (o mock: "completa as 6 e cria as 4 que faltam") */
  const criarFaltam = true;
  /* P128a — os TRES CAMINHOS da nota que ja' esta' no sistema (o recomendado vem marcado) */
  const [caminho, setCaminho] = useState<CaminhoDaNota['id']>('completar');
  const [mesmoAssim, setMesmoAssim] = useState<string | null>(null);
  /* NOTA-ENTREGA-FUTURA-01 (3) — o achado com OUTRA NF (a etapa 1 em seção própria): trocar para esta nota (o completar de sempre) ou criar novo */
  const [escolhaOutra, setEscolhaOutra] = useState<EscolhaDaOutraNota>('trocar');
  /* DA-NOTA-ETAPAS-01 + NOTA NÃO FINANCEIRA (Gabriel 19/11 08:03, a NF 7.891 de demonstração oferecia "Criar Lançamento" de 10.000): a CLASSE
     da nota é UMA regra (`classeDaNota`, a mesma da lista da Receita); a que não gera lançamento troca o botão principal por "Guardar a nota",
     oferece "Registrar bem de terceiro" (demonstração, comodato, conserto) e "É uma compra mesmo?" (pede o motivo). */
  const classe = useMemo(() => classeDaNota({ cfops: n.cfops ?? [], tpNF: n.tipoNota === 'entrada' ? '0' : '1', natOp: n.naturezaOperacao }, false), [n]);
  const naoFinanceira = classe.classe === 'nao_financeira' ? classe.motivo : null;
  const [compraMesmo, setCompraMesmo] = useState<string | null>(null);
  const [pedindoCompra, setPedindoCompra] = useState<string | null>(null);
  const [bemAberto, setBemAberto] = useState(false);
  const naoGera = naoFinanceira !== null && compraMesmo === null;
  /* NOTA-FORNECEDOR-COMPARAR-01 — o cadastro de HOJE, para mostrar o que a nota muda antes de gravar */
  const [comparar, setComparar] = useState<CadastroParaComparar | null>(null);

  /* a Receita: o nome inteiro (o DANFE corta) e o endereco escrito direito; nunca trava */
  useEffect(() => {
    let vivo = true;
    if (soDigitos(n.emitente.documento).length !== 14) return;
    void consultarReceita(n.emitente.documento).then((r) => {
      if (!vivo) return;
      if (r.ok === true) { setReceita(r.dados); setReceitaNome(r.dados.razaoSocial || null); } else setReceitaFrase(r.frase);
    });
    return () => { vivo = false; };
  }, [n.emitente.documento, consultarReceita]);

  const emitente = useMemo(() => emitenteComReceita(n.emitente, receita), [n.emitente, receita]);
  const razaoSocial = receita?.razaoSocial || n.emitente.nome;

  /* fornecedor achado: o que a nota completa nele. (D1, Gabriel 30/10: os lançamentos abertos do fornecedor não são mais procurados aqui —
     o "Atualizar este / Atualizar e parcelar" saiu da criação; o aberto se completa pelo "Ler a NF" do Editar dele) */
  useEffect(() => {
    let vivo = true;
    if (!favorecidoId) { setCompletar([]); return; }
    void camposQueOEmitenteCompleta(clienteId, favorecidoId, emitente).then((c) => { if (vivo) setCompletar(c.filter((x) => x !== 'tipo_pessoa')); });
    return () => { vivo = false; };
  }, [clienteId, favorecidoId, emitente]);

  /* NOTA-JA-LANCADA-01 — antes de oferecer criar: a nota ja' esta' lancada? (refeito quando a Receita traz a razao social inteira) */
  /* P95 — pela chave, sem a emissao digitada nao ha' parcela para casar pelo valor: busca so' pelo numero e pela chave */
  const parcelasDaBusca = useMemo(() => (p.duplicatas.length || n.emissao ? parcelasParaCasar(p.duplicatas, n.totais.notaCent, p.duplicatas[0]?.vencimento ?? n.emissao) : []),
    [p.duplicatas, n.totais.notaCent, n.emissao]);
  useEffect(() => {
    let vivo = true;
    /* P128a (decisao b) — a nota ja' anexada a um LANCAMENTO nao bloqueia: e' o ponto de partida, a busca roda igual. Na OC, para aqui. */
    if (doXml.ocorrencias.some((o) => o.origem === 'oc')) { setAchados([]); setFalhaJaLancada(null); setBuscaRespondeu(true); return; }
    /* P146 — enquanto a busca nao responde, `achados` = null (o Criar espera); falhou = o motivo, NUNCA lista vazia */
    setAchados(null); setFalhaJaLancada(null);
    void notaJaLancada(clienteId, {
      parcelas: parcelasDaBusca, numero: p.numeroDocumento || n.numero, chave: n.chave, emitenteDocumento: n.emitente.documento,
      nomes: [n.emitente.nome, n.emitente.fantasia, receitaNome],
      /* P128c — pela porta 2, o lançamento aberto é a âncora (ele + os irmãos do parcelamento dele, do mesmo fornecedor) */
      lancamento: partindoDe,
    }).then((r) => {
      if (!vivo) return;
      setBuscaRespondeu(true);
      if (r.ok === false) setFalhaJaLancada(r.motivo); else setAchados(r.valor);
    });
    return () => { vivo = false; };
  }, [clienteId, doXml.ocorrencias.length, parcelasDaBusca, p.numeroDocumento, n.numero, n.chave, n.emitente.documento, n.emitente.nome, n.emitente.fantasia, receitaNome, tentativa, partindoDe]);
  /* D — a nota que so' tem lancamento CANCELADO nao esta' lancada: o rodape so' diz quantos */
  const canceladosSo = useMemo(() => (achados && !achados.some((l) => !l.cancelado) ? canceladosDaNota(achados) : []), [achados]);
  /* NOTA-PAGTO-PARCELADO-01 P1 — os lançamentos que o operador ESCOLHEU À MÃO ("Outros lançamentos do fornecedor") entram nos achados como
     'escolhido' e seguem o caminho de sempre (Parcelas × sistema, a ação Vincular, o Aplicar) */
  const [escolhidos, setEscolhidos] = useState<LancamentoJaLancado[]>([]);
  const [vendoOutros, setVendoOutros] = useState(false);
  /* NF-121332 (Chat 30/11 07:18): o nº DESTA nota separa a compra de outra NF (nunca "É esta" para a parcela dela) */
  const jaLancada = useMemo(() => (achados ? casarJaLancados(parcelasDaBusca, comEscolhidos(achados, escolhidos), n.totais.notaCent, p.numeroDocumento || n.numero) : null),
    [achados, escolhidos, parcelasDaBusca, n.totais.notaCent, p.numeroDocumento, n.numero]);
  /* Caso 3 (Gabriel 29/10 11:33, a M2 NF 14.222) — a nota À VISTA no CARTÃO em N (1 duplicata; as achadas valem nota ÷ N): N é o da divisão
     (nunca o número achado); a POSIÇÃO de cada uma pela descrição ou pela ordem das faturas — discordam, a tela PERGUNTA (`leituraDoCartao`) e
     nada se grava antes; as que faltam nascem nas faturas (o mesmo dia, mês a mês). */
  const noCartao = useMemo(() => {
    if (!jaLancada?.emParcelas || jaLancada.pelaNota.some((l) => l.por.includes('soma'))) return null;
    const nC = nDasParcelas(jaLancada);
    const dasN = jaLancada.pelaNota.filter((l) => !l.cancelado && jaLancada.fracoes.get(l.id) === nC);
    /* só com a evidência do CARTÃO: uma achada numa conta de cartão, ou a condição de pagamento da nota diz cartão */
    const doCartao = dasN.some((l) => contas.find((k) => k.id === l.contaBancariaId)?.tipo_conta === 'cartao')
      || /cart[aã]o/i.test(n.informacoesComplementares ?? '');
    /* NOTA-PARCELAR-01 (Gabriel 18/11, a NF 5.629 da madeira) — a nota SEM duplicata (o papel não diz como foi paga) e a achada vale nota ÷ N:
       foi paga em N parcelas FORA do cartão. O mesmo caminho do Caso 3: cada achada na sua posição, as que faltam nascem mês a mês. Sem
       número na descrição, a posição é a da ordem (a 1ª achada = 1) e nada se pergunta. */
    const semDuplicata = p.duplicatas.length === 0;
    if (!(nC >= 2 && dasN.length && (doCartao || semDuplicata))) return null;
    const lidas = posicoesNoCartao(dasN, nC);
    const leituras = !doCartao && !lidas.pelaDescricao && lidas.pelaOrdem ? { ...lidas, concordam: true } : lidas;
    return { n: nC, achadas: dasN, parteCent: Math.round(n.totais.notaCent / nC), leituras, cartao: doCartao };
  }, [jaLancada, n.totais.notaCent, n.informacoesComplementares, contas, p.duplicatas.length]);
  const [leituraDoCartao, setLeituraDoCartao] = useState<'descricao' | 'ordem' | null>(null);
  useEffect(() => { setLeituraDoCartao(null); }, [noCartao]);
  const posicoesDoCartao = !noCartao ? null : noCartao.leituras.concordam ? noCartao.leituras.pelaOrdem
    : leituraDoCartao === 'descricao' ? noCartao.leituras.pelaDescricao : leituraDoCartao === 'ordem' ? noCartao.leituras.pelaOrdem : null;
  /* as que faltam: as do cartão (posições sem achada), ou as de sempre */
  const faltamDaNota = useMemo(() => (noCartao && posicoesDoCartao
    ? parcelasQueFaltamNoCartao(noCartao.achadas, posicoesDoCartao, noCartao.n, noCartao.parteCent, n.totais.notaCent) : jaLancada?.faltam ?? []),
  [noCartao, posicoesDoCartao, jaLancada, n.totais.notaCent]);
  /* o N da nota (a descrição "k/N", a junção): o do cartão, ou o das parcelas da nota */
  const nDaNota = noCartao ? noCartao.n : parcelasDaBusca.length;
  /* P128b-N1 — a parcela que falta nasce com a conta das irmãs quando todas têm a mesma: a Conta da prévia COMEÇA nela (à vista, troca-se);
     sem conta única (divergem ou alguma sem conta), "conta" entra no "Falta:" e o Criar fica apagado até escolher */
  /* Caso 3 — no cartão, a que nasce vai no CARTÃO das irmãs (a única conta de cartão entre as achadas), mesmo com uma delas na c/c */
  const cartaoDasIrmas = noCartao ? (() => {
    const ids = [...new Set(noCartao.achadas.map((l) => l.contaBancariaId).filter((c): c is string => !!c))].filter((c) => contas.find((k) => k.id === c)?.tipo_conta === 'cartao');
    return ids.length === 1 ? ids[0] : null;
  })() : null;
  const contaDasIrmas = cartaoDasIrmas ?? (jaLancada && faltamDaNota.length > 0 ? contaUnicaDasIrmas(jaLancada.alvos) : null);
  /* Mock da nota já lançada (Gabriel 29/10): a AÇÃO de cada linha da "Parcelas × sistema" — a achada "Vincular a nota" (a parecida: "É esta:
     vincular") ou "Deixar como está"; a que falta "Criar" ou "Não criar". O padrão é vincular/criar; a escolha vale para a prévia, a junção, a
     gravação e o anexar. (Substituir e "Não é esta: criar nova" são item próprio.) */
  const [acoes, setAcoes] = useState<ReadonlyMap<string, AcaoDaLinha>>(new Map());
  useEffect(() => { setAcoes(new Map()); }, [jaLancada]);
  /* NOTA-BOLETO-COMPOSTO-01 (PR 1) — a "só no sistema" nasce "fica de fora" (como a tabela escreve); as outras achadas, vincular */
  const acaoDoLancamento = (id: string): AcaoDaLinha => acoes.get(id) ?? (ficaDeForaPorPadrao(jaLancada, id) ? 'deixar' : 'vincular');
  const recebeANota = (id: string) => { const a = acaoDoLancamento(id); return a === 'vincular' || a === 'substituir'; };
  /* NOTA-PAGA-A-VISTA-01 — com a nota paga à vista num lançamento, a duplicata vem "Já paga no lançamento acima" (criar é escolha) */
  const acaoDaFalta = (numero: number): AcaoDaLinha => acoes.get(`falta:${numero}`) ?? (jaLancada?.aVista ? 'jaPaga' : 'criar');
  const alvosEscolhidos = (jaLancada?.alvos ?? []).filter((l) => recebeANota(l.id));
  /* as achadas a EXCLUIR (duplicatas não pagas): canceladas com motivo e trilha depois do Aplicar (D1) */
  const excluidosEscolhidos = (jaLancada?.alvos ?? []).filter((l) => acaoDoLancamento(l.id) === 'excluir');
  const substituidosEscolhidos = alvosEscolhidos.filter((l) => acaoDoLancamento(l.id) === 'substituir');
  /* DA-NOTA-VALOR-NAO-ATUALIZA (01/12): a nota SEM duplicata reconhecida numa PROGRAMADA só (o previsto e o pago têm caminho próprio) = a nota INTEIRA está nela — a "que falta"
     seria a mesma nota outra vez (o print: "vincular 1 e criar 1"); o lançamento se compara com o total e nada nasce */
  const alvosQueRecebem = (jaLancada?.alvos ?? []).filter((l) => recebeANota(l.id));
  const alvoDaNotaInteira = !!jaLancada && p.duplicatas.length === 0 && !jaLancada.emParcelas && !jaLancada.aVista && alvosQueRecebem.length === 1
    && alvosQueRecebem[0].status === 'programado' && !alvosQueRecebem[0].pagamento && !alvosQueRecebem[0].conciliado ? alvosQueRecebem[0] : null;
  const faltamEscolhidas = alvoDaNotaInteira ? [] : faltamDaNota.filter((x) => acaoDaFalta(x.n) === 'criar');
  /* "No sistema hoje" — a fazenda, o subcentro e o fornecedor de cada achado como estão no banco (só leitura; falhou = a aba diz) */
  const [comoHoje, setComoHoje] = useState<Consulta<ComoEstaHoje[]> | null>(null);
  /* DA-NOTA-JUROS-01 — o motivo do pago ≠ nota escolhido pelo operador (nulo = o sugerido) */
  const [escolhaDaDiferenca, setEscolhaDaDiferenca] = useState<EscolhaDaDiferenca | null>(null);
  const idsDosAchados = (jaLancada?.alvos ?? []).map((l) => l.id).join(',');
  useEffect(() => {
    if (!idsDosAchados) { setComoHoje(null); return; }
    let vivo = true;
    void comoEstaoHoje(clienteId, idsDosAchados.split(',')).then((r) => { if (vivo) setComoHoje(r); });
    return () => { vivo = false; };
  }, [clienteId, idsDosAchados]);
  /* "Como vai ficar" fica montada (escondida fora da aba): o botão único "Aplicar: …" grava por ela de qualquer aba */
  const [estadoDaPrevia, setEstadoDaPrevia] = useState<EstadoDaPrevia | null>(null);
  /* "Itens (N)" — a MESMA vista do cadastro (ItensDaNota + ContasDosItens): os itens fiscais pela chave (os guardados) ou do XML; a conta por item
     fica PENDENTE e o Aplicar a grava pela divisão de hoje (1 lançamento: pelos itens; a compra juntada: a mesma proporção nas N) */
  /* Ajuste 12 — uma vez, já na versão final: os guardados pela chave ou os do próprio arquivo; `itensCarregando` = o esqueleto da versão final */
  const [xmlDosItens, setXmlDosItens] = useState<File | null>(null);
  const itensDaTela = useItensDaNotaDaTela({ clienteId, chave: n.chave || null, arquivo: xmlDosItens ?? arquivo });
  const itensFiscais = itensDaTela.nota;
  const itensCarregando = itensDaTela.carregando;
  const [contasDosItens, setContasDosItens] = useState<ReadonlyMap<number, string> | null>(null);
  /* P163-2 — a aba 2 diz o que DIFERE entre as achadas (a descrição, a competência, a conta); a aba 3 escolhe o que padronizar */
  const diferencasDasAchadas = useMemo(() => {
    const a = jaLancada?.alvos ?? [];
    if (a.length < 2) return null;
    const partes: string[] = [];
    const nDesc = new Set(a.map((l) => (l.descricao ?? '').trim())).size;
    if (nDesc > 1) partes.push(`descrição (${nDesc} jeitos)`);
    const comps = [...new Set(a.flatMap((l) => (l.competencia ? [l.competencia] : [])))].sort();
    if (comps.length > 1) partes.push(`competência (${comps.map((c) => dataInteira(c)).join(', ')})`);
    /* Caso 3 — a conta e a safra ditas pelo NOME e por quantas ("1 em Sicredi Lavoura, 2 em Cartão Sicredi Lavoura"; "25/26 × 26/27") */
    const quantasPor = (chaves: (string | null)[], nome: (c: string | null) => string) => {
      const m = new Map<string, number>();
      for (const c of chaves) m.set(nome(c), (m.get(nome(c)) ?? 0) + 1);
      return [...m].map(([k, q]) => `${q} em ${k}`).join(', ');
    };
    const contasDe = a.map((l) => l.contaBancariaId ?? null);
    if (new Set(contasDe).size > 1) partes.push(`conta (${quantasPor(contasDe, (c) => { const k = c ? contas.find((x) => x.id === c) : undefined; return k ? (k.nome_exibicao || k.nome_conta) : c ? 'outra conta' : 'sem conta'; })})`);
    const safrasDe = a.map((l) => (comoHoje?.ok ? comoHoje.valor.find((x) => x.id === l.id)?.safraId ?? null : null));
    if (comoHoje?.ok && new Set(safrasDe).size > 1) partes.push(`safra (${quantasPor(safrasDe, (c) => { const k = c ? safras.find((x) => x.id === c) : undefined; return k ? (k.codigo || k.nome) : 'sem safra'; })})`);
    return partes.length ? `Diferente entre elas: ${partes.join(', ')}. Acerte marcando a coluna em "Como vai ficar".` : null;
  }, [jaLancada, contas, safras, comoHoje]);
  const contaDasIrmasPosta = useRef<string | null>(null);
  useEffect(() => {
    if (!contaDasIrmas || contaDasIrmasPosta.current === contaDasIrmas) return;
    contaDasIrmasPosta.current = contaDasIrmas;
    setContaId((c) => (c === '__none__' ? contaDasIrmas : c));
  }, [contaDasIrmas]);
  /* P128a — a TABELA SISTEMA × NOTA e a frase do que foi achado (a mesma lista, as mesmas contas) */
  const linhasBase = useMemo(() => (jaLancada ? linhasSistemaNota(jaLancada, n.totais.notaCent) : []), [jaLancada, n.totais.notaCent]);
  /* Caso 3 — no cartão com a posição decidida: as N posições da nota, cada achada no lugar dela e as que faltam (só na nota → criar) */
  const linhasDaTabelaAntes = useMemo((): LinhaSistemaNota[] => {
    if (!noCartao || !posicoesDoCartao) return linhasBase;
    const porK = new Map<number, LinhaSistemaNota>();
    for (const x of linhasBase) {
      const k = x.sistema ? posicoesDoCartao.get(x.sistema.id) : undefined;
      if (k && x.sistema) porK.set(k, { ...x, rotulo: `${k}/${noCartao.n}`, notaVencimento: x.sistema.vencimento, notaValorCent: noCartao.parteCent, difData: false });
    }
    for (const f of faltamDaNota) porK.set(f.n, { chave: `p${f.n}`, rotulo: `${f.n}/${noCartao.n}`, sistema: null, notaVencimento: f.vencimento,
      notaValorCent: f.valorCent, situacao: 'so_na_nota', difValor: false, difData: false });
    const fora = linhasBase.filter((x) => !x.sistema || !posicoesDoCartao.has(x.sistema.id));
    return [...[...porK].sort((a, b) => a[0] - b[0]).map(([, x]) => x), ...fora];
  }, [noCartao, posicoesDoCartao, linhasBase, faltamDaNota]);
  /* DA-NOTA-VALOR-NAO-ATUALIZA (Gabriel 01/12 13:47, Mocellin NF 3: programada 3.600 × nota 4.063,60 dizia "nenhuma difere" e tinha 🔒) — a nota
     SEM duplicata reconhecida num lançamento só (o que RECEBE a nota): ele se compara com o TOTAL da nota e a situação vem do STATUS dele (o
     não pago = programada, sem cadeado; o cadeado é só do pago/conciliado). Antes: achado "pela nota" = "só no sistema", sem valor ao lado. */
  const linhasDaTabela = useMemo((): LinhaSistemaNota[] => {
    /* o PREVISTO tem caminho próprio (NOTA-ATUALIZA-PREVISTO-01: "É esta" + participação) — `alvoDaNotaInteira` já o deixa de fora */
    const alvo = alvoDaNotaInteira;
    if (!alvo) return linhasDaTabelaAntes;
    const situacao: LinhaSistemaNota['situacao'] = alvo.conciliado ? 'conciliada'
      : alvo.status === 'realizado' || alvo.status === 'conciliado' || !!alvo.pagamento ? 'realizada' : 'programada';
    /* a nota INTEIRA está neste lançamento: a linha "só na nota → criar" seria a MESMA nota outra vez (o print: "vincular 1 e criar 1" e a linha
       nova com o texto cru do DANFE) — sai */
    return linhasDaTabelaAntes.filter((x) => x.situacao !== 'so_na_nota').map((x) => (x.sistema?.id !== alvo.id ? x
      : { ...x, situacao, notaValorCent: n.totais.notaCent, difValor: alvo.valorCent !== n.totais.notaCent }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linhasDaTabelaAntes, jaLancada, p.duplicatas.length, n.totais.notaCent, acoes]);
  /* NOTA-ETAPA1-CANDIDATOS-01 (mock aprovado 02/12 13:34) — a duplicata casada + os "só no sistema" de MESMO valor = um grupo: rádio por linha,
     só UM recebe a nota (a duplicata pré-escolhe: o casado vem 'vincular', os outros 'deixar' — as ações de sempre) */
  const gruposDaNota = useMemo(() => gruposDeEscolha(linhasDaTabela), [linhasDaTabela]);
  const grupoDoLancamento = useMemo(() => new Map(gruposDaNota.flatMap((g) => g.ids.map((id): [string, GrupoDeEscolha] => [id, g]))), [gruposDaNota]);
  const escolhidoDoGrupo = (g: GrupoDeEscolha): string | null => g.ids.find((id) => recebeANota(id)) ?? null;
  const escolherNoGrupo = (g: GrupoDeEscolha, id: string) => setAcoes((m) => {
    const novo = new Map(m);
    for (const c of g.ids) novo.set(c, c === id ? 'vincular' : 'deixar');
    return novo;
  });
  /* NOTA-ATUALIZA-PREVISTO-01 (Gabriel 06/11) — PREVISTO É ESTIMATIVA: a parcela da nota casada com um previsto ("É esta") ATUALIZA o previsto
     (valor pela participação, nº, nota, itens): sai do "Criar" e o Resultado conta o valor novo. Vencimento: o do previsto, salvo duplicata com
     data própria (R2). Participação (R3): padrão 100%; o resto é "parte paga por outro", só informativa. O pago nunca entra (R4). */
  const [participacaoEscolhida, setParticipacaoEscolhida] = useState<number | null>(null);
  /* R3 — a sugestão do % pelo histórico do fornecedor (os 3 últimos pagos com a mesma parte da nota); nunca pela descrição. O operador confirma. */
  const [participacaoSugerida, setParticipacaoSugerida] = useState<number | null>(null);
  const temPrevistoEscolhido = !!jaLancada && linhasDaTabela.some((x) => x.situacao === 'so_no_sistema' && x.sistema?.status === 'previsto');
  useEffect(() => {
    setParticipacaoSugerida(null);
    if (!temPrevistoEscolhido || !favorecidoId) return;
    let vivo = true;
    void historicoDaParticipacao(clienteId, favorecidoId).then((h) => { if (vivo) setParticipacaoSugerida(participacaoDoHistorico(h)); });
    return () => { vivo = false; };
  }, [clienteId, favorecidoId, temPrevistoEscolhido]);
  useEffect(() => { setParticipacaoEscolhida(null); }, [jaLancada]);
  const participacaoPct = participacaoEscolhida ?? participacaoSugerida ?? 100;
  const pares: PrevistoQueAtualiza[] = jaLancada ? previstosQueAtualizam({ linhas: linhasDaTabela, recebeANota, faltam: faltamEscolhidas,
    duplicatasComData: p.duplicatas.length > 0, emissao: n.emissao || null, participacaoPct }) : [];
  const parDoPrevisto = new Map(pares.map((x) => [x.lancamentoId, x]));
  const chaveDosPares = pares.map((x) => `${x.lancamentoId}:${x.valorNovoCent}:${x.vencimentoMuda ? x.vencimentoQueFica : ''}`).join(',');
  const faltamQueNascem = faltamEscolhidas.filter((f) => !pares.some((x) => x.parcelaN === f.n));
  /* a nota que CONTA para este cliente: participação × nota (a guarda "não passa da nota" e o banco comparam com ela) */
  const notaQueContaCent = pares.length ? valorPelaParticipacao(n.totais.notaCent, participacaoPct) : n.totais.notaCent;
  const parteDeOutroCent = n.totais.notaCent - notaQueContaCent;
  /* P128a (porta 2) — o lancamento aberto no Editar que a busca NAO achou: nada se cria daqui (a ancora pelo lancamento e' o P128c) */
  const naoAchouOAberto = !!partindoDe && achados !== null && !achados.some((l) => l.id === partindoDe && !l.cancelado);
  /* o resumo em colunas da aba Parcelas: quantas na nota, quantas no sistema (vivas) e a diferença nota − sistema (os valores de hoje) */
  const vivosNoSistema = (jaLancada?.alvos ?? []).filter((l) => !l.cancelado);
  const nNoSistema = vivosNoSistema.length;
  const difNotaSistemaCent = n.totais.notaCent - vivosNoSistema.reduce((t, l) => t + l.valorCent, 0);
  const fraseAchado = jaLancada ? `${fraseDoAchado(jaLancada, linhasDaTabela, n.totais.notaCent)}${naoAchouOAberto ? ' · o lançamento aberto não foi achado por esta nota' : ''}` : '';
  /* P128b — os lançamentos da prévia campo a campo: os do sistema que RECEBEM a nota (o "só no sistema" fica fora), na ordem da tabela,
     com o rótulo da parcela e o que a nota diz (o caminho 2 leva valor e vencimento da nota às programadas) */
  /* Caso 3 — a posição na nota ("6/10") de cada linha do cartão (o rótulo da linha já é ela) */
  const posicaoDaLinha = (x: LinhaSistemaNota): { k: number; n: number } | null => {
    if (!noCartao || !posicoesDoCartao || !x.sistema) return null;
    const k = posicoesDoCartao.get(x.sistema.id);
    return k ? { k, n: noCartao.n } : null;
  };
  /* Caso 3 — sem a posição decidida, nada se grava */
  const posicaoPendente = !!noCartao && !posicoesDoCartao;
  /* a pergunta da posição: as leituras que existem, com as posições de cada uma */
  const lista = (m: ReadonlyMap<string, number>) => [...m.values()].sort((a, b) => a - b).join(', ');
  const opcoesDaLeitura: { valor: 'descricao' | 'ordem'; rotulo: string }[] = [];
  if (noCartao?.leituras.pelaDescricao) opcoesDaLeitura.push({ valor: 'descricao', rotulo: `pela descrição: ${lista(noCartao.leituras.pelaDescricao)}` });
  if (noCartao?.leituras.pelaOrdem) opcoesDaLeitura.push({ valor: 'ordem', rotulo: `pela ordem das faturas: ${lista(noCartao.leituras.pelaOrdem)}` });
  /* Caso 3 — a frase: "a nota tem 10 parcelas e achei 3 (R$ 4.420,50 de R$ 14.735,00) — faltam 7" */
  const fraseDoCartao = noCartao && (noCartao.achadas.length < noCartao.n || !noCartao.leituras.concordam) ? (() => {
    const somaCent = noCartao.achadas.reduce((t, l) => t + l.valorCent, 0);
    const faltamN = noCartao.n - noCartao.achadas.length;
    const como = noCartao.cartao ? `é à vista no cartão em ${noCartao.n} parcelas` : `não traz duplicatas e foi paga em ${noCartao.n} parcelas (nota ÷ ${noCartao.n})`;
    return `A nota ${como} e achei ${noCartao.achadas.length} (R$ ${reais(somaCent)} de R$ ${reais(n.totais.notaCent)})${faltamN ? ` — faltam ${faltamN}` : ''}`
      + (noCartao.leituras.concordam || posicoesDoCartao ? '.' : `: diga a posição delas${noCartao.cartao ? ' no cartão' : ''} para seguir.`);
  })() : null;
  const alvosDaPrevia = useMemo((): AlvoDaPrevia[] => {
    const alvos = new Set((jaLancada?.alvos ?? []).filter((l) => recebeANota(l.id)).map((l) => l.id));
    return linhasDaTabela.flatMap((x) => (x.sistema && alvos.has(x.sistema.id)
      ? [{ id: x.sistema.id, programada: x.situacao === 'programada' || parDoPrevisto.has(x.sistema.id),
        notaValorCent: parDoPrevisto.get(x.sistema.id)?.valorNovoCent ?? x.notaValorCent,
        notaVencimento: parDoPrevisto.has(x.sistema.id) ? (parDoPrevisto.get(x.sistema.id)?.vencimentoMuda ? parDoPrevisto.get(x.sistema.id)?.vencimentoQueFica ?? null : null) : x.notaVencimento,
        pagamento: x.sistema.pagamento, ...(parDoPrevisto.has(x.sistema.id) ? { atualizar: true, valorAntigoCent: x.sistema.valorCent } : {}),
        ...(acaoDoLancamento(x.sistema.id) === 'substituir' ? { substituir: true } : {}),
        descricaoHoje: x.sistema.descricao, ...(posicaoDaLinha(x) ? { posicao: posicaoDaLinha(x) ?? undefined } : {}) }] : []));
  }, [jaLancada, linhasDaTabela, acoes, chaveDosPares]);
  const rotulosDaPrevia = useMemo(() => Object.fromEntries(linhasDaTabela.flatMap((x) => (x.sistema ? [[x.sistema.id, x.rotulo]] : []))), [linhasDaTabela]);
  /* P128a (decisao c) — as PROGRAMADAS que diferem da nota (valor ou vencimento): so' elas o caminho 2 atualiza */
  const programadasQueDiferem = linhasDaTabela.filter((x) => x.situacao === 'programada' && (x.difValor || x.difData)).length;
  /* DA-NOTA-VALOR-NAO-ATUALIZA (regra do documento, 28/11): a programada reconhecida pela nota vai ao valor/vencimento DA NOTA por padrão — a caixa
     nasce MARCADA quando alguma difere (o operador pode desmarcar; depois que ele mexe, a escolha dele fica) */
  const caminhoTocado = useRef(false);
  const escolherCaminho = (c: CaminhoDaNota['id']) => { caminhoTocado.current = true; setCaminho(c); };
  useEffect(() => {
    if (!caminhoTocado.current && programadasQueDiferem > 0) setCaminho((c) => (c === 'completar' ? 'atualizar' : c));
  }, [programadasQueDiferem]);
  /* P96a — as N soltas desta nota (todas as N frações, nenhuma já parcela): o gesto principal vira "Juntar as N e anexar" */
  /* URGENTE 29/10 + Gabriel 08:26 — JUNTAR É O PADRÃO: sem o "k/N", as achadas da nota que são exatamente as N duplicatas também se juntam;
     quando não junta, a frase diz por quê (nunca calado). A caixinha na aba "Parcelas × sistema" vem marcada; desmarcar = só completar. */
  const nACriar = faltamQueNascem.length;
  const nDeixadas = (jaLancada?.alvos.length ?? 0) - alvosEscolhidos.length;
  const juncao = useMemo(() => juncaoDaNota(jaLancada, noCartao ? noCartao.n : p.duplicatas.length, { aCriar: nACriar, deixadas: nDeixadas }),
    [jaLancada, noCartao, p.duplicatas.length, nACriar, nDeixadas]);
  const soltas = juncao.soltas;
  const [juntarMarcado, setJuntarMarcado] = useState(true);
  const juntarAgora = !!soltas && juntarMarcado;
  /* Mock da nota já lançada (29/10) — o EFEITO de cada linha da "Parcelas × sistema", pela ação escolhida (paga/conciliada: o 🔒 — valor, data e
     conta não mudam). A descrição: a sem informação ("Parcela 3 - None") leva a da nota; a escrita fica e ganha só o "k/N". */
  const numeroDaFalta = (x: LinhaSistemaNota): number | null =>
    faltamDaNota.find((f) => f.vencimento === x.notaVencimento && f.valorCent === x.notaValorCent)?.n ?? null;
  const efeitoDaLinha = (x: LinhaSistemaNota): { texto: string; curto: string; cadeado: boolean } => {
    const l = x.sistema;
    const naCompra = juntarAgora ? ` · entra na compra como ${x.rotulo}` : '';
    if (x.situacao === 'so_na_nota') {
      const nF = numeroDaFalta(x);
      /* NOTA-PAGTO-PARCELADO-01 P1 — com lançamentos escolhidos pelo operador nada "falta": a parcela da nota não nasce (seria em dobro) */
      if (nF === null && escolhidos.length > 0) return { texto: 'não é criada: os lançamentos escolhidos pagam a nota', curto: 'não é criada', cadeado: false };
      if (nF !== null && acaoDaFalta(nF) === 'deixar') return { texto: 'não é criada', curto: 'não é criada', cadeado: false };
      if (nF !== null && acaoDaFalta(nF) === 'jaPaga') return { texto: 'já paga no lançamento acima: não cria nada', curto: 'não cria nada', cadeado: false };
      /* NOTA-ATUALIZA-PREVISTO-01 — a parcela que vai para o previsto não nasce */
      if (nF !== null && pares.some((x) => x.parcelaN === nF)) return { texto: 'vai para o previsto: não cria outro', curto: 'vai para o previsto', cadeado: false };
      const c = contaEscolhida ? contas.find((k) => k.id === contaEscolhida) : undefined;
      return { texto: `nasce programada${c ? ` · conta ${c.nome_exibicao || c.nome_conta}` : ''}${naCompra}`, curto: juntarAgora ? `nasce como ${x.rotulo}` : 'nasce programada', cadeado: false };
    }
    if (!l) return { texto: 'fica de fora (não é desta nota)', curto: 'fica de fora', cadeado: false };
    const acao = acaoDoLancamento(l.id);
    /* NOTA-BOLETO-COMPOSTO-01 (PR 1) — o efeito diz a ACAO escolhida (a tabela e o botão leem a mesma regra) */
    /* NOTA-JA-LANCADA-FILIAL-01 — o "talvez" da janela larga (mesmo valor, o emitente pela raiz do CNPJ, até 90 dias): diz quantos dias e o caminho */
    if (acao === 'deixar' && soPelaJanela(l)) {
      const dDoLanc = l.pagamento ?? l.vencimento ?? l.competencia;
      const dias = dDoLanc && n.emissao ? Math.round((Date.parse(`${dDoLanc.slice(0, 10)}T00:00:00Z`) - Date.parse(`${n.emissao.slice(0, 10)}T00:00:00Z`)) / 86_400_000) : null;
      return { texto: `talvez já lançado: o mesmo valor do fornecedor${dias !== null ? `, ${Math.abs(dias)} dias ${dias >= 0 ? 'depois' : 'antes'} da emissão` : ''} — "É esta: vincular" se for a mesma compra (nada muda no valor nem no pagamento)`,
        curto: 'talvez esta?', cadeado: false };
    }
    if (acao === 'deixar') return x.situacao === 'so_no_sistema'
      ? { texto: 'fica de fora (não recebe a nota)', curto: 'fica de fora', cadeado: false }
      : { texto: 'fica como está (não recebe a nota)', curto: 'fica como está', cadeado: false };
    if (acao === 'excluir') return { texto: 'é cancelado (duplicata), com o motivo na trilha', curto: 'cancelado', cadeado: false };
    const paga = x.situacao === 'conciliada' || x.situacao === 'realizada';
    /* NOTA-PAGA-A-VISTA-01 — vincular só liga: a nota e o PDF; valor, vencimento, pagamento e descrição ficam (sem "k/N") */
    if (jaLancada?.aVista && l.id === jaLancada.aVista.id) {
      return { texto: 'recebe a nota e o PDF · valor, vencimento e pagamento não mudam', curto: 'recebe a nota', cadeado: paga };
    }
    const par = parDoPrevisto.get(l.id);
    if (par) {
      return { texto: `atualiza o previsto · R$ ${reais(par.valorAntigoCent)} → ${reais(par.valorNovoCent)}${participacaoPct < 100 ? ` (${participacaoPct}% da nota)` : ''} · venc. ${par.vencimentoMuda ? 'da nota' : 'fica'} ${dataInteira(par.vencimentoQueFica)}`,
        curto: 'atualiza o previsto', cadeado: false };
    }
    const descricao = descricaoSemInformacao(l.descricao) ? ' · descrição da nota' : ` · "… ${x.rotulo}"`;
    const daNota = !paga && (caminho === 'atualizar' || acao === 'substituir') && (x.difData || x.difValor)
      ? ` · ${x.difData && x.notaVencimento ? `venc. ${dataInteira(l.vencimento).slice(0, 5)} → ${dataInteira(x.notaVencimento).slice(0, 5)}` : ''}${x.difData && x.difValor ? ', ' : ''}${x.difValor && x.notaValorCent !== null ? `valor → ${reais(x.notaValorCent)}` : ''} (da nota)` : '';
    return { texto: `ganha nº e nota${descricao}${naCompra}${daNota}`, curto: juntarAgora ? `entra como ${x.rotulo}` : 'recebe a nota', cadeado: paga };
  };
  /* a AÇÃO na linha (o menu da casa): a achada — "Vincular a nota" (a parecida: "É esta: vincular") ou "Deixar como está"; a que falta — "Criar"
     ou "Não criar"; a só no sistema não tem ação */
  const acaoDaLinhaUI = (x: LinhaSistemaNota, parecida: boolean): ReactNode => {
    const l = x.sistema;
    const nF = x.situacao === 'so_na_nota' ? numeroDaFalta(x) : null;
    if (!l && nF === null) return <span className="text-muted-foreground">—</span>;
    if (!l && nF !== null && pares.some((x) => x.parcelaN === nF)) {
      return <span className="text-muted-foreground" data-testid="nota-acao-no-previsto" title="A parcela da nota atualiza o previsto escolhido (É esta): não nasce outra.">no previsto</span>;
    }
    const chave = l ? l.id : `falta:${nF ?? 0}`;
    const atual = l ? acaoDoLancamento(l.id) : acaoDaFalta(nF ?? 0);
    const aVista = jaLancada?.aVista ?? null;
    const opcoes: { valor: AcaoDaLinha; rotulo: string; curto: string }[] = l && aVista && l.id === aVista.id
      ? [{ valor: 'vincular', rotulo: 'Pago à vista: a nota inteira neste lançamento', curto: 'Pago à vista' },
        { valor: 'deixar', rotulo: 'Deixar como está', curto: 'Deixar' }]
      : l
      /* NOTA-BOLETO-COMPOSTO-01 (PR 1) — Vincular · Substituir (a programada vira a parcela da nota) · Excluir (a duplicata NÃO paga: cancela com
         motivo e trilha) · Fica de fora. A paga (realizada/conciliada) só vincula ou fica: valor, data e conta não mudam; nunca se cancela daqui. */
      ? (() => {
        const paga = l.conciliado || l.status === 'realizado' || l.status === 'conciliado' || !!l.pagamento;
        const fora = x.situacao === 'so_no_sistema';
        return [
          { valor: 'vincular' as const, rotulo: parecida ? 'É esta: vincular' : 'Vincular a nota', curto: parecida ? 'É esta' : 'Vincular' },
          ...(!paga && !fora && (x.difValor || x.difData) ? [{ valor: 'substituir' as const, rotulo: 'Substituir pela parcela da nota (valor e vencimento)', curto: 'Substituir' }] : []),
          ...(!paga ? [{ valor: 'excluir' as const, rotulo: 'Excluir (duplicata): cancelar com motivo', curto: 'Excluir' }] : []),
          { valor: 'deixar' as const, rotulo: fora ? 'Fica de fora (não é desta nota)' : 'Deixar como está', curto: fora ? 'Fica de fora' : 'Deixar' },
        ];
      })()
      : aVista
      ? [{ valor: 'jaPaga', rotulo: 'Já paga no lançamento acima', curto: 'Já paga' }, { valor: 'criar', rotulo: 'Criar', curto: 'Criar' }]
      : [{ valor: 'criar', rotulo: 'Criar', curto: 'Criar' }, { valor: 'deixar', rotulo: 'Não criar', curto: 'Não criar' }];
    const escolhida = opcoes.find((o) => o.valor === atual);
    const rotulo = escolhida?.rotulo ?? '';
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" disabled={!!ocupado} data-testid="nota-acao" data-acao={atual}
            className={cn('inline-flex h-[15px] max-w-full items-center gap-1 rounded border px-1.5 text-[9.5px] font-semibold',
              atual === 'deixar' || atual === 'jaPaga' ? 'border-border bg-muted text-muted-foreground' : atual === 'excluir' ? 'border-red-200 bg-red-50 text-red-700'
                : parecida ? 'border-amber-300 bg-amber-50 text-amber-800' : 'border-blue-200 bg-blue-50 text-blue-700')}>
            <span className="min-w-0 truncate" title={rotulo}>{escolhida?.curto ?? ''}</span><span className="shrink-0 font-normal">▾</span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          {opcoes.map((o) => (
            <DropdownMenuItem key={o.valor} data-testid={`nota-acao-${o.valor}`}
              onSelect={() => setAcoes((m) => new Map(m).set(chave, o.valor))}>{o.rotulo}</DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  };
  /* P128a — os TRES CAMINHOS, cada um dizendo o que muda e o que NAO muda (o mock); o 2 so' grava no P128b */
  const caminhosDaNota = useMemo((): CaminhoDaNota[] => {
    if (!jaLancada) return [];
    const nDup = p.duplicatas.length;
    const nAlvos = jaLancada.alvos.length;
    /* NOTA-PAGA-A-VISTA-01 — paga à vista: as duplicatas só nascem se o operador escolher "Criar" */
    const nFaltam = jaLancada.aVista ? nACriar : jaLancada.faltam.length;
    const completa = soltas ? `Junta os ${soltas.n} numa compra parcelada e anexa a nota a todos.`
      : `Anexa a nota ${nAlvos === 1 ? 'ao lançamento achado' : `aos ${nAlvos} achados`}${nFaltam ? ` e cria ${nFaltam === 1 ? 'a parcela que falta' : `as ${nFaltam} que faltam`}` : ''}.`;
    return [
      { id: 'completar', titulo: 'Completar com a nota', recomendado: true, perigo: false, faz: completa,
        naoMuda: 'Valor, data, status e conciliação não mudam.' },
      { id: 'atualizar', titulo: 'Completar e atualizar as não pagas', recomendado: false, perigo: false,
        faz: programadasQueDiferem ? `Como o anterior, e ${programadasQueDiferem === 1 ? 'a programada que difere leva' : `as ${programadasQueDiferem} programadas que diferem levam`} valor e vencimento da nota.`
          : 'Como o anterior; nenhuma programada difere da nota.',
        naoMuda: 'Realizadas e conciliadas não mudam.' },
      { id: 'criar', titulo: 'Criar um lançamento novo', recomendado: false, perigo: true,
        faz: `Cria ${nDup >= 2 ? `${nDup} parcelas novas` : 'um lançamento novo'} com a nota (pede o motivo). Os achados ficam como estão.`,
        naoMuda: '⚠ duplica: a compra fica em dobro.' },
    ];
  }, [jaLancada, soltas, programadasQueDiferem, p.duplicatas.length, nACriar]);
  /* P96a — a NF já anexada à mão numa das N, com valor/emissão diferentes da nota lida: NUNCA se troca sozinha */
  const [docsDasSoltas, setDocsDasSoltas] = useState<DocumentoDaParcela[]>([]);
  useEffect(() => {
    if (!soltas) { setDocsDasSoltas([]); return; }
    let vivo = true;
    void gravadoresDaJuncao.documentos(clienteId, soltas.ids).then((d) => { if (vivo) setDocsDasSoltas(d); }, () => { if (vivo) setDocsDasSoltas([]); });
    return () => { vivo = false; };
  }, [soltas, clienteId, gravadoresDaJuncao]);
  const notaLida = useMemo(() => ({ chave: n.chave || null, numero: p.numeroDocumento || n.numero, totalCent: n.totais.notaCent, emissao: n.emissao || null }),
    [n.chave, n.numero, p.numeroDocumento, n.totais.notaCent, n.emissao]);
  const nfDigitada = useMemo(() => nfDigitadaDivergente(docsDasSoltas, (id) => {
    const l = jaLancada?.pelaNota.find((x) => x.id === id);
    const f = fracaoDaDescricao(l?.descricao);
    return f ? `${f.k}/${f.n}` : 'parcela';
  }, notaLida), [docsDasSoltas, jaLancada, notaLida]);
  const [confirmarNotaLida, setConfirmarNotaLida] = useState(false);

  /* o proposto que aparece depois (a lista de agora, a Receita) entra sozinho — salvo se o operador escolheu cadastrar outro */
  useEffect(() => {
    if (!favorecidoId && !novoPorEscolha && res.propostoId && !res.inativo) setFavorecidoId(res.propostoId);
  }, [favorecidoId, novoPorEscolha, res.propostoId, res.inativo]);
  const fornecedor = favorecidoId ? fornecedores.find((f) => f.id === favorecidoId) ?? null : null;
  /* o cadastro escolhido NAO tem documento (achado pelo nome): a previa oferece completar com o CNPJ da nota */
  const semDocumento = !!fornecedor && soDigitos(fornecedor.cpf_cnpj) === '' && !cnpjGravado;
  useEffect(() => {
    let vivo = true;
    if (!semDocumento || !favorecidoId) { setUso(null); return; }
    void usoDoFornecedor(favorecidoId).then((u) => { if (vivo) setUso(u); });
    return () => { vivo = false; };
  }, [semDocumento, favorecidoId]);
  const precisaCadastrar = !favorecidoId && !conflito && (novoPorEscolha || !res.achadoPor || res.filialDiferente);
  const escolherEntre = !favorecidoId && !novoPorEscolha && res.candidatos.length > 1 ? res.candidatos : [];
  const saidas = useMemo(() => classificacoes.filter((c) => !!c.id && c.tipo_operacao.startsWith('2')), [classificacoes]);
  /* P163 v4 — as listas dos seletores da grade (a célula de fornecedor, fazenda, conta, subcentro, safra) */
  const opcoesDaPrevia = useMemo(() => ({ fornecedores: [...fornecedores], fazendas, contas, classificacoes: saidas, safras }), [fornecedores, fazendas, contas, saidas, safras]);
  const plano = saidas.find((c) => c.id === planoId) ?? null;
  const lavoura = plano?.escopo_negocio === 'agricultura';
  /* NOTA-PREVIA-ATIVIDADE-01 — a ATIVIDADE vem do subcentro (so' leitura); fora da lavoura a safra e' a da atividade PELA DATA (a mesma regra
     do Novo lancamento, `ClassificacaoLancamento`: administrativo nao tem safra) — e e' ela que se grava */
  const atividadeDoPlano = plano?.escopo_negocio || null;
  const rotuloDaAtividade = ATIVIDADES.find((a) => a.valor === atividadeDoPlano)?.rotulo ?? (atividadeDoPlano ?? '—');
  /* P138 — a safra pela data e' a do BANCO (`_fn_safra_da_competencia`, a regra unica): aqui so' se mostra; quem grava e' o banco, na
     criacao (`trg_safra_da_competencia`) — o payload vai sem safra fora da lavoura */
  const safraPelaData = useSafraDaCompetencia(clienteId, atividadeDoPlano, p.competencia, !lavoura && atividadeDoPlano !== 'administrativo');
  const safraDaLavouraPelaData = useSafraDaCompetencia(clienteId, 'agricultura', p.competencia, lavoura);
  const nParcelas = p.duplicatas.length;
  const cabeAqui = nParcelas >= 2;
  const semDuplicata = nDuplicatasDaNota === 0;
  /* CARTAO-VENC-FATURA-01 — à vista numa conta de CARTÃO: o vencimento é a FATURA em que a emissão cai (a mesma regra do Novo
     lançamento, `faturaDaCompra`), nunca a emissão; a data que o operador digitar aqui fica */
  const cartaoAVista = !emGrade && !cabeAqui && contaId !== '__none__' && contas.find((c) => c.id === contaId)?.tipo_conta === 'cartao' ? contaId : null;
  const diasDoCartaoAVista = useDiasDaFatura(cartaoAVista);
  const faturaAVista = cartaoAVista && diasDoCartaoAVista.vencimento ? faturaDaCompra(n.emissao, diasDoCartaoAVista.vencimento.dia, diasDoCartaoAVista.fechamento) : '';
  const [vencimentoDigitado, setVencimentoDigitado] = useState(false);
  useEffect(() => { if (faturaAVista && !vencimentoDigitado) setVencimento(faturaAVista); }, [faturaAVista, vencimentoDigitado]);
  const pelaFaturaAVista = !!faturaAVista && vencimento === faturaAVista;
  const culturasDaSafra = useCulturasDaSafra(lavoura && safraId ? safraId : null);
  const safrasDaLavoura = useMemo(() => safras.filter((sf) => (sf.escopo_negocio ?? '') === 'agricultura' || sf.id === safraId), [safras, safraId]);

  /* a SUGESTAO DE SEMPRE: o ultimo lancamento do fornecedor com este subcentro (safra e cultura dele); sem ele, a safra pela data,
     como no Novo lancamento (sem desempate: o operador decide). Cultura nunca se adivinha fora da sugestao do fornecedor. */
  useEffect(() => {
    if (!lavoura) { setSafraId(''); setCultura(null); setSafraEditada(false); return; }
    if (safraEditada) return;
    const ult = p.classificacao;
    if (ult && ult.plano_conta_id === planoId && ult.safra_id) { setSafraId(ult.safra_id); setCultura(ult.cultura ?? ''); return; }
    setSafraId(safraDaLavouraPelaData ?? '');
    setCultura(null);
  }, [lavoura, planoId, safraEditada, p.classificacao, safraDaLavouraPelaData]);
  /* P128a (decisao b) — so' a nota registrada numa OC barra; a de lancamento vira um dos irmaos (a busca a acha pela chave) */
  const registrada = doXml.ocorrencias.find((o) => o.origem === 'oc') ?? null;
  const divergencias = lido.divergencias;
  const avulsa = ehSerieAvulsa(n.serie) || ehSerieAvulsa(n.chave.slice(22, 25));
  const fazendaPeloEndereco = p.origens.fazenda === ORIGEM_FAZENDA_PELO_ENDERECO && !!p.fazendaId && fazendaId === p.fazendaId;
  const ieDaNota = soDigitos(n.destinatario.ie ?? '');
  const ieDaFazenda = fazendaId && iesDasFazendas ? soDigitos(iesDasFazendas[fazendaId] ?? '') : null;
  const acaoDaIe: 'gravar' | 'diverge' | null = !fazendaId || !ieDaNota || ieDaFazenda === null ? null
    : ieDaFazenda === '' ? 'gravar' : ieDaFazenda !== ieDaNota ? 'diverge' : null;
  const nomeDaFazenda = fazendas.find((f) => f.id === fazendaId)?.nome ?? 'A fazenda';
  /* NOTA-AVULSA-890-01 + NOTA-PAGTO-PARCELADO-01 P3 — o aviso da natureza: "não é compra" (conserto, retorno, simples faturamento…) em
     DESTAQUE (vermelho claro), ou a remessa de entrega futura (âmbar); nunca bloqueia */
  const avisoNatureza = avisoDaNatureza(n);
  const remessa = avisoNatureza?.frase ?? null;
  const semCompra = !!avisoNatureza?.semCompra;
  const somaItens = (itensDoXml ?? n.itens).reduce((s, i) => s + i.valorCent, 0);

  const faltas: string[] = [];
  if (!favorecidoId) faltas.push('fornecedor');
  else if (res.inativo && favorecidoId === p.favorecidoId) faltas.push('fornecedor ativo');
  if (!fazendaId) faltas.push('fazenda');
  if (!planoId) faltas.push('subcentro');
  if (jaLancada && caminho !== 'criar' && criarFaltam && faltamQueNascem.length > 0 && como !== 'cartao' && (!contaId || contaId === '__none__')) faltas.push('conta');
  if (lavoura && !safraId) faltas.push('safra');
  if (lavoura && cultura === null) faltas.push('cultura');
  if (!emGrade && !cabeAqui && !vencimento) faltas.push('vencimento');
  if (emGrade) {
    if (como === 'cartao' && !cartaoId) faltas.push('cartão');
    if (como === 'parcelado' && !formaDoParcelado) faltas.push('forma de pagamento');
    if (modoCartao === 'mensal' && !nCartaoValido) faltas.push(`nº de parcelas (${MIN_PARCELAS_DO_CARTAO} a ${maxParcelas})`);
    if (modoCartao === 'mensal' && !primeira) faltas.push(como === 'cartao' ? '1ª fatura' : '1º vencimento');
    if (motivoDoCartao) faltas.push(motivoDoCartao);
  }
  if (pelaChave && !digitado.emissao) faltas.push('emissão');
  if (pelaChave && !(digitado.valorCent && digitado.valorCent > 0)) faltas.push('valor');
  /* P146 — o que a previa NAO conseguiu verificar trava como bloqueio (com "Tentar de novo"); o que ainda nao respondeu, espera */
  const naoVerificado = falhaJaLancada ? `Não consegui verificar se esta nota já foi lançada (${falhaJaLancada}). Nada será criado até verificar.`
    : null;
  const verificando = !naoVerificado && !registrada && achados === null;
  const bloqueio = divergencias.length ? fraseDaChaveNaoConfere(divergencias)
    : registrada ? `Nota já registrada neste cliente · ${ondeEsta(registrada)}` : naoVerificado;
  /* P162 — completar o que JÁ EXISTE não pede o que é de lançamento novo (fazenda, subcentro…): as faltas só contam quando algo nasce
     (o caminho criar, ou a parcela que falta) */
  const faltasQueContam = jaLancada && !bloqueio && caminho !== 'criar' && faltamQueNascem.length === 0 ? [] : faltas;
  const podeCriar = !bloqueio && !verificando && faltas.length === 0 && !ocupado && !naoAchouOAberto;
  /* P167 (NOTA-COMPRA-ERRADA-01) — completar/anexar o que JÁ EXISTE: (1) duas compras com a mesma evidência = nada se grava (abrir pela parcela
     da compra certa); (2) a soma das parcelas que recebem a nota (as achadas + as que nascem) nunca passa da nota (meio centavo de folga) —
     "falta R$ X" não é estado final de um registro. O quadro continua à vista; a frase fica no rodapé e o "Revisar e completar" apaga. */
  const somaDosLigadosCent = jaLancada ? alvosEscolhidos.reduce((t, l) => t + (parDoPrevisto.get(l.id)?.valorNovoCent ?? l.valorCent), 0)
    + faltamQueNascem.reduce((t, f) => t + f.valorCent, 0) : 0;
  /* DA-NOTA-JUROS-01 — PAGO ≠ NOTA NUNCA TRAVA (regra de 18/11): com tudo pago, a diferença ganha motivo (juros a mais, desconto a menos) e só
     "Não é juros" devolve a guarda da soma (compra errada). O motivo vai ao banco (`p_diferenca`): juros divide o MESMO pagamento. */
  const diferencaNaNota = jaLancada && caminho !== 'criar' ? diferencaDaNota({
    alvos: alvosEscolhidos.map((l) => ({ pago: l.conciliado || l.status === 'realizado' || l.status === 'conciliado' || !!l.pagamento, vencimento: l.vencimento, pagamento: l.pagamento })),
    somaCent: somaDosLigadosCent, notaCent: notaQueContaCent, nascem: faltamQueNascem.length,
    vencimentoDaNota: p.duplicatas.length ? p.duplicatas[p.duplicatas.length - 1].vencimento : null,
  }) : null;
  const motivoDaDiferenca = motivoQueVale(diferencaNaNota, escolhaDaDiferenca);
  const somaTrava = somaPassaDaNotaTrava(somaDosLigadosCent, notaQueContaCent, motivoDaDiferenca);
  const recusaDaCompra = !jaLancada || bloqueio || caminho === 'criar' ? null
    : jaLancada.compraAmbigua ? 'Duas compras deste fornecedor parecem esta nota: abra a nota pela parcela da compra certa. Nada será gravado.'
    : somaTrava ? 'Soma passa da nota. Nada gravado.'
      : null;
  /* o porquê da recusa (o title; a frase da tela é curta) */
  const porQueDaRecusa = recusaDaCompra && somaTrava
    ? `As parcelas que receberiam a nota somam R$ ${reais(somaDosLigadosCent)}, mais que ${pares.length && participacaoPct < 100 ? `${participacaoPct}% da nota` : 'a nota'} (R$ ${reais(notaQueContaCent)}). Confira se todas são desta compra.`
    : recusaDaCompra;
  /* P163-2 — o MODO DA NOTA JÁ LANÇADA: as abas no lugar dos blocos; "Criar um lançamento novo (duplica)" sai dele (pelo ⋯ do rodapé) */
  const modoJa = !!jaLancada && !bloqueio && caminho !== 'criar';
  /* Ajuste 11 (Gabriel 29/10 14:12) — NADA PISCA: enquanto a busca "nota já lançada" roda, o modal já é o esqueleto da tela NOVA (o mesmo tamanho,
     abas desabilitadas, "procurando no sistema…"), nunca a antiga; achou nada = a nota nova entra depois; achou = a tela se completa no lugar */
  /* DA-NOTA-ETAPAS-01 FASE 0 (1) — o PISCA: a busca roda DE NOVO quando a Receita traz a razão social; com `!buscaRespondeu` aqui, a 2ª busca
     desenhava a TELA ANTIGA (duas colunas, "Parcelas e lançamento") até responder. O esqueleto vale em TODA busca em andamento. */
  const procurandoNoSistema = !registrada && achados === null && !naoVerificado && divergencias.length === 0;
  /* NOTA-NOVA-MODAL-REAL (Gabriel 30/10) — a nota que NÃO está no sistema não fica nesta tela: vai ao Novo lançamento de sempre (pelo
     "No Novo lançamento", com o que a nota leu), e só o Salvar dele grava. Aberta pelo Editar (porta 2), nunca: criaria a compra em dobro.
     Enquanto passa, o esqueleto fica (nada pisca). */
  const notaNova = !procurandoNoSistema && !verificando && !jaLancada && !bloqueio && !partindoDe;
  const telaJa = modoJa || procurandoNoSistema || notaNova;
  /* a nota NOVA que não gera lançamento fica nesta tela (nunca passa sozinha ao Novo lançamento): o painel e os 3 caminhos */
  const naoFinanceiraNova = notaNova && naoFinanceira !== null;
  const mostraEsqueleto = procurandoNoSistema || (notaNova && !naoFinanceiraNova);
  /* o esqueleto troca pela tela final: o foco que estava num elemento que sumiu volta ao MODAL (o teclado nunca fica no corpo da página) */
  const conteudoDoModal = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (procurandoNoSistema) return;
    const el = conteudoDoModal.current;
    if (el && !el.contains(document.activeElement)) el.focus();
  }, [procurandoNoSistema]);
  const itensVistos = itensDoXml ?? n.itens;
  const abaArquivo: AbaDaNotaJa = 'arquivo';
  /* DA-NOTA-ETAPAS-01 (mock v2 aprovado 19/11 07:51) — as 4 ETAPAS: 1 O que já existe · 2 Como vai ficar · 3 Itens da nota · 4 Confirmar; o
     contador de cada uma à direita. O "Arquivo" saiu (os chips PDF/XML na faixa da nota); o "No sistema hoje" entrou na etapa 1. */
  /* NOTA-ENTREGA-FUTURA-01 (3) — todo achado do mesmo fornecedor e valor JÁ COM OUTRA NF: a etapa 1 em seção própria (`SecaoOutraNota`); "criar"
     = o Novo lançamento padrão já preenchido com a nota (não é a mesma nota: não pede motivo); "trocar" = o completar de sempre (o Nº passa a
     esta NF; os documentos da outra ficam) */
  const comOutraNota = modoJa ? achadoComOutraNota(jaLancada, n.numero) : null;
  /* NF-98106 (Chat 30/11 09:16): a outra NF é uma nota REAL (XML/chave no sistema ou na Receita)? = duas compras → o recomendado é criar */
  const chaveDaOutra = comOutraNota ? `${comOutraNota.lancamentos.map((l) => l.id).join(',')}|${comOutraNota.outras.join(',')}` : '';
  const [outraReal, setOutraReal] = useState<{ chave: string; real: boolean } | null>(null);
  useEffect(() => {
    if (!comOutraNota || !clienteId) return;
    let vivo = true;
    const chave = chaveDaOutra;
    void outraNotaEhReal(clienteId, comOutraNota.lancamentos.map((l) => l.id), comOutraNota.outras, n.emitente.documento ?? null).then((r) => {
      if (!vivo) return;
      const real = r.ok === true && r.valor;
      setOutraReal({ chave, real });
      if (real) setEscolhaOutra('criar');
    });
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `chaveDaOutra` resume o achado
  }, [chaveDaOutra, clienteId, n.emitente.documento]);
  const outraEhReal = !!outraReal && outraReal.chave === chaveDaOutra && outraReal.real;
  const criarPelaOutra = !!comOutraNota && escolhaOutra === 'criar';
  const outrasFaladas = comOutraNota ? comOutraNota.outras.map((x) => formatarNF(x)) : [];
  /* NF-FORMATO-01 (Chat 01/12 08:10): o nº da NF em toda frase da prévia no padrão 000.000.000 (`formatarNF`, o formatador único) */
  const nfDaNotaFalada = formatarNF(n.numero);
  const ehFaturamento = (n.cfops ?? []).some((c) => ['5922', '6922'].includes(c.replace(/\D/g, '')));
  const ETAPAS: readonly AbaDaNotaJa[] = ['sistema', 'ficar', 'itens', 'lancamento'];
  const etapaAtual: AbaDaNotaJa = ETAPAS.includes(abaJa) ? abaJa : 'sistema';
  const iEtapa = ETAPAS.indexOf(etapaAtual);
  const nAchados = jaLancada?.alvos.length ?? 0;
  const nMudam = estadoDaPrevia?.fraseDre ? estadoDaPrevia.mudam.length : null;
  const textoDoAplicar = rotuloDoAplicar({ vincular: alvosEscolhidos.length - substituidosEscolhidos.length, substituir: substituidosEscolhidos.length, excluir: excluidosEscolhidos.length, criar: nACriar });
  const etapasDaNota: EtapaDaNota<AbaDaNotaJa>[] = [
    { valor: 'sistema', nome: 'O que já existe', detalhe: mostraEsqueleto ? '' : comOutraNota ? `${nAchados} ${nAchados === 1 ? 'parecido' : 'parecidos'}` : `${nAchados} ${nAchados === 1 ? 'achado' : 'achados'}` },
    { valor: 'ficar', nome: 'Como vai ficar', detalhe: mostraEsqueleto ? '' : criarPelaOutra ? '1 novo' : nMudam === null ? 'conferindo…' : `${nMudam} ${nMudam === 1 ? 'mudança' : 'mudanças'}` },
    { valor: 'itens', nome: 'Itens da nota', detalhe: mostraEsqueleto ? '' : `${itensVistos.length} ${itensVistos.length === 1 ? 'item' : 'itens'}` },
    { valor: 'lancamento', nome: 'Confirmar', detalhe: mostraEsqueleto ? '' : criarPelaOutra ? 'criar 1' : alvosEscolhidos.length + nACriar === 0 ? 'nada a aplicar' : textoDoAplicar.replace(/^Aplicar: /, '') },
  ];
  /* P74 — com o cartão, a conta origem das N é o cartão escolhido */
  const contaEscolhida = como === 'cartao' ? (cartaoId || null) : contaId && contaId !== '__none__' ? contaId : null;
  const escolhas = (): EscolhasDaNota | null => (favorecidoId && plano?.id ? {
    fazendaId, favorecidoId, contaBancariaId: contaEscolhida, planoContaId: plano.id, escopoNegocio: plano.escopo_negocio || null,
    safraId: lavoura ? safraId || null : null, cultura: lavoura ? cultura || null : null,
  } : null);
  /* NADA ESCOLHIDO AQUI SE PERDE: o Novo lancamento recebe a nota E as escolhas */
  const prefillParaOModal = () => prefillDoModal(doXml, {
    fazendaId, contaBancariaId: contaEscolhida, favorecidoId, favorecidoNome: fornecedores.find((f) => f.id === favorecidoId)?.nome ?? null,
    plano: plano?.id ? { id: plano.id, subcentro: plano.subcentro, macro_custo: plano.macro_custo, grupo_custo: plano.grupo_custo, centro_custo: plano.centro_custo, escopo_negocio: plano.escopo_negocio } : null,
    safraId: lavoura ? safraId || null : null, cultura: lavoura ? cultura : null, vencimento: cabeAqui ? null : vencimento || null,
  });
  const abrirNoLancamento = () => onAbrirNoLancamento(prefillParaOModal());
  /* NOTA-NOVA-MODAL-REAL — a nota nova (e o "duplica") chega ao Novo lançamento pelo MESMO caminho da lista: só o que a nota leu
     (`prefillDaNota` + programado), nada escolhido aqui — a tela nem apareceu */
  const prefillDaNotaLida = (observacao?: string) => prefillDoModal(doXmlLido, { fazendaId: '', contaBancariaId: null, favorecidoId: null,
    favorecidoNome: null, plano: null, safraId: null, cultura: null, vencimento: null, observacao });
  const passouAoModal = useRef(false);
  useEffect(() => {
    if (!notaNova || passouAoModal.current || naoFinanceira !== null) return;
    passouAoModal.current = true;
    onAbrirNoLancamento(prefillDaNotaLida());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- passa UMA vez, quando a busca diz que a nota não está no sistema
  }, [notaNova]);

  /* NOTA NÃO FINANCEIRA — "Guardar a nota": o documento e os itens pela chave (`gravarItens` → `fn_nota_fiscal_gravar`, o MESMO gravador dos
     itens); nenhum lançamento. A recusa fica escrita no rodapé (nunca toast de erro). */
  const guardarANota = async () => {
    setOcupado('guardar'); setErro(null);
    try {
      const e = /^(\d{44}|\d{50})$/.test(soDigitos(n.chave)) ? await gravarItens(clienteId, bytes) : 'sem a chave de acesso a nota não se guarda';
      if (e) { setErro(`A nota não foi guardada: ${e}`); return; }
      toast.success(`NF ${formatarNF(n.numero)} guardada — não gera lançamento (${naoFinanceira ? ROTULO_DO_MOTIVO[naoFinanceira] : 'remessa'}).`);
      onClose();
    } finally { setOcupado(null); }
  };
  /* "É uma compra mesmo?" — o motivo é obrigatório: na nota nova vai à observação do Novo lançamento (só o Salvar dele grava); na nota já
     no sistema libera o Aplicar e fica nas checagens do Confirmar */
  const confirmarCompraMesmo = () => {
    const m = (pedindoCompra ?? '').trim();
    if (!m || !naoFinanceira) return;
    setPedindoCompra(null);
    if (naoFinanceiraNova) {
      passouAoModal.current = true;
      onAbrirNoLancamento(prefillDaNotaLida(`Lançado como compra mesmo sendo nota de ${ROTULO_DO_MOTIVO[naoFinanceira]}: ${m}`));
    } else setCompraMesmo(m);
  };

  const cadastrar = async () => {
    setOcupado('cadastrar'); setErro(null);
    try {
      /* o CNPJ ja' cadastrado (a lista pode estar velha): conferido no BANCO antes de criar — conflito vira frase e "Usar este".
         P146: a conferencia que FALHA para aqui (criar poderia duplicar o CNPJ) e diz por que */
      const ja = await fornecedorPeloDocumento(clienteId, n.emitente.documento);
      if (ja.ok === false) { setErro(`Não consegui conferir o CNPJ no cadastro (${ja.motivo}). Nada foi gravado — tente de novo.`); return; }
      if (ja.valor) { setConflito(ja.valor); return; }
      const novo = await onCriarFornecedor(razaoSocial, fazendaId || null, documentoFormatado(n.emitente.documento));
      if (!novo) {
        const depois = await fornecedorPeloDocumento(clienteId, n.emitente.documento);
        if (depois.ok === false) setErro(`Não consegui conferir o CNPJ no cadastro (${depois.motivo}).`); else setConflito(depois.valor);
        return;
      }
      setNovoPorEscolha(false); setConflito(null);
      setFavorecidoId(novo.id);
      const e = await completarCadastroPeloXml(clienteId, novo.id, emitente);
      if (e) toast.error(`Fornecedor criado, mas os dados da nota não foram gravados nele: ${e}`);
    } finally { setOcupado(null); }
  };
  /* NOTA-FORNECEDOR-COMPARAR-01 — "Completar …" NAO grava direto: abre a comparacao (como esta' hoje x o que a nota traz; so' o
     marcado e' gravado, com trilha e desfazer) */
  const completarCadastro = async () => {
    if (!favorecidoId) return;
    setOcupado('completar'); setErro(null);
    try {
      if (semDocumento) {
        /* o CNPJ de outro cadastro nao entra aqui: conferido antes (a trava do banco recusaria com a frase) */
        const ja = await fornecedorPeloDocumento(clienteId, n.emitente.documento);
        if (ja.ok === false) { setErro(`Não consegui conferir o CNPJ no cadastro (${ja.motivo}). Nada foi gravado — tente de novo.`); return; }
        if (ja.valor && ja.valor.id !== favorecidoId) { setConflito(ja.valor); return; }
      }
      const hoje = await cadastroParaComparar(clienteId, favorecidoId);
      if (!hoje) { setErro('O cadastro não foi lido. Nada foi gravado.'); return; }
      setComparar(hoje);
    } finally { setOcupado(null); }
  };
  const propostaDaNota: CadastroParaComparar = propostaDoEmitente(emitente, razaoSocial);
  const gravarComparacao = async (campos: Record<string, string>): Promise<string | null> => {
    if (!favorecidoId) return 'Sem cadastro escolhido.';
    const r = await atualizarCamposDoCadastro(favorecidoId, campos, receita ? 'receita' : 'nota', `${p.rotuloNota}`, clienteId);
    if (r.ok === false) return r.frase;
    if (campos.cpf_cnpj) setCnpjGravado(true);
    setCompletar([]);
    const alt = r.alteracaoId;
    const nCampos = Object.keys(campos).length;
    toast.success(`Cadastro atualizado (${nCampos} ${nCampos === 1 ? 'coluna' : 'colunas'})`, alt ? {
      action: { label: 'Desfazer', onClick: () => { void desfazerCamposDoCadastro(alt, clienteId).then((e) => (e ? toast.error(e) : toast.success('Desfeito'))); } },
    } : undefined);
    return null;
  };
  const g: Gravadores = gravadores ?? { ...GRAVADORES, gravar: (payload, cli) => gravarParcelamento(payload, cli, () => qc.invalidateQueries()) };
  /**
   * P128b (decisões (a)–(d) de 28/10) — COMPLETAR COM A NOTA, numa sequência só (o pedido vem da prévia campo a campo):
   * 1. as parcelas que FALTAM nascem antes, pelo gravador de sempre (o valor e o vencimento da nota);
   * 2. `fn_nota_completar` com TODAS (as achadas + as novas): os campos, a JUNÇÃO das soltas (P96a) e o ANTES, numa transação; recusou =
   *    as recém-criadas são CANCELADAS (o padrão do P75: nada fica valendo pela metade) e a frase volta à prévia;
   * 3. a nota anexada a todas (o caminho de sempre); 4. o que nasceu fica REGISTRADO na operação (o desfazer cancela); 5. os itens.
   * Nada muda em valor, data de pagamento, status nem conciliação de conciliada/paga (o banco recusa).
   */
  const completarComNota = async (pedido: Record<string, unknown>[]): Promise<string | null> => {
    if (!jaLancada) return 'Nada para completar.';
    if (recusaDaCompra) return recusaDaCompra;
    const donoDaNota = favorecidoId ?? jaLancada.alvos[0]?.fornecedorId ?? null;
    if (!donoDaNota) return 'Escolha o fornecedor da nota.';
    const e = escolhas();
    const comFaltam = criarFaltam && faltamQueNascem.length > 0;
    if (comFaltam && (!e || !plano || faltas.length)) return `Para criar as que faltam, falta: ${faltas.join(', ')}.`;
    setOcupado('atualizar'); setErro(null);
    try {
      /* 1 */
      const criados: { id: string; numero: number }[] = [];
      const gravarLancamento = g.lancamento ?? onCriarLancamento;
      for (const f of comFaltam && e && plano ? faltamQueNascem : []) {
        if (!gravarLancamento || !e || !plano) return 'Gravador do lançamento indisponível. Nada foi gravado.';
        const id = await gravarLancamento({ ...formDaNota(doXml, e, f.vencimento, plano), valor: f.valorCent / 100, data_vencimento: f.vencimento,
          descricao: `${baseDaDescricao(p.descricao)} ${f.n}/${nDaNota}` });
        if (!id) { await cancelarCriados(criados.map((x) => x.id), `a parcela ${f.n} não foi criada`); return `A parcela ${f.n} não foi criada. Nada ficou valendo.`; }
        criados.push({ id, numero: f.n });
      }
      /* 2 */
      const r = await completarComANota(clienteId, [...pedido, ...criados.map((x) => ({ id: x.id }))], { juntar: juntarAgora, chave: n.chave || null, simular: false, valorNotaCent: notaQueContaCent, diferenca: motivoDaDiferenca });
      const recusa = r.ok === false ? r.motivo : !r.valor.ok ? (r.valor.recusas[0] ?? 'O banco recusou.') : null;
      if (recusa || r.ok === false) {
        const nao = await cancelarCriados(criados.map((x) => x.id), recusa ?? 'recusa');
        return nao ? `${recusa} E ${nao} parcela(s) criada(s) NÃO puderam ser canceladas: cancele-as na lista.` : recusa;
      }
      const operacao = r.valor.operacao;
      /* 3 */
      const numeroDe = (id: string) => jaLancada.porParcela.find((x) => x.lancamento?.id === id)?.parcela.n ?? 0;
      /* P167 — a compra que JÁ TEM esta nota (o documento de antes) só recebe o vínculo: nunca um segundo documento da mesma nota */
      const notaExistente = alvosEscolhidos.find((l) => l.notaDocumentoId)?.notaDocumentoId ?? null;
      const a = await anexarAosJaLancados(clienteId, doXml, [...alvosEscolhidos.map((l) => ({ id: l.id, numero: numeroDe(l.id) })), ...criados], donoDaNota, { notaExistente },
        { ...g, lancamento: g.lancamento ?? onCriarLancamento });
      if (a.ok === false) {
        toast.error(`Os campos foram gravados, mas a nota não foi anexada: ${a.erro}`);
      } else for (const x of a.avisos) toast.error(x);
      /* 3a — NOTA-ITENS-SALVAR-01 (a Selluz NF 3.240): o documento que JÁ EXISTIA (o PDF de antes, sem chave) recebe a chave da nota lida (e o
         que estiver vazio) — é pela chave do documento que o lançamento acha os itens guardados no passo 5. Só o vazio; o digitado diferente fica. */
      if (a.ok === true && notaExistente) {
        const dono = alvosEscolhidos.find((l) => l.notaDocumentoId === notaExistente);
        const eDoc = dono ? await completarODocumentoDaNota(clienteId, notaExistente, dono.id,
          { chave: n.chave || null, numero: p.numeroDocumento || n.numero, emissao: n.emissao || null, totalCent: n.totais.notaCent }, gravadoresDaJuncao) : null;
        if (eDoc) toast.error(`A nota foi ligada, mas a chave não foi gravada no documento (os itens não aparecem no lançamento): ${eDoc}`);
      }
      /* 3b — NOTA-ATUALIZA-PREVISTO-01 (R3): a participação deste cliente na nota, no documento (a nota fica inteira) */
      if (pares.length && participacaoPct < 100 && a.ok === true && a.documentoIds.length) {
        const eP = await definirParticipacao(clienteId, a.documentoIds, participacaoPct);
        if (eP) toast.error(`A nota foi anexada; os ${participacaoPct}% não foram guardados: ${eP}`);
      }
      /* 4 */
      if (operacao) {
        const eReg = await registrarNaOperacao(operacao, criados.map((x) => x.id), a.ok === true ? a.documentoIds : []);
        if (eReg) toast.error(`O desfazer não vai cancelar o que nasceu agora: ${eReg}`);
      }
      /* 5 */
      /* NFSE-MUNICIPAL-01 — a NFS-e da prefeitura sem chave nacional nao tem onde guardar os itens (`nota_fiscal` e' por cliente + chave
         de 44/50): o arquivo vai anexado ao lancamento como sempre; so' os itens nao se guardam (o detalhe ja' esta' na descricao) */
      const erroItens = /^(\d{44}|\d{50})$/.test(soDigitos(n.chave)) ? await gravarItens(clienteId, bytes) : null;
      if (erroItens) toast.error(`Os itens da nota não foram guardados: ${erroItens}`);
      /* 6 — "Itens (N)": a conta por item, pela divisão de hoje (a mesma do Editar): a compra juntada — a mesma proporção nas N; um lançamento só —
         pelos itens da nota anexada. Recusou: o resto já está gravado e a frase diz que a divisão não foi (como o "Salvar e dividir", P165) */
      const alvoDaDivisao = alvosEscolhidos[0]?.id ?? criados[0]?.id ?? null;
      if (contasDosItens && divideNoAplicar && itensFiscais && alvoDaDivisao) {
        const motivo = `Contas pelos itens da NF ${formatarNF(n.numero)} (nota já lançada)`;
        const fin = r.valor.financiamentoId;
        const d = fin
          ? await dividir(clienteId, { lancamentoId: alvoDaDivisao, financiamentoId: fin }, percentuaisDosItens(porContaDosItens(itensFiscais.lidos.itens, contasDosItens)), motivo, false)
          : await dividirPelosItens(clienteId, alvoDaDivisao, contasDosItens, motivo, false);
        if (d.ok === false) toast.error(`A nota foi aplicada; a divisão pelos itens não: ${d.frase}`);
      }
      /* 7 — NOTA-BOLETO-COMPOSTO-01 (PR 1, D1) — "Excluir": as duplicatas NÃO pagas escolhidas são CANCELADAS (motivo + trilha; nunca DELETE),
         depois do resto gravado; a que não cancelar fica dita (o resto já valeu) */
      if (excluidosEscolhidos.length) {
        const nao = await cancelarComMotivo(excluidosEscolhidos.map((l) => l.id), `Duplicata da NF ${formatarNF(n.numero)}: excluído na prévia da nota`);
        if (nao) toast.error(`A nota foi aplicada; ${nao} das ${excluidosEscolhidos.length} duplicata(s) NÃO foram canceladas: cancele na lista.`);
      }
      const total = alvosEscolhidos.length + criados.length;
      toast.success(`${p.rotuloNota} completou ${total} lançamento${total === 1 ? '' : 's'}${r.valor.financiamentoId ? ' · juntados numa compra parcelada' : ''}`, operacao ? {
        action: { label: 'Desfazer', onClick: () => { void desfazerCompletar(operacao).then((x) => { if (x) toast.error(x); else { toast.success('Desfeito: tudo voltou como estava.'); onCriado(); } }); } },
      } : undefined);
      onCriado(); onClose();
      return null;
    } finally { setOcupado(null); }
  };
  /** P96a — "Usar a nota lida": só com a confirmação; troca valor e emissão da NF digitada (o digitado fica na Auditoria). */
  const trocarPelaNotaLida = async () => {
    if (!nfDigitada || !soltas) return;
    setOcupado('nota-lida'); setErro(null);
    const e = await usarANotaLida(clienteId, nfDigitada, notaLida, gravadoresDaJuncao);
    setOcupado(null); setConfirmarNotaLida(false);
    if (e) { setErro(e); return; }
    toast.success(`NF da ${nfDigitada.rotulo} trocada pela nota lida (o digitado fica na Auditoria)`);
    void gravadoresDaJuncao.documentos(clienteId, soltas.ids).then(setDocsDasSoltas, () => {});
  };

  const marcasVermelhas = divergencias.flatMap((d) => MARCA_DO_CONFERIDO[d]);
  const erroEm = (c: CampoConferido) => divergencias.includes(c);
  const chipFornecedor = favorecidoId
    ? (res.inativo && favorecidoId === res.propostoId ? <span className={CHIP_AVISO}>inativo no cadastro</span>
      : semDocumento ? <span className={CHIP_AVISO} data-testid="nota-chip-fornecedor">achado pelo nome · sem CNPJ</span>
        /* NOTA-FORNECEDOR-CNPJ-ACHADO-01 — o documento do cadastro casa com o da nota (digitos dos dois lados; o cadastro guarda com mascara) */
        : <span className={CHIP_OK} data-testid="nota-chip-fornecedor">{fornecedor && soDigitos(fornecedor.cpf_cnpj) !== '' && soDigitos(fornecedor.cpf_cnpj) === soDigitos(n.emitente.documento)
          ? `achado pelo ${soDigitos(n.emitente.documento).length === 11 ? 'CPF' : 'CNPJ'}` : 'cadastrado'}</span>)
    : conflito ? <span className={CHIP_ERRO} data-testid="nota-chip-fornecedor">CNPJ já cadastrado</span>
    : escolherEntre.length ? <span className={CHIP_AVISO}>{res.achadoPor === 'nome' ? 'achado pelo nome: escolha' : 'dois cadastros com este CNPJ'}</span>
      : res.filialDiferente ? <span className={CHIP_AVISO}>outra filial no cadastro</span>
        /* DA-NOTA-CLASSIF-01 (UI-LARGURA-FIXA-01, Gabriel 24/11 09:18) — o cartão SEM cadastro tem o mesmo desenho do com cadastro: o chip âmbar numa
           linha no lugar do "achado pelo CNPJ", os dados do XML em cinza e o botão "Criar fornecedor" no lugar do "Completar cadastro" */
        : <span className={CHIP_AVISO} data-testid="nota-chip-fornecedor" title="Este CNPJ não está no cadastro deste cliente: Criar fornecedor usa a razão social, o CNPJ, a IE e a cidade da nota.">
          não encontrado no cadastro · criar com estes dados</span>;
  /* o texto do botão cabe na coluna dos botões (124px) em toda largura: nunca "Cadastrar com estes dados", que passava dela */
  const rotuloDoCriar = ocupado === 'cadastrar' ? 'Criando…' : res.filialDiferente ? 'Criar esta filial' : 'Criar fornecedor';
  /* sem cadastro, o que o cartão mostra é o que a NOTA traz: em cinza (o preto é o do cadastro) */
  const corDoXml = fornecedor ? undefined : 'text-muted-foreground';
  const end = emitente.endereco;
  const enderecoTexto = [[end?.logradouro, end?.numero].filter(Boolean).join(', '), end?.bairro, end?.cep ? `${end.cep.slice(0, 5)}-${end.cep.slice(5)}` : null].filter(Boolean).join(' · ');
  const cidade = end?.municipio ? `${receita ? end.municipio : caixaDeTitulo(end.municipio)}/${end.uf ?? ''}` : '—';
  const origemPlano = p.classificacao && planoId === p.classificacao.plano_conta_id ? `último · ${dataCurta(p.classificacao.data)}` : null;

  /* P163-2 (b) — "Anexar o XML desta nota" (a nota sem itens legíveis): só o XML da MESMA nota (a chave confere); os itens se guardam pela chave
     (`gravarItens` → `fn_nota_fiscal_gravar`, o XML manda sobre o PDF) e aparecem na aba. Outra chave ou outro arquivo: a frase, nada guardado. */
  const anexarXmlDosItens = async (f: File) => {
    setErroDoXml(null); setLendoXml(true);
    try {
      const bytes = await f.arrayBuffer();
      const r = await lerNota(bytes);
      if (r.ok === false || r.origem !== 'xml') { setErroDoXml('Este arquivo não é o XML de uma nota. Nada foi guardado.'); return; }
      if (soDigitos(r.nota.chave) !== soDigitos(n.chave)) { setErroDoXml('Este XML é de outra nota (a chave não confere). Nada foi guardado.'); return; }
      if (!r.nota.itens.length) { setErroDoXml('O XML também não traz itens. Nada foi guardado.'); return; }
      const e = await gravarItens(clienteId, bytes);
      if (e) { setErroDoXml(`Os itens não foram guardados: ${e}`); return; }
      setItensDoXml(r.nota.itens);
      /* ajuste 12 — o XML anexado é a fonte dos itens da aba (a versão final, nunca a simples) */
      setXmlDosItens(f);
    } catch (x) {
      console.error('anexar o XML dos itens', x);
      setErroDoXml('Não consegui ler o XML. Nada foi guardado.');
    } finally { setLendoXml(false); }
  };
  /* os ITENS da nota: o bloco do lançamento novo e a aba 4 da nota já lançada (P163-2) — o XML anexado na aba 4 entra no lugar dos do PDF */
  /* "Itens (N)": a conta por item grava no Aplicar com UM lançamento (pelos itens) ou com as parcelas juntadas (a mesma proporção nas N) */
  const divideNoAplicar = alvosEscolhidos.length + nACriar === 1 || juntarAgora;
  const hojeDe = (id: string) => (comoHoje?.ok ? comoHoje.valor.find((x) => x.id === id) ?? null : null);
  /* DA-NOTA-CLASSIF-01 (4) — o MARKETPLACE: os fornecedores dos lançamentos achados que NÃO são o emitente (quem cobrou ≠ quem vendeu). A tela só
     diz "vendido por <emitente>"; o fornecedor do lançamento fica (trocar é só marcando) */
  const quemCobrou = [...new Set(linhasDaTabela.flatMap((x) => {
    const l = x.sistema;
    if (!l) return [];
    const id = hojeDe(l.id)?.favorecidoId ?? l.fornecedorId;
    if (!fornecedorNaoEOEmitente(id, favorecidoId, n.emitente.documento, fornecedores)) return [];
    const nome = (id ? fornecedores.find((f) => f.id === id)?.nome : null) ?? l.fornecedorNome;
    return nome ? [nome] : [];
  }))];
  const contaDeHojeDosItens = (alvosEscolhidos[0] ? hojeDe(alvosEscolhidos[0].id)?.planoContaId : null) ?? planoId ?? null;
  /* Gabriel 29/10 10:38 — "No sistema hoje (N)": cada lançamento achado numa linha, COMO ESTÁ (nada escondido). A fazenda, o subcentro e o
     fornecedor vêm da leitura dos ids (`comoEstaoHoje`); falhou = a frase, nunca "—" calado. O quadro rola por dentro (de lado, estreito). */
  const ordemDosAchados = linhasDaTabela.flatMap((x) => (x.sistema && (jaLancada?.alvos ?? []).some((l) => l.id === x.sistema?.id) ? [x] : []));
  /* item 7 (29/10 14:02) — ver a nota: o visualizador em tela cheia, ou o arquivo numa aba nova do navegador (o mesmo arquivo, sem gravar nada) */
  const [vendoNota, setVendoNota] = useState(false);
  const abrirEmNovaAba = () => {
    const url = URL.createObjectURL(new Blob([bytes], { type: lido.origem === 'pdf' ? 'application/pdf' : 'text/xml' }));
    window.open(url, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };
  /* DA-NOTA-ETAPAS-01 — o chip "PDF": o PDF lido abre no visualizador; com XML, o DANFE GERADO dele (o gerador do Code 1: a aba nasce no clique) */
  const [erroDoDanfe, setErroDoDanfe] = useState<string | null>(null);
  const verOPdf = () => {
    if (lido.origem === 'pdf') { setVendoNota(true); return; }
    setErroDoDanfe(null);
    const abaDoDanfe = abrirAbaDoDanfe();
    void mostrarDanfe(abaDoDanfe, arquivo).catch((e: unknown) => {
      const m = e instanceof Error && e.message ? e.message : 'Não consegui gerar o DANFE desta nota.';
      setErroDoDanfe(m); toast.error(m);
    });
  };
  /* o quadro do ARQUIVO: a coluna da esquerda; na nota já lançada estreita, a aba "Arquivo" */
  const quadroDoArquivo = (
          <section className={cn(BLOCO, 'min-h-0')} data-testid="nota-bloco-arquivo">
      {/* Ajuste 29/10 14:02 (item 1) — na nota já lançada a coluna é estreita: o selo é CURTO ("PDF lido"), o longo no title; o cabeçalho do bloco
          nunca quebra nem corta (o gate `titulo-do-bloco`) */}
      <TituloDoBloco nome="Arquivo" acao={<span className={pelaChave ? CHIP_AVISO : CHIP_OK} data-testid="nota-selo-arquivo"
        title={pelaChave ? 'PDF · pela chave digitada' : lido.origem === 'pdf' ? 'PDF com texto · leitura direta' : 'XML da nota'}>
        {telaJa ? (pelaChave ? 'pela chave' : lido.origem === 'pdf' ? 'PDF lido' : 'XML lido')
          : pelaChave ? 'PDF · pela chave digitada' : lido.origem === 'pdf' ? 'PDF com texto · leitura direta' : 'XML da nota'}</span>} />
      {lido.origem === 'pdf' ? (telaJa ? (
        /* item 7 — clicar na miniatura abre o visualizador */
        <button type="button" className="flex min-h-0 flex-1 cursor-zoom-in flex-col" onClick={() => setVendoNota(true)} title="Abrir a nota" data-testid="nota-miniatura">
          <PreviaDaNota bytes={bytes} marcas={lido.marcas} tamanho={lido.tamanhos[0] ?? null} divergentes={marcasVermelhas} />
        </button>
      ) : <PreviaDaNota bytes={bytes} marcas={lido.marcas} tamanho={lido.tamanhos[0] ?? null} divergentes={marcasVermelhas} />)
        : <div className="flex flex-1 items-center justify-center rounded border bg-[#f7f7f5] text-[10px] text-muted-foreground">XML: os dados vêm direto do arquivo.</div>}
      {telaJa ? (
        /* item 7 — ver a nota: "Abrir" (o visualizador, tela cheia) e "Nova aba"; o nome do arquivo no title */
        <div className="mt-1 flex h-[22px] shrink-0 items-center gap-1" title={`${arquivo.name} · ${Math.max(1, Math.round(arquivo.size / 1024))} KB`}>
          <Button type="button" size="sm" variant="outline" className="h-[20px] flex-1 px-1.5 text-[10px]" onClick={() => setVendoNota(true)} disabled={lido.origem !== 'pdf'}
            data-testid="nota-abrir-visualizador">Abrir</Button>
          <Button type="button" size="sm" variant="outline" className="h-[20px] flex-1 px-1.5 text-[10px]" onClick={abrirEmNovaAba} data-testid="nota-nova-aba">Nova aba</Button>
        </div>
      ) : (
      <div className="mt-1 flex h-4 shrink-0 items-center justify-between gap-2 text-[10px] text-muted-foreground">
        <span className="min-w-0 uma-linha-que-rola" title={arquivo.name}>{arquivo.name} · {Math.max(1, Math.round(arquivo.size / 1024))} KB</span>
        {lido.origem === 'pdf' && !pelaChave && <span className="shrink-0">amarelo = lido</span>}
      </div>
      )}
    </section>
  );
  const quadroDosItens = (
    <section className={cn(BLOCO, 'min-h-0')} data-testid="nota-bloco-itens">
                    <TituloDoBloco nome="Itens" dica="vão para Produto / descrição" />
                    <div className="min-h-0 flex-1 overflow-y-auto" data-testid="nota-itens-rolagem">
                      <table className="w-full table-fixed border-collapse">
                        <colgroup><col /><col style={{ width: 56 }} /><col style={{ width: 62 }} /><col style={{ width: 90 }} /></colgroup>
                        <thead className="sticky top-0 z-10 bg-primary"><tr><th className={TH} title="Produto">Produto</th><th className={cn(TH, 'text-right')}>Qtd</th><th className={cn(TH, 'text-right')}>Unit.</th><th className={cn(TH, 'text-right')}>Total</th></tr></thead>
                        <tbody>
                          {itensVistos.map((it, i) => {
                            const q = quantidadeCurta(it.quantidade);
                            const unit = it.unitarioCent ?? (Number(it.quantidade) > 0 ? Math.round(it.valorCent / Number(it.quantidade)) : null);
                            const titulo = [it.descricao, it.detalhe].filter(Boolean).join(' · ');
                            return (
                              <tr key={i} className="border-b border-border/50" data-testid="nota-item">
                                <td className={TD} title={titulo}>{it.descricao}</td>
                                <td className={TDN}>{q} {it.unidade}</td>
                                <td className={TDN}>{unit != null ? reais(unit) : '—'}</td>
                                <td className={TDN}>{reais(it.valorCent)}</td>
                              </tr>
                            );
                          })}
                          <tr className="bg-muted/60 font-semibold">
                            <td className={TD} title={`Produtos − desconto · ${reais(somaItens)} − ${reais(n.totais.descontoCent)}`}>Produtos − desconto</td><td className={TD} /><td className={TD} />
                            <td className={TDN}>{reais(somaItens - n.totais.descontoCent)}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </section>
  );

  /* DA-NOTA-ETAPAS-01 — a etapa 4 Confirmar: os 4 cartões (do que o Aplicar grava) e as checagens. Só leitura do que a tela já sabe. */
  const nVincula = alvosEscolhidos.length - substituidosEscolhidos.length;
  /* NOTA-ENTREGA-FUTURA-01 (3) — o Confirmar diz SÓ O QUE ACONTECE (sem item com zero, sem caixa alta) */
  const docDaNota = `${lido.origem === 'pdf' ? 'PDF' : 'XML'} da NF ${numeroCurtoDaNf(n.numero)}${lido.origem === 'pdf' ? '' : ' (o DANFE sai dele)'}`;
  const jaAnexada = alvosEscolhidos.length > 0 && alvosEscolhidos.every((l) => l.temEstaNota);
  const valorDaNotaFalado = `R$ ${reais(n.totais.notaCent)}`;
  const outraFalada = outrasFaladas.join(', ');
  /* NOTA-ENTREGA-FUTURA-01 (3) — as linhas da seção "com outra nota", nas colunas da lista do Financeiro (o de hoje pelo `comoEstaoHoje`) */
  const STATUS_FALADO: Record<string, string> = { previsto: 'Previsto', programado: 'Programado', agendado: 'Agendado', realizado: 'Realizado', conciliado: 'Conciliado' };
  const linhasDaOutra: LinhaDaOutraNota[] = (comOutraNota?.lancamentos ?? []).map((l) => {
    const h = hojeDe(l.id);
    const conta = l.contaBancariaId ? contas.find((c) => c.id === l.contaBancariaId) : undefined;
    const fazObj = h?.fazendaId ? fazendas.find((f) => f.id === h.fazendaId) : undefined;
    const ativ = atividadeCurta(h?.planoContaId ? classificacoes.find((c) => c.id === h.planoContaId)?.escopo_negocio ?? null : null);
    const forn = h?.favorecidoId ? fornecedores.find((f) => f.id === h.favorecidoId)?.nome ?? l.fornecedorNome : l.fornecedorNome;
    return { id: l.id, competencia: l.competencia, vencimento: l.vencimento, pagamento: l.pagamento, descricao: l.descricao, fornecedor: forn,
      fazAtiv: [fazObj?.codigo || null, ativ].filter(Boolean).join(' · ') || null, fazendaNome: fazObj?.nome ?? null, plano: h?.subcentro ?? null,
      conta: conta ? (conta.nome_exibicao || conta.nome_conta) : null, nf: formatarNF((l.numeroDocumento ?? '').replace(/\D/g, '').replace(/^0+/, '')),
      valorCent: l.valorCent, status: l.conciliado ? 'Conciliado' : STATUS_FALADO[l.status ?? ''] ?? (l.status || '—') };
  });
  const item = (c: CartaoDoConfirmar): CartaoDoConfirmar => c;
  const cartoesDoConfirmar: CartaoDoConfirmar[] = criarPelaOutra ? [
    { chave: 'criar', icone: 'criar', titulo: 'Criar 1 lançamento',
      sub: `${caixaDeTitulo(razaoSocial)} · NF ${nfDaNotaFalada} · ${valorDaNotaFalado} · abre o lançamento padrão já preenchido` },
    { chave: 'anexar', icone: 'anexar', titulo: 'Anexar 1 documento', sub: `NF ${nfDaNotaFalada} no lançamento novo` },
    { chave: 'continua', icone: 'nada', titulo: `Lançamento da NF ${outraFalada} continua como está`,
      sub: `Confira: ficam dois lançamentos de ${valorDaNotaFalado} do mesmo fornecedor.` },
  ] : comOutraNota ? [
    { chave: 'atualizar', icone: 'atualizar', titulo: `Atualizar ${nVincula} ${nVincula === 1 ? 'lançamento' : 'lançamentos'}`,
      sub: `A NF passa de ${outraFalada} para ${nfDaNotaFalada}${nMudam === null ? ' · conferindo com o banco…' : (estadoDaPrevia?.mudam ?? []).length ? ` · muda: ${(estadoDaPrevia?.mudam ?? []).join(' · ')}` : ''}.` },
    { chave: 'anexar', icone: 'anexar', titulo: jaAnexada ? 'A nota já está anexada' : 'Anexar 1 documento',
      sub: `${docDaNota}; a NF ${outraFalada} continua anexada${ehFaturamento ? ' (remessa da entrega)' : ''}.` },
    { chave: 'nada-novo', icone: 'nada', titulo: 'Não cria lançamento novo',
      sub: `A compra já estava lançada. Criar outro dobraria a conta: ${valorDaNotaFalado} a mais.` },
  ] : [
    ...(nVincula > 0 ? [item({ chave: 'vincular', icone: 'vincular', titulo: `Vincular ${nVincula} ${nVincula === 1 ? 'lançamento' : 'lançamentos'}`,
      sub: nVincula === 1 && alvosEscolhidos[0] ? [alvosEscolhidos[0].descricao || '—', reais(alvosEscolhidos[0].valorCent), alvosEscolhidos[0].conciliado ? 'conciliado' : alvosEscolhidos[0].status ?? '—'].join(' · ')
        : `${nVincula} parcelas · R$ ${reais(somaDosLigadosCent)}` })] : []),
    ...(nACriar > 0 ? [item({ chave: 'criar', icone: 'criar', titulo: `Criar ${nACriar} ${nACriar === 1 ? 'parcela' : 'parcelas'}`,
      sub: `${nACriar === 1 ? 'a parcela' : 'as parcelas'} que a nota tem e o sistema não` })] : []),
    ...(nMudam === null ? [item({ chave: 'atualizar', icone: 'atualizar', titulo: 'Atualizar', sub: 'conferindo com o banco…' })]
      : nMudam > 0 ? [item({ chave: 'atualizar', icone: 'atualizar', titulo: `Atualizar ${nMudam} ${nMudam === 1 ? 'campo' : 'campos'}`, sub: (estadoDaPrevia?.mudam ?? []).join(' · ') })] : []),
    { chave: 'anexar', icone: 'anexar', titulo: jaAnexada ? 'A nota já está anexada' : 'Anexar 1 documento', sub: docDaNota },
  ];
  const pagosEscolhidos = alvosEscolhidos.filter((l) => l.conciliado || l.status === 'realizado');
  const diasPgto = alvosEscolhidos.length === 1 ? diasDoPagamento(p.duplicatas[0]?.vencimento ?? null, alvosEscolhidos[0].pagamento) : null;
  const ck = (tipo: ChecagemDoConfirmar['tipo'], texto: string): ChecagemDoConfirmar => ({ tipo, texto });
  const checagensDoConfirmar: ChecagemDoConfirmar[] = [
    ...(naoFinanceira ? [compraMesmo
      ? ck('aviso', `Nota de ${ROTULO_DO_MOTIVO[naoFinanceira]} aplicada como compra: ${compraMesmo}`)
      : ck('erro', `Nota de ${ROTULO_DO_MOTIVO[naoFinanceira]}: não gera lançamento — Guardar a nota, ou "É uma compra mesmo?" para aplicar`)] : []),
    ...(estadoDaPrevia?.impedimento && !criarPelaOutra ? [ck('erro', estadoDaPrevia.impedimento)] : []),
    ...(recusaDaCompra && !criarPelaOutra ? [ck('erro', porQueDaRecusa ?? recusaDaCompra)] : []),
    ...(pagosEscolhidos.length ? [ck('ok', `Valor e pagamento não mudam (${pagosEscolhidos.length === 1 ? 'lançamento pago' : `${pagosEscolhidos.length} pagos`}${pagosEscolhidos.some((l) => l.conciliado) ? ' e conciliado' : ''})`)] : []),
    !estadoDaPrevia?.fraseDre ? ck('aviso', 'DRE: conferindo com o banco…')
      : estadoDaPrevia.fraseDre === 'DRE: não muda' ? ck('ok', 'DRE não muda') : ck('aviso', estadoDaPrevia.fraseDre),
    precisaCadastrar ? ck('aviso', 'O fornecedor da nota ainda não tem cadastro: cadastre na faixa de cima (Fornecedor).')
      : fornecedor && (semDocumento || completar.length) ? ck('aviso', `Cadastro de ${fornecedor.nome}: falta ${semDocumento ? 'o CNPJ' : fraseDoCompletar(completar)} — "Completar" na faixa de cima.`)
      : ck('ok', `Fornecedor: ${fornecedor?.nome ?? caixaDeTitulo(razaoSocial)}`),
    ...(diasPgto !== null && diasPgto !== 0 ? [ck('aviso', `Pago ${Math.abs(diasPgto)} ${Math.abs(diasPgto) === 1 ? 'dia' : 'dias'} ${diasPgto > 0 ? 'depois' : 'antes'} do vencimento da nota — só aviso`)] : []),
  ];

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o && !ocupado) onClose(); }}>
      {/* P163-2 — largura = janela − 22px (11px de cada lado, inteiro): com 97vw o modal ficava em meio pixel (750 → 727,5) e a aba Itens o
          fazia saltar 1px */}
      <DialogContent ref={conteudoDoModal} className={cn('flex max-w-none flex-col gap-0 overflow-hidden p-0',
        /* DA-NOTA-ETAPAS-01 — a nota já no sistema: até 1320 × 820 (as tabelas cabem sem rolar de lado de 1280 a 1920); a nota nova fica como era */
        telaJa ? 'h-[min(820px,95vh)] w-[min(1320px,calc(100vw-22px))]' : 'h-[min(600px,95vh)] w-[min(1094px,calc(100vw-22px))]')} data-testid="nota-fiscal">
        <div className="flex h-9 shrink-0 items-center gap-2.5 bg-primary px-3.5 pr-10">
          <DialogTitle className="text-[13px] font-semibold leading-none text-primary-foreground">Novo lançamento · da nota fiscal</DialogTitle>
          {!estreito && !telaJa && <span className="text-[11px] text-primary-foreground/80">{lido.origem === 'pdf' ? 'PDF lido' : 'XML lido'} · confira antes de criar</span>}
          <DialogDescription className="sr-only">O que foi lido da nota fiscal, para criar o lançamento parcelado.</DialogDescription>
          {/* P101 — abaixo de 1000px a prévia não cabe em duas colunas sem rolar (a 750×483 sobravam 21px às parcelas): três abas, na barra do
              título (não gastam altura) */}
          {/* mock da nota já lançada (29/10): as abas descem para o corpo, embaixo da Nota e do Fornecedor; aqui só a frase */}
          {telaJa && estreito && (
            /* abaixo de 1000px: os chips do arquivo na barra do título (altura 22px; o texto inteiro no title) */
            <span className="ml-auto flex shrink-0 items-center gap-1" data-testid="nota-chips-arquivo">
              <button type="button" className="flex h-[22px] items-center gap-1 rounded-md bg-card px-1.5 text-[10.5px] font-medium hover:bg-muted"
                onClick={verOPdf} title={lido.origem === 'pdf' ? `${arquivo.name} · abrir a nota` : 'O DANFE gerado do XML desta nota, numa aba nova (para ver e imprimir)'} data-testid="nota-chip-pdf">
                <i className="rounded-[3px] bg-destructive px-1 text-[9.5px] font-bold not-italic text-white">PDF</i><span className="text-primary">👁 Ver</span>
              </button>
              {lido.origem === 'pdf' ? (
                <button type="button" className="flex h-[22px] items-center gap-1 rounded-md bg-card px-1.5 text-[10.5px] font-medium hover:bg-muted"
                  onClick={abrirEmNovaAba} title={`O PDF numa aba nova · ${arquivo.name} · ${Math.max(1, Math.round(arquivo.size / 1024))} KB`} data-testid="nota-nova-aba">
                  <span className="text-muted-foreground">Aba nova</span><span className="text-primary">↗</span>
                </button>
              ) : (
                <button type="button" className="flex h-[22px] items-center gap-1 rounded-md bg-card px-1.5 text-[10.5px] font-medium hover:bg-muted"
                  onClick={() => irParaAba('itens')} title={`${arquivo.name}: os itens da nota (etapa 3)`} data-testid="nota-chip-xml">
                  <i className="rounded-[3px] bg-blue-600 px-1 text-[9.5px] font-bold not-italic text-white">XML</i><span className="text-primary">👁 Itens</span>
                </button>
              )}
              {erroDoDanfe && <span className="sr-only" data-testid="nota-chip-pdf-erro">{erroDoDanfe}</span>}
            </span>
          )}
          {telaJa ? (!estreito && (
            <span className="text-[11px] text-primary-foreground/80" data-testid="nota-cabecalho-ja">{lido.origem === 'pdf' ? 'PDF lido' : 'XML lido'} · {mostraEsqueleto ? 'procurando no sistema…' : naoFinanceiraNova && naoFinanceira ? `não gera lançamento · ${ROTULO_DO_MOTIVO[naoFinanceira]}` : 'nota já no sistema · confira em 4 etapas'}</span>
          )) : estreito && (
            <span className="ml-auto rounded-md bg-card" data-testid="nota-abas">
              <Segmentado<AbaDaNota> altura={22} valor={aba} onEscolher={setAba}
                opcoes={[{ valor: 'arquivo', rotulo: 'Arquivo' }, { valor: 'nota', rotulo: 'Nota e fornecedor' }, { valor: 'lancamento', rotulo: 'Parcelas e lançamento' }]} />
            </span>
          )}
        </div>

        {/* P163-2 — na nota já lançada as abas trocam o corpo inteiro (de propósito): o gate de deslocamento mede a barra e o rodapé */}
        <div className="grid min-h-0 flex-1 gap-2 bg-muted p-2" data-desloca-livre={telaJa ? '' : undefined} style={{ gridTemplateColumns: estreito || telaJa ? 'minmax(0, 1fr)' : 'minmax(160px, 28%) minmax(0, 1fr)' }}>
          {/* ── ARQUIVO ─── (na nota já lançada estreita, ele é a aba "Arquivo") */}
          {!telaJa && (!estreito || aba === 'arquivo') && quadroDoArquivo}

          {(telaJa || !estreito || aba !== 'arquivo') && (
          <div className="flex min-h-0 min-w-0 flex-col gap-1.5">
            {/* Ajuste 29/10 14:02 (item 2) — Nota (40%) e Fornecedor (60%) LADO A LADO, numa faixa de altura FIXA, cada um com 2 linhas no máximo e o
                rótulo colado ao valor; a razão social inteira ou "…" + title (nunca empurra as abas) */}
            {telaJa && (<>
            <div className={cn('grid shrink-0 gap-1.5', razaoEmDuasLinhas ? 'h-[78px]' : 'h-[66px]')} style={{ gridTemplateColumns: estreito ? 'minmax(0, 7fr) minmax(0, 13fr)' : 'minmax(0, 2fr) minmax(0, 3fr) 196px' }} data-testid="nota-faixa-nota-fornecedor">
            {/* a conferência de regressão (29/10): o que a Nota da tela antiga mostrava e não cabe nas 2 linhas — natureza, desconto, destinatário e
                dados adicionais — fica no title do bloco; o aviso da REMESSA (NOTA-AVULSA-890) é um selo âmbar; pela chave, emissão e valor são CAMPOS */}
            <section className={cn(BLOCO, 'min-h-0 overflow-hidden')} data-testid="nota-bloco-nota"
              title={[`Natureza: ${n.naturezaOperacao || '—'}`, `Desconto: ${pelaChave ? '—' : `R$ ${reais(n.totais.descontoCent)}`}`,
                `Destinatário: ${n.destinatario.nome ? caixaDeTitulo(n.destinatario.nome) : '—'}${clienteNome ? ` · ${clienteNome}` : ''}`,
                `Dados adicionais: ${n.informacoesComplementares || '—'}`].join('\n')}>
              <TituloDoBloco nome="Nota" acao={<span className="flex items-center gap-1">
                {remessa && <span className={semCompra ? CHIP_ERRO : CHIP_AVISO} title={remessa} data-testid="nota-aviso-remessa">{semCompra ? 'não é compra' : 'remessa'}</span>}
                <span className={pelaChave ? CHIP_AVISO : divergencias.length ? CHIP_ERRO : CHIP_OK} data-testid="nota-chave"
                  title={pelaChave ? ROTULO_PELA_CHAVE : fraseDaChave(divergencias, avulsa)}>{pelaChave ? 'pela chave' : divergencias.length ? 'chave diverge' : 'chave confere'}</span>
              </span>} />
              <div className="grid grid-cols-2 gap-x-3 text-[10.5px] leading-4">
                <Kv num k="NF" v={formatarNF(n.numero)} erro={erroEm('numero')} testid="nota-numero" />
                <Kv num k="Série" v={p.duplicatas.length > 1 ? `${n.serie} · ${p.duplicatas.length} dup.` : n.serie} erro={erroEm('serie')} />
                {pelaChave ? (<>
                  <Kv num k="Emissão" v={<DatePicker value={digitado.emissao} onChange={(v) => { setVencimento((x) => (!x || x === digitado.emissao ? v : x)); setDigitado((d) => ({ ...d, emissao: v })); }} data-testid="nota-emissao-campo" size="compact"
                    className={cn('h-4 w-[96px] text-[10px] border-amber-400 bg-amber-50', !digitado.emissao && 'border-destructive')} />} />
                  <Kv num k="Valor" v={<span data-testid="nota-valor-campo"><CampoMoeda valor={digitado.valorCent == null ? null : digitado.valorCent / 100}
                    onChange={(v) => setDigitado((d) => ({ ...d, valorCent: v == null ? null : Math.round(v * 100) }))}
                    className={cn('h-4 w-[104px] text-[10px] border-amber-400 bg-amber-50', !digitado.valorCent && 'border-destructive')} /></span>} />
                </>) : (<>
                  <Kv num k="Emissão" v={dataInteira(n.emissao)} erro={erroEm('mes')} />
                  <Kv num k="Valor" v={`R$ ${reais(n.totais.notaCent)}`} />
                </>)}
              </div>
            </section>
            <section className={cn(BLOCO, 'min-h-0 overflow-hidden')} data-testid="nota-bloco-fornecedor">
              <TituloDoBloco nome="Fornecedor" acao={chipFornecedor} />
              {/* Ajuste 10 (29/10 14:12) — a atualização do cadastro VOLTA como era (os mesmos campos, `Kv`, funções e botões da tela antiga: Cadastrar,
                  Escolha o cadastro, Usar este, Completar cadastro / com o CNPJ, Cadastrar outro); só o arranjo é o do ajuste 2 (2 linhas; o endereço no
                  title da Cidade) */}
              <div className="flex min-w-0 items-start gap-2.5">
                <div className="flex min-w-0 flex-1 flex-col">
                  {/* DA-NOTA ETAPA 2 (Gabriel 24/11 19:07) — a razão social INTEIRA: 2 linhas reservadas (quebra, nunca "…"; a altura não muda com o nome) */}
                  <div className={cn('flex min-w-0 items-start gap-3', razaoEmDuasLinhas ? 'h-[24px]' : 'h-4 whitespace-nowrap', corDoXml)}>
                    <div className="flex min-w-0 flex-1 items-baseline gap-1.5" data-testid="nota-razao-social" data-reticencias-com-title=""
                      title={fornecedor ? fornecedor.nome : `${caixaDeTitulo(razaoSocial)}${receita ? ' (Receita)' : ''} — no DANFE: ${n.emitente.nome}`}>
                      <span className="shrink-0 text-[10px] leading-[12px] text-muted-foreground">Razão social</span>
                      <span className={cn('min-w-0 text-[11px] font-medium leading-[12px]', razaoEmDuasLinhas ? 'whitespace-normal break-words' : 'truncate')}>{fornecedor ? fornecedor.nome : caixaDeTitulo(razaoSocial)}</span>
                    </div>
                    {conflito ? (
                      <Kv k="Já é de" v={`${conflito.nome}${conflito.ativo ? '' : ' (inativo)'}`} erro testid="nota-conflito" className="max-w-[45%] shrink-0"
                        titulo={`Este CNPJ já é de ${conflito.nome}${conflito.ativo ? ' (ativo)' : ' (inativo)'}. Use este cadastro.`} />
                    ) : semDocumento ? (
                      <Kv k="Cadastro" v={`sem CNPJ${uso ? ` · ${uso.lancamentos} lanç. · último ${uso.ultimo ? dataInteira(uso.ultimo) : '—'}` : ''}`} testid="nota-sem-cnpj" className="max-w-[45%] shrink-0"
                        titulo={`${fornecedor?.nome ?? ''} — cadastro achado pelo nome, sem CNPJ. Completar este cadastro com o CNPJ da nota em vez de criar outro.`} />
                    ) : (
                      <Kv k="Nome" v={receita ? <span className="text-[#1f7a45]">completo pela Receita</span> : <span className="text-amber-800">como no DANFE</span>} className="shrink-0"
                        titulo={receita ? 'Razão social inteira da consulta pública do CNPJ.' : (receitaFrase ?? 'Consultando a Receita…')} />
                    )}
                  </div>
                  <div className={cn('flex h-4 min-w-0 items-baseline gap-2.5 whitespace-nowrap', corDoXml)} data-testid="nota-fornecedor-linha-2">
                    <Kv num k={soDigitos(n.emitente.documento).length === 11 ? 'CPF' : 'CNPJ'} v={documentoFormatado(n.emitente.documento)} erro={erroEm('cnpj')} testid="nota-documento-emitente" className="shrink-0" />
                    <Kv num k="IE" v={n.emitente.ie ?? '—'} className="shrink-0" />
                    {/* DA-NOTA ETAPA 2 — a cidade INTEIRA (sem o rótulo, que não cabia a 1126; "Cidade/UF" e o endereço no title) */}
                    <span className={cn('text-[11px] font-medium', razaoEmDuasLinhas ? 'shrink-0' : 'min-w-0 truncate')} data-reticencias-com-title=""
                      title={`Cidade/UF: ${enderecoTexto ? `${enderecoTexto} · ${cidade}` : cidade}`} data-testid="nota-cidade">{cidade}</span>
                  </div>
                </div>
                <div className="campos-uma-linha flex w-[124px] shrink-0 flex-col items-stretch gap-1">
                  {precisaCadastrar && (
                    <Button type="button" size="sm" className="h-[22px] px-2 text-[10.5px]" disabled={!!ocupado} onClick={() => { void cadastrar(); }} data-testid="nota-cadastrar-fornecedor">
                      {rotuloDoCriar}
                    </Button>
                  )}
                  {escolherEntre.length > 0 && (
                    <div className="w-full">
                      <SearchableSelect value="" onValueChange={(v) => setFavorecidoId(v || null)} semTodos allValue="" allLabel="Escolha o cadastro" dense
                        options={escolherEntre.map((c) => ({ value: c.id, label: c.nome }))} placeholder="Buscar…" triggerClassName="h-[22px] text-[10.5px]" />
                    </div>
                  )}
                  {conflito && conflito.ativo && (
                    <Button type="button" size="sm" className="h-[22px] px-2 text-[10.5px]" disabled={!!ocupado} data-testid="nota-usar-este"
                      onClick={() => { setFavorecidoId(conflito.id); setConflito(null); setNovoPorEscolha(false); }}>Usar este</Button>
                  )}
                  {favorecidoId && (semDocumento || completar.length > 0) && (
                    <Button type="button" size="sm" variant={semDocumento ? 'default' : 'outline'} className="h-[22px] px-2 text-[10.5px]" disabled={!!ocupado}
                      onClick={() => { void completarCadastro(); }} data-testid="nota-completar-fornecedor"
                      title={semDocumento ? 'Completar este cadastro com o CNPJ (e o que estiver vazio) em vez de criar outro.' : `Preenche no cadastro só o que está vazio: ${fraseDoCompletar(completar)}.`}>
                      {ocupado === 'completar' ? 'Completando…' : semDocumento ? 'Completar com o CNPJ' : 'Completar cadastro'}
                    </Button>
                  )}
                  {((semDocumento && favorecidoId === res.propostoId) || escolherEntre.length > 0) && (
                    <button type="button" className="h-[16px] text-[10px] text-muted-foreground underline underline-offset-2" disabled={!!ocupado} data-testid="nota-cadastrar-outro"
                      onClick={() => { setNovoPorEscolha(true); setFavorecidoId(null); }}>Cadastrar outro</button>
                  )}
                </div>
              </div>
            </section>
            {/* DA-NOTA-ETAPAS-01 FASE 0 (2) — a coluna "Arquivo" virou 2 chips: o PDF (o lido, ou o DANFE GERADO do XML pelo gerador do Code 1,
                `abrirDanfe`: um gerador só) e o XML ("Itens" leva à etapa 3) */}
            {/* abaixo de 1000px os 2 chips sobem para a barra do título (Nota e Fornecedor ficam com a largura de antes) */}
            {!estreito && (
            <div className="flex w-[196px] shrink-0 flex-col justify-center gap-1" data-testid="nota-chips-arquivo">
              <button type="button" className="flex h-[26px] min-w-0 items-center gap-1.5 rounded-md border bg-card px-2 text-left text-[10.5px] font-medium hover:bg-muted"
                onClick={verOPdf} title={lido.origem === 'pdf' ? `${arquivo.name} · abrir a nota` : 'O DANFE gerado do XML desta nota, numa aba nova (para ver e imprimir)'} data-testid="nota-chip-pdf">
                <i className="shrink-0 rounded-[3px] bg-destructive px-1 text-[9.5px] font-bold not-italic text-white">PDF</i>
                <span className="min-w-0 flex-1 whitespace-nowrap">{lido.origem === 'pdf' ? 'Nota lida' : 'DANFE (do XML)'}</span>
                <span className="shrink-0 text-primary">👁 Ver</span>
              </button>
              {lido.origem === 'pdf' ? (
                <button type="button" className="flex h-[26px] min-w-0 items-center gap-1.5 rounded-md border bg-card px-2 text-left text-[10.5px] font-medium hover:bg-muted"
                  onClick={abrirEmNovaAba} title={`O PDF numa aba nova · ${arquivo.name} · ${Math.max(1, Math.round(arquivo.size / 1024))} KB`} data-testid="nota-nova-aba">
                  <span className="min-w-0 flex-1 whitespace-nowrap text-muted-foreground">O PDF numa aba nova</span><span className="shrink-0 text-primary">↗</span>
                </button>
              ) : (
                <button type="button" className="flex h-[26px] min-w-0 items-center gap-1.5 rounded-md border bg-card px-2 text-left text-[10.5px] font-medium hover:bg-muted"
                  onClick={() => irParaAba('itens')} title={`${arquivo.name}: os itens da nota (etapa 3)`} data-testid="nota-chip-xml">
                  <i className="shrink-0 rounded-[3px] bg-blue-600 px-1 text-[9.5px] font-bold not-italic text-white">XML</i>
                  <span className="min-w-0 flex-1 whitespace-nowrap">NF-e</span>
                  <span className="shrink-0 text-primary">👁 Itens</span>
                </button>
              )}
              {erroDoDanfe && <span className="sr-only" data-testid="nota-chip-pdf-erro">{erroDoDanfe}</span>}
            </div>
            )}
            </div>
            {/* DA-NOTA-ETAPAS-01 — as ETAPAS no lugar das abas (altura fixa; o esqueleto as desenha desabilitadas) */}
            {naoFinanceiraNova && naoFinanceira ? (
              /* a nota que não gera lançamento: no LUGAR das etapas (a mesma altura: nada se desloca), o motivo e o porquê */
              <div className="flex h-[34px] shrink-0 items-center gap-2 overflow-hidden rounded-md border border-red-200 bg-red-50 px-3 text-[11px]" data-testid="nota-nao-gera-faixa">
                <span className={CHIP_ERRO}>não gera lançamento</span>
                <b className="shrink-0 text-red-900">{ROTULO_DO_MOTIVO[naoFinanceira]}</b>
                <span className="min-w-0 truncate text-red-900" title={DICA_DO_MOTIVO[naoFinanceira]} data-reticencias-com-title="">{DICA_DO_MOTIVO[naoFinanceira]}</span>
              </div>
            ) : (
              <BarraDeEtapas<AbaDaNotaJa> etapas={etapasDaNota} atual={etapaAtual} onEscolher={irParaAba} procurando={mostraEsqueleto} />
            )}
            </>)}
            {(!telaJa && (!estreito || aba === 'nota')) && (<>
            {/* ── NOTA ─────────────────────────────────────────────────────────────────────────────── */}
            <section className={BLOCO} data-testid="nota-bloco-nota">
              <TituloDoBloco nome="Nota" acao={pelaChave
                ? <span className={CHIP_AVISO} data-testid="nota-chave" title="Da chave vêm o CNPJ, o número, a série e o mês; a emissão e o valor são seus.">{ROTULO_PELA_CHAVE}</span>
                : <span className={divergencias.length ? CHIP_ERRO : CHIP_OK} data-testid="nota-chave"
                title={avulsa ? 'Nota avulsa (série 890–899): emitida pelo fisco em nome do produtor; a chave traz o CNPJ do órgão emissor.' : undefined}>{fraseDaChave(divergencias, avulsa)}</span>} />
              <div className={GRADE_KV}>
                <Kv num k="NF" v={formatarNF(n.numero)} erro={erroEm('numero')} testid="nota-numero" />
                <Kv num k="Série" v={n.serie} erro={erroEm('serie')} />
                {pelaChave ? (<>
                  {/* P95 — o que a chave nao traz: campos em ambar, no lugar dos lidos */}
                  <Kv num k="Emissão" v={<DatePicker value={digitado.emissao} onChange={(v) => { setVencimento((x) => (!x || x === digitado.emissao ? v : x)); setDigitado((d) => ({ ...d, emissao: v })); }} data-testid="nota-emissao-campo" size="compact"
                    className={cn('h-4 w-[108px] text-[10px] border-amber-400 bg-amber-50', !digitado.emissao && 'border-destructive')} />} />
                  <Kv num k="Valor" v={<span data-testid="nota-valor-campo"><CampoMoeda valor={digitado.valorCent == null ? null : digitado.valorCent / 100}
                    onChange={(v) => setDigitado((d) => ({ ...d, valorCent: v == null ? null : Math.round(v * 100) }))}
                    className={cn('h-4 w-[120px] text-[10px] border-amber-400 bg-amber-50', !digitado.valorCent && 'border-destructive')} /></span>} />
                </>) : (<>
                  <Kv num k="Emissão" v={dataInteira(n.emissao)} erro={erroEm('mes')} />
                  <Kv num k="Valor" v={`R$ ${reais(n.totais.notaCent)}`} />
                </>)}
                <Kv k="Natureza" v={n.naturezaOperacao || '—'} titulo={n.naturezaOperacao} className="col-span-2" />
                {/* P95 — pela chave, o desconto nao e' conhecido: "—" (zero nunca substitui dado ausente) */}
                <Kv num k="Desconto" v={pelaChave ? '—' : `R$ ${reais(n.totais.descontoCent)}`} />
                <Kv k="Destinatário" v={`${n.destinatario.nome ? caixaDeTitulo(n.destinatario.nome) : '—'}${clienteNome ? ` · ${clienteNome}` : ''}`}
                  titulo={`${n.destinatario.nome ?? ''}${clienteNome ? ` · ${clienteNome}` : ''}`} />
                {/* NOTA-AVULSA-890-01 — UMA LINHA RESERVADA (nada se desloca de uma nota para outra): os dados adicionais da nota; na remessa
                    de entrega futura, o aviso (ambar, nunca bloqueio) */}
                {remessa ? (
                  <div className={cn('col-span-full flex h-[16px] min-w-0 items-center rounded-sm px-1 text-[10px]', semCompra ? 'bg-red-50 font-semibold text-red-800' : 'bg-amber-50 text-amber-900')}
                    data-testid="nota-aviso-remessa" data-sem-compra={semCompra ? '' : undefined} title={remessa}>
                    <span className="min-w-0 uma-linha-que-rola">{remessa}</span>
                  </div>
                ) : (
                  <div className="col-span-full flex h-[16px] min-w-0 items-center gap-1.5 px-1 text-[10px]" data-testid="nota-dados-adicionais" title={n.informacoesComplementares ?? undefined}>
                    <span className="shrink-0 text-muted-foreground">Dados adicionais</span>
                    <span className="min-w-0 uma-linha-que-rola">{n.informacoesComplementares || '—'}</span>
                  </div>
                )}
              </div>
            </section>

            {/* ── FORNECEDOR ───────────────────────────────────────────────────────────────────────── */}
            <section className={BLOCO} data-testid="nota-bloco-fornecedor">
              <TituloDoBloco nome="Fornecedor" acao={chipFornecedor} />
              <div className="flex min-w-0 items-start gap-2.5">
                <div className={cn(GRADE_KV, 'min-w-0 flex-1', corDoXml)}>
                  <Kv k="Razão social" v={fornecedor ? fornecedor.nome : caixaDeTitulo(razaoSocial)} className="col-span-2"
                    titulo={fornecedor ? fornecedor.nome : `${caixaDeTitulo(razaoSocial)}${receita ? ' (Receita)' : ''} — no DANFE: ${n.emitente.nome}`} />
                  <Kv num k={soDigitos(n.emitente.documento).length === 11 ? 'CPF' : 'CNPJ'} v={documentoFormatado(n.emitente.documento)} erro={erroEm('cnpj')} testid="nota-documento-emitente" />
                  <Kv num k="IE" v={n.emitente.ie ?? '—'} />
                  <Kv k="Endereço" v={enderecoTexto || '—'} titulo={enderecoTexto} className="col-span-2" />
                  <Kv k="Cidade/UF" v={cidade} titulo={cidade} />
                  {conflito ? (
                    <Kv k="Já é de" v={`${conflito.nome}${conflito.ativo ? '' : ' (inativo)'}`} erro testid="nota-conflito"
                      titulo={`Este CNPJ já é de ${conflito.nome}${conflito.ativo ? ' (ativo)' : ' (inativo)'}. Use este cadastro.`} />
                  ) : semDocumento ? (
                    <Kv k="Cadastro" v={`sem CNPJ${uso ? ` · ${uso.lancamentos} lanç. · último ${uso.ultimo ? dataInteira(uso.ultimo) : '—'}` : ''}`} testid="nota-sem-cnpj"
                      titulo={`${fornecedor?.nome ?? ''} — cadastro achado pelo nome, sem CNPJ. Completar este cadastro com o CNPJ da nota em vez de criar outro.`} />
                  ) : (
                    <Kv k="Nome" v={receita ? <span className="text-[#1f7a45]">completo pela Receita</span> : <span className="text-amber-800">como no DANFE</span>}
                      titulo={receita ? 'Razão social inteira da consulta pública do CNPJ.' : (receitaFrase ?? 'Consultando a Receita…')} />
                  )}
                </div>
                <div className="campos-uma-linha flex w-[150px] shrink-0 flex-col items-stretch gap-1">
                  {precisaCadastrar && (
                    <Button type="button" size="sm" className="h-[22px] px-2 text-[10.5px]" disabled={!!ocupado} onClick={() => { void cadastrar(); }} data-testid="nota-cadastrar-fornecedor">
                      {rotuloDoCriar}
                    </Button>
                  )}
                  {escolherEntre.length > 0 && (
                    <div className="w-full">
                      <SearchableSelect value="" onValueChange={(v) => setFavorecidoId(v || null)} semTodos allValue="" allLabel="Escolha o cadastro" dense
                        options={escolherEntre.map((c) => ({ value: c.id, label: c.nome }))} placeholder="Buscar…" triggerClassName="h-[22px] text-[10.5px]" />
                    </div>
                  )}
                  {conflito && conflito.ativo && (
                    <Button type="button" size="sm" className="h-[22px] px-2 text-[10.5px]" disabled={!!ocupado} data-testid="nota-usar-este"
                      onClick={() => { setFavorecidoId(conflito.id); setConflito(null); setNovoPorEscolha(false); }}>Usar este</Button>
                  )}
                  {favorecidoId && (semDocumento || completar.length > 0) && (
                    <Button type="button" size="sm" variant={semDocumento ? 'default' : 'outline'} className="h-[22px] px-2 text-[10.5px]" disabled={!!ocupado}
                      onClick={() => { void completarCadastro(); }} data-testid="nota-completar-fornecedor"
                      title={semDocumento ? 'Completar este cadastro com o CNPJ (e o que estiver vazio) em vez de criar outro.' : `Preenche no cadastro só o que está vazio: ${fraseDoCompletar(completar)}.`}>
                      {ocupado === 'completar' ? 'Completando…' : semDocumento ? 'Completar com o CNPJ' : 'Completar cadastro'}
                    </Button>
                  )}
                  {((semDocumento && favorecidoId === res.propostoId) || escolherEntre.length > 0) && (
                    <button type="button" className="h-[16px] text-[10px] text-muted-foreground underline underline-offset-2" disabled={!!ocupado} data-testid="nota-cadastrar-outro"
                      onClick={() => { setNovoPorEscolha(true); setFavorecidoId(null); }}>Cadastrar outro</button>
                  )}
                </div>
              </div>
            </section>
            </>)}

            {(telaJa || !estreito || aba === 'lancamento') && (<>
            {/* ── NOTA-JA-LANCADA-01: no lugar de Parcelas e Itens, o que ja' esta' lancado (mesma altura: nada se desloca) ───── */}
            {mostraEsqueleto ? (
              /* o esqueleto da tela nova, enquanto a busca roda (nunca a tela antiga) */
              <section className={cn(BLOCO, 'min-h-0 flex-1 items-center justify-center')} data-testid="nota-procurando">
                <p className="text-[10.5px] text-muted-foreground">Procurando esta nota no sistema…</p>
              </section>
            ) : naoFinanceiraNova && naoFinanceira ? (
              /* NOTA NÃO FINANCEIRA (nota nova) — os 3 caminhos, cada um numa linha FIXA (o de bem de terceiro fica no lugar, apagado, quando não se
                 aplica: nada se desloca), e os itens da nota no quadro que rola */
              <section className={cn(BLOCO, 'min-h-0 flex-1')} data-testid="nota-nao-gera">
                <TituloDoBloco nome="Esta nota não gera lançamento" dica={`CFOP de ${ROTULO_DO_MOTIVO[naoFinanceira]}: nada é criado no Financeiro`} />
                <ul className="mt-1 shrink-0 text-[11px]" data-testid="nota-nao-gera-caminhos">
                  <li className="flex h-[24px] min-w-0 items-center gap-2 border-b border-border/50"><b className="w-[190px] shrink-0">Guardar a nota</b>
                    <span className="min-w-0 truncate text-muted-foreground" title="O documento e os itens ficam no cliente, pela chave; nenhum lançamento." data-reticencias-com-title="">O documento e os itens ficam no cliente, pela chave; nenhum lançamento.</span></li>
                  <li className={cn('flex h-[24px] min-w-0 items-center gap-2 border-b border-border/50', !ehBemDeTerceiro(classe) && 'opacity-40')} data-testid="nota-nao-gera-bem">
                    <b className="w-[190px] shrink-0">Registrar bem de terceiro</b>
                    <span className="min-w-0 truncate text-muted-foreground" title="O bem fica em Bens de terceiros (fora do patrimônio) até a nota de retorno. Só demonstração, comodato ou conserto." data-reticencias-com-title="">
                      {ehBemDeTerceiro(classe) ? 'O bem fica em Bens de terceiros (fora do patrimônio) até a nota de retorno.' : 'Só demonstração, comodato ou conserto.'}</span></li>
                  <li className="flex h-[24px] min-w-0 items-center gap-2"><b className="w-[190px] shrink-0">É uma compra mesmo?</b>
                    <span className="min-w-0 truncate text-muted-foreground" title="Abre o Novo lançamento com a nota e o seu motivo na observação; só o Salvar dele grava." data-reticencias-com-title="">Abre o Novo lançamento com a nota e o seu motivo na observação; só o Salvar dele grava.</span></li>
                </ul>
                <div className="mt-1.5 min-h-0 flex-1 overflow-y-auto rounded-md border bg-card" data-testid="nota-nao-gera-itens">
                  <table className="w-full table-fixed border-collapse">
                    <colgroup><col style={{ width: 34 }} /><col /><col style={{ width: 90 }} /><col style={{ width: 110 }} /></colgroup>
                    <thead className="sticky top-0 z-[1] bg-primary"><tr><th className={TH_REGUA}>#</th><th className={TH_REGUA}>Item da nota</th><th className={cn(TH_REGUA, 'text-right')}>Qtd.</th><th className={cn(TH_REGUA, 'text-right')}>Valor</th></tr></thead>
                    <tbody>{itensVistos.map((i, k) => (
                      <tr key={k} className="border-b border-border/50" data-testid="nota-nao-gera-item">
                        <td className={TD_REGUA_NUM}>{k + 1}</td>
                        <td className={TD_REGUA_TEXTO} title={i.descricao} data-reticencias-com-title="">{i.descricao}</td>
                        <td className={TD_REGUA_NUM}>{i.quantidade ? `${i.quantidade} ${i.unidade}`.trim() : '—'}</td>
                        <td className={TD_REGUA_NUM}>{reais(i.valorCent)}</td>
                      </tr>))}</tbody>
                  </table>
                </div>
              </section>
            ) : modoJa && jaLancada ? (etapaAtual === 'sistema' ? (comOutraNota ? (
              <SecaoOutraNota nfDaNota={nfDaNotaFalada} outras={outrasFaladas} linhas={linhasDaOutra} faturamento={ehFaturamento}
                escolha={escolhaOutra} outraReal={outraEhReal} onProcurar={() => setVendoOutros(true)}
                /* NF-98106 (3): "criar lançamento novo" abre JÁ o Novo lançamento padrão preenchido pela nota — sem Próximo, sem etapas 2–4 */
                onEscolher={(e) => { setEscolhaOutra(e); if (e === 'criar') onAbrirNoLancamento(prefillDaNotaLida()); }} />
            ) : (
              /* P128a (NOTA-JA-LANCADA, mock aprovado 27/10) — ESTA NOTA JÁ ESTÁ NO SISTEMA: a frase do que foi achado, a TABELA SISTEMA × NOTA com todas
                 as parcelas (rola por dentro, cabeçalho preso; diferença em vermelho; nunca corrigida sozinha no realizado/conciliado) e os TRÊS
                 CAMINHOS lado a lado, cada um dizendo o que muda e o que não muda. Mesma altura do bloco de parcelas: nada se desloca. */
              <section className={cn(BLOCO, 'min-h-0 flex-1')} data-testid="nota-ja-lancada">
                <TituloDoBloco nome="Esta nota já está no sistema" acao={<span className={CHIP_AVISO}>
                  {/* P167 — a outra compra do mesmo fornecedor fica de fora (nunca recebe a nota) e o chip diz */}
                  {jaLancada.outraCompra.length ? <span data-testid="nota-outra-compra"
                    title={jaLancada.nfDaOutraCompra.size ? `Parcelas da compra da NF ${[...new Set(jaLancada.nfDaOutraCompra.values())].join(', ')}: não são desta nota (as parcelas desta nota nascem com "Criar").` : undefined}>
                    {jaLancada.outraCompra.length} {jaLancada.nfDaOutraCompra.size ? `da NF ${[...new Set(jaLancada.nfDaOutraCompra.values())].join(', ')}` : 'de outra compra'} (fica de fora)</span>
                    : jaLancada.outrosParecidos ? `+${jaLancada.outrosParecidos} parecido${jaLancada.outrosParecidos === 1 ? '' : 's'} (outra compra igual?)` : 'a ação em cada linha'}</span>} />
                {/* a frase: 2 linhas reservadas (nada se desloca), o texto inteiro no title */}
                {/* NOTA-ATUALIZA-PREVISTO-01 (texto curto, Gabriel 06/11 17:33) — os números em colunas, a frase inteira no title; o cartão segue
                    com a frase dele (a pergunta da posição) */}
                {fraseDoCartao ? (
                  <p className="h-[26px] shrink-0 overflow-hidden whitespace-normal text-[10px] leading-[13px] text-foreground" title={fraseAchado}
                    data-testid="nota-ja-lancada-resumo">{fraseDoCartao}</p>
                ) : (
                  <div className="flex h-[26px] shrink-0 items-center gap-1.5 whitespace-nowrap text-[10px] text-foreground" title={fraseAchado} data-testid="nota-ja-lancada-resumo">
                    <span data-testid="nota-resumo-na-nota">{nDaNota} parcela{nDaNota === 1 ? '' : 's'} na nota</span>
                    <span className="text-muted-foreground">·</span>
                    <span data-testid="nota-resumo-no-sistema">{nNoSistema} no sistema</span>
                    <span className="text-muted-foreground">·</span>
                    <span className="tabular-nums" data-testid="nota-resumo-diferenca">{difNotaSistemaCent === 0 ? 'sem diferença' : `diferença R$ ${reais(Math.abs(difNotaSistemaCent))}`}</span>
                    {quemCobrou.length > 0 && (<>
                      <span className="text-muted-foreground">·</span>
                      {/* a exceção declarada `data-reticencias-com-title` (como a da razão social): o nome do emitente pode ter 60 letras */}
                      <span className="min-w-0 overflow-hidden text-ellipsis text-amber-800" data-testid="nota-vendido-por" data-reticencias-com-title=""
                        title={`vendido por ${caixaDeTitulo(razaoSocial)} · lançado em ${quemCobrou.join(', ')} — a nota é de quem vendeu; quem cobrou fica como fornecedor. O fornecedor do lançamento não muda.`}>
                        vendido por {caixaDeTitulo(razaoSocial)} · lançado em {quemCobrou.join(', ')}</span>
                    </>)}
                  </div>
                )}
                {/* Caso 3 — as duas leituras da posição discordam: a tela PERGUNTA (lugar reservado; nada se grava antes da resposta) */}
                {noCartao && !noCartao.leituras.concordam && (
                  <div className="mb-1 flex h-[24px] shrink-0 items-center gap-2 rounded bg-amber-50 px-1.5 text-[10px] text-amber-900" data-testid="nota-cartao-pergunta">
                    <span className="shrink-0 font-medium">{noCartao.cartao ? 'Qual a posição no cartão?' : 'Qual a posição de cada parcela?'}</span>
                    <Segmentado<'descricao' | 'ordem'> altura={20} valor={leituraDoCartao ?? undefined} onEscolher={setLeituraDoCartao}
                      opcoes={opcoesDaLeitura} />
                  </div>
                )}
                {/* Mock da nota já lançada (29/10) — "PARCELAS × SISTEMA": cada parcela da NOTA ao lado do que está no SISTEMA HOJE (as passadas pagas/
                    conciliadas inclusive) e O QUE ACONTECE com ela — a Ação (escolha na linha) e o Efeito; os 3 cartões de caminho saíram. A diferença
                    da nota em vermelho; a parecida (achada só pelo valor) em âmbar. O quadro rola por dentro (de lado, na janela estreita). */}
                {/* NOTA-PAGTO-PARCELADO-01 P1 — a nota paga em VÁRIOS lançamentos soltos (110.000 + 4 × 25.000): o operador junta os outros do
                    mesmo fornecedor (todas as filiais) — linha de altura fixa, o botão à direita */}
                {comoHoje && comoHoje.ok === false && (
                  <p className="h-[14px] shrink-0 text-[10px] text-destructive" data-testid="nota-hoje-falhou">Não consegui ler fazenda, subcentro e fornecedor ({comoHoje.motivo}).</p>
                )}
                <div className="mb-1 flex h-[22px] shrink-0 items-center gap-2 text-[10px]" data-testid="nota-outros-barra">
                  <span className="min-w-0 flex-1 truncate text-muted-foreground" title="A nota foi paga em vários lançamentos? Junte os outros do mesmo fornecedor (todas as filiais) e confira a soma × a nota.">
                    {escolhidos.length ? `${escolhidos.length} escolhido${escolhidos.length === 1 ? '' : 's'} por você` : 'Paga em vários lançamentos? Junte os outros do fornecedor.'}
                  </span>
                  <Button type="button" variant="outline" size="sm" className="h-[20px] shrink-0 px-2 text-[10px]" onClick={() => setVendoOutros(true)} data-testid="nota-outros-abrir">
                    + Outros lançamentos do fornecedor
                  </Button>
                </div>
                <div className="min-h-0 flex-1 overflow-auto" data-testid="nota-ja-lancada-rolagem">
                  {/* de 1024 para cima a tabela CABE (nada corta): Ação e Efeito curtos (o inteiro no title); estreita, rola de lado */}
                  {/* DA-NOTA-ETAPAS-01 — o "No sistema hoje" ENTROU aqui (mock v2): Fornecedor · Faz.·Ativ. · Subcentro · Conta · NF do lado do sistema;
                      a 1280 a Descrição fica com ~170px e nada rola de lado */}
                  {/* NOTA-ENTREGA-FUTURA-01 (3, Gabriel 25/11) — o lado do sistema na ORDEM DA LISTA (Comp. · Venc. · Pgto. · Descrição · Fornecedor · Faz.·Ativ. ·
                      Plano de contas · Conta · NF · Valor · Status): entrou a Comp. (62px, tirados 12 do Fornecedor e 12 do Plano) */}
                  {/* NOTA-ETAPA1-CANDIDATOS-01 (Gabriel 12:42, NF 110.615: a tabela ROLAVA de lado a 1168) — larguras que CABEM a 1168/1366 (soma fixa 1.004 + a
                      Descrição); abaixo de 1000px rola de lado como antes. + a coluna "Rec." (o rádio do grupo de escolha) */}
                  <table className="w-full min-w-[1000px] table-fixed border-collapse">
                    <colgroup><col style={{ width: 22 }} data-testid="nota-ja-lancada-col-rec" /><col style={{ width: 32 }} /><col style={{ width: 62 }} /><col style={{ width: 66 }} /><col style={{ width: 60 }} /><col style={{ width: 60 }} />
                      <col style={{ width: 60 }} /><col /><col style={{ width: 84 }} /><col style={{ width: 54 }} /><col style={{ width: 92 }} /><col style={{ width: 72 }} /><col style={{ width: 58 }} />
                      <col style={{ width: 66 }} /><col style={{ width: 62 }} />
                      {/* NOTA-PAGA-A-VISTA-01: com a linha à vista, a Ação cabe o "Pago à vista" inteiro (o que sobra sai da Descrição) */}
                      <col style={{ width: jaLancada?.aVista ? 88 : 66 }} data-testid="nota-ja-lancada-col-acao" /><col style={{ width: 86 }} /></colgroup>
                    <thead className="sticky top-0 z-10 bg-primary">
                      <tr>
                        <th className={cn(TH9, 'text-center')} colSpan={4}>Na nota</th>
                        <th className={cn(TH9, 'border-l-2 border-primary-foreground/40 text-center')} colSpan={11}>No sistema hoje</th>
                        <th className={cn(TH9, 'border-l-2 border-primary-foreground/40 text-center')} colSpan={2}>O que acontece</th>
                      </tr>
                      <tr>
                        {[['Rec.', ''], ['Parc.', ''], ['Venc.', ''], ['Valor', 'n'], ['Comp.', 'sep'], ['Venc.', ''], ['Pgto.', ''], ['Descrição', ''], ['Fornecedor', ''], ['Faz.·Ativ.', ''], ['Plano de contas', ''], ['Conta', ''], ['NF', ''], ['Valor', 'n'], ['Status', ''], ['Ação', 'sep'], ['Efeito', '']].map(([h, a], i) => (
                          <th key={i} className={cn(TH9, a === 'n' && 'text-right', a === 'sep' && 'border-l-2 border-primary-foreground/40')} title={h}>{h}</th>))}
                      </tr>
                    </thead>
                    <tbody>
                      {linhasDaTabela.map((x) => {
                        const l = x.sistema;
                        const conta = l?.contaBancariaId ? contas.find((c) => c.id === l.contaBancariaId) : undefined;
                        const nomeDaConta = conta ? (conta.nome_exibicao || conta.nome_conta) : '—';
                        const parecida = !!l && !l.por.some((q) => q === 'numero' || q === 'chave' || q === 'parcelamento');
                        const efeito = efeitoDaLinha(x);
                        const SEP = 'border-l-2 border-primary/30';
                        /* o que era o "No sistema hoje": a fazenda pelo CÓDIGO (o nome no title), a atividade da conta, o subcentro e o fornecedor de hoje */
                        const h = l ? hojeDe(l.id) : null;
                        const lidoHoje = !!comoHoje?.ok;
                        const semLer = comoHoje === null ? '…' : '—';
                        const forn = l ? (h?.favorecidoId ? fornecedores.find((f) => f.id === h.favorecidoId)?.nome ?? l.fornecedorNome : l.fornecedorNome) : null;
                        const fazObj = h?.fazendaId ? fazendas.find((f) => f.id === h.fazendaId) : undefined;
                        const ativ = atividadeCurta(h?.planoContaId ? classificacoes.find((c) => c.id === h.planoContaId)?.escopo_negocio ?? null : null);
                        const fazAtiv = [fazObj?.codigo || null, ativ].filter(Boolean).join(' · ');
                        return (
                          <tr key={x.chave} className={cn('border-b border-border/50', parecida && 'bg-amber-50/70', l && l.id === partindoDe && 'font-semibold')}
                            data-testid="nota-ja-lancada-linha" data-situacao={x.situacao} data-este={l && l.id === partindoDe ? '' : undefined} data-parecida={parecida ? '' : undefined}>
                            <td className={cn(TD9, 'text-center')} data-testid="nota-ja-lancada-rec">{(() => {
                              const g = l ? grupoDoLancamento.get(l.id) : undefined;
                              if (!l || !g) return null;
                              const on = escolhidoDoGrupo(g) === l.id;
                              return (
                                <button type="button" role="radio" aria-checked={on} disabled={!!ocupado} onClick={() => escolherNoGrupo(g, l.id)}
                                  title={on ? 'Este lançamento recebe a nota' : 'Escolher este para receber a nota (o outro fica como está)'}
                                  data-testid="nota-rec-radio" data-escolhido={on ? '' : undefined}
                                  className="inline-flex h-[12px] w-[12px] items-center justify-center rounded-full border-[1.5px] border-primary disabled:opacity-50">
                                  {on && <span className="h-[6px] w-[6px] rounded-full bg-primary" />}
                                </button>);
                            })()}</td>
                            <td className={cn(TDN9, 'text-left')} title={x.dica ?? undefined} data-testid="nota-ja-lancada-parc">{x.rotulo}</td>
                            <td className={cn(TDN9, 'text-left')}>{x.notaVencimento ? dataInteira(x.notaVencimento) : '—'}</td>
                            <td className={TDN9}>{x.notaValorCent !== null ? reais(x.notaValorCent) : '—'}</td>
                            {l ? (<>
                              <td className={cn(TDN9, SEP, 'text-left')} data-testid="nota-ja-lancada-comp">{l.competencia ? dataInteira(l.competencia) : '—'}</td>
                              <td className={cn(TDN9, 'text-left', x.difData && 'font-medium text-destructive')} data-testid="nota-ja-lancada-venc-sistema"
                                title={x.difData ? 'o vencimento do sistema difere do da nota' : undefined}>{dataInteira(l.vencimento ?? l.competencia)}</td>
                              <td className={cn(TDN9, 'text-left text-muted-foreground')} data-testid="nota-ja-lancada-pgto">{l.pagamento ? dataInteira(l.pagamento) : '—'}</td>
                              <td className={TD9} title={l.descricao ?? undefined} data-testid="nota-ja-lancada-descricao">{l.descricao || '—'}</td>
                              <td className={cn(TD9, !forn && 'text-muted-foreground')} title={forn ?? 'sem fornecedor: a etapa 2 preenche'} data-testid="nota-hoje-fornecedor">{forn || '— vazio'}</td>
                              <td className={TD9} title={fazObj?.nome ?? undefined} data-testid="nota-hoje-fazenda">{lidoHoje ? fazAtiv || '—' : semLer}</td>
                              <td className={TD9} title={h?.subcentro ?? undefined} data-testid="nota-hoje-subcentro">{lidoHoje ? h?.subcentro ?? '—' : semLer}</td>
                              <td className={TD9} title={nomeDaConta} data-testid="nota-ja-lancada-conta">{nomeDaConta}</td>
                              <td className={cn(TDN9, 'text-left', !l.numeroDocumento && 'text-muted-foreground')} title={l.numeroDocumento ?? undefined} data-testid="nota-ja-lancada-nf">{l.numeroDocumento ? numeroCurtoDaNf(l.numeroDocumento) : '—'}</td>
                              <td className={cn(TDN9, x.difValor && 'font-medium text-destructive')} data-testid="nota-ja-lancada-valor-sistema"
                                title={x.difValor ? 'o valor do sistema difere do da nota' : undefined}>{reais(l.valorCent)}</td>
                              <td className={TD9} title={l.conciliado ? 'conciliada com o extrato: valor, data, conta e status nunca mudam' : TEXTO_DA_SITUACAO[x.situacao]}>
                                <span className={CHIP_DA_SITUACAO[x.situacao]} data-testid="nota-ja-lancada-situacao">{TEXTO_DA_SITUACAO[x.situacao]}</span></td>
                            </>) : (
                              <>
                                {/* seis células (nunca colSpan): cada valor na sua coluna (a regra soberana do alinhamento) */}
                                <td className={cn(TDN9, SEP, 'text-left text-muted-foreground')}>—</td>
                                <td className={cn(TDN9, 'text-left text-muted-foreground')}>—</td>
                                <td className={cn(TDN9, 'text-left text-muted-foreground')}>—</td>
                                <td className={cn(TD9, 'text-muted-foreground')} title="não existe no sistema" data-testid="nota-ja-lancada-nao-existe">não existe no sistema</td>
                                <td className={cn(TD9, 'text-muted-foreground')}>—</td><td className={cn(TD9, 'text-muted-foreground')}>—</td><td className={cn(TD9, 'text-muted-foreground')}>—</td>
                                <td className={cn(TD9, 'text-muted-foreground')}>—</td><td className={cn(TD9, 'text-muted-foreground')}>—</td>
                                <td className={cn(TDN9, 'text-muted-foreground')}>—</td>
                                <td className={cn(TD9, 'text-muted-foreground')}>—</td>
                              </>
                            )}
                            <td className={cn(TD9, SEP)} data-testid="nota-ja-lancada-acao">{acaoDaLinhaUI(x, parecida)}</td>
                            <td className={TD9} title={`${l && l.id === partindoDe ? 'este lançamento · ' : ''}${efeito.texto}${efeito.cadeado ? ' · valor, data e conta não mudam' : ''}${l ? ` · documento hoje: ${l.temEstaNota ? 'com esta nota' : (l.documentos ?? 0) > 0 ? `${l.documentos} ${l.documentos === 1 ? 'arquivo' : 'arquivos'} · sem esta nota` : 'sem a nota'}` : ''}`} data-testid="nota-ja-lancada-efeito">
                              <span className="flex min-w-0 items-center gap-1">
                                <span className="min-w-0 truncate" title={l && l.id === partindoDe ? `este lançamento · ${efeito.curto}` : efeito.curto}>{l && l.id === partindoDe ? `este lançamento · ${efeito.curto}` : efeito.curto}</span>
                                {efeito.cadeado && <Lock className="h-2.5 w-2.5 shrink-0 text-muted-foreground" aria-label="valor, data e conta não mudam" data-testid="nota-ja-lancada-cadeado" />}
                              </span></td>
                          </tr>
                        );
                      })}
                      {/* D — os CANCELADOS desta nota: no fim, cinza, com o selo; nunca contam nem recebem a nota */}
                      {jaLancada.cancelados.map((l) => (
                        <tr key={l.id} className="border-b border-border/50 text-muted-foreground" data-testid="nota-ja-lancada-cancelado">
                          <td className={TD9} />
                          <td className={cn(TDN9, 'text-left')} title="cancelado: não conta como já lançada">—</td>
                          <td className={cn(TDN9, 'text-left')}>—</td>
                          <td className={TDN9}>—</td>
                          <td className={cn(TDN9, 'border-l-2 border-primary/30 text-left')}>{l.competencia ? dataInteira(l.competencia) : '—'}</td>
                          <td className={cn(TDN9, 'text-left')}>{dataInteira(l.vencimento ?? l.competencia)}</td>
                          <td className={cn(TDN9, 'text-left')}>{l.pagamento ? dataInteira(l.pagamento) : '—'}</td>
                          <td className={TD9} title={l.descricao ?? ''}>{l.descricao ?? '—'}</td>
                          <td className={TD9}>—</td><td className={TD9}>—</td><td className={TD9}>—</td><td className={TD9}>—</td><td className={TD9}>—</td>
                          <td className={TDN9}>{reais(l.valorCent)}</td>
                          <td className={TD9} title={`cancelado (era ${l.status ?? '—'})`}><span className={CHIP_CANCELADO} data-testid="nota-selo-cancelado">cancelado</span></td>
                          <td className={cn(TD9, 'border-l-2 border-primary/30')}>—</td>
                          <td className={TD9} title="cancelado: não conta nem recebe a nota">fica como está</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {/* P96a — a NF digitada à mão numa das N que diverge da nota lida: mostrar, nunca trocar sozinho (2 linhas reservadas, P104) */}
                {nfDigitada && (
                  <div className="mt-1 flex shrink-0 items-center gap-2 rounded bg-amber-50 px-1.5 text-amber-900" data-testid="nota-nf-digitada">
                    <p className="h-[26px] min-w-0 flex-1 overflow-hidden whitespace-normal text-[9.5px] leading-[13px]" data-testid="nota-nf-digitada-frase">
                      {fraseDaNfDigitada(nfDigitada, notaLida)}</p>
                    <Button type="button" size="sm" variant="outline" className="h-[22px] shrink-0 px-2 text-[10.5px]" disabled={!!ocupado}
                      onClick={() => setConfirmarNotaLida(true)} data-testid="nota-usar-nota-lida">Usar a nota lida</Button>
                  </div>
                )}
                {/* P163-2 — o que DIFERE entre elas (a descrição, a competência, a conta): dito, nunca corrigido aqui (a aba 3 escolhe o que padronizar) */}
                {diferencasDasAchadas && (
                  <p className="mt-1 h-[26px] shrink-0 overflow-hidden whitespace-normal rounded bg-amber-50 px-1.5 text-[9.5px] leading-[13px] text-amber-900"
                    title={`${diferencasDasAchadas} A conta muda só nas não pagas; a safra vai pela competência; o resto fica como está.`} data-testid="nota-ja-lancada-diferencas">⚠ {diferencasDasAchadas}</p>
                )}
              </section>
            )) : etapaAtual === 'ficar' ? null : etapaAtual === 'lancamento' ? (
              /* DA-NOTA-ETAPAS-01 FASE 0 (3) — a etapa 4 CONFIRMAR: o resumo do que o Aplicar grava (nada antes dele) e as checagens; as parcelas
                 que faltam (o antigo "Lançamento") ficam embaixo quando há o que criar */
              /* NOTA-ENTREGA-FUTURA-01 — a lista do que acontece é mais alta que os 4 cartões: na janela baixa (750×520) ela rola por dentro, nunca por cima do rodapé */
              <section className={cn(BLOCO, nACriar > 0 ? 'max-h-[45%] shrink-0 overflow-y-auto' : 'min-h-0 flex-1 overflow-y-auto')} data-testid="nota-confirmar">
                <TituloDoBloco nome="Confirmar" dica="o que será gravado ao clicar em Aplicar — nada antes disso" />
                <ResumoDoConfirmar cartoes={cartoesDoConfirmar} checagens={checagensDoConfirmar} compacto={nACriar > 0} />
                {nACriar === 0 && <p className="sr-only" data-testid="nota-nada-a-criar">Nada a criar: {faltamDaNota.length ? 'as parcelas que faltam ficam sem criar (a ação na linha).' : 'todas as parcelas da nota já estão no sistema.'}</p>}
              </section>
            ) : (
              /* P163-2 — a aba 4 "Itens da nota", SEMPRE: sem itens legíveis (o PDF escaneado), a frase e "Anexar o XML desta nota" (a mesma chave;
                 os itens se guardam pela `fn_nota_fiscal_gravar` — o XML manda sobre o PDF) */
              itensFiscais ? (
                /* a MESMA vista do cadastro por NF: os itens e a conta de cada um (pendente; o Aplicar grava pela divisão de hoje) */
                <div className="flex min-h-0 flex-1 flex-col" data-testid="nota-aba-itens">
                  <ItensDaNota cabecalho={itensFiscais.cabecalho} lidos={itensFiscais.lidos} contaDoLancamento={contaDeHojeDosItens ? classificacoes.find((c) => c.id === contaDeHojeDosItens)?.subcentro ?? null : null} testId="nota-itens-fiscais"
                    vistaContas={divideNoAplicar ? (
                      <ContasDosItens itens={itensFiscais.lidos.itens} classificacoes={classificacoes} tipoOperacao={plano?.tipo_operacao || '2-Saídas'} aoSalvar
                        contaDeHoje={contaDeHojeDosItens} sugeridas={new Map()} gravando={ocupado === 'atualizar'} pendente={contasDosItens} onMudou={setContasDosItens}
                        onDividir={(mapa) => setContasDosItens(mapa)} />
                    ) : (
                      <p className="px-2 py-1 text-[10px] text-muted-foreground" data-testid="nota-itens-sem-dividir">
                        A conta por item grava com um lançamento só ou com as parcelas juntadas numa compra; aqui ela não se divide (junte as parcelas, ou divida pelo cadastro do parcelamento).</p>
                    )} />
                </div>
              ) : itensCarregando ? (
                /* o esqueleto da versão FINAL (a mesma moldura), enquanto os itens chegam — nunca a tabela simples */
                <section className={cn(BLOCO, 'min-h-0 flex-1')} data-testid="nota-aba-itens">
                  <TituloDoBloco nome="Itens da nota" dica="Valores · Fiscal · Contas" />
                  <p className="m-auto text-[10.5px] text-muted-foreground" data-testid="nota-itens-carregando">Carregando os itens da nota…</p>
                </section>
              ) : (
                <section className={cn(BLOCO, 'min-h-0 flex-1 items-center justify-center gap-2 text-center')} data-testid="nota-aba-itens">
                  <p className="text-[10.5px] text-foreground" data-testid="nota-sem-itens">A nota não trouxe itens legíveis.</p>
                  <p className="max-w-[420px] text-[10px] text-muted-foreground">Anexe o XML desta nota (a mesma chave): os itens vêm dele e ficam guardados com a nota.</p>
                  <label className={cn('inline-flex h-[24px] cursor-pointer items-center rounded-md border bg-card px-2.5 text-[10.5px] font-medium', (lendoXml || !!ocupado) && 'pointer-events-none opacity-50')}
                    data-testid="nota-anexar-xml">
                    {lendoXml ? 'Lendo o XML…' : 'Anexar o XML desta nota'}
                    <input type="file" accept=".xml,application/xml,text/xml" className="sr-only" data-testid="nota-anexar-xml-arquivo"
                      onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void anexarXmlDosItens(f); }} />
                  </label>
                  <p className="h-[13px] text-[10px] text-destructive" data-testid="nota-anexar-xml-erro">{erroDoXml ?? ''}</p>
                </section>
              )
            )) : (
            <div className="grid min-h-0 flex-1 grid-cols-2 gap-1.5">
              <section className={cn(BLOCO, 'min-h-0', emGrade && 'col-span-2')} data-testid="nota-bloco-parcelas">
                {/* P74 — "Como foi pago?" no lugar de "Parcelas da nota": a escolha no título; o conteúdo troca DENTRO do bloco (a altura é a
                    do bloco, nada de fora se desloca) */}
                {/* o seletor no título: suspenso (cabe em qualquer largura; o segmentado de três opções não cabia na meia coluna a 750px) e LOGO DEPOIS
                    do nome, à esquerda — no cartão o bloco fica mais largo, e na ponta direita o seletor andaria (o título é o do TituloDoBloco) */}
                <div className="mb-1 flex min-h-[16px] min-w-0 items-center gap-2 border-b border-border/60" data-titulo-do-bloco="">
                  <h3 className="shrink-0 text-[11px] font-semibold leading-[15px] text-foreground">Como foi pago?</h3>
                  <Select value={como} onValueChange={(v) => { if (v === 'duplicatas' || v === 'avista' || v === 'cartao' || v === 'parcelado') setComo(v); }}>
                    <SelectTrigger className="h-[18px] w-[128px] shrink-0 whitespace-nowrap px-1.5 text-[10px]" data-testid="nota-como-foi-pago" title={como === 'duplicatas' ? `Duplicatas da nota (${nDuplicatasDaNota})` : undefined}>
                      {/* no gatilho, o rótulo curto (largura fixa: nada anda de uma nota para outra); na lista, o nome inteiro */}
                      <SelectValue>{como === 'duplicatas' ? `Duplicatas (${nDuplicatasDaNota})` : como === 'avista' ? 'À vista' : como === 'parcelado' ? 'Parcelado' : 'Cartão em N×'}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="duplicatas" disabled={nDuplicatasDaNota === 0} title={nDuplicatasDaNota === 0 ? FRASE_NOTA_SEM_DUPLICATAS : undefined}
                        data-testid="nota-como-duplicatas">Duplicatas da nota ({nDuplicatasDaNota})</SelectItem>
                      <SelectItem value="avista" data-testid="nota-como-avista">À vista</SelectItem>
                      <SelectItem value="cartao" data-testid="nota-como-cartao">Cartão em N×</SelectItem>
                      <SelectItem value="parcelado" data-testid="nota-como-parcelado">Parcelado (boleto, PIX, transf., débito)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {emGrade ? (
                  /* P74 — no cartão o bloco ocupa também o lugar dos Itens (a grade de sempre não cabe em meia coluna): os campos à esquerda, a
                     grade (Igual todo mês / Parcelas livres) à direita, na altura do bloco */
                  <div className="grid min-h-0 flex-1 gap-2" style={{ gridTemplateColumns: '176px minmax(0, 1fr)' }} data-testid="nota-cartao">
                    <div className="campos-uma-linha flex min-w-0 flex-col gap-1">
                      {como === 'cartao' ? (
                      <div className="min-w-0">
                        <span className={cn(REGUA_ROTULO, !cartaoId && 'text-destructive')}>Cartão</span>
                        <ContaBancariaSelect value={cartaoId || '__none__'} onValueChange={(v) => { setCartaoId(v === '__none__' ? '' : v); setPrimeiraEditada(false); }}
                          contas={cartoes} placeholder="Selecione" prependItems={[{ value: '__none__', label: 'Selecione o cartão' }]}
                          className={cn('h-[22px] text-[10.5px]', !cartaoId && 'border-destructive')} />
                      </div>
                      ) : (
                      /* NOTA-PAGTO-PARCELADO-01 — no parcelado, o 1º campo é a FORMA (a conta é a do bloco Lançamento, a normal) */
                      <div className="min-w-0">
                        <span className={cn(REGUA_ROTULO, !formaDoParcelado && 'text-destructive')}>Forma</span>
                        <Select value={formaDoParcelado || undefined} onValueChange={setFormaDoParcelado}>
                          <SelectTrigger className={cn('h-[22px] px-2 text-[10.5px]', !formaDoParcelado && 'border-destructive')} data-testid="nota-parcelado-forma">
                            <SelectValue placeholder="Selecione" />
                          </SelectTrigger>
                          <SelectContent>
                            {FORMAS_DO_PARCELADO.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      )}
                      <div className="min-w-0">
                        <span className={cn(REGUA_ROTULO, modoCartao === 'mensal' && !nCartaoValido && 'text-destructive')}>Parcelas</span>
                        <Input value={modoCartao === 'livres' ? String(livresCartao.length) : nCartaoTexto} onChange={(e) => setNCartaoTexto(e.target.value.replace(/\D/g, '').slice(0, 3))}
                          disabled={modoCartao === 'livres'} inputMode="numeric" placeholder={`${MIN_PARCELAS_DO_CARTAO} a ${maxParcelas}`} data-testid="nota-cartao-parcelas"
                          title={modoCartao === 'livres' ? 'Em Parcelas livres, acrescente ou retire na grade.' : undefined}
                          className={cn('h-[22px] px-2 text-[10.5px] tabular-nums', modoCartao === 'mensal' && !nCartaoValido && 'border-destructive')} />
                      </div>
                      <div className="min-w-0">
                        {/* P104 — o rótulo da sugestão em duas linhas RESERVADAS, fonte menor: nunca rola escondido no lugar */}
                        <span className={cn('mb-0.5 block h-[26px] overflow-hidden whitespace-normal break-words text-[9.5px] font-normal leading-[13px] text-muted-foreground',
                          sugeridaAtiva && 'text-amber-800', modoCartao === 'mensal' && !primeira && 'text-destructive')}
                          data-testid="nota-cartao-rotulo-fatura" title={sugeridaAtiva ? (diasDoCartaoDaNota.vencimento?.origem === 'digitado' ? 'A fatura em que a emissão cai, pelo fechamento e o vencimento do cadastro do cartão.'
                            : `O dia mais frequente das faturas deste cartão nos últimos 12 meses. ${diasDoCartaoDaNota.aviso ?? ''}`.trim()) : undefined}>
                          {sugeridaAtiva && diaSugerido ? rotuloDaSugestao(nomeDoCartao, diaSugerido) : como === 'parcelado' ? '1º vencimento' : '1ª fatura'}</span>
                        <DatePicker value={modoCartao === 'livres' ? (livresCartao[0]?.vencimento ?? '') : primeira} disabled={modoCartao === 'livres'} data-testid="nota-cartao-fatura"
                          onChange={(v) => { setPrimeira(v); setPrimeiraEditada(true); }}
                          className={cn('h-[22px] text-[10.5px]', sugeridaAtiva && 'border-amber-400 bg-amber-50', modoCartao === 'mensal' && !primeira && 'border-destructive')} />
                      </div>
                    </div>
                    <div className="min-h-0 min-w-0">
                      <GradeDeParcelas modo={modoCartao} onModo={trocarModoDoCartao} parcelas={gradeDoCartao} onParcelas={setLivresCartao} compraCent={n.totais.notaCent}
                        oQue={{ frase: 'a nota', rotulo: 'Valor da nota', passaAValer: 'A nota vale' }} base={baseLivresCartao} rotuloVoltar="Desfazer edições"
                        recado={gradeDoCartao.length && gradeDoCartao.every((x) => x.valorCent === gradeDoCartao[0].valorCent)
                          ? `${gradeDoCartao.length} × ${reais(gradeDoCartao[0].valorCent)} = valor da nota` : 'soma = valor da nota'}
                        altura="100%" compacta />
                    </div>
                  </div>
                ) : (
                <div className="min-h-0 flex-1 overflow-y-auto" data-testid="nota-parcelas-rolagem">
                  <table className="w-full table-fixed border-collapse">
                    <colgroup><col style={{ width: 44 }} /><col /><col style={{ width: 90 }} /></colgroup>
                    <thead className="sticky top-0 z-10 bg-primary"><tr><th className={TH}>Nº</th><th className={TH}>Vencimento</th><th className={cn(TH, 'text-right')}>Valor</th></tr></thead>
                    <tbody>
                      {como === 'avista' ? (
                        /* P74 — à vista: UM lançamento, no vencimento escolhido no bloco Lançamento */
                        <tr className="border-b border-border/50" data-testid="nota-parcela-avista">
                          <td className={cn(TDN, 'text-left')}>1/1</td>
                          <td className={cn(TDN, 'text-left')}>{vencimento ? dataInteira(vencimento) : '—'}</td>
                          <td className={TDN}>{reais(p.valorCent)}</td>
                        </tr>
                      ) : p.duplicatas.map((d, i) => (
                        <tr key={`${d.numero}-${i}`} className="border-b border-border/50" data-testid="nota-parcela">
                          <td className={cn(TDN, 'text-left')}>{i + 1}/{nParcelas}</td>
                          <td className={cn(TDN, 'text-left')}>{dataInteira(d.vencimento)}</td>
                          <td className={TDN}>{reais(d.valorCent)}</td>
                        </tr>
                      ))}
                      <tr className="bg-muted/60 font-semibold"><td className={TD}>Total</td><td className={TD} /><td className={TDN} data-testid="nota-parcelas-total">{reais(como === 'avista' ? p.valorCent : n.somaDuplicatasCent)}</td></tr>
                    </tbody>
                  </table>
                </div>
                )}
              </section>
              {!emGrade && quadroDosItens}
            </div>
            )}

            {/* ── LANCAMENTO ───────────────────────────────────────────────────────────────────────── */}
            {/* P163-2 — na nota JÁ LANÇADA o bloco só aparece na aba 3, no topo, como o "Para todas" (vale só nas linhas marcadas; e para a que falta) */}
            {/* P163 v4 — o "Para todas" é a 1ª linha da grade; o bloco só aparece (aba 3, embaixo) quando há parcela que FALTA: o que ela leva */}
            {(!telaJa || (modoJa && etapaAtual === 'lancamento' && nACriar > 0)) && (
            <section className={BLOCO} data-testid="nota-bloco-lancamento">
              <TituloDoBloco nome="Lançamento" dica={modoJa ? `o que a nota não diz para ${nACriar === 1 ? 'a parcela que nasce' : `as ${nACriar} que nascem`}` : 'o que a nota não diz, você escolhe'} acao={acaoDaIe === 'gravar' ? (
                <button type="button" className="text-[10px] font-medium text-primary underline-offset-2 hover:underline" onClick={() => setGravarIeAberto(true)} data-testid="nota-gravar-ie">
                  Gravar a IE {n.destinatario.ie} nesta fazenda
                </button>
              ) : acaoDaIe === 'diverge' ? (
                <span className="text-[10px] text-amber-800" data-testid="nota-ie-diverge"
                  title={`${nomeDaFazenda} tem a IE ${iesDasFazendas?.[fazendaId] ?? ''} e a nota traz ${n.destinatario.ie ?? ''}: a IE gravada não é trocada pela nota.`}>
                  {nomeDaFazenda} tem outra IE ({iesDasFazendas?.[fazendaId]}) · a nota traz {n.destinatario.ie}
                </span>
              ) : undefined} />
              <div className="campos-uma-linha grid grid-cols-4 gap-x-3 gap-y-1">
                <div className="min-w-0">
                  {/* P95 — a falta da fazenda como a do subcentro (rotulo e borda vermelhos; o rodape diz "Falta: fazenda"): a linha "Selecione a
                      fazenda…" do seletor obrigatorio aumentava o bloco e o deslocava ao escolher (a nota sem IE do destinatario, a da chave digitada) */}
                  <span className={cn(REGUA_ROTULO, 'uma-linha-que-rola', fazendaPeloEndereco && 'text-amber-800', !fazendaId && 'text-destructive')} data-testid="nota-fazenda-origem">
                    Fazenda{p.fazendaId && fazendaId === p.fazendaId ? (fazendaPeloEndereco ? ` · ${ORIGEM_FAZENDA_PELO_ENDERECO}` : ' · pela IE') : ''}</span>
                  <FazendaSelect value={fazendaId} onChange={setFazendaId} fazendas={fazendas} forcaAdministrativo={false} hideAviso
                    triggerClassName={cn('h-[22px] text-[10.5px]', !fazendaId && 'border-destructive')} />
                </div>
                <div className="min-w-0">
                  {/* P74 — com o cartão, a conta origem é a do cartão (só leitura) */}
                  <span className={cn(REGUA_ROTULO, 'uma-linha-que-rola')}>{como === 'cartao' ? 'Conta origem · pelo cartão' : 'Conta origem'}</span>
                  {como === 'cartao'
                    ? <div className="flex h-[22px] min-w-0 items-center rounded-md border bg-muted/40 px-2 text-[10.5px]" data-testid="nota-conta-pelo-cartao" title={nomeDoCartao || undefined}>
                        <span className="min-w-0 uma-linha-que-rola">{nomeDoCartao || '—'}</span></div>
                    : <ContaBancariaSelect value={contaId} onValueChange={setContaId} contas={contas} placeholder="Selecione" prependItems={[{ value: '__none__', label: 'Nenhuma' }]}
                        className="h-[22px] text-[10.5px]" />}
                </div>
                <div className="min-w-0" data-testid="nota-subcentro">
                  <span className={cn(REGUA_ROTULO, 'uma-linha-que-rola', !planoId && 'text-destructive')} title={origemPlano ? `Sugestão: o ${origemPlano}` : undefined}>Subcentro *{origemPlano ? ` · ${origemPlano}` : ''}</span>
                  <div title={plano?.subcentro}>
                    {/* SELETOR-CONTA-POR-ATIVIDADE-01 — o `EscolherConta` (a atividade primeiro, a busca ja' filtrada por ela) */}
                    <EscolherConta valor={planoId} onEscolher={(c) => { setPlanoId(c.id); setSafraEditada(false); }} classificacoes={saidas} tipoOperacao=""
                      triggerClassName={cn('h-[22px] px-2 text-[10.5px]', !planoId && 'border-destructive')} itemClassName="text-[10.5px]" />
                  </div>
                </div>
                <div className="min-w-0">
                  <span className={REGUA_ROTULO}>Status</span>
                  <div className="flex h-[22px] items-center rounded-md border bg-background px-2 text-[10.5px]" title="Nasce programado, como no Novo lançamento.">Programado</div>
                </div>
                {/* FIN-NOTA-PDF-01b — a segunda linha EXISTE SEMPRE (nada se desloca). NOTA-PREVIA-ATIVIDADE-01: na lavoura, Safra e Cultura
                    (a atividade no rotulo); nas outras, a ATIVIDADE (do subcentro, so' leitura) e a safra que sera' gravada (pela data) */}
                {lavoura ? (<>
                {/* FIN-NOTA-PDF-01b — a segunda linha EXISTE SEMPRE (nada se desloca): Safra e Cultura so' valem na lavoura */}
                <div className="min-w-0" data-testid="nota-safra">
                  <span className={cn(REGUA_ROTULO, 'uma-linha-que-rola', lavoura && !safraId && 'text-destructive')}>Safra * · Lavoura</span>
                  <div title={safras.find((sf) => sf.id === safraId)?.nome}>
                    <SearchableSelect value={safraId} onValueChange={(v) => { setSafraId(v); setSafraEditada(true); setCultura(null); }} semTodos allValue=""
                      allLabel={lavoura ? 'Selecione a safra…' : 'não se aplica'} dense disabled={!lavoura}
                      options={safrasDaLavoura.map((sf) => ({ value: sf.id, label: sf.nome }))} placeholder="Buscar safra…"
                      triggerClassName={cn('h-[22px] text-[10.5px]', lavoura && !safraId && 'border-destructive')} />
                  </div>
                </div>
                <div className="min-w-0" data-testid="nota-cultura">
                  <span className={cn(REGUA_ROTULO, 'uma-linha-que-rola', lavoura && cultura === null && 'text-destructive')}>Cultura *</span>
                  <Select value={cultura === null ? '' : cultura || SEM_CULTURA} disabled={!lavoura}
                    onValueChange={(v) => { setCultura(v === SEM_CULTURA ? '' : v); setSafraEditada(true); }}>
                    <SelectTrigger className={cn('h-[22px] text-[10.5px]', lavoura && cultura === null && 'border-destructive')} data-testid="nota-cultura-gatilho">
                      <SelectValue placeholder={lavoura ? 'Selecione…' : 'não se aplica'} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={SEM_CULTURA}>Todas (rateia)</SelectItem>
                      {[...CULTURAS_LANCAMENTO.filter((c) => culturasDaSafra.includes(c.valor)), ...CULTURAS_LANCAMENTO.filter((c) => !culturasDaSafra.includes(c.valor))]
                        .map((c) => <SelectItem key={c.valor} value={c.valor}>{c.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                </>) : (<>
                <div className="min-w-0" data-testid="nota-atividade">
                  <span className={REGUA_ROTULO} title="A atividade vem do subcentro escolhido.">Atividade</span>
                  <div className="flex h-[22px] items-center rounded-md border bg-muted/40 px-2 text-[10.5px]" data-testid="nota-atividade-valor">{plano ? rotuloDaAtividade : '—'}</div>
                </div>
                <div className="min-w-0" data-testid="nota-safra-pela-data">
                  <span className={REGUA_ROTULO}>Safra · pela data</span>
                  <div className="flex h-[22px] min-w-0 items-center rounded-md border bg-muted/40 px-2 text-[10.5px] text-muted-foreground" data-testid="nota-safra-pela-data-valor"
                    title={safraPelaData ? safras.find((sf) => sf.id === safraPelaData)?.nome : undefined}>
                    <span className="min-w-0 uma-linha-que-rola">{!plano ? '—' : atividadeDoPlano === 'administrativo' ? 'sem safra (administrativo)'
                      : safraPelaData ? (safras.find((sf) => sf.id === safraPelaData)?.codigo || safras.find((sf) => sf.id === safraPelaData)?.nome || '—') : 'nenhuma safra nesta data'}</span>
                  </div>
                </div>
                </>)}
                <div className="col-span-2 min-w-0" data-testid="nota-vencimento">
                  <span className={cn(REGUA_ROTULO, 'uma-linha-que-rola', !emGrade && !cabeAqui && semDuplicata && !pelaFaturaAVista && 'text-amber-800')}
                    title={pelaFaturaAVista ? diasDoCartaoAVista.aviso ?? 'A fatura em que a emissão cai, pelo cadastro do cartão.' : undefined}>
                    {como === 'cartao' ? 'Vencimento · pelas faturas do cartão' : pelaFaturaAVista ? 'Vencimento · pela fatura do cartão' : como === 'parcelado' ? 'Vencimento · pelas parcelas' : cabeAqui ? 'Vencimento · pelas parcelas da nota' : semDuplicata ? 'Vencimento · nota sem duplicata: confira o vencimento'
                      : como === 'avista' ? 'Vencimento · à vista' : 'Vencimento · da duplicata'}
                  </span>
                  {emGrade && !cabeAqui
                    ? <div className="flex h-[22px] items-center rounded-md border bg-muted/40 px-2 text-[10.5px] tabular-nums">—</div>
                    : cabeAqui
                    ? <div className="flex h-[22px] items-center rounded-md border bg-muted/40 px-2 text-[10.5px] tabular-nums">{dataInteira(p.duplicatas[0]?.vencimento)} a {dataInteira(p.duplicatas[nParcelas - 1]?.vencimento)}</div>
                    : <DatePicker value={vencimento} onChange={(v) => { setVencimento(v); setVencimentoDigitado(true); }} data-testid="nota-vencimento-campo"
                        className={cn('h-[22px] text-[10.5px]', semDuplicata && !pelaFaturaAVista && 'border-amber-400 bg-amber-50', !vencimento && 'border-destructive')} />}
                </div>
              </div>
            </section>
            )}
            </>)}

            {/* "Como vai ficar" (o mock v4) — SEMPRE montada na nota já lançada, escondida fora da aba: o botão único do rodapé grava por ela */}
            {modoJa && jaLancada && (
              <div className={etapaAtual === 'ficar' ? 'flex min-h-0 flex-1 flex-col gap-1.5' : 'hidden'} data-testid="nota-aba-ficar">
                {caminhosDaNota.some((c) => c.id === 'atualizar') && (
                  <label className="flex h-[18px] shrink-0 cursor-pointer items-center gap-1.5 text-[10px]" data-testid="nota-atualizar-nao-pagas"
                    title="As programadas levam o valor e o vencimento da nota; realizadas e conciliadas não mudam.">
                    <Checkbox checked={caminho === 'atualizar'} onCheckedChange={(v) => escolherCaminho(v === true ? 'atualizar' : 'completar')} className="h-3 w-3" />
                    <span className="min-w-0 uma-linha-que-rola">Atualizar valor e vencimento das programadas pela nota{programadasQueDiferem ? ` (${programadasQueDiferem} ${programadasQueDiferem === 1 ? 'difere' : 'diferem'})` : ' (nenhuma difere)'}</span>
                  </label>
                )}
                {criarPelaOutra && (
                  <p className="shrink-0 rounded-md border bg-card px-2.5 py-2 text-[11px] text-muted-foreground" data-testid="nota-ficar-criar">
                    O lançamento novo abre no <b className="text-foreground">Novo lançamento</b> de sempre, já preenchido com a NF {nfDaNotaFalada}; só o Salvar dele grava.
                    O lançamento da NF {outrasFaladas.join(', ')} continua como está.</p>
                )}
                {/* NF-98106 (4): com "criar", a prévia de VINCULAR não roda (sem alvo ela pedia ao banco uma prévia vazia: "Não consegui conferir agora") */}
                {!criarPelaOutra && <div className="contents">
                <PreviaCompletar embutida open onFechar={() => irParaAba('sistema')} clienteId={clienteId}
                  alvos={alvosDaPrevia} rotulos={rotulosDaPrevia} atualizarNaoPagas={caminho === 'atualizar'} juntar={juntarAgora} chave={n.chave || null} valorNotaCent={notaQueContaCent}
                  todasIniciais={{ descricaoBase: baseDaDescricao(p.descricao), favorecidoId: favorecidoId ?? null, fazendaId: fazendaId || null, contaId: contaEscolhida,
                    planoContaId: planoId || null, numeroDocumento: formatNFNumber(p.numeroDocumento || n.numero),
                    competencia: n.emissao || null, safraId: lavoura && safraId ? safraId : null }}
                  onConfirmar={completarComNota} opcoes={opcoesDaPrevia} semRodape aoMudarEstado={setEstadoDaPrevia}
                  diferenca={diferencaNaNota ? { d: diferencaNaNota, motivo: motivoDaDiferenca, escolha: escolhaDaDiferenca, onEscolher: setEscolhaDaDiferenca } : null} />
                </div>}
              </div>
            )}

            {/* Mock da nota já lançada (29/10) — o RESULTADO, fixo acima do rodapé (2 linhas reservadas: nada se desloca, nada corta): quantas, a
                soma × a nota, o que vincula e o que nasce, e o JUNTAR (o padrão, a caixinha marcada; quando não junta, a frase do porquê) */}
            {mostraEsqueleto && (
              <div className="flex h-[24px] shrink-0 items-center rounded border border-blue-200 bg-blue-50/60 px-2 text-[10.5px] text-muted-foreground" data-testid="nota-resultado-procurando">
                <b className="mr-1.5 text-primary">Resultado:</b>procurando no sistema…</div>
            )}
            {/* NF-98106 (5): com "criar", o Resultado é UMA frase: o que nasce e o que fica */}
            {modoJa && jaLancada && criarPelaOutra && (
              <div className="flex h-[24px] shrink-0 items-center gap-1.5 overflow-hidden whitespace-nowrap rounded border border-blue-200 bg-blue-50/60 px-2 text-[10px]" data-testid="nota-resultado-criar">
                <b className="shrink-0 text-primary">Resultado:</b>
                <span className="min-w-0 truncate" title={`vai criar 1 lançamento de R$ ${reais(n.totais.notaCent)} (NF ${nfDaNotaFalada}); o da NF ${outrasFaladas.join(', ')} fica como está`}>
                  vai criar 1 lançamento de R$ {reais(n.totais.notaCent)} (NF {nfDaNotaFalada}); o da NF {outrasFaladas.join(', ')} fica como está</span>
              </div>
            )}
            {modoJa && jaLancada && !criarPelaOutra && (
              /* Ajuste 29/10 14:02 (item 5) — o Resultado é UMA LINHA, altura fixa (a aba Itens ganha a altura): frases curtas, o detalhe no title —
                 "Resultado: 1 parcela · R$ 1.680,00 = nota · 1 vinculada · contas pelos itens · não junta (1 parcela) · DRE não muda" */
              <div className="flex h-[24px] shrink-0 items-center gap-1.5 overflow-hidden whitespace-nowrap rounded border border-blue-200 bg-blue-50/60 px-2 text-[10.5px]"
                data-testid="nota-resultado">
                <b className="shrink-0 text-primary">Resultado:</b>
                {/* NOTA-ATUALIZA-PREVISTO-01 — com previsto que a nota atualiza: "1 atualiza · 0 cria · R$ 1.561,42" (números, nada de frase) */}
                {pares.length > 0 ? (<>
                  <span className="shrink-0" data-testid="nota-resultado-atualiza" title="O previsto escolhido (É esta) recebe o valor e a nota: não soma, não duplica.">
                    {pares.length} atualiza</span>
                  <span className="shrink-0 text-muted-foreground">·</span>
                  <span className="shrink-0">{nACriar} cria</span>
                  {alvosEscolhidos.length > pares.length && <><span className="shrink-0 text-muted-foreground">·</span>
                    <span className="shrink-0">{alvosEscolhidos.length - pares.length} vincula</span></>}
                  <span className="shrink-0 text-muted-foreground">·</span>
                  <span data-testid="nota-resultado-soma" className={cn('shrink-0 tabular-nums', somaTrava && 'text-destructive')}
                    title={participacaoPct < 100 ? `${participacaoPct}% da nota de R$ ${reais(n.totais.notaCent)}` : `a nota é R$ ${reais(n.totais.notaCent)}`}>R$ {reais(somaDosLigadosCent)}</span>
                  <span className="shrink-0 text-muted-foreground">·</span>
                  <label className="flex shrink-0 items-center gap-1" data-testid="nota-participacao"
                    title={participacaoSugerida !== null && participacaoEscolhida === null
                      ? `Sugerido pelos últimos pagamentos a este fornecedor (${participacaoSugerida}% da nota). Confira: a nota fica anexada inteira.`
                      : 'A parte da nota que este cliente paga. A nota fica anexada inteira; o resto é de outro.'}>
                    <span>paga</span>
                    <input type="number" min={1} max={100} step={1} value={participacaoPct} data-testid="nota-participacao-pct"
                      onChange={(ev) => { const v = Math.round(Number(ev.target.value)); if (v >= 1 && v <= 100) setParticipacaoEscolhida(v); }}
                      className="h-[16px] w-[38px] rounded border border-border bg-background px-1 text-right text-[10.5px] tabular-nums" />
                    <span>%</span>
                  </label>
                  {parteDeOutroCent > 0 && <><span className="shrink-0 text-muted-foreground">·</span>
                    <span className="shrink-0 text-muted-foreground" data-testid="nota-parte-de-outro"
                      title="Só informativa: não vira lançamento deste cliente, não entra no DRE, no caixa nem no Livro Caixa.">outro paga R$ {reais(parteDeOutroCent)}</span></>}
                </>) : (<>
                <span data-testid="nota-resultado-soma" className={cn('shrink-0', somaTrava && 'text-destructive')}
                  title={Math.abs(somaDosLigadosCent - n.totais.notaCent) <= 1 ? undefined : `a nota é R$ ${reais(n.totais.notaCent)}`}>
                  {alvosEscolhidos.length + nACriar} parcela{alvosEscolhidos.length + nACriar === 1 ? '' : 's'} · R$ {reais(somaDosLigadosCent)} {Math.abs(somaDosLigadosCent - n.totais.notaCent) <= 1 ? '= nota' : somaDosLigadosCent < n.totais.notaCent ? '< nota' : '> nota'}</span>
                <span className="shrink-0 text-muted-foreground">·</span>
                <span className="shrink-0" title={alvosEscolhidos.some((l) => l.conciliado || l.status === 'realizado') ? 'as pagas: valor, data e conta não mudam' : undefined}>
                  {alvosEscolhidos.length} vinculada{alvosEscolhidos.length === 1 ? '' : 's'}</span>
                {nACriar > 0 && <><span className="shrink-0 text-muted-foreground">·</span><span className="shrink-0">{nACriar} criada{nACriar === 1 ? '' : 's'}</span></>}
                </>)}
                {nDeixadas > 0 && <><span className="shrink-0 text-muted-foreground">·</span><span className="shrink-0">{nDeixadas} fica{nDeixadas === 1 ? '' : 'm'}</span></>}
                {contasDosItens && divideNoAplicar && <><span className="shrink-0 text-muted-foreground">·</span>
                  <span className="shrink-0" data-testid="nota-resultado-divisao" title={`dividida em ${new Set(contasDosItens.values()).size} contas pelos itens da nota`}>contas pelos itens</span></>}
                <span className="shrink-0 text-muted-foreground">·</span>
                {soltas ? (
                  <label className="flex shrink-0 cursor-pointer items-center gap-1" data-testid="nota-juntar"
                    title="As parcelas ficam como estão (id, valor, vencimento, pagamento, status); só ganham o elo com a compra.">
                    <Checkbox checked={juntarMarcado} onCheckedChange={(v) => setJuntarMarcado(v === true)} className="h-3 w-3" data-testid="nota-juntar-caixa" />
                    <span>junta as {soltas.n}</span>
                  </label>
                ) : juncao.frase && !(jaLancada?.aVista && nACriar === 0) ? (
                  <span className="shrink-0 text-amber-900" title={noCartao ? juncao.frase.replace(' duplicatas ', noCartao.cartao ? ' parcelas no cartão ' : ' parcelas ') : juncao.frase} data-testid="nota-juntar-frase">
                    ⚠ não junta ({juncao.frase.includes('fica') ? 'uma fica como está' : juncao.frase.includes('já é parcela') || juncao.frase.includes('já são parcelas') ? 'já é parcela' : 'faltam ou sobram'})</span>
                ) : <span className="shrink-0 text-muted-foreground" data-testid="nota-nao-junta">não junta ({alvosEscolhidos.length + nACriar === 1 ? '1 parcela' : 'já é uma compra'})</span>}
                <span className="shrink-0 text-muted-foreground">·</span>
                <span className="min-w-0 shrink text-muted-foreground" title={estadoDaPrevia?.fraseDre ?? undefined} data-testid="nota-resultado-dre">
                  {!estadoDaPrevia?.fraseDre ? 'DRE: conferindo…' : estadoDaPrevia.fraseDre === 'DRE: não muda' ? 'DRE não muda' : estadoDaPrevia.trocaConta ? 'DRE muda (subcentro)' : 'DRE muda (mês)'}</span>
              </div>
            )}
          </div>
          )}
        </div>

        {/* ── RODAPE FIXO ──────────────────────────────────────────────────────────────────────────── */}
        <div className="flex h-[38px] shrink-0 items-center gap-2.5 border-t bg-card px-3 text-[10.5px]" data-testid="nota-rodape">
          {bloqueio ? (
            <span className="flex min-w-0 items-center gap-2 text-destructive" data-testid="nota-bloqueio">
              <span className={cn(avisoDoRodape, '')} title={bloqueio}>⚠ {bloqueio}</span>
              {registrada && <button type="button" className="shrink-0 underline underline-offset-2" onClick={() => onAbrirRegistrada(registrada)} data-testid="nota-abrir-registrada">abrir</button>}
              {/* P146 — a verificacao que falhou se refaz daqui (o Criar so' volta quando ela responder) */}
              {!registrada && !divergencias.length && naoVerificado && (
                <button type="button" className="shrink-0 font-medium underline underline-offset-2" onClick={() => setTentativa((t) => t + 1)}
                  data-testid="nota-tentar-de-novo">Tentar de novo</button>
              )}
            </span>
          ) : erro ? (
            <span className={cn(avisoDoRodape, 'text-destructive')} title={erro} data-testid="nota-erro">⚠ {erro}</span>
          ) : naoAchouOAberto && !jaLancada ? (
            <span className={cn(avisoDoRodape, 'text-destructive')} data-testid="nota-porta2-nao-achado"
              title="Aberta pelo Editar lançamento: a busca (nº, chave, soma) não achou este lançamento; criar daqui duplicaria a compra.">
              ⚠ O lançamento aberto não foi achado por esta nota. Nada será criado daqui.</span>
          ) : recusaDaCompra && !criarPelaOutra ? (
            <span className={cn(avisoDoRodape, 'text-destructive')} data-testid="nota-recusa-compra" title={porQueDaRecusa ?? undefined}>⚠ {recusaDaCompra}</span>
          ) : faltasQueContam.length && !mostraEsqueleto ? (
            <span className={cn(avisoDoRodape, 'text-destructive')} data-testid="nota-falta">⚠ Falta: {faltasQueContam.join(', ')}</span>
          ) : null}
          {!bloqueio && !erro && modoJa && posicaoPendente ? (
            <span className={cn(avisoDoRodape, 'text-amber-900')} data-testid="nota-cartao-falta-posicao">⚠ Diga a posição das parcelas{noCartao?.cartao ? ' no cartão' : ''} (aba Parcelas × sistema).</span>
          ) : !bloqueio && !erro && jaLancada && modoJa && estadoDaPrevia?.impedimento && !recusaDaCompra && !criarPelaOutra ? (
            /* DA-NOTA-JUROS-01 (3) — a recusa da tela e a do banco são a MESMA (a soma): uma frase só no rodapé, nunca as duas espremidas */
            <span className={cn(avisoDoRodape, 'text-destructive')} title={estadoDaPrevia.motivo ?? estadoDaPrevia.impedimento} data-testid="nota-previa-impede">⚠ {estadoDaPrevia.impedimento}</span>
          ) : !bloqueio && !erro && semCompra && remessa ? (
            /* NOTA-PAGTO-PARCELADO-01 P3 — a nota que não é compra: o aviso em DESTAQUE no rodapé (o selo do bloco Nota diz o mesmo); nunca bloqueia */
            <span className={cn(avisoDoRodape, 'font-semibold text-red-700')} title={remessa} data-testid="nota-sem-compra-rodape">⚠ {remessa}</span>
          ) : !bloqueio && !erro && jaLancada && !recusaDaCompra && !faltasQueContam.length ? (
            gruposDaNota.length && etapaAtual === 'sistema' ? (
              /* NOTA-ETAPA1-CANDIDATOS-01 — o rodapé diz QUAL recebe a nota (um grupo por duplicata; o inteiro no title) */
              <span className={cn(avisoDoRodape, 'font-medium text-foreground')} data-testid="nota-escolha-frase"
                title={`${gruposDaNota.map((g) => fraseDaEscolha(g, escolhidoDoGrupo(g), linhasDaTabela, numeroCurtoDaNf(n.numero))).join(' · ')}. Nada é gravado antes de você clicar.`}>
                {gruposDaNota.map((g) => fraseDaEscolha(g, escolhidoDoGrupo(g), linhasDaTabela, numeroCurtoDaNf(n.numero))).join(' · ')}</span>
            ) : <span className="min-w-0 uma-linha-que-rola font-medium text-amber-900" data-testid="nota-ja-lancada-frase">Nada é gravado antes de você clicar.</span>
          ) : !bloqueio && !erro && !telaJa ? (
            /* só na nota NOVA: na já lançada o Resultado diz o que acontece com a nota */
            <span className={cn(avisoDoRodape, 'text-muted-foreground')}>
              {como === 'cartao' && cabeAqui && nomeDoCartao ? fraseDoRodapeDoCartao(lido.origem === 'pdf' ? 'PDF' : 'XML', nParcelas, formatarNF(n.numero), nomeDoCartao)
                : `O ${lido.origem === 'pdf' ? 'PDF' : 'XML'} fica anexado ${cabeAqui ? `às ${nParcelas} parcelas` : 'ao lançamento'} como a NF ${formatarNF(n.numero)}.`}
              {/* D — so' cancelados desta nota: ela NAO esta' lancada; diz, sem contar */}
              {canceladosSo.length > 0 && <span data-testid="nota-so-cancelados">{` ${canceladosSo.length === 1 ? 'Há 1 lançamento cancelado' : `Há ${canceladosSo.length} lançamentos cancelados`} desta nota (não contam).`}</span>}
            </span>
          ) : null}
          <span className="ml-auto" />
          <Button type="button" size="sm" variant="outline" className="h-[24px] shrink-0 px-2.5 text-[10.5px]" disabled={!!ocupado} onClick={onClose}>Cancelar</Button>
          {/* P128a (porta 2) — aberta pelo Editar: o Novo lançamento criaria outro (o lugar fica reservado: nada se desloca) */}
          {/* NOTA NÃO FINANCEIRA — no LUGAR do "No Novo lançamento" (a mesma largura: nada se desloca), "É uma compra mesmo?" (pede o motivo) */}
          {naoGera && !mostraEsqueleto ? (
            <Button type="button" size="sm" variant="outline" className={cn('h-[24px] w-[140px] shrink-0 px-2 text-[10.5px]', partindoDe && 'invisible')}
              disabled={!!ocupado || !!bloqueio || verificando || !!partindoDe} onClick={() => setPedindoCompra('')}
              title="A nota diz que não é compra; se for, diga por quê e lance assim mesmo." data-testid="nota-compra-mesmo">
              É uma compra mesmo?
            </Button>
          ) : (
          <Button type="button" size="sm" variant="outline" className={cn('h-[24px] w-[140px] shrink-0 px-2.5 text-[10.5px]', partindoDe && 'invisible')}
            disabled={!!ocupado || !!bloqueio || verificando || !!partindoDe} onClick={abrirNoLancamento}
            title="Abre o Novo lançamento com tudo o que foi lido e escolhido aqui (nada se perde)." data-testid="nota-abrir-no-lancamento">
            No Novo lançamento
          </Button>
          )}
          {/* o botao principal tem a MESMA largura nos dois estados (nada se desloca); "Criar mesmo assim" mora no bloco */}
          {/* P128a — o botão principal faz o CAMINHO escolhido no bloco (a MESMA largura em todos: nada se desloca) */}
          {/* P163-2 — "Criar um lançamento novo (duplica)" mora no ⋯ (pede o motivo, como sempre); a ação normal é completar. No "duplica" o ⋯
              fica (o lugar não some: nada se desloca) e leva de volta a completar */}
          {jaLancada && !bloqueio && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button type="button" size="sm" variant="outline" className="h-[24px] w-[28px] shrink-0 px-0 text-[12px]" disabled={!!ocupado} title="Mais"
                  data-testid="nota-mais">⋯</Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {modoJa ? (
                  <DropdownMenuItem className="text-destructive" onSelect={() => escolherCaminho('criar')} data-testid="nota-mais-criar-novo">
                    Criar um lançamento novo (duplica)…
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem onSelect={() => escolherCaminho('completar')} data-testid="nota-mais-voltar-completar">
                    Voltar a completar com a nota
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {naoFinanceiraNova ? (<>
            {/* NOTA NÃO FINANCEIRA (nota nova) — "Registrar bem de terceiro" (só demonstração/comodato/conserto; o lugar fica: nada se desloca) e o
                principal "Guardar a nota" (a mesma largura do Aplicar) */}
            <Button type="button" size="sm" variant="outline" className={cn('h-[24px] w-[170px] shrink-0 px-2 text-[10.5px]', !ehBemDeTerceiro(classe) && 'invisible')}
              disabled={!!ocupado || !ehBemDeTerceiro(classe)} onClick={() => setBemAberto(true)} data-testid="nota-registrar-bem">Registrar bem de terceiro</Button>
            <Button type="button" size="sm" className="h-[24px] w-[260px] shrink-0 px-2.5 text-[10.5px]" disabled={!!ocupado || !!bloqueio}
              onClick={() => { void guardarANota(); }} data-testid="nota-guardar">
              {ocupado === 'guardar' ? 'Guardando…' : 'Guardar a nota (não gera lançamento)'}</Button>
          </>) : mostraEsqueleto ? (
            <><span className="w-[76px] shrink-0" aria-hidden />
            <Button type="button" size="sm" className="h-[24px] w-[260px] shrink-0 px-2.5 text-[10.5px]" disabled data-testid="nota-completar-revisar">Procurando no sistema…</Button></>
          ) : modoJa ? (<>
            {/* DA-NOTA-ETAPAS-01 — Voltar (o lugar fica na etapa 1: nada se desloca) e, nas etapas 1–3, "Próximo ›" no LUGAR do Aplicar (a mesma
                largura); o Aplicar só na etapa 4 Confirmar */}
            <Button type="button" size="sm" variant="outline" className={cn('h-[24px] w-[76px] shrink-0 px-2.5 text-[10.5px]', iEtapa === 0 && 'invisible')}
              disabled={!!ocupado || iEtapa === 0} onClick={() => irParaAba(ETAPAS[Math.max(0, iEtapa - 1)])} data-testid="nota-voltar">‹ Voltar</Button>
            {iEtapa < ETAPAS.length - 1 ? (
              <Button type="button" size="sm" className="h-[24px] w-[260px] shrink-0 px-2.5 text-[10.5px]" disabled={!!ocupado}
                onClick={() => irParaAba(ETAPAS[iEtapa + 1])} data-testid="nota-proximo">Próximo ›</Button>
            ) : (<>
            {/* P128b/P163-2 — o principal leva à aba 3 (a prévia campo a campo, que grava); nela o lugar fica reservado (nada se desloca) */}
            {/* mock da nota já lançada (29/10): o principal diz o que vai acontecer ("Aplicar: vincular 1 e criar 1") e leva à conferência campo a
                campo ("Como vai ficar"), onde se grava */}
            {/* Gabriel 29/10 10:38 — UM botão, que diz o que faz, e grava de qualquer aba (pela prévia "Como vai ficar", montada sempre) */}
            {naoGera ? (
              /* NOTA NÃO FINANCEIRA já no sistema — no lugar do Aplicar (a mesma largura), "Guardar a nota"; o Aplicar volta com "É uma compra mesmo?" */
              <Button type="button" size="sm" className="h-[24px] w-[260px] shrink-0 px-2.5 text-[10.5px]" disabled={!!ocupado}
                onClick={() => { void guardarANota(); }} data-testid="nota-guardar">
                {ocupado === 'guardar' ? 'Guardando…' : 'Guardar a nota (não gera lançamento)'}</Button>
            ) : criarPelaOutra ? (
              /* NOTA-ENTREGA-FUTURA-01 (3) — "não é esta compra": o Novo lançamento padrão, já preenchido com a nota (a mesma largura: nada se desloca) */
              <Button type="button" size="sm" className="h-[24px] w-[260px] shrink-0 px-2.5 text-[10.5px]" disabled={!!ocupado}
                onClick={() => onAbrirNoLancamento(prefillDaNotaLida())} data-testid="nota-criar-pela-outra">Aplicar: abrir o lançamento novo</Button>
            ) : (
            <Button type="button" size="sm" className="h-[24px] w-[260px] shrink-0 px-2.5 text-[10.5px]" data-testid="nota-completar-revisar"
              disabled={!!ocupado || !!recusaDaCompra || !estadoDaPrevia?.pode || alvosEscolhidos.length + nACriar === 0 || faltasQueContam.length > 0 || posicaoPendente}
              title={rotuloDoAplicar({ vincular: alvosEscolhidos.length - substituidosEscolhidos.length, substituir: substituidosEscolhidos.length, excluir: excluidosEscolhidos.length, criar: nACriar })}
              onClick={() => estadoDaPrevia?.gravar()}>
              {ocupado === 'atualizar' || estadoDaPrevia?.gravando ? 'Gravando…' : alvosEscolhidos.length + nACriar === 0 ? 'Nada a aplicar'
                : rotuloDoAplicar({ vincular: alvosEscolhidos.length - substituidosEscolhidos.length, substituir: substituidosEscolhidos.length, excluir: excluidosEscolhidos.length, criar: nACriar })}
            </Button>
            )}
            </>)}
          </>
          ) : jaLancada && !bloqueio && caminho === 'criar' ? (
            <Button type="button" size="sm" variant="destructive" className="h-[24px] w-[180px] shrink-0 px-2.5 text-[10.5px]" data-testid="nota-criar-duplicando"
              disabled={verificando} onClick={() => setMesmoAssim('')} title="É outra compra: abre o Novo lançamento com a nota (pede o motivo); só o Salvar dele grava.">
              Novo lançamento (duplica)
            </Button>
          ) : (
            /* NOTA-NOVA-MODAL-REAL — daqui nada se cria: a nota nova passa ao Novo lançamento; bloqueada, só o motivo à esquerda (o lugar do
               botão fica reservado: nada se desloca) */
            <span className="w-[180px] shrink-0" aria-hidden data-testid="nota-sem-criar" />
          )}
        </div>
      </DialogContent>

      {telaJa && lido.origem === 'pdf' && (
        <VisualizadorDeDocumento open={vendoNota} onFechar={() => setVendoNota(false)} bytes={bytes} nome={arquivo.name} onNovaAba={abrirEmNovaAba} />
      )}


      {/* P96a — "Usar a nota lida": a troca da NF digitada só com confirmação; o digitado fica na Auditoria */}
      <AlertDialog open={confirmarNotaLida} onOpenChange={(o) => { if (!o && ocupado !== 'nota-lida') setConfirmarNotaLida(false); }}>
        <AlertDialogContent data-testid="nota-lida-confirmar">
          <AlertDialogHeader>
            <AlertDialogTitle>Usar a nota lida na NF da {nfDigitada?.rotulo ?? ''}?</AlertDialogTitle>
            <AlertDialogDescription data-testid="nota-lida-texto">
              {nfDigitada ? `Valor R$\u00a0${reais(nfDigitada.valorCent ?? 0)} → R$\u00a0${reais(notaLida.totalCent)}; emissão ${dataInteira(nfDigitada.emissao)} → ${dataInteira(notaLida.emissao)}. O que foi digitado fica na Auditoria do documento. Nenhum lançamento muda.` : ''}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={ocupado === 'nota-lida'}>Voltar</AlertDialogCancel>
            <AlertDialogAction data-testid="nota-lida-gravar" disabled={!!ocupado} onClick={(e) => { e.preventDefault(); void trocarPelaNotaLida(); }}>
              {ocupado === 'nota-lida' ? 'Trocando…' : 'Usar a nota lida'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {comparar && favorecidoId && (
        <CompararCadastroDialog hoje={comparar} proposta={propostaDaNota} rotuloOrigem={receita ? 'Da nota (Receita)' : 'Da nota'}
          emitente={{ documento: n.emitente.documento, nomes: [n.emitente.nome, n.emitente.fantasia, receitaNome] }} uso={uso}
          onConfirmar={gravarComparacao} onClose={() => setComparar(null)}
          onEscolherOutro={() => { setComparar(null); setFavorecidoId(null); setNovoPorEscolha(false); }}
          onCadastrarNovo={() => { setComparar(null); setFavorecidoId(null); setNovoPorEscolha(true); }} />
      )}

      {/* NOTA-FAZENDA-PELA-IE-01 — gravar a IE do destinatario na fazenda escolhida (campo · hoje · da nota, trilha, desfazer) */}
      {gravarIeAberto && fazendaId && n.destinatario.ie && (
        <GravarIeDaFazendaDialog clienteId={clienteId} fazenda={{ id: fazendaId, nome: nomeDaFazenda }} ie={n.destinatario.ie} referencia={p.rotuloNota}
          onClose={() => setGravarIeAberto(false)}
          onGravada={(trilha) => {
            setIesDasFazendas((m) => ({ ...(m ?? {}), [fazendaId]: ieDaNota }));
            toast.success(`IE gravada em ${nomeDaFazenda}`, trilha ? {
              action: { label: 'Desfazer', onClick: () => { void desfazerIeDaFazenda(trilha, clienteId).then((e) => (e ? toast.error(e) : toast.success('Desfeito'))); } },
            } : undefined);
          }} />
      )}

      {vendoOutros && (
        <OutrosLancamentosDaNota clienteId={clienteId} emitenteDocumento={n.emitente.documento} emitenteNome={caixaDeTitulo(n.emitente.nome)} notaCent={n.totais.notaCent}
          periodo={periodoPadrao(n.emissao, p.duplicatas[p.duplicatas.length - 1]?.vencimento ?? null)} jaNaLista={jaLancada?.alvos ?? []}
          onJuntar={(novos) => { setEscolhidos((e) => [...e, ...novos.filter((x) => !e.some((y) => y.id === x.id))]); setVendoOutros(false); }}
          onFechar={() => setVendoOutros(false)} />
      )}

      {/* NOTA NÃO FINANCEIRA — "É uma compra mesmo?": o motivo é obrigatório */}
      <AlertDialog open={pedindoCompra !== null} onOpenChange={(o) => { if (!o) setPedindoCompra(null); }}>
        <AlertDialogContent data-testid="nota-compra-mesmo-dialogo">
          <AlertDialogHeader>
            <AlertDialogTitle>É uma compra mesmo?</AlertDialogTitle>
            <AlertDialogDescription>
              {naoFinanceira ? `A nota é de ${ROTULO_DO_MOTIVO[naoFinanceira]} (${DICA_DO_MOTIVO[naoFinanceira]}) ` : ''}
              {naoFinanceiraNova ? 'Diga por quê: o Novo lançamento abre com a nota e o motivo na observação; só o Salvar dele grava.'
                : 'Diga por quê: o Aplicar volta e o motivo fica nas checagens do Confirmar.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Textarea value={pedindoCompra ?? ''} onChange={(ev) => setPedindoCompra(ev.target.value)} placeholder="Motivo (obrigatório)" className="min-h-[60px] text-[11px]" data-testid="nota-compra-mesmo-motivo" />
          <AlertDialogFooter>
            <AlertDialogCancel>Voltar</AlertDialogCancel>
            <AlertDialogAction disabled={!(pedindoCompra ?? '').trim()} data-testid="nota-compra-mesmo-confirmar"
              onClick={(ev) => { ev.preventDefault(); confirmarCompraMesmo(); }}>
              {naoFinanceiraNova ? 'Abrir no Novo lançamento' : 'Aplicar como compra'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* NOTA NÃO FINANCEIRA — "Registrar bem de terceiro": o MESMO modal da lista da Receita (prévia pela chave; só grava no Registrar) */}
      {bemAberto && (
        <RegistrarBemDeTerceiro n={{ chave: soDigitos(n.chave), numero: formatarNF(n.numero), emitenteNaTabela: caixaDeTitulo(n.emitente.nome) }}
          registrar={(chave, previsao, obs, simular) => registrarBemDeTerceiro(clienteId, chave, previsao, obs, simular)}
          aoFechar={(frase) => { setBemAberto(false); if (frase) toast.success(frase); }} />
      )}

      {/* NOTA-JA-LANCADA-01 — "Criar mesmo assim": e' outra compra; o motivo fica na observacao do que nasce */}
      <AlertDialog open={mesmoAssim !== null} onOpenChange={(o) => { if (!o) setMesmoAssim(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Criar mesmo assim?</AlertDialogTitle>
            <AlertDialogDescription>
              {jaLancada ? `${jaLancada.alvos.length} lançamento${jaLancada.alvos.length === 1 ? '' : 's'} do cliente parece${jaLancada.alvos.length === 1 ? '' : 'm'} ser esta nota. ` : ''}
              Se é outra compra, diga por quê: o Novo lançamento abre com a nota e o motivo na observação; só o Salvar dele grava.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Textarea value={mesmoAssim ?? ''} onChange={(ev) => setMesmoAssim(ev.target.value)} placeholder="Motivo (obrigatório)" className="min-h-[60px] text-[11px]" data-testid="nota-mesmo-assim-motivo" />
          <AlertDialogFooter>
            <AlertDialogCancel>Voltar</AlertDialogCancel>
            <AlertDialogAction disabled={!(mesmoAssim ?? '').trim()} data-testid="nota-mesmo-assim-confirmar"
              onClick={(ev) => {
                ev.preventDefault();
                const m = (mesmoAssim ?? '').trim();
                if (!m) return;
                /* NOTA-NOVA-MODAL-REAL — o "duplica" também nasce no Novo lançamento (nada gravado daqui); o motivo vai na observação */
                setMesmoAssim(null);
                onAbrirNoLancamento(prefillDaNotaLida(`Criado mesmo com a nota parecendo já lançada: ${m}`));
              }}>
              Abrir no Novo lançamento
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}
