/**
 * REBANHO-ORGAO-01 (F3) — "Baixar planilha": a MESMA conta da tela (`PropostaDaFazenda`) no formato das planilhas do Gabriel
 * (AAAA-MM_Inventario_<fazenda>.xlsx): "Fazenda:", "Data", e a tabela Sexo · Faixa Etária · Saldo Anterior · Nascimentos · Mortes e
 * consumo · Transf. Era · Saldo Atual · Vacinados · Saldo Real na fazenda · Dif. Cab, com a linha Total.
 * ⚠ Mortes e consumo numa coluna só (a tela as edita juntas); "Transf. Era" = o que entra da faixa de baixo − o que passa para a de cima.
 * ⚠ "Saldo Real na fazenda" é o SISTEMA: a faixa que o sistema não separa sai no bloco (célula mesclada), como na tela; sem número = vazio.
 * ⚠ Sem número (comprovante não lido, troca de faixa sem nascimento lançado) = célula VAZIA; o zero é zero (valor real).
 * Pura: devolve as linhas e as mesclas; quem baixa monta o arquivo (`baixarRelatorioExcel`).
 */
import { FAIXAS, type Faixa } from './tipos';
import type { PropostaDaFazenda } from './propostaDaDeclaracao';

export type Celula = string | number | null;
export interface Mescla { linha: number; coluna: number; linhas: number }
export const ROTULO_PLANILHA: Record<Faixa, string> = { 0: '00-12', 1: '13-24', 2: '25-36', 3: '37-acima' };
/* Gabriel 28/11: Consumo e Mortes em colunas separadas, na ordem da planilha dele de mai/26 */
export const CABECALHO_PLANILHA = ['Sexo', 'Faixa Etária', 'Saldo Anterior', 'Nascimentos', 'Consumo', 'Mortes', 'Transf. Era', 'Saldo Atual',
  'Vacinados', '', 'Saldo Real na fazenda', 'Dif. Cab'];

const soma = (xs: readonly (number | null)[]): number | null => (xs.some((x) => x === null) ? null : xs.reduce<number>((a, x) => a + (x ?? 0), 0));

/** O tipo de cada célula da grade (o PDF pinta por ele; o Excel leva só os valores) — o modelo da planilha do Gabriel (mock v3, 28/11). */
export type TipoDaCelula = 'cabecalho' | 'sexo' | 'faixa' | 'orgao' | 'numero' | 'cinza' | 'real' | 'dif' | 'total' | 'vazio';

/**
 * A GRADE do modelo do Gabriel (a mesma no Excel e no PDF): Sexo (F/M mesclado) · Faixa Etária · Saldo Anterior (= órgão) · Nascimentos
 * (só 00-12; as outras cinza) · Consumo · Mortes · Transf. Era (37-acima cinza) · Saldo Atual · Vacinados · (espaço) · Saldo Real na fazenda
 * (= o mapa do mês; o bloco que o sistema não separa vai mesclado) · Dif. Cab; linha Total. Consumo/Mortes/Transf. Era zerados ficam em
 * branco, como na planilha dele; a troca de faixa que o sistema não sabe = "?" (a preencher), nunca zero.
 */
export function linhasDaPlanilha(fazendaNome: string, dataRotulo: string, p: PropostaDaFazenda): { linhas: Celula[][]; mesclas: Mescla[]; tipos: TipoDaCelula[][] } {
  const linhas: Celula[][] = [[], [null, 'Fazenda:', fazendaNome], [null, 'Data', dataRotulo], [], [null, ...CABECALHO_PLANILHA]];
  const tipos: TipoDaCelula[][] = [[], [], [], [], ['vazio', ...CABECALHO_PLANILHA.map((c): TipoDaCelula => (c === '' ? 'vazio' : 'cabecalho'))]];
  const mesclas: Mescla[] = [];
  const totais: (number | null)[][] = [];
  const branco = (v: number | null) => (v === 0 ? null : v);
  for (const s of ['F', 'M'] as const) {
    const ls = p.linhas[s];
    const grupos = p.sistema[s];
    FAIXAS.forEach((k) => {
      const l = ls[k];
      const g = grupos.find((x) => k >= x.de && k <= x.ate);
      const primeiraDoGrupo = g ? g.de === k : false;
      const linha = linhas.length;
      if (k === 0) mesclas.push({ linha, coluna: 1, linhas: 4 });
      if (g && primeiraDoGrupo && g.ate > g.de) mesclas.push({ linha, coluna: 11, linhas: g.ate - g.de + 1 }, { linha, coluna: 12, linhas: g.ate - g.de + 1 });
      const real = g && primeiraDoGrupo ? g.cab : null;
      const dif = g && primeiraDoGrupo ? g.dif : null;
      const passaSemNumero = k < 3 && l.passa === null;
      const era: Celula = k === 3 ? null : passaSemNumero ? '?' : branco(l.entra - (l.passa ?? 0));
      linhas.push([null, k === 0 ? s : null, ROTULO_PLANILHA[k], l.iagro, k === 0 ? branco(l.nascimentos) : null, branco(l.consumo), branco(l.mortes),
        era, l.proposto, null, null, real, dif]);
      tipos.push(['vazio', 'sexo', 'faixa', 'orgao', k === 0 ? 'numero' : 'cinza', 'numero', 'numero', k === 3 ? 'cinza' : 'numero', 'numero', 'numero',
        'vazio', 'real', 'dif']);
      totais.push([l.iagro, k === 0 ? l.nascimentos : 0, l.consumo, l.mortes, l.proposto, g && primeiraDoGrupo ? g.cab : 0, g && primeiraDoGrupo ? g.dif : 0]);
    });
  }
  const col = (i: number) => soma(totais.map((t) => t[i]));
  linhas.push([null, null, 'Total', col(0), col(1), col(2), col(3), null, col(4), null, null, col(5), col(6)]);
  tipos.push(['vazio', 'total', 'total', 'total', 'total', 'total', 'total', 'total', 'total', 'total', 'vazio', 'total', 'total']);
  return { linhas, mesclas, tipos };
}
/* O arquivo (.xlsx, uma aba por fazenda + as diferenças) se monta em `relatorioDaDeclaracao.ts` (F3 v3), pelo `importarDoApp`. */
