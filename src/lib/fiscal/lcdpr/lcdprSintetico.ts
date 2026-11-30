/**
 * LIVRO-CAIXA-ONDA2 · I3 — um LCDPR SINTÉTICO (CPF de exemplo do manual da Receita, números inventados) e o "nosso livro" sintético
 * que casa com ele em todos os grupos: bate, bate com diferença, coincidência, só no arquivo e só aqui. Usado pelo teste da tela e
 * pela bancada do gate (cenário lcdpr-conferencia*). Nenhum dado de cliente.
 */
import type { LinhaDoSistema } from './casarLcdpr';

export const CPF_SINTETICO = '11111111191';

const linhas = [
  '0000|LCDPR|0013|11111111191|PRODUTOR EXEMPLO DA SILVA|0|0||01012026|31122026',
  '0010|1',
  '0040|001|BR|BRL|12345678|||FAZENDA UM|ESTRADA VICINAL|||ZONA RURAL|MS|5000203|79000000|1|10000',
  '0050|001|BR|001|BANCO EXEMPLO|1234|0000000123456',
  'Q100|02102026|001|001|4581|1|VENDA DE BOIS GORDOS LOTE 12|12345678000190|1|30335155|0|30335155|P',
  'Q100|05102026|001|001|7720|1|SAL MINERAL 40 SACOS|98765432000110|2|0|4820000|25515155|P',
  'Q100|08102026|001|000||5|FOLHA DE PAGAMENTO OUTUBRO|11111111191|2|0|3641022|21874133|P',
  'Q100|14102026|001|001|1093|1|DIESEL S10 POSTO DA BR|11222333000144|2|0|1288040|20586093|P',
  'Q100|20102026|001|001|552|1|VACINA AFTOSA E VERMIFUGO|44555666000177|2|0|712500|19873593|P',
  'Q100|28102026|001|001||3|DIARIA DE CAMPEIRO|22233344405|2|0|45000|19828593|P',
  'Q100|31102026|001|001|NF 9001|1|ARRENDAMENTO DE PASTO|55666777000188|2|0|1500000|18328593|P',
  'Q200|102026|30335155|12006562|18328593|P',
  '9999||||||13',
];
export const ARQUIVO_SINTETICO = linhas.join('\r\n');

const s = (id: string, data: string, valorCent: number, sentido: 'entrada' | 'saida', o: Partial<LinhaDoSistema> = {}): LinhaDoSistema =>
  ({ id, data, valorCent, sentido, contaNumero: '123456', numDoc: null, participante: null, descricao: '', fornecedor: null, ...o });

export const SISTEMA_SINTETICO: LinhaDoSistema[] = [
  s('venda', '2026-10-02', 30335155, 'entrada', { numDoc: '004581', participante: '12.345.678/0001-90', descricao: 'Venda de bois gordos', fornecedor: 'Frigorífico Exemplo' }),
  s('sal', '2026-10-06', 4820000, 'saida', { participante: '98.765.432/0001-10', descricao: 'Sal mineral', fornecedor: 'Nutrição Exemplo Ltda' }),
  s('folha', '2026-10-09', 3641022, 'saida', { contaNumero: null, descricao: 'Salários do mês' }),
  s('diesel', '2026-10-14', 1288040, 'saida', { numDoc: '1093', participante: '11.222.333/0001-44', descricao: 'Diesel', fornecedor: 'Posto Exemplo' }),
  s('vacina', '2026-10-21', 712500, 'saida', { numDoc: '552', descricao: 'Vacina aftosa', fornecedor: 'Agropecuária Exemplo' }),
  s('energia', '2026-10-25', 98760, 'saida', { descricao: 'Energia elétrica da sede', fornecedor: 'Distribuidora Exemplo' }),
  s('arrend', '2026-10-31', 1500000, 'saida', { numDoc: '9001', participante: '55.666.777/0001-88', contaNumero: '999999', descricao: 'Arrendamento de pasto' }),
];
