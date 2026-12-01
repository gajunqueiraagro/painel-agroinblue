/**
 * CAIXA-DANFSE-01 (Gabriel 01/12, Khronos 404509) — o DANFSe do padrão nacional. Linhas SINTÉTICAS no layout do Emissor Nacional, como o
 * `montarLinhas` as dá (células separadas por " | "; a coluna vazia some): o PDF do cliente não sai da pasta dele.
 */
import { describe, expect, it } from 'vitest';
import { FRASE_NFSE_INCOMPLETA, lerDanfse, valorDaNfse } from './lerDanfse';
import { DANFSE_SINTETICO } from './danfseSintetico.fixture';


describe('lerDanfse — o DANFSe do padrão nacional', () => {
  it('lê nº, emissão, emitente (CNPJ + razão), tomador (o produtor), descrição, valor com PONTO decimal e o contrato do mês', () => {
    const r = lerDanfse([DANFSE_SINTETICO]);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.nfse).toEqual({
      numero: '777001', codigoVerificacao: '1234567890123456789012345678901234567890', emissao: '2026-11-01', municipio: 'CIDADE EXEMPLO - SC',
      emitente: { documento: '11222333000181', nome: 'PRESTADORA EXEMPLO DE SERVICOS LTDA' },
      tomador: { documento: '00000000191', nome: 'PRODUTOR EXEMPLO' },
      descricao: 'SERVICO DE MANUTENCAO DE EQUIPAMENTO', valor: 195.83, contrato: '054397', referencia: '2026-11',
    });
  });
  it('o valor é o do bloco VALOR TOTAL (não a base do ISSQN) e o LÍQUIDO quando impresso', () => {
    const base = DANFSE_SINTETICO.map((l) => (l === '195.83 | 0 | 0 | 0' ? '200.00 | 0 | 0 | 0' : l));
    expect(lerDanfse([base]).ok && (lerDanfse([base]) as { nfse: { valor: number } }).nfse.valor).toBe(200);
    const comLiquido = [...base, 'Valor Líquido da NFS-e', '190.00'];
    const r = lerDanfse([comLiquido]);
    expect(r.ok && r.nfse.valor).toBe(190);
  });
  it('sem nº ou sem valor: "incompleta" com a frase (nunca inventa); outro PDF: "não é"', () => {
    const semValor = DANFSE_SINTETICO.filter((l) => !/^195\.83/.test(l));
    expect(lerDanfse([semValor])).toEqual({ ok: false, motivo: 'incompleta', frase: FRASE_NFSE_INCOMPLETA });
    expect(lerDanfse([['DANFE - Documento Auxiliar da Nota Fiscal Eletrônica', 'CHAVE DE ACESSO']]).ok).toBe(false);
    expect((lerDanfse([['RECIBO DO PAGADOR']]) as { motivo: string }).motivo).toBe('nao_e');
  });
  it('valorDaNfse: ponto decimal (Emissor Nacional), vírgula (BR), milhar', () => {
    expect(valorDaNfse('195.83')).toBe(195.83);
    expect(valorDaNfse('1234.5')).toBe(1234.5);
    expect(valorDaNfse('1.234,56')).toBe(1234.56);
    expect(valorDaNfse('1234,56')).toBe(1234.56);
    expect(valorDaNfse('R$ 12.345,00')).toBe(12345);
    expect(valorDaNfse('0')).toBe(0);
    expect(valorDaNfse('-')).toBeNull();
  });
});
