/**
 * CARTAO-FATURA-IMPORT-01 — a PRÉVIA da fatura: cada linha lida (lerFaturaOurocard) contra o que JÁ ESTÁ no sistema nos cartões do
 * titular. Função pura: nada grava. Um a um: o lançamento que casa sai do páreo.
 * AS REGRAS (pedido do Gabriel 12/11 + aviso do Code 5):
 *  - pagamento da fatura = TRANSFERÊNCIA: fica fora (nunca vira saída);
 *  - anuidade + desconto da anuidade: mostrados como PAR (soma zero), nada a lançar;
 *  - "PARC k/N": casa com a parcela k/N já lançada (mesmo valor + mesmo k/N + estabelecimento OU competência = data da compra); NUNCA
 *    pelo vencimento (a linha traz a data da COMPRA e a parcela mora no VENCIMENTO); parcela solta vale pelo "k/N" no fim da descrição. Mesmo estabelecimento com outro k ou outro valor = "parcela com diferença" (nada se cria);
 *    Parcela lançada SOLTA sem k/N: o mesmo valor + o vencimento desta fatura OU a competência = a data da compra;
 *  - compra: já lançada = mesmo valor ao centavo + data da compra até 3 dias (em QUALQUER conta do cliente: o cartão errado e a conta
 *    corrente pegam compra do cartão lançada como boleto); 1 centavo de diferença ou outra conta/outro vencimento = "já lançado com
 *    diferença" (dito, nunca corrigido aqui);
 *  - o que sobra = "lança" (saída no cartão, forma Cartão de crédito, vencimento da fatura).
 *  - CARTAO-FATURA-GRAVAR (25/11, achado no caso real do NJ): 2ª PASSADA, só para a compra à vista que sobrou — o lançamento JÁ NESTA FATURA
 *    (o mesmo cartão e o vencimento dela) com o mesmo valor ao centavo é o já lançado, qualquer que seja a competência: a recorrência
 *    prevista (competência no dia 1º; a "Internet" do NJ) e a compra lançada com outra data. Sem ela o Gravar lançava de novo (duplicata).
 *    É a regra da parcela solta ("o mesmo valor + o vencimento desta fatura") estendida à compra à vista; vem DEPOIS de todas as outras.
 *  - CARTAO-FATURA-04 (mock v2 aprovado 01/12 16:00, R1–R4 — no caso real a regra anterior errava o ALVO em 6 das 8 linhas com ação):
 *    R1 primeiro o lançamento DESTE cartão com o venc. DESTA fatura e o mesmo valor; a parcela de outro venc. só depois (e a PAGA numa
 *    fatura anterior nunca: é daquela fatura); R2 "parcela solta"/k/N diferente com o mesmo valor e venc. = ✓ com aviso; R3 "mover" só
 *    com o MESMO valor; R4 "+ lançar" só depois de procurar o mesmo valor com k/N neste cartão em qualquer favorecido.
 */
import { normalizarParaBusca } from '@/lib/texto/busca';
import type { FaturaLida, LinhaDaFatura } from './lerFaturaOurocard';

export interface LancamentoNoCartao {
  id: string; contaId: string; vencimento: string | null; competencia: string | null; valorCent: number; descricao: string;
  fornecedor: string | null; parcela: { k: number; n: number } | null; status: string;
  /** CARTAO-FATURA-GRAVAR: o `updated_at` lido (a string do banco) — vai como `lido_em` no mover/ajustar ("mudou desde a leitura") */
  atualizadoEm?: string | null;
  /** CARTAO-FATURA-03 (ajuste do Chat ao mock): a linha ✓ mostra a conta do plano e a fazenda REAIS do lançamento */
  planoContaId?: string | null; fazendaId?: string | null;
  /** CARTAO-FATURA-04: o nº do documento (a coluna NF da tabela, 000.000.000) */
  nf?: string | null;
}

export type Decisao = 'transferencia' | 'anuidade_par' | 'ja_lancado' | 'ja_lancado_diferenca' | 'parcela' | 'parcela_diferenca' | 'lanca';
export interface LinhaDaPrevia {
  linha: LinhaDaFatura; decisao: Decisao; existente: LancamentoNoCartao | null; diferencas: string[];
  /** CARTAO-FATURA-04 (R2/R4): o que NÃO pede gesto, só se diz no ⓘ/detalhe (k/N do sistema, parcela solta, favorecido diferente) */
  avisos?: string[];
}
export interface PreviaDaFatura { linhas: LinhaDaPrevia[]; totais: Record<Decisao, { n: number; cent: number }> }

const VAZIAS = new Set(['comercio', 'com', 'ltda', 'mercadolivre', 'mercadoli', 'mercadoliv', 'mercadolivo', 'campo', 'grande', 'paulo', 'osasco', 'parc']);
/** As palavras que identificam o estabelecimento (4+ letras, sem acento, sem cidade/genéricas). */
export function palavrasDoEstabelecimento(s: string | null | undefined): string[] {
  return normalizarParaBusca(s ?? '').split(/[^a-z0-9]+/).filter(p => p.length >= 4 && !VAZIAS.has(p) && !/^\d+$/.test(p));
}
export function mesmoEstabelecimento(daFatura: string, ex: LancamentoNoCartao): boolean {
  const a = palavrasDoEstabelecimento(daFatura);
  const b = new Set([...palavrasDoEstabelecimento(ex.fornecedor), ...palavrasDoEstabelecimento(ex.descricao)]);
  return a.some(p => b.has(p) || [...b].some(q => q.startsWith(p.slice(0, 5)) && p.length >= 5));
}
const dias = (a: string, b: string) => Math.abs(Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 86400000;
/** Parcela sem elo com o parcelamento (lançada solta, P104): o "k/N" no fim da descrição. */
export function parcelaDaDescricao(descricao: string): { k: number; n: number } | null {
  const m = /(?:^|\s)(\d{1,2})\/(\d{1,2})\s*$/.exec(descricao.trim());
  if (!m) return null;
  const k = Number(m[1]); const n = Number(m[2]);
  return k >= 1 && n >= 2 && k <= n ? { k, n } : null;
}
const parcelaDe = (e: LancamentoNoCartao) => e.parcela ?? parcelaDaDescricao(e.descricao);
/** A mesma compra: o estabelecimento parecido OU a competência da parcela = a data da compra (o parcelado do cartão nasce com ela). */
const mesmaCompra = (l: LinhaDaFatura, e: LancamentoNoCartao) => mesmoEstabelecimento(l.descricao, e) || e.competencia === l.dataCompra;

export function linhasDaFatura(f: FaturaLida, contaDaFatura: string, existentes: readonly LancamentoNoCartao[]): PreviaDaFatura {
  const usados = new Set<string>();
  const livres = () => existentes.filter(e => !usados.has(e.id));
  const out: LinhaDaPrevia[] = [];

  for (const l of f.linhas) {
    if (l.tipo === 'pagamento' || l.tipo === 'credito') { out.push({ linha: l, decisao: 'transferencia', existente: null, diferencas: [], avisos: [] }); continue; }
    if (l.tipo === 'anuidade' || l.tipo === 'desconto_anuidade') { out.push({ linha: l, decisao: 'anuidade_par', existente: null, diferencas: [], avisos: [] }); continue; }

    if (l.parcela) {
      const p = l.parcela;
      const venc = f.vencimento;
      /* CARTAO-FATURA-04: a parcela PAGA numa fatura ANTERIOR (realizada/conciliada, venc. antes deste) é daquela fatura — não é candidata
         (o caso real: a Capota 6/10 de 16/09 já paga; a desta fatura é a 7/10, a numeração do sistema 1 à frente) */
      const pagaAntes = (e: LancamentoNoCartao) => venc != null && e.vencimento != null && e.vencimento < venc
        && (e.status === 'realizado' || e.status === 'conciliado');
      const doPar = (e: LancamentoNoCartao) => { const q = parcelaDe(e); return q == null || q.n === p.n; };
      const avisosDe = (e: LancamentoNoCartao): string[] => {
        const q = parcelaDe(e); const a: string[] = [];
        if (!q) a.push('sem k/N no sistema');
        else if (!e.parcela) a.push('parcela solta (sem elo com o parcelamento)');
        if (q && q.k !== p.k) a.push(`no sistema ${q.k}/${q.n}`);
        if (!mesmaCompra(l, e)) a.push('favorecido diferente — confira');
        return a;
      };
      const pegar = (e: LancamentoNoCartao, decisao: Decisao, diferencas: string[]) => {
        usados.add(e.id); out.push({ linha: l, decisao, existente: e, diferencas, avisos: avisosDe(e) });
      };
      const pesoDaCompra = (e: LancamentoNoCartao) => Number(mesmaCompra(l, e)) * 2 + Number(parcelaDe(e)?.k === p.k);
      const pertoDoVenc = (e: LancamentoNoCartao) => Math.abs(Date.parse(`${e.vencimento ?? '1900-01-01'}T00:00:00Z`) - Date.parse(`${venc ?? '1900-01-01'}T00:00:00Z`));
      const difs = (e: LancamentoNoCartao) => [...(e.contaId !== contaDaFatura ? ['outra conta'] : []), ...(e.vencimento !== venc ? [`vencimento ${e.vencimento ?? '—'}`] : [])];

      /* R1 + R2: o lançamento DESTE cartão com o venc. DESTA fatura e o MESMO valor (k/N do mesmo N ou solto) = ✓; a numeração, a parcela
         solta e o favorecido diferente ficam só como AVISO (ⓘ) — nunca "ajustar" */
      const r1 = livres().filter(e => e.contaId === contaDaFatura && e.vencimento === venc && e.valorCent === l.valorCent && doPar(e))
        .sort((a, b) => pesoDaCompra(b) - pesoDaCompra(a))[0];
      if (r1) { pegar(r1, 'parcela', []); continue; }

      /* a mesma compra, o mesmo valor, em outro vencimento ou outro cartão (não paga antes): o vencimento mais perto do desta fatura;
         em outro cartão = mover (R3: só com o MESMO valor) */
      const mesmoValor = livres().filter(e => !pagaAntes(e) && e.valorCent === l.valorCent && doPar(e) && mesmaCompra(l, e))
        .sort((a, b) => Number(parcelaDe(b)?.k === p.k) - Number(parcelaDe(a)?.k === p.k)
          || Number(b.contaId === contaDaFatura) - Number(a.contaId === contaDaFatura) || pertoDoVenc(a) - pertoDoVenc(b))[0];
      if (mesmoValor) { pegar(mesmoValor, 'parcela_diferenca', difs(mesmoValor)); continue; }

      /* a mesma compra e a mesma parcela k/N NESTE cartão, com outro valor (a Belpremium 1/6: 448,25 × 708,26): ajustar o valor. Em outro
         cartão com outro valor NÃO é mover (R3) */
      const outroValor = livres().filter(e => !pagaAntes(e) && e.contaId === contaDaFatura && mesmaCompra(l, e)
        && parcelaDe(e)?.k === p.k && parcelaDe(e)?.n === p.n)
        .sort((a, b) => Number(b.vencimento === venc) - Number(a.vencimento === venc) || pertoDoVenc(a) - pertoDoVenc(b))[0];
      if (outroValor) { pegar(outroValor, 'parcela_diferenca', [`valor ${outroValor.valorCent}`, ...difs(outroValor)]); continue; }

      /* a parcela lançada SOLTA, sem k/N, em outro cartão: o mesmo valor E o venc. desta fatura OU a competência = a data da compra */
      const solta = livres().filter(e => !pagaAntes(e) && !parcelaDe(e) && e.valorCent === l.valorCent && (e.vencimento === venc || e.competencia === l.dataCompra))
        .sort((a, b) => Number(b.contaId === contaDaFatura) - Number(a.contaId === contaDaFatura) || pertoDoVenc(a) - pertoDoVenc(b))[0];
      if (solta) { pegar(solta, 'parcela_diferenca', difs(solta)); continue; }

      /* R4: antes de "+ lançar", o MESMO valor com k/N (do mesmo N) NESTE cartão, em QUALQUER favorecido (o "Adiant. de salário 6/6" da
         JIM.COM): achou = a parcela, com o aviso "favorecido diferente — confira" */
      const r4 = livres().filter(e => !pagaAntes(e) && e.contaId === contaDaFatura && e.valorCent === l.valorCent && parcelaDe(e)?.n === p.n)
        .sort((a, b) => Number(parcelaDe(b)?.k === p.k) - Number(parcelaDe(a)?.k === p.k) || pertoDoVenc(a) - pertoDoVenc(b))[0];
      if (r4) { pegar(r4, r4.vencimento === venc ? 'parcela' : 'parcela_diferenca', r4.vencimento === venc ? [] : difs(r4)); continue; }

      /* nunca lançar em dobro: a MESMA parcela k/N (mesmo valor, mesma compra) já paga numa fatura anterior = conferir, não "+ lançar" */
      const jaPaga = livres().find(e => pagaAntes(e) && e.valorCent === l.valorCent && parcelaDe(e)?.k === p.k && parcelaDe(e)?.n === p.n && mesmaCompra(l, e));
      if (jaPaga) { pegar(jaPaga, 'parcela_diferenca', [`já paga na fatura de venc. ${jaPaga.vencimento ?? '—'} — confira`]); continue; }

      out.push({ linha: l, decisao: 'lanca', existente: null, diferencas: [], avisos: [] });
      continue;
    }

    /* CARTAO-FATURA-05 (caso real Sicredi Lavoura 10/2026: dois Starlink 339,00 casavam pela data com os "Internet" de venc. 10/09 JÁ
       PAGOS na fatura anterior, enquanto os dois desta fatura, previstos em 10/10, sobravam): o lançamento deste cartão já pago numa
       fatura ANTERIOR não é alvo da passada pela data (a 2ª passada casa o desta fatura pelo valor); e o deste cartão + deste venc. vem antes */
    const pagaNumaAnterior = (e: LancamentoNoCartao) => e.contaId === contaDaFatura && f.vencimento != null && e.vencimento != null
      && e.vencimento < f.vencimento && (e.status === 'realizado' || e.status === 'conciliado');
    /* compra à vista (ou IOF): mesmo valor e a data da compra perto, em qualquer cartão do titular */
    const perto = (e: LancamentoNoCartao, tol: number) => Math.abs(e.valorCent - l.valorCent) <= tol && !parcelaDe(e) && !pagaNumaAnterior(e)
      && e.competencia != null && dias(e.competencia, l.dataCompra) <= 3;
    const destaFatura = (e: LancamentoNoCartao) => Number(e.contaId === contaDaFatura) * 2 + Number(e.contaId === contaDaFatura && e.vencimento === f.vencimento);
    const cand = livres().filter(e => perto(e, 0)).sort((a, b) => destaFatura(b) - destaFatura(a))[0]
      ?? livres().filter(e => perto(e, 1))[0];
    if (cand) {
      usados.add(cand.id);
      const d: string[] = [];
      if (cand.valorCent !== l.valorCent) d.push(`valor ${cand.valorCent} (1 centavo)`);
      if (cand.contaId !== contaDaFatura) d.push('outra conta');
      if (cand.vencimento !== f.vencimento) d.push(`vencimento ${cand.vencimento ?? '—'}`);
      out.push({ linha: l, decisao: d.length ? 'ja_lancado_diferenca' : 'ja_lancado', existente: cand, diferencas: d, avisos: [] });
      continue;
    }
    out.push({ linha: l, decisao: 'lanca', existente: null, diferencas: [], avisos: [] });
  }

  /* 2ª passada: a compra à vista que sobrou × o que já está NESTA fatura (mesmo cartão, mesmo vencimento, mesmo valor) */
  for (const x of out) {
    if (x.decisao !== 'lanca' || x.linha.parcela || x.linha.tipo !== 'compra') continue;
    const naFatura = livres().find(e => e.contaId === contaDaFatura && e.vencimento === f.vencimento && e.valorCent === x.linha.valorCent && !parcelaDe(e));
    if (naFatura) { usados.add(naFatura.id); x.decisao = 'ja_lancado'; x.existente = naFatura; }
  }

  const zero = () => ({ n: 0, cent: 0 });
  const totais: Record<Decisao, { n: number; cent: number }> = { transferencia: zero(), anuidade_par: zero(), ja_lancado: zero(),
    ja_lancado_diferenca: zero(), parcela: zero(), parcela_diferenca: zero(), lanca: zero() };
  for (const x of out) { totais[x.decisao].n += 1; totais[x.decisao].cent += x.linha.valorCent; }
  return { linhas: out, totais };
}
