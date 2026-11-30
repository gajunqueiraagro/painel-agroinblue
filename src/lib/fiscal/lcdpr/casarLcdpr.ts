/**
 * LIVRO-CAIXA-ONDA2 · I2 — CASAR o LCDPR de outro sistema (Q100 lido pela I1) com o NOSSO livro. Função pura: nada grava, nada marca.
 * Um a um: quem casa sai do páreo. Em toda passada o VALOR é o mesmo em centavos inteiros (R$ 0,01 é diferença — a regra da casa;
 * NÃO usa o `valorIgual` de duplicidadeImportacao.ts, que aceita ±1 centavo) e o mesmo sentido (entrada × saída).
 *   P1 FORTE    — mesma data + mesma conta + (mesmo nº do documento OU mesmo participante)
 *   P2 PROVÁVEL — data a até N dias + (mesmo participante OU histórico parecido com a descrição/fornecedor, sem acento)
 *   P3 COINCIDÊNCIA — data a até N dias e o valor, nada mais: NUNCA casa sozinha, o operador confirma
 * O que sobra de cada lado é dito ("só no arquivo" / "só no sistema"), nunca escondido (mesma lógica da gêmea do P140).
 */
import { normalizarParaBusca } from '@/lib/texto/busca';
import type { ContaLcdpr, LinhaQ100 } from './lerLcdpr';

/** Uma linha do NOSSO livro (a parte que entra, do produtor, no ano), já com o valor em centavos e o sentido. */
export interface LinhaDoSistema {
  id: string; data: string; valorCent: number; sentido: 'entrada' | 'saida';
  /** nº da conta bancária (só dígitos, com o DV); null = sem conta / espécie */
  contaNumero: string | null; numDoc: string | null; participante: string | null; descricao: string; fornecedor: string | null;
}

export type CampoDivergente = 'data' | 'conta' | 'documento' | 'participante';
export type Passada = 'forte' | 'provavel';
export interface Par { arquivo: LinhaQ100; sistema: LinhaDoSistema; passada: Passada; divergencias: CampoDivergente[] }
export interface Coincidencia { arquivo: LinhaQ100; sistema: LinhaDoSistema }
export interface TotaisDoMes { mes: string; arquivoEntrada: number; arquivoSaida: number; sistemaEntrada: number; sistemaSaida: number }

export interface ResultadoCasamento {
  bate: Par[]; divergente: Par[]; coincidencia: Coincidencia[]; soNoArquivo: LinhaQ100[]; soNoSistema: LinhaDoSistema[];
  porMes: TotaisDoMes[];
}

/** Janela de dias da P2/P3 (proposta 3 — o Gabriel decide). */
export const JANELA_DIAS_PADRAO = 3;

const semZeros = (s: string) => s.replace(/^0+/, '');
const dig = (s: string | null | undefined) => (s ?? '').replace(/\D/g, '');
/** nº do documento comparável: os dígitos sem zeros à esquerda; sem dígitos, o texto sem acento. */
export function docNormalizado(s: string | null | undefined): string {
  const d = semZeros(dig(s));
  return d !== '' ? d : normalizarParaBusca(s ?? '').replace(/\s+/g, '');
}
const dias = (a: string, b: string) => Math.abs(Math.round((Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10))
  - Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10))) / 86400000));

const sentidoDo = (q: LinhaQ100): 'entrada' | 'saida' => (q.entradaCent > 0 ? 'entrada' : 'saida');
const valorDo = (q: LinhaQ100) => (q.entradaCent > 0 ? q.entradaCent : q.saidaCent);

/** Palavras do histórico (4 letras ou mais, sem acento) que aparecem na descrição ou no fornecedor do nosso lançamento. */
export function historicoParecido(hist: string, s: LinhaDoSistema): boolean {
  const alvo = normalizarParaBusca(`${s.descricao} ${s.fornecedor ?? ''}`);
  return normalizarParaBusca(hist).split(/[^a-z0-9]+/).filter(p => p.length >= 4).some(p => alvo.includes(p));
}

export function casarLcdpr(q100: readonly LinhaQ100[], contas: readonly ContaLcdpr[], sistema: readonly LinhaDoSistema[],
  janelaDias = JANELA_DIAS_PADRAO): ResultadoCasamento {
  const contaDoArquivo = new Map(contas.map(c => [c.cod, semZeros(c.numero)]));
  /** "000" (espécie) e "999" (em trânsito) casam com "sem conta" no sistema. */
  const contaDe = (q: LinhaQ100): string | null => (q.codConta === '000' || q.codConta === '999' ? null : contaDoArquivo.get(q.codConta) ?? `?${q.codConta}`);
  const mesmaConta = (q: LinhaQ100, s: LinhaDoSistema) => contaDe(q) === (s.contaNumero == null ? null : semZeros(dig(s.contaNumero)));
  const mesmoDoc = (q: LinhaQ100, s: LinhaDoSistema) => docNormalizado(q.numDoc) !== '' && docNormalizado(q.numDoc) === docNormalizado(s.numDoc);
  const mesmoPart = (q: LinhaQ100, s: LinhaDoSistema) => q.idPartic !== '' && q.idPartic === dig(s.participante);
  const divergencias = (q: LinhaQ100, s: LinhaDoSistema): CampoDivergente[] => {
    const d: CampoDivergente[] = [];
    if (q.data !== s.data) d.push('data');
    if (!mesmaConta(q, s)) d.push('conta');
    if (docNormalizado(q.numDoc) !== docNormalizado(s.numDoc)) d.push('documento');
    if (q.idPartic !== dig(s.participante)) d.push('participante');
    return d;
  };

  /* ordem estável dos dois lados: data, nº do documento, participante, posição */
  const arq = [...q100].sort((a, b) => a.data.localeCompare(b.data) || docNormalizado(a.numDoc).localeCompare(docNormalizado(b.numDoc))
    || a.idPartic.localeCompare(b.idPartic) || a.linha - b.linha);
  const sis = [...sistema].sort((a, b) => a.data.localeCompare(b.data) || docNormalizado(a.numDoc).localeCompare(docNormalizado(b.numDoc))
    || dig(a.participante).localeCompare(dig(b.participante)) || a.id.localeCompare(b.id));
  const usadoArq = new Set<number>(); const usadoSis = new Set<string>();
  const out: ResultadoCasamento = { bate: [], divergente: [], coincidencia: [], soNoArquivo: [], soNoSistema: [], porMes: [] };

  const passada = (aceita: (q: LinhaQ100, s: LinhaDoSistema) => boolean, guardar: (q: LinhaQ100, s: LinhaDoSistema) => void) => {
    for (const q of arq) {
      if (usadoArq.has(q.linha)) continue;
      let melhor: LinhaDoSistema | null = null;
      for (const s of sis) {
        if (usadoSis.has(s.id) || s.valorCent !== valorDo(q) || s.sentido !== sentidoDo(q) || !aceita(q, s)) continue;
        if (melhor == null || dias(q.data, s.data) < dias(q.data, melhor.data)) melhor = s;
      }
      if (melhor != null) { usadoArq.add(q.linha); usadoSis.add(melhor.id); guardar(q, melhor); }
    }
  };
  const par = (p: Passada) => (q: LinhaQ100, s: LinhaDoSistema) => {
    const d = divergencias(q, s);
    (d.length === 0 ? out.bate : out.divergente).push({ arquivo: q, sistema: s, passada: p, divergencias: d });
  };

  passada((q, s) => q.data === s.data && mesmaConta(q, s) && (mesmoDoc(q, s) || mesmoPart(q, s)), par('forte'));
  passada((q, s) => dias(q.data, s.data) <= janelaDias && (mesmoPart(q, s) || historicoParecido(q.hist, s)), par('provavel'));
  passada((q, s) => dias(q.data, s.data) <= janelaDias, (q, s) => out.coincidencia.push({ arquivo: q, sistema: s }));

  out.soNoArquivo = arq.filter(q => !usadoArq.has(q.linha));
  out.soNoSistema = sis.filter(s => !usadoSis.has(s.id));

  const meses = new Map<string, TotaisDoMes>();
  const mes = (m: string) => { let t = meses.get(m); if (t == null) { t = { mes: m, arquivoEntrada: 0, arquivoSaida: 0, sistemaEntrada: 0, sistemaSaida: 0 }; meses.set(m, t); } return t; };
  for (const q of q100) { const t = mes(q.data.slice(0, 7)); t.arquivoEntrada += q.entradaCent; t.arquivoSaida += q.saidaCent; }
  for (const s of sistema) { const t = mes(s.data.slice(0, 7)); if (s.sentido === 'entrada') t.sistemaEntrada += s.valorCent; else t.sistemaSaida += s.valorCent; }
  out.porMes = [...meses.values()].sort((a, b) => a.mes.localeCompare(b.mes));
  return out;
}
