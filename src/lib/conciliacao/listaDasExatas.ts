/**
 * CONC-EXATA-LISTA-01 (mock v2 aprovado, Gabriel 02/12 11:25; grupo "outra conta" depois — D1 = b) — a LISTA SÓ DAS EXATAS da Conferência:
 * uma linha por par (o movimento sem par do banco × o lançamento que o motor deu como EXATO, da MESMA conta), para aprovar uma a uma ou em
 * massa. PURA: quem decide o que é exata é o motor (`estadoDaLinhaSemPar`); aqui só se monta a linha com o dado que a mesa já tem (o
 * candidato do espelho: competência, vencimento, fornecedor, subcentro, NF, status) — nada inventado (sem fazenda/forma: a fonte não traz).
 * Cada lançamento entra UMA vez (o 1º movimento que o pediu, na ordem da mesa); o "Não é esta" desta sessão tira a linha.
 */
import type { EspOfx } from '@/components/conciliacao/TabelaExtratoDoMes';
import type { EspCandidato } from './mesaDoDia';
import type { EstadoDaLinhaSemPar } from './motorAmpliado';

export interface LinhaDaExata {
  extratoId: string;
  data: string | null;
  historico: string | null;
  valorExtrato: number;
  lancamentoId: string;
  /** o que se aplica: o saldo LIVRE do lançamento (o mesmo que o "Casar" leva) */
  valor: number;
  competencia: string | null;
  vencimento: string | null;
  descricao: string | null;
  fornecedor: string | null;
  subcentro: string | null;
  nf: string | null;
  status: string | null;
  deltaDias: number | null;
  /** o que casou, para o title do "Por que": "valor igual · CNPJ do fornecedor no banco · pago 2 dias depois" */
  porque: string;
}

function fraseDoPorque(deltaDias: number | null, documento: 'cnpj' | 'raiz' | null | undefined, nf: string | null): string {
  const partes = ['valor igual'];
  if (documento === 'cnpj') partes.push('CNPJ do fornecedor no banco');
  else if (documento === 'raiz') partes.push('CNPJ de outra filial no banco');
  else partes.push('fornecedor no texto do banco');
  if (nf) partes.push(`NF ${nf}`);
  if (deltaDias != null) partes.push(deltaDias === 0 ? 'mesma data' : `${Math.abs(deltaDias)} dia${Math.abs(deltaDias) === 1 ? '' : 's'} de diferença`);
  return partes.join(' · ');
}

export function linhasDasExatas(
  semPar: readonly EspOfx[], estadoDe: (e: EspOfx) => EstadoDaLinhaSemPar | undefined,
  candidatos: ReadonlyMap<string, EspCandidato>, descartadas: ReadonlySet<string>,
): LinhaDaExata[] {
  const usados = new Set<string>();
  const linhas: LinhaDaExata[] = [];
  for (const e of semPar) {
    if (descartadas.has(e.extrato_id)) continue;
    const est = estadoDe(e);
    if (est?.tipo !== 'exata' || est.candidato.outraConta) continue;
    const c = est.candidato;
    if (usados.has(c.id)) continue;
    usados.add(c.id);
    const esp = candidatos.get(c.id);
    const nf = esp?.numero_documento ?? c.numeroDocumento ?? null;
    linhas.push({
      extratoId: e.extrato_id, data: e.data, historico: e.historico, valorExtrato: e.valor,
      lancamentoId: c.id, valor: Math.abs(c.saldo),
      competencia: esp?.competencia ?? null, vencimento: esp?.data_vencimento ?? c.vencimento ?? null,
      descricao: esp?.descricao ?? c.descricao, fornecedor: esp?.fornecedor ?? c.favorecido,
      subcentro: esp?.subcentro ?? null, nf, status: esp?.status_transacao ?? c.status,
      deltaDias: c.deltaDias, porque: fraseDoPorque(c.deltaDias, c.documentoCasa, nf),
    });
  }
  return linhas;
}

/** O total da coluna Valor do banco (aditiva) e o das marcadas. */
export function totaisDasExatas(linhas: readonly LinhaDaExata[], marcadas: ReadonlySet<string>): { total: number; marcadas: number; nMarcadas: number } {
  let total = 0; let soma = 0; let n = 0;
  for (const l of linhas) {
    total += l.valorExtrato;
    if (marcadas.has(l.extratoId)) { soma += l.valorExtrato; n += 1; }
  }
  return { total: Math.round(total * 100) / 100, marcadas: Math.round(soma * 100) / 100, nMarcadas: n };
}
