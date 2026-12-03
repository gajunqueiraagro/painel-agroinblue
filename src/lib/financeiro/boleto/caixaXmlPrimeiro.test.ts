/**
 * XML-PRIMEIRO na CAIXA (Chat 02/12 19:32 item 2) — sintético (nenhum PDF de cliente). O leitor PURO da Caixa com a busca do XML injetada:
 *  C1 a DANFE com chave de uma nota que já temos → a nota PELO XML (emitente, valor e vencimento cheios), mesmo num layout que o leitor do PDF não lê;
 *  C2 sem a busca (a Lambda), sem o XML, busca que cai ou XML de OUTRA chave → o resumo só da chave de sempre (nunca pior);
 *  C3 o leitor do cliente (`lerDaCaixaDoCliente`) é o leitor puro com a busca do cliente (a tela não passa nada).
 */
import { describe, expect, it, vi } from 'vitest';
import { lerDaCaixaCom } from './lerDaCaixa';
import type { PdfjsMinimo } from '@/lib/financeiro/nfe/lerNotaPdf';
import { chaveDasPaginas, type ItemDoDanfe } from '@/lib/financeiro/nfe/danfe';
import { PAGINAS_DANFE_SINTETICO } from '@/lib/financeiro/nfe/__fixtures__/danfeSintetico';
import { montarNFe, utf8 } from '@/lib/financeiro/nfe/__fixtures__/notas';

const pdfjsDe = (paginas: readonly ItemDoDanfe[][]): PdfjsMinimo => ({
  getDocument: () => ({ promise: Promise.resolve({ numPages: paginas.length, getPage: async (n: number) => ({
    getViewport: () => ({ width: 842, height: 595 }),
    getTextContent: async () => ({ items: paginas[n - 1].map((it) => ({ str: it.str, transform: [it.h, 0, 0, it.h, it.x, it.y], width: it.w, height: it.h })) }),
  }) }) }),
});
const PDF = new TextEncoder().encode('%PDF-1.4 sintetico').buffer;
const XML_TXT = montarNFe();
const CHAVE = /<chNFe>(\d{44})<\/chNFe>/.exec(XML_TXT)?.[1] ?? '';
const emGrupos = (c: string) => c.replace(/(\d{4})(?=\d)/g, '$1 ');
/** um layout que nenhum leitor conhece: só a palavra e a chave em grupos */
const PAGINAS = [[{ str: 'DOCUMENTO AUXILIAR', x: 10, y: 500, w: 80, h: 8 }, { str: emGrupos(CHAVE), x: 300, y: 540, w: 200, h: 8 }]];

describe('XML-PRIMEIRO na CAIXA', () => {
  it('C1 a DANFE com chave de nota que já temos: a nota pelo XML', async () => {
    const xmlLocal = vi.fn(async (c: string) => (c === CHAVE ? utf8(XML_TXT) : null));
    const r = await lerDaCaixaCom(pdfjsDe(PAGINAS), xmlLocal)(PDF, 'pdf', undefined, 'danfe.pdf');
    expect(xmlLocal).toHaveBeenCalledWith(CHAVE);
    expect(r.k).toBe('nota');
    if (r.k !== 'nota') return;
    expect(r.nota.chave).toBe(CHAVE);
    expect(r.nota.emitente).not.toBeNull();
    expect(r.nota.valor).not.toBeNull();
  });
  it('C1b o PDF escaneado (sem texto) com a chave no NOME do arquivo: a nota pelo XML', async () => {
    const xmlLocal = vi.fn(async (c: string) => (c === CHAVE ? utf8(XML_TXT) : null));
    const r = await lerDaCaixaCom(pdfjsDe([[]]), xmlLocal)(PDF, 'pdf', undefined, `${CHAVE}-danfe.pdf`);
    expect(r.k).toBe('nota');
    if (r.k !== 'nota') return;
    expect(r.nota.chave).toBe(CHAVE);
    expect(r.nota.emitente).not.toBeNull();
    const sem = await lerDaCaixaCom(pdfjsDe([[]]))(PDF, 'pdf', undefined, `${CHAVE}-danfe.pdf`);
    expect(sem.k === 'nota' && sem.nota.emitente).toBeNull();
  });
  it('C1c o PDF com texto e SEM a chave impressa, a chave só no nome do arquivo: a nota pelo XML', async () => {
    const xmlLocal = vi.fn(async (c: string) => (c === CHAVE ? utf8(XML_TXT) : null));
    const r = await lerDaCaixaCom(pdfjsDe([[PAGINAS[0][0]]]), xmlLocal)(PDF, 'pdf', undefined, `${CHAVE}.pdf`);
    expect(r.k === 'nota' && r.nota.emitente).toBe('AGROPECUARIA EXEMPLO LTDA');
  });
  it('C1d o DANFE que o leitor do PDF LÊ: com o XML guardado, manda o XML (a mesma porta das telas)', async () => {
    const chavePdf = chaveDasPaginas(PAGINAS_DANFE_SINTETICO) ?? '';
    const xml = utf8(XML_TXT.split(CHAVE).join(chavePdf));
    const pdfjs = pdfjsDe(PAGINAS_DANFE_SINTETICO);
    const peloPdf = await lerDaCaixaCom(pdfjs)(PDF, 'pdf');
    const peloXml = await lerDaCaixaCom(pdfjs, async (c) => (c === chavePdf ? xml : null))(PDF, 'pdf');
    expect(peloPdf.k === 'nota' && peloPdf.nota.emitente).not.toBe('AGROPECUARIA EXEMPLO LTDA');
    expect(peloXml.k === 'nota' && peloXml.nota.emitente).toBe('AGROPECUARIA EXEMPLO LTDA');
  });
  it('C2 sem a busca, sem o XML, busca que cai ou XML de outra chave: o resumo só da chave', async () => {
    const outraChave = utf8(montarNFe().split(CHAVE).join(CHAVE.slice(0, 30) + '9'.repeat(14)));
    const casos = [undefined, async () => null, async () => { throw new Error('rede'); }, async () => outraChave];
    for (const xmlLocal of casos) {
      const r = await lerDaCaixaCom(pdfjsDe(PAGINAS), xmlLocal)(PDF, 'pdf', undefined, 'danfe.pdf');
      expect(r.k).toBe('nota');
      if (r.k !== 'nota') continue;
      expect(r.nota.chave).toBe(CHAVE);
      expect(r.nota.emitente).toBeNull();
      expect(r.nota.valor).toBeNull();
    }
  });
});
