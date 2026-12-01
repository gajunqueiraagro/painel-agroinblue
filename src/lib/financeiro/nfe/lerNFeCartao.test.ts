/** NF-CARTAO-SUGERE-01 (D2) — o grupo `card` do pagamento é GUARDADO na NotaLida; a proposta leva as bandeiras e o destinatário. FICTÍCIO. */
import { describe, expect, it } from 'vitest';
import { lerNFe } from './lerNFe';
import { DESTINATARIO_CPF, montarNFe } from './__fixtures__/notas';

const bytes = (s: string) => new TextEncoder().encode(s).buffer;
const noCartao = (xml: string) => xml.replace(/<tPag>15<\/tPag>/, '<tPag>03</tPag>')
  .replace(/<\/detPag>/, '<card><tpIntegra>1</tpIntegra><CNPJ>00.000.000/0001-91</CNPJ><tBand>01</tBand><cAut>123456</cAut></card></detPag>');

describe('o pagamento no cartão da NF-e', () => {
  it('o grupo card: bandeira (tBand cru), CNPJ da credenciadora (só dígitos) e o código de autorização', () => {
    const r = lerNFe(bytes(noCartao(montarNFe())));
    if (r.ok === false) throw new Error('não leu');
    expect(r.nota.pagamentos).toEqual([{ tPag: '03', valorCent: expect.any(Number), card: { tBand: '01', credenciadora: '00000000000191', autorizacao: '123456' } }]);
  });
  it('sem o grupo card: nada inventado (a chave nem aparece)', () => {
    const r = lerNFe(bytes(montarNFe()));
    if (r.ok === false) throw new Error('não leu');
    expect(r.nota.pagamentos[0]).not.toHaveProperty('card');
    expect(r.nota.destinatario.documento).toBe(DESTINATARIO_CPF);
  });
});
