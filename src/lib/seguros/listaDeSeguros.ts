/**
 * PARCELAMENTOS-01 · aba Seguros (Gabriel 03/12 11:09) — o que a tela mostra de cada seguro, a partir da `fn_seguros_lista` (FIN-SEGUROS S1,
 * 118070: os números — pago, a pagar, vencido, parcelas, próximo vencimento e as pendências — são do BANCO; aqui só se nomeia e se soma
 * para o cabeçalho). PURA.
 */
export interface SeguroDaLista {
  id: string;
  seguradora: string | null;
  apolice: string | null;
  endosso: string | null;
  ramo: string | null;
  pessoal: boolean;
  segurado: string | null;
  vigencia_inicio: string | null;
  vigencia_fim: string | null;
  premio: number | null;
  importancia_segurada: number | null;
  forma_pagamento: 'compra_parcelada' | 'fora_do_sistema' | string;
  financiamento_id: string | null;
  situacao: 'vigente' | 'encerrado' | string;
  parcelas: number;
  pagas: number;
  pago: number | null;
  a_pagar: number | null;
  vencido: number | null;
  proximo_vencimento: string | null;
  pendencias: string[];
  bens: { bem_id: string; codigo: string; descricao: string }[];
  /** P4 (119590): as pessoas do seguro de vida — funcionário da Folha, titular ou o nome + parentesco (família); ausente antes do lote */
  pessoas?: { id: string; origem: 'funcionario' | 'titular' | 'familia' | string; nome: string; parentesco: string | null }[];
}

const pessoaNoTexto = (p: { nome: string; parentesco: string | null }): string => (p.parentesco ? `${p.nome} (${p.parentesco})` : p.nome);

export const ROTULO_DO_RAMO: Readonly<Record<string, string>> = {
  maquinas_equipamentos: 'Máquinas', rural_benfeitorias: 'Rural', veiculo: 'Veículo', vida: 'Vida',
  vida_grupo: 'Vida grupo', empresarial: 'Empresarial', residencial: 'Residencial', embarcacao: 'Embarcação', outro: 'Outro',
};
export const ramoCurto = (r: string | null): string => (r ? ROTULO_DO_RAMO[r] ?? r : '—');
/** o nome inteiro do ramo (o title da célula) */
export const ROTULO_LONGO_DO_RAMO: Readonly<Record<string, string>> = {
  maquinas_equipamentos: 'Máquinas e equipamentos', rural_benfeitorias: 'Rural / benfeitorias', veiculo: 'Veículo', vida: 'Vida', vida_grupo: 'Vida em grupo',
  empresarial: 'Empresarial', residencial: 'Residencial', embarcacao: 'Embarcação', outro: 'Outro',
};

/** as pendências que o banco calcula, na frase da tela (a ordem é a do mock: o que trava primeiro) */
export const FRASE_DA_PENDENCIA: Readonly<Record<string, string>> = {
  sem_apolice: 'apólice não anexada', parcela_vencida_prevista: 'parcela vencida', vence_em_30_dias: 'vence em 30 dias',
};
export const pendenciaCurta = (p: readonly string[]): string => (p.length ? p.map((x) => FRASE_DA_PENDENCIA[x] ?? x).join(' · ') : '');

/** "000667" ou "0500000127030 · end. 1" (o endosso junto do número; na tabela, uma coluna só e o inteiro no title) */
export const apoliceComEndosso = (s: Pick<SeguroDaLista, 'apolice' | 'endosso'>): string =>
  [s.apolice ?? '—', s.endosso ? `end. ${s.endosso}` : null].filter(Boolean).join(' · ');

/** "Bem / pessoas": o bem segurado (o 1º; os outros contados em `mais`, o selo "+N" que não corta; todos no title) ou, sem bem, as PESSOAS
 *  do seguro de vida (a 1ª + `mais`; todas no title, com o parentesco); nem bem nem pessoa = "—" */
export function bemSegurado(s: Pick<SeguroDaLista, 'bens' | 'pessoas'>): { texto: string; mais: number; title: string } {
  const pessoas = s.pessoas ?? [];
  if (!s.bens.length && pessoas.length) {
    return { texto: pessoas[0].nome, mais: pessoas.length - 1, title: pessoas.map(pessoaNoTexto).join('\n') };
  }
  if (!s.bens.length) return { texto: '—', mais: 0, title: '' };
  const [a, ...resto] = s.bens;
  return { texto: resto.length ? a.codigo : `${a.codigo} ${a.descricao}`, mais: resto.length, title: s.bens.map((b) => `${b.codigo} ${b.descricao}`).join('\n') };
}

/** "1/2" ou "—" quando o seguro é "fora do sistema" (as parcelas não estão numa compra parcelada) */
export const pagasDoTotal = (s: Pick<SeguroDaLista, 'parcelas' | 'pagas' | 'forma_pagamento'>): string =>
  (s.forma_pagamento === 'compra_parcelada' && s.parcelas > 0 ? `${s.pagas}/${s.parcelas}` : '—');

/** o cabeçalho da aba (igual às outras: total a pagar · parcelas em 12 meses · pendências) — só soma o que o banco deu */
export function cabecalhoDosSeguros(lista: readonly SeguroDaLista[]): { premio: number; aPagar: number; comParcelas: number; foraDoSistema: number; pendencias: number } {
  return {
    premio: lista.reduce((t, s) => t + (s.premio ?? 0), 0),
    aPagar: lista.reduce((t, s) => t + (s.a_pagar ?? 0), 0),
    comParcelas: lista.filter((s) => s.forma_pagamento === 'compra_parcelada').length,
    foraDoSistema: lista.filter((s) => s.forma_pagamento !== 'compra_parcelada').length,
    pendencias: lista.filter((s) => s.pendencias.length > 0).length,
  };
}

/** "14 vigentes · 2 encerrados" (a aba mostra só os vigentes; Chat 13:10: dizer na tela). Pura. */
export function contagemDosSeguros(lista: readonly Pick<SeguroDaLista, 'situacao'>[]): string {
  const vig = lista.filter((s) => (s.situacao ?? 'vigente') === 'vigente').length;
  const enc = lista.length - vig;
  return `${vig} ${vig === 1 ? 'vigente' : 'vigentes'}${enc ? ` · ${enc} ${enc === 1 ? 'encerrado' : 'encerrados'}` : ''}`;
}
