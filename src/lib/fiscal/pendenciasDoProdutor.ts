/**
 * PROD-PENDENCIAS-VISIVEIS-01 (Gabriel 14/11 17:11) — ONDE fica cada pendência do "cadastro incompleto" da ficha do produtor.
 * ⚠ UMA FONTE: a lista é a do banco (`_fn_fiscal_titular_pendencias`, hoje a do lote 119910, que vem em `pendencias` da `fn_fiscal_titulares_lista`); a frase
 *   mostrada é o TEXTO DO BANCO. Aqui só se diz em que aba e em que campo cada texto mora (o atalho) — nada é calculado na tela.
 * ⚠ Texto do banco que esta tabela não conhece: aparece na lista assim mesmo, sem atalho (nunca some).
 */
export type AbaDaFicha = 'identificacao' | 'fazendas' | 'fiscal' | 'contas' | 'contabilidade' | 'certificado' | 'grupo';
export type CampoPendente = 'ies' | 'nascimento' | 'email_fiscal' | 'endereco' | 'numero' | 'bairro' | 'municipio' | 'uf' | 'cep' | 'regime_ir'
  | 'condicao_ibs' | 'fazendas';

/** Os textos EXATOS do `_fn_fiscal_titular_pendencias` (117290) e onde cada um se resolve. */
export const ONDE_RESOLVER: Readonly<Record<string, { aba: AbaDaFicha; campo: CampoPendente }>> = {
  'Sem inscrição estadual': { aba: 'identificacao', campo: 'ies' },
  'Sem data de nascimento': { aba: 'identificacao', campo: 'nascimento' },
  'Sem e-mail fiscal': { aba: 'identificacao', campo: 'email_fiscal' },
  /* PRODUTORES-TELA-02 (lote 119910): o banco diz O QUE falta do endereço, item a item (o genérico "Endereço fiscal incompleto" saiu do banco) */
  'Endereço sem logradouro': { aba: 'identificacao', campo: 'endereco' },
  'Endereço sem número (use s/n)': { aba: 'identificacao', campo: 'numero' },
  'Endereço sem bairro': { aba: 'identificacao', campo: 'bairro' },
  'Endereço sem município': { aba: 'identificacao', campo: 'municipio' },
  'Endereço sem UF': { aba: 'identificacao', campo: 'uf' },
  'Endereço sem CEP': { aba: 'identificacao', campo: 'cep' },
  'Sem regime do IR': { aba: 'fiscal', campo: 'regime_ir' },
  'Sem condição no IBS/CBS': { aba: 'fiscal', campo: 'condicao_ibs' },
  'Sem fazenda': { aba: 'fazendas', campo: 'fazendas' },
  /* 115380: o CNPJ é de cada estabelecimento — resolve-se na lista de inscrições estaduais */
  'Sem CNPJ do estabelecimento': { aba: 'identificacao', campo: 'ies' },
};

/** As abas onde alguma pendência mora (o lugar do ponto âmbar fica reservado só nelas). */
export const ABAS_COM_PENDENCIA: ReadonlySet<AbaDaFicha> = new Set(Object.values(ONDE_RESOLVER).map(o => o.aba));

export interface PendenciaDaFicha { texto: string; aba: AbaDaFicha | null; campo: CampoPendente | null }

/** A lista do banco, na ordem do banco, com o atalho de cada uma (nulo = texto desconhecido, sem atalho). */
export function pendenciasDaFicha(pendencias: readonly string[]): PendenciaDaFicha[] {
  return pendencias.map(texto => {
    const onde = Object.prototype.hasOwnProperty.call(ONDE_RESOLVER, texto) ? ONDE_RESOLVER[texto] : undefined;
    return { texto, aba: onde?.aba ?? null, campo: onde?.campo ?? null };
  });
}

/** Quantas pendências moram em cada aba (o ponto âmbar + número). Aba sem pendência não aparece. */
export function pendenciasPorAba(pendencias: readonly string[]): Partial<Record<AbaDaFicha, number>> {
  const n: Partial<Record<AbaDaFicha, number>> = {};
  for (const p of pendenciasDaFicha(pendencias)) if (p.aba) n[p.aba] = (n[p.aba] ?? 0) + 1;
  return n;
}

/** A frase curta embaixo do campo que falta: o texto do banco, por campo. */
export function frasesPorCampo(pendencias: readonly string[]): Partial<Record<CampoPendente, string>> {
  const f: Partial<Record<CampoPendente, string>> = {};
  for (const p of pendenciasDaFicha(pendencias)) if (p.campo && !f[p.campo]) f[p.campo] = p.texto;
  return f;
}

/** PRODUTORES-TELA-02 (5) — o "cadastro incompleto" DIZ o que falta, curto: "bairro · CEP" (até 3; o resto vira "+N"). O texto inteiro do banco
 *  segue na lista do ⓘ. Texto desconhecido entra como veio. */
const CURTO: Readonly<Record<string, string>> = {
  'Sem inscrição estadual': 'IE', 'Sem data de nascimento': 'nascimento', 'Sem e-mail fiscal': 'e-mail', 'Endereço fiscal incompleto': 'endereço',
  'Endereço sem logradouro': 'logradouro', 'Endereço sem número (use s/n)': 'número', 'Endereço sem bairro': 'bairro', 'Endereço sem município': 'município',
  'Endereço sem UF': 'UF', 'Endereço sem CEP': 'CEP', 'Sem regime do IR': 'regime do IR', 'Sem condição no IBS/CBS': 'IBS/CBS', 'Sem fazenda': 'fazenda',
};
export function resumoDasPendencias(pendencias: readonly string[], maximo = 3): string {
  const curtos = pendencias.map(p => (Object.prototype.hasOwnProperty.call(CURTO, p) ? CURTO[p] : p));
  return curtos.length <= maximo ? curtos.join(' · ') : `${curtos.slice(0, maximo).join(' · ')} +${curtos.length - maximo}`;
}
