/**
 * FOLHA × CAIXA (Gabriel 20/11: "o lerFolha é seu") — o leitor ÚNICO do recibo de pagamento (holerite) que chega na Caixa de entrada.
 * PURO: recebe as linhas de CADA página (as do `montarLinhas`, uma página por vez, células juntas por " | ") e devolve a `FolhaLida`
 * que vai à `fn_folha_recibos_aplicar` (Code 6, 118380): tipo, competência, empregador e, por pessoa, código, nome, CEI, PÁGINAS e
 * líquido. As páginas são as do PDF (a partir de 1) e servem à divisão (`dividirPdf`): 1 arquivo por funcionário.
 *
 * Layouts (a forma, nunca o dado; ⚠ holerite real NUNCA no repo, teste ou log — os testes usam linhas inventadas):
 * - 'nj'  — "Recibo de Pagamento" do contador do NJ: "CEI: | <12 dígitos> | CC: | … | 13o. | Adiantamento", a linha seguinte
 *           "Mensalista | Novembro | de | 2026", "Código | Nome do Funcionário | …", a pessoa "<código> | <nome> | …" e "Valor Líquido | <valor>".
 * - 'sci' — SCI Visual Practice: "CEI: <documento> | Adiantamento 13o.Salário Novembro/2026" (ou "Referente ao mês de Outubro/2026"),
 *           "Código | Nome do funcionário | C.C:", a pessoa "<código> | <nome> | CBO …" e "SALÁRIO LÍQUIDO | R$ | <valor>".
 * O recibo sai em 2 VIAS na mesma página: a mesma pessoa (CEI + código) conta UMA vez; as vias com líquido diferente = não fecha.
 * O que não for reconhecido com certeza devolve 'nao_sei' (a Caixa trata como arquivo comum) — nunca chuta tipo nem competência.
 * Domésticas (e-Social doméstico): SEM layout — nenhuma amostra no sistema em 20/11 (Chat 14:22: "não sei", como as guias); entra
 * quando chegar um recibo doméstico.
 */

export type TipoDaFolha = '13_1' | '13_2' | 'mensal';
export type LayoutDaFolha = 'nj' | 'sci';

export interface PessoaDaFolha {
  codigo: string;
  nome: string;
  /** o documento do empregador no recibo dela (CEI, CNPJ ou CPF), só dígitos */
  cei: string;
  paginas: number[];
  /** o líquido do recibo, em reais (2 casas) */
  valor: number;
  /** FOLHA-MES-CLARA-01 (Chat 01/12 10:50): o holerite ITEM A ITEM — só quando a conta fecha (vencimentos − descontos = líquido). */
  itens?: ItensDoHolerite;
}

/** Uma rubrica do holerite: código, descrição, referência (horas, %, dias) e o valor no lado dela. */
export interface RubricaDoHolerite { codigo: string; descricao: string; referencia: number | null; valor: number; lado: 'vencimento' | 'desconto' }
export interface ItensDoHolerite {
  rubricas: RubricaDoHolerite[];
  vencimentos: number;
  descontos: number;
  /** o rodapé: "Salário Base", "F.G.T.S do Mês", "Base Cálc. IRRF" (null = não impresso) */
  salarioBase: number | null;
  fgtsDoMes: number | null;
  baseIrrf: number | null;
  /** a linha de baixo do nome: o cargo e a admissão (dd/mm/aaaa → aaaa-mm-dd) — servem ao "cadastro novo" */
  cargo: string | null;
  admissao: string | null;
}

export interface FolhaLida {
  layout: LayoutDaFolha;
  tipo: TipoDaFolha;
  /** 'AAAA-MM' */
  competencia: string;
  /** os documentos de empregador do arquivo (só dígitos; o NJ traz 3 CEI no mesmo PDF) */
  empregadores: string[];
  pessoas: PessoaDaFolha[];
  /** a soma dos líquidos, em reais */
  total: number;
}

export type LeituraDaFolha =
  | { ok: true; folha: FolhaLida }
  | { ok: false; motivo: 'nao_sei'; frase: string }
  | { ok: false; motivo: 'nao_fecha'; frase: string };

export const FRASE_NAO_E_FOLHA = 'Não é um recibo de pagamento que eu conheça.';
export const fraseViasDiferentes = (codigo: string) => `As duas vias do funcionário ${codigo} têm líquidos diferentes.`;

const MESES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const celulas = (linha: string) => linha.split('|').map((c) => c.trim());
const digitos = (s: string) => s.replace(/\D/g, '');
/** "1.234,56" → 1234.56; null se não for valor */
export function valorDoRecibo(s: string): number | null {
  const m = s.trim().match(/^(\d{1,3}(?:\.\d{3})*|\d+),(\d{2})$/);
  return m ? Number(`${m[1].replace(/\./g, '')}.${m[2]}`) : null;
}
function competenciaDe(mes: string, ano: string): string | null {
  const i = MESES.indexOf(semAcento(mes));
  return i < 0 || !/^\d{4}$/.test(ano) ? null : `${ano}-${String(i + 1).padStart(2, '0')}`;
}

/** O tipo e a competência que o cabeçalho do recibo diz (o CEI vem na mesma linha). */
interface Cabecalho { layout: LayoutDaFolha; tipo: TipoDaFolha; competencia: string; cei: string }

function cabecalhoNj(linha: string, seguinte: string | undefined): Cabecalho | null {
  const c = celulas(linha);
  /* o mesmo layout do contador (Liderança): o NJ imprime "CEI:", a Santa Rita "CAEPF:" (FOLHA-MES-CLARA-01, Chat 01/12 12:50) */
  if ((c[0] !== 'CEI:' && c[0] !== 'CAEPF:') || !c.includes('CC:')) return null;
  const cei = digitos(c[1] ?? '');
  const texto = semAcento(c.slice(2).join(' '));
  let tipo: TipoDaFolha | null = null;
  if (/\b13o?\.?\s+adiantamento\b/.test(texto)) tipo = '13_1';
  else if (/\b13o?\.?\s+(integral|final|2a parcela)\b/.test(texto)) tipo = '13_2';
  /* FOLHA-MES-CLARA-01: o recibo MENSAL do NJ diz "CC: | GERAL | Folha | Mensal" (o de nov/2026 caía em "não sei") */
  else if (/\bfolha mensal\b/.test(texto)) tipo = 'mensal';
  const s = celulas(seguinte ?? '');
  const iDe = s.indexOf('de');
  /* "Mensalista | Novembro | de | 2026" (NJ) ou "Mensalista | Novembro de 2026" (Santa Rita: mês e ano na mesma célula) */
  const junto = s.map((x) => x.match(/^(\p{L}+) de (\d{4})$/u)).find(Boolean);
  const competencia = iDe > 0 ? competenciaDe(s[iDe - 1], s[iDe + 1] ?? '') : junto ? competenciaDe(junto[1], junto[2]) : null;
  return tipo && competencia && cei ? { layout: 'nj', tipo, competencia, cei } : null;
}

function cabecalhoSci(linha: string): Cabecalho | null {
  const m = linha.match(/^CEI:\s*([\d./-]+)\s*\|\s*(.+)$/);
  if (!m) return null;
  const cei = digitos(m[1]);
  const texto = semAcento(m[2]);
  let tipo: TipoDaFolha | null = null;
  let mesAno: RegExpMatchArray | null = null;
  if ((mesAno = texto.match(/^adiantamento 13o?\.?\s*salario ([a-z]+)\/(\d{4})$/))) tipo = '13_1';
  else if ((mesAno = texto.match(/^(?:13o?\.?\s*salario|pagamento 13o?\.?\s*salario|13o?\.?\s*salario integral) ([a-z]+)\/(\d{4})$/))) tipo = '13_2';
  else if ((mesAno = texto.match(/^referente ao mes de ([a-z]+)\/(\d{4})$/))) tipo = 'mensal';
  const competencia = mesAno ? competenciaDe(mesAno[1], mesAno[2]) : null;
  return tipo && competencia && cei ? { layout: 'sci', tipo, competencia, cei } : null;
}

const ehTituloDaPessoa = (linha: string) => /^c[oó]digo \| nome do funcion[aá]rio\b/i.test(linha);
function pessoaDaLinha(linha: string | undefined): { codigo: string; nome: string } | null {
  const c = celulas(linha ?? '');
  return c.length >= 2 && /^\d+$/.test(c[0]) && /\p{L}/u.test(c[1]) ? { codigo: c[0], nome: c[1] } : null;
}
/* ── os ITENS do holerite NJ (FOLHA-MES-CLARA-01) ─────────────────────────────────────────────────────────────────────────────
   As rubricas vêm entre "Código | Descrição | Referência | Vencimentos | Descontos" e "Total de Vencimentos | Total de Descontos";
   o texto não diz a COLUNA do valor (vencimento ou desconto). Decide a conta: a partição das rubricas cujos vencimentos somam o
   "Total de Vencimentos" e os descontos o "Total de Descontos" impressos — só se for ÚNICA e vencimentos − descontos = líquido.
   Senão, nada de itens (o líquido segue valendo): nunca se chuta o lado de uma rubrica. */
const ehTituloDasRubricas = (linha: string) => /^c[oó]digo \| descri[cç][aã]o \| refer[eê]ncia \| vencimentos \| descontos$/i.test(linha.trim());
const ehTituloDosTotais = (linha: string) => /^total de vencimentos \| total de descontos$/i.test(linha.trim());
const centavos = (v: number) => Math.round(v * 100);
function rubricaDaLinha(linha: string): { codigo: string; descricao: string; referencia: number | null; valor: number } | null {
  const c = celulas(linha);
  if (c.length < 3 || !/^\d+$/.test(c[0])) return null;
  const valor = valorDoRecibo(c[c.length - 1]);
  if (valor === null) return null;
  /* a referência é valor ("220,00") ou HORAS ("9:30" = 9,5 h; Santa Rita, horas extras) */
  const hm = (c[c.length - 2] ?? '').match(/^(\d+):([0-5]\d)$/);
  const penultimo = hm ? Math.round((Number(hm[1]) + Number(hm[2]) / 60) * 100) / 100 : valorDoRecibo(c[c.length - 2]);
  const fimDaDescricao = penultimo === null ? c.length - 1 : c.length - 2;
  const descricao = c.slice(1, fimDaDescricao).join(' ').replace(/\s+/g, ' ').trim();
  return /\p{L}/u.test(descricao) ? { codigo: c[0], descricao, referencia: penultimo, valor } : null;
}
/** A partição única (até 16 rubricas); null se nenhuma ou mais de uma fecham com os totais. */
function ladosPelosTotais(valores: number[], vencimentos: number, descontos: number): ('vencimento' | 'desconto')[] | null {
  const n = valores.length;
  if (n === 0 || n > 16) return null;
  const cv = valores.map(centavos);
  let achada: number | null = null;
  for (let m = 0; m < 1 << n; m++) {
    let v = 0; let d = 0;
    for (let k = 0; k < n; k++) { if (m & (1 << k)) v += cv[k]; else d += cv[k]; }
    if (v !== centavos(vencimentos) || d !== centavos(descontos)) continue;
    if (achada !== null) return null;
    achada = m;
  }
  if (achada === null) return null;
  const marca = achada;
  return valores.map((_, k) => (marca & (1 << k) ? 'vencimento' : 'desconto'));
}
function dataBR(s: string | undefined): string | null {
  const m = (s ?? '').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
}
/** Os itens da via que começa em `ini` (a linha "Código | Nome do Funcionário") e acaba antes de `fim`. */
function itensDaVia(linhas: string[], ini: number, fim: number, liquido: number): ItensDoHolerite | null {
  let cargo: string | null = null; let admissao: string | null = null;
  const sob = celulas(linhas[ini + 2] ?? '');
  const iAdm = sob.findIndex((x) => /^admiss[aã]o:?$/i.test(x));
  if (iAdm >= 0) { admissao = dataBR(sob[iAdm + 1]); cargo = sob.slice(0, iAdm).join(' ').trim() || null; }
  const brutas: { codigo: string; descricao: string; referencia: number | null; valor: number }[] = [];
  let dentro = false; let totais: number[] | null = null;
  let salarioBase: number | null = null; let fgtsDoMes: number | null = null; let baseIrrf: number | null = null;
  for (let j = ini; j < fim; j++) {
    const l = linhas[j];
    if (ehTituloDasRubricas(l)) { dentro = true; continue; }
    if (ehTituloDosTotais(l)) {
      dentro = false;
      const t = celulas(linhas[j + 1] ?? '').map(valorDoRecibo);
      if (t.length === 2 && t[0] !== null && t[1] !== null) totais = [t[0], t[1]];
      continue;
    }
    if (dentro) { const r = rubricaDaLinha(l); if (r) brutas.push(r); continue; }
    const rot = celulas(l).map(semAcento);
    if (rot[0] === 'salario base') {
      const v = celulas(linhas[j + 1] ?? '').map(valorDoRecibo);
      const em = (nome: RegExp) => { const i = rot.findIndex((x) => nome.test(x)); return i >= 0 ? v[i] ?? null : null; };
      salarioBase = em(/^salario base$/); fgtsDoMes = em(/^f\.?g\.?t\.?s\.? do mes$/); baseIrrf = em(/^base calc\.? irrf$/);
    }
  }
  if (!totais || centavos(totais[0]) - centavos(totais[1]) !== centavos(liquido)) return null;
  const lados = ladosPelosTotais(brutas.map((r) => r.valor), totais[0], totais[1]);
  if (!lados) return null;
  return { rubricas: brutas.map((r, k) => ({ ...r, lado: lados[k] })), vencimentos: totais[0], descontos: totais[1], salarioBase, fgtsDoMes, baseIrrf, cargo, admissao };
}

function liquidoDaLinha(linha: string, layout: LayoutDaFolha): number | null {
  const c = celulas(linha);
  if (layout === 'nj') return c[0] === 'Valor Líquido' ? valorDoRecibo(c[1] ?? '') : null;
  return c[0] === 'SALÁRIO LÍQUIDO' ? valorDoRecibo(c[c.length - 1] ?? '') : null;
}

export function lerFolha(paginas: string[][]): LeituraDaFolha {
  const pessoas = new Map<string, PessoaDaFolha>();
  let geral: Cabecalho | null = null;
  for (let p = 0; p < paginas.length; p++) {
    const linhas = paginas[p];
    let cab: Cabecalho | null = null;
    for (let i = 0; i < linhas.length; i++) {
      const achado = cabecalhoNj(linhas[i], linhas[i + 1]) ?? cabecalhoSci(linhas[i]);
      if (achado) {
        /* um arquivo = um tipo, uma competência, um layout (o CEI pode variar: o NJ tem 3) */
        if (geral && (geral.layout !== achado.layout || geral.tipo !== achado.tipo || geral.competencia !== achado.competencia)) {
          return { ok: false, motivo: 'nao_sei', frase: FRASE_NAO_E_FOLHA };
        }
        geral = geral ?? achado;
        cab = achado;
        continue;
      }
      if (!cab || !ehTituloDaPessoa(linhas[i])) continue;
      const quem = pessoaDaLinha(linhas[i + 1]);
      if (!quem) continue;
      let valor: number | null = null;
      let fimDaVia = linhas.length;
      for (let j = i + 2; j < linhas.length; j++) {
        if (ehTituloDaPessoa(linhas[j]) || cabecalhoNj(linhas[j], linhas[j + 1]) || cabecalhoSci(linhas[j])) { fimDaVia = j; break; }
        if (valor === null) valor = liquidoDaLinha(linhas[j], cab.layout);
      }
      if (valor === null) continue;
      const chave = `${cab.cei}|${quem.codigo}`;
      const ja = pessoas.get(chave);
      if (!ja) {
        const itens = cab.layout === 'nj' ? itensDaVia(linhas, i, fimDaVia, valor) : null;
        pessoas.set(chave, { codigo: quem.codigo, nome: quem.nome, cei: cab.cei, paginas: [p + 1], valor, ...(itens ? { itens } : {}) });
        continue;
      }
      if (ja.valor !== valor) return { ok: false, motivo: 'nao_fecha', frase: fraseViasDiferentes(quem.codigo) };
      if (!ja.paginas.includes(p + 1)) ja.paginas.push(p + 1);
    }
  }
  if (!geral || pessoas.size === 0) return { ok: false, motivo: 'nao_sei', frase: FRASE_NAO_E_FOLHA };
  const lista = [...pessoas.values()];
  const total = Math.round(lista.reduce((s, x) => s + x.valor * 100, 0)) / 100;
  return {
    ok: true,
    folha: { layout: geral.layout, tipo: geral.tipo, competencia: geral.competencia, empregadores: [...new Set(lista.map((x) => x.cei))], pessoas: lista, total },
  };
}

/**
 * CAIXA-FOLHA-AVISO-01 (Gabriel 24/11 10:46) — o PDF PARECE recibo de pagamento? Enquanto a Folha não é lida pela Caixa, o arquivo que
 * parece folha diz isso (e não "sem linha digitável"). Parece = o texto tem um rótulo de holerite (recibo/folha/demonstrativo de
 * pagamento, holerite, salário/valor líquido) — os dois layouts que o `lerFolha` lê têm "Valor Líquido"/"SALÁRIO LÍQUIDO", e o que ele
 * ainda não lê (doméstica) também avisa. Só AVISA: nunca lê a folha nem grava nada.
 */
const ROTULOS_DE_FOLHA = ['recibo de pagamento', 'folha de pagamento', 'demonstrativo de pagamento', 'holerite', 'salario liquido', 'valor liquido'];
export function pareceFolha(paginas: string[][]): boolean {
  const texto = semAcento(paginas.map((p) => p.join(' ')).join(' ')).replace(/\s*\|\s*/g, ' ').replace(/\s+/g, ' ');
  return ROTULOS_DE_FOLHA.some((r) => texto.includes(r));
}
