/**
 * MAPA-IMPORT-01b — o DESTINO de cada polígono do arquivo de mapa (mock `docs/mocks/mock-importar-mapa-v2.html`).
 * Puro: a tela só mostra e a gravação só recebe o que sai daqui.
 * - sugestão inicial: `casarNomePasto` claro → o pasto; senão palavra no nome → área da fazenda; senão "Escolher" (nunca chuta);
 * - o mesmo pasto em dois polígonos, ou dois "pasto novo" com o mesmo nome, ou pasto novo com o nome de um pasto que já existe na
 *   fazenda (ativo ou não, a regra do `motivoDoNomeDoPasto`): as linhas ficam com motivo e nada grava;
 * - "Não importar" não vai para a gravação; o import troca o mapa da fazenda inteiro (01a).
 */
import { casarNomePasto, type PastoParaCasar } from '@/lib/pastos/casarNomePasto';
import { normalizarNomeDoPasto } from '@/lib/pastos/nomeDoPasto';
import { normalizarParaBusca } from '@/lib/texto/busca';

export type TipoArea = 'area_sem_uso' | 'reserva_legal' | 'app' | 'benfeitoria' | 'estrada' | 'area_total';

/** O nome da área como aparece no seletor e na célula (MAPA-IMPORT-01c): só o nome; o grupo ("área") vai no `hint`, como o "pasto". */
export const ROTULO_DA_AREA: Record<TipoArea, string> = {
  area_sem_uso: 'Sem uso (terceiros)',
  reserva_legal: 'Reserva legal',
  app: 'APP',
  benfeitoria: 'Benfeitorias',
  estrada: 'Estradas',
  area_total: 'Área total',
};

export const AREAS_DA_FAZENDA: readonly TipoArea[] = ['area_sem_uso', 'reserva_legal', 'app', 'benfeitoria', 'estrada', 'area_total'];

export type Destino =
  | { tipo: 'escolher' }
  | { tipo: 'pasto'; pastoId: string }
  | { tipo: 'novo' }
  /* MAPA-IMPORT-KMZ-01 etapa 2 (D4) — o TALHÃO novo: uma linha de `pastos` com o tipo de uso da lavoura (a `agri_safra_area` aponta para ela) */
  | { tipo: 'talhao'; uso: UsoDoTalhao }
  | { tipo: 'area'; area: TipoArea }
  | { tipo: 'nao' };

export interface PastoDoDestino extends PastoParaCasar {
  data_fim?: string | null;
}

export interface PoligonoLido {
  nome: string;
  geojson: GeoJSON.Geometry;
  areaHa: number;
}

/** MAPA-IMPORT-KMZ-01 etapa 2 (D4) — os dois tipos de talhão: lavoura (`agricultura`) e eucalipto (`eucalipto`), os `tipo_uso` de `pastos`. */
export type UsoDoTalhao = 'agricultura' | 'eucalipto';
export const ROTULO_DO_TALHAO: Record<UsoDoTalhao, string> = { agricultura: 'lavoura', eucalipto: 'eucalipto' };

export interface LinhaDoMapa extends PoligonoLido {
  /** A posição no arquivo (chave estável da linha e do polígono no mapa). */
  i: number;
  /** MAPA-IMPORT-KMZ-01 etapa 2 — o nome como veio no ARQUIVO (o `nome` é o que vale: editável e numerado; este vai no title). */
  nomeDoArquivo: string;
  /** o nome foi preenchido pelo "Numerar" (fundo azul-claro na linha; editável depois) */
  numerado?: boolean;
  destino: Destino;
  /** Sugestão automática ou escolha de quem importa. */
  origem: 'sugestao' | 'escolha';
  /** Pastos que casaram pelo nome quando houve mais de um (vão no topo do seletor). */
  candidatos: { id: string; nome: string }[];
}

/** Palavra no nome → área da fazenda. A ordem importa: "área total" antes de qualquer outra. */
const PALAVRAS_DE_AREA: readonly [RegExp, TipoArea][] = [
  [/\barea\s*total\b/, 'area_total'],
  [/\breserva\b/, 'reserva_legal'],
  [/\bapp\b/, 'app'],
  [/\bbenfeit/, 'benfeitoria'],
  [/\bestrada/, 'estrada'],
];

export function areaPeloNome(nome: string): TipoArea | null {
  const n = normalizarParaBusca(nome);
  for (const [re, area] of PALAVRAS_DE_AREA) if (re.test(n)) return area;
  return null;
}

/* MAPA-IMPORT-KMZ-01 etapa 2 — "sem nome": vazio, "0", "Sem nome", "Polígono sem título"/"Untitled Polygon" (o que o Google Earth e os exportadores
   escrevem quando ninguém deu nome). É tratado como SEM NOME — nunca como nome repetido. */
export function semNome(nome: string | null | undefined): boolean {
  const n = normalizarParaBusca(nome ?? '').trim();
  return !n || /^0+$/.test(n) || n === 'sem nome' || /^(poligono|polygon) sem titulo$/.test(n) || /^untitled( polygon)?$/.test(n);
}

/* D1 — o talhão pelo nome: lavoura (soja, milho, gleba, talhão…) ou eucalipto. Vem DEPOIS do pasto que casa pelo nome e da área da fazenda. */
export function talhaoPeloNome(nome: string): UsoDoTalhao | null {
  const n = normalizarParaBusca(nome);
  if (/\beucal/.test(n)) return 'eucalipto';
  if (/\b(soja|milho|lavoura|gleba|talhao|talhoes|feijao|sorgo|algodao|trigo|cana|cafe|arroz)\b/.test(n)) return 'agricultura';
  return null;
}

/** D1 — o arquivo de TALHÕES ("TALHOES Barra Bonita.kmz"): as linhas sem destino nascem "+ Novo talhão (lavoura)". */
export const arquivoDeTalhoes = (nomeDoArquivo: string | null | undefined): boolean => /talh/.test(normalizarParaBusca(nomeDoArquivo ?? ''));

export function sugerirDestino(
  nome: string,
  pastos: readonly PastoParaCasar[],
  fazendaId?: string | null,
  deTalhoes = false,
): { destino: Destino; candidatos: { id: string; nome: string }[] } {
  const casou = semNome(nome) ? { clara: false, pastoId: null, candidatos: [] } : casarNomePasto(nome, pastos, fazendaId);
  if (casou.clara && casou.pastoId) return { destino: { tipo: 'pasto', pastoId: casou.pastoId }, candidatos: [] };
  const area = semNome(nome) ? null : areaPeloNome(nome);
  if (area && casou.candidatos.length === 0) return { destino: { tipo: 'area', area }, candidatos: [] };
  const uso = semNome(nome) ? null : talhaoPeloNome(nome);
  if (uso && casou.candidatos.length === 0) return { destino: { tipo: 'talhao', uso }, candidatos: [] };
  if (deTalhoes && casou.candidatos.length === 0) return { destino: { tipo: 'talhao', uso: 'agricultura' }, candidatos: [] };
  return { destino: { tipo: 'escolher' }, candidatos: casou.candidatos };
}

const ORDEM_DO_GRUPO: Record<Destino['tipo'], number> = { escolher: 0, novo: 1, talhao: 1, pasto: 2, area: 3, nao: 4 };

/** As linhas na ordem da tela (A escolher, Novo pasto, Pastos ligados, Áreas), por nome dentro do grupo. A ordem é a da ABERTURA:
 *  trocar o destino depois não move a linha (nada se desloca). */
export function montarLinhas(
  poligonos: readonly PoligonoLido[],
  pastos: readonly PastoParaCasar[],
  fazendaId?: string | null,
  deTalhoes = false,
): LinhaDoMapa[] {
  const linhas = poligonos.map((p, i): LinhaDoMapa => {
    const s = sugerirDestino(p.nome, pastos, fazendaId, deTalhoes);
    return { ...p, i, nomeDoArquivo: p.nome, destino: s.destino, origem: 'sugestao', candidatos: s.candidatos };
  });
  return linhas.sort((a, b) =>
    ORDEM_DO_GRUPO[a.destino.tipo] - ORDEM_DO_GRUPO[b.destino.tipo]
    || a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true, sensitivity: 'base' })
    || a.i - b.i);
}

/** O valor do destino no seletor ('' = ainda não escolhido). */
export function valorDoDestino(d: Destino): string {
  if (d.tipo === 'pasto') return `pasto:${d.pastoId}`;
  if (d.tipo === 'area') return `area:${d.area}`;
  if (d.tipo === 'novo') return 'novo';
  if (d.tipo === 'talhao') return `talhao:${d.uso}`;
  if (d.tipo === 'nao') return 'nao';
  return '';
}

export function destinoDoValor(v: string): Destino {
  if (v.startsWith('pasto:')) return { tipo: 'pasto', pastoId: v.slice(6) };
  if (v.startsWith('area:')) {
    const area = AREAS_DA_FAZENDA.find(a => a === v.slice(5));
    if (area) return { tipo: 'area', area };
  }
  if (v === 'novo') return { tipo: 'novo' };
  if (v === 'talhao:agricultura') return { tipo: 'talhao', uso: 'agricultura' };
  if (v === 'talhao:eucalipto') return { tipo: 'talhao', uso: 'eucalipto' };
  if (v === 'nao') return { tipo: 'nao' };
  return { tipo: 'escolher' };
}

/** Troca o destino SÓ das linhas marcadas (o lote da barra de seleção). */
export function aplicarEmLote(linhas: readonly LinhaDoMapa[], marcadas: ReadonlySet<number>, destino: Destino): LinhaDoMapa[] {
  return linhas.map(l => (marcadas.has(l.i) ? { ...l, destino, origem: 'escolha' } : l));
}

export function trocarDestino(linhas: readonly LinhaDoMapa[], i: number, destino: Destino): LinhaDoMapa[] {
  return aplicarEmLote(linhas, new Set([i]), destino);
}

export const FRASE_ESCOLHER = 'Escolha um destino ou "Não importar".';
export const FRASE_PASTO_REPETIDO = 'O mesmo pasto está em outro polígono.';
export const FRASE_NOVO_REPETIDO = 'Outro polígono cria um pasto com este nome.';
export const FRASE_NOVO_JA_EXISTE = 'Já existe um pasto com este nome nesta fazenda.';
export const FRASE_NOVO_SEM_NOME = 'Sem nome: clique no nome para digitar, ou "Numerar sem nome / repetidos".';

/** O motivo de cada linha que impede salvar (linha sem motivo = pronta). `pastosDaFazenda` = todos, ativos ou não. */
export function problemasDasLinhas(
  linhas: readonly LinhaDoMapa[],
  pastosDaFazenda: readonly { nome: string }[],
): Map<number, string> {
  const motivos = new Map<number, string>();
  const porPasto = new Map<string, number[]>();
  const porNomeNovo = new Map<string, number[]>();
  const nomesExistentes = new Set(pastosDaFazenda.map(p => normalizarNomeDoPasto(p.nome)));
  for (const l of linhas) {
    if (l.destino.tipo === 'escolher') motivos.set(l.i, FRASE_ESCOLHER);
    if (l.destino.tipo === 'pasto') porPasto.set(l.destino.pastoId, [...(porPasto.get(l.destino.pastoId) ?? []), l.i]);
    /* o pasto novo e o talhão novo dividem os nomes: os dois são linhas de `pastos` da fazenda */
    if (l.destino.tipo === 'novo' || l.destino.tipo === 'talhao') {
      const chave = normalizarNomeDoPasto(l.nome);
      if (!chave || semNome(l.nome)) motivos.set(l.i, FRASE_NOVO_SEM_NOME);
      else if (nomesExistentes.has(chave)) motivos.set(l.i, FRASE_NOVO_JA_EXISTE);
      else porNomeNovo.set(chave, [...(porNomeNovo.get(chave) ?? []), l.i]);
    }
  }
  for (const is of porPasto.values()) if (is.length > 1) is.forEach(i => motivos.set(i, FRASE_PASTO_REPETIDO));
  for (const is of porNomeNovo.values()) if (is.length > 1) is.forEach(i => motivos.set(i, FRASE_NOVO_REPETIDO));
  return motivos;
}

export interface ContagemDoMapa {
  ligados: number;
  novos: number;
  /** MAPA-IMPORT-KMZ-01 etapa 2 — os talhões novos (lavoura e eucalipto) */
  talhoes: number;
  areas: number;
  escolher: number;
  naoImportar: number;
  /** Pastos ATIVOS do cadastro sem polígono no que vai ser gravado. */
  semMapa: PastoDoDestino[];
}

export function contarLinhas(linhas: readonly LinhaDoMapa[], pastosAtivos: readonly PastoDoDestino[]): ContagemDoMapa {
  const ligadosIds = new Set(linhas.flatMap(l => (l.destino.tipo === 'pasto' ? [l.destino.pastoId] : [])));
  return {
    ligados: linhas.filter(l => l.destino.tipo === 'pasto').length,
    novos: linhas.filter(l => l.destino.tipo === 'novo').length,
    talhoes: linhas.filter(l => l.destino.tipo === 'talhao').length,
    areas: linhas.filter(l => l.destino.tipo === 'area').length,
    escolher: linhas.filter(l => l.destino.tipo === 'escolher').length,
    naoImportar: linhas.filter(l => l.destino.tipo === 'nao').length,
    semMapa: pastosAtivos.filter(p => p.ativo && !ligadosIds.has(p.id)),
  };
}

export interface ItemParaGravar {
  tipo: 'pasto' | 'pasto_novo' | TipoArea;
  pasto_id: string | null;
  nome_original: string;
  geojson: GeoJSON.Geometry;
  /** Só no pasto novo: a área inicial do cadastro (2 casas). */
  area_ha?: number;
  /** MAPA-IMPORT-KMZ-01 etapa 2 (lote 117610) — só no talhão novo: o tipo de uso (`agricultura`/`eucalipto`); sem ele o banco grava 'recria'. */
  tipo_uso?: UsoDoTalhao;
}

/** O que vai para a `fn_mapa_fazenda_substituir`, na ordem do arquivo. Só chamar sem problemas (a tela barra antes). */
export function itensParaGravar(linhas: readonly LinhaDoMapa[]): ItemParaGravar[] {
  return [...linhas].sort((a, b) => a.i - b.i).flatMap((l): ItemParaGravar[] => {
    const d = l.destino;
    if (d.tipo === 'pasto') return [{ tipo: 'pasto', pasto_id: d.pastoId, nome_original: l.nome, geojson: l.geojson }];
    if (d.tipo === 'novo') {
      return [{ tipo: 'pasto_novo', pasto_id: null, nome_original: l.nome.trim(), geojson: l.geojson, area_ha: Math.round(l.areaHa * 100) / 100 }];
    }
    if (d.tipo === 'talhao') {
      return [{ tipo: 'pasto_novo', pasto_id: null, nome_original: l.nome.trim(), geojson: l.geojson, area_ha: Math.round(l.areaHa * 100) / 100,
        tipo_uso: d.uso }];
    }
    if (d.tipo === 'area') return [{ tipo: d.area, pasto_id: null, nome_original: l.nome, geojson: l.geojson }];
    return [];
  });
}

export type CorDaSituacao = 'vermelho' | 'azul' | 'verde' | 'cinza' | 'ambar';

/** O selo da coluna Situação. */
export function situacaoDaLinha(l: LinhaDoMapa, motivo: string | undefined): { texto: string; cor: CorDaSituacao } {
  if (motivo === FRASE_NOVO_SEM_NOME) return { texto: 'Sem nome', cor: 'vermelho' };
  if (motivo && l.destino.tipo !== 'escolher') return { texto: l.destino.tipo === 'pasto' ? 'Pasto repetido' : 'Nome repetido', cor: 'vermelho' };
  if (l.destino.tipo === 'escolher') return { texto: 'Escolher', cor: 'vermelho' };
  if (l.destino.tipo === 'novo') return { texto: 'Novo pasto', cor: 'azul' };
  if (l.destino.tipo === 'talhao') return { texto: 'Novo talhão', cor: 'ambar' };
  if (l.destino.tipo === 'nao') return { texto: 'Não importar', cor: 'cinza' };
  return l.origem === 'sugestao' ? { texto: 'Sugestão clara', cor: 'verde' } : { texto: 'Escolhido', cor: 'verde' };
}

/** Cor do polígono na prévia, pelo destino. Área total: só contorno tracejado (ver `PreviaDoMapa`). */
export const COR_DO_DESTINO = {
  pasto: '#3E8E5A',
  escolher: '#E8A33B',
  novo: '#4F86C6',
  talhao: '#C9A227',
  ambiental: '#5F7F4E',
  estrutura: '#9AA3AE',
  areaSemUso: '#B9A27A',
  areaTotal: '#1B2A44',
  nao: '#C9CED6',
} as const;

export function corDoDestino(d: Destino): string {
  if (d.tipo === 'pasto') return COR_DO_DESTINO.pasto;
  if (d.tipo === 'novo') return COR_DO_DESTINO.novo;
  if (d.tipo === 'talhao') return COR_DO_DESTINO.talhao;
  if (d.tipo === 'nao') return COR_DO_DESTINO.nao;
  if (d.tipo === 'area') {
    if (d.area === 'reserva_legal' || d.area === 'app') return COR_DO_DESTINO.ambiental;
    if (d.area === 'benfeitoria' || d.area === 'estrada') return COR_DO_DESTINO.estrutura;
    if (d.area === 'area_total') return COR_DO_DESTINO.areaTotal;
    return COR_DO_DESTINO.areaSemUso;
  }
  return COR_DO_DESTINO.escolher;
}

/* ── MAPA-IMPORT-KMZ-01 etapa 2 — o nome editável e o "Numerar sem nome / repetidos" ─────────────────────────────────────────────── */

/** O operador digitou o nome da linha (vale para o "+ Novo pasto/talhão"; o do arquivo fica no title). */
export function trocarNome(linhas: readonly LinhaDoMapa[], i: number, nome: string): LinhaDoMapa[] {
  return linhas.map(l => (l.i === i ? { ...l, nome, numerado: false } : l));
}

function caixaDe(g: GeoJSON.Geometry): { x: number; y: number; altura: number } | null {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const passar = (c: unknown): void => {
    if (Array.isArray(c) && typeof c[0] === 'number' && typeof c[1] === 'number') {
      minX = Math.min(minX, c[0]); maxX = Math.max(maxX, c[0]); minY = Math.min(minY, c[1]); maxY = Math.max(maxY, c[1]);
    } else if (Array.isArray(c)) c.forEach(passar);
  };
  if (g.type === 'Polygon' || g.type === 'MultiPolygon') passar(g.coordinates);
  if (!Number.isFinite(minX)) return null;
  return { x: (minX + maxX) / 2, y: (minY + maxY) / 2, altura: maxY - minY };
}

/** D1 (Gabriel 09:28) — a ORDEM do mapa: de NORTE para SUL em faixas (a faixa = meia altura mediana dos polígonos) e, dentro da faixa, de
 *  OESTE para LESTE. Devolve as linhas nessa ordem (as sem geometria legível no fim, na ordem do arquivo). */
export function ordemNoMapa(linhas: readonly LinhaDoMapa[]): LinhaDoMapa[] {
  const com = linhas.map(l => ({ l, c: caixaDe(l.geojson) }));
  const alturas = com.flatMap(x => (x.c ? [x.c.altura] : [])).sort((a, b) => a - b);
  const meia = (alturas[Math.floor(alturas.length / 2)] ?? 0) / 2;
  const validos = com.filter(x => x.c).sort((a, b) => (b.c?.y ?? 0) - (a.c?.y ?? 0));
  const faixas: (typeof validos)[] = [];
  for (const x of validos) {
    const faixa = faixas[faixas.length - 1];
    if (faixa && Math.abs((faixa[0].c?.y ?? 0) - (x.c?.y ?? 0)) <= meia) faixa.push(x); else faixas.push([x]);
  }
  return [...faixas.flatMap(f => f.sort((a, b) => (a.c?.x ?? 0) - (b.c?.x ?? 0)).map(x => x.l)),
    ...com.filter(x => !x.c).map(x => x.l)];
}

const ENTRA_NO_NUMERAR = (d: Destino) => d.tipo === 'novo' || d.tipo === 'talhao' || d.tipo === 'escolher';

/** Quantas linhas o "Numerar" resolveria (o botão diz "N sem nome · M repetidos"). */
export function contarParaNumerar(linhas: readonly LinhaDoMapa[]): { semNome: number; repetidos: number } {
  const alvo = linhas.filter(l => ENTRA_NO_NUMERAR(l.destino));
  const porNome = new Map<string, number>();
  for (const l of alvo) if (!semNome(l.nome)) porNome.set(normalizarNomeDoPasto(l.nome), (porNome.get(normalizarNomeDoPasto(l.nome)) ?? 0) + 1);
  return { semNome: alvo.filter(l => semNome(l.nome)).length, repetidos: [...porNome.values()].reduce((s, n) => s + (n > 1 ? n - 1 : 0), 0) };
}

/** "Numerar sem nome / repetidos" (D1–D3): pela ORDEM do mapa, as linhas que viram pasto/talhão novo (ou ainda sem destino):
 *  · sem nome → "Talhão 01…" (destino talhão) ou "Pasto 01…" (o resto); a numeração pula nome que já existe no cadastro da fazenda ou noutra linha;
 *  · nome repetido → o 1º pela posição fica; os outros "X - 2", "X - 3" (também pulando o que já existe).
 *  Tudo editável depois; a linha numerada fica marcada (`numerado`). */
export function numerarLinhas(linhas: readonly LinhaDoMapa[], pastosDaFazenda: readonly { nome: string }[]): LinhaDoMapa[] {
  const ocupados = new Set(pastosDaFazenda.map(p => normalizarNomeDoPasto(p.nome)));
  for (const l of linhas) if (!ENTRA_NO_NUMERAR(l.destino) && !semNome(l.nome)) ocupados.add(normalizarNomeDoPasto(l.nome));
  const ordem = ordemNoMapa(linhas).filter(l => ENTRA_NO_NUMERAR(l.destino));
  const novos = new Map<number, string>();
  const vistos = new Set<string>();
  /* 1º os nomes que FICAM (o 1º de cada nome, pela posição), para o "X - 2" e a numeração não os pegarem */
  for (const l of ordem) {
    if (semNome(l.nome)) continue;
    const chave = normalizarNomeDoPasto(l.nome);
    if (!vistos.has(chave)) { vistos.add(chave); ocupados.add(chave); }
  }
  const usados = new Set<string>();
  for (const l of ordem) {
    if (semNome(l.nome)) continue;
    const chave = normalizarNomeDoPasto(l.nome);
    if (!usados.has(chave)) { usados.add(chave); continue; }
    let k = 2; let nome = `${l.nome.trim()} - ${k}`;
    while (ocupados.has(normalizarNomeDoPasto(nome))) { k += 1; nome = `${l.nome.trim()} - ${k}`; }
    ocupados.add(normalizarNomeDoPasto(nome)); novos.set(l.i, nome);
  }
  const semNomes = ordem.filter(l => semNome(l.nome));
  const digitos = semNomes.length >= 100 ? 3 : 2;
  const contador: Record<string, number> = {};
  for (const l of semNomes) {
    const prefixo = l.destino.tipo === 'talhao' ? 'Talhão' : 'Pasto';
    let n = contador[prefixo] ?? 1; let nome = `${prefixo} ${String(n).padStart(digitos, '0')}`;
    while (ocupados.has(normalizarNomeDoPasto(nome))) { n += 1; nome = `${prefixo} ${String(n).padStart(digitos, '0')}`; }
    contador[prefixo] = n + 1; ocupados.add(normalizarNomeDoPasto(nome)); novos.set(l.i, nome);
  }
  return linhas.map(l => (novos.has(l.i) ? { ...l, nome: novos.get(l.i) ?? l.nome, numerado: true } : l));
}

/** Trocou o destino de linhas NUMERADAS (Chat 13:25, "Faz. Barra Bonita.kmz": Numerar antes de escolher o destino dava "Pasto 01…" e, ao virar
 *  talhão, o nome ficava "Pasto"): as numeradas voltam a "sem nome" e são numeradas de novo com o prefixo do destino de agora. A ordem dos gestos
 *  (Numerar → destino, ou destino → Numerar) dá o mesmo resultado. Nome digitado (não numerado) nunca muda. */
export function renumerarNumerados(linhas: readonly LinhaDoMapa[], pastosDaFazenda: readonly { nome: string }[]): LinhaDoMapa[] {
  if (!linhas.some(l => l.numerado)) return [...linhas];
  return numerarLinhas(linhas.map(l => (l.numerado ? { ...l, nome: '', numerado: false } : l)), pastosDaFazenda);
}
