/**
 * REGUA-UNICA-01 (Gabriel 14:43, Chat 03/12 14:46) — A RÉGUA DO CPR, FONTE ÚNICA NO CÓDIGO. Os números moram em `regua.json` (o MESMO arquivo
 * que o `check:regua` e o `check:regua-compacta` leem: o check nunca discorda do componente). Aqui, as CLASSES prontas que Tabela, Cabeçalho,
 * Filtro, Select, Botão, Título de tela e Modal usam — ninguém escreve `text-[11px]`/`h-[28px]` à mão.
 * ⚠ As classes são LITERAIS (o Tailwind só gera o que acha escrito no código): mudar um número no JSON pede mudar a classe aqui — o teste
 *   `regua.test.ts` confere que cada classe diz o número do JSON.
 */
import R from './regua.json';

export const REGUA = {
  texto: R.texto, cabecalho: R.cabecalho, data: R.data, linha: R.linha, controleAltura: R.controle.altura, controleFonte: R.controle.fonte,
  aba: R.aba, tituloTela: R.tituloTela, tituloModal: R.tituloModal, tabelaFinanceiroTexto: R.tabelaFinanceiro.texto,
  tabelaFinanceiroLinha: R.tabelaFinanceiro.linha, destaque: R.destaque,
};

/** As classes da régua (Tailwind literal; o teste confere cada número com o JSON). */
export const CLASSE_REGUA = {
  texto: 'text-[10px]',
  cabecalho: 'text-[9.5px]',
  data: 'text-[9px]',
  linha: 'h-[24px]',
  controle: 'h-[24px] text-[10px]',
  aba: 'h-[26px] text-[10px]',
  tituloTela: 'text-[14px]',
  tituloModal: 'text-[14px]',
  /** o NÚMERO do card/KPI (fora de tabela e de campo): a exceção declarada `destaque` do JSON */
  destaque: 'text-[24px]',
};
