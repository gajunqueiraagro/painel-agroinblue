/* MAPA-02b (D4) — a bancada nunca chama o Google nem o OSM: o fundo é NEUTRO e local (a cor do contêiner do mapa, sem tile). Os créditos
   são os de verdade (o controle real), com um copyright SINTÉTICO do tamanho dos reais. `fundo=sem-satelite` na URL = o caminho da
   queda (OSM + o aviso), sem tile também. */
import type L from 'leaflet';
import { zoomMaximoSemPular } from '../../../src/lib/mapa/zoomSemPular';
import { CREDITO_OSM, FRASE_SEM_SATELITE, type FundoDoMapa } from '../../../src/lib/mapa/fundoDoMapa';

export interface CreditosDoFundo { tipo: 'google' | 'osm' | 'nenhum'; texto: string; aviso: string | null }
export const CREDITOS_VAZIOS: CreditosDoFundo = { tipo: 'nenhum', texto: '', aviso: null };
export const ESPERA_DA_VISTA_MS = 400;
export const ERROS_ATE_DESISTIR = 3;
export const COPYRIGHT_SINTETICO = 'Imagens ©2026 Airbus, CNES / Airbus, Maxar Technologies, Dados do mapa ©2026';

export function montarFundo(_map: L.Map, pedido: FundoDoMapa, aoMudar: (c: CreditosDoFundo, ativo: FundoDoMapa) => void): () => void {
  const semSatelite = new URLSearchParams(window.location.search).get('fundo') === 'sem-satelite';
  /* MAPA-ZOOM-EDICAO-01 — `zoomgoogle=1`: o fundo falso responde como o Google (o máximo da área, 20, a CADA movimento, pelo mesmo
     caminho do `camadaDoFundo`); sem ele, nada muda nas outras cenas */
  if (new URLSearchParams(window.location.search).get('zoomgoogle') === '1' && pedido !== 'mapa') {
    const responder = () => zoomMaximoSemPular(_map, 20);
    responder(); _map.on('moveend', responder);
    aoMudar({ tipo: 'google', texto: COPYRIGHT_SINTETICO, aviso: null }, 'satelite');
    return () => { _map.off('moveend', responder); };
  }
  if (pedido === 'mapa') aoMudar({ tipo: 'osm', texto: CREDITO_OSM, aviso: null }, 'mapa');
  else if (semSatelite) aoMudar({ tipo: 'osm', texto: CREDITO_OSM, aviso: FRASE_SEM_SATELITE }, 'mapa');
  else aoMudar({ tipo: 'google', texto: COPYRIGHT_SINTETICO, aviso: null }, 'satelite');
  return () => {};
}
