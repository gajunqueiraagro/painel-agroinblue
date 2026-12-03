/**
 * OF-IP-FIXO-01 · Lambda `agro-of-saida` — a REGRA, pura (segredos, DynamoDB, rede e log entram por `PecasSaida`).
 * Um cano estreito, no padrão da `agro-dfe-mtls`: confere a assinatura, o relógio e o uso único do pedido; aceita só GET/POST para um
 * CAMINHO permitido no HOST FIXO; põe as credenciais do provedor (que nunca saem da AWS); faz UMA chamada e devolve a resposta assinada.
 * Não decide nada, não guarda nada além do nonce, NÃO LOGA corpo, cabeçalho, caminho, token nem dado de conta: só o resultado, o status, os
 * bytes e o tempo.
 * Ordem: método/caminho da URL → tamanho → cabeçalhos → ASSINATURA → relógio → nonce único → corpo → caminho permitido → credenciais → chamada.
 * OF-OAUTH-01 (TecnoSpeed 27/11, ticket #927875 — o token fixo é LEGADO): o segredo no FORMATO B
 *   {"management":{"client_id","client_secret"},"pagadores":{"<chave interna>":{"client_id","client_secret"}}}
 * → a Lambda troca o par pelo Access Token (`POST <base>/oauth/token`, Basic base64(id:secret), `grant_type=client_credentials`; o
 * `/oauth/token` NUNCA é caminho do pedido) e o guarda em memória até `expires_in − 60 s` (por client_id). `/api/v1/payer` usa a
 * MANAGEMENT; o resto, a OPERATIONAL do `pagador` do pedido. O formato A (cabeçalhos fixos) segue valendo; misturar os dois = sem credencial.
 */
import {
  baseValida, CAB, CAMINHO_DA_CHAVE_PUBLICA, CAMINHO_DA_CONECTIVIDADE, CAMINHO_GRAVAR_OPERATIONAL, caminhoPermitido, deB64, hmacHex, iguaisHex, JANELA_S, type MetodoSaida, NONCE_OK, PAGADOR_OK, paraB64, type PedidoSaida,
  prefixosPermitidos, putPermitido, type RespostaSaida, TEMPO_OK, textoDaResposta, textoDoPedido, usaManagement, VERSAO_SAIDA,
} from '../../../supabase/functions/_shared/of/protocoloSaida.ts';
import { abrirPar } from '../../../supabase/functions/_shared/of/envelopeChave.ts';

export const MAX_CORPO = 64 * 1024;
/** OF-TECNOSPEED-F1 (FASE 0 03/12) — a API da TecnoSpeed EXIGE `User-Agent` (doc lida em 27/11); o `node:https` não põe nenhum. Sem ele, o
 *  provedor recusava antes da rota (o 403 da sonda de 03/12 13:27, com o IP já liberado). Fixo, em TODA chamada ao provedor (sonda, token, pedido). */
export const USER_AGENT = 'AGROinBLUE-of-saida/1';
export const MAX_RESPOSTA = 4 * 1024 * 1024;

export interface EventoUrl {
  body?: string | null; isBase64Encoded?: boolean; rawPath?: string; headers?: Record<string, string | undefined>;
  requestContext?: { http?: { method?: string }; requestId?: string };
}
export interface RespostaUrl { statusCode: number; headers: Record<string, string>; body: string }
export class FalhaDaChamada extends Error {
  constructor(public falha: 'conexao' | 'tempo' | 'tls') { super(falha); this.name = 'FalhaDaChamada'; }
}
/** OF-OAUTH-01 — um par OAuth (a MANAGEMENT da Software House ou a OPERATIONAL de um pagador) */
export interface ParOAuth { client_id: string; client_secret: string }
/** as credenciais do provedor, do Secrets Manager: (A) cabeçalhos fixos (ex.: Authorization) ou (B) os pares OAuth; e, se ele pedir mTLS,
 *  o par PEM */
export interface CredenciaisDoProvedor {
  cabecalhos: Record<string, string>; cert?: string; key?: string;
  oauth?: { management: ParOAuth | null; pagadores: Record<string, ParOAuth> };
}
/** OF-OAUTH-01 — o token em memória (por client_id), até `ate` (segundos) */
export type CacheDeTokens = Map<string, { token: string; ate: number }>;
export interface PecasSaida {
  /** o segredo HMAC atual (e o anterior, durante a troca) */
  segredos(): Promise<string[]>;
  agoraSegundos(): number;
  /** grava o nonce; false = já visto */
  registrarNonce(nonce: string, expiraEm: number): Promise<boolean>;
  credenciais(): Promise<CredenciaisDoProvedor | null>;
  /** a chamada HTTPS (lança `FalhaDaChamada`); o certificado do servidor é SEMPRE conferido */
  chamar(url: string, metodo: MetodoSaida, cabecalhos: Record<string, string>, corpo: string | null,
    par: { cert: string; key: string } | null): Promise<{ status: number; corpo: Uint8Array }>;
  /** a configuração fixa (variáveis da função, nenhuma é segredo) */
  destinoBase: string | undefined;
  caminhosPermitidos: string | undefined;
  log(linha: Record<string, string | number | null>): void;
  /** OF-OAUTH-01 — o cache dos tokens (vive entre invocações na Lambda; sem ele, um por chamada) */
  tokens?: CacheDeTokens;
  /** OF-TECNOSPEED-F5 (D2) — o par de envio (pública SPKI / privada PKCS8, base64) do cofre agro-of-saida/chave-de-envio; a peça o gera na 1ª vez */
  chavesDeEnvio?(): Promise<{ publica: string; privada: string } | null>;
  /** OF-TECNOSPEED-F5 (D3) — a OPERATIONAL do pagador no segredo PRÓPRIO (agro-of-saida/pagador/<chave>); nulo = não há */
  operationalDoPagador?(chave: string): Promise<ParOAuth | null>;
  /** OF-TECNOSPEED-F5 (D3) — grava (cria ou troca; a anterior fica como AWSPREVIOUS) o segredo do pagador */
  gravarOperational?(chave: string, par: ParOAuth): Promise<void>;
}

/** os cabeçalhos do provedor: só nome de cabeçalho válido e valor texto; nada de Host, Content-Length, Connection (quem põe é a rede) */
const PROIBIDOS = new Set(['host', 'content-length', 'connection', 'transfer-encoding', 'te', 'upgrade', 'proxy-authorization']);
export function lerCredenciais(texto: string | undefined): CredenciaisDoProvedor | null {
  try {
    const o: unknown = JSON.parse(texto ?? '');
    if (!o || typeof o !== 'object') return null;
    const cab = Reflect.get(o, 'cabecalhos');
    const cabecalhos: Record<string, string> = {};
    if (cab && typeof cab === 'object') {
      for (const [k, v] of Object.entries(cab)) {
        if (/^[A-Za-z0-9-]{1,64}$/.test(k) && typeof v === 'string' && v.length <= 8192 && !PROIBIDOS.has(k.toLowerCase())) cabecalhos[k] = v;
      }
    }
    const cert = Reflect.get(o, 'cert'); const key = Reflect.get(o, 'key');
    const par = typeof cert === 'string' && cert.includes('BEGIN') && typeof key === 'string' && key.includes('BEGIN') ? { cert, key } : {};
    /* OF-OAUTH-01 — o formato B; os pares com id e segredo de texto, a chave interna do pagador no formato da borda */
    const lerPar = (v: unknown): ParOAuth | null => {
      if (!v || typeof v !== 'object') return null;
      const id = Reflect.get(v, 'client_id'); const sec = Reflect.get(v, 'client_secret');
      return typeof id === 'string' && /^[\x21-\x7e]{1,256}$/.test(id) && typeof sec === 'string' && /^[\x21-\x7e]{1,512}$/.test(sec)
        ? { client_id: id, client_secret: sec } : null;
    };
    const management = lerPar(Reflect.get(o, 'management'));
    const pag = Reflect.get(o, 'pagadores');
    const pagadores: Record<string, ParOAuth> = {};
    if (pag && typeof pag === 'object') for (const [k, v] of Object.entries(pag)) { const pr = lerPar(v); if (PAGADOR_OK.test(k) && pr) pagadores[k] = pr; }
    const temOAuth = !!management || Object.keys(pagadores).length > 0;
    /* ⚠ nunca os dois formatos juntos: o Authorization fixo e o Bearer do OAuth brigariam no mesmo cabeçalho */
    if (temOAuth && Object.keys(cabecalhos).length > 0) return null;
    if (temOAuth) return { cabecalhos: {}, ...par, oauth: { management, pagadores } };
    if (Object.keys(cabecalhos).length === 0 && !('cert' in par)) return null;
    return { cabecalhos, ...par };
  } catch { return null; }
}

export async function atender(ev: EventoUrl, p: PecasSaida): Promise<RespostaUrl> {
  const inicio = Date.now();
  const req = ev.requestContext?.requestId ?? null;
  const naoAutorizado = (motivo: string): RespostaUrl => {
    p.log({ req, resultado: 'nao_autorizado', motivo });
    return { statusCode: 401, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ok: false, falha: 'nao_autorizado' }) };
  };
  if (ev.requestContext?.http?.method !== 'POST' || (ev.rawPath ?? '/') !== '/') return naoAutorizado('metodo');
  const bruto = typeof ev.body === 'string' ? ev.body : '';
  if (bruto.length === 0 || bruto.length > MAX_CORPO * 2) return naoAutorizado('tamanho');
  const corpo = ev.isBase64Encoded ? new TextDecoder().decode(deB64(bruto)) : bruto;
  if (corpo.length > MAX_CORPO) return naoAutorizado('tamanho');
  const h = ev.headers ?? {};
  const tempo = h[CAB.tempo] ?? ''; const nonce = h[CAB.nonce] ?? ''; const assinatura = h[CAB.assinatura] ?? '';
  if (!TEMPO_OK.test(tempo) || !NONCE_OK.test(nonce) || !/^[0-9a-f]{64}$/.test(assinatura)) return naoAutorizado('cabecalho');

  /* 1. assinatura (antes de qualquer outra coisa) */
  const segredos = await p.segredos();
  if (segredos.length === 0) return naoAutorizado('sem_segredo');
  const texto = await textoDoPedido(tempo, nonce, corpo);
  let assinou = false;
  for (const s of segredos) if (iguaisHex(await hmacHex(s, texto), assinatura)) assinou = true;
  if (!assinou) return naoAutorizado('assinatura');
  /* 2. relógio e 3. uso único */
  const agora = p.agoraSegundos();
  if (Math.abs(agora - Number(tempo)) > JANELA_S) return naoAutorizado('relogio');
  if (!(await p.registrarNonce(nonce, agora + 600))) return naoAutorizado('nonce');

  const segredo = segredos[0];
  const responder = async (status: number, r: RespostaSaida, extra: Record<string, string | number | null> = {}): Promise<RespostaUrl> => {
    const body = JSON.stringify(r);
    const t = String(p.agoraSegundos());
    p.log({ req, resultado: 'falha' in r ? r.falha : 'ok', ms: Date.now() - inicio, ...extra });
    return { statusCode: status, body,
      headers: { 'Content-Type': 'application/json', [CAB.tempo]: t, [CAB.assinatura]: await hmacHex(segredo, await textoDaResposta(nonce, t, body)) } };
  };

  let pedido: PedidoSaida;
  try { pedido = JSON.parse(corpo); } catch { return responder(400, { ok: false, falha: 'pedido' }); }
  if (!pedido || pedido.v !== VERSAO_SAIDA || (pedido.metodo !== 'GET' && pedido.metodo !== 'POST' && pedido.metodo !== 'PUT')
    || (pedido.corpo !== undefined && typeof pedido.corpo !== 'string') || (pedido.metodo === 'GET' && pedido.corpo !== undefined)
    || (pedido.pagador !== undefined && (typeof pedido.pagador !== 'string' || !PAGADOR_OK.test(pedido.pagador)))) {
    return responder(400, { ok: false, falha: 'pedido' });
  }
  /* 4. o destino: o HOST é fixo (variável da função) e o caminho tem de começar por um prefixo permitido */
  const base = baseValida(p.destinoBase);
  if (!base) return responder(500, { ok: false, falha: 'configuracao' });
  /* OF-TECNOSPEED-F1 — toda chamada ao provedor passa por aqui: o User-Agent é da Lambda (o pedido não o escolhe nem o tira) */
  const chamarProvedor: PecasSaida['chamar'] = (url, metodo, cab, corpo, par) => p.chamar(url, metodo, { ...cab, 'User-Agent': USER_AGENT }, corpo, par);
  /* OF-OAUTH-01 — o Access Token de um par (cache por client_id até expires_in − 60 s); a falha volta como 'credencial' ou a da rede */
  const pedirToken = async (par: ParOAuth, parTls: { cert: string; key: string } | null = null): Promise<{ token: string } | { falha: 'credencial' | 'conexao' | 'tempo' | 'tls'; http?: number }> => {
    const cache = p.tokens ?? new Map();
    const agoraT = p.agoraSegundos();
    const emCache = cache.get(par.client_id);
    if (emCache && emCache.ate > agoraT) return { token: emCache.token };
    let r: { status: number; corpo: Uint8Array };
    try {
      r = await chamarProvedor(`${base}/oauth/token`, 'POST', {
        Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Basic ${btoa(`${par.client_id}:${par.client_secret}`)}`,
      }, 'grant_type=client_credentials', parTls);
    } catch (e) { return { falha: e instanceof FalhaDaChamada ? e.falha : 'conexao' }; }
    let acesso: unknown = null; let expira: unknown = null;
    try { const j: unknown = JSON.parse(new TextDecoder().decode(r.corpo)); if (j && typeof j === 'object') { acesso = Reflect.get(j, 'access_token'); expira = Reflect.get(j, 'expires_in'); } } catch { /* corpo não é JSON */ }
    if (r.status !== 200 || typeof acesso !== 'string' || !/^[\x21-\x7e]{8,4096}$/.test(acesso)) return { falha: 'credencial', http: r.status };
    const vida = typeof expira === 'number' && Number.isFinite(expira) && expira > 0 ? expira : 300;
    cache.set(par.client_id, { token: acesso, ate: agoraT + Math.max(0, Math.floor(vida) - 60) });
    return { token: acesso };
  };
  /* OF-OAUTH-01 (Chat 18:47) — a SONDA DE CONECTIVIDADE: UM POST <base>/oauth/token SEM credencial (o cofre do provedor nem é lido); só o
     status volta (o corpo do provedor é descartado: nunca vai à borda nem ao log). 400/401 = o provedor respondeu do IP fixo, o TLS fechou. */
  if (pedido.caminho === CAMINHO_DA_CONECTIVIDADE && pedido.metodo === 'GET') {
    try {
      const r = await chamarProvedor(`${base}/oauth/token`, 'POST', { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
        'grant_type=client_credentials', null);
      return responder(200, { ok: true, http: r.status, corpo: '' }, { etapa: 'conectividade', http: r.status });
    } catch (e) {
      return responder(502, { ok: false, falha: e instanceof FalhaDaChamada ? e.falha : 'conexao' }, { etapa: 'conectividade' });
    }
  }
  /* OF-TECNOSPEED-F5 (D2) — a chave PÚBLICA de envio: o navegador cifra o par com ela (a privada nunca sai do cofre) */
  if (pedido.caminho === CAMINHO_DA_CHAVE_PUBLICA && pedido.metodo === 'GET') {
    const k = p.chavesDeEnvio ? await p.chavesDeEnvio() : null;
    if (!k) return responder(500, { ok: false, falha: 'configuracao' }, { etapa: 'chave_publica' });
    return responder(200, { ok: true, http: 200, corpo: paraB64(new TextEncoder().encode(k.publica)) }, { etapa: 'chave_publica' });
  }
  /* OF-TECNOSPEED-F5 (D2/D3) — GRAVAR a operational: abre o envelope, TESTA o par no /oauth/token e só então grava no segredo do pagador.
     Nunca devolve nem loga o par ou o token; recusado = nada gravado. */
  if (pedido.caminho === CAMINHO_GRAVAR_OPERATIONAL && pedido.metodo === 'POST') {
    if (!pedido.pagador || !pedido.corpo || !p.chavesDeEnvio || !p.gravarOperational) return responder(400, { ok: false, falha: 'pedido' }, { etapa: 'gravar' });
    const k = await p.chavesDeEnvio();
    if (!k) return responder(500, { ok: false, falha: 'configuracao' }, { etapa: 'gravar' });
    const par = await abrirPar(k.privada, pedido.corpo);
    if (!par) return responder(422, { ok: false, falha: 'pedido' }, { etapa: 'gravar' });
    const t = await pedirToken(par);
    if ('falha' in t) return responder(502, { ok: false, falha: t.falha }, { etapa: 'gravar', ...(t.http ? { http: t.http } : {}) });
    await p.gravarOperational(pedido.pagador, par);
    return responder(200, { ok: true, http: 200, corpo: '' }, { etapa: 'gravar', cred: 'operational' });
  }
  if (!caminhoPermitido(pedido.caminho, prefixosPermitidos(p.caminhosPermitidos))) return responder(422, { ok: false, falha: 'caminho' });
  /* OF-OAUTH-01 — o PUT só nos dois caminhos da documentação (ativar o pagador; revogar a conta) */
  if (pedido.metodo === 'PUT' && !putPermitido(pedido.caminho)) return responder(422, { ok: false, falha: 'caminho' });
  /* 5. as credenciais do provedor (nunca vieram da borda) */
  const cred = await p.credenciais();
  if (!cred) return responder(500, { ok: false, falha: 'configuracao' });
  const cabecalhos: Record<string, string> = { Accept: 'application/json', ...cred.cabecalhos };
  if (pedido.metodo === 'POST' || pedido.metodo === 'PUT') cabecalhos['Content-Type'] = 'application/json';
  const parTls = cred.cert && cred.key ? { cert: cred.cert, key: cred.key } : null;
  let qual: 'fixo' | 'management' | 'operational' = 'fixo';
  /* OF-OAUTH-01 — formato B: o par certo → o Access Token (cache por client_id até expires_in − 60 s) → Bearer */
  if (cred.oauth) {
    const mgmt = usaManagement(pedido.caminho);
    qual = mgmt ? 'management' : 'operational';
    /* OF-TECNOSPEED-F5 (D3) — a operational do pagador vem do segredo PRÓPRIO; sem ele, do formato B (o de antes) */
    const doCofre = !mgmt && pedido.pagador && p.operationalDoPagador ? await p.operationalDoPagador(pedido.pagador) : null;
    const par = mgmt ? cred.oauth.management : (doCofre ?? (pedido.pagador ? cred.oauth.pagadores[pedido.pagador] ?? null : null));
    if (!par) return mgmt ? responder(500, { ok: false, falha: 'configuracao' }, { cred: qual }) : responder(422, { ok: false, falha: 'pagador' }, { cred: qual });
    const token = await pedirToken(par, parTls);
    if ('falha' in token) return responder(502, { ok: false, falha: token.falha }, { cred: qual, etapa: 'token', ...(token.http ? { http: token.http } : {}) });
    cabecalhos.Authorization = `Bearer ${token.token}`;
  }

  /* 6. UMA chamada */
  try {
    const r = await chamarProvedor(`${base}${pedido.caminho}`, pedido.metodo, cabecalhos, pedido.corpo ?? null, parTls);
    if (r.corpo.length > MAX_RESPOSTA) return responder(502, { ok: false, falha: 'conexao' }, { http: r.status, bytes_volta: r.corpo.length });
    return responder(200, { ok: true, http: r.status, corpo: paraB64(r.corpo) },
      { metodo: pedido.metodo, http: r.status, bytes_ida: (pedido.corpo ?? '').length, bytes_volta: r.corpo.length, cred: qual });
  } catch (e) {
    return responder(502, { ok: false, falha: e instanceof FalhaDaChamada ? e.falha : 'conexao' });
  }
}
