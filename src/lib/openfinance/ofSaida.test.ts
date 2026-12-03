/**
 * OF-IP-FIXO-01 · a saída do Open Finance com IP fixo (Lambda `agro-of-saida`) — o protocolo de ponta a ponta (borda → Lambda → borda),
 * com o provedor FALSO e nenhuma rede. Nenhuma AWS, nenhuma TecnoSpeed.
 *   S1 a volta inteira (o token entra NA LAMBDA; a borda nunca o vê) · S2 assinatura errada · S3 relógio · S4 nonce repetido · S5 o
 *   caminho fora da lista, com "..", "//" ou host · S6 o host nunca vem do pedido · S7 sem configuração · S8 resposta forjada · S9 o LOG
 *   nunca tem conteúdo · S10 troca de segredo · S11 a chave OF_PROVEDOR (volta atrás sem deploy) · S12 as credenciais filtradas
 *   S13–S16 a SONDA (27/11): "caminho" só com a volta inteira de pé · só o admin · cada falha com a sua frase · nunca o segredo nem a URL
 *   O1–O8 OF-OAUTH-01 (TecnoSpeed 27/11: o token fixo é LEGADO; vale o OAuth MANAGEMENT + OPERATIONAL por pagador = formato B):
 *   O1 o formato B lido (e misturar A+B = sem credencial) · O2 o /oauth/token (Basic, grant, form) e o Bearer · O3 o token em cache até
 *   expires_in − 60 s · O4 /api/v1/payer = MANAGEMENT, o resto = a OPERATIONAL do pagador · O5 pagador sem par = 'pagador' (nada sai) ·
 *   O6 o provedor recusa o par = 'credencial' · O7 PUT só em payer e revoke · O8 o log e a resposta nunca têm o token nem o segredo
 *   U1 OF-TECNOSPEED-F1 (03/12): o User-Agent fixo em TODA chamada ao provedor (sonda, /oauth/token, pedido); o cofre não o troca
 */
import { describe, expect, it } from 'vitest';
import { atender, type EventoUrl, FalhaDaChamada, lerCredenciais, type PecasSaida, USER_AGENT } from '../../../infra/of-saida/src/regra';
import {
  CAMINHO_DA_SONDA, chamarPelaSaida, configuracaoDaSaida, FalhaDaSaida, lerRespostaSaida, montarPedidoSaida, type PecasDaSonda, provedorDoOF,
  sondarConectividade, sondarSaida,
} from '../../../supabase/functions/_shared/of/clienteSaida';
import { baseValida, caminhoPermitido, prefixosPermitidos } from '../../../supabase/functions/_shared/of/protocoloSaida';
import { CAB } from '../../../supabase/functions/_shared/dfe/protocoloLambda';

const SEGREDO = 'a'.repeat(64);
const ANTERIOR = 'b'.repeat(64);
const T = 1_794_900_000;
const TOKEN = 'Bearer token-sintetico-do-provedor';
const BASE = 'https://api.provedor.exemplo';

function lambda(o: Partial<PecasSaida> = {}, segredos = [SEGREDO]) {
  const chamadas: Array<{ url: string; metodo: string; cabecalhos: Record<string, string>; corpo: string | null }> = [];
  const logs: string[] = [];
  const nonces = new Set<string>();
  const pecas: PecasSaida = {
    segredos: async () => segredos,
    agoraSegundos: () => T,
    registrarNonce: async (n) => { if (nonces.has(n)) return false; nonces.add(n); return true; },
    credenciais: async () => ({ cabecalhos: { Authorization: TOKEN } }),
    chamar: async (url, metodo, cabecalhos, corpo) => { chamadas.push({ url, metodo, cabecalhos, corpo }); return { status: 200, corpo: new TextEncoder().encode('{"saldo":"sintetico"}') }; },
    destinoBase: BASE,
    caminhosPermitidos: '/openfinance/v1/',
    log: (l) => logs.push(JSON.stringify(l)),
    ...o,
  };
  return { pecas, chamadas, logs };
}
const evento = (p: { corpo: string; headers: Record<string, string> }): EventoUrl => ({
  body: p.corpo, rawPath: '/', headers: Object.fromEntries(Object.entries(p.headers).map(([k, v]) => [k.toLowerCase(), v])),
  requestContext: { http: { method: 'POST' }, requestId: 'req-1' },
});
async function volta(l: ReturnType<typeof lambda>, caminho = '/openfinance/v1/contas/123/extrato?de=2026-11-01', metodo: 'GET' | 'POST' = 'GET', corpo?: string) {
  return chamarPelaSaida({
    config: { url: 'https://abc.lambda-url.sa-east-1.on.aws/', segredo: SEGREDO }, metodo, caminho, corpo, agoraSegundos: () => T,
    busca: async (_url, init) => {
      const r = await atender(evento({ corpo: init.body, headers: init.headers }), l.pecas);
      return { status: r.statusCode, header: (n) => r.headers[n] ?? null, texto: async () => r.body };
    },
  });
}

describe('OF-IP-FIXO-01 — a saída com IP fixo', () => {
  it('S1 a volta inteira: o token entra NA LAMBDA (a borda não o manda) e a resposta volta assinada', async () => {
    const l = lambda();
    const r = await volta(l);
    expect(r).toEqual({ status: 200, corpo: '{"saldo":"sintetico"}' });
    expect(l.chamadas).toHaveLength(1);
    expect(l.chamadas[0]).toMatchObject({ url: `${BASE}/openfinance/v1/contas/123/extrato?de=2026-11-01`, metodo: 'GET', corpo: null });
    expect(l.chamadas[0].cabecalhos.Authorization).toBe(TOKEN);
    const p = await montarPedidoSaida({ metodo: 'GET', caminho: '/openfinance/v1/x', segredo: SEGREDO, agoraSegundos: T });
    expect(p.corpo).not.toContain('Bearer');
    expect(Object.keys(p.headers).map((k) => k.toLowerCase())).not.toContain('authorization');
  });

  it('S2 assinatura errada (outro segredo): 401 e nada sai', async () => {
    const l = lambda();
    const p = await montarPedidoSaida({ metodo: 'GET', caminho: '/openfinance/v1/x', segredo: 'c'.repeat(64), agoraSegundos: T });
    const r = await atender(evento(p), l.pecas);
    expect(r.statusCode).toBe(401);
    expect(l.chamadas).toHaveLength(0);
  });

  it('S3 relógio fora da janela (60 s): 401', async () => {
    const l = lambda();
    const p = await montarPedidoSaida({ metodo: 'GET', caminho: '/openfinance/v1/x', segredo: SEGREDO, agoraSegundos: T - 120 });
    expect((await atender(evento(p), l.pecas)).statusCode).toBe(401);
    expect(l.chamadas).toHaveLength(0);
  });

  it('S4 o mesmo pedido de novo (nonce repetido): 401 na 2ª vez', async () => {
    const l = lambda();
    const p = await montarPedidoSaida({ metodo: 'GET', caminho: '/openfinance/v1/x', segredo: SEGREDO, agoraSegundos: T });
    expect((await atender(evento(p), l.pecas)).statusCode).toBe(200);
    expect((await atender(evento(p), l.pecas)).statusCode).toBe(401);
    expect(l.chamadas).toHaveLength(1);
  });

  it('S5 o caminho fora da lista, com "..", "//" ou host: recusado (422) e nada sai; lista vazia = nada passa', async () => {
    for (const c of ['/admin/x', '/openfinance/v1/../admin', '/openfinance/v1//x', 'https://outro.host/openfinance/v1/x', '//outro.host/x']) {
      const l = lambda();
      await expect(volta(l, c)).rejects.toMatchObject({ falha: 'caminho' });
      expect(l.chamadas).toHaveLength(0);
    }
    const vazia = lambda({ caminhosPermitidos: '' });
    await expect(volta(vazia)).rejects.toMatchObject({ falha: 'caminho' });
    expect(caminhoPermitido('/openfinance/v1/x', prefixosPermitidos(''))).toBe(false);
  });

  it('S6 o host nunca vem do pedido: a base é a fixa da função; base torta = configuração', async () => {
    const l = lambda();
    await volta(l, '/openfinance/v1/x');
    expect(l.chamadas[0].url.startsWith(`${BASE}/`)).toBe(true);
    expect(baseValida('http://api.x.com')).toBeNull();
    expect(baseValida('https://api.x.com/caminho')).toBeNull();
    expect(baseValida('https://user:pass@api.x.com')).toBeNull();
    expect(baseValida('https://api.x.com')).toBe('https://api.x.com');
    await expect(volta(lambda({ destinoBase: 'http://api.x.com' }))).rejects.toMatchObject({ falha: 'configuracao' });
  });

  it('S7 sem as credenciais do provedor: configuração (nada sai)', async () => {
    const l = lambda({ credenciais: async () => null });
    await expect(volta(l)).rejects.toMatchObject({ falha: 'configuracao' });
    expect(l.chamadas).toHaveLength(0);
  });

  it('S8 resposta forjada (assinatura de outro segredo) ou de outro nonce: FalhaDaSaida', async () => {
    const p = await montarPedidoSaida({ metodo: 'GET', caminho: '/openfinance/v1/x', segredo: SEGREDO, agoraSegundos: T });
    const r = await atender(evento(p), lambda().pecas);
    await expect(lerRespostaSaida({ status: 200, tempo: r.headers[CAB.tempo], assinatura: r.headers[CAB.assinatura], corpo: r.body,
      nonce: 'f'.repeat(32), segredo: SEGREDO, agoraSegundos: T })).rejects.toBeInstanceOf(FalhaDaSaida);
    await expect(lerRespostaSaida({ status: 200, tempo: r.headers[CAB.tempo], assinatura: r.headers[CAB.assinatura], corpo: r.body.replace('true', 'true '),
      nonce: p.nonce, segredo: SEGREDO, agoraSegundos: T })).rejects.toMatchObject({ falha: 'assinatura_da_resposta' });
  });

  it('S9 o LOG nunca tem conteúdo: nem caminho, nem corpo, nem token, nem nonce', async () => {
    const l = lambda();
    await volta(l, '/openfinance/v1/contas/123/extrato', 'POST', '{"conta":"123-4"}');
    await volta(lambda({ chamar: async () => { throw new FalhaDaChamada('tls'); } }), '/openfinance/v1/x').catch(() => null);
    const tudo = l.logs.join('\n');
    expect(tudo).toContain('"resultado":"ok"');
    for (const proibido of ['contas/123', '123-4', 'Bearer', 'token', 'extrato']) expect(tudo).not.toContain(proibido);
  });

  it('S10 troca de segredo: o pedido assinado com o ANTERIOR ainda passa durante a troca', async () => {
    const l = lambda({}, [SEGREDO, ANTERIOR]);
    const p = await montarPedidoSaida({ metodo: 'GET', caminho: '/openfinance/v1/x', segredo: ANTERIOR, agoraSegundos: T });
    expect((await atender(evento(p), l.pecas)).statusCode).toBe(200);
  });

  it('S11 OF_PROVEDOR: só "tecnospeed" liga a saída nova; vazio ou qualquer outro valor = o caminho de hoje (pluggy)', () => {
    expect(provedorDoOF('tecnospeed')).toBe('tecnospeed');
    expect(provedorDoOF(' TecnoSpeed ')).toBe('tecnospeed');
    for (const v of [undefined, null, '', 'pluggy', 'outro']) expect(provedorDoOF(v)).toBe('pluggy');
    expect(configuracaoDaSaida({ url: 'https://abc.lambda-url.sa-east-1.on.aws/', hmac: SEGREDO })).toEqual({ url: 'https://abc.lambda-url.sa-east-1.on.aws/', segredo: SEGREDO });
    expect(configuracaoDaSaida({ url: 'https://evil.example.com/', hmac: SEGREDO })).toBeNull();
    expect(configuracaoDaSaida({ url: 'https://abc.lambda-url.sa-east-1.on.aws/', hmac: 'curto' })).toBeNull();
  });

  it('S12 as credenciais do provedor: só cabeçalho válido; Host/Content-Length/Proxy-Authorization fora; o par PEM só se vier inteiro', () => {
    expect(lerCredenciais('{"cabecalhos":{"Authorization":"Bearer x","Host":"evil","Proxy-Authorization":"y","x y":"z"}}'))
      .toEqual({ cabecalhos: { Authorization: 'Bearer x' } });
    expect(lerCredenciais('{}')).toBeNull();
    expect(lerCredenciais('não é json')).toBeNull();
    const c = lerCredenciais('{"cabecalhos":{"x-api-key":"k"},"cert":"-----BEGIN CERTIFICATE-----x","key":"-----BEGIN PRIVATE KEY-----y"}');
    expect(c?.cert && c.key).toBeTruthy();
  });
});

const URL_LAMBDA = 'https://abc.lambda-url.sa-east-1.on.aws/';
/** a sonda contra a Lambda de verdade (a regra `atender`), com os caminhos da pilha no ar: VAZIOS */
function sonda(o: Partial<PecasDaSonda> = {}, l = lambda({ caminhosPermitidos: '' })) {
  const pecas: PecasDaSonda = {
    token: 'jwt-sintetico', autorDoToken: async () => 'admin-1', ehAdmin: async () => true,
    config: { url: URL_LAMBDA, segredo: SEGREDO }, agoraSegundos: () => T,
    busca: async (_url, init) => {
      const r = await atender(evento({ corpo: init.body, headers: init.headers }), l.pecas);
      return { status: r.statusCode, header: (n) => r.headers[n] ?? null, texto: async () => r.body };
    },
    ...o,
  };
  return { pecas, l };
}
const semAssinatura = (status: number, body: string): PecasDaSonda['busca'] => async () => ({ status, header: () => null, texto: async () => body });

describe('OF-IP-FIXO-01 — a SONDA da saída (o teste de ponta a ponta sem provedor)', () => {
  it('S13 caminho fechado: "caminho" (ok) e a Lambda NÃO lê o provedor nem chama ninguém; caminho aberto = alerta', async () => {
    let leuProvedor = false;
    const s = sonda({}, lambda({ caminhosPermitidos: '', credenciais: async () => { leuProvedor = true; return null; } }));
    const r = await sondarSaida(s.pecas);
    expect(r).toMatchObject({ status: 200, corpo: { ok: true, resultado: 'caminho' } });
    expect(leuProvedor).toBe(false);
    expect(s.l.chamadas).toHaveLength(0);
    expect(s.l.logs.join('\n')).toContain('"resultado":"caminho"');
    const aberto = sonda({}, lambda({ caminhosPermitidos: CAMINHO_DA_SONDA }));
    expect((await sondarSaida(aberto.pecas)).corpo).toMatchObject({ ok: false, resultado: 'caminho_aberto' });
  });

  it('S14 só o admin: sem login 401, sem admin 403 — e a Lambda nem é chamada', async () => {
    let chamou = false;
    const busca: PecasDaSonda['busca'] = async () => { chamou = true; return { status: 500, header: () => null, texto: async () => '' }; };
    expect((await sondarSaida(sonda({ token: null, busca }).pecas)).status).toBe(401);
    expect((await sondarSaida(sonda({ autorDoToken: async () => null, busca }).pecas)).status).toBe(401);
    expect((await sondarSaida(sonda({ ehAdmin: async () => false, busca }).pecas))).toMatchObject({ status: 403, corpo: { resultado: 'so_admin' } });
    expect(chamou).toBe(false);
  });

  it('S15 cada falha com a sua frase: segredos faltando, HMAC errado, sem código, Forbidden, interno, rede', async () => {
    const caso = async (o: Partial<PecasDaSonda>, l?: ReturnType<typeof lambda>) => (await sondarSaida(sonda(o, l).pecas)).corpo;
    expect(await caso({ config: configuracaoDaSaida({ url: null, hmac: SEGREDO }) })).toMatchObject({ ok: false, resultado: 'configuracao_supabase' });
    expect(await caso({ config: { url: URL_LAMBDA, segredo: ANTERIOR } })).toMatchObject({ ok: false, resultado: 'nao_autorizado' });
    expect(await caso({ busca: semAssinatura(503, '{"ok":false,"falha":"sem_codigo"}') })).toMatchObject({ resultado: 'sem_assinatura_503' });
    expect(await caso({ busca: semAssinatura(403, '{"Message":"Forbidden"}') })).toMatchObject({ resultado: 'sem_assinatura_403' });
    expect(await caso({ busca: semAssinatura(500, '{"ok":false,"falha":"interno"}') })).toMatchObject({ resultado: 'sem_assinatura_500' });
    expect(await caso({ busca: async () => { throw new Error('rede'); } })).toMatchObject({ resultado: 'conexao' });
    expect(await caso({ busca: semAssinatura(418, '') })).toMatchObject({ ok: false, resultado: 'sem_assinatura_418' });
    for (const r of ['nao_autorizado', 'sem_assinatura_500', 'sem_assinatura_418']) {
      expect((await caso({ busca: semAssinatura(r === 'nao_autorizado' ? 401 : Number(r.slice(-3)), '') })).frase.length).toBeGreaterThan(20);
    }
  });

  it('S16 a resposta da sonda nunca traz o segredo, a URL da Lambda nem o caminho', async () => {
    const tudo = JSON.stringify([
      await sondarSaida(sonda().pecas),
      await sondarSaida(sonda({ config: { url: URL_LAMBDA, segredo: ANTERIOR } }).pecas),
      await sondarSaida(sonda({ busca: semAssinatura(500, '') }).pecas),
    ]);
    for (const proibido of [SEGREDO, ANTERIOR, 'lambda-url', CAMINHO_DA_SONDA]) expect(tudo).not.toContain(proibido);
  });

  /* ─── OF-OAUTH-01 ─── */
  const MGMT = { client_id: 'sh-id-sintetico', client_secret: 'sh-segredo-sintetico-123' };
  const OPER = { client_id: 'pag-id-sintetico', client_secret: 'pag-segredo-sintetico-456' };
  const CAM = '/api/v1/statement/openfinance,/api/v1/account,/api/v1/payer';
  function lambdaOAuth(o: { tokenStatus?: number; expira?: number; agora?: () => number } = {}) {
    const tokens = new Map<string, { token: string; ate: number }>();
    let emitidos = 0;
    const l = lambda({
      credenciais: async () => lerCredenciais(JSON.stringify({ management: MGMT, pagadores: { 'cli-santa-rita': OPER } })),
      caminhosPermitidos: CAM, tokens, agoraSegundos: o.agora ?? (() => T),
    });
    const chamarOriginal = l.pecas.chamar;
    l.pecas.chamar = async (url, metodo, cabecalhos, corpo, par) => {
      if (url.endsWith('/oauth/token')) {
        l.chamadas.push({ url, metodo, cabecalhos, corpo });
        emitidos += 1;
        if ((o.tokenStatus ?? 200) !== 200) return { status: o.tokenStatus ?? 401, corpo: new TextEncoder().encode('{"error":"invalid_client"}') };
        return { status: 200, corpo: new TextEncoder().encode(JSON.stringify({ access_token: `tok-sintetico-${emitidos}`, expires_in: o.expira ?? 3600 })) };
      }
      return chamarOriginal(url, metodo, cabecalhos, corpo, par);
    };
    return { ...l, tokens, emitidos: () => emitidos };
  }
  async function voltaOAuth(l: ReturnType<typeof lambdaOAuth>, caminho: string, metodo: 'GET' | 'POST' | 'PUT' = 'GET', pagador?: string, corpo?: string) {
    return chamarPelaSaida({
      config: { url: 'https://abc.lambda-url.sa-east-1.on.aws/', segredo: SEGREDO }, metodo, caminho, corpo, pagador, agoraSegundos: () => T,
      busca: async (_url, init) => {
        const r = await atender(evento({ corpo: init.body, headers: init.headers }), l.pecas);
        return { status: r.statusCode, header: (n) => r.headers[n] ?? null, texto: async () => r.body };
      },
    }).catch((e: unknown) => ({ erro: e instanceof FalhaDaSaida ? e.falha : String(e) }));
  }

  it('O1 o formato B lido; A e B juntos = sem credencial; pagador com chave torta fica de fora', () => {
    const b = lerCredenciais(JSON.stringify({ management: MGMT, pagadores: { 'cli-1': OPER, 'chave torta!': OPER, 'cli-2': { client_id: 'x' } } }));
    expect(b?.oauth?.management).toEqual(MGMT);
    expect(Object.keys(b?.oauth?.pagadores ?? {})).toEqual(['cli-1']);
    expect(b?.cabecalhos).toEqual({});
    expect(lerCredenciais(JSON.stringify({ cabecalhos: { Authorization: TOKEN }, management: MGMT }))).toBeNull();
    expect(lerCredenciais(JSON.stringify({ cabecalhos: { Authorization: TOKEN } }))?.oauth).toBeUndefined();
  });

  it('O2 o /oauth/token (Basic base64(id:segredo), grant_type=client_credentials, form) e o pedido com o Bearer', async () => {
    const l = lambdaOAuth();
    const r = await voltaOAuth(l, '/api/v1/account', 'GET', 'cli-santa-rita');
    expect(r).toEqual({ status: 200, corpo: '{"saldo":"sintetico"}' });
    const [tok, ped] = l.chamadas;
    expect(tok).toMatchObject({ url: `${BASE}/oauth/token`, metodo: 'POST', corpo: 'grant_type=client_credentials' });
    expect(tok.cabecalhos.Authorization).toBe(`Basic ${btoa(`${OPER.client_id}:${OPER.client_secret}`)}`);
    expect(tok.cabecalhos['Content-Type']).toBe('application/x-www-form-urlencoded');
    expect(ped).toMatchObject({ url: `${BASE}/api/v1/account`, metodo: 'GET' });
    expect(ped.cabecalhos.Authorization).toBe('Bearer tok-sintetico-1');
  });

  it('O3 o token em cache até expires_in − 60 s; vencido, pede outro', async () => {
    let agora = T;
    const l = lambdaOAuth({ expira: 120, agora: () => agora });
    await voltaOAuth(l, '/api/v1/account', 'GET', 'cli-santa-rita');
    await voltaOAuth(l, '/api/v1/account', 'GET', 'cli-santa-rita');
    expect(l.emitidos()).toBe(1);
    agora = T + 61;
    l.pecas.agoraSegundos = () => agora;
    await chamarPelaSaida({ config: { url: 'https://abc.lambda-url.sa-east-1.on.aws/', segredo: SEGREDO }, metodo: 'GET', caminho: '/api/v1/account',
      pagador: 'cli-santa-rita', agoraSegundos: () => agora,
      busca: async (_u, init) => { const r = await atender(evento({ corpo: init.body, headers: init.headers }), l.pecas); return { status: r.statusCode, header: (n) => r.headers[n] ?? null, texto: async () => r.body }; } });
    expect(l.emitidos()).toBe(2);
    expect(l.chamadas.at(-1)?.cabecalhos.Authorization).toBe('Bearer tok-sintetico-2');
  });

  it('O4 /api/v1/payer usa a MANAGEMENT; o extrato usa a OPERATIONAL do pagador', async () => {
    const l = lambdaOAuth();
    await voltaOAuth(l, '/api/v1/payer', 'POST', undefined, '{"name":"Sintética","cpfCnpj":"00000000000","statementActived":true}');
    await voltaOAuth(l, '/api/v1/statement/openfinance', 'POST', 'cli-santa-rita', '{"accountHash":"h1","today":true}');
    const tokens = l.chamadas.filter((c) => c.url.endsWith('/oauth/token')).map((c) => c.cabecalhos.Authorization);
    expect(tokens).toEqual([`Basic ${btoa(`${MGMT.client_id}:${MGMT.client_secret}`)}`, `Basic ${btoa(`${OPER.client_id}:${OPER.client_secret}`)}`]);
  });

  it('O5 pagador sem par no cofre (ou sem pagador fora do payer): "pagador" e nada sai para o provedor', async () => {
    const l = lambdaOAuth();
    expect(await voltaOAuth(l, '/api/v1/account', 'GET', 'cli-desconhecido')).toEqual({ erro: 'pagador' });
    expect(await voltaOAuth(l, '/api/v1/account', 'GET')).toEqual({ erro: 'pagador' });
    expect(l.chamadas).toHaveLength(0);
  });

  it('O6 o provedor recusa o par no /oauth/token: "credencial", o pedido não sai e nada fica em cache', async () => {
    const l = lambdaOAuth({ tokenStatus: 401 });
    expect(await voltaOAuth(l, '/api/v1/account', 'GET', 'cli-santa-rita')).toEqual({ erro: 'credencial' });
    expect(l.chamadas.map((c) => c.url)).toEqual([`${BASE}/oauth/token`]);
    expect(l.tokens.size).toBe(0);
  });

  it('O7 PUT só em /api/v1/payer e em …/openfinance/revoke; o /oauth/token nunca é caminho do pedido', async () => {
    const l = lambdaOAuth();
    expect(await voltaOAuth(l, '/api/v1/payer', 'PUT', undefined, '{"statementActived":true}')).toMatchObject({ status: 200 });
    expect(await voltaOAuth(l, '/api/v1/account/abc123/openfinance/revoke', 'PUT', 'cli-santa-rita', '{}')).toMatchObject({ status: 200 });
    expect(await voltaOAuth(l, '/api/v1/account/abc123', 'PUT', 'cli-santa-rita', '{}')).toEqual({ erro: 'caminho' });
    expect(await voltaOAuth(l, '/oauth/token', 'POST', 'cli-santa-rita', 'grant_type=client_credentials')).toEqual({ erro: 'caminho' });
  });

  it('O8 o log e a resposta nunca têm o token, o client_secret nem o Basic', async () => {
    const l = lambdaOAuth();
    const r = await voltaOAuth(l, '/api/v1/account', 'GET', 'cli-santa-rita');
    const tudo = JSON.stringify([r, l.logs]);
    for (const proibido of ['tok-sintetico', OPER.client_secret, MGMT.client_secret, 'Basic ', 'Bearer ']) expect(tudo).not.toContain(proibido);
    expect(l.logs.some((x) => x.includes('"cred":"operational"'))).toBe(true);
  });

  /* ─── OF-OAUTH-01 · a SONDA DE CONECTIVIDADE (Chat 18:47: o IP .4.90 aprovado; testar sem credencial) ─── */
  function sondaConect(status: number | 'tls' | 'tempo', o: { admin?: boolean; credLida?: { n: number } } = {}) {
    const credLida = o.credLida ?? { n: 0 };
    const l = lambda({
      credenciais: async () => { credLida.n += 1; return null; },
      caminhosPermitidos: '',
      chamar: async (url, metodo, cabecalhos, corpo) => {
        l.chamadas.push({ url, metodo, cabecalhos, corpo });
        if (status === 'tls' || status === 'tempo') throw new FalhaDaChamada(status);
        return { status, corpo: new TextEncoder().encode('{"error":"invalid_client","detalhe":"sintetico"}') };
      },
    });
    const pecas: PecasDaSonda = {
      token: 't', autorDoToken: async () => 'u-admin', ehAdmin: async () => o.admin ?? true,
      config: { url: 'https://abc.lambda-url.sa-east-1.on.aws/', segredo: SEGREDO }, agoraSegundos: () => T,
      busca: async (_u, init) => { const r = await atender(evento({ corpo: init.body, headers: init.headers }), l.pecas); return { status: r.statusCode, header: (n) => r.headers[n] ?? null, texto: async () => r.body }; },
    };
    return { l, pecas, credLida };
  }

  it('C1 a sonda de conectividade: UM POST <base>/oauth/token SEM credencial (o cofre nem é lido); 401 = o IP passou', async () => {
    const s = sondaConect(401);
    const r = await sondarConectividade(s.pecas);
    expect(r.corpo).toMatchObject({ ok: true, resultado: 'provedor_401' });
    expect(s.l.chamadas).toHaveLength(1);
    expect(s.l.chamadas[0]).toMatchObject({ url: `${BASE}/oauth/token`, metodo: 'POST', corpo: 'grant_type=client_credentials' });
    expect(Object.keys(s.l.chamadas[0].cabecalhos).map((k) => k.toLowerCase())).not.toContain('authorization');
    expect(s.credLida.n).toBe(0);
  });

  it('C2 cada resposta com a sua frase: 403 (IP não passa), tls, tempo; só o admin', async () => {
    expect((await sondarConectividade(sondaConect(403).pecas)).corpo).toMatchObject({ ok: false, resultado: 'provedor_403' });
    expect((await sondarConectividade(sondaConect('tls').pecas)).corpo).toMatchObject({ ok: false, resultado: 'tls' });
    expect((await sondarConectividade(sondaConect('tempo').pecas)).corpo).toMatchObject({ ok: false, resultado: 'tempo' });
    expect((await sondarConectividade(sondaConect(401, { admin: false }).pecas)).corpo).toMatchObject({ ok: false, resultado: 'so_admin' });
  });

  it('C3 o corpo do provedor nunca volta à borda nem ao log; o caminho especial não abre outro caminho', async () => {
    const s = sondaConect(401);
    const r = await sondarConectividade(s.pecas);
    const tudo = JSON.stringify([r, s.l.logs]);
    expect(tudo).not.toContain('invalid_client');
    expect(tudo).not.toContain('sintetico');
    expect(s.l.logs.some((x) => x.includes('"etapa":"conectividade"') && x.includes('"http":401'))).toBe(true);
    /* a resposta da PRÓPRIA Lambda já vem sem o corpo do provedor (só o status) */
    const direto = await chamarPelaSaida({ config: { url: 'https://abc.lambda-url.sa-east-1.on.aws/', segredo: SEGREDO }, metodo: 'GET', caminho: '/agro-conectividade',
      agoraSegundos: () => T, busca: s.pecas.busca });
    expect(direto).toEqual({ status: 401, corpo: '' });
    /* com os caminhos vazios, um caminho do provedor continua fechado */
    expect(await chamarPelaSaida({ config: { url: 'https://abc.lambda-url.sa-east-1.on.aws/', segredo: SEGREDO }, metodo: 'GET', caminho: '/api/v1/account', agoraSegundos: () => T,
      busca: s.pecas.busca }).catch((e: unknown) => (e instanceof FalhaDaSaida ? e.falha : 'x'))).toBe('caminho');
  });

  it('U1 o User-Agent fixo em TODA chamada ao provedor: a sonda, o /oauth/token e o pedido; nem o cofre (formato A) o troca', async () => {
    expect(USER_AGENT).toMatch(/^AGROinBLUE-of-saida\/\d+$/);
    const s = sondaConect(401);
    await sondarConectividade(s.pecas);
    expect(s.l.chamadas[0].cabecalhos['User-Agent']).toBe(USER_AGENT);
    const o = lambdaOAuth();
    await voltaOAuth(o, '/api/v1/account', 'GET', 'cli-santa-rita');
    expect(o.chamadas).toHaveLength(2);
    for (const c of o.chamadas) expect(c.cabecalhos['User-Agent']).toBe(USER_AGENT);
    const a = lambda({ credenciais: async () => lerCredenciais(JSON.stringify({ cabecalhos: { Authorization: TOKEN, 'User-Agent': 'outro/9' } })) });
    await volta(a);
    expect(a.chamadas[0].cabecalhos['User-Agent']).toBe(USER_AGENT);
    expect(a.chamadas[0].cabecalhos.Authorization).toBe(TOKEN);
  });
});
