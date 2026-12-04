/**
 * OF-TECNOSPEED-F5 (D2, Gabriel 03/12) — o ENVELOPE da chave operational: o navegador cifra o par {client_id, client_secret} ANTES de sair,
 * com a chave PÚBLICA da Lambda; só a Lambda (que guarda a privada no cofre) abre. A borda e o Supabase só veem bytes cifrados.
 * Cifra híbrida (o par passa de 190 bytes, o teto do RSA-OAEP-2048): AES-256-GCM com chave aleatória para o par + RSA-OAEP-256 para a chave AES.
 * Só WebCrypto: o MESMO arquivo serve ao navegador (cifrar) e à Lambda (abrir).
 */
const b64 = (u: Uint8Array): string => { let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s); };
const deb64 = (s: string): Uint8Array => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const RSA = { name: 'RSA-OAEP', hash: 'SHA-256' };

export interface ParDaChave { client_id: string; client_secret: string }
/** o par só passa com texto imprimível e tamanhos da doc (o mesmo filtro da Lambda) */
export const parValido = (v: unknown): v is ParDaChave => !!v && typeof v === 'object'
  && typeof Reflect.get(v, 'client_id') === 'string' && /^[\x21-\x7e]{1,256}$/.test(String(Reflect.get(v, 'client_id')))
  && typeof Reflect.get(v, 'client_secret') === 'string' && /^[\x21-\x7e]{1,512}$/.test(String(Reflect.get(v, 'client_secret')));

/** no NAVEGADOR: cifra o par com a pública (SPKI em base64) → um texto JSON {v,k,iv,c} */
export async function cifrarPar(publicaSpkiB64: string, par: ParDaChave): Promise<string> {
  const pub = await crypto.subtle.importKey('spki', deb64(publicaSpkiB64), RSA, false, ['encrypt']);
  const aes = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aes, new TextEncoder().encode(JSON.stringify(par))));
  const k = new Uint8Array(await crypto.subtle.encrypt(RSA, pub, new Uint8Array(await crypto.subtle.exportKey('raw', aes))));
  return JSON.stringify({ v: 1, k: b64(k), iv: b64(iv), c: b64(c) });
}

/** na LAMBDA: abre com a privada (PKCS8 em base64); qualquer coisa torta = nulo (nunca lança com pedaço do conteúdo) */
export async function abrirPar(privadaPkcs8B64: string, envelope: string): Promise<ParDaChave | null> {
  try {
    const e: unknown = JSON.parse(envelope);
    if (!e || typeof e !== 'object' || Reflect.get(e, 'v') !== 1) return null;
    const k = Reflect.get(e, 'k'); const iv = Reflect.get(e, 'iv'); const c = Reflect.get(e, 'c');
    if (typeof k !== 'string' || typeof iv !== 'string' || typeof c !== 'string') return null;
    const priv = await crypto.subtle.importKey('pkcs8', deb64(privadaPkcs8B64), RSA, false, ['decrypt']);
    const raw = new Uint8Array(await crypto.subtle.decrypt(RSA, priv, deb64(k)));
    const aes = await crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['decrypt']);
    const par: unknown = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deb64(iv) }, aes, deb64(c))));
    return parValido(par) ? { client_id: par.client_id, client_secret: par.client_secret } : null;
  } catch { return null; }
}

/** o par de chaves de envio (gerado UMA vez pela Lambda e guardado no cofre agro-of-saida/chave-de-envio) */
export async function gerarChavesDeEnvio(): Promise<{ publica: string; privada: string }> {
  const par = await crypto.subtle.generateKey({ ...RSA, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) }, true, ['encrypt', 'decrypt']);
  return { publica: b64(new Uint8Array(await crypto.subtle.exportKey('spki', par.publicKey))), privada: b64(new Uint8Array(await crypto.subtle.exportKey('pkcs8', par.privateKey))) };
}
