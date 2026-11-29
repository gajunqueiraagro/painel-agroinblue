/**
 * LIVRO-CAIXA-ONDA2 · I1/I2 — o leitor do LCDPR de outro sistema e o casamento com o nosso livro. Arquivo e lançamentos SINTÉTICOS
 * (CPF/CNPJ de exemplo do manual da Receita e números inventados).
 */
import { describe, expect, it } from 'vitest';
import { centavosDoLcdpr, dataDoLcdpr, lerLcdpr, lerLcdprDosBytes } from './lerLcdpr';
import { casarLcdpr, docNormalizado, type LinhaDoSistema } from './casarLcdpr';

const L = (...l: string[]) => l.join('\r\n');
const ARQ = L(
  '0000|LCDPR|0013|11111111191|PRODUTOR EXEMPLO|0|0||01012026|31122026',
  '0010|1',
  '0040|001|BR|BRL|12345678|||FAZENDA UM|ESTRADA|||ZONA RURAL|MS|5000203|79000000|1|10000',
  '0050|001|BR|001|BANCO EXEMPLO|1234|0000000123456',
  'Q100|02102026|001|001|4581|1|VENDA DE BOIS GORDOS|12345678000190|1|30335155|0|30335155|P',
  'Q100|05102026|001|001|7720|1|SAL MINERAL|98765432000110|2|0|4820000|25515155|P',
  'Q100|08102026|001|000||5|FOLHA DE PAGAMENTO OUTUBRO|11111111191|2|0|3641022|21874133|P',
  'Q100|14102026|001|001|1093|1|DIESEL POSTO|11222333000144|2|0|1288040|20586093|P',
  'Q200|102026|30335155|9749062|20586093|P',
  '9999||||||10',
);

describe('I1 — leitor do LCDPR', () => {
  it('lê o leiaute 1.3: produtor, imóvel, conta, Q100 em centavos e datas ISO; tudo confere, sem aviso', () => {
    const l = lerLcdpr(ARQ);
    expect(l.cabecalho).toMatchObject({ versao: '0013', cpf: '11111111191', dtIni: '2026-01-01', dtFin: '2026-12-31' });
    expect(l.imoveis).toEqual([{ cod: '001', cafir: '12345678', nome: 'FAZENDA UM', participacao: 100 }]);
    expect(l.contas[0]).toMatchObject({ cod: '001', agencia: '1234', numero: '0000000123456' });
    expect(l.q100).toHaveLength(4);
    expect(l.q100[0]).toMatchObject({ data: '2026-10-02', entradaCent: 30335155, saidaCent: 0, tipoDoc: 1, tipoLanc: 1, idPartic: '12345678000190' });
    expect(l.q100[2]).toMatchObject({ codConta: '000', tipoDoc: 5, saidaCent: 3641022 });
    expect(l.q200[0]).toMatchObject({ mes: '2026-10', entradaCent: 30335155, saidaCent: 9749062 });
    expect(l.avisos).toEqual([]);
  });

  it('linha fora do formato nunca some: vai para os avisos com o número da linha', () => {
    const l = lerLcdpr(L('0000|LCDPR|0013|11111111191|P|0|0||01012026|31122026', 'Q100|31022026|001|001|1|1|X|1|1|100|0|100|P', 'Q100|01032026|001', 'XYZ|1'));
    expect(l.q100).toHaveLength(0);
    expect(l.avisos.map(a => a.linha)).toEqual([2, 3, 4]);
    expect(l.avisos[0].texto).toContain('data inválida');
    expect(l.avisos[1].texto).toContain('3 campos');
  });

  it('Q100 com entrada E saída, ou sem nenhuma das duas: entra e avisa', () => {
    const l = lerLcdpr(L('0000|LCDPR|0013|1|P|0|0||01012026|31122026',
      'Q100|05102026|001|000||6|X|1|2|100|100|0|P', 'Q100|06102026|001|000||6|Y|1|2|0|0|0|P'));
    expect(l.q100).toHaveLength(2);
    const t = l.avisos.map(a => [a.linha, a.texto]);
    expect(t).toContainEqual([2, 'Q100 com entrada E saída']);
    expect(t).toContainEqual([3, 'Q100 sem entrada nem saída']);
  });

  it('confere o saldo, o Q200 e o total de linhas (só avisa)', () => {
    const errado = ARQ.replace('25515155|P', '25515154|P').replace('Q200|102026|30335155|9749062', 'Q200|102026|30335155|9749063').replace('9999||||||10', '9999||||||11');
    const t = lerLcdpr(errado).avisos.map(a => a.texto).join(' / ');
    expect(t).toContain('saldo do Q100 não confere em 1 linhas');
    expect(t).toContain('Q200 de 2026-10');
    expect(t).toContain('9999 declara 11 linhas; o arquivo tem 10');
  });

  it('valor: só dígitos com 2 casas implícitas; vírgula é fora do leiaute (converte e avisa); data 31/02 é erro', () => {
    expect(centavosDoLcdpr('125542')).toEqual({ cent: 125542, foraDoLeiaute: false });
    expect(centavosDoLcdpr('1.255,42')).toEqual({ cent: 125542, foraDoLeiaute: true });
    expect(centavosDoLcdpr('12a')).toBeNull();
    expect(dataDoLcdpr('29022028')).toBe('2028-02-29');
    expect(dataDoLcdpr('29022026')).toBeNull();
    const l = lerLcdpr(ARQ.replace('|4820000|', '|48.200,00|'));
    expect(l.q100[1].saidaCent).toBe(4820000);
    expect(l.avisos.some(a => a.texto.includes('fora do leiaute'))).toBe(true);
  });

  it('espaço depois do "|" e "|" sobrando no fim são aceitos; arquivo em ISO-8859-1 lê o acento', () => {
    const l = lerLcdpr('0000|LCDPR|0013|11111111191|P|0|0||01012026|31122026|\r\nQ100| 02102026|001|000||6|X|1|1| 100|0|100|P|');
    expect(l.q100[0]).toMatchObject({ data: '2026-10-02', entradaCent: 100 });
    const latin1 = new Uint8Array([...'0000|LCDPR|0013|1|JOS'].map(c => c.charCodeAt(0)).concat([0xc9], [...'|0|0||01012026|31122026'].map(c => c.charCodeAt(0))));
    expect(lerLcdprDosBytes(latin1.buffer).cabecalho?.nome).toBe('JOSÉ');
  });
});

const s = (id: string, data: string, valorCent: number, sentido: 'entrada' | 'saida', o: Partial<LinhaDoSistema> = {}): LinhaDoSistema =>
  ({ id, data, valorCent, sentido, contaNumero: '123456', numDoc: null, participante: null, descricao: '', fornecedor: null, ...o });

describe('I2 — casar com o nosso livro', () => {
  const l = lerLcdpr(ARQ);

  it('forte, provável com divergência dita, coincidência que não casa sozinha, e o que sobra de cada lado', () => {
    const r = casarLcdpr(l.q100, l.contas, [
      s('venda', '2026-10-02', 30335155, 'entrada', { numDoc: 'NF 004581', participante: '12.345.678/0001-90' }), // forte
      s('sal', '2026-10-06', 4820000, 'saida', { participante: '98.765.432/0001-10' }), // provável: data e documento divergem
      s('folha', '2026-10-09', 3641022, 'saida', { contaNumero: null, descricao: 'salarios' }), // só valor e data perto → coincidência
      s('diesel-1c', '2026-10-14', 1288041, 'saida', { numDoc: '1093' }), // 1 centavo a mais: NÃO casa
      s('extra', '2026-10-20', 50000, 'saida'),
    ]);
    expect(r.bate.map(p => [p.arquivo.linha, p.sistema.id, p.passada])).toEqual([[5, 'venda', 'forte']]);
    expect(r.divergente.map(p => [p.sistema.id, p.passada, p.divergencias])).toEqual([['sal', 'provavel', ['data', 'documento']]]);
    expect(r.coincidencia.map(c => c.sistema.id)).toEqual(['folha']);
    expect(r.soNoArquivo.map(q => q.linha)).toEqual([8]);
    expect(r.soNoSistema.map(x => x.id)).toEqual(['diesel-1c', 'extra']);
    expect(r.porMes).toEqual([{ mes: '2026-10', arquivoEntrada: 30335155, arquivoSaida: 9749062, sistemaEntrada: 30335155, sistemaSaida: 9799063 }]);
  });

  it('iguais no mesmo dia: casa um a um e o que sobra fica à mostra (nunca "bate" dobrado)', () => {
    const dois = lerLcdpr(L('0000|LCDPR|0013|1|P|0|0||01012026|31122026', '0050|001|BR|001|B|1|123456',
      'Q100|05102026|001|001||6|TARIFA|1|2|0|1000|1000|N', 'Q100|05102026|001|001||6|TARIFA|1|2|0|1000|2000|N'));
    const r = casarLcdpr(dois.q100, dois.contas, [s('t1', '2026-10-05', 1000, 'saida', { participante: '1' })]);
    expect(r.bate).toHaveLength(1);
    expect(r.soNoArquivo).toHaveLength(1);
  });

  it('entrada não casa com saída do mesmo valor; espécie (000) casa com "sem conta"', () => {
    const r = casarLcdpr(l.q100, l.contas, [
      s('inv', '2026-10-02', 30335155, 'saida', { numDoc: '4581' }),
      s('folha', '2026-10-08', 3641022, 'saida', { contaNumero: null, participante: '111.111.111-91' }),
    ]);
    expect(r.bate.map(p => p.sistema.id)).toEqual(['folha']);
    expect(r.soNoSistema.map(x => x.id)).toEqual(['inv']);
  });

  it('"999" (em trânsito) também casa com "sem conta"; documento VAZIO nos dois lados não é "mesmo documento"', () => {
    const t = lerLcdpr(L('0000|LCDPR|0013|1|P|0|0||01012026|31122026', '0050|001|BR|001|B|1|123456',
      'Q100|05102026|001|999||6|TRANSFERENCIA|1|2|0|2500|2500|N',
      'Q100|07102026|001|001||6|ZZZ|77|2|0|3300|5800|N'));
    const r = casarLcdpr(t.q100, t.contas, [
      s('transito', '2026-10-05', 2500, 'saida', { contaNumero: null, participante: '1' }),
      s('sem-doc', '2026-10-07', 3300, 'saida', { participante: '88', descricao: 'outra coisa' }),
    ]);
    expect(r.bate.map(p => p.sistema.id)).toEqual(['transito']);
    expect(r.divergente).toEqual([]);
    expect(r.coincidencia.map(c => c.sistema.id)).toEqual(['sem-doc']);
  });

  it('nº do documento comparável', () => {
    expect(docNormalizado('NF 004581')).toBe('4581');
    expect(docNormalizado('Recibo')).toBe('recibo');
  });
});
