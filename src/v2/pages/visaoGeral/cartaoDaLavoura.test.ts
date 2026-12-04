/* VG-AREA-FONTE-UNICA-01 — o cartão Lavoura mostra a MESMA área do bloco "Área no mês" (uma fonte só; antes: talhões, 466 × 279) */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { cartaoDaLavoura } from './cartoesDaFaixa';

const V2HOME = readFileSync('src/v2/pages/V2Home.tsx', 'utf8');

const fmt = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 0 });

describe('VG-AREA-FONTE-UNICA-01 — cartão = bloco', () => {
  it('o número do cartão é a área de agricultura do bloco (NJ out/26: 279), com a safra no porquê e o colhido no detalhe', () => {
    const c = cartaoDaLavoura(279.3, '26/27-Lav', '0 sc colhido', fmt, () => {});
    expect(c.valor).toBe(fmt(279.3));
    expect(c.valor).toBe('279');
    expect(c.porque).toBe('área de lavoura do mês · safra 26/27-Lav');
    expect(c.detalhe).toBe('0 sc colhido');
  });
  it('sem área no fechamento do mês: "—" com o porquê (zero é valor real e aparece)', () => {
    expect(cartaoDaLavoura(null, '26/27-Lav', null, fmt, () => {})).toMatchObject({ valor: null, porque: 'sem área de lavoura no fechamento do mês' });
    expect(cartaoDaLavoura(0, null, null, fmt, () => {}).valor).toBe('0');
  });
  it('na tela: o cartão e a linha da "Safra em andamento" leem `areaAgri` (a do bloco "Área no mês"); a soma dos talhões não volta', () => {
    expect(V2HOME).toMatch(/lavoura: cartaoDaLavoura\(areaAgri,/);
    expect(V2HOME).toMatch(/const areaAgri\s+= areaNoModo\(areaAgriculturaRealPorMes\)/);
    expect(V2HOME).toMatch(/data-testid="vg-safra-area"[\s\S]{0,400}areaAgri != null \? `\$\{fmtN\(areaAgri, 0\)\} ha`/);
    expect(V2HOME).not.toMatch(/lavouraDoCartao\.areaPlantada/);
  });
});
