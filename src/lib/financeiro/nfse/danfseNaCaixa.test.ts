/**
 * CAIXA-DANFSE-01 (Gabriel 01/12 08:01: "sistema não lê essa NF! Khronos") — na Caixa: o leitor de verdade (`lerDaCaixaCom`, pdfjs falso com as
 * linhas SINTÉTICAS do DANFSe nacional) dá 'nfse' — antes "Não sei · Sem linha digitável nem chave de nota"; a linha é "NFS-e" com o prestador,
 * o valor e o nº; anexar grava NF com nº/emissão/CNPJ (nunca o código de verificação como chave); os prováveis se procuram pela emissão.
 */
import { describe, expect, it } from 'vitest';
import { lerDaCaixaCom } from '@/lib/financeiro/boleto/lerDaCaixa';
import type { PdfjsMinimo } from '@/lib/financeiro/nfe/lerNotaPdf';
import { FRASE_NEM_BOLETO_NEM_NOTA, linhasDasFontes } from '@/lib/financeiro/boleto/caixaPorEmail';
import { documentoDaLinha } from '@/lib/financeiro/boleto/documentoLido';
import { paraGravar } from '@/lib/financeiro/boleto/leituraGravada';
import { lidoDaLinha } from '@/hooks/useSugestoesDeVinculo';
import { DANFSE_SINTETICO } from './danfseSintetico.fixture';

const pdfjsDe = (linhas: string[][]): PdfjsMinimo => ({
  getDocument: () => ({ promise: Promise.resolve({ numPages: 1, getPage: async () => ({
    getViewport: () => ({ width: 595, height: 842 }),
    getTextContent: async () => ({ items: linhas.flatMap((cs, l) => cs.map((str, c) => ({ str, transform: [10, 0, 0, 10, 20 + c * 130, 800 - l * 14], width: 100, height: 10 }))) }),
  }) }) }),
});
const celulas = DANFSE_SINTETICO.map((l) => l.split(' | '));
const ler = (linhas: string[][]) => lerDaCaixaCom(pdfjsDe(linhas))(new TextEncoder().encode('%PDF falso').buffer, 'pdf');

describe('a NFS-e (DANFSe nacional) na Caixa', () => {
  it('o leitor da Caixa reconhece: k "nfse" com nº, prestador e valor (antes: "Sem linha digitável nem chave de nota")', async () => {
    const r = await ler(celulas);
    expect(r.k).toBe('nfse');
    if (r.k !== 'nfse') return;
    expect(r.nfse.numero).toBe('777001');
    expect(r.nfse.valor).toBe(195.83);
    expect(r.nfse.emitente).toEqual({ documento: '11222333000181', nome: 'PRESTADORA EXEMPLO DE SERVICOS LTDA' });
    /* o banco não conhece o tipo: não se guarda (a Caixa lê no navegador) */
    expect(paraGravar(r)).toBeNull();
  });
  it('o PDF que não é DANFSe segue "Sem linha digitável nem chave de nota"', async () => {
    const r = await ler([['RELATORIO QUALQUER'], ['sem nada de nota']]);
    expect(r).toEqual({ k: 'nada', frase: FRASE_NEM_BOLETO_NEM_NOTA });
  });
  it('a linha: tipo NFS-e, "Prestador · NFS-e nº", o valor, sem vencimento; o documento = NF com nº/emissão/CNPJ; os prováveis pela emissão', async () => {
    const r = await ler(celulas);
    if (r.k !== 'nfse') throw new Error('não leu');
    const [l] = linhasDasFontes([{ chave: 'e1', nome: 'danfse_1.pdf', tipoDoArquivo: 'pdf', lido: r }], {}, {}, '2026-12-01', true, new Set());
    expect(l.tipo).toBe('servico');
    expect(l.emitente).toBe('PRESTADORA EXEMPLO DE SERVICOS LTDA · NFS-e 777001');
    expect(l.valor).toBe(195.83);
    expect(l.vencimento).toBeNull();
    expect(l.noSistema.titulo).toContain('tomador: PRODUTOR EXEMPLO');
    expect(l.noSistema.titulo).toContain('contrato 054397 (11/2026)');
    expect(l.acoes).toEqual(['ignorar']);
    const d = documentoDaLinha(l);
    expect(d).toMatchObject({ especie: 'nf', rotulo: 'NFS-e nº 777001', numero: '777001', chave: null, emissao: '2026-11-01', valor: 195.83,
      vencimento: null, emitenteDocumento: '11222333000181' });
    const lido = lidoDaLinha(l, null);
    expect(lido).toMatchObject({ valor: 195.83, vencimento: '2026-11-01', documento: '11222333000181', nome: 'PRESTADORA EXEMPLO DE SERVICOS LTDA', numeroDoc: '777001' });
  });
});
