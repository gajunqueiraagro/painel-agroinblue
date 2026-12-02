/**
 * MAPA-DICAS-01 (área) — a área do polígono na Validação (Gabriel 02/11: "quando eu crio um pasto, preciso ver a área dele em hectares").
 * UMA fórmula nos quatro lugares (barra, lista, rótulo no mapa, dica): a do BANCO (`areaDoBancoHa`, o espelho da `_fn_area_geodesica_ha`),
 * em 2 casas (`haDoBanco`). O perímetro é a soma dos lados do anel externo (`distanciaM`).
 */
import { areaDoBancoHa, haDoBanco } from '@/lib/mapa/criarPiquetes';
import { distanciaM, textoM } from '@/lib/mapa/edicaoDoPoligono';
import { larguraDoRotulo } from '@/lib/mapa/rotulosDosLados';

/** A área do mapa em ha (2 casas, a do banco); nulo quando a geometria não é polígono ou está vazia. */
export function areaDoMapaHa(g: GeoJSON.Geometry): number | null {
  if (g.type !== 'Polygon' && g.type !== 'MultiPolygon') return null;
  const ha = haDoBanco(areaDoBancoHa(g));
  return ha > 0 ? ha : null;
}

/** O perímetro (m) do anel externo; MultiPolygon soma as partes. Nulo quando não é polígono. */
export function perimetroDoMapaM(g: GeoJSON.Geometry): number | null {
  const doAnel = (anel: readonly (readonly number[])[]) => anel.reduce((s, p, i) => (i === 0 ? s : s + distanciaM(anel[i - 1], p)), 0);
  if (g.type === 'Polygon') return g.coordinates.length ? doAnel(g.coordinates[0]) : null;
  if (g.type === 'MultiPolygon') return g.coordinates.reduce((s, pol) => s + (pol.length ? doAnel(pol[0]) : 0), 0);
  return null;
}

/** "12,84" — 2 casas, vírgula e milhar pt-BR (o pior caso da lista é "9.999,99"). */
export const numHa2 = (ha: number) => ha.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** "12,84 ha" */
export const textoHa2 = (ha: number) => `${numHa2(ha)} ha`;
/** "12,8 ha" — 1 casa, o rótulo no mapa. */
export const textoHa1 = (ha: number) => `${ha.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ha`;

/** A diferença mapa − cadastro, com sinal e 2 casas: "+0,34" · "-0,50". */
export function diferencaComSinal(mapaHa: number, cadastroHa: number): string {
  const d = Math.round((mapaHa - cadastroHa) * 100) / 100;
  return `${d > 0 ? '+' : d < 0 ? '-' : ''}${numHa2(Math.abs(d))}`;
}

/** "cadastro 12,50 (+0,34)" só quando há pasto com área oficial E ela difere (em 2 casas) da do mapa; senão nulo. */
export function fraseDoCadastro(mapaHa: number | null, cadastroHa: number | null | undefined): string | null {
  if (mapaHa == null || cadastroHa == null || !(cadastroHa > 0)) return null;
  const cad = haDoBanco(cadastroHa);
  if (cad === mapaHa) return null;
  return `cadastro ${numHa2(cad)} (${diferencaComSinal(mapaHa, cad)})`;
}

/** A dica do rótulo da barra: o perímetro em metros (+ a conta inteira do cadastro, quando há). */
export function dicaDasMedidas(perimetroM: number | null, mapaHa: number | null, cadastroHa: number | null | undefined): string {
  const partes: string[] = [];
  partes.push(perimetroM != null ? `Perímetro: ${textoM(perimetroM)}` : 'Perímetro: —');
  if (mapaHa != null) partes.push(`Área do mapa: ${textoHa2(mapaHa)}`);
  if (cadastroHa != null && cadastroHa > 0) partes.push(`Área do cadastro: ${textoHa2(haDoBanco(cadastroHa))}`);
  return partes.join(' · ');
}

export const ZOOM_MINIMO_DO_ROTULO_DE_AREA = 14;
const ALTURA_DO_ROTULO_DE_AREA = 24; // as duas linhas (nome 9 px + área 8 px)

/** O rótulo de área só aparece com o zoom aproximado E o polígono com, na tela, ao menos 2× a largura do texto e 2× a altura do rótulo. */
export function rotuloDeAreaVisivel(larguraPx: number, alturaPx: number, zoom: number, texto: string): boolean {
  if (zoom < ZOOM_MINIMO_DO_ROTULO_DE_AREA) return false;
  return larguraPx >= 2 * larguraDoRotulo(texto) && alturaPx >= 2 * ALTURA_DO_ROTULO_DE_AREA;
}

// --- MAPA-LISTA-COMPACTA-01 (Gabriel 03/11 11:01, Validação da Pureza) ------------------------------------------------------------------
/** A etiqueta cinza do vínculo ao lado do nome na lista: o nome do pasto (quando é outro), "pasto" (quando é o mesmo nome — não repetir), ou o
 *  selo de sempre ("sem vínculo", o tipo da área). */
export function etiquetaDoVinculo(nome: string | null, pastoNome: string | null, selo: string): string {
  if (!pastoNome) return selo;
  return pastoNome.trim().toLowerCase() === (nome ?? '').trim().toLowerCase() ? 'pasto' : pastoNome;
}

/** O rótulo de praça no mapa (menor e cinza; cede ao do pasto): o tipo `praca_alimentacao` ou o nome que começa com "Praça". */
export const ehRotuloDePraca = (tipo: string | null, nome: string | null) => tipo === 'praca_alimentacao' || /^pra[cç]a\b/i.test((nome ?? '').trim());

export interface CaixaDoRotulo { id: string; left: number; top: number; right: number; bottom: number }
/** As praças cujo rótulo encosta no rótulo de algum pasto (o pasto vence: a praça não é desenhada). Caixas em px da tela. */
export function pracasEscondidas(pracas: readonly CaixaDoRotulo[], pastos: readonly CaixaDoRotulo[]): Set<string> {
  const cobre = (a: CaixaDoRotulo, b: CaixaDoRotulo) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  return new Set(pracas.filter(p => pastos.some(q => cobre(p, q))).map(p => p.id));
}

// --- MAPA-AREA-DENTRO-DO-PASTO-01 (mock B): o pasto com BURACO na barra — "15,60 ha − 3,40 Mata = 12,20 útil" -------------------------
const dentroDoAnel = (p: readonly number[], anel: readonly (readonly number[])[]) => {
  let dentro = false;
  for (let i = 0, j = anel.length - 1; i < anel.length; j = i++) {
    const [xi, yi] = anel[i], [xj, yj] = anel[j];
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) dentro = !dentro;
  }
  return dentro;
};
const meioDaCaixa = (g: GeoJSON.Geometry): number[] | null => {
  const pts = g.type === 'Polygon' ? g.coordinates[0] : g.type === 'MultiPolygon' ? g.coordinates.flatMap(p => p[0] ?? []) : [];
  if (!pts || pts.length === 0) return null;
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
};

/** Bruto (só os anéis externos) e o que está dentro (os buracos), em ha de 2 casas; nulo quando o polígono não tem buraco. */
export function brutoEDentroHa(g: GeoJSON.Geometry): { brutoHa: number; dentroHa: number; buracos: number[][][] } | null {
  if (g.type !== 'Polygon' && g.type !== 'MultiPolygon') return null;
  const partes = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  const buracos = partes.flatMap(p => p.slice(1));
  if (buracos.length === 0) return null;
  const bruto = haDoBanco(areaDoBancoHa({ type: 'MultiPolygon', coordinates: partes.map(p => [p[0]]) }));
  const dentro = haDoBanco(areaDoBancoHa({ type: 'MultiPolygon', coordinates: buracos.map(b => [b]) }));
  return { brutoHa: bruto, dentroHa: dentro, buracos };
}

/** "15,60 ha − 3,40 Mata = 12,20 útil": quem ocupa o buraco é o polígono (não pasto) cujo meio cai nele; 2+ = "N áreas"; nenhum = "buraco". */
export function fraseDoUtil(g: GeoJSON.Geometry, outros: readonly { id: string; nome: string; tipo: string | null; geojson: GeoJSON.Geometry }[]): string | null {
  const b = brutoEDentroHa(g);
  if (!b) return null;
  const quem = outros.filter(o => {
    const meio = o.tipo !== 'pasto' ? meioDaCaixa(o.geojson) : null;
    return !!meio && b.buracos.some(anel => dentroDoAnel(meio, anel));
  });
  const rotulo = quem.length === 1 ? quem[0].nome : quem.length > 1 ? `${quem.length} áreas` : 'buraco';
  const util = haDoBanco(b.brutoHa - b.dentroHa);
  return `${numHa2(b.brutoHa)} ha − ${numHa2(b.dentroHa)} ${rotulo} = ${numHa2(util)} útil`;
}
