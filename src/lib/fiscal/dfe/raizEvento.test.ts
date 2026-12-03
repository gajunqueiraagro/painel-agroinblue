/**
 * CIENCIA-CONSERTO-01 · EXPRESSO DA CIÊNCIA (Gabriel 03/12 11:40) — a raiz ISRG Root YR SÓ no POST do serviço 'evento' do conector agro-dfe-mtls.
 *   R1 a raiz embutida tem a impressão SHA-256 conferida (E5:7B:…:A8:6F) e é a Root YR;
 *   R2 'evento' = as CAs padrão do Node + a Root YR; 'distribuicao' (e sem serviço) = as padrão (undefined: nada muda);
 *   R3 (rede, só com RODAR_REDE=1 — o gate do expresso) o aperto de mão REAL com www.nfe.fazenda.gov.br: com a lista do 'evento' = autorizado;
 *      só com as padrão do Node = recusado (a causa da parada de 02/12).
 */
import { describe, expect, it } from 'vitest';
import { X509Certificate } from 'node:crypto';
import { connect, rootCertificates } from 'node:tls';
import { ROOT_YR_PEM, ROOT_YR_SHA256, caDoServico } from '../../../../infra/dfe-mtls/src/raizesExtras';

describe('a raiz do serviço evento', () => {
  it('R1 a Root YR embutida, pela impressão conferida', () => {
    const c = new X509Certificate(ROOT_YR_PEM);
    expect(c.fingerprint256).toBe(ROOT_YR_SHA256);
    expect(c.subject).toContain('CN=Root YR');
    expect(c.subject).toBe(c.issuer);
  });
  it('R2 só o evento ganha a raiz; os padrão do Node continuam junto', () => {
    const ev = caDoServico('evento') ?? [];
    expect(ev).toContain(ROOT_YR_PEM);
    expect(ev.length).toBe(rootCertificates.length + 1);
    expect(caDoServico('distribuicao')).toBeUndefined();
    expect(caDoServico(undefined)).toBeUndefined();
  });
});

const aperto = (ca: string[] | undefined) => new Promise<{ autorizado: boolean; erro: string | null }>((resolve) => {
  const s = connect({ host: 'www.nfe.fazenda.gov.br', port: 443, servername: 'www.nfe.fazenda.gov.br', ca, rejectUnauthorized: false, timeout: 20_000 }, () => {
    resolve({ autorizado: s.authorized, erro: s.authorizationError ? String(s.authorizationError) : null }); s.end();
  });
  s.on('error', (e) => resolve({ autorizado: false, erro: String(e) }));
  s.on('timeout', () => { s.destroy(); resolve({ autorizado: false, erro: 'tempo' }); });
});
describe.skipIf(process.env.RODAR_REDE !== '1')('R3 o aperto de mão real com a Recepção de Evento (rede)', () => {
  it('com a lista do evento = autorizado; só com as padrão do Node = recusado', async () => {
    expect((await aperto(caDoServico('evento'))).autorizado).toBe(true);
    const padrao = await aperto(undefined);
    expect(padrao.autorizado).toBe(false);
  }, 60_000);
});
