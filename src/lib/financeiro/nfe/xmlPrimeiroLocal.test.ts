/**
 * XML-PRIMEIRO-LOCAL (Gabriel 02/12 17:15) + NOTA-PDF-LAYOUT-02 (DANFE View, NF 53.463 Jere/Vera) — sintético (nenhum PDF de cliente).
 *  X1 o PDF com a chave de uma nota cujo XML já temos vira a nota PELO XML (origem 'xml', o PDF guardado para o anexo), sem o leitor do PDF;
 *  X2 não temos (ou a consulta cai, ou o XML é de outra chave) → o leitor do PDF de sempre;
 *  X3 a chave em qualquer forma (grupos, corrida, com rótulo) e só com o DV certo;
 *  V1 o layout DANFE View ("TOTAL DA NOTA" / "TOTAL DOS PRODUTOS", sem o "VALOR") dá o total.
 */
import { describe, expect, it, vi } from 'vitest';
import { chaveDasPaginas, notaDoDanfe, type ItemDoDanfe } from './danfe';
import { lerNota } from './lerNota';
import type { PdfjsMinimo } from './lerNotaPdf';
import { PAGINAS_DANFE_SINTETICO } from './__fixtures__/danfeSintetico';
import { chaveDe, montarNFe, utf8 } from './__fixtures__/notas';

const CHAVE_XML = chaveDe('11222333000181', '55', '12345');
const emGrupos = (c: string) => c.replace(/(\d{4})(?=\d)/g, '$1 ');
/** o pdfjs de mentira: as páginas sintéticas no formato do getTextContent */
const pdfjsDe = (paginas: readonly ItemDoDanfe[][]): PdfjsMinimo => ({
  getDocument: () => ({ promise: Promise.resolve({ numPages: paginas.length, getPage: async (n: number) => ({
    getViewport: () => ({ width: 842, height: 595 }),
    getTextContent: async () => ({ items: paginas[n - 1].map((it) => ({ str: it.str, transform: [it.h, 0, 0, it.h, it.x, it.y], width: it.w, height: it.h })) }),
  }) }) }),
});
const PDF = new TextEncoder().encode('%PDF-1.4 sintetico').buffer;

describe('XML-PRIMEIRO-LOCAL', () => {
  it('X1 o PDF de uma nota que já temos: a nota vem do XML, em silêncio, e o PDF fica para o anexo', async () => {
    const xml = utf8(montarNFe());
    const chaveDoXml = /<chNFe>(\d{44})<\/chNFe>/.exec(montarNFe())?.[1] ?? '';
    const xmlLocal = vi.fn(async (c: string) => (c === chaveDoXml ? xml : null));
    const paginas = [[{ str: 'DANFE', x: 10, y: 500, w: 30, h: 8 }, { str: emGrupos(chaveDoXml), x: 300, y: 540, w: 200, h: 8 }]];
    const r = await lerNota(PDF, { pdfjs: pdfjsDe(paginas), xmlLocal });
    expect(xmlLocal).toHaveBeenCalledWith(chaveDoXml);
    expect(r.ok && r.origem).toBe('xml');
    if (r.ok !== true) return;
    expect(r.nota.chave).toBe(chaveDoXml);
    expect(r.doXmlLocal?.xml).toBe(xml);
    expect(r.doXmlLocal?.pdf).toBe(PDF);
  });
  it('X2 não temos o XML (ou a busca cai, ou é de outra chave): segue o leitor do PDF de sempre', async () => {
    const pdfjs = pdfjsDe(PAGINAS_DANFE_SINTETICO);
    const semNada = await lerNota(PDF, { pdfjs, xmlLocal: async () => null });
    const caiu = await lerNota(PDF, { pdfjs, xmlLocal: async () => { throw new Error('rede'); } });
    const outra = await lerNota(PDF, { pdfjs, xmlLocal: async () => utf8(montarNFe()) });
    for (const r of [semNada, caiu, outra]) {
      expect(r.ok && r.origem).toBe('pdf');
      if (r.ok === true) expect(r.doXmlLocal).toBeUndefined();
    }
    const sem = await lerNota(PDF, { pdfjs });
    expect(sem.ok && sem.origem).toBe('pdf');
  });
  it('X3 a chave do PDF em qualquer forma, só com o DV certo', () => {
    const it = (str: string): ItemDoDanfe => ({ str, x: 0, y: 0, w: 10, h: 8 });
    expect(chaveDasPaginas([[it(emGrupos(CHAVE_XML))]])).toBe(CHAVE_XML);
    expect(chaveDasPaginas([[it(`Chave de acesso: ${CHAVE_XML}`)]])).toBe(CHAVE_XML);
    const grupos = emGrupos(CHAVE_XML).split(' ').map((g, i) => ({ str: g, x: i * 30, y: 100, w: 25, h: 8 }));
    expect(chaveDasPaginas([grupos])).toBe(CHAVE_XML);
    const dvErrado = CHAVE_XML.slice(0, 43) + String((Number(CHAVE_XML[43]) + 1) % 10);
    expect(chaveDasPaginas([[it(dvErrado)]])).toBeNull();
  });
});

describe('NOTA-PDF-LAYOUT-02 — DANFE View', () => {
  it('V1 "TOTAL DA NOTA" e "TOTAL DOS PRODUTOS" sem o "VALOR" (valor na linha de baixo) dão o mesmo total', () => {
    const antes = notaDoDanfe(PAGINAS_DANFE_SINTETICO);
    const view = PAGINAS_DANFE_SINTETICO.map((p) => p.map((it) => (it.str === 'VALOR TOTAL DA NOTA' ? { ...it, str: 'TOTAL DA NOTA' }
      : it.str === 'VALOR TOTAL DOS PRODUTOS' ? { ...it, str: 'TOTAL DOS PRODUTOS' } : it)));
    const depois = notaDoDanfe(view);
    expect(antes.ok && depois.ok).toBe(true);
    if (antes.ok !== true || depois.ok !== true) return;
    expect(depois.nota.totais.notaCent).toBe(antes.nota.totais.notaCent);
    expect(depois.nota.totais.produtosCent).toBe(antes.nota.totais.produtosCent);
  });
});
