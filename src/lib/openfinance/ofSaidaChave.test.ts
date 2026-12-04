/**
 * OF-TECNOSPEED-F5 (D2/D3) — a chave OPERATIONAL cifrada no navegador, testada e gravada pela Lambda num segredo POR PAGADOR. Sem rede, sem AWS.
 *   K1 o envelope: abre com a privada certa; outra privada, envelope mexido ou par torto = nulo · K2 a chave pública sai pelo caminho especial ·
 *   K3 gravar: o par é TESTADO no /oauth/token (Basic do PRÓPRIO par) e só então gravado; recusado = nada gravado; envelope torto = nada sai ·
 *   K4 a operational do segredo do pagador vence a do formato B · K5 nem a resposta nem o log levam o par ou o token
 */
import { describe, expect, it } from 'vitest';
import { atender, type EventoUrl, lerCredenciais, type ParOAuth, type PecasSaida } from '../../../infra/of-saida/src/regra';
import { chamarPelaSaida, FalhaDaSaida } from '../../../supabase/functions/_shared/of/clienteSaida';
import { abrirPar, cifrarPar, gerarChavesDeEnvio } from '../../../supabase/functions/_shared/of/envelopeChave';
import { CAMINHO_DA_CHAVE_PUBLICA, CAMINHO_GRAVAR_OPERATIONAL } from '../../../supabase/functions/_shared/of/protocoloSaida';

const SEGREDO = 'a'.repeat(64);
const T = 1_794_900_000;
const BASE = 'https://api.provedor.exemplo';
const PAR: ParOAuth = { client_id: 'oper-id-sintetico', client_secret: 'oper-segredo-sintetico-789' };
const MGMT: ParOAuth = { client_id: 'mgmt-id-sintetico', client_secret: 'mgmt-segredo-sintetico' };

const evento = (p: { corpo: string; headers: Record<string, string> }): EventoUrl => ({
  body: p.corpo, rawPath: '/', headers: Object.fromEntries(Object.entries(p.headers).map(([k, v]) => [k.toLowerCase(), v])),
  requestContext: { http: { method: 'POST' }, requestId: 'req-k' },
});

async function montar(o: { tokenStatus?: number; chaves?: { publica: string; privada: string } | null; doCofre?: ParOAuth | null } = {}) {
  const chaves = o.chaves === undefined ? await gerarChavesDeEnvio() : o.chaves;
  const chamadas: Array<{ url: string; cabecalhos: Record<string, string> }> = [];
  const gravados: Array<{ chave: string; par: ParOAuth }> = [];
  const logs: string[] = [];
  const nonces = new Set<string>();
  const pecas: PecasSaida = {
    segredos: async () => [SEGREDO], agoraSegundos: () => T,
    registrarNonce: async (n) => { if (nonces.has(n)) return false; nonces.add(n); return true; },
    credenciais: async () => lerCredenciais(JSON.stringify({ management: MGMT, pagadores: { 'cli-k': { client_id: 'formato-b-id', client_secret: 'formato-b-segredo' } } })),
    chamar: async (url, _m, cabecalhos) => {
      chamadas.push({ url, cabecalhos });
      if (url.endsWith('/oauth/token')) {
        if ((o.tokenStatus ?? 200) !== 200) return { status: o.tokenStatus ?? 401, corpo: new TextEncoder().encode('{"error":"invalid_client"}') };
        return { status: 200, corpo: new TextEncoder().encode('{"access_token":"tok-sintetico-k","expires_in":3600}') };
      }
      return { status: 200, corpo: new TextEncoder().encode('{"ok":true}') };
    },
    destinoBase: BASE, caminhosPermitidos: '/api/v1/account', log: (l) => logs.push(JSON.stringify(l)), tokens: new Map(),
    chavesDeEnvio: async () => chaves,
    operationalDoPagador: async () => (o.doCofre === undefined ? null : o.doCofre),
    gravarOperational: async (chave, par) => { gravados.push({ chave, par }); },
  };
  const volta = (metodo: 'GET' | 'POST', caminho: string, corpo?: string, pagador?: string) => chamarPelaSaida({
    config: { url: 'https://abc.lambda-url.sa-east-1.on.aws/', segredo: SEGREDO }, metodo, caminho, corpo, pagador, agoraSegundos: () => T,
    busca: async (_u, init) => { const r = await atender(evento({ corpo: init.body, headers: init.headers }), pecas); return { status: r.statusCode, header: (n) => r.headers[n] ?? null, texto: async () => r.body }; },
  }).catch((e: unknown) => ({ erro: e instanceof FalhaDaSaida ? e.falha : String(e) }));
  return { chaves, chamadas, gravados, logs, volta };
}

describe('OF-TECNOSPEED-F5 — a chave operational cifrada, testada e gravada por pagador', () => {
  it('K1 o envelope abre só com a privada certa; mexido ou torto = nulo', async () => {
    const k = await gerarChavesDeEnvio();
    const env = await cifrarPar(k.publica, PAR);
    expect(env).not.toContain(PAR.client_secret);
    expect(await abrirPar(k.privada, env)).toEqual(PAR);
    const outra = await gerarChavesDeEnvio();
    expect(await abrirPar(outra.privada, env)).toBeNull();
    const o = JSON.parse(env); o.c = `${o.c.slice(0, -4)}AAAA`;
    expect(await abrirPar(k.privada, JSON.stringify(o))).toBeNull();
    expect(await abrirPar(k.privada, 'nada')).toBeNull();
    expect(await abrirPar(k.privada, await cifrarPar(k.publica, { client_id: 'com espaço', client_secret: 'x' }))).toBeNull();
  });

  it('K2 a chave pública sai pelo caminho especial; sem o par de envio = configuracao', async () => {
    const m = await montar();
    expect(await m.volta('GET', CAMINHO_DA_CHAVE_PUBLICA)).toEqual({ status: 200, corpo: m.chaves?.publica });
    expect(m.chamadas).toHaveLength(0);
    expect(await (await montar({ chaves: null })).volta('GET', CAMINHO_DA_CHAVE_PUBLICA)).toEqual({ erro: 'configuracao' });
  });

  it('K3 gravar: testa o PRÓPRIO par no /oauth/token e só então grava; recusado = nada gravado; envelope torto = nada sai', async () => {
    const m = await montar();
    const env = await cifrarPar(m.chaves?.publica ?? '', PAR);
    expect(await m.volta('POST', CAMINHO_GRAVAR_OPERATIONAL, env, 'cli-k')).toEqual({ status: 200, corpo: '' });
    expect(m.chamadas).toHaveLength(1);
    expect(m.chamadas[0].url).toBe(`${BASE}/oauth/token`);
    expect(m.chamadas[0].cabecalhos.Authorization).toBe(`Basic ${btoa(`${PAR.client_id}:${PAR.client_secret}`)}`);
    expect(m.gravados).toEqual([{ chave: 'cli-k', par: PAR }]);
    const r = await montar({ tokenStatus: 401 });
    expect(await r.volta('POST', CAMINHO_GRAVAR_OPERATIONAL, await cifrarPar(r.chaves?.publica ?? '', PAR), 'cli-k')).toEqual({ erro: 'credencial' });
    expect(r.gravados).toHaveLength(0);
    const t = await montar();
    expect(await t.volta('POST', CAMINHO_GRAVAR_OPERATIONAL, '{"v":1,"k":"x","iv":"y","c":"z"}', 'cli-k')).toEqual({ erro: 'pedido' });
    expect(t.chamadas).toHaveLength(0);
    expect(await t.volta('POST', CAMINHO_GRAVAR_OPERATIONAL, env)).toEqual({ erro: 'pedido' });
    expect(t.gravados).toHaveLength(0);
  });

  it('K4 a operational do segredo PRÓPRIO do pagador vence a do formato B', async () => {
    const m = await montar({ doCofre: PAR });
    await m.volta('GET', '/api/v1/account', undefined, 'cli-k');
    expect(m.chamadas[0].cabecalhos.Authorization).toBe(`Basic ${btoa(`${PAR.client_id}:${PAR.client_secret}`)}`);
    const b = await montar({ doCofre: null });
    await b.volta('GET', '/api/v1/account', undefined, 'cli-k');
    expect(b.chamadas[0].cabecalhos.Authorization).toBe(`Basic ${btoa('formato-b-id:formato-b-segredo')}`);
  });

  it('K5 nem a resposta nem o log levam o par ou o token', async () => {
    const m = await montar();
    const r = await m.volta('POST', CAMINHO_GRAVAR_OPERATIONAL, await cifrarPar(m.chaves?.publica ?? '', PAR), 'cli-k');
    const tudo = JSON.stringify([r, m.logs]);
    for (const proibido of [PAR.client_id, PAR.client_secret, 'tok-sintetico-k', 'Basic ']) expect(tudo).not.toContain(proibido);
    expect(m.logs.some((l) => l.includes('"etapa":"gravar"'))).toBe(true);
  });
});
