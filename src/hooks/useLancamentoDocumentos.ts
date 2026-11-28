/**
 * Os documentos de UM lançamento financeiro — anexo, espécie, valor e o confronto.
 *
 * ⚠ O CONFRONTO NÃO É SOMADO AQUI. `fin_documento_confronto` devolve `valor_lancamento`,
 * `valor_documentado`, `diferenca` e `confere` prontos, e as três RPCs de escrita já o
 * devolvem no envelope. Somar os documentos no front seria a segunda resposta para
 * "quanto está documentado" — e a primeira vez que discordasse do banco, ninguém saberia
 * qual vale. Por isso o hook nunca calcula: ele lê.
 *
 * ⚠ ESTE NÃO É `useOperacaoDocumentos`. O documento da OC tem componentes (acréscimo,
 * desconto comercial, retenção) e lotes; o do lançamento é uma linha só, com um valor. Os
 * dois vocabulários de espécie também diferem — aqui é `nf|boleto|recibo|comprovante|outro`,
 * o da RPC. Nada aqui deve ser "unificado" com aquele sem que os dois modelos se
 * encontrem primeiro no banco.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { notificarLancamentosMudaram } from '@/hooks/useFinanceiroV2';
import type { Json, Database } from '@/integrations/supabase/types';
import { extensaoDoArquivo } from '@/lib/oc/caminhoDocumento';
import { MOTIVOS_NAO_FINANCEIROS, type MotivoNaoFinanceira } from '@/lib/fiscal/classeDaNota';
import { aceitarArquivo, fraseDeFormatoNaoAceito, type RegraDeAceite, type TipoDeArquivo } from '@/lib/arquivo/aceitarArquivo';

/* ⚠ O TIPO VEM DO BANCO, não de um `as`. A tabela entrou no `types.ts` em `eb478369`;
   antes disto o único caminho seria um cast, e ele deixaria de acusar no dia em que uma
   coluna mudasse de nome.
   ⚠ A LISTA AGORA VEM DA VIEW — DOC-UMA-FONTE-01. `vw_lancamento_documentos` une os
   documentos próprios do lançamento aos da OC que o gerou (por `zoo_operacao_partes`), no
   mesmo formato. Toda coluna dela é nullable, porque é o que o Postgres declara para um
   UNION — por isso o mapeamento continua perguntando antes de ler. */
type DocRow = Database['public']['Views']['vw_lancamento_documentos']['Row'];

/* FIN-PRONTO-PAGAR-02: 'guia' (DARF, GPS, FGTS, ICMS…) — o CHECK e o gravador do anexo a aceitam desde o lote 119010 */
export type EspecieLancDoc = 'nf' | 'boleto' | 'recibo' | 'guia' | 'comprovante' | 'outro';

/** Os rótulos são do produto; os valores, do CHECK da RPC. Mudar um sem o outro recusa. */
export const ESPECIES_LANC_DOC: { value: EspecieLancDoc; label: string }[] = [
  { value: 'nf', label: 'Nota fiscal' },
  { value: 'boleto', label: 'Boleto' },
  { value: 'recibo', label: 'Recibo' },
  { value: 'guia', label: 'Guia' },
  { value: 'comprovante', label: 'Comprovante' },
  { value: 'outro', label: 'Outro' },
];

/** De onde o documento vem — e, com ele, qual writer o governa. FOLHA-DOC-VIEW-01: `'folha'` = a página do recibo/holerite do contador
 *  (`folha_documentos`, bucket `folha-documentos`); na aba do lançamento ela SÓ se lê e abre — quem a registra e cancela é a Folha. */
export type OrigemLancDoc = 'lancamento' | 'operacao' | 'folha';

export interface LancDocumento {
  id: string;
  /**
   * ⚠ A ORIGEM DECIDE O WRITER, não a aparência. `'operacao'` significa que o documento é
   * da OC: quem o edita, cancela e guarda o arquivo é a família `oc_documento_*`, no bucket
   * `oc-documentos`. Tratar os dois iguais criaria duas cópias do mesmo papel.
   */
  origem: OrigemLancDoc;
  /** A operação dona, quando `origem === 'operacao'`. É o endereço do drill para a OC. */
  operacaoId: string | null;
  especie: EspecieLancDoc;
  /**
   * A espécie CRUA do documento da OC (`nf_principal`, `nf_complementar`, `recibo`, `outro`; no abate também `npr`, `acerto`,
   * `romaneio` — OC-DOC-ESPECIE-ABATE-01) —
   * OC-DOC-ESPECIE-01. `especie` acima é a tradução para o vocabulário do lançamento, e perde a
   * diferença entre NF principal e complementar; o rótulo lê daqui. `null` no documento próprio.
   */
  especieOC: string | null;
  nome: string;
  numero: string | null;
  serie: string | null;
  chaveAcesso: string | null;
  dataEmissao: string | null;
  valorDocumento: number | null;
  url: string | null;
  tipo: string | null;
  tamanhoBytes: number | null;
  observacao: string | null;
  emitenteId: string | null;
  emitenteNome: string | null;
  emitenteDocumento: string | null;
  cancelado: boolean;
  canceladoMotivo: string | null;
  versao: number;
  /**
   * Em quantos lançamentos este documento está — FIN-NFE-PARCELAS-01 PR 2b (`ligado_a_qtd` da view,
   * PR 2a). 1 = só deste lançamento; >1 = a NF da compra ligada às parcelas; null = documento da OC.
   */
  ligadoAQtd: number | null;
}

/**
 * `ligado_a_qtd` sem cast: a coluna entrou na view no PR 2a e o `types.ts` ainda não a conhece, então
 * a leitura pergunta antes (`in` + `typeof`). Ausente vira null — a tela trata como documento de hoje.
 */
function ligadoAQtdDe(r: object): number | null {
  return 'ligado_a_qtd' in r && typeof r.ligado_a_qtd === 'number' ? r.ligado_a_qtd : null;
}

/** lote 30: [{documento_id, motivo}] → os pares (o motivo fora da lista conhecida é descartado) */
function daNaoFinanceira(x: unknown): [string, MotivoNaoFinanceira][] {
  if (!x || typeof x !== 'object') return [];
  const id = Reflect.get(x, 'documento_id');
  const motivo = Reflect.get(x, 'motivo');
  const m = MOTIVOS_NAO_FINANCEIROS.find((k) => k === motivo);
  return typeof id === 'string' && m ? [[id, m]] : [];
}

/** O que o banco responde sobre "o que está documentado bate com o lançamento?". */
export interface Confronto {
  valorLancamento: number;
  valorDocumentado: number;
  docsAtivos: number;
  docsComValor: number;
  diferenca: number;
  confere: boolean;
  /**
   * A COMPRA — FIN-NFE-PARCELAS-01 PR 2b. Presente só quando o lançamento tem documento compartilhado
   * (a NF ligada às parcelas): `diferenca` e `confere` já vêm do banco contra a soma das parcelas
   * ATIVAS do grupo. Ausente = o confronto de sempre.
   */
  grupo?: { valorDocumento: number; somaLancamentos: number; qtd: number };
  /**
   * FIN-DOC-SOMA-01 (Gabriel 19/10/2026) — o banco separa o que SOMA do que CONFERE. Nulo = nenhum documento fiscal com valor.
   * Nota fiscal e Recibo (na OC, o que soma no valor dela) somam, contra a BASE que o banco escolheu: 'lancamento', 'contrato'
   * (a nota inteira numa parcela, contra as parcelas do contrato) ou 'grupo' (a nota ligada às parcelas). A nota repetida conta uma vez.
   */
  fiscal: ConfrontoFiscal | null;
  /** Boleto e Comprovante: não somam; cada um conferido contra o valor do lançamento. */
  pagamentos: ConfrontoPagamento[];
  /** "Outro" (e, na OC, o que não soma): não soma e não confere — só contado. */
  informativos: number;
  /** A nota registrada mais de uma vez (mesmo número + CNPJ, ou a mesma chave): a faixa avisa; nunca se cancela sozinha. */
  repetidas: NotaRepetida[];
  /** ENTREGA-FUTURA-LIGAR-01 (lote 30) — a NF que NÃO gera pagamento (a classe pelo CFOP): o documento → o motivo (o selo). Não soma. */
  naoFinanceiras?: ReadonlyMap<string, MotivoNaoFinanceira>;
}

export interface ConfrontoFiscal {
  total: number;
  qtd: number;
  /** quantos dos `qtd` são recibos (o rótulo da faixa: nota, recibo ou os dois) */
  recibos: number;
  base: 'lancamento' | 'contrato' | 'grupo';
  baseValor: number;
  baseQtd: number;
  diferenca: number;
  situacao: 'fecha' | 'falta' | 'passa';
}
export interface ConfrontoPagamento { documentoId: string; especie: string; numero: string | null; valor: number; diferenca: number; confere: boolean }
/** FIN-DOC-SOMA-02a — 'duplicada' = duas linhas do mesmo caminho (cancele uma); 'oc_e_lancamento' = a MESMA nota uma vez na OC e
 *  uma no lançamento (não se manda cancelar: cancelar pelo lançamento a linha da OC cancela na OC). */
export interface NotaRepetida { numero: string; vezes: number; tipo: 'duplicada' | 'oc_e_lancamento' }

export interface LancDocPayload {
  /**
   * ⚠ OPCIONAL NA EDIÇÃO, e é de propósito — OC-DOC-ESPECIE-01. Quem não fala da espécie a
   * PRESERVA: o documento da OC tem a espécie só leitura na aba do lançamento, e mandar uma
   * tradução por cima rebaixaria uma NF complementar a principal. No registro ela é exigida.
   */
  especie?: EspecieLancDoc;
  nome?: string;
  numero?: string | null;
  serie?: string | null;
  chaveAcesso?: string | null;
  dataEmissao?: string | null;
  valorDocumento?: number | null;
  observacao?: string | null;
  emitenteId?: string | null;
  emitenteNome?: string | null;
  emitenteDocumento?: string | null;
  url?: string | null;
  tipo?: string | null;
  /** P167 — o tipo do ARQUIVO que vai subir (só no registro): o banco recusa a mesma NF com o mesmo tipo já ativa nesta compra (o par PDF + XML segue) */
  tipoArquivo?: string | null;
  tamanhoBytes?: number | null;
}

export interface LancamentoDocumentosApi {
  documentos: LancDocumento[];
  confronto: Confronto | null;
  loading: boolean;
  saving: boolean;
  /**
   * A operação que gerou este lançamento, quando existe parte viva — DOC-UMA-FONTE-01.
   *
   * ⚠ É O QUE DECIDE ONDE O PRÓXIMO DOCUMENTO NASCE. Com operação, "Adicionar" grava na
   * OC (`oc_documento_registrar`, bucket `oc-documentos`); sem ela, no próprio lançamento.
   * Nunca as duas: uma NF em duas tabelas são dois papéis que divergem no primeiro
   * cancelamento.
   */
  operacaoId: string | null;
  /** 'compra' | 'venda' | 'abate' — o parâmetro certo para reabrir a OC. */
  operacaoTipo: string | null;
  /** Devolve ONDE o documento nasceu — é o endereço que o `anexar` usa, sem perguntar à lista. */
  registrar: (p: LancDocPayload) => Promise<DocumentoCriado | null>;
  editar: (documentoId: string, versaoEsperada: number, p: LancDocPayload) => Promise<boolean>;
  cancelar: (documentoId: string, motivo: string) => Promise<boolean>;
  anexar: (documentoId: string, versaoEsperada: number, file: File, destino: DestinoDocumento) => Promise<boolean>;
  urlAssinada: (caminho: string, origem?: OrigemLancDoc) => Promise<string | null>;
  recarregar: () => Promise<void>;
}

/**
 * O ENDEREÇO DE UM DOCUMENTO — OC-DOC-ESPECIE-01. Quem chama o `anexar` diz de onde o documento é:
 * o `registrar` acabou de criá-lo (e sabe onde), ou o formulário está editando um que já existe.
 * ⚠ NUNCA DA LISTA EM MEMÓRIA: o `anexar` roda no MESMO clique do `registrar`, com a lista do render
 * anterior — o documento recém-criado ainda não está nela. Era isso que mandava `especie: 'outro'`
 * por cima da escolha do operador (13 documentos, 05/09 a 25/09/2026) e subia o arquivo da OC no
 * bucket do lançamento.
 */
export interface DestinoDocumento { origem: OrigemLancDoc; operacaoId: string | null }
export interface DocumentoCriado extends DestinoDocumento { id: string }

const BUCKET = 'fin-documentos';
export const BUCKET_LANCAMENTO_DOCUMENTOS = BUCKET;

/**
 * O caminho do arquivo de um documento do LANCAMENTO no bucket — UM LUGAR SO' (FIN-NFE-PARCELAS-01).
 * ⚠ E' O MESMO TEMPLATE que o `anexar` sempre usou, so' que com nome: a cadeia dos documentos
 * pendentes grava depois do salvar e tem de cair exatamente onde a aba procura. O `Date.now()`
 * fica: o mesmo documento pode receber arquivo novo, e com `upsert: false` a chave repetida recusa.
 */
export function caminhoDocumentoLancamento(
  clienteId: string, lancamentoId: string, documentoId: string, ext: string,
): string {
  return `${clienteId}/${lancamentoId}/${documentoId}-${Date.now()}.${ext}`;
}
const BUCKET_OC = 'oc-documentos';
/** FOLHA-DOC-VIEW-01 — a página da folha mora no bucket da Folha (a policy de leitura é a da Folha: `folha_ok`). */
const BUCKET_FOLHA = 'folha-documentos';

/**
 * Espécie do lançamento → espécie da OC.
 *
 * ⚠ OS DOIS VOCABULÁRIOS NÃO SE CORRESPONDEM UM A UM, e o CHECK da RPC da OC só aceita
 * `nf_principal | nf_complementar | recibo | outro`. Boleto e comprovante não existem lá:
 * viram `outro`, e a espécie escolhida some. Por isso o formulário avisa, em vez de
 * deixar o operador descobrir depois abrindo a OC.
 * ⚠ `nf_complementar` NUNCA é escolhida daqui: ela exige `documento_origem_id`, que é uma
 * decisão sobre qual NF ela complementa — pergunta que só a aba da OC sabe fazer.
 */
export function especieParaOC(e: EspecieLancDoc | undefined): string {
  return e === 'nf' ? 'nf_principal' : e === 'recibo' ? 'recibo' : 'outro';
}
/** 10 MB — o limite é do produto; o bucket tem o seu, e a recusa aqui é a que explica. */
export const TAMANHO_MAXIMO = 10 * 1024 * 1024;
/* FIN-NFE-XML-01d — o XML da NF-e entra (os buckets o aceitam desde o 01b1). */
export const TIPOS_ACEITOS = ['application/pdf', 'image/jpeg', 'image/png', 'application/xml', 'text/xml'];
/**
 * A REGRA DE ACEITE do arquivo de um documento do Financeiro (lançamento, boleto da parcela, extrato do saldo) —
 * UI-ARRASTAR-ARQUIVO-01a. Quem julga é `aceitarArquivo` (o dono); aqui moram os tipos, o limite e a frase que os testes e a
 * tela prendem. ⚠ O `.xml` sem MIME (alguns navegadores não o informam) passou a ser aceito: o dono devolve o arquivo com o
 * tipo preenchido, e é ESSE que sobe.
 */
const TIPOS_DO_DOCUMENTO: readonly TipoDeArquivo[] = ['pdf', 'jpg', 'png', 'xml'];
const TIPOS_DO_BOLETO: readonly TipoDeArquivo[] = ['pdf', 'jpg', 'png'];
/** "Formato não aceito. Envie PDF, JPG, PNG ou XML." — montada dos tipos da regra, nunca escrita à mão. */
export const FRASE_FORMATO_NAO_ACEITO = fraseDeFormatoNaoAceito(TIPOS_DO_DOCUMENTO);
export const REGRA_ARQUIVO_DO_DOCUMENTO: RegraDeAceite = {
  tipos: TIPOS_DO_DOCUMENTO,
  tamanhoMaxBytes: TAMANHO_MAXIMO,
  frases: { tipo: FRASE_FORMATO_NAO_ACEITO },
};
/** O BOLETO é PDF, JPG ou PNG — sem XML (a tela mostra o que grava: Gabriel, 05/10). */
export const REGRA_ARQUIVO_DO_BOLETO: RegraDeAceite = {
  tipos: TIPOS_DO_BOLETO,
  tamanhoMaxBytes: TAMANHO_MAXIMO,
  frases: { tipo: fraseDeFormatoNaoAceito(TIPOS_DO_BOLETO) },
};

/** Só as chaves presentes sobem: `editar` altera o que recebe e preserva o resto.
 *  Exportada para a cadeia dos documentos pendentes (FIN-NFE-PARCELAS-01), que registra com o MESMO payload. */
export function paraJson(p: LancDocPayload): Record<string, Json> {
  const j: Record<string, Json> = {};
  const por = (chave: string, v: string | number | null | undefined) => {
    /* `undefined` NÃO sobe: é assim que `editar` altera só o que recebeu. `null` sobe, e
       significa apagar — as duas ausências dizem coisas diferentes. */
    if (v !== undefined) j[chave] = v;
  };
  /* OC-DOC-ESPECIE-01: a espécie segue a mesma regra — ausente, preservada. */
  por('especie', p.especie);
  por('nome', p.nome);
  por('numero', p.numero);
  por('serie', p.serie);
  por('chave_acesso', p.chaveAcesso);
  por('data_emissao', p.dataEmissao);
  por('valor_documento', p.valorDocumento);
  por('observacao', p.observacao);
  por('emitente_id', p.emitenteId);
  por('emitente_nome', p.emitenteNome);
  por('emitente_documento', p.emitenteDocumento);
  por('url', p.url);
  por('tipo', p.tipo);
  por('tamanho_bytes', p.tamanhoBytes);
  por('tipo_arquivo', p.tipoArquivo);
  return j;
}

/**
 * Texto do banco → espécie do vocabulário, sem cast.
 *
 * ⚠ EXPORTADA porque a TELA precisa dela: o `Select` devolve `string`, e converter com
 * `as` ali aceitaria calado um valor que a RPC recusaria. Fora do vocabulário vira
 * `'outro'`, que é a espécie que o próprio banco usa como padrão.
 */
export const especieValida = (e: unknown): EspecieLancDoc =>
  e === 'nf' || e === 'boleto' || e === 'recibo' || e === 'guia' || e === 'comprovante' ? e : 'outro';

/**
 * Espécie da OC → vocabulário do lançamento, NA LEITURA — OC-DOC-ESPECIE-01. A view entrega a
 * espécie da OC crua, e `especieValida` sozinha transformava `nf_principal` em "outro": a NF da OC
 * aparecia como "Outro" na aba do lançamento.
 */
export const especieDaOCNoLancamento = (e: unknown): EspecieLancDoc =>
  e === 'nf_principal' || e === 'nf_complementar' ? 'nf'
    /* OC-DOC-ESPECIE-ABATE-01 — NPR, acerto e romaneio nao tem par no vocabulario do lancamento: viram 'outro', e o ROTULO
       (pela `especieOC`) diz o que sao. */
    : e === 'npr' || e === 'acerto' || e === 'romaneio' ? 'outro'
    : especieValida(e);

const ROTULO_ESPECIE_OC: Record<string, string> = {
  nf_principal: 'NF', nf_complementar: 'NF complementar', recibo: 'Recibo', outro: 'Outro',
  npr: 'NPR', acerto: 'Acerto', romaneio: 'Romaneio',
  nf_produtor: 'NF produtor', gta: 'GTA', guia: 'Guia', declaracao: 'Declaração',
};
/** O rótulo curto da espécie de um documento, das DUAS origens (a da OC distingue a complementar). */
export function rotuloEspecieDoc(d: Pick<LancDocumento, 'origem' | 'especie' | 'especieOC'>): string {
  if (d.origem === 'folha') return 'Holerite';
  if (d.origem === 'operacao' && d.especieOC) return ROTULO_ESPECIE_OC[d.especieOC] ?? 'Outro';
  if (d.especie === 'nf') return 'NF';
  return ESPECIES_LANC_DOC.find(x => x.value === d.especie)?.label ?? 'Outro';
}

/** Texto do banco → origem do vocabulário, sem cast. Desconhecido vira `'lancamento'`,
 *  que é o caminho conservador: o writer do próprio lançamento recusa o que não é dele. */
const origemValida = (o: unknown): OrigemLancDoc => (o === 'operacao' ? 'operacao' : o === 'folha' ? 'folha' : 'lancamento');

/** A linha da `vw_lancamento_documentos` → o documento que as telas leem (a aba Documentos e o clipe da lista, DOC-ANEXO-E-IMPORT-01 F2). */
export function daLinha(r: DocRow): LancDocumento {
  const n = (v: unknown) => (v == null ? null : Number(v));
  const s = (v: unknown) => (v == null ? null : String(v));
  return {
    id: String(r.documento_id),
    origem: origemValida(r.origem),
    operacaoId: s(r.operacao_id),
    especie: origemValida(r.origem) === 'operacao' ? especieDaOCNoLancamento(r.especie) : especieValida(r.especie),
    especieOC: origemValida(r.origem) === 'operacao' ? s(r.especie) : null,
    nome: String(r.nome ?? ''),
    numero: s(r.numero), serie: s(r.serie), chaveAcesso: s(r.chave_acesso),
    dataEmissao: s(r.data_emissao), valorDocumento: n(r.valor_documento),
    url: s(r.url), tipo: s(r.tipo), tamanhoBytes: n(r.tamanho_bytes),
    observacao: s(r.observacao),
    emitenteId: s(r.emitente_id), emitenteNome: s(r.emitente_nome),
    emitenteDocumento: s(r.emitente_documento),
    cancelado: r.cancelado === true, canceladoMotivo: s(r.cancelado_motivo),
    versao: Number(r.versao ?? 1),
    ligadoAQtd: ligadoAQtdDe(r),
  };
}

const ehObjeto = (x: Json | undefined): x is { [k: string]: Json | undefined } => !!x && typeof x === 'object' && !Array.isArray(x);
const BASES = ['lancamento', 'contrato', 'grupo'] as const;
const SITUACOES = ['fecha', 'falta', 'passa'] as const;
function daFiscal(f: Json | undefined): ConfrontoFiscal | null {
  if (!ehObjeto(f)) return null;
  const base = BASES.find((b) => b === f.base);
  const situacao = SITUACOES.find((x) => x === f.situacao);
  if (!base || !situacao) return null;
  return {
    total: Number(f.total ?? 0), qtd: Number(f.qtd ?? 0), recibos: Number(f.recibos ?? 0), base,
    baseValor: Number(f.base_valor ?? 0), baseQtd: Number(f.base_qtd ?? 0), diferenca: Number(f.diferenca ?? 0), situacao,
  };
}
function daPagamento(p: Json): ConfrontoPagamento[] {
  if (!ehObjeto(p) || typeof p.documento_id !== 'string') return [];
  return [{
    documentoId: p.documento_id, especie: typeof p.especie === 'string' ? p.especie : '',
    numero: typeof p.numero === 'string' && p.numero ? p.numero : null,
    valor: Number(p.valor ?? 0), diferenca: Number(p.diferenca ?? 0), confere: p.confere === true,
  }];
}
function daRepetida(r: Json): NotaRepetida[] {
  if (!ehObjeto(r) || typeof r.numero !== 'string') return [];
  return [{ numero: r.numero, vezes: Number(r.vezes ?? 0), tipo: r.tipo === 'oc_e_lancamento' ? 'oc_e_lancamento' : 'duplicada' }];
}

/** O envelope do banco → o que a tela lê. Ausente vira `null`, nunca zero. */
export function daConfronto(c: Json | null | undefined): Confronto | null {
  /* ⚠ NARROWING, NÃO CAST: `jsonb` chega como `Json`, que pode ser número, texto ou lista.
     Perguntar antes de ler é o que mantém o zero-cast — e o que faz a tela mostrar "—" em
     vez de quebrar se a RPC um dia responder outra coisa. */
  if (!c || typeof c !== 'object' || Array.isArray(c)) return null;
  const base: Confronto = {
    valorLancamento: Number(c.valor_lancamento ?? 0),
    valorDocumentado: Number(c.valor_documentado ?? 0),
    docsAtivos: Number(c.docs_ativos ?? 0),
    docsComValor: Number(c.docs_com_valor ?? 0),
    diferenca: Number(c.diferenca ?? 0),
    confere: c.confere === true,
    fiscal: daFiscal(c.fiscal),
    pagamentos: Array.isArray(c.pagamentos) ? c.pagamentos.flatMap(daPagamento) : [],
    informativos: Number(c.informativos ?? 0),
    repetidas: Array.isArray(c.repetidas) ? c.repetidas.flatMap(daRepetida) : [],
    /* lote 30 — só quando há NF que não gera pagamento (o confronto de sempre fica igual) */
    ...(Array.isArray(c.nao_financeiras) && c.nao_financeiras.length > 0 ? { naoFinanceiras: new Map(c.nao_financeiras.flatMap(daNaoFinanceira)) } : {}),
  };
  /* PR 2b: as chaves `grupo_*` só existem com documento compartilhado — e aí vêm as três juntas. */
  if (c.grupo_soma_lancamentos == null) return base;
  return {
    ...base,
    grupo: {
      valorDocumento: Number(c.grupo_valor_documento ?? 0),
      somaLancamentos: Number(c.grupo_soma_lancamentos ?? 0),
      qtd: Number(c.grupo_qtd ?? 0),
    },
  };
}

/* ⚠ O ARQUIVO MORA NO BUCKET DA ORIGEM (ver `urlAssinada` abaixo). Fora do hook para o clipe da lista abrir o arquivo SEM o modal
   (DOC-ANEXO-E-IMPORT-01 F2): o mesmo bucket, a mesma validade de 60 s. */
export async function assinarDocumento(caminho: string, origem: OrigemLancDoc = 'lancamento'): Promise<string | null> {
  const bucket = origem === 'operacao' ? BUCKET_OC : origem === 'folha' ? BUCKET_FOLHA : BUCKET;
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(caminho, 60);
  if (error) return null;
  return data?.signedUrl ?? null;
}

export function useLancamentoDocumentos(
  lancamentoId: string | null,
  clienteId: string | null,
): LancamentoDocumentosApi {
  const [documentos, setDocumentos] = useState<LancDocumento[]>([]);
  const [confronto, setConfronto] = useState<Confronto | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [operacaoId, setOperacaoId] = useState<string | null>(null);
  const [operacaoTipo, setOperacaoTipo] = useState<string | null>(null);
  const montado = useRef(true);
  useEffect(() => () => { montado.current = false; }, []);

  const habilitado = !!lancamentoId && !!clienteId;

  const recarregar = useCallback(async () => {
    if (!habilitado) { setDocumentos([]); setConfronto(null); return; }
    setLoading(true);
    try {
      /* A lista vem da VIEW (as duas origens) e o valor do lançamento continua vindo da
         RPC — quem sabe quanto vale o lançamento é o banco. */
      const [lista, conf] = await Promise.all([
        supabase.from('vw_lancamento_documentos')
          .select('*').eq('lancamento_id', lancamentoId!).eq('cliente_id', clienteId!)
          .order('uploaded_em', { ascending: false }),
        supabase.rpc('fin_documento_confronto', {
          p_lancamento_id: lancamentoId!, p_cliente_id: clienteId!,
        }),
      ]);
      if (!montado.current) return;
      if (lista.error) throw lista.error;
      if (conf.error) throw conf.error;
      const docs = (lista.data ?? []).map(daLinha);
      setDocumentos(docs);
      /* FIN-DOC-SOMA-01 — o banco é o dono do confronto, sobre as DUAS origens (lê a mesma view): a tela não soma mais nada. */
      setConfronto(daConfronto(conf.data));

      /* ⚠ A PERGUNTA É FEITA MESMO SEM DOCUMENTO NENHUM. Deduzir a operação das linhas da
         view só funcionaria depois do primeiro documento — e é justamente o primeiro que
         precisa saber onde nascer. */
      const parte = await supabase
        .from('zoo_operacao_partes')
        .select('operacao_id, zoo_operacoes_comerciais(tipo_operacao)')
        .eq('financeiro_lancamento_id', lancamentoId!)
        .neq('cancelada', true)
        .limit(1)
        .maybeSingle();
      if (!montado.current) return;
      setOperacaoId(parte.data?.operacao_id ?? null);
      /* ⚠ O TIPO É METADE DO ENDEREÇO — a lição do PR-OC-VENDA-FIN-PREVISAO-01D. `oc_compra`,
         `oc_venda` e `oc_abate` são parâmetros diferentes, e abrir uma venda como compra faz
         a hidratação recusar e largar o usuário sem modal. Vem no mesmo embed para não
         custar uma segunda ida. */
      const op = parte.data?.zoo_operacoes_comerciais;
      setOperacaoTipo(op && typeof op.tipo_operacao === 'string' ? op.tipo_operacao : null);
    } finally {
      if (montado.current) setLoading(false);
    }
  }, [lancamentoId, clienteId, habilitado]);

  useEffect(() => { void recarregar(); }, [recarregar]);

  /* ⚠ AS TRÊS ESCRITAS DEVOLVEM O CONFRONTO no próprio envelope, então o topo se atualiza
     sem uma ida a mais. `recarregar` continua vindo depois porque a LISTA também mudou. */
  const aplicarEnvelope = (env: Json | null): Record<string, Json> | null => {
    if (!env || typeof env !== 'object' || Array.isArray(env)) return null;
    const c = daConfronto(env.confronto);
    if (c && montado.current) setConfronto(c);
    return env;
  };

  const registrar = useCallback(async (p: LancDocPayload): Promise<DocumentoCriado | null> => {
    if (!habilitado) return null;
    setSaving(true);
    try {
      /* ⚠ COM OPERAÇÃO, O DOCUMENTO NASCE NA OC — nunca uma cópia de cada lado.
         ⚠ E NASCE SEM VALOR: no modelo da OC o valor de um documento vem dos COMPONENTES
         (acréscimo, desconto comercial, retenção), que mexem na liquidação da operação.
         Escolher uma natureza aqui seria decidir dinheiro por conta própria; por isso o
         formulário esconde o campo de valor quando o destino é a OC e diz onde ele mora. */
      const { data, error } = operacaoId
        ? await supabase.rpc('oc_documento_registrar', {
            p_operacao_id: operacaoId, p_cliente_id: clienteId!,
            p_payload: { ...paraJson(p), especie: especieParaOC(p.especie), valor_documento: undefined },
          })
        : await supabase.rpc('fin_documento_registrar', {
            p_lancamento_id: lancamentoId!, p_cliente_id: clienteId!, p_payload: { ...paraJson(p), especie: p.especie ?? 'outro' },
          });
      if (error) throw error;
      const env = aplicarEnvelope(data);
      await recarregar();
      /* FIN-FILTRO-DOC-01 — documento gravado: a lista (coluna DOC., clipe, filtro) relê pelo canal único de lançamentos */
      if (clienteId) notificarLancamentosMudaram(clienteId);
      const id = env?.documento_id;
      /* O endereço vai junto: foi AQUI que se decidiu entre OC e lançamento. */
      return id ? { id: String(id), origem: operacaoId ? 'operacao' : 'lancamento', operacaoId: operacaoId ?? null } : null;
    } finally {
      if (montado.current) setSaving(false);
    }
  /* OC-DOC-ESPECIE-01: `operacaoId` entra nas dependencias — ele decide ONDE o documento nasce, e
     sem ele o `registrar` guardava o da primeira carga. */
  }, [lancamentoId, clienteId, habilitado, recarregar, operacaoId]);

  /* Quem governa o documento é a origem DELE, não a do lançamento: um lançamento de OC
     pode ter, no futuro, documento próprio; e o writer errado recusaria — ou pior,
     aceitaria e a outra tabela não ficaria sabendo. */
  const origemDoDocumento = useCallback(
    (documentoId: string): OrigemLancDoc =>
      documentos.find(d => d.id === documentoId)?.origem ?? 'lancamento',
    [documentos]);

  const editar = useCallback(async (documentoId: string, versaoEsperada: number, p: LancDocPayload) => {
    /* FOLHA-DOC-VIEW-01: a página da folha não se edita aqui (quem a governa é a Folha) */
    if (!clienteId || origemDoDocumento(documentoId) === 'folha') return false;
    setSaving(true);
    try {
      const daOC = origemDoDocumento(documentoId) === 'operacao';
      const { data, error } = daOC
        ? await supabase.rpc('oc_documento_editar', {
            p_documento_id: documentoId, p_cliente_id: clienteId,
            p_versao_esperada: versaoEsperada,
            p_payload: { ...paraJson(p), ...(p.especie !== undefined ? { especie: especieParaOC(p.especie) } : {}), valor_documento: undefined },
          })
        : await supabase.rpc('fin_documento_editar', {
            p_documento_id: documentoId, p_cliente_id: clienteId,
            p_versao_esperada: versaoEsperada, p_payload: paraJson(p),
          });
      if (error) throw error;
      aplicarEnvelope(data);
      await recarregar();
      /* FIN-FILTRO-DOC-01 — documento gravado: a lista (coluna DOC., clipe, filtro) relê pelo canal único de lançamentos */
      if (clienteId) notificarLancamentosMudaram(clienteId);
      return true;
    } finally {
      if (montado.current) setSaving(false);
    }
  /* OC-DOC-ESPECIE-01: `origemDoDocumento` entra nas dependencias. Sem ela a funcao guardava a lista
     VAZIA da primeira carga, todo documento parecia do lancamento, e editar ou cancelar a NF da OC por
     esta aba batia no writer errado (`fin_documento_*`), que nao a conhece. Achado pelo teste. */
  }, [clienteId, recarregar, origemDoDocumento]);

  const cancelar = useCallback(async (documentoId: string, motivo: string) => {
    if (!clienteId || origemDoDocumento(documentoId) === 'folha') return false;
    setSaving(true);
    try {
      const { data, error } = origemDoDocumento(documentoId) === 'operacao'
        ? await supabase.rpc('oc_documento_cancelar', {
            p_documento_id: documentoId, p_cliente_id: clienteId, p_motivo: motivo,
          })
        : await supabase.rpc('fin_documento_cancelar', {
            p_documento_id: documentoId, p_cliente_id: clienteId, p_motivo: motivo,
          });
      if (error) throw error;
      aplicarEnvelope(data);
      await recarregar();
      /* FIN-FILTRO-DOC-01 — documento gravado: a lista (coluna DOC., clipe, filtro) relê pelo canal único de lançamentos */
      if (clienteId) notificarLancamentosMudaram(clienteId);
      return true;
    } finally {
      if (montado.current) setSaving(false);
    }
  /* OC-DOC-ESPECIE-01: `origemDoDocumento` entra nas dependencias. Sem ela a funcao guardava a lista
     VAZIA da primeira carga, todo documento parecia do lancamento, e editar ou cancelar a NF da OC por
     esta aba batia no writer errado (`fin_documento_*`), que nao a conhece. Achado pelo teste. */
  }, [clienteId, recarregar, origemDoDocumento]);

  /**
   * Sobe o arquivo e grava a URL no documento que já existe.
   *
   * ⚠ REGISTRAR PRIMEIRO, ANEXAR DEPOIS é permitido de propósito: um documento sem
   * arquivo aparece na lista dizendo "sem arquivo", e lixo visível se conserta. Se o
   * upload viesse antes do registro, uma falha no meio deixaria arquivo no bucket sem
   * nenhuma linha apontando para ele — lixo invisível, que ninguém acha para limpar.
   */
  const anexar = useCallback(async (documentoId: string, versaoEsperada: number, file: File, destino: DestinoDocumento) => {
    if (!habilitado || !clienteId || destino.origem === 'folha') return false;
    /* O aceite é do dono (UI-ARRASTAR-ARQUIVO-01a); o arquivo que segue é o que ele devolve, com o tipo preenchido. */
    const aceite = aceitarArquivo([file], REGRA_ARQUIVO_DO_DOCUMENTO);
    if (aceite.ok === false) throw new Error(aceite.motivo);
    file = aceite.arquivos[0];
    const ext = extensaoDoArquivo(file);
    if (!ext) throw new Error(FRASE_FORMATO_NAO_ACEITO);
    /* ⚠ O DESTINO VEM DE QUEM CHAMA — OC-DOC-ESPECIE-01. Procurar o documento na lista em memoria
       era o defeito: no clique que registra e anexa, a lista ainda e' a do render anterior. */
    const daOC = destino.origem === 'operacao';
    if (daOC && !destino.operacaoId) throw new Error('Documento da operação sem a operação: não é possível anexar.');
    setSaving(true);
    try {
      /* ⚠ CADA BUCKET COM O SEU CAMINHO. O da OC é `{cliente}/{operacao}/{documento}.ext` —
         a convenção de `caminhoDocumentoOC`, e é dela que a policy por cliente depende
         (`foldername[1]`). Subir o arquivo da OC no caminho do lançamento passaria na
         policy e deixaria o arquivo onde a aba da OC não o procura. */
      /* ⚠ A CHAVE NÃO LEVA O NOME DO ARQUIVO — PR-ANEXO-KEY-POR-ID-02B1. O storage recusa
         acento na chave ("Invalid key"), e o macOS grava acento decomposto. Id do documento
         + extensão do TIPO, como no `caminhoDocumentoOC`; o nome original fica no registro.
         No lançamento o `Date.now()` continua, depois do id: o mesmo documento pode receber
         um arquivo novo pela edição, e com `upsert: false` a chave repetida recusaria.
         As chaves antigas (com o nome) não mudam: a leitura usa o `url` gravado. */
      const caminho = daOC
        ? `${clienteId}/${destino.operacaoId}/${documentoId}.${ext}`
        : caminhoDocumentoLancamento(clienteId, lancamentoId!, documentoId, ext);
      const up = await supabase.storage.from(daOC ? BUCKET_OC : BUCKET)
        .upload(caminho, file, { upsert: false });
      if (up.error) throw up.error;
      /* ⚠ O ANEXO SO' FALA DO ARQUIVO — nunca da especie. Mandar `especie` aqui era sobrescrever a
         escolha do operador com o que a lista velha dizia ('outro', quando nem achava o documento).
         Na OC, so' a `url` — o mesmo payload do `anexarArquivo` da aba da OC. */
      const { data, error } = daOC
        ? await supabase.rpc('oc_documento_editar', {
            p_documento_id: documentoId, p_cliente_id: clienteId,
            p_versao_esperada: versaoEsperada, p_payload: { url: caminho },
          })
        : await supabase.rpc('fin_documento_editar', {
            p_documento_id: documentoId, p_cliente_id: clienteId,
            p_versao_esperada: versaoEsperada,
            p_payload: { url: caminho, tipo: file.type, tamanho_bytes: file.size },
          });
      if (error) throw error;
      aplicarEnvelope(data);
      await recarregar();
      /* FIN-FILTRO-DOC-01 — documento gravado: a lista (coluna DOC., clipe, filtro) relê pelo canal único de lançamentos */
      if (clienteId) notificarLancamentosMudaram(clienteId);
      return true;
    } finally {
      if (montado.current) setSaving(false);
    }
  }, [habilitado, clienteId, lancamentoId, recarregar]);

  /* ⚠ O ARQUIVO MORA NO BUCKET DA ORIGEM. Assinar no bucket errado devolve 404 e a tela
     diria "não foi possível abrir" sobre um arquivo que existe. A policy de leitura do
     `oc-documentos` é por CLIENTE (`foldername[1] IN get_user_cliente_ids`), não por
     operação — então quem abre o lançamento baixa a NF da OC sem permissão nova. */
  const urlAssinada = useCallback(assinarDocumento, []);

  return { documentos, confronto, loading, saving, operacaoId, operacaoTipo,
    registrar, editar, cancelar, anexar, urlAssinada, recarregar };
}
