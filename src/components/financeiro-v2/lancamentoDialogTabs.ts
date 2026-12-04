// PR-FIN-MODAL-02B — Fonte ÚNICA de validação por aba do LancamentoV2Dialog.
//
// Espelha EXATAMENTE as fórmulas de validação hoje inline no modal
// (LancamentoV2Dialog: contaOrigemValid/contaDestinoValid/contaSimpleValid,
//  parceladaValid, canSave). NÃO cria regra nova nem diverge
// das oficiais — o modal passa a consumir `computeValidacaoModal(...).canSave`
// no mesmo lugar, de modo que canSave e o mapeamento por aba tenham UMA origem.
//
// Puro e testável. Não toca banco, writer nem contrato LancamentoV2Form.

export type AbaFinanceira = 'geral' | 'classificacao' | 'pagamento' | 'documentos';

/** Ordem canônica das abas — usada para escolher a PRIMEIRA aba inválida. */
export const ABAS_FINANCEIRAS: readonly AbaFinanceira[] = [
  'geral',
  'classificacao',
  'pagamento',
  'documentos',
] as const;

export const ABA_LABEL: Record<AbaFinanceira, string> = {
  geral: 'Geral',
  classificacao: 'Classificação',
  pagamento: 'Pagamento',
  documentos: 'Documentos',
};

/** Valores brutos do formulário necessários à validação (mesmos usados hoje). */
export interface ValidacaoModalInput {
  // GERAL
  fazendaId: string;
  dataCompetencia: string;
  dataPagamento: string;
  descricao: string;
  tipoOperacao: string;        // '1-Entradas' | '2-Saídas' | '3-Transferências'
  statusTransacao: string;
  valorNum: number;
  contaOrigemId: string;       // '' ou '__none__' = não selecionada
  contaDestinoId: string;
  // CLASSIFICAÇÃO
  subcentro: string;
  // PAGAMENTO
  formaPagamentoParc: 'avista' | 'parcelada';
  numParcelas: number;
  parcelaRowsLength: number;
  /** NF-CARTAO-SUGERE-01 (Chat 30/11 07:27) — a FORMA de pagamento é obrigatória no lançamento que nasce de uma NOTA (não na transferência
   *  nem no pago por terceiro): vem da nota, da sugestão ou do operador. Ausente = como sempre (não cobra). */
  formaObrigatoria?: boolean;
  formaPagamento?: string;
  /** FIN-PRONTO-PAGAR-03 × FIN-REGRA-VARIAVEL-FAZENDA-01 (Chat 02/12 07:40) — a frase da regra fazenda × conta do banco (`fn_regra_fazenda_da_conta`)
   *  quando a fazenda escolhida não serve para a conta; entra na MESMA lista do Salvar, do Ver pendência e do Resumo. Ausente/nulo = nada. */
  regraFazenda?: string | null;
}

export interface ValidacaoModalResult {
  /** GERAL: fazenda, datas, descrição, valor>0, tipo, status e conta(s) aplicáveis. */
  geralValida: boolean;
  /** CLASSIFICAÇÃO: subcentro obrigatório. */
  classificacaoValida: boolean;
  /** PAGAMENTO: parcelamento e recorrência coerentes (só restringem quando ativos). */
  pagamentoValido: boolean;
  /** DOCUMENTOS: hoje SEM campo obrigatório real → sempre válida. */
  documentosValida: boolean;
  /** Idêntico ao canSave atual do modal. */
  canSave: boolean;
  /** Abas com pendência, em ordem canônica. DOCUMENTOS nunca entra. */
  abasInvalidas: AbaFinanceira[];
  /** Primeira aba com pendência (ordem canônica) ou null se tudo válido. */
  primeiraAbaInvalida: AbaFinanceira | null;
  /** a forma obrigatória (nota) está vazia — a pendência leva à aba Pagamento com o foco no campo */
  faltaForma: boolean;
  /** RESUMO-LANC-02 (D2, Gabriel 30/11): O QUE FALTA, campo a campo — as MESMAS condições acima, na ordem da tela. O "Ver pendência" diz o
   *  1º; o Resumo do lançamento marca o bloco e a linha. Lista vazia ⇔ canSave. */
  faltando: CampoPendente[];
}

/** Um campo obrigatório vazio: o campo, a aba dele, o bloco do Resumo e a frase curta ("escolha a fazenda"). */
export type CampoFaltando = 'fazenda' | 'competencia' | 'pagamento' | 'descricao' | 'tipo' | 'status' | 'valor' | 'conta_origem'
  | 'conta_destino' | 'subcentro' | 'parcelas' | 'forma'
  /* SUGESTAO-CNPJ-FAZENDA-01 (Chat 12:34, "completo" com safra/fornecedor/vencimento vazios = duas verdades) — SÓ o Resumo: o
     `computeValidacaoModal` NUNCA os devolve (o Salvar segue a regra dele; "vazia ⇔ canSave" fica); entram pela `pendenciasDoResumo` */
  | 'fornecedor' | 'vencimento' | 'safra';
export type BlocoDoResumo = 'identificacao' | 'financeiro' | 'classificacao' | 'pagamento';
export interface CampoPendente { campo: CampoFaltando; aba: AbaFinanceira; bloco: BlocoDoResumo; frase: string; curta: string }
const PENDENTE: Record<CampoFaltando, Omit<CampoPendente, 'campo'>> = {
  tipo: { aba: 'geral', bloco: 'identificacao', frase: 'escolha o tipo', curta: 'tipo' },
  competencia: { aba: 'geral', bloco: 'identificacao', frase: 'informe a competência', curta: 'competência' },
  descricao: { aba: 'geral', bloco: 'identificacao', frase: 'escreva a descrição', curta: 'descrição' },
  fazenda: { aba: 'geral', bloco: 'identificacao', frase: 'escolha a fazenda', curta: 'fazenda' },
  valor: { aba: 'geral', bloco: 'financeiro', frase: 'informe o valor', curta: 'valor' },
  conta_origem: { aba: 'geral', bloco: 'financeiro', frase: 'escolha a conta de saída', curta: 'conta' },
  conta_destino: { aba: 'geral', bloco: 'financeiro', frase: 'escolha a conta de entrada', curta: 'conta' },
  subcentro: { aba: 'classificacao', bloco: 'classificacao', frase: 'escolha o subcentro', curta: 'subcentro' },
  status: { aba: 'geral', bloco: 'pagamento', frase: 'escolha o status', curta: 'status' },
  pagamento: { aba: 'geral', bloco: 'pagamento', frase: 'informe a data de pagamento (realizado)', curta: 'data de pagamento' },
  parcelas: { aba: 'pagamento', bloco: 'pagamento', frase: 'confira as parcelas (2 a 24)', curta: 'parcelas' },
  /* NF-CARTAO-SUGERE-01 × RESUMO-LANC-02 (merge 30/11): a forma obrigatória da nota também entra no "o que falta" (lista vazia ⇔ canSave) */
  forma: { aba: 'pagamento', bloco: 'pagamento', frase: 'escolha a forma de pagamento', curta: 'forma' },
  fornecedor: { aba: 'geral', bloco: 'identificacao', frase: 'escolha o fornecedor', curta: 'fornecedor' },
  vencimento: { aba: 'geral', bloco: 'pagamento', frase: 'informe o vencimento', curta: 'vencimento' },
  safra: { aba: 'classificacao', bloco: 'classificacao', frase: 'escolha a safra', curta: 'safra' },
};

/** SUGESTAO-CNPJ-FAZENDA-01 (Chat 12:34) — o que o RESUMO cobra: a lista do Salvar + os campos de asterisco que o Salvar não trava aqui
 *  (fornecedor; o vencimento, que o clique cobra à parte — `faltaVencimento`; a safra que o rodapé já diz "sem safra — escolha").
 *  "✓ completo" só com esta lista vazia; nenhuma regra nova: cada booleano vem do modal, que já o calcula. */
export function pendenciasDoResumo(faltando: readonly CampoPendente[],
  alem: { fornecedor?: boolean; vencimento?: boolean; safra?: boolean }): CampoPendente[] {
  const extra: CampoFaltando[] = [];
  if (alem.fornecedor) extra.push('fornecedor');
  if (alem.vencimento) extra.push('vencimento');
  if (alem.safra) extra.push('safra');
  return [...faltando, ...extra.map((campo) => ({ campo, ...PENDENTE[campo] }))];
}

function contaSelecionada(id: string): boolean {
  return !!id && id !== '__none__';
}

/**
 * Reproduz a validação de contas do modal por tipo de operação:
 *  - Transferência: exige origem E destino;
 *  - Entrada: exige apenas destino;
 *  - Saída: exige apenas origem.
 * Campo condicional inaplicável NÃO gera pendência.
 */
export function contaSimpleValid(
  tipoOperacao: string,
  contaOrigemId: string,
  contaDestinoId: string,
): boolean {
  const isTransferencia = tipoOperacao === '3-Transferências';
  const isEntrada = tipoOperacao === '1-Entradas';
  const contaOrigemValid = isTransferencia || !isEntrada ? contaSelecionada(contaOrigemId) : true;
  const contaDestinoValid = isTransferencia || isEntrada ? contaSelecionada(contaDestinoId) : true;
  return !isTransferencia
    ? (isEntrada ? contaDestinoValid : contaOrigemValid)
    : (contaOrigemValid && contaDestinoValid);
}

/**
 * CLASSIFICAR-ITENS-NF481253 (Gabriel 30/11 07:01) — o "Ver pendência" dizia só "Ver pendência": levava à Geral e o operador não sabia o que
 * faltava (NF 481.253: Fazenda e a conta de onde sai o pagamento vazias; ele achou que eram os itens). Aqui, o PRIMEIRO campo da Geral
 * que falta, na ordem da tela, com a frase de 1 linha — as MESMAS condições do `geralValida` abaixo (nenhuma regra nova).
 */
export type CampoDaGeral = 'fazenda' | 'competencia' | 'pagamento' | 'descricao' | 'valor' | 'conta' | 'tipo' | 'status';
/* RESUMO-LANC-02 (D2: o Ver pendência e o Resumo pelo MESMO helper) — o `faltaNaGeral` deixou de ter regra própria: é o 1º da aba Geral em
   `computeValidacaoModal().faltando` (a mesma ordem da tela), com a frase do botão. As contas de origem/destino viram o campo 'conta'. */
const FRASE_DO_BOTAO: Partial<Record<CampoFaltando, string>> = {
  fazenda: 'Falta a Fazenda.', competencia: 'Falta a competência.', pagamento: 'Data de pagamento obrigatória quando status = Realizado.',
  descricao: 'Falta a descrição.', valor: 'Falta o valor.', tipo: 'Falta o tipo.', status: 'Falta o status.',
};
export function faltaNaGeral(v: ValidacaoModalInput): { campo: CampoDaGeral; frase: string } | null {
  const f = computeValidacaoModal(v).faltando.find((x) => x.aba === 'geral');
  if (!f) return null;
  if (f.campo === 'conta_origem' || f.campo === 'conta_destino') {
    const frase = v.tipoOperacao === '3-Transferências' ? 'Faltam as contas de origem e de destino.'
      : v.tipoOperacao === '1-Entradas' ? 'Falta a conta onde o dinheiro entra.' : 'Falta a conta de onde sai o pagamento.';
    return { campo: 'conta', frase };
  }
  /* a forma (CARTAO-FATURA-03) é da aba Pagamento: o find acima nunca a traz; o tipo precisa ouvir isso */
  /* 'fornecedor' | 'vencimento' | 'safra' são só do Resumo (`pendenciasDoResumo`): o `computeValidacaoModal` nunca os devolve */
  return f.campo === 'subcentro' || f.campo === 'parcelas' || f.campo === 'forma' || f.campo === 'fornecedor' || f.campo === 'vencimento' || f.campo === 'safra'
    ? null : { campo: f.campo, frase: FRASE_DO_BOTAO[f.campo] ?? f.frase };
}

export function computeValidacaoModal(v: ValidacaoModalInput): ValidacaoModalResult {
  const contaOk = contaSimpleValid(v.tipoOperacao, v.contaOrigemId, v.contaDestinoId);

  // Espelha parceladaValid/recorrenteValid do modal (só restringem quando ativos).
  const parceladaValid =
    v.formaPagamentoParc === 'avista' ||
    (v.numParcelas >= 2 && v.numParcelas <= 24 && v.parcelaRowsLength === v.numParcelas);

  // PR-FIN-V2-STATUS-01-AJUSTE — data_pagamento é obrigatória APENAS quando status = 'realizado'.
  //   Previsto/agendado/programado salvam com data_pagamento vazia (null).
  const dataPagamentoOk = v.statusTransacao === 'realizado' ? !!v.dataPagamento : true;
  const geralValida =
    !!v.fazendaId && !v.regraFazenda &&
    !!v.dataCompetencia &&
    dataPagamentoOk &&
    !!v.descricao &&
    !!v.tipoOperacao &&
    !!v.statusTransacao &&
    v.valorNum > 0 &&
    contaOk;

  const classificacaoValida = !!v.subcentro;
  /* ⚠ SÓ O PARCELAMENTO RESTRINGE — FIN-RECORRENCIA-01. O `recorrenteValid`
     morreu com o modo recorrente do modal: a recorrência virou regra própria,
     com validação na tela dela. Uma condição que sempre passa não é guarda, é
     ruído que o próximo leitor tenta entender. */
  const faltaForma = !!v.formaObrigatoria && !(v.formaPagamento ?? '').trim();
  const pagamentoValido = parceladaValid && !faltaForma;
  const documentosValida = true; // sem obrigatório real hoje

  // canSave IDÊNTICO ao inline atual (documentosValida é no-op).
  const canSave = geralValida && classificacaoValida && pagamentoValido && documentosValida;

  const validaPorAba: Record<AbaFinanceira, boolean> = {
    geral: geralValida,
    classificacao: classificacaoValida,
    pagamento: pagamentoValido,
    documentos: documentosValida,
  };

  const abasInvalidas = ABAS_FINANCEIRAS.filter((aba) => !validaPorAba[aba]);
  const primeiraAbaInvalida = abasInvalidas.length > 0 ? abasInvalidas[0] : null;

  /* RESUMO-LANC-02 — as MESMAS condições de `geralValida`/`classificacaoValida`/`pagamentoValido`, uma por campo (nenhuma regra nova) */
  const isTransferencia = v.tipoOperacao === '3-Transferências';
  const isEntrada = v.tipoOperacao === '1-Entradas';
  /* a ORDEM DA TELA (a do Ver pendência do CLASSIFICAR-ITENS): Fazenda, competência, data de pagamento, descrição, valor, contas; depois tipo,
     status, subcentro e parcelas */
  const vazios: [CampoFaltando, boolean][] = [
    ['fazenda', !v.fazendaId || !!v.regraFazenda], ['competencia', !v.dataCompetencia], ['pagamento', !dataPagamentoOk], ['descricao', !v.descricao],
    ['valor', !(v.valorNum > 0)],
    ['conta_origem', (isTransferencia || !isEntrada) && !contaSelecionada(v.contaOrigemId)],
    ['conta_destino', (isTransferencia || isEntrada) && !contaSelecionada(v.contaDestinoId)],
    ['tipo', !v.tipoOperacao], ['status', !v.statusTransacao], ['subcentro', !v.subcentro], ['parcelas', !parceladaValid],
    ['forma', faltaForma],
  ];
  /* a fazenda ESCOLHIDA que a regra recusa: a frase é a do banco (a mesma do rodapé), no lugar do "escolha a fazenda" */
  const faltando = vazios.filter(([, falta]) => falta).map(([campo]) => (campo === 'fazenda' && v.fazendaId && v.regraFazenda
    ? { campo, ...PENDENTE.fazenda, frase: v.regraFazenda }
    : { campo, ...PENDENTE[campo] }));

  return {
    geralValida,
    classificacaoValida,
    pagamentoValido,
    documentosValida,
    faltaForma,
    canSave,
    abasInvalidas,
    primeiraAbaInvalida,
    faltando,
  };
}
