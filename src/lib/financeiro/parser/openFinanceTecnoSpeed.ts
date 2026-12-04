/**
 * OPENFINANCE-TECNOSPEED F4-b (contrato com o Code 4, FILA 03/12 17:30) — o JSON CRU do resultado do protocolo de extrato da TecnoSpeed
 * (`GET /api/v1/statement/openfinance/{uniqueId}` ou cada página do `/paginated`) → o `TransacaoOpenFinance` de HOJE, para seguir pela
 * `fonteDoOpenFinance` → a MESMA prévia do OFX → `extrato_bancario_v2`. Não chama ninguém e não grava nada: a borda (Code 4) busca, pagina
 * e chama esta função; daqui em diante nada é novo.
 *
 * As regras:
 * - A IDENTIDADE do movimento é o `transactionId`: vai como `id` E como `providerId` (o `documento` da prévia, o papel do providerId da
 *   Pluggy). Sem `transactionId` não entra (descartada, com o motivo): sem a chave não há dedupe confiável.
 * - `transactionDuplicated` (o que a TecnoSpeed já entregou num protocolo anterior) NÃO vai em `transacoes`: conta em `repetidas` e sai à
 *   parte em `transacoesRepetidas`, já convertida — a borda decide (ver o PARA O GABRIEL do relatório: a prévia já deduplica pelo hash,
 *   e uma prévia CANCELADA não pode perder o movimento para sempre).
 * - O SINAL vem do lado (`transaction.credit[]` / `transaction.debit[]`, ou o `transactionType`/`creditDebitType` da linha), com o valor
 *   em módulo; sem lado nenhum, o sinal do próprio valor. Lado da linha que contradiz o grupo = descartada ('lado_contraditorio').
 * - A DATA é a da TRANSAÇÃO (`date`/`transactionDate`). A de LANÇAMENTO (`postingDate`/`launchDate`/`bookingDate`), quando vem diferente,
 *   NÃO troca a data calada: conta em `comOutraDataDeLancamento` (o relatório mostra; a conferência já casa até 3 dias úteis).
 * - DESCRIÇÃO = `description`, + a contraparte (`name`/`counterpartName`) quando ela não já está no texto.
 * - STATUS: o extrato da TecnoSpeed traz o lançado; sem `status` = 'POSTED'. 'PENDING'/'SCHEDULED'… seguem como vieram e a
 *   `fonteDoOpenFinance` conta como pendente (não entra). [conferir na doc: Q7 do 27/11]
 * - CARTÃO (`tipo = 'CREDIT_CARD'`): só as do `cardNumber` pedido (4 últimos); linha sem `cardNumber` vale (o protocolo já é do cartão);
 *   de outro final = descartada ('outro_cartao'). No cartão, `debit` = compra (sai) e `credit` = estorno/pagamento (entra).
 * - Valor ilegível = descartada ('valor'); data ilegível = descartada ('data'). Valor zero passa: a `fonteDoOpenFinance` o conta como
 *   informativo (régua única).
 * - FORMATO TOLERANTE: o corpo pode vir com `transactions[]`, `transaction.{credit,debit}[]`, embrulhado em `data`/`statement`, ou como
 *   lista de páginas. Os nomes exatos se conferem com o JSON de exemplo da doc assim que colado na FILA (o site recusa leitura automática).
 */
import type { TransacaoOpenFinance } from './openFinance';

export type TipoDoExtratoTecnoSpeed = 'BANK' | 'CREDIT_CARD';

export interface OpcoesTecnoSpeed {
  /** A conta permitida (`openfinance_contas_permitidas`) a que o protocolo pertence: vai em `accountId`. */
  contaPermitidaId: string;
  tipo: TipoDoExtratoTecnoSpeed;
  /** Só no cartão: os 4 últimos dígitos pedidos no protocolo. */
  cartaoFinal4?: string | null;
}

export type MotivoDescarteTecnoSpeed =
  | 'sem_transactionId' | 'valor' | 'data' | 'outro_cartao' | 'lado_contraditorio' | 'repetida_na_resposta';

export interface ResultadoTecnoSpeed {
  transacoes: TransacaoOpenFinance[];
  /** Quantas vieram em `transactionDuplicated` (lista ou número). */
  repetidas: number;
  /** As de `transactionDuplicated`, já convertidas (vazias quando a TecnoSpeed só manda o número). */
  transacoesRepetidas: TransacaoOpenFinance[];
  descartadas: Array<{ motivo: MotivoDescarteTecnoSpeed; transactionId: string | null }>;
  /** A data de lançamento veio diferente da data da transação (nada trocado). */
  comOutraDataDeLancamento: number;
}

type Obj = Record<string, unknown>;
type Lado = 'CREDIT' | 'DEBIT';

const ehObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
const texto = (v: unknown): string | null => {
  if (typeof v === 'string') { const t = v.trim(); return t ? t : null; }
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return null;
};
const primeiro = (o: Obj, chaves: readonly string[]): unknown => {
  for (const k of chaves) if (o[k] !== undefined && o[k] !== null && o[k] !== '') return o[k];
  return undefined;
};
const soDigitos = (v: string | null): string => (v ?? '').replace(/\D/g, '');

/** "150.00" · "1.234,56" · "1234,56" · "-12.5" · 150 → número; ilegível = null. */
export function valorDaTecnoSpeed(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v !== 'string') return null;
  let s = v.trim().replace(/^R\$\s*/i, '').replace(/\s/g, '');
  if (!/^[+-]?[\d.,]+$/.test(s)) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if ((s.match(/\./g) ?? []).length > 1) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** 'AAAA-MM-DD', ISO com hora (devolvido inteiro: a `fonteDoOpenFinance` acha o dia em Brasília) ou 'DD/MM/AAAA'; ilegível = null. */
export function dataDaTecnoSpeed(v: unknown): string | null {
  const s = texto(v);
  if (!s) return null;
  const br = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
  if (br) return `${br[3]}-${br[2]}-${br[1]}`;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  if (/^\d{4}-\d{2}-\d{2}T/.test(s) && !Number.isNaN(new Date(s).getTime())) return s;
  return null;
}

function ladoDoTexto(v: unknown): Lado | null {
  const s = (texto(v) ?? '').toUpperCase();
  if (['CREDIT', 'CREDITO', 'CRÉDITO', 'C', 'IN', 'ENTRADA'].includes(s)) return 'CREDIT';
  if (['DEBIT', 'DEBITO', 'DÉBITO', 'D', 'OUT', 'SAIDA', 'SAÍDA'].includes(s)) return 'DEBIT';
  return null;
}

/** O dia ('AAAA-MM-DD') de uma data já lida, para comparar transação × lançamento. */
const diaDe = (d: string): string => d.slice(0, 10);

interface Linha { bruta: Obj; ladoDoGrupo: Lado | null }
const LADOS_DO_GRUPO: ReadonlyArray<readonly [string, Lado]> = [['credit', 'CREDIT'], ['debit', 'DEBIT']];

/** As linhas de UM corpo: `transactions[]` (lado na linha) e/ou `transaction.{credit,debit}[]` (lado do grupo). */
function linhasDoCorpo(corpo: Obj, campoLista: 'transactions' | 'transactionDuplicated'): Linha[] | number {
  const v = corpo[campoLista];
  if (typeof v === 'number') return v;
  const saida: Linha[] = [];
  const doGrupo = (g: unknown) => {
    if (Array.isArray(g)) { for (const t of g) if (ehObj(t)) saida.push({ bruta: t, ladoDoGrupo: null }); return; }
    if (ehObj(g)) {
      for (const [k, lado] of LADOS_DO_GRUPO) {
        const lista = g[k];
        if (Array.isArray(lista)) for (const t of lista) if (ehObj(t)) saida.push({ bruta: t, ladoDoGrupo: lado });
      }
    }
  };
  doGrupo(v);
  if (campoLista === 'transactions') doGrupo(corpo.transaction);
  return saida;
}

/** O corpo cru → os corpos onde as listas moram (embrulhos `data`/`statement`; lista de páginas). */
function corposDe(resposta: unknown): Obj[] {
  if (Array.isArray(resposta)) {
    /* lista de TRANSAÇÕES solta (cada uma com transactionId) = um corpo só; senão, lista de páginas */
    if (resposta.some((x) => ehObj(x) && primeiro(x, ['transactionId', 'transaction_id']) !== undefined)) {
      return [{ transactions: resposta }];
    }
    return resposta.flatMap(corposDe);
  }
  if (!ehObj(resposta)) return [];
  const temLista = (o: Obj) => o.transactions !== undefined || o.transaction !== undefined || o.transactionDuplicated !== undefined;
  if (temLista(resposta)) return [resposta];
  for (const k of ['data', 'statement', 'result']) {
    const dentro = resposta[k];
    if (ehObj(dentro) || Array.isArray(dentro)) { const c = corposDe(dentro); if (c.length) return c; }
  }
  return [];
}

function converter(l: Linha, o: OpcoesTecnoSpeed, r: ResultadoTecnoSpeed): TransacaoOpenFinance | null {
  const t = l.bruta;
  const transactionId = texto(primeiro(t, ['transactionId', 'transaction_id', 'id']));
  if (!transactionId) { r.descartadas.push({ motivo: 'sem_transactionId', transactionId: null }); return null; }
  const descarta = (motivo: MotivoDescarteTecnoSpeed) => { r.descartadas.push({ motivo, transactionId }); return null; };

  if (o.tipo === 'CREDIT_CARD') {
    const pedido = soDigitos(o.cartaoFinal4 ?? null).slice(-4);
    const daLinha = soDigitos(texto(primeiro(t, ['cardNumber', 'card_number', 'cardLastDigits']))).slice(-4);
    if (pedido && daLinha && daLinha !== pedido) return descarta('outro_cartao');
  }

  const valor = valorDaTecnoSpeed(primeiro(t, ['amount', 'value', 'valor']));
  if (valor === null) return descarta('valor');
  const data = dataDaTecnoSpeed(primeiro(t, ['date', 'transactionDate', 'transaction_date']));
  if (!data) return descarta('data');

  const ladoDaLinha = ladoDoTexto(primeiro(t, ['transactionType', 'creditDebitType', 'type', 'nature']));
  if (l.ladoDoGrupo && ladoDaLinha && ladoDaLinha !== l.ladoDoGrupo) return descarta('lado_contraditorio');
  const lado: Lado | null = l.ladoDoGrupo ?? ladoDaLinha;

  const lancamento = dataDaTecnoSpeed(primeiro(t, ['postingDate', 'launchDate', 'bookingDate', 'posting_date']));
  if (lancamento && diaDe(lancamento) !== diaDe(data)) r.comOutraDataDeLancamento += 1;

  const descricao = texto(primeiro(t, ['description', 'descricao', 'historic'])) ?? '';
  const contraparte = texto(primeiro(t, ['name', 'counterpartName', 'counterpart', 'payeeName']));
  const juntou = contraparte && !descricao.toUpperCase().includes(contraparte.toUpperCase())
    ? (descricao ? `${descricao} · ${contraparte}` : contraparte) : descricao;

  return {
    id: transactionId,
    providerId: transactionId,
    accountId: o.contaPermitidaId,
    date: data,
    amount: lado ? Math.abs(valor) : valor,
    type: lado,
    status: texto(t.status)?.toUpperCase() ?? 'POSTED',
    description: juntou || null,
    descriptionRaw: descricao || null,
    currencyCode: texto(primeiro(t, ['currencyCode', 'currency'])) ?? null,
  };
}

export function transacoesDaTecnoSpeed(resposta: unknown, o: OpcoesTecnoSpeed): ResultadoTecnoSpeed {
  const r: ResultadoTecnoSpeed = { transacoes: [], repetidas: 0, transacoesRepetidas: [], descartadas: [], comOutraDataDeLancamento: 0 };
  const vistos = new Set<string>();
  for (const corpo of corposDe(resposta)) {
    const novas = linhasDoCorpo(corpo, 'transactions');
    if (Array.isArray(novas)) {
      for (const l of novas) {
        const t = converter(l, o, r);
        if (!t) continue;
        /* a sobreposição de páginas: o mesmo transactionId entra uma vez */
        if (vistos.has(t.id)) { r.descartadas.push({ motivo: 'repetida_na_resposta', transactionId: t.id }); continue; }
        vistos.add(t.id);
        r.transacoes.push(t);
      }
    }
    const dup = linhasDoCorpo(corpo, 'transactionDuplicated');
    if (typeof dup === 'number') { r.repetidas += Math.max(0, Math.trunc(dup)); continue; }
    for (const l of dup) {
      r.repetidas += 1;
      const t = converter(l, o, r);
      if (t && !vistos.has(t.id)) r.transacoesRepetidas.push(t);
    }
  }
  return r;
}
