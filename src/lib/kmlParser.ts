import { kml as kmlToGeoJSON } from '@tmcw/togeojson';
import { importarDoApp } from '@/lib/app/falhaDeVersao';

export interface ParsedPolygon {
  name: string;
  geojson: GeoJSON.Geometry;
  properties: Record<string, unknown>;
}

/** MAPA-IMPORT-01b — o que o arquivo trouxe: os polígonos e quantos PONTOS (rótulos do Google Earth) ficaram de fora. MAPA-IMPORT-KMZ-01: e
 *  quantas LINHAS (caminho, cerca) — para a frase do arquivo sem polígono dizer o que ele tem. */
export interface MapaLido {
  poligonos: ParsedPolygon[];
  pontosIgnorados: number;
  linhasIgnoradas: number;
}

/** MAPA-IMPORT-KMZ-01 — a recusa da leitura com o MOTIVO (a tela mostra a `message`; nunca "nenhum polígono" para arquivo que não leu). */
export class ErroDoMapa extends Error {}

/* MAPA-IMPORT-KMZ-01 (cliente Itacolomi, 01/12) — exportadores por XSLT escrevem `xsi:schemaLocation` no <Document> SEM declarar `xmlns:xsi`:
   o XML do navegador recusa ("Namespace prefix xsi … is not defined"), tudo depois some e o import achava 0 polígono. Antes de ler,
   declara-se no elemento raiz todo prefixo USADO numa tag (nome ou atributo) e não declarado em lugar nenhum. O resto do texto não muda. */
const ESPACOS_CONHECIDOS: Record<string, string> = {
  xsi: 'http://www.w3.org/2001/XMLSchema-instance',
  gx: 'http://www.google.com/kml/ext/2.2',
  kml: 'http://www.opengis.net/kml/2.2',
  atom: 'http://www.w3.org/2005/Atom',
  xal: 'urn:oasis:names:tc:ciq:xsdschema:xAL:2.0',
};

export function declararPrefixosQueFaltam(texto: string): { texto: string; declarados: string[] } {
  const usados = new Set<string>();
  for (const tag of texto.match(/<[A-Za-z_/][^>]*>/g) ?? []) {
    const nome = /^<\/?([A-Za-z_][\w.-]*):[A-Za-z_]/.exec(tag);
    if (nome) usados.add(nome[1]);
    for (const a of tag.matchAll(/\s([A-Za-z_][\w.-]*):[A-Za-z_][\w.-]*\s*=/g)) usados.add(a[1]);
  }
  const declarados = new Set([...texto.matchAll(/xmlns:([A-Za-z_][\w.-]*)\s*=/g)].map(m => m[1]));
  const faltam = [...usados].filter(p => p !== 'xml' && p !== 'xmlns' && !declarados.has(p)).sort();
  if (!faltam.length) return { texto, declarados: [] };
  const raiz = /<(?![?!])[A-Za-z_][\w.:-]*/.exec(texto);
  if (!raiz) return { texto, declarados: [] };
  const fim = raiz.index + raiz[0].length;
  const extra = faltam.map(p => ` xmlns:${p}="${ESPACOS_CONHECIDOS[p] ?? `urn:agroinblue:prefixo:${p}`}"`).join('');
  return { texto: texto.slice(0, fim) + extra + texto.slice(fim), declarados: faltam };
}

/** O XML que o navegador recusou, com linha e coluna (Chrome: "line 3 at column 206"; Firefox: "Line Number 3, Column 206"). */
function erroDoXML(doc: Document): string | null {
  const pe = doc.getElementsByTagName('parsererror')[0];
  if (!pe) return null;
  const t = pe.textContent ?? '';
  const onde = /line(?: number)?\s*(\d+)\D+column\s*(\d+)/i.exec(t) ?? /(\d+):(\d+)/.exec(t);
  return onde ? `linha ${onde[1]}, coluna ${onde[2]}` : 'posição não informada';
}

/* MAPA-IMPORT-KMZ-01 — o Placemark com <MultiGeometry> de polígonos chega do togeojson como `GeometryCollection` e o filtro só aceitava
   Polygon/MultiPolygon: o "151" (61 polígonos) sumia inteiro. Os polígonos da coleção (aninhada também) viram UM MultiPolygon (um só =
   Polygon); pontos e linhas dentro dela ficam de fora. A área é a soma das partes (`areaEmHectares` já soma MultiPolygon). */
export function somentePoligonos(g: GeoJSON.Geometry | null | undefined): GeoJSON.Polygon | GeoJSON.MultiPolygon | null {
  if (!g) return null;
  if (g.type === 'Polygon' || g.type === 'MultiPolygon') return g;
  if (g.type !== 'GeometryCollection') return null;
  const partes: GeoJSON.Position[][][] = [];
  for (const x of g.geometries) {
    const p = somentePoligonos(x);
    if (p?.type === 'Polygon') partes.push(p.coordinates);
    else if (p?.type === 'MultiPolygon') partes.push(...p.coordinates);
  }
  if (partes.length === 0) return null;
  return partes.length === 1 ? { type: 'Polygon', coordinates: partes[0] } : { type: 'MultiPolygon', coordinates: partes };
}

function contarPontos(features: readonly GeoJSON.Feature[]): number {
  return features.filter(f => f.geometry && (f.geometry.type === 'Point' || f.geometry.type === 'MultiPoint')).length;
}

function feicoesDoKML(kmlText: string): GeoJSON.Feature[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(declararPrefixosQueFaltam(kmlText).texto, 'application/xml');
  const erro = erroDoXML(doc);
  if (erro) throw new ErroDoMapa(`O arquivo não é um KML válido (${erro}). Abra e salve de novo no Google Earth e tente outra vez.`);
  return kmlToGeoJSON(doc).features;
}

function contarLinhas(features: readonly GeoJSON.Feature[]): number {
  return features.filter(f => f.geometry && (f.geometry.type === 'LineString' || f.geometry.type === 'MultiLineString')).length;
}

/** A frase do arquivo que LEU mas não tem polígono: diz o que ele tem (nunca só "nenhum polígono"). */
export function fraseSemPoligono(lido: Pick<MapaLido, 'pontosIgnorados' | 'linhasIgnoradas'>): string {
  const tem = [lido.pontosIgnorados ? `${lido.pontosIgnorados} ${lido.pontosIgnorados === 1 ? 'ponto' : 'pontos'}` : '',
    lido.linhasIgnoradas ? `${lido.linhasIgnoradas} ${lido.linhasIgnoradas === 1 ? 'linha' : 'linhas'}` : ''].filter(Boolean);
  return tem.length ? `O arquivo tem ${tem.join(' e ')}, mas nenhum polígono (área fechada).` : 'O arquivo não tem nenhum desenho (polígono, ponto ou linha).';
}

/**
 * Parse KML text into an array of polygons with names.
 */
export function parseKML(kmlText: string): ParsedPolygon[] {
  return poligonosDoKML(feicoesDoKML(kmlText));
}

function poligonosDoKML(features: readonly GeoJSON.Feature[]): ParsedPolygon[] {
  const lidos: ParsedPolygon[] = [];
  for (const f of features) {
    const geojson = somentePoligonos(f.geometry);
    if (geojson) lidos.push({ name: (f.properties?.name as string) || 'Sem nome', geojson, properties: f.properties || {} });
  }
  return lidos;
}

/**
 * Parse KMZ (zipped KML) into polygons.
 * KMZ is a zip file containing a doc.kml.
 */
export async function parseKMZ(arrayBuffer: ArrayBuffer): Promise<ParsedPolygon[]> {
  return parseKML(await textoDoKMZ(arrayBuffer));
}

/* O ÚNICO import() do jszip (o censo dos import() dinâmicos conta este): o KMZ é um zip com o doc.kml dentro. */
async function textoDoKMZ(arrayBuffer: ArrayBuffer): Promise<string> {
  const JSZip = (await importarDoApp(() => import('jszip'))).default;
  const zip = await JSZip.loadAsync(arrayBuffer);
  const kmlFile = zip.file(/\.kml$/i)[0];
  if (!kmlFile) throw new ErroDoMapa('O KMZ não tem um arquivo .kml dentro (nada para ler).');
  return kmlFile.async('text');
}

/**
 * Parse a GeoJSON string into polygons.
 */
export function parseGeoJSON(text: string): ParsedPolygon[] {
  const geoJson = JSON.parse(text) as GeoJSON.FeatureCollection | GeoJSON.Feature | GeoJSON.Geometry;

  let features: GeoJSON.Feature[] = [];
  if ('type' in geoJson) {
    if (geoJson.type === 'FeatureCollection') features = (geoJson as GeoJSON.FeatureCollection).features;
    else if (geoJson.type === 'Feature') features = [geoJson as GeoJSON.Feature];
    else features = [{ type: 'Feature', geometry: geoJson as GeoJSON.Geometry, properties: {} }];
  }

  return features
    .filter(f => f.geometry && (f.geometry.type === 'Polygon' || f.geometry.type === 'MultiPolygon'))
    .map(f => ({
      name: (f.properties?.name as string) || (f.properties?.Name as string) || (f.properties?.nome as string) || 'Sem nome',
      geojson: f.geometry!,
      properties: f.properties || {},
    }));
}

/** MAPA-IMPORT-01b — o arquivo (KML, KMZ ou GeoJSON) com a contagem dos pontos ignorados. Os polígonos são os mesmos de `parseKMLFile`. */
export async function lerArquivoDeMapa(file: File): Promise<MapaLido> {
  const ext = file.name.toLowerCase().split('.').pop();
  if (ext === 'geojson' || ext === 'json') {
    const text = await file.text();
    const bruto = JSON.parse(text);
    const features: GeoJSON.Feature[] = bruto?.type === 'FeatureCollection' ? bruto.features ?? [] : bruto?.type === 'Feature' ? [bruto] : [];
    return { poligonos: parseGeoJSON(text), pontosIgnorados: contarPontos(features), linhasIgnoradas: contarLinhas(features) };
  }
  const kmlText = ext === 'kmz' ? await textoDoKMZ(await file.arrayBuffer()) : await file.text();
  const features = feicoesDoKML(kmlText);
  return { poligonos: poligonosDoKML(features), pontosIgnorados: contarPontos(features), linhasIgnoradas: contarLinhas(features) };
}

/**
 * Parse KML, KMZ, or GeoJSON file.
 */
export async function parseKMLFile(file: File): Promise<ParsedPolygon[]> {
  const ext = file.name.toLowerCase().split('.').pop();
  
  if (ext === 'kmz') {
    const buffer = await file.arrayBuffer();
    return parseKMZ(buffer);
  }
  
  const text = await file.text();

  if (ext === 'geojson' || ext === 'json') {
    return parseGeoJSON(text);
  }

  return parseKML(text);
}
