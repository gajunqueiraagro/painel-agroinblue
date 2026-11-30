/**
 * LIVRO-CAIXA-ONDA2 · I2b — CASAR o RELATÓRIO do Farm Plus (lido pela I1b) com o NOSSO livro. Irmã de `casarLcdpr`, para a fonte
 * SEM conta e SEM CPF/CNPJ do participante (Chat 13/11 08:50): o casamento é por DATA + VALOR (centavo igual, mesmo sentido) + nº do
 * documento, e o NOME inteiro do participante só confirma ou desempata. Função pura: nada grava, nada marca. Um a um.
 *   P1 FORTE    — mesma data + (mesmo nº do documento OU nome parecido com o fornecedor)
 *   P2 PROVÁVEL — data a até N dias + (mesmo nº do documento OU nome parecido OU histórico parecido com a descrição)
 *   P3 COINCIDÊNCIA — data a até N dias e o valor, nada mais: NUNCA casa sozinha, o operador confirma
 * A fazenda NÃO entra na regra (no arquivo o Administrativo está dentro dos imóveis): ela só aparece como diferença.
 */
import { normalizarParaBusca } from '@/lib/texto/busca';
import { docNormalizado, historicoParecido, JANELA_DIAS_PADRAO, type LinhaDoSistema, type TotaisDoMes } from './casarLcdpr';
import type { LinhaDoRelatorio } from './lerRelatorioFarmPlus';

export interface LinhaDoSistemaComFazenda extends LinhaDoSistema { fazenda: string | null }
export type DiferencaDoRelatorio = 'data' | 'documento' | 'nome' | 'fazenda';
export interface ParDoRelatorio { arquivo: LinhaDoRelatorio; sistema: LinhaDoSistemaComFazenda; passada: 'forte' | 'provavel'; divergencias: DiferencaDoRelatorio[] }
export interface CoincidenciaDoRelatorio { arquivo: LinhaDoRelatorio; sistema: LinhaDoSistemaComFazenda }
export interface ResultadoDoRelatorio {
  bate: ParDoRelatorio[]; divergente: ParDoRelatorio[]; coincidencia: CoincidenciaDoRelatorio[];
  soNoArquivo: LinhaDoRelatorio[]; soNoSistema: LinhaDoSistemaComFazenda[]; porMes: TotaisDoMes[];
}

/** Palavras que não identificam ninguém ("Com", "de", "Ltda"…): ficam fora da comparação de nomes. */
const VAZIAS = new Set(['com', 'de', 'da', 'do', 'das', 'dos', 'e', 'ltda', 'sa', 's', 'a', 'me', 'epp', 'eireli', 'cia', 'comercio', 'produtos']);
const palavras = (s: string | null | undefined) => normalizarParaBusca(s ?? '').split(/[^a-z0-9]+/).filter(p => p.length >= 3 && !VAZIAS.has(p));

/** O nome do arquivo e o fornecedor do nosso lançamento são a mesma pessoa? A 1ª palavra que identifica é a mesma
 *  ("Unipetro MS Distrib de Petroleo Ltda" × "Unipetro MS Distribuidora"; "João Victor Rodrigues" × "João Vitor R. Ledesma"). */
export function nomeParecido(nomeDoArquivo: string, fornecedor: string | null): boolean {
  const a = palavras(nomeDoArquivo); const b = palavras(fornecedor);
  return a.length > 0 && b.length > 0 && a[0] === b[0];
}

const dias = (a: string, b: string) => Math.abs(Math.round((Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10))
  - Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10))) / 86400000));
const sentidoDo = (q: LinhaDoRelatorio): 'entrada' | 'saida' => (q.entradaCent > 0 ? 'entrada' : 'saida');
const valorDo = (q: LinhaDoRelatorio) => (q.entradaCent > 0 ? q.entradaCent : q.saidaCent);

/** `fazendaDoSistema`: o nome da fazenda do arquivo → o nome dela aqui (o que não estiver no mapa não acusa diferença). */
export function casarRelatorioFarmPlus(arquivo: readonly LinhaDoRelatorio[], sistema: readonly LinhaDoSistemaComFazenda[],
  fazendaDoSistema: Readonly<Record<string, string>> = {}, janelaDias = JANELA_DIAS_PADRAO): ResultadoDoRelatorio {
  const mesmoDoc = (q: LinhaDoRelatorio, s: LinhaDoSistemaComFazenda) => docNormalizado(q.numDoc) !== '' && docNormalizado(q.numDoc) === docNormalizado(s.numDoc);
  const nome = (q: LinhaDoRelatorio, s: LinhaDoSistemaComFazenda) => nomeParecido(q.participanteNome, s.fornecedor);
  const divergencias = (q: LinhaDoRelatorio, s: LinhaDoSistemaComFazenda): DiferencaDoRelatorio[] => {
    const d: DiferencaDoRelatorio[] = [];
    if (q.data !== s.data) d.push('data');
    if (docNormalizado(q.numDoc) !== '' && docNormalizado(s.numDoc) !== '' && !mesmoDoc(q, s)) d.push('documento');
    if (!nome(q, s)) d.push('nome');
    const faz = fazendaDoSistema[q.fazenda];
    if (faz != null && faz !== s.fazenda) d.push('fazenda');
    return d;
  };

  const arq = [...arquivo].sort((a, b) => a.data.localeCompare(b.data) || a.linha - b.linha);
  const sis = [...sistema].sort((a, b) => a.data.localeCompare(b.data) || a.id.localeCompare(b.id));
  const usadoArq = new Set<number>(); const usadoSis = new Set<string>();
  const out: ResultadoDoRelatorio = { bate: [], divergente: [], coincidencia: [], soNoArquivo: [], soNoSistema: [], porMes: [] };

  const passada = (aceita: (q: LinhaDoRelatorio, s: LinhaDoSistemaComFazenda) => boolean,
    guardar: (q: LinhaDoRelatorio, s: LinhaDoSistemaComFazenda) => void) => {
    for (const q of arq) {
      if (usadoArq.has(q.linha)) continue;
      let melhor: LinhaDoSistemaComFazenda | null = null;
      for (const s of sis) {
        if (usadoSis.has(s.id) || s.valorCent !== valorDo(q) || s.sentido !== sentidoDo(q) || !aceita(q, s)) continue;
        /* desempate: o mais perto na data; empatado, o de nome parecido */
        if (melhor == null || dias(q.data, s.data) < dias(q.data, melhor.data)
          || (dias(q.data, s.data) === dias(q.data, melhor.data) && nome(q, s) && !nome(q, melhor))) melhor = s;
      }
      if (melhor != null) { usadoArq.add(q.linha); usadoSis.add(melhor.id); guardar(q, melhor); }
    }
  };
  const par = (p: 'forte' | 'provavel') => (q: LinhaDoRelatorio, s: LinhaDoSistemaComFazenda) => {
    const d = divergencias(q, s);
    (d.length === 0 ? out.bate : out.divergente).push({ arquivo: q, sistema: s, passada: p, divergencias: d });
  };

  passada((q, s) => q.data === s.data && (mesmoDoc(q, s) || nome(q, s)), par('forte'));
  passada((q, s) => dias(q.data, s.data) <= janelaDias && (mesmoDoc(q, s) || nome(q, s) || historicoParecido(q.hist, s)), par('provavel'));
  passada((q, s) => dias(q.data, s.data) <= janelaDias, (q, s) => out.coincidencia.push({ arquivo: q, sistema: s }));

  out.soNoArquivo = arq.filter(q => !usadoArq.has(q.linha));
  out.soNoSistema = sis.filter(s => !usadoSis.has(s.id));

  const meses = new Map<string, TotaisDoMes>();
  const mes = (m: string) => { let t = meses.get(m); if (t == null) { t = { mes: m, arquivoEntrada: 0, arquivoSaida: 0, sistemaEntrada: 0, sistemaSaida: 0 }; meses.set(m, t); } return t; };
  for (const q of arquivo) { const t = mes(q.data.slice(0, 7)); t.arquivoEntrada += q.entradaCent; t.arquivoSaida += q.saidaCent; }
  for (const s of sistema) { const t = mes(s.data.slice(0, 7)); if (s.sentido === 'entrada') t.sistemaEntrada += s.valorCent; else t.sistemaSaida += s.valorCent; }
  out.porMes = [...meses.values()].sort((a, b) => a.mes.localeCompare(b.mes));
  return out;
}
