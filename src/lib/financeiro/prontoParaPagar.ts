/**
 * FIN-PRONTO-PAGAR-01 PR B (mock aprovado 23/11 13:38) + FIN-PRONTO-PAGAR-02 (regra final do Gabriel 28/11 06:50, mock v2 aprovado
 * 08:25) — o "pronto para pagar" na TELA. Quem decide é o BANCO (lote 119010: `_fn_pronto_final` + `_fn_pronto_cor`): cada linha traz o
 * CÓDIGO em `pronto_pagar` (o que falta) e a COR em `pronto_cor`; a resposta traz a contagem {prontos, faltando, previsão} do recorte.
 * Aqui só se LÊ o código e a cor e se escolhem a FRASE e os BOTÕES de resolver — nenhuma regra é recalculada na tela.
 * Lib única das telas que mostram o ponto (Lançamentos, a CPR e a Aprovar V3).
 *
 * O código é UMA parte ou DUAS juntas por "+" (o meio que falta + o documento que falta: "falta_boleto+falta_nota"):
 *   · o meio: pronto_boleto · nada_a_fazer · pronto_dados_lancamento · pronto_chave_cadastro · pronto_dados_bancarios · falta_boleto ·
 *     falta_chave · falta_dados_bancarios · falta_forma · falta_outro;
 *   · o documento: falta_nota · falta_recibo · falta_holerite · falta_guia · falta_nota_ou_guia · falta_nota_ou_recibo (P03, G3);
 *   · 'previsao': o previsto (nunca verde).
 * A cor: verde · âmbar · vermelho (falta e vence em até 2 dias) · cinza (previsto). Sem código = sem ponto (entrada, paga, sem caixa,
 * compra no cartão).
 */
/* FIN-PRONTO-PAGAR-03 (Gabriel 01/12 17:28, lote 117660): 'pronto_guia' (G2 — a guia anexada é o meio E o documento) e
   'falta_nota_ou_recibo' (G3 — fornecedor SEM CPF/CNPJ pede um comprovante: NF ou recibo, qualquer um vale) */
export const CODIGOS_DO_MEIO = ['pronto_boleto', 'nada_a_fazer', 'pronto_dados_lancamento', 'pronto_chave_cadastro', 'pronto_dados_bancarios',
  'pronto_guia', 'falta_boleto', 'falta_chave', 'falta_dados_bancarios', 'falta_forma', 'falta_outro'] as const;
export const CODIGOS_DO_DOCUMENTO = ['falta_nota', 'falta_recibo', 'falta_holerite', 'falta_guia', 'falta_nota_ou_guia', 'falta_nota_ou_recibo'] as const;
export const CODIGOS_PRONTO = [...CODIGOS_DO_MEIO, ...CODIGOS_DO_DOCUMENTO, 'previsao'] as const;
/** Uma parte do código (o código inteiro pode ter duas, juntas por "+"). */
export type ParteDoPronto = (typeof CODIGOS_PRONTO)[number];
/** O código como o banco o manda: uma parte ou "meio+documento". Só existe depois de `partesDoPronto` aceitar. */
export type CodigoPronto = string;
export type CorPronto = 'verde' | 'ambar' | 'vermelho' | 'cinza';

const ehParte = (v: string): v is ParteDoPronto => (CODIGOS_PRONTO as readonly string[]).includes(v);
const ehDoDocumento = (p: ParteDoPronto): boolean => (CODIGOS_DO_DOCUMENTO as readonly string[]).includes(p);

/** As partes do código; nulo = código desconhecido (a tela não desenha ponto — nunca o código cru). */
export function partesDoPronto(codigo: string | null | undefined): ParteDoPronto[] | null {
  if (typeof codigo !== 'string' || !codigo.trim()) return null;
  const boas: ParteDoPronto[] = [];
  for (const p of codigo.split('+')) { if (!ehParte(p)) return null; boas.push(p); }
  return boas.length > 0 && boas.length <= 2 ? boas : null;
}

/** O código de uma linha da lista (nulo = sem ponto: não é saída a pagar, já foi paga, sem caixa, compra no cartão; desconhecido = sem ponto). */
export function codigoProntoDaLinha(linha: object): CodigoPronto | null {
  const v = Reflect.get(linha, 'pronto_pagar');
  return typeof v === 'string' && partesDoPronto(v) ? v : null;
}

/** A cor só pelo código (sem o vencimento não há vermelho): o reserva quando a resposta não traz `pronto_cor`. */
export function corPeloCodigo(c: CodigoPronto): CorPronto {
  if (c === 'previsao') return 'cinza';
  return c.startsWith('falta') ? 'ambar' : 'verde';
}
const ehCor = (v: unknown): v is CorPronto => v === 'verde' || v === 'ambar' || v === 'vermelho' || v === 'cinza';
/** A cor que o banco mandou (`pronto_cor`); sem ela (resposta antiga), a do prefixo — nunca verde para o previsto. */
export function corProntoDaLinha(linha: object): CorPronto | null {
  const v = Reflect.get(linha, 'pronto_cor');
  if (ehCor(v)) return v;
  const c = codigoProntoDaLinha(linha);
  return c ? corPeloCodigo(c) : null;
}
/** A cor de um texto qualquer (a CPR e a V3 recebem a cor solta). */
export const lerCorPronto = (v: unknown): CorPronto | null => (ehCor(v) ? v : null);

/** A forma que vale (a do lançamento; sem ela, a padrão do cadastro), como o banco a devolveu. */
export function formaEfetivaDaLinha(linha: object): string | null {
  const v = Reflect.get(linha, 'forma_efetiva');
  return typeof v === 'string' && v.trim() ? v.trim() : null;
}

export const ehPrevisao = (c: CodigoPronto): boolean => c === 'previsao';
/** Pronto = nada falta e não é previsão (o previsto NUNCA é pronto). */
export const ehPronto = (c: CodigoPronto): boolean => !c.startsWith('falta') && c !== 'previsao';
/** Falta o DOCUMENTO (NF, recibo, holerite, guia)? — o clipe fica âmbar. */
export const faltaDocumento = (c: CodigoPronto | null): boolean => !!c && (partesDoPronto(c) ?? []).some(ehDoDocumento);
/** Falta o MEIO (boleto, chave, dados, forma)? */
export const faltaMeio = (c: CodigoPronto | null): boolean =>
  !!c && (partesDoPronto(c) ?? []).some((p) => !ehDoDocumento(p) && p.startsWith('falta'));

/* o que falta, em palavra: as que são "coisa" entram em "falta X e Y"; as que são "gesto" vão inteiras.
   PAGAR-O-QUE-FALTA-01 D1 (Gabriel 05/12): a chave Pix e os dados bancários são "coisa" — "falta chave Pix", "falta dados bancários" (eram os
   gestos "cadastrar …"); o botão de resolver continua "Cadastrar chave Pix" (`ACAO`). */
const COISA: Partial<Record<ParteDoPronto, string>> = {
  falta_nota: 'NF', falta_recibo: 'recibo', falta_holerite: 'holerite', falta_guia: 'guia', falta_nota_ou_guia: 'NF ou guia', falta_boleto: 'boleto',
  falta_nota_ou_recibo: 'NF ou recibo', falta_chave: 'chave Pix', falta_dados_bancarios: 'dados bancários',
};
const GESTO: Partial<Record<ParteDoPronto, string>> = {
  falta_forma: 'escolher a forma de pagamento',
  falta_outro: 'forma sem regra: escolha boleto, Pix, TED, cartão, débito ou dinheiro',
};
const documentoPrimeiro = (partes: readonly ParteDoPronto[]): ParteDoPronto[] =>
  [...partes.filter(ehDoDocumento), ...partes.filter((p) => !ehDoDocumento(p))];

/** Só o DOCUMENTO que falta, para o clipe ("falta NF"); nulo = o documento está em ordem (ou a linha não tem ponto). */
export function faltaDoDocumentoDaLinha(linha: object): string | null {
  const c = codigoProntoDaLinha(linha);
  const doc = (partesDoPronto(c) ?? []).find(ehDoDocumento);
  return doc ? `falta ${COISA[doc] ?? 'o documento'}` : null;
}
/** O "Sem NF" gravado na linha (D2c): o motivo; nulo = não marcado. */
export function semNfDaLinha(linha: object): string | null {
  const em = Reflect.get(linha, 'sem_nf_em');
  const motivo = Reflect.get(linha, 'sem_nf_motivo');
  if (typeof em !== 'string' || !em) return null;
  return typeof motivo === 'string' && motivo.trim() ? motivo.trim() : 'sem motivo';
}

/** O que falta, curto ("falta NF e boleto" · "falta NF · cadastrar chave Pix"); nada falta = "". */
export function oQueFalta(c: CodigoPronto): string {
  const ordenadas = documentoPrimeiro(partesDoPronto(c) ?? []);
  const coisas = ordenadas.map((p) => COISA[p]).filter((x): x is string => !!x);
  const gestos = ordenadas.map((p) => GESTO[p]).filter((x): x is string => !!x);
  return [coisas.length ? `falta ${coisas.join(' e ')}` : '', ...gestos].filter(Boolean).join(' · ');
}

const diaUTC = (d: string): number => Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)));
/** "vence hoje" · "vence amanhã" · "vence em 2 dias" · "venceu há 3 dias" (datas aaaa-mm-dd; sem vencimento = ""). */
export function prazoDoVencimento(vencimento: string | null | undefined, hoje: string): string {
  if (!vencimento || !/^\d{4}-\d{2}-\d{2}/.test(vencimento) || !/^\d{4}-\d{2}-\d{2}/.test(hoje)) return '';
  const d = Math.round((diaUTC(vencimento) - diaUTC(hoje)) / 86_400_000);
  if (d === 0) return 'vence hoje';
  if (d === 1) return 'vence amanhã';
  if (d > 1) return `vence em ${d} dias`;
  return d === -1 ? 'venceu ontem' : `venceu há ${-d} dias`;
}

/** A DICA de passar o mouse no ponto (uma linha): "pronto para pagar" · "previsão — confirmar o valor" · "vence em 2 dias · falta NF e boleto". */
export function dicaDoPronto(c: CodigoPronto, cor: CorPronto | null, vencimento: string | null | undefined, hoje: string): string {
  if (ehPrevisao(c)) return 'previsão — confirmar o valor';
  if (ehPronto(c)) return 'pronto para pagar';
  const falta = oQueFalta(c);
  const prazo = cor === 'vermelho' ? prazoDoVencimento(vencimento, hoje) : '';
  return prazo ? `${prazo} · ${falta}` : falta;
}

/** O que o ponto diz no `title` (FIN-PRONTO-PAGAR-01): a 1ª linha, a forma e o que conta. */
export function fraseDoPronto(c: CodigoPronto, forma: string | null): string {
  const motivo: Partial<Record<ParteDoPronto, string>> = {
    pronto_boleto: 'boleto ligado ou anexado',
    nada_a_fazer: 'pago na fatura/débito: nada a fazer aqui',
    pronto_dados_lancamento: 'dados de pagamento no próprio lançamento',
    pronto_chave_cadastro: 'PIX: chave do cadastro do fornecedor',
    pronto_dados_bancarios: 'TED: banco, agência e conta do cadastro',
    pronto_guia: 'guia anexada (paga e vale como documento)',
  };
  if (ehPrevisao(c)) return ['Previsão — confirmar o valor', `Forma: ${forma ?? 'em branco'}`].join('\n');
  const partes = partesDoPronto(c) ?? [];
  const pronto = ehPronto(c);
  const linhas = [pronto ? 'Pronto para pagar' : 'Falta algo para pagar', `Forma: ${forma ?? 'em branco'}`,
    pronto ? partes.map((p) => motivo[p] ?? '').filter(Boolean).join(' · ') : oQueFalta(c)];
  if (!pronto) linhas.push('Clique para ver o que falta e resolver.');
  return linhas.join('\n');
}

/** Uma linha do minimodal do ponto: o PAGAMENTO (o meio) e o DOCUMENTO, cada um ✓ ou ✗ com o detalhe. */
export interface ItemDoPronto { ok: boolean; rotulo: 'Pagamento' | 'Documento'; detalhe: string }
const MEIO_PRONTO: Partial<Record<ParteDoPronto, string>> = {
  pronto_boleto: 'boleto ligado ou anexado', nada_a_fazer: 'pago na fatura/débito', pronto_dados_lancamento: 'dados no próprio lançamento',
  pronto_chave_cadastro: 'chave Pix do cadastro', pronto_dados_bancarios: 'banco, agência e conta do cadastro',
  pronto_guia: 'guia anexada',
};
/** Os dois itens (previsão = nenhum: ainda não se confere). `semNfMotivo` = o motivo gravado do "Sem NF" (o documento conta em ordem). */
export function itensDoPronto(c: CodigoPronto, semNfMotivo: string | null | undefined): ItemDoPronto[] {
  if (ehPrevisao(c)) return [];
  const partes = partesDoPronto(c) ?? [];
  const meio = partes.find((p) => !ehDoDocumento(p));
  const doc = partes.find(ehDoDocumento);
  const pagamento: ItemDoPronto = meio && meio.startsWith('falta')
    ? { ok: false, rotulo: 'Pagamento', detalhe: COISA[meio] ? `falta ${COISA[meio]}` : (GESTO[meio] ?? 'falta o pagamento') }
    : { ok: true, rotulo: 'Pagamento', detalhe: (meio && MEIO_PRONTO[meio]) || 'em ordem' };
  const documento: ItemDoPronto = doc
    ? { ok: false, rotulo: 'Documento', detalhe: `falta ${COISA[doc] ?? 'o documento'}` }
    : { ok: true, rotulo: 'Documento', detalhe: semNfMotivo ? `Sem NF · ${semNfMotivo}` : 'em ordem' };
  return [pagamento, documento];
}

/** Um botão de resolver do minimodal do ponto: abre o lançamento na aba que resolve, ou marca "Sem NF". */
export interface AcaoDoPronto { rotulo: string; vai: 'documentos' | 'pagamento' | 'sem_nf' }
const ACAO: Partial<Record<ParteDoPronto, AcaoDoPronto>> = {
  falta_nota: { rotulo: 'Anexar NF', vai: 'documentos' }, falta_recibo: { rotulo: 'Anexar recibo', vai: 'documentos' },
  falta_holerite: { rotulo: 'Anexar holerite', vai: 'documentos' }, falta_guia: { rotulo: 'Anexar guia', vai: 'documentos' },
  falta_nota_ou_guia: { rotulo: 'Anexar NF ou guia', vai: 'documentos' }, falta_boleto: { rotulo: 'Anexar boleto', vai: 'documentos' },
  falta_nota_ou_recibo: { rotulo: 'Anexar NF ou recibo', vai: 'documentos' },
  falta_chave: { rotulo: 'Cadastrar chave Pix', vai: 'pagamento' }, falta_dados_bancarios: { rotulo: 'Cadastrar dados bancários', vai: 'pagamento' },
  falta_forma: { rotulo: 'Escolher a forma', vai: 'pagamento' }, falta_outro: { rotulo: 'Escolher a forma', vai: 'pagamento' },
};
/** D2c (Gabriel 07:59): "Sem NF" só onde a conta pede NF ou recibo — nunca automático (quem marca + motivo). */
const ACEITA_SEM_NF: readonly ParteDoPronto[] = ['falta_nota', 'falta_recibo', 'falta_nota_ou_guia', 'falta_nota_ou_recibo'];
/** Os botões do minimodal, o documento primeiro; "Sem NF…" por último, quando cabe. */
export function acoesDoPronto(c: CodigoPronto): AcaoDoPronto[] {
  const partes = partesDoPronto(c) ?? [];
  const acoes = documentoPrimeiro(partes).map((p) => ACAO[p]).filter((x): x is AcaoDoPronto => !!x);
  if (partes.some((p) => ACEITA_SEM_NF.includes(p))) acoes.push({ rotulo: 'Sem NF…', vai: 'sem_nf' });
  return acoes;
}

/** A contagem do recorte (o seletor e os totais): do recorte SEM o filtro de pagamento — não encolhe ao escolher. */
export interface ResumoPronto {
  prontos: number; prontosValor: number; faltando: number; faltandoValor: number;
  /** FIN-PRONTO-PAGAR-02: os previstos (fora de Prontos e de Faltando); nulo = a resposta não trouxe (nunca zero inventado). */
  previsao: number | null; previsaoValor: number | null;
  /** PAGAR-O-QUE-FALTA-01 D5 (lote 113900): quantos dos que faltam pedem cada coisa; o DOCUMENTO não vem (D5 ajustado: "NF: ver" liga o
   *  filtro). Nulo = a resposta não trouxe. */
  faltas: { boleto: number; chave: number; dados: number; forma: number } | null;
}
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
/** Lê `pronto_pagar` da resposta da página; ausente ou torto = nulo (a tela mostra "—", nunca zeros inventados). */
export function lerResumoPronto(v: unknown): ResumoPronto | null {
  if (v === null || typeof v !== 'object' || Array.isArray(v)) return null;
  const prontos = num(Reflect.get(v, 'prontos')), prontosValor = num(Reflect.get(v, 'prontos_valor'));
  const faltando = num(Reflect.get(v, 'faltando')), faltandoValor = num(Reflect.get(v, 'faltando_valor'));
  if (prontos === null || prontosValor === null || faltando === null || faltandoValor === null) return null;
  const fl = Reflect.get(v, 'faltas');
  const f = fl !== null && typeof fl === 'object' && !Array.isArray(fl)
    ? { boleto: num(Reflect.get(fl, 'boleto')), chave: num(Reflect.get(fl, 'chave')), dados: num(Reflect.get(fl, 'dados')), forma: num(Reflect.get(fl, 'forma')) } : null;
  const faltas = f && f.boleto !== null && f.chave !== null && f.dados !== null && f.forma !== null
    ? { boleto: f.boleto, chave: f.chave, dados: f.dados, forma: f.forma } : null;
  return { prontos, prontosValor, faltando, faltandoValor, previsao: num(Reflect.get(v, 'previsao')), previsaoValor: num(Reflect.get(v, 'previsao_valor')), faltas };
}

export const FILTROS_PRONTO = ['todos', 'prontos', 'faltando', 'falta_boleto', 'falta_documento', 'falta_chave', 'falta_dados', 'falta_forma'] as const;
export type FiltroPronto = (typeof FILTROS_PRONTO)[number];
/** PAGAR-O-QUE-FALTA-01 D2 — "Falta para pagar: …" (o banco filtra: lote 113900; a CPR filtra o MESMO código na tela, `casaFaltaParaPagar`) */
export const ROTULO_DO_FILTRO_PRONTO: Record<FiltroPronto, string> = {
  todos: 'Todos', prontos: 'Prontos', faltando: 'Faltando', falta_boleto: 'Falta boleto', falta_documento: 'Falta NF/recibo/guia',
  falta_chave: 'Falta chave Pix', falta_dados: 'Falta dados bancários', falta_forma: 'Falta a forma',
};
const PARTES_DO_FILTRO: Record<Exclude<FiltroPronto, 'todos' | 'prontos' | 'faltando'>, readonly ParteDoPronto[]> = {
  falta_boleto: ['falta_boleto'], falta_documento: [...CODIGOS_DO_DOCUMENTO], falta_chave: ['falta_chave'],
  falta_dados: ['falta_dados_bancarios'], falta_forma: ['falta_forma', 'falta_outro'],
};
/** O código casa o filtro? — o ESPELHO da regra do lote 113900 (a mesma lista de partes), para a CPR, que filtra na tela. */
export function casaFaltaParaPagar(c: CodigoPronto | null, f: FiltroPronto): boolean {
  if (f === 'todos') return true;
  if (!c) return false;
  if (f === 'prontos') return ehPronto(c);
  if (f === 'faltando') return c.startsWith('falta');
  const partes = partesDoPronto(c) ?? [];
  return partes.some((p) => PARTES_DO_FILTRO[f].includes(p));
}

/** PAGAR-O-QUE-FALTA-01 D3/D4 — a linha "Para pagar": ✓/✗ do documento e do pagamento, na MESMA frase da bolinha (o código do banco).
 *  `documento` = o nome do que comprova, quando quem chama sabe (o popover: "NF"); sem ele, "documento". Previsto = só a frase cinza. */
export interface ParaPagar { pronto: boolean; previsao: boolean; itens: { ok: boolean; texto: string }[]; acao: AcaoDoPronto | null }
export function paraPagar(c: CodigoPronto, semNfMotivo: string | null | undefined, documento?: string | null): ParaPagar {
  if (ehPrevisao(c)) return { pronto: false, previsao: true, itens: [{ ok: false, texto: 'previsão — confirmar o valor' }], acao: null };
  if (ehPronto(c)) return { pronto: true, previsao: false, itens: [{ ok: true, texto: 'pronto para pagar' }], acao: null };
  const [pag, doc] = itensDoPronto(c, semNfMotivo);
  const itens = [
    doc.ok ? { ok: true, texto: semNfMotivo ? 'Sem NF' : (documento || 'documento') } : { ok: false, texto: doc.detalhe },
    pag.ok ? { ok: true, texto: 'pagamento' } : { ok: false, texto: pag.detalhe },
  ];
  return { pronto: false, previsao: false, itens, acao: acoesDoPronto(c)[0] ?? null };
}
/** A linha em texto ("✓ NF · ✗ falta boleto"), para o `title` e a CPR. */
export const textoParaPagar = (p: ParaPagar): string =>
  p.previsao || p.pronto ? p.itens[0].texto : p.itens.map((i) => `${i.ok ? '✓' : '✗'} ${i.texto}`).join(' · ');

/**
 * FIN-PRONTO-PAGAR-01 PR B (Gabriel 24/11 09:01) — a SIGLA da coluna Forma: Bol · Pix · DA (débito automático) · TED · Créd (cartão de
 * crédito) · Déb (débito: cartão de débito / débito em conta) · Din · Out · "—" sem forma. "Cart" não existe. Cobre as 8 formas de
 * `FORMAS_PAGAMENTO_V2` e as grafias antigas da coluna (texto livre: "PIX/Transferência Bancária", "Cartão de Credito", "Débito em Conta"…).
 */
export function siglaDaForma(forma: string | null | undefined): string {
  const f = (forma ?? '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  if (!f) return '—';
  if (f.includes('boleto')) return 'Bol';
  if (f.includes('pix')) return 'Pix';
  if (f.includes('automatico')) return 'DA';
  if (f.includes('debito')) return 'Déb';
  if (f.includes('credito') || f.includes('cartao')) return 'Créd';
  if (f.includes('ted') || f.includes('transf') || f === 'doc') return 'TED';
  if (f.includes('dinheiro')) return 'Din';
  return 'Out';
}
