/**
 * NPR-OCR — a leitura do texto da NPR que o OCR devolve (dados INVENTADOS). O OCR real (tesseract) não roda aqui:
 * a imagem entra pelo `lerNprDaImagemCom` com um reconhecedor falso.
 */
import { describe, it, expect } from 'vitest';
import { lerNprDaImagemCom, lerNprDoTexto } from './nprOcr';

describe('lerNprDoTexto', () => {
  it('texto limpo: número, valor e vencimento', () => {
    const r = lerNprDoTexto('NOTA PROMISSÓRIA RURAL\nNº 9362/A\nVALOR: R$ 173.312,74\nVencimento 27/11/2026\nEmitente: FRIGORIFICO EXEMPLO LTDA');
    expect(r).toEqual({ numero: '9362/A', valor: 173312.74, vencimento: '2026-11-27', confira: [] });
  });

  it('OCR com ruído: espaço quebrado e "O" no lugar de "0"', () => {
    const r = lerNprDoTexto('N O T A  PROMISS0RIA\nNPR 4518/B\nVALOR:R$173 . 312 ,74\nvencimento: 1O.12.2O26');
    expect(r?.numero).toBe('4518/B');
    expect(r?.valor).toBe(173312.74);
    expect(r?.vencimento).toBe('2026-12-10');
  });

  it('sem vencimento: o campo fica nulo e vai para o confira', () => {
    const r = lerNprDoTexto('N° 1200/C\nValor R$ 98.765,43\npagável em praça desta cidade');
    expect(r?.vencimento).toBeNull();
    expect(r?.confira).toContain('vencimento não encontrado');
    expect(r?.valor).toBe(98765.43);
  });

  it('dois valores: vale o do "valor" (o de cima), e o confira avisa', () => {
    const r = lerNprDoTexto('Nº 777/A\nValor da nota: R$ 50.000,00\nValor do Funrural: R$ 750,00\nR$ 90.000,00\nVencimento 05/01/2027');
    expect(r?.valor).toBe(50000);
    expect(r?.confira).toContain('mais de um valor na nota');
  });

  it('sem rótulo: o maior, com "valor sem rótulo"', () => {
    const r = lerNprDoTexto('Nº 31/A\n1.250,00\n12.500,00\nVencimento 02/02/2027');
    expect(r?.valor).toBe(12500);
    expect(r?.confira).toContain('valor sem rótulo');
  });

  it('nada achado = null', () => {
    expect(lerNprDoTexto('foto borrada sem nada legível')).toBeNull();
    expect(lerNprDoTexto('')).toBeNull();
  });

  it('número com "-" ou "/" mantém o separador lido; só o número também vale', () => {
    expect(lerNprDoTexto('N° 9362-A\nVencimento 27/11/2026')?.numero).toBe('9362-A');
    expect(lerNprDoTexto('Nº 9362/a\nVencimento 27/11/2026')?.numero).toBe('9362/A');
    expect(lerNprDoTexto('NPR Nº 9362 valor R$ 10,00')?.numero).toBe('9362');
  });

  it('valor sem ponto de milhar e vencimento de ano curto', () => {
    const r = lerNprDoTexto('Nº 55/A\nR$ 173312,74\nVencto. em 27-11-26');
    expect(r?.valor).toBe(173312.74);
    expect(r?.vencimento).toBe('2026-11-27');
  });

  it('data impossível não vira data: "vencimento ilegível"', () => {
    const r = lerNprDoTexto('Nº 9/A\nValor R$ 1.000,00\nVencimento 31/02/2027');
    expect(r?.vencimento).toBeNull();
    expect(r?.confira).toEqual(['vencimento ilegível']);
  });
});

describe('lerNprDaImagemCom', () => {
  it('passa a imagem ao reconhecedor e lê o texto dele', async () => {
    const recebidos: Blob[] = [];
    const ler = lerNprDaImagemCom(async b => { recebidos.push(b); return 'Nº 8800/A\nVALOR R$ 2.345,67\nVencimento 15/03/2027'; });
    const foto = new Blob(['x'], { type: 'image/jpeg' });
    expect(await ler(foto)).toEqual({ numero: '8800/A', valor: 2345.67, vencimento: '2027-03-15', confira: [] });
    expect(recebidos).toEqual([foto]);
  });
});
