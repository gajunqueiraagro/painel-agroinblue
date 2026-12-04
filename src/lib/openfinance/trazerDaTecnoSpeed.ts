/**
 * OF-TECNOSPEED-F5c — "Trazer do banco" para a conta da TecnoSpeed (a regra pura; a tela só liga). O provedor é ASSÍNCRONO: pedir o
 * protocolo (gasta 1 das 4 buscas do dia; 6 h entre elas) → esperar o banco (o resultado não gasta) → o corpo vira as transações
 * (`transacoesDaTecnoSpeed`, do Code 2) → a MESMA fonte do OFX/Pluggy (`fonteDoOpenFinance`) → a prévia de sempre.
 */
import { fonteDoOpenFinance, type ResultadoOpenFinance } from '@/lib/financeiro/parser/openFinance';
import { transacoesDaTecnoSpeed } from '@/lib/financeiro/parser/openFinanceTecnoSpeed';

/** sem extrato no sistema, a 1ª busca vai 90 dias para trás (o retroativo do provedor é 12 meses; a franquia é por protocolo) */
export const DIAS_DA_PRIMEIRA_BUSCA = 90;
/** o resultado se relê a cada 20 s (o provedor deixa 3 por minuto), até 10 min */
export const RELER_RESULTADO_MS = 20_000;
export const RELER_RESULTADO_NO_MAXIMO = 30;

const menosDias = (dia: string, n: number) => { const d = new Date(`${dia}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };

/** o período da busca: desde o ÚLTIMO dia já importado (relê aquele dia; a prévia não repete), ou 90 dias sem extrato; até hoje.
 *  (a borda ainda põe 2 dias de folga antes do "de": data da transação × lançamento) */
export function periodoDaBusca(ultimoDia: string | null, hoje: string): { de: string; ate: string; corte: string | null } {
  if (ultimoDia && ultimoDia <= hoje) return { de: ultimoDia, ate: hoje, corte: ultimoDia };
  return { de: menosDias(hoje, DIAS_DA_PRIMEIRA_BUSCA), ate: hoje, corte: null };
}

/** o corpo do protocolo pronto → a fonte da prévia de sempre (só conta corrente: o cartão espera a decisão da fatura) */
export function fonteDaTecnoSpeed(resposta: unknown, o: { permitidaId: string; de: string; ate: string; hoje: string; corte: string | null }):
  { resultado: ResultadoOpenFinance; repetidas: number; descartadas: number; outraData: number } {
  const t = transacoesDaTecnoSpeed(resposta, { contaPermitidaId: o.permitidaId, tipo: 'BANK' });
  /* a borda pediu 2 dias a mais antes do "de": o que cai neles e já está no sistema a prévia acusa como repetido; o período da fonte é o pedido */
  const de = menosDias(o.de, 2);
  const resultado = fonteDoOpenFinance({ id: o.permitidaId, type: 'BANK', subtype: 'CHECKING_ACCOUNT', balance: null, currencyCode: 'BRL' }, t.transacoes,
    { de, ate: o.ate, buscadoEm: o.hoje, desde: o.corte ? menosDias(o.corte, 2) : null });
  return { resultado, repetidas: t.repetidas, descartadas: t.descartadas.length, outraData: t.comOutraDataDeLancamento };
}

/** a frase da última busca (para o "Ver a última busca", que não gasta) */
export function fraseDaUltimaBusca(p: { criado_em: string; sucesso: boolean | null } | null): string | null {
  if (!p) return null;
  const quando = new Date(p.criado_em).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '');
  return p.sucesso === true ? `Última busca com sucesso: ${quando}` : p.sucesso === false ? `Última busca falhou: ${quando}` : `Busca em andamento desde ${quando}`;
}

/* ─── F5c régua (Chat 04/12 07:22): frases CURTAS e inteiras; o número vem da mesma fonte das contagens ─── */
const SEIS_HORAS_MS = 6 * 3600_000;
const ddmmHHmm = (iso: string) => new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', '');

/** a frase do bloqueio: só o que importa, inteira — "Próxima busca: 04/12 13:42" */
export function fraseDaProximaBusca(proximaEm: string | null): string | null {
  if (!proximaEm || Number.isNaN(new Date(proximaEm).getTime())) return null;
  return `Próxima busca: ${ddmmHHmm(proximaEm)}`;
}

/** já ao abrir: a última busca com sucesso há menos de 6 h bloqueia o "Buscar agora" até ela + 6 h (a borda segue a autoridade: o limite
 *  de 4 por dia só ela sabe e devolve `proxima_em` na recusa) */
export function bloqueioPelaUltima(ultima: { criado_em: string; sucesso: boolean | null } | null, agoraMs: number): string | null {
  if (!ultima || ultima.sucesso !== true) return null;
  const fim = new Date(ultima.criado_em).getTime() + SEIS_HORAS_MS;
  return Number.isFinite(fim) && fim > agoraMs ? new Date(fim).toISOString() : null;
}

/** "O banco mandou 40 movimentos" — N = as linhas da prévia (a MESMA fonte de Novas/Já no sistema/Diferentes), sem "(s)" */
export function fraseDoRecebido(n: number, repetidasNaTecnoSpeed: number): string {
  const base = `O banco mandou ${n} ${n === 1 ? 'movimento' : 'movimentos'}`;
  return repetidasNaTecnoSpeed > 0 ? `${base}; ${repetidasNaTecnoSpeed} ${repetidasNaTecnoSpeed === 1 ? 'repetido ficou' : 'repetidos ficaram'} fora.` : `${base}. Confira e grave.`;
}

/** o selo CURTO da situação (o detalhe do "diferente" vai no ⓘ/title, nunca na célula) */
export const SELO_DA_SITUACAO: Record<'nova' | 'ja' | 'diferente', string> = { nova: 'nova', ja: 'já no sistema', diferente: 'diferente' };
