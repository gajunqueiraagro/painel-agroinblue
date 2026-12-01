/**
 * LCDPR-F3 · etapa 1 — o GERADOR prova-se pelo LEITOR do Code 3 (gerar → ler → igual, sem aviso) e a VALIDAÇÃO pelos erros que o PVA daria.
 * Dado SINTÉTICO: CPF e CNPJs inventados com dígito certo.
 */
import { describe, it, expect } from 'vitest';
import { lerLcdpr } from './lerLcdpr';
/* ⚠ o CPF do `lcdprSintetico.ts` (11111111191, "exemplo do manual") NÃO passa no dígito verificador: aqui um CPF sintético com DV certo */
const CPF_SINTETICO = '52998224725';
import { gerarLcdpr, validarLcdpr, partesDosTitulares, cpfValido, cnpjValido, ibgeConfere, textoDoLeiaute, type DadosDoLcdpr } from './gerarLcdpr';

const END = { logradouro: 'Estrada Vicinal', numero: 'S/N', complemento: null, bairro: 'Zona Rural', uf: 'MS', codMunIbge: '5000203', cep: '79000-000' };
const DADOS = (): DadosDoLcdpr => ({
  produtor: { cpf: CPF_SINTETICO, nome: 'Produtor Exemplo da Silva', situacaoInicio: 0, situacaoEspecial: 0, dataSituacaoEspecial: null },
  periodo: { inicio: '2026-01-01', fim: '2026-12-31' },
  formaApuracao: 1,
  endereco: { ...END, telefone: '(67) 99999-0000', email: 'produtor@exemplo.com' },
  imoveis: [{ cod: '001', cib: '1234567-8', caepf: null, ie: null, nome: 'Fazenda Um', endereco: END, tipoExploracao: 1, participacao: 100, contrapartes: [] }],
  contas: [{ cod: '001', banco: '1', nomeBanco: 'Banco Exemplo', agencia: '1234', numero: '12345-6' }],
  lancamentos: [
    /* fora de ordem de propósito: o gerador ordena pela data */
    { data: '2026-10-05', codImovel: '001', codConta: '001', numDoc: '7720', tipoDoc: 1, hist: 'Sal mineral | 40 sacos', idPartic: '11.222.333/0001-81', tipoLanc: 2, entradaCent: 0, saidaCent: 4820000 },
    { data: '2026-10-02', codImovel: '001', codConta: '001', numDoc: '4581', tipoDoc: 1, hist: 'Venda de bois gordos\nlote 12', idPartic: '11.222.333/0001-81', tipoLanc: 1, entradaCent: 30335155, saidaCent: 0 },
    { data: '2026-11-08', codImovel: '001', codConta: '000', numDoc: null, tipoDoc: 6, hist: 'Folha de pagamento', idPartic: null, tipoLanc: 2, entradaCent: 0, saidaCent: 3641022 },
  ],
  contador: { nome: 'Contador Exemplo', cpfCnpj: '11.222.333/0001-81', crc: 'MS-012345/O-1', email: 'contador@exemplo.com', fone: '6733330000' },
});

describe('LCDPR-F3 · gerarLcdpr (o inverso do leitor)', () => {
  it('gerar → ler: sem aviso nenhum; cabeçalho, imóvel, conta, Q100 (ordem, saldo, NAT) e Q200 iguais ao que entrou', () => {
    const g = gerarLcdpr(DADOS());
    const l = lerLcdpr(g.texto);
    expect(l.avisos).toEqual([]);
    expect(l.cabecalho).toEqual({ versao: '0013', cpf: CPF_SINTETICO, nome: 'Produtor Exemplo da Silva', dtIni: '2026-01-01', dtFin: '2026-12-31' });
    expect(l.imoveis).toEqual([{ cod: '001', cafir: '12345678', nome: 'Fazenda Um', participacao: 100 }]);
    expect(l.contas).toEqual([{ cod: '001', banco: '001', nomeBanco: 'Banco Exemplo', agencia: '1234', numero: '123456' }]);
    expect(l.q100.map((q) => [q.data, q.entradaCent, q.saidaCent, q.saldoCent, q.tipoDoc, q.tipoLanc])).toEqual([
      ['2026-10-02', 30335155, 0, 30335155, 1, 1], ['2026-10-05', 0, 4820000, 25515155, 1, 2], ['2026-11-08', 0, 3641022, 21874133, 6, 2]]);
    expect(l.q200.map((m) => [m.mes, m.entradaCent, m.saidaCent, m.saldoCent])).toEqual([['2026-10', 30335155, 4820000, 25515155], ['2026-11', 0, 3641022, 21874133]]);
    expect([l.qtdLinhasDeclarada, l.qtdLinhas, g.linhas, g.saldoFinalCent]).toEqual([11, 11, 11, 21874133]);
  });
  it('o leiaute: CRLF, sem "|" no início nem no fim, cada registro com o número de campos do leiaute, texto sem separador nem quebra', () => {
    const { texto } = gerarLcdpr(DADOS());
    const ls = texto.split('\r\n');
    expect(texto.includes('\n') && !/[^\r]\n/.test(texto)).toBe(true);
    expect(ls.every((x) => !x.startsWith('|') && !x.endsWith('|') || x.startsWith('0000'))).toBe(true);
    expect(ls.map((x) => x.slice(0, 4))).toEqual(['0000', '0010', '0030', '0040', '0050', 'Q100', 'Q100', 'Q100', 'Q200', 'Q200', '9999']);
    expect(ls.find((x) => x.includes('Sal mineral'))).toContain('|Sal mineral 40 sacos|');
    expect(ls.find((x) => x.includes('Venda'))).toContain('|Venda de bois gordos lote 12|');
  });
  it('saldo negativo sai com o valor positivo e NAT "N"; 0045 quando há terceiro', () => {
    const d = DADOS();
    d.lancamentos = [{ ...d.lancamentos[0], data: '2026-01-10' }];
    d.imoveis[0] = { ...d.imoveis[0], participacao: 60, tipoExploracao: 5, contrapartes: [{ tipo: 1, documento: '52998224725', nome: 'Condômino Exemplo', percentual: 40 }] };
    const ls = gerarLcdpr(d).texto.split('\r\n');
    expect(ls.find((x) => x.startsWith('Q100'))?.endsWith('|0|4820000|4820000|N')).toBe(true);
    expect(ls).toContain('0045|001|1|52998224725|Condômino Exemplo|4000');
    expect(ls.find((x) => x.startsWith('0040'))?.endsWith('|5|6000')).toBe(true);
  });
});

describe('LCDPR-F3 · D4 — a parte de cada titular', () => {
  it('as partes somam o total (o resto do arredondamento no último)', () => {
    expect(partesDosTitulares(100001, [50, 50])).toEqual([50000, 50001]);
    expect(partesDosTitulares(1000, [33.33, 33.33, 33.34])).toEqual([333, 333, 334]);
    expect(partesDosTitulares(1000, [100])).toEqual([1000]);
  });
});

describe('LCDPR-F3 · validarLcdpr (o que o PVA recusaria)', () => {
  const campos = (d: DadosDoLcdpr) => validarLcdpr(d).map((e) => `${e.registro}:${e.campo}`);
  it('os dados certos não têm erro', () => { expect(validarLcdpr(DADOS())).toEqual([]); });
  it('CPF, CNPJ e IBGE pelo dígito/UF', () => {
    expect([cpfValido(CPF_SINTETICO), cpfValido('11111111111'), cpfValido('11111111191'), cpfValido('52998224724')]).toEqual([true, false, false, false]);
    expect([cnpjValido('11.222.333/0001-81'), cnpjValido('11.222.333/0001-80')]).toEqual([true, false]);
    /* os cantos do dígito: resto 10 no CPF vira 0; resto < 2 no CNPJ vira 0 (números sintéticos gerados para cair nesses casos) */
    expect([cpfValido('70499962206'), cpfValido('70499962216'), cnpjValido('24475771000101'), cnpjValido('24475771000191')]).toEqual([true, false, true, false]);
    expect([ibgeConfere('5000203', 'MS'), ibgeConfere('5000203', 'MT'), ibgeConfere('500020', 'MS')]).toEqual([true, false, false]);
  });
  it('cada falta vira um erro com o registro e o campo', () => {
    const d = DADOS();
    d.produtor.cpf = '11111111111';
    d.endereco = { ...d.endereco, codMunIbge: '5100102' };
    d.imoveis[0] = { ...d.imoveis[0], cib: '123', participacao: 70 };
    d.lancamentos.push({ ...d.lancamentos[0], data: '2027-01-02', codImovel: '009', codConta: '777', entradaCent: 5, saidaCent: 5, hist: ' ', idPartic: '11.222.333/0001-80' });
    d.contador = null;
    expect(campos(d)).toEqual(['0000:CPF', '0030:COD_MUN', '0040:CAD_ITR', '0045:CONTRAPARTE', 'Q100:DATA', 'Q100:COD_IMOVEL', 'Q100:COD_CONTA',
      'Q100:VL_ENTRADA/VL_SAIDA', 'Q100:HIST', 'Q100:ID_PARTIC', '9999:IDENT_NOM']);
  });
  it('participação + terceiros tem de somar 100%', () => {
    const d = DADOS();
    d.imoveis[0] = { ...d.imoveis[0], participacao: 60, tipoExploracao: 5, contrapartes: [{ tipo: 1, documento: '52998224725', nome: 'Condômino', percentual: 30 }] };
    expect(campos(d)).toEqual(['0045:PERC_CONTRAPARTE']);
  });
  it('participação + terceiros somando 100% não é erro', () => {
    const d = DADOS();
    d.imoveis[0] = { ...d.imoveis[0], participacao: 60, tipoExploracao: 5, contrapartes: [{ tipo: 1, documento: '52998224725', nome: 'Condômino', percentual: 40 }] };
    expect(validarLcdpr(d)).toEqual([]);
  });
  it('o texto do leiaute tira o separador e a quebra de linha', () => {
    expect(textoDoLeiaute(' a | b\r\nc  d ')).toBe('a b c d');
  });
});
