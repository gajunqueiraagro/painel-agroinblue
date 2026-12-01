/**
 * MAPA-IMPORT-KMZ-01 (Chat 01/12 07:35/07:40; os KMZ do cliente Itacolomi não entravam) — a leitura do mapa, com KML SINTÉTICO que
 * reproduz cada estrutura dos arquivos reais (os do cliente NÃO entram no repositório):
 *   K1 `xsi:schemaLocation` no <Document> SEM `xmlns:xsi` (o exportador por XSLT): antes 0 polígono; agora lê todos
 *   K2 <MultiGeometry> de polígonos (o "151", 61 partes) = UMA linha MultiPolygon com a área somada; um polígono só = Polygon
 *   K3 Document/Folder aninhados, altitude ",0" e o Point de rótulo com o mesmo nome do polígono: entra o polígono, o ponto é contado
 *   K4 XML que continua inválido diz o motivo com linha e coluna (ErroDoMapa), nunca "nenhum polígono"
 *   K5 o arquivo que lê sem polígono diz o que tem (pontos, linhas)
 *   K6 KMZ (zip) com o mesmo KML: o mesmo resultado
 *   K7 o diálogo do import mostra a frase da leitura (o motivo), não a genérica (fonte)
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import JSZip from 'jszip';
import { ErroDoMapa, declararPrefixosQueFaltam, fraseSemPoligono, lerArquivoDeMapa, somentePoligonos } from './kmlParser';
import { areaEmHectares } from './mapa/areaDoPoligono';

/* um quadrado de ~1 km de lado perto de 20°S (≈ 100 ha), deslocado por `dx` graus */
const quadrado = (dx: number, z = ',0') => {
  const p = [[-54 + dx, -20], [-53.99 + dx, -20], [-53.99 + dx, -20.009], [-54 + dx, -20.009], [-54 + dx, -20]];
  return `<Polygon><outerBoundaryIs><LinearRing><coordinates>${p.map(([x, y]) => `${x},${y}${z}`).join(' ')}</coordinates></LinearRing></outerBoundaryIs></Polygon>`;
};
const CABECA_XSLT = '<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2" xmlns:gx="http://www.google.com/kml/ext/2.2" xmlns:kml="http://www.opengis.net/kml/2.2" xmlns:atom="http://www.w3.org/2005/Atom">\n';
const DOC_XSI = '<Document id="_01" xsi:schemaLocation="http://www.opengis.net/kml/2.2 http://schemas.opengis.net/kml/2.2.0/ogckml22.xsd">';
const placemark = (nome: string, geo: string) => `<Placemark><name>${nome}</name>${geo}</Placemark>`;
/* jsdom não implementa File.text/arrayBuffer — shim só do que a leitura usa (o mesmo idioma de `parserLancamentosCabecalho.test.ts`) */
const comoArquivo = (conteudo: string | Uint8Array, nome: string) => {
  const f = new File([conteudo], nome);
  const bytes = typeof conteudo === 'string' ? new TextEncoder().encode(conteudo) : conteudo;
  Object.defineProperty(f, 'text', { value: async () => new TextDecoder().decode(bytes) });
  Object.defineProperty(f, 'arrayBuffer', { value: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) });
  return f;
};
const arquivo = (texto: string, nome = 'mapa.kml') => comoArquivo(texto, nome);

describe('MAPA-IMPORT-KMZ-01 — a leitura do mapa', () => {
  it('K1 xsi sem declarar: declara e lê todos (antes: 0)', async () => {
    const kml = `${CABECA_XSLT}${DOC_XSI}${placemark('101', quadrado(0))}${placemark('P45', quadrado(0.02))}${placemark('3A', quadrado(0.04))}</Document></kml>`;
    const d = declararPrefixosQueFaltam(kml);
    expect(d.declarados).toEqual(['xsi']);
    expect(d.texto).toContain('<kml xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns=');
    const lido = await lerArquivoDeMapa(arquivo(kml));
    expect(lido.poligonos.map(p => p.name)).toEqual(['101', 'P45', '3A']);
    /* o arquivo bem formado não muda */
    const certo = kml.replace('<kml ', '<kml xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" ');
    expect(declararPrefixosQueFaltam(certo)).toEqual({ texto: certo, declarados: [] });
  });
  it('K2 MultiGeometry de 61 polígonos = 1 linha MultiPolygon, área somada; de 1 polígono = Polygon', async () => {
    const partes = Array.from({ length: 61 }, (_, i) => quadrado(i * 0.02)).join('');
    const kml = `${CABECA_XSLT}<Document><Folder>${placemark('151', `<MultiGeometry>${partes}</MultiGeometry>`)}${placemark('0', `<MultiGeometry>${quadrado(5)}</MultiGeometry>`)}</Folder></Document></kml>`;
    const lido = await lerArquivoDeMapa(arquivo(kml));
    expect(lido.poligonos).toHaveLength(2);
    const [grande, um] = lido.poligonos;
    expect(grande.name).toBe('151');
    expect(grande.geojson.type).toBe('MultiPolygon');
    expect(grande.geojson.type === 'MultiPolygon' && grande.geojson.coordinates).toHaveLength(61);
    expect(areaEmHectares(grande.geojson)).toBeCloseTo(61 * areaEmHectares(um.geojson), 0);
    expect(um.geojson.type).toBe('Polygon');
    /* coleção aninhada e misturada: só os polígonos */
    expect(somentePoligonos({ type: 'GeometryCollection', geometries: [{ type: 'Point', coordinates: [0, 0] },
      { type: 'GeometryCollection', geometries: [{ type: 'Polygon', coordinates: [[[0, 0], [1, 0], [1, 1], [0, 0]]] }] }] }))
      .toEqual({ type: 'Polygon', coordinates: [[[0, 0], [1, 0], [1, 1], [0, 0]]] });
    expect(somentePoligonos({ type: 'GeometryCollection', geometries: [{ type: 'Point', coordinates: [0, 0] }] })).toBeNull();
  });
  it('K3 Documents/Folders aninhados, altitude ",0" e o rótulo com o mesmo nome', async () => {
    const kml = `${CABECA_XSLT}${DOC_XSI}<Folder><name>Pastos</name><Document><Folder>${placemark('B01', quadrado(0, ',0'))}`
      + `${placemark('B01', '<Point><coordinates>-53.995,-20.004,0</coordinates></Point>')}</Folder></Document>`
      + `<Folder>${placemark('Talhão SOJA', quadrado(0.03, ''))}</Folder></Folder></Document></kml>`;
    const lido = await lerArquivoDeMapa(arquivo(kml));
    expect(lido.poligonos.map(p => p.name)).toEqual(['B01', 'Talhão SOJA']);
    expect(lido.pontosIgnorados).toBe(1);
  });
  it('K4 XML quebrado: o motivo com linha e coluna, nunca "nenhum polígono"', async () => {
    const quebrado = `${CABECA_XSLT}<Document>\n${placemark('X', quadrado(0))}<Placemark></Document></kml>`;
    const erro = await lerArquivoDeMapa(arquivo(quebrado)).catch((e: unknown) => e);
    expect(erro).toBeInstanceOf(ErroDoMapa);
    expect(erro instanceof ErroDoMapa ? erro.message : '').toMatch(/^O arquivo não é um KML válido \(linha \d+, coluna \d+\)/);
  });
  it('K5 lê sem polígono: a frase diz o que o arquivo tem', async () => {
    const kml = `${CABECA_XSLT}<Document>${placemark('sede', '<Point><coordinates>-54,-20,0</coordinates></Point>')}`
      + `${placemark('cerca', '<LineString><coordinates>-54,-20,0 -53.9,-20,0</coordinates></LineString>')}</Document></kml>`;
    const lido = await lerArquivoDeMapa(arquivo(kml));
    expect(lido.poligonos).toEqual([]);
    expect(fraseSemPoligono(lido)).toBe('O arquivo tem 1 ponto e 1 linha, mas nenhum polígono (área fechada).');
    expect(fraseSemPoligono({ pontosIgnorados: 0, linhasIgnoradas: 0 })).toBe('O arquivo não tem nenhum desenho (polígono, ponto ou linha).');
  });
  it('K6 KMZ com o mesmo KML: o mesmo resultado; KMZ sem .kml diz o motivo', async () => {
    const kml = `${CABECA_XSLT}${DOC_XSI}${placemark('1', quadrado(0))}${placemark('2', quadrado(0.02))}</Document></kml>`;
    const zip = new JSZip(); zip.file('doc.kml', kml); zip.file('files/foto.png', 'x');
    const kmz = comoArquivo(await zip.generateAsync({ type: 'uint8array' }), 'faz.kmz');
    expect((await lerArquivoDeMapa(kmz)).poligonos.map(p => p.name)).toEqual(['1', '2']);
    const vazio = new JSZip(); vazio.file('leia.txt', 'x');
    const semKml = comoArquivo(await vazio.generateAsync({ type: 'uint8array' }), 'x.kmz');
    expect(await lerArquivoDeMapa(semKml).catch((e: unknown) => (e instanceof ErroDoMapa ? e.message : 'outro'))).toBe('O KMZ não tem um arquivo .kml dentro (nada para ler).');
  });
  it('K7 o diálogo mostra o motivo da leitura', () => {
    const dialogo = readFileSync(resolve(__dirname, '../components/mapa-geo/KmlUploadDialog.tsx'), 'utf8').replace(/\s+/g, ' ');
    expect(dialogo).toContain('setErroDoArquivo(fraseSemPoligono(lido));');
    expect(dialogo).toContain('setErroDoArquivo(err instanceof ErroDoMapa ? err.message :');
    expect(dialogo).not.toContain("'Nenhum polígono encontrado no arquivo.'");
  });
});
