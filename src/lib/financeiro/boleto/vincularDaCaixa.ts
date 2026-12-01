/**
 * CAIXA-VINCULAR-01 (mock aprovado pelo Gabriel 28/11 06:03) — a REGRA do "Vincular a um lançamento…" da Caixa de entrada. PURA.
 * O que foi lido no arquivo (valor, vencimento, CPF/CNPJ e nome do beneficiário) × os lançamentos de SAÍDA a pagar E já pagos:
 *   · o "por quê" de cada candidato (mesmo CNPJ / raiz / nome · valor exato ou a diferença · dias do vencimento);
 *   · os "Mais prováveis" (mesmo beneficiário, valor até 10% e vencimento até 10 dias) no topo, NUNCA escolhidos sozinhos;
 *   · a sugestão ÚNICA para o "Anexar" num clique da linha: UM só candidato com o mesmo beneficiário, valor EXATO e até 10 dias.
 *     Dois iguais (a ST Repro com 550,00 duas vezes) = nenhuma única: a escolha vai para o modal.
 * Valor com diferença (juros, multa, desconto) só SUGERE, nunca vai para o clique.
 */
import { normalizarParaBusca } from '@/lib/texto/busca';

export const JANELA_DIAS = 10;
export const FOLGA_DE_VALOR = 0.10;
const MEIO_CENTAVO = 0.005;
const DIA = 86_400_000;

export interface LidoParaVincular {
  valor: number | null;
  vencimento: string | null;
  /** CPF/CNPJ do beneficiário (só dígitos ou com máscara); null = não lido */
  documento: string | null;
  nome: string | null;
  /** Chat 29/11 10:30 (Berrante 19954): o nº do documento que o arquivo traz (o nome "BOLETO19954.PDF", a leitura) — casa com o nº da NF */
  numeroDoc?: string | null;
  /** CAIXA-DANFSE-01 / energia (Gabriel 01/12, Elektro): os números da UNIDADE da fatura (a UC e a instalação) — o lançamento da conta de
   *  energia os cita na DESCRIÇÃO ("Energia UC-2.373.581.045-06", "Energia - UC 32646496"): casa por eles, de qualquer jeito escritos */
  uc?: readonly string[] | null;
}
export type SituacaoDoLancamento = 'a_pagar' | 'pago';
export interface LancamentoParaVincular {
  id: string;
  descricao: string | null;
  fornecedor: string | null;
  documento: string | null;
  valor: number;
  vencimento: string | null;
  pagamento: string | null;
  status: string;
  conta: string | null;
  /** o nº do documento do lançamento ("000.019.954") */
  numeroDocumento?: string | null;
  /** o fornecedor (o "ganha o CNPJ" do documento manda) */
  fornecedorId?: string | null;
  /** Chat 30/11 07:37 (NF 763.364): a competência, a NF DA COMPRA (de qualquer irmã do parcelamento; a mesma fonte do bd155255) e a parcela k/N */
  competencia?: string | null;
  financiamentoId?: string | null;
  nf?: string | null;
  parcela?: { k: number; n: number; soma: number } | null;
  /** STATUS-COR-UNICA-01 (Chat 01/12 08:40): a coluna Faz. (o código; o nome no title) e o conciliado (o selo do Financeiro) */
  fazendaCodigo?: string | null;
  fazendaNome?: string | null;
  conciliado?: boolean;
}
export type Beneficiario = 'cnpj' | 'raiz' | 'nome' | null;
export interface Candidato extends LancamentoParaVincular {
  beneficiario: Beneficiario;
  difValor: number | null;
  difDias: number | null;
  exato: boolean;
  provavel: boolean;
  /** o nº do documento do arquivo casou com o do lançamento */
  porDocumento?: boolean;
  porque: string;
}

const soDigitos = (s: string | null | undefined) => (s ?? '').replace(/\D/g, '');
const valorBR = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const dataBR = (iso: string | null | undefined) => (iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '—');
const dias = (a: string, b: string) => Math.round((Date.parse(`${a.slice(0, 10)}T12:00:00Z`) - Date.parse(`${b.slice(0, 10)}T12:00:00Z`)) / DIA);

export const situacaoDe = (status: string): SituacaoDoLancamento => (status === 'realizado' || status === 'conciliado' ? 'pago' : 'a_pagar');

/** o nº do documento: os mesmos dígitos sem os zeros à esquerda ("19954" = "000.019.954"); vazio ou curto (< 3) nunca casa */
export function mesmoNumero(a: string | null | undefined, b: string | null | undefined): boolean {
  const x = soDigitos(a).replace(/^0+/, '');
  const y = soDigitos(b).replace(/^0+/, '');
  return x.length >= 3 && x === y;
}
/** o nº que o NOME do arquivo traz ("BOLETO19954.PDF" → "19954"; "NF_000123.pdf" → "123"); sem um grupo de 3 a 9 dígitos = null */
export function numeroDoNomeDoArquivo(nome: string | null | undefined): string | null {
  const grupos = (nome ?? '').replace(/\.[a-z]{3,4}$/i, '').match(/\d{3,9}/g) ?? [];
  const d = grupos.length === 1 ? grupos[0].replace(/^0+/, '') : null;
  return d && d.length >= 3 ? d : null;
}

/** o mesmo beneficiário: o CPF/CNPJ inteiro, a raiz do CNPJ (outra filial) ou, sem documento dos dois lados, o nome */
export function mesmoBeneficiario(lido: LidoParaVincular, l: LancamentoParaVincular): Beneficiario {
  const a = soDigitos(lido.documento);
  const b = soDigitos(l.documento);
  if (a && b) {
    if (a === b) return 'cnpj';
    if (a.length === 14 && b.length === 14 && a.slice(0, 8) === b.slice(0, 8)) return 'raiz';
    return null;
  }
  const n1 = normalizarParaBusca(lido.nome);
  const n2 = normalizarParaBusca(l.fornecedor);
  if (!n1 || !n2) return null;
  if (n1 === n2) return 'nome';
  const p1 = n1.split(' ')[0] ?? '';
  const p2 = n2.split(' ')[0] ?? '';
  return (p1.length >= 3 && n2.startsWith(p1)) || (p2.length >= 3 && n1.startsWith(p2)) ? 'nome' : null;
}

const ROTULO_DO_BENEFICIARIO: Record<Exclude<Beneficiario, null>, string> = { cnpj: 'mesmo CNPJ', raiz: 'mesma raiz do CNPJ', nome: 'mesmo nome' };

/** a nota do arquivo é a compra INTEIRA deste lançamento: o valor lido = a soma das N parcelas (1 centavo de folga por parcela) */
export function notaDaCompraInteira(lido: Pick<LidoParaVincular, 'valor'>, l: Pick<LancamentoParaVincular, 'parcela'>): boolean {
  return !!l.parcela && l.parcela.n > 1 && lido.valor != null && Math.abs(l.parcela.soma - lido.valor) <= 0.01 * l.parcela.n + MEIO_CENTAVO;
}
export function avaliar(lido: LidoParaVincular, l: LancamentoParaVincular, termo?: string | null): Candidato {
  const beneficiario = mesmoBeneficiario(lido, l);
  const porUc = ucNaDescricao(lido, l);
  /* Chat 30/11 07:37 (NF 763.364 = 5 × 330,40): a NOTA INTEIRA se compara com a SOMA das parcelas da compra, nunca com a parcela sozinha */
  const daCompraInteira = notaDaCompraInteira(lido, l);
  const difValor = lido.valor == null ? null : daCompraInteira ? 0 : Math.round((Math.abs(l.valor) - lido.valor) * 100) / 100;
  const difDias = lido.vencimento && l.vencimento ? dias(l.vencimento, lido.vencimento) : null;
  const valorExato = difValor != null && Math.abs(difValor) <= MEIO_CENTAVO;
  const valorPerto = difValor != null && lido.valor != null && lido.valor > 0 && Math.abs(difValor) <= lido.valor * FOLGA_DE_VALOR + MEIO_CENTAVO;
  const naJanela = difDias != null && Math.abs(difDias) <= JANELA_DIAS;
  /* a UC da fatura na descrição do lançamento é EXATO no mês (±10 d) mesmo com o valor ainda estimado (o previsto da conta de energia) */
  const exato = (!!beneficiario && valorExato && naJanela) || (!!porUc && naJanela);
  /* o nº do documento do arquivo = o nº do documento do lançamento (sem zeros e pontos): provável mesmo sem a leitura do valor */
  /* o nº da NF da COMPRA (de qualquer irmã) também confere — e vale mais que valor e data */
  const porDocumento = mesmoNumero(lido.numeroDoc, l.numeroDocumento) || mesmoNumero(lido.numeroDoc, l.nf);
  /* Chat 11:16 (2): VALOR EXATO + o fornecedor/descrição que bate com o que o operador digitou (a guia da Vivo sem CNPJ lido) também é provável */
  const casaTermo = !!termo && normalizarParaBusca(termo).split(' ').filter((p) => p.length >= 3)
    .some((p) => normalizarParaBusca(`${l.fornecedor ?? ''} ${l.descricao ?? ''}`).includes(p));
  const provavel = (!!beneficiario && valorPerto && naJanela) || porDocumento || (valorExato && casaTermo) || !!porUc;
  const partes: string[] = [];
  if (porUc) partes.push(`UC ${porUc} na descrição`);
  if (porDocumento) partes.push(`nº do documento ${soDigitos(lido.numeroDoc).replace(/^0+/, '')} = ${l.nf ?? l.numeroDocumento}`);
  if (daCompraInteira && l.parcela) partes.push(`NF = ${l.parcela.n} × ${valorBR(Math.abs(l.valor))}`);
  /* Chat 11:16 (3): sem o CNPJ lido NÃO é "outro fornecedor" — é "fornecedor não lido no documento"; "outro" só com o CNPJ lido diferente */
  partes.push(beneficiario ? ROTULO_DO_BENEFICIARIO[beneficiario]
    : !soDigitos(lido.documento) ? 'fornecedor não lido no documento' : soDigitos(l.documento) ? 'outro CNPJ' : 'outro fornecedor');
  if (casaTermo && !beneficiario) partes.push('fornecedor da busca');
  if (valorExato) partes.push('valor exato');
  else if (valorPerto && difValor != null) partes.push(`valor ${difValor > 0 ? '+' : '−'}${valorBR(Math.abs(difValor))}`);
  if (difDias != null) partes.push(naJanela ? (difDias === 0 ? 'mesmo dia' : `${difDias > 0 ? '+' : '−'}${Math.abs(difDias)} d`) : `fora dos ±${JANELA_DIAS} dias`);
  return { ...l, beneficiario, difValor, difDias, exato, provavel, porDocumento, porque: partes.join(' · ') };
}

/** a UC/instalação da fatura que a descrição do lançamento cita (só os dígitos, ≥ 6: "UC-2.373.581.045-06" = "237358104506"); null = nenhuma */
export function ucNaDescricao(lido: Pick<LidoParaVincular, 'uc'>, l: Pick<LancamentoParaVincular, 'descricao'>): string | null {
  const desc = soDigitos(l.descricao);
  return (lido.uc ?? []).find((u) => { const d = soDigitos(u); return d.length >= 6 && desc.includes(d); }) ?? null;
}

const ordem = (a: Candidato, b: Candidato) =>
  Number(b.exato) - Number(a.exato) || Number(b.provavel) - Number(a.provavel) || Number(!!b.beneficiario) - Number(!!a.beneficiario)
  || Math.abs(a.difValor ?? 1e12) - Math.abs(b.difValor ?? 1e12) || Math.abs(a.difDias ?? 1e6) - Math.abs(b.difDias ?? 1e6) || a.id.localeCompare(b.id);

/** os candidatos do modal: "Mais prováveis" no topo (nenhum escolhido), os outros do filtro depois */
export function ordenarCandidatos(lido: LidoParaVincular, ls: readonly LancamentoParaVincular[], termo?: string | null, hoje?: string): { maisProvaveis: Candidato[]; outros: Candidato[] } {
  const todos = ls.map((l) => avaliar(lido, l, termo)).sort(ordem);
  /* Chat 11:16 (1): "os outros" SEMPRE em ordem CRONOLÓGICA do vencimento (crescente); a proximidade só decide os Mais prováveis (o mais perto
     primeiro) e onde a lista abre (`maisPertoDe`) */
  const ref = (lido.vencimento ?? hoje ?? '').slice(0, 10);
  const dist = (c: Candidato) => (c.vencimento && ref ? Math.abs(dias(c.vencimento, ref)) : 1e6);
  const provaveis = todos.filter((c) => c.provavel);
  const maisProvaveis = provaveis.some((c) => c.exato) ? provaveis : [...provaveis].sort((a, b) => dist(a) - dist(b) || ordem(a, b));
  return { maisProvaveis, outros: cronologica(todos.filter((c) => !c.provavel)) };
}
/** vencimento crescente (sem vencimento no fim), desempate pelo id */
export const cronologica = <T extends { vencimento: string | null; id: string }>(cs: readonly T[]): T[] =>
  [...cs].sort((a, b) => (a.vencimento ?? '9999').localeCompare(b.vencimento ?? '9999') || a.id.localeCompare(b.id));
/** o id da linha de vencimento mais perto da data (o documento ou hoje): onde a lista abre, destacada */
export function maisPertoDe(cs: readonly { vencimento: string | null; id: string }[], data: string): string | null {
  let melhor: { id: string; d: number } | null = null;
  for (const c of cs) {
    if (!c.vencimento) continue;
    const d = Math.abs(dias(c.vencimento, data.slice(0, 10)));
    if (!melhor || d < melhor.d) melhor = { id: c.id, d };
  }
  return melhor?.id ?? null;
}

/** o "Anexar" num clique: SÓ quando há UM candidato exato (mesmo beneficiário, valor exato, até 10 dias). Dois = nenhum. */
export function sugestaoUnica(lido: LidoParaVincular, ls: readonly LancamentoParaVincular[]): Candidato | null {
  const exatos = ls.map((l) => avaliar(lido, l)).filter((c) => c.exato);
  return exatos.length === 1 ? exatos[0] : null;
}

/** a melhor sugestão para MOSTRAR na linha (pode ter diferença de valor: só aparece, nunca vai ao clique) */
export function melhorSugestao(lido: LidoParaVincular, ls: readonly LancamentoParaVincular[]): Candidato | null {
  return ordenarCandidatos(lido, ls).maisProvaveis[0] ?? null;
}

/** até aqui a diferença é de centavos (arredondamento do boleto): o selo diz "valor exato (centavos …)", nunca "valor difere" */
export const CENTAVOS_EXATO = 0.05;
/** a linha da Caixa mostra PARA ONDE vai: o selo (pago em / a pagar), o lançamento e o porquê inteiro no title */
export function fraseDaSugestao(c: Candidato): { selo: string; tom: 'ok' | 'ambar'; texto: string; titulo: string } {
  const pago = situacaoDe(c.status) === 'pago';
  const selo = c.exato ? (pago ? `pago ${dataBR(c.pagamento ?? c.vencimento)}` : `a pagar ${dataBR(c.vencimento)}`)
    : c.porDocumento && c.difValor == null ? `nº doc ${c.numeroDocumento ?? ''}`
      /* Chat 01/12 08:52 (3): diferença 0,00 é valor EXATO (o "não exato" é outro critério: o CNPJ do FIDC, a data) — nunca "valor difere R$ 0,00";
         até R$ 0,05 também, com a nota dos centavos */
      : c.difValor != null && Math.abs(c.difValor) <= MEIO_CENTAVO ? 'valor exato'
        : c.difValor != null && Math.abs(c.difValor) <= CENTAVOS_EXATO ? `valor exato (centavos R$ ${valorBR(Math.abs(c.difValor))})`
          : fraseDaDiferenca(c.difValor, Math.abs(c.valor) - (c.difValor ?? 0));
  const texto = `${valorBR(Math.abs(c.valor))} · ${c.descricao ?? c.fornecedor ?? 'lançamento'}`;
  /* o title começa pelo que a célula mostra (selo + texto) e completa: quem corta com "…" tem o texto inteiro no title */
  const titulo = [selo, texto, c.fornecedor, `venc ${dataBR(c.vencimento)}`, pago ? `pago em ${dataBR(c.pagamento)}` : c.status, c.conta, c.porque]
    .filter(Boolean).join(' · ');
  return { selo, tom: c.exato ? 'ok' : 'ambar', texto, titulo };
}

export interface FiltrosDoVincular {
  busca: string;
  /** o fornecedor do filtro (o nome lido; vazio = todos) */
  fornecedor: string;
  valorDe: number | null; valorAte: number | null;
  de: string | null; ate: string | null;
  situacao: 'todos' | SituacaoDoLancamento;
  contaId: string | null;
}
const somaDias = (iso: string, n: number) => new Date(Date.parse(`${iso.slice(0, 10)}T12:00:00Z`) + n * DIA).toISOString().slice(0, 10);

/** os filtros com que o modal abre: o valor ±10%, o vencimento ±10 dias, todos os status. SEM o CPF/CNPJ do beneficiário (a guia da
 *  Receita Federal, o DARF) o valor NÃO filtra (Chat 08:12: a guia do INSS de 3.121,00 tem de achar o E-Social/INSS do mês mesmo com valor
 *  diferente) — só o período. */
export function filtrosIniciais(lido: LidoParaVincular): FiltrosDoVincular {
  const v = lido.documento && lido.documento.replace(/\D/g, '') ? lido.valor : null;
  return {
    busca: '', fornecedor: '',
    valorDe: v != null && v > 0 ? Math.round(v * (1 - FOLGA_DE_VALOR) * 100) / 100 : null,
    valorAte: v != null && v > 0 ? Math.round(v * (1 + FOLGA_DE_VALOR) * 100) / 100 : null,
    de: lido.vencimento ? somaDias(lido.vencimento, -JANELA_DIAS) : null,
    ate: lido.vencimento ? somaDias(lido.vencimento, JANELA_DIAS) : null,
    /* Chat 29/11 10:27: abre em A PAGAR (pagos só se o operador pedir) */
    situacao: 'a_pagar', contaId: null,
  };
}

/** os filtros que o banco não faz (texto, fornecedor, situação): aplicados aqui, sem acento */
export function filtrarNaTela(ls: readonly LancamentoParaVincular[], f: Pick<FiltrosDoVincular, 'busca' | 'fornecedor' | 'situacao'>): LancamentoParaVincular[] {
  const b = normalizarParaBusca(f.busca);
  const fo = normalizarParaBusca(f.fornecedor);
  return ls.filter((l) =>
    (f.situacao === 'todos' || situacaoDe(l.status) === f.situacao)
    && (!fo || normalizarParaBusca(l.fornecedor).includes(fo))
    && (!b || normalizarParaBusca(`${l.fornecedor ?? ''} ${l.descricao ?? ''}`).includes(b)));
}

/** o "O que virou" da linha 'vinculado' em Resolvidos (fica aqui, fora do leitor da Caixa: mudar o leitor pede versão nova) */
export function virouDoVinculado(d: { descricao: string | null; valor: number | null } | null | undefined): { selo: null; texto: string; guardadoId: null } {
  return { selo: null, texto: d?.descricao ? `anexado a ${d.descricao}${d.valor != null ? ` · ${valorBR(Math.abs(d.valor))}` : ''}` : 'anexado a um lançamento', guardadoId: null };
}

/** "valor difere 5%" — e, quando o % arredonda a zero (Gabriel 09:04: "valor difere 0%" com R$ 0,01), o valor: "valor difere R$ 0,01" */
export function fraseDaDiferenca(dif: number | null, base: number): string {
  if (dif == null || !base) return 'valor difere';
  const pct = Math.round(Math.abs(dif / base) * 1000) / 10;
  return pct >= 0.1 ? `valor difere ${pct.toLocaleString('pt-BR')}%` : `valor difere R$ ${valorBR(Math.abs(dif))}`;
}

/** As diferenças entre o que foi LIDO no arquivo e o ALVO (o minicard e a confirmação as destacam) */
export function diferencasDoAlvo(lido: LidoParaVincular, alvo: LancamentoParaVincular): string[] {
  const c = avaliar(lido, alvo);
  const out: string[] = [];
  if (c.difValor != null && Math.abs(c.difValor) > MEIO_CENTAVO && lido.valor != null) {
    out.push(`${fraseDaDiferenca(c.difValor, lido.valor)}: arquivo ${valorBR(lido.valor)} × lançamento ${valorBR(Math.abs(alvo.valor))}`);
  }
  if (c.difDias != null && c.difDias !== 0) out.push(`vencimento difere ${Math.abs(c.difDias)} d: arquivo ${dataBR(lido.vencimento)} × lançamento ${dataBR(alvo.vencimento)}`);
  if (!c.beneficiario && (lido.documento || lido.nome)) out.push(`fornecedor diferente: arquivo ${lido.nome ?? '—'} × lançamento ${alvo.fornecedor ?? '—'}`);
  return out;
}

/** Chat 29/11 10:27 — "os outros do filtro" pela PROXIMIDADE: do vencimento lido (ou de hoje, se não leu) e, empatado, do valor lido */
export function pelaProximidade(cs: readonly Candidato[], lido: LidoParaVincular, hoje: string): Candidato[] {
  const ref = (lido.vencimento ?? hoje).slice(0, 10);
  const dist = (c: Candidato) => (c.vencimento ? Math.abs(dias(c.vencimento, ref)) : 1e6);
  const dv = (c: Candidato) => (lido.valor != null ? Math.abs(Math.abs(c.valor) - lido.valor) : 0);
  return [...cs].sort((a, b) => dist(a) - dist(b) || dv(a) - dv(b) || a.id.localeCompare(b.id));
}
/** o arquivo não deu nada para casar (PDF escaneado, sem linha digitável): o modal diz isso e foca a busca */
export const semLeitura = (l: LidoParaVincular) => l.valor == null && !l.vencimento && !(l.documento && l.documento.replace(/\D/g, ''));

/** PADRÃO-UI §3 (11:20): o "Por quê" do candidato em MOTIVOS (os ícones da casa; a frase inteira de cada um no title) */
export interface MotivoDoCandidato { chave: 'valor' | 'numero' | 'fornecedor' | 'vencimento' | 'outro_fornecedor' | 'nao_lido' | 'parcela'; tom: 'bate' | 'difere' | 'neutro'; frase: string }
export function motivosDoCandidato(c: Candidato, lido: LidoParaVincular): MotivoDoCandidato[] {
  const out: MotivoDoCandidato[] = [];
  if (c.porDocumento) out.push({ chave: 'numero', tom: 'bate', frase: `nº do documento ${soDigitos(lido.numeroDoc).replace(/^0+/, '')} = ${c.numeroDocumento ?? ''}` });
  const uc = ucNaDescricao(lido, c);
  if (uc) out.push({ chave: 'numero', tom: 'bate', frase: `UC ${uc} na descrição do lançamento` });
  if (c.beneficiario) out.push({ chave: 'fornecedor', tom: 'bate', frase: ROTULO_DO_BENEFICIARIO[c.beneficiario] });
  else if (!soDigitos(lido.documento)) {
    out.push({ chave: 'nao_lido', tom: 'neutro', frase: 'fornecedor não lido no documento' });
    if (c.porque.includes('fornecedor da busca')) out.push({ chave: 'fornecedor', tom: 'bate', frase: 'fornecedor da busca' });
  } else out.push({ chave: 'outro_fornecedor', tom: 'difere', frase: soDigitos(c.documento) ? 'outro CNPJ' : 'outro fornecedor' });
  if (c.parcela) {
    const inteira = notaDaCompraInteira(lido, c);
    out.push({ chave: 'parcela', tom: inteira ? 'bate' : 'neutro', frase: inteira ? `parcela ${c.parcela.k}/${c.parcela.n} · NF = ${c.parcela.n} × ${valorBR(Math.abs(c.valor))}` : `parcela ${c.parcela.k}/${c.parcela.n}` });
  }
  if (c.difValor != null) {
    const exato = Math.abs(c.difValor) <= MEIO_CENTAVO;
    out.push({ chave: 'valor', tom: exato ? 'bate' : 'difere', frase: exato ? 'valor exato' : `valor ${c.difValor > 0 ? '+' : '−'}${valorBR(Math.abs(c.difValor))}` });
  } else out.push({ chave: 'nao_lido', tom: 'neutro', frase: 'valor não lido no documento' });
  if (c.difDias != null) {
    const perto = Math.abs(c.difDias) <= JANELA_DIAS;
    out.push({ chave: 'vencimento', tom: perto ? 'bate' : 'difere',
      frase: perto ? (c.difDias === 0 ? 'mesmo vencimento' : `vencimento ${c.difDias > 0 ? '+' : '−'}${Math.abs(c.difDias)} d`) : `vencimento fora dos ±${JANELA_DIAS} dias` });
  }
  return out;
}
