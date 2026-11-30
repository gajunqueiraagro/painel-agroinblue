/**
 * OCR-BOLETO-IMAGEM-01 — o boleto PDF-imagem pelo OCR da NPR. Dados INVENTADOS (linha com DV certo das fixtures da casa, CNPJ/CPF de
 * teste); o texto imita o que o tesseract devolve de um boleto escaneado (rótulo numa linha, o valor na de baixo, CNPJ com 15 dígitos).
 */
import { describe, expect, it, vi } from 'vitest';
import { DPI_DO_OCR, FRASE_OCR_FALHOU, FRASE_OCR_SEM_LINHA, PAGINAS_DO_OCR, lerBoletoDaImagemCom, lerBoletoDoTextoOcr } from './boletoDaImagem';
import { normalizarBoleto } from '@/lib/financeiro/linhaDigitavel';

const LINHA = '34191.09008 04881.820049 19646.100008 8 16110000300650';
const esperado = normalizarBoleto(LINHA);

const OCR = `B - ${LINHA}
Local de Pagamento Vencimento
Pagável em qualquer banco até o vencimento.
Beneficiário Agência;/Código Beneficiário
COMERCIAL EXEMPLO | CPF/CNPJ): 011.222.333/0001-81 0001/12345-6
RUA DE TESTE 100 - CENTRO
Data do Doc. Nº do documento Espécie doc. Aceite
Pagador: FULANO DE TESTE | CNPJ/CPF: 529.982.247-25
Beneficiário final: Não informado .
Recibo do Pagador
(P banco | 341-7 | ${LINHA}
Beneficiário Agência/Código Beneficiário
COMERCIAL EXEMPLO | CPF/CNPJ: 011.222.333/0001-81 0001/12345-6
Pagador: FULANO DE TESTE | CNPJ/CPF: 529.982.247-25
Ficha de Compensação`;

describe('lerBoletoDoTextoOcr', () => {
  it('a linha com DV dá valor e vencimento; o beneficiário pelo CNPJ de 15 dígitos, com nome e SEMPRE confira; o pagador pelo CPF', () => {
    if (!esperado.ok) throw new Error('fixture sem DV');
    const r = lerBoletoDoTextoOcr([OCR]);
    if (r.k !== 'boletos') throw new Error(`esperava boletos, veio ${r.k}`);
    expect(r.boletos).toHaveLength(1);
    expect(r.boletos[0].codigo_barras).toBe(esperado.codigo_barras);
    expect(r.boletos[0].valor).toBe(esperado.valor);
    expect(r.boletos[0].vencimento).toBe(esperado.vencimento);
    expect(r.beneficiario).toEqual({ documento: '11222333000181', nome: 'COMERCIAL EXEMPLO', confira: true });
    expect(r.pagador).toEqual({ documento: '52998224725', nome: 'FULANO DE TESTE', confira: false });
    expect(r.paginaDeCada).toEqual([1]);
    expect(r.totalDePaginas).toBe(1);
  });

  it('linha com DV errado (o OCR trocou um dígito) = nada, com a frase; nunca inventa', () => {
    const errado = OCR.split(LINHA).join('34191.09008 04881.820049 19646.100008 8 16110000300651');
    expect(lerBoletoDoTextoOcr([errado])).toEqual({ k: 'nada', frase: FRASE_OCR_SEM_LINHA });
  });

  it('o mesmo documento nos dois rótulos é de nenhum; dois documentos no beneficiário = ambíguo (null)', () => {
    const mesmo = OCR.replace(/529\.982\.247-25/g, '011.222.333/0001-81');
    const r = lerBoletoDoTextoOcr([mesmo]);
    if (r.k !== 'boletos') throw new Error(r.k);
    expect(r.beneficiario.documento).toBeNull();
    expect(r.pagador.documento).toBeNull();
    const dois = OCR.replace('COMERCIAL EXEMPLO | CPF/CNPJ: 011.222.333/0001-81', 'COMERCIAL EXEMPLO | CPF/CNPJ: 11.444.777/0001-61');
    const r2 = lerBoletoDoTextoOcr([dois]);
    if (r2.k !== 'boletos') throw new Error(r2.k);
    expect(r2.beneficiario.documento).toBeNull();
    expect(r2.beneficiario.confira).toBe(true);
  });

  it('"Beneficiário final" não é o beneficiário', () => {
    const so = `${LINHA}\nBeneficiário final: OUTRO NOME | CNPJ 11.444.777/0001-61`;
    const r = lerBoletoDoTextoOcr([so]);
    if (r.k !== 'boletos') throw new Error(r.k);
    expect(r.beneficiario).toEqual({ documento: null, nome: null, confira: true });
  });
});

describe('lerBoletoDaImagemCom', () => {
  it('desenha as páginas, faz o OCR de no máximo 3 e lê; a página de cada boleto', async () => {
    const reconhecer = vi.fn(async (b: Blob) => (b.size === 2 ? OCR : 'página sem boleto'));
    const paginas = vi.fn(async (_b: ArrayBuffer, _dpi: number) => [new Blob(['a']), new Blob(['bb']), new Blob(['c']), new Blob(['dddd'])]);
    const r = await lerBoletoDaImagemCom({ paginas, reconhecer })(new ArrayBuffer(8));
    expect(reconhecer).toHaveBeenCalledTimes(PAGINAS_DO_OCR);
    if (r.k !== 'boletos') throw new Error(r.k);
    expect(r.paginaDeCada).toEqual([2]);
    expect(r.totalDePaginas).toBe(3);
    expect(paginas).toHaveBeenCalledTimes(1);
    expect(paginas.mock.calls[0][1]).toBe(DPI_DO_OCR[0]);
  });

  it('sem linha com DV na 1ª resolução, tenta a 2ª (100 → 200 dpi); nenhuma = a frase', async () => {
    const paginas = vi.fn(async (_b: ArrayBuffer, dpi: number) => [new Blob([dpi === 200 ? 'xx' : 'x'])]);
    const reconhecer = vi.fn(async (b: Blob) => (b.size === 2 ? OCR : 'borrado'));
    const r = await lerBoletoDaImagemCom({ paginas, reconhecer })(new ArrayBuffer(8));
    expect(paginas.mock.calls.map((c) => c[1])).toEqual([100, 200]);
    expect(r.k).toBe('boletos');
    const nada = await lerBoletoDaImagemCom({ paginas, reconhecer: async () => 'borrado' })(new ArrayBuffer(8));
    expect(nada).toEqual({ k: 'nada', frase: FRASE_OCR_SEM_LINHA });
  });

  it('falhou o desenho ou o OCR = a frase, nunca um erro cru', async () => {
    const quieto = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const r = await lerBoletoDaImagemCom({ paginas: async () => { throw new Error('sem canvas'); }, reconhecer: async () => '' })(new ArrayBuffer(1));
    expect(r).toEqual({ k: 'nada', frase: FRASE_OCR_FALHOU });
    quieto.mockRestore();
  });
});
