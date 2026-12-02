/**
 * CASAR-SUGESTOES-LIMPAS-01 (Chat 30/11 17:18, reclamação repetida do Gabriel: "muitas sugestões erradas poluindo o que é de fato").
 * A lista "Possíveis — conferir" do Sugestões para casar passa por AQUI antes de ir à tela. Nada de critério novo de casamento: o motor e a
 * lista de hoje seguem achando o que acham; esta regra só decide o que APARECE, em que ORDEM, e o que fica recolhido (sempre contado).
 *
 *  (1) FORA da lista (vai a "N ocultos (longe da data/valor)", com "mostrar"):
 *      · vencimento a mais de 45 dias do débito — EXCETO o mesmo fornecedor / o nome do banco;
 *      · parcela de financiamento/CPR com |Δ valor| > 10% do extrato.
 *      O de OUTRA conta vai só ao "N de outros bancos" (recolhido).
 *  (2) ORDEM: o mesmo fornecedor/nome no texto do banco primeiro → |Δ valor| menor → |Δ dias| menor → o passado próximo antes do futuro.
 *  (3) COMBINAÇÃO: o nome do banco bate com um fornecedor que tem ≥ 2 lançamentos em aberto no mês do extrato → a soma deles × o extrato,
 *      no topo, com os lançamentos já marcados (o operador confirma no "Casar selecionados"; nunca casa sozinho).
 */
import { normalizarParaBusca } from '@/lib/texto/busca';

export const JANELA_DE_DIAS = 45;
export const PARCELA_DIFERENCA_MAX = 0.10;

export interface EntradaPossivel<T> {
  item: T;
  chave: string;
  /** vencimento (aaaa-mm-dd); nulo = sem data (nunca sai por data) */
  venc: string | null;
  /** valor absoluto do lançamento/parcela */
  valor: number;
  outraConta: boolean;
  /** parcela de financiamento/CPR (a linha agrupada do motor) */
  parcela: boolean;
  /** o mesmo fornecedor: o nome dele no texto do banco, ou o CNPJ do texto do banco */
  nomeBate: boolean;
  /** quem é o fornecedor (para a combinação); nulo = sem fornecedor */
  fornecedor: string | null;
  /** já conciliado / não marcável: nunca entra na combinação */
  marcavel: boolean;
  /** a SOMA da lista de hoje ("1/2 · soma de 2"): as linhas do mesmo grupo andam JUNTAS, ordenadas pelo total do grupo, e só recolhem se
   *  todas recolheriam */
  grupo?: { id: string; valor: number };
}

export interface Combinacao<T> { fornecedor: string; entradas: EntradaPossivel<T>[]; soma: number; diferenca: number }

export interface PossiveisLimpos<T> {
  visiveis: EntradaPossivel<T>[];
  ocultos: EntradaPossivel<T>[];
  outrosBancos: EntradaPossivel<T>[];
  combinacao: Combinacao<T> | null;
}

const dia = (s: string) => Date.parse(`${s.slice(0, 10)}T12:00:00Z`);
/** dias do vencimento ao débito: positivo = o vencimento JÁ passou (pago depois), negativo = futuro */
export const diasAteODebito = (venc: string | null, dataDoDebito: string | null): number | null =>
  venc && dataDoDebito ? Math.round((dia(dataDoDebito) - dia(venc)) / 86400000) : null;

const cent = (v: number) => Math.round(v * 100) / 100;

/** A ordem (2) — exportada para a tela ordenar igual o que ela mostra recolhido. */
export function compararPossiveis<T>(a: EntradaPossivel<T>, b: EntradaPossivel<T>, mov: { data: string | null; valor: number }): number {
  if (a.nomeBate !== b.nomeBate) return a.nomeBate ? -1 : 1;
  const va = a.grupo?.valor ?? a.valor; const vb = b.grupo?.valor ?? b.valor;
  const dv = Math.abs(Math.abs(mov.valor) - va) - Math.abs(Math.abs(mov.valor) - vb);
  if (Math.abs(dv) >= 0.005) return dv;
  const da = diasAteODebito(a.venc, mov.data); const db = diasAteODebito(b.venc, mov.data);
  if (da == null || db == null) { if (da != null) return -1; if (db != null) return 1; return a.chave.localeCompare(b.chave); }
  if (Math.abs(da) !== Math.abs(db)) return Math.abs(da) - Math.abs(db);
  if ((da >= 0) !== (db >= 0)) return da >= 0 ? -1 : 1;
  return a.chave.localeCompare(b.chave);
}

export function limparPossiveis<T>(entradas: readonly EntradaPossivel<T>[], mov: { data: string | null; valor: number }): PossiveisLimpos<T> {
  /* ordena e depois junta o grupo atrás do 1º membro (o grupo anda junto, na ordem em que veio) */
  const ordenar = (ls: EntradaPossivel<T>[]) => {
    ls.sort((a, b) => compararPossiveis(a, b, mov));
    const saida: EntradaPossivel<T>[] = []; const feitos = new Set<string>();
    for (const e of ls) {
      if (!e.grupo) { saida.push(e); continue; }
      if (feitos.has(e.grupo.id)) continue;
      feitos.add(e.grupo.id);
      saida.push(...entradas.filter((x) => x.grupo?.id === e.grupo?.id && ls.includes(x)));
    }
    ls.splice(0, ls.length, ...saida);
    return ls;
  };
  const valorDoMov = Math.abs(mov.valor);
  const recolhe = (e: EntradaPossivel<T>) => {
    /* em centavos: o limite exato (10,00%) fica */
    const longeDoValor = e.parcela && Math.round(Math.abs(e.valor - valorDoMov) * 100) > Math.round(PARCELA_DIFERENCA_MAX * valorDoMov * 100);
    const d = diasAteODebito(e.venc, mov.data);
    return longeDoValor || (d != null && Math.abs(d) > JANELA_DE_DIAS && !e.nomeBate);
  };
  const visiveis: EntradaPossivel<T>[] = []; const ocultos: EntradaPossivel<T>[] = []; const outrosBancos: EntradaPossivel<T>[] = [];
  for (const e of entradas) {
    if (e.outraConta) { outrosBancos.push(e); continue; }
    const fora = e.grupo ? entradas.filter((x) => x.grupo?.id === e.grupo?.id).every(recolhe) : recolhe(e);
    (fora ? ocultos : visiveis).push(e);
  }
  ordenar(visiveis); ordenar(ocultos); ordenar(outrosBancos);

  /* (3) a combinação: o fornecedor do nome do banco com ≥ 2 marcáveis vencendo no mês do extrato */
  let combinacao: Combinacao<T> | null = null;
  const mes = mov.data?.slice(0, 7) ?? null;
  if (mes) {
    const por = new Map<string, EntradaPossivel<T>[]>();
    for (const e of visiveis) {
      /* a soma da lista de hoje já é uma combinação: não entra noutra */
      if (!e.nomeBate || !e.marcavel || e.parcela || e.grupo || !e.fornecedor || e.venc?.slice(0, 7) !== mes) continue;
      const k = normalizarParaBusca(e.fornecedor);
      por.set(k, [...(por.get(k) ?? []), e]);
    }
    const maior = [...por.values()].filter((g) => g.length >= 2).sort((a, b) => b.length - a.length)[0];
    if (maior) {
      const soma = cent(maior.reduce((t, e) => t + e.valor, 0));
      combinacao = { fornecedor: maior[0].fornecedor ?? '', entradas: maior, soma, diferenca: cent(valorDoMov - soma) };
      /* os da combinação sobem juntos para o topo (na ordem deles) */
      const ids = new Set(maior.map((e) => e.chave));
      visiveis.splice(0, visiveis.length, ...maior, ...visiveis.filter((e) => !ids.has(e.chave)));
    }
  }
  return { visiveis, ocultos, outrosBancos, combinacao };
}

/* palavras que não identificam ninguém (a 1ª palavra que identifica é a que vale — a mesma ideia do credor do banco) */
const GENERICAS = new Set(['banco', 'comercial', 'comercio', 'posto', 'auto', 'agro', 'agropecuaria', 'casa', 'loja', 'supermercado',
  'fazenda', 'cooperativa', 'coop', 'industria', 'distribuidora', 'transportes', 'transportadora', 'servicos', 'empresa', 'grupo', 'ltda',
  'eireli', 'sociedade', 'associacao', 'sindicato', 'pagamento', 'pagto']);

/** A 1ª palavra que identifica o fornecedor (≥ 4 letras, não genérica), sem acento e minúscula; nula = não dá para conferir pelo nome. */
export function palavraDoFornecedor(nome: string | null | undefined): string | null {
  for (const w of normalizarParaBusca(nome ?? '').split(/[^a-z0-9]+/)) if (w.length >= 4 && !GENERICAS.has(w)) return w;
  return null;
}

/** O nome do fornecedor está no texto do banco (a palavra inteira, não um pedaço: "Gabriel" não confere "Gabriela"). */
export function nomeNoBanco(fornecedor: string | null | undefined, textoDoBanco: string | null | undefined): boolean {
  const p = palavraDoFornecedor(fornecedor);
  return !!p && normalizarParaBusca(textoDoBanco ?? '').split(/[^a-z0-9]+/).includes(p);
}

/**
 * CONC-EXATA-NAO-SUGERE (Chat 01/12 11:06) — a soma do fornecedor no mês só sobe MARCADA quando: o motor já respondeu, NÃO há exata
 * (havendo, nada mais vem marcado além dela) e a soma BATE com o extrato (diferença de centavos). Senão é DICA: a faixa aparece, nada marcado.
 */
export const SOMA_PRE_MARCA_ATE = 0.05;
export function somaVemMarcada(comb: Pick<Combinacao<unknown>, 'diferenca'> | null, motorRespondeu: boolean, nExatas: number): boolean {
  return !!comb && motorRespondeu && nExatas === 0 && Math.abs(comb.diferenca) <= SOMA_PRE_MARCA_ATE;
}
