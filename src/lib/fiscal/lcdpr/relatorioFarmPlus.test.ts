/**
 * LIVRO-CAIXA-ONDA2 · I1b/I2b — o leitor do relatório do Farm Plus (XML .prnx) e o casamento dele com o nosso livro, com um
 * XML SINTÉTICO montado aqui (nomes e números inventados; nenhum dado de cliente).
 */
import { describe, expect, it } from 'vitest';
import { centavosDoDecimal, lerRelatorioFarmPlus, totaisPorFazenda } from './lerRelatorioFarmPlus';
import { casarRelatorioFarmPlus, nomeParecido, type LinhaDoSistemaComFazenda } from './casarRelatorio';

let idx = 0;
const lab = (x: number, y: number, w: number, texto: string, tipo?: 'S' | 'D' | 'N', valor?: string) =>
  `<Item${++idx} BrickType="Label"${tipo ? ` TextValue_type="System.${tipo === 'S' ? 'String' : tipo === 'D' ? 'DateTime' : 'Decimal'}" TextValue="${valor ?? texto}"` : ''} Text="${texto}" Rect="${x},${y},${w},51" Index="${idx}" />`;
const COL = { faz: 45, data: 463.125, part: 706.25, doc: 1035.875, nro: 1288, ent: 1572.75, sai: 1906.125, hist: 2224.125, saldo: 3088.5 };
const cabecalho = () => [
  lab(45, 75, 2603, 'Produtor : Produtor Exemplo', 'S'), lab(45, 143, 2840, 'Período : 01/01/2025 a 31/12/2025', 'S'),
  lab(45, 230, 3000, 'Fazendas : Fazenda Um [] [100.00] % / Fazenda Dois [] [100.00] % / ', 'S'),
  lab(COL.data, 393, 146, 'Data'), lab(COL.part, 393, 281, 'Participante'), lab(1297.375, 393, 243.75, 'Nro. doc.'), lab(COL.faz, 395, 271, 'Fazenda'),
  lab(COL.doc, 395, 146, 'Doc.'), lab(1629, 395, 243.75, 'R$ entrada'), lab(1984.25, 395, 221.875, 'R$ saída'), lab(COL.hist, 395, 615, 'Histórico'),
  lab(COL.saldo, 395, 270, 'Saldo R$'),
].join('');
const linha = (y: number, faz: string, data: string, part: string, tipo: string, nro: string | null, ent: string, sai: string, hist: string, saldo: string) => [
  lab(COL.faz, y, 418, faz, 'S'), lab(COL.data, y, 228, data.split('-').reverse().join('/'), 'D', data), lab(COL.part, y, 300, part, 'S'),
  lab(COL.doc, y, 228, tipo, 'S'), nro == null ? '' : lab(COL.nro, y, 253.125, nro, 'S'), lab(COL.ent, y, 300, ent, 'N', ent), lab(COL.sai, y, 300, sai, 'N', sai),
  lab(COL.hist, y, 864, hist, 'S'), lab(COL.saldo, y, 300, saldo, 'N', saldo),
].join('');
const pagina = (n: number, corpo: string) => `<Page${n} Rect="0,0,3447,2420"><InnerBricks><Item1 BrickType="CompositeBrick" Rect="30,30,3447,2420"><InnerBricks>${cabecalho()}${corpo}</InnerBricks></Item1></InnerBricks></Page${n}>`;

/** 2 páginas; o nº do documento da última linha da página 1 atravessa a quebra (Container → SharedBricks) e o resto dele aparece no
 *  topo da página 2; a cópia de exportação contínua do fim NÃO pode contar. */
function xmlSintetico(saldoErrado = false) {
  idx = 0;
  const p1 = pagina(1, linha(490, 'Fazenda Um', '2025-01-02', 'Posto Exemplo Comercio de Combustiveis Ltda', '2 - Fatura', '000123', '0.0000', '370.0000', 'Combustiveis', '-370.0000')
    + linha(552, 'Fazenda Um', '2025-01-05', 'Frigorifico Exemplo S/A', '1 - Nota fiscal', '32839', '1058.7600', '0.0000', 'Abate', '688.7600')
    + linha(615, 'Fazenda Um', '2025-01-06', 'Joao da Silva &amp; Filhos', '5 - Folha de pagamento', null, '0.0000', '100.0000', 'Folha', '588.7600')
    + `<Item90 BrickType="Container" Brick="9001" Rect="1288,615,253.125,63" Index="90" />`);
  const p2 = pagina(2, `<Item91 BrickType="Container" Brick="9001" Rect="1288,470,253.125,20" Index="91" />`
    + linha(490, 'Fazenda Dois', '2025-02-10', 'Casa Agropecuaria Exemplo', '1 - Nota fiscal', '552', '0.0000', '200.5000', 'Sanidade', saldoErrado ? '388.0000' : '388.2600')
      /* a saída desta linha numa célula ESTREITA alinhada à direita: o começo fica mais perto do Histórico, o fim é o da saída */
      .replace('Rect="1906.125,490,300,51"', 'Rect="2150,490,56.125,51"'));
  return `<?xml version="1.0"?><PreviewSerializer><Options PageCount="2"><SharedBricks><Item1 BrickType="Label" TextValue_type="System.String" TextValue="262486/55283-3/3" Text="262486/55283-3/3" Rect="1288,0,253,82" Index="9001" /></SharedBricks></Options>${p1}${p2}<ContinuousExportInfo><Bricks>${linha(490, 'Fazenda Um', '2025-03-01', 'Repetido', '2 - Fatura', '1', '0.0000', '999.0000', 'x', '0')}</Bricks></ContinuousExportInfo></PreviewSerializer>`;
}

describe('leitor do relatório do Farm Plus (XML .prnx)', () => {
  it('lê as linhas pelas colunas do cabeçalho, com o nome inteiro, a data e o valor tipados', () => {
    const r = lerRelatorioFarmPlus(xmlSintetico());
    expect(r.produtor).toBe('Produtor Exemplo');
    expect([r.dtIni, r.dtFin]).toEqual(['2025-01-01', '2025-12-31']);
    expect(r.fazendas).toEqual([{ nome: 'Fazenda Um', participacao: 100 }, { nome: 'Fazenda Dois', participacao: 100 }]);
    expect(r.linhas).toHaveLength(4);
    expect(r.linhas[0]).toMatchObject({ fazenda: 'Fazenda Um', data: '2025-01-02', participanteNome: 'Posto Exemplo Comercio de Combustiveis Ltda',
      tipoDoc: 2, numDoc: '000123', entradaCent: 0, saidaCent: 37000, saldoCent: -37000, hist: 'Combustiveis' });
    expect(r.linhas[1]).toMatchObject({ entradaCent: 105876, tipoDoc: 1 });
    expect(r.linhas[2].participanteNome).toBe('Joao da Silva & Filhos');
    expect(r.avisos).toEqual([]);
  });

  it('o nº do documento que atravessa a quebra de página vem da referência; o resto no topo da página seguinte e a cópia contínua não contam', () => {
    const r = lerRelatorioFarmPlus(xmlSintetico());
    expect(r.linhas[2].numDoc).toBe('262486/55283-3/3');
    expect(r.linhas.map(l => l.pagina)).toEqual([1, 1, 1, 2]);
    expect(r.linhas.some(l => l.participanteNome === 'Repetido')).toBe(false);
  });

  it('prova do leitor: totais por fazenda e o saldo corrido (um só, do arquivo inteiro) conferido linha a linha', () => {
    const t = totaisPorFazenda(lerRelatorioFarmPlus(xmlSintetico()));
    expect(t).toEqual([
      { fazenda: 'Fazenda Um', linhas: 3, entradaCent: 105876, saidaCent: 47000, ultimoSaldoCent: 58876 },
      { fazenda: 'Fazenda Dois', linhas: 1, entradaCent: 0, saidaCent: 20050, ultimoSaldoCent: 38826 },
    ]);
    const errado = lerRelatorioFarmPlus(xmlSintetico(true));
    expect(errado.avisos).toHaveLength(1);
    expect(errado.avisos[0].texto).toContain('O saldo não fecha');
  });

  it('decimal do XML em centavos exatos, sem ponto flutuante; mais de 2 casas com valor fica de fora', () => {
    expect(centavosDoDecimal('-1326211.5700')).toBe(-132621157);
    expect(centavosDoDecimal('0.1')).toBe(10);
    expect(centavosDoDecimal('10.005')).toBeNull();
  });

  it('arquivo que não é do Farm Plus: diz, não inventa', () => {
    const r = lerRelatorioFarmPlus('<?xml version="1.0"?><outra/>');
    expect(r.linhas).toEqual([]);
    expect(r.avisos[0].texto).toContain('Nenhuma página');
  });
});

describe('casar o relatório com o nosso livro (data + valor + nº do documento; o nome desempata)', () => {
  const s = (id: string, data: string, valorCent: number, sentido: 'entrada' | 'saida', fornecedor: string | null, o: Partial<LinhaDoSistemaComFazenda> = {}): LinhaDoSistemaComFazenda =>
    ({ id, data, valorCent, sentido, contaNumero: null, numDoc: null, participante: null, descricao: '', fornecedor, fazenda: 'Faz. Um', ...o });

  it('nome parecido: a 1ª palavra que identifica, sem acento e sem "Com/de/Ltda"', () => {
    expect(nomeParecido('Unipetro MS Distrib de Petroleo Ltda', 'Unipetro MS Distribuidora')).toBe(true);
    expect(nomeParecido('João Victor Rodrigues', 'Joao Vitor R. Ledesma')).toBe(true);
    expect(nomeParecido('Central Ferramentas Ltda', 'Azulao Parafusos e Ferramentas')).toBe(false);
    expect(nomeParecido('Com de Ltda', 'Com de Ltda')).toBe(false);
  });

  it('os grupos: forte, provável (data até 3 dias), coincidência, só no arquivo, só aqui; centavo de diferença não casa', () => {
    const linhas = lerRelatorioFarmPlus(xmlSintetico()).linhas;
    const r = casarRelatorioFarmPlus(linhas, [
      s('posto', '2025-01-02', 37000, 'saida', 'Posto Exemplo'),                        // forte: mesma data + nome
      s('frigo', '2025-01-07', 105876, 'entrada', 'Frigorifico Exemplo SA'),             // provável: 2 dias + nome
      s('folha', '2025-01-06', 10000, 'saida', 'Outra Pessoa'),                           // coincidência: só data e valor
      s('casa', '2025-02-10', 20049, 'saida', 'Casa Agropecuaria Exemplo'),               // 1 centavo: não casa
      s('energia', '2025-01-20', 9876, 'saida', 'Distribuidora Exemplo'),
    ], { 'Fazenda Um': 'Faz. Um', 'Fazenda Dois': 'Faz. Dois' });
    expect(r.bate.map(p => [p.sistema.id, p.passada])).toEqual([['posto', 'forte']]);
    expect(r.divergente.map(p => [p.sistema.id, p.passada, p.divergencias])).toEqual([['frigo', 'provavel', ['data']]]);
    expect(r.coincidencia.map(c => c.sistema.id)).toEqual(['folha']);
    expect(r.soNoArquivo.map(l => l.participanteNome)).toEqual(['Casa Agropecuaria Exemplo']);
    expect(r.soNoSistema.map(x => x.id)).toEqual(['energia', 'casa']);
  });

  it('a fazenda não impede o casamento, mas aparece como diferença; o nome desempata dois iguais no mesmo dia', () => {
    const linhas = lerRelatorioFarmPlus(xmlSintetico()).linhas.slice(0, 1);
    const r = casarRelatorioFarmPlus(linhas, [
      s('outro', '2025-01-02', 37000, 'saida', 'Fornecedor Qualquer', { fazenda: 'Administrativo' }),
      s('certo', '2025-01-02', 37000, 'saida', 'Posto Exemplo', { fazenda: 'Administrativo' }),
    ], { 'Fazenda Um': 'Faz. Um' });
    expect(r.divergente.map(p => [p.sistema.id, p.divergencias])).toEqual([['certo', ['fazenda']]]);
    expect(r.soNoSistema.map(x => x.id)).toEqual(['outro']);
  });
});
