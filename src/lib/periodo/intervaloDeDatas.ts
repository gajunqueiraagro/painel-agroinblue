/**
 * UI-PERIODO-01 (Gabriel 04/11/2026, modelo AgriWebb) — as regras do componente único de período, sem tela: o intervalo de DATAS
 * (início e fim, inclusivos), os atalhos, o rótulo do gatilho, a grade do calendário e o clique no dia.
 *
 * ⚠ DATAS SÃO TEXTO 'AAAA-MM-DD', nunca `Date`: um `new Date('2026-07-01')` é meia-noite UTC e, no fuso de Brasília, vira 30/06 às 21h —
 *   o mês do início mudaria sozinho. A conta de calendário usa `Date` só com ano/mês/dia locais (`new Date(a, m, d)`), e volta para texto.
 * ⚠ A SAFRA NUNCA É FIXA AQUI: o "Esta safra / Última safra" sai do cadastro (`financeiro_safras`: data_inicio, data_fim, escopo), pela
 *   atividade da tela. Hoje todas as safras do proto vão de julho a junho; se o cadastro mudar, o atalho muda junto.
 */

export interface Intervalo {
  /** 'AAAA-MM-DD' */
  de: string;
  /** 'AAAA-MM-DD', inclusivo */
  ate: string;
  /** o nome do atalho que o escolheu ("Safra 26/27 · jul/26–jun/27"), para o gatilho; `null` = datas livres */
  nome?: string | null;
}

export type AtividadeDaSafra = 'pecuaria' | 'agricultura';

export interface SafraDoCadastro {
  id: string;
  /** o código do cadastro ("26/27-Pec") */
  codigo: string;
  atividade: AtividadeDaSafra;
  /** 'AAAA-MM-DD' (data_inicio e data_fim do cadastro) */
  de: string;
  ate: string;
}

export type ModoDoPeriodo = 'datas' | 'mes' | 'ano';

export interface AtalhoDoPeriodo {
  id: string;
  rotulo: string;
  /** o texto inteiro, quando o rótulo é curto (as datas da safra) */
  titulo?: string;
  intervalo: Intervalo;
}

export const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const MESES_LONGOS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const ROTULO_ATIVIDADE: Record<AtividadeDaSafra, string> = { pecuaria: 'Pecuária', agricultura: 'Lavoura' };

const p2 = (n: number) => String(n).padStart(2, '0');
/** a data local (ano, mês 0–11, dia) em texto; o `Date` normaliza o mês/dia fora da faixa (mês −1 = dezembro do ano anterior) */
export function dataTexto(ano: number, mes0: number, dia: number): string {
  const d = new Date(ano, mes0, dia);
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
}
export const partes = (t: string): { ano: number; mes0: number; dia: number } => ({
  ano: Number(t.slice(0, 4)), mes0: Number(t.slice(5, 7)) - 1, dia: Number(t.slice(8, 10)),
});
export const inicioDoMes = (ano: number, mes0: number) => dataTexto(ano, mes0, 1);
export const fimDoMes = (ano: number, mes0: number) => dataTexto(ano, mes0 + 1, 0);
export const intervaloDoMes = (ano: number, mes0: number): Intervalo => ({ de: inicioDoMes(ano, mes0), ate: fimDoMes(ano, mes0) });
export const intervaloDoAno = (ano: number): Intervalo => ({ de: `${ano}-01-01`, ate: `${ano}-12-31` });
/** "05/11/2026" */
export const dataCurta = (t: string) => `${t.slice(8, 10)}/${t.slice(5, 7)}/${t.slice(0, 4)}`;
/** "jul/26" */
export const mesAno = (t: string) => `${MESES_CURTOS[partes(t).mes0]}/${t.slice(2, 4)}`;

/** O código da safra sem o sufixo da atividade ("26/27-Pec" → "26/27"): dentro do rótulo a atividade já vem escrita. */
export const codigoCurto = (s: SafraDoCadastro) => s.codigo.replace(/-[A-Za-zÀ-ú]+$/, '');

/** "Safra 26/27 · jul/26–jun/27" (com "· Pecuária" no fim quando a tela tem mais de uma atividade) */
export function rotuloDaSafra(s: SafraDoCadastro, comAtividade = false): string {
  return `Safra ${codigoCurto(s)} · ${mesAno(s.de)}–${mesAno(s.ate)}${comAtividade ? ` · ${ROTULO_ATIVIDADE[s.atividade]}` : ''}`;
}

export const ehMesInteiro = (i: Intervalo) => i.de.slice(8) === '01' && i.ate === fimDoMes(partes(i.de).ano, partes(i.de).mes0);
export const ehAnoInteiro = (i: Intervalo) => i.de.slice(5) === '01-01' && i.ate.slice(5) === '12-31' && i.de.slice(0, 4) === i.ate.slice(0, 4);

/** PERIODO-MESES-ANOS-01 — de 01/01 de um ano a 31/12 de outro ("2024 a 2026") e do dia 1 de um mês ao último de outro ("set/2025 a mar/2026") */
export const ehAnosInteiros = (i: Intervalo) => i.de.slice(5) === '01-01' && i.ate.slice(5) === '12-31' && i.de.slice(0, 4) < i.ate.slice(0, 4);
export const ehMesesInteiros = (i: Intervalo) => i.de.slice(8) === '01' && i.ate === fimDoMes(partes(i.ate).ano, partes(i.ate).mes0) && i.de.slice(0, 7) < i.ate.slice(0, 7);
const mesLongo = (t: string) => `${MESES_CURTOS[partes(t).mes0]}/${t.slice(0, 4)}`;

/** O texto do gatilho: o nome do atalho; senão "out/2026", "2026", "2024 a 2026", "set/2025 a mar/2026" ou "01/09/2026 – 15/10/2026". */
export function rotuloDoIntervalo(i: Intervalo | null | undefined): string {
  if (!i) return 'Escolher período';
  if (i.nome) return i.nome;
  if (ehMesInteiro(i)) return mesLongo(i.de);
  if (ehAnoInteiro(i)) return i.de.slice(0, 4);
  if (ehAnosInteiros(i)) return `${i.de.slice(0, 4)} a ${i.ate.slice(0, 4)}`;
  if (ehMesesInteiros(i)) return `${mesLongo(i.de)} a ${mesLongo(i.ate)}`;
  return `${dataCurta(i.de)} – ${dataCurta(i.ate)}`;
}

/** "Safras 23/24 a 25/26 · jul/23–jun/26" (uma só: o rótulo de sempre) */
export function rotuloDasSafras(a: SafraDoCadastro, b: SafraDoCadastro): string {
  return a.id === b.id ? rotuloDaSafra(a) : `Safras ${codigoCurto(a)} a ${codigoCurto(b)} · ${mesAno(a.de)}–${mesAno(b.ate)}`;
}

/** A safra que contém o dia (pelas datas do cadastro); a "anterior" é a de início mais recente antes dela. */
export function safraQueContem(safras: readonly SafraDoCadastro[], atividade: AtividadeDaSafra, dia: string): SafraDoCadastro | null {
  return safras.find((s) => s.atividade === atividade && s.de <= dia && dia <= s.ate) ?? null;
}
export function safraAnteriorA(safras: readonly SafraDoCadastro[], s: SafraDoCadastro): SafraDoCadastro | null {
  return safras.filter((x) => x.atividade === s.atividade && x.de < s.de).sort((a, b) => b.de.localeCompare(a.de))[0] ?? null;
}

/**
 * Os atalhos, na ordem do pedido (PERIODO-MESES-ANOS-01, Gabriel 27/11): Este mês · Próximo mês · Mês passado · Este ano · Ano passado ·
 * 12 meses · Safra (o "Todos" é gesto do popup, só nas telas que aceitam "sem período"). A "Última safra" saiu: outra safra se escolhe no
 * modo Safras. No modo `mes` só os de um mês; no `ano`, os de ano.
 * Com mais de uma atividade, a safra sai por atividade ("Safra · Pecuária", "Safra · Lavoura") — salvo quando as datas são as mesmas nas
 * atividades: aí uma só ("Safra").
 */
export function atalhosDoPeriodo(e: {
  hoje: string; modo: ModoDoPeriodo; safras: readonly SafraDoCadastro[]; atividades: readonly AtividadeDaSafra[];
}): AtalhoDoPeriodo[] {
  const { ano, mes0 } = partes(e.hoje);
  const lista: AtalhoDoPeriodo[] = [];
  /* FIN-FILTROS-LAYOUT-01 (Gabriel 01/12 09:44): a ordem do tempo, do passado ao futuro — Mês pass. · Este mês · Próx. mês · Ano pass. ·
     Este ano · Próx. ano · Safra (· Todos, gesto do popup). Sai "12 meses"; entra "Próx. ano" (só no modo datas, como o Próx. mês). */
  if (e.modo !== 'ano') {
    lista.push({ id: 'mes-passado', rotulo: 'Mês passado', intervalo: intervaloDoMes(ano, mes0 - 1) });
    lista.push({ id: 'este-mes', rotulo: 'Este mês', intervalo: intervaloDoMes(ano, mes0) });
    if (e.modo === 'datas') lista.push({ id: 'proximo-mes', rotulo: 'Próximo mês', intervalo: intervaloDoMes(ano, mes0 + 1) });
  }
  if (e.modo === 'mes') return lista;
  lista.push({ id: 'ultimo-ano', rotulo: 'Ano passado', intervalo: intervaloDoAno(ano - 1) });
  lista.push({ id: 'este-ano', rotulo: 'Este ano', intervalo: intervaloDoAno(ano) });
  if (e.modo === 'ano') return lista;
  lista.push({ id: 'proximo-ano', rotulo: 'Próximo ano', intervalo: intervaloDoAno(ano + 1) });
  /* UI-PERIODO-01b (Gabriel 04/11 18:03): telas com as duas atividades (Painel, CPR) — quando a safra de hoje e a anterior têm as MESMAS datas
     nas duas (hoje todas vão de julho a junho), um atalho só ("Esta safra"), sem o "· Pecuária"/"· Lavoura"; datas diferentes = um por atividade */
  const chave = (at: AtividadeDaSafra) => {
    const esta = safraQueContem(e.safras, at, e.hoje);
    const ant = esta ? safraAnteriorA(e.safras, esta) : null;
    return esta ? `${esta.de}|${esta.ate}|${ant?.de ?? ''}|${ant?.ate ?? ''}` : null;
  };
  const comSafra = e.atividades.filter((at) => chave(at) != null);
  const mesmas = comSafra.length > 1 && comSafra.every((at) => chave(at) === chave(comSafra[0]));
  /* HOTFIX 02/12 (Gabriel 14:16, Vera: "Safra · Pecuária" com UM atalho só tirava o "Todos" da caixa) — o "· Atividade" só quando saem
     DOIS atalhos de safra de verdade; com um, o rótulo é "Safra" em todo cliente (o layout não depende do cadastro) */
  const alvo = mesmas ? comSafra.slice(0, 1) : comSafra;
  const varias = alvo.length > 1;
  /* o NOME e o title dizem a atividade quando a safra não é das duas (Vera: só pecuária) */
  const comAtividade = e.atividades.length > 1 && !mesmas;
  for (const at of alvo) {
    const esta = safraQueContem(e.safras, at, e.hoje);
    if (!esta) continue;
    const suf = varias ? ` · ${ROTULO_ATIVIDADE[at]}` : '';
    lista.push({ id: `esta-safra-${at}`, rotulo: `Safra${suf}`, titulo: rotuloDaSafra(esta, comAtividade),
      intervalo: { de: esta.de, ate: esta.ate, nome: rotuloDaSafra(esta, comAtividade) } });
  }
  return lista;
}

/** As 42 casas do mês (6 semanas, começando na segunda-feira), cada uma com a data e se é do mês. */
export function gradeDoMes(ano: number, mes0: number): { data: string; doMes: boolean; dia: number }[] {
  const primeiro = new Date(ano, mes0, 1);
  const recuo = (primeiro.getDay() + 6) % 7; // segunda = 0
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(ano, mes0, 1 - recuo + i);
    return { data: dataTexto(d.getFullYear(), d.getMonth(), d.getDate()), doMes: d.getMonth() === mes0, dia: d.getDate() };
  });
}

/**
 * O rascunho do popup enquanto se clica: o 1º clique marca o início; o 2º, o fim. PERIODO-MESES-ANOS-01: o 2º clique ANTES do início troca
 * os dois (nunca um período ao contrário) — `fimDoInicio` guarda o fim da peça do 1º clique (o mês, o ano ou a safra inteira).
 */
export interface Rascunho { de: string | null; ate: string | null; nome: string | null; fimDoInicio?: string | null; todos?: boolean }
/** um clique numa PEÇA (um dia, um mês, um ano, uma safra): o 1º marca o início; o 2º fecha, trocando as pontas se veio antes */
export function cliqueNaPeca(r: Rascunho, peca: Intervalo): Rascunho {
  if (!r.de || r.ate) return { de: peca.de, ate: null, nome: null, fimDoInicio: peca.ate };
  if (peca.de < r.de) return { de: peca.de, ate: r.fimDoInicio ?? r.de, nome: null };
  return { de: r.de, ate: peca.ate, nome: null };
}
export function cliqueNoDia(r: Rascunho, dia: string, porMes = false): Rascunho {
  /* `porMes` (telas de dado MENSAL, como a DRE): o clique escolhe o MÊS do dia — o início vai ao dia 1, o fim ao último dia */
  const { ano, mes0 } = partes(dia);
  return cliqueNaPeca(r, porMes ? intervaloDoMes(ano, mes0) : { de: dia, ate: dia });
}
/** a peça está numa ponta do rascunho ('ponta') ou inteira entre as pontas ('entre') — a pintura das grades de mês, ano e safra */
export function marcaDaPeca(r: Rascunho, peca: Intervalo): 'ponta' | 'entre' | null {
  if (r.todos || !r.de) return null;
  const fim = r.ate ?? r.fimDoInicio ?? r.de;
  if ((r.de >= peca.de && r.de <= peca.ate) || (r.ate !== null && r.ate >= peca.de && r.ate <= peca.ate)) return 'ponta';
  if (r.ate !== null && peca.de > r.de && peca.ate < fim) return 'entre';
  return null;
}

/** O nome do período quando ele bate com um atalho (o período lido da URL não traz nome: "Safra 25/26 · jul/25–jun/26" volta sozinho). */
export function nomePeloAtalho(i: Intervalo, atalhos: readonly AtalhoDoPeriodo[]): string | null {
  return i.nome ?? atalhos.find((a) => a.intervalo.nome && a.intervalo.de === i.de && a.intervalo.ate === i.ate)?.intervalo.nome ?? null;
}

/** PERIODO-MESES-ANOS-01 — o período que é uma safra (ou uma faixa de safras) do cadastro ganha o nome dela: a "Última safra" saiu dos atalhos,
    e o período dela lido da URL continua "Safra 25/26 · jul/25–jun/26" */
export function nomePelasSafras(i: Intervalo, safras: readonly SafraDoCadastro[]): string | null {
  const a = safras.find((s) => s.de === i.de);
  const b = a ? safras.find((s) => s.atividade === a.atividade && s.ate === i.ate) : undefined;
  return a && b && a.de <= b.de ? rotuloDasSafras(a, b) : null;
}

/** Os anos da grade (a vista Anos): do mais antigo com dado até o ano de hoje + 1 (nunca uma lista fixa no código). */
/** CALENDARIO-ANOS-LIVRES (Gabriel 30/11 07:39, "e se eu quiser ver 2020 a 2035?"): a vista Anos é uma página de 12 anos que anda de 12
 *  em 12 SEM LIMITE para trás nem para frente (nunca presa aos anos com dado — "sem datas fixas"); abre com o ano pedido na 7ª casa
 *  (2026 → 2020–2031). A seleção é do rascunho: escolher o início numa página e o fim noutra mantém as duas pontas. */
export const ANOS_POR_PAGINA = 12;
export function inicioDaPaginaDeAnos(ano: number): number { return ano - 6; }
export function anosDaPagina(inicio: number): number[] { return Array.from({ length: ANOS_POR_PAGINA }, (_, i) => inicio + i); }

export function anosDaGrade(hoje: string, maisAntigo: number | null): number[] {
  const ate = partes(hoje).ano + 1;
  const de = Math.min(maisAntigo ?? ate - 5, ate - 1);
  return Array.from({ length: ate - de + 1 }, (_, i) => de + i);
}
