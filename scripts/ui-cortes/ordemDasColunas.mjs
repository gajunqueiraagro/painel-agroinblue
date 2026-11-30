/**
 * UI-ORDEM-COLUNAS-01 (Gabriel 29/11 10:25, regra permanente: "já pedi várias vezes") — a ORDEM FIXA DAS COLUNAS DE LANÇAMENTOS em toda
 * tabela, modal e seletor:  Comp. · Venc. · Pgto. · Descrição · Fornecedor · (Conta/Fazenda/Plano) · NF · Valor · Status · (Δ, Por quê, ações).
 * Data sempre primeiro; Fornecedor nunca antes da Descrição; NF nunca na frente.
 *
 * UM dono para a tradução rótulo → coluna da regra: a regra `ordem-colunas` do check-ui-cortes (a TELA) e o `check:ordem-colunas` (o
 * CÓDIGO) usam ESTE arquivo. Rótulo novo de lançamento entra aqui.
 * ⚠ Só é "tabela de lançamentos" a que tem Valor + (Descrição ou Fornecedor) + uma data: tabela de pastos, de contas, de cadastro não entra.
 * ⚠ Coluna que a regra não conhece (Δ, Por quê, Faz., Ativ., ações, "Aplicado"…) não conta: a ordem é só entre as conhecidas.
 */

/* [coluna, padrão do rótulo (sem acento, minúsculo, sem "*" ":" nem espaço nas pontas)] — a ORDEM desta lista é a ordem da regra */
export const COLUNAS_DA_REGRA = [
  ['data', '^(data|dt\\.?)$'],
  ['comp', '^(comp\\.?|competencia|mes)$'],
  ['venc', '^(venc\\.?|vencimento|vence)$'],
  ['pgto', '^(pgto\\.?|pago em|pagamento|data pgto\\.?|dt pagto|data de pagamento|pago)$'],
  ['desc', '^(descricao|historico|produto)$'],
  ['forn', '^(fornecedor|favorecido|credor|emitente)$'],
  ['meio', '^(conta|conta bancaria|fazenda|faz\\.|plano|plano de contas|subcentro|classificacao|centro|centro/subcentro)$'],
  ['nf', '^(nf|nota|doc\\.?|documento|nº doc\\.?)$'],
  ['valor', '^(valor|valor r\\$|liquido)$'],
  ['status', '^(status|situacao)$'],
];
export const ORDEM = COLUNAS_DA_REGRA.map(([c]) => c);
const NOME = { data: 'Data', comp: 'Comp.', venc: 'Venc.', pgto: 'Pgto.', desc: 'Descrição', forn: 'Fornecedor', meio: 'Conta/Fazenda/Plano', nf: 'NF', valor: 'Valor', status: 'Status' };

const normal = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[*:]/g, '').replace(/\s+/g, ' ').trim();
const PADROES = COLUNAS_DA_REGRA.map(([c, re]) => [c, new RegExp(re)]);

/** a coluna da regra de um rótulo (ou `null`: a regra não a conhece) */
export function colunaDoRotulo(rotulo) {
  const t = normal(rotulo);
  for (const [c, re] of PADROES) if (re.test(t)) return c;
  return null;
}

/** é uma tabela de lançamentos? (Valor + Descrição ou Fornecedor + uma data) */
export function ehDeLancamentos(colunas) {
  const s = new Set(colunas.filter(Boolean));
  return s.has('valor') && (s.has('desc') || s.has('forn')) && ['data', 'comp', 'venc', 'pgto'].some((c) => s.has(c));
}

/**
 * A primeira quebra da ordem numa lista de rótulos de cabeçalho: `{ antes, depois, esperado }` (a coluna que veio antes sem poder, a que
 * a regra põe antes dela, e a ordem esperada das conhecidas); `null` = na ordem, ou não é tabela de lançamentos.
 */
export function quebraDaOrdem(rotulos) {
  const cols = rotulos.map(colunaDoRotulo);
  if (!ehDeLancamentos(cols)) return null;
  const conhecidas = cols.filter(Boolean);
  for (let i = 1; i < conhecidas.length; i++) {
    for (let j = 0; j < i; j++) {
      if (ORDEM.indexOf(conhecidas[j]) > ORDEM.indexOf(conhecidas[i])) {
        const esperado = [...new Set(conhecidas)].sort((a, b) => ORDEM.indexOf(a) - ORDEM.indexOf(b)).map((c) => NOME[c]).join(' · ');
        return { antes: NOME[conhecidas[j]], depois: NOME[conhecidas[i]], esperado };
      }
    }
  }
  return null;
}

/** a frase do achado */
export const fraseDaQuebra = (q) => `${q.antes} antes de ${q.depois} (a ordem é ${q.esperado})`;
