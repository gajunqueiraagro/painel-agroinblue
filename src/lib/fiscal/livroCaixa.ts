/**
 * LIVRO CAIXA F2 (mock aprovado 29/11 12:49) — o leitor do Livro por PRODUTOR e ANO, do Demonstrativo e da TRAVA DO EXERCÍCIO.
 * ⚠ UMA FONTE: os números vêm do banco — `fn_fiscal_livro_caixa_resumo` (L1, 118550: soma só o que o selo LC diz `entra`, por produtor ×
 * participação; financiamento liberado, amortização, aplicação, resgate e rendimento ficam em `fora` pela REGRA DA CONTA, nunca por
 * adivinhação), `fn_fiscal_obrigacao_ano` (limite do LCDPR), `fn_lcdpr_exercicio_situacao` (115640, a trava) e `fn_financiamento_saldo(id, data)`
 * (a dívida no fim do ano). A tela NÃO soma lançamento; aqui só se LÊ, e o que falta vira "—" com o porquê (sentinela: "—" = ausente; zero é
 * valor real e nunca substitui o ausente).
 */
import { ehLinha, linhas, num, txt } from './produtores';

/** R$ sem o símbolo, 2 casas (o rótulo da coluna diz "R$") */
export const brl = (n: number): string => n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** 'AAAA-MM' → 'mmm/aaaa' */
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const mesCurto = (anoMes: string): string => { const [a, m] = anoMes.split('-'); const i = Number(m) - 1; return MESES[i] ? `${MESES[i]}/${a}` : anoMes; };
/** 'AAAA-MM-DD' → 'dd/mm/aaaa' */
export const dataBR = (iso: string | null): string => (iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '—');

export type Valor ={ tem: true; valor: number } | { tem: false; porque: string };
const valorDe = (v: unknown, porque: string): Valor => (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '' && !Number.isNaN(Number(v)))
  ? { tem: true, valor: num(v) } : { tem: false, porque });

export interface MesDoLivro { anoMes: string; receita: number; saidas: number; custeio: number; investimento: number }
export interface ObrigacaoDoAno {
  receita: Valor; limite: Valor; pct: Valor;
  /** null = sem limite cadastrado para o ano (a frase diz) */
  obrigado: boolean | null; perto: boolean | null; frase: string | null;
}
export interface ResumoDoLivro {
  ano: number; produtor: { id: string; nome: string };
  totais: { receita: number; custeio: number; investimento: number; outrasSaidas: number; resultado: number; linhas: number };
  meses: MesDoLivro[];
  fora: { linhas: number; entradas: number; saidas: number };
  pendencias: {
    semImovel: { linhas: number; valor: number }; confirmar: { linhas: number; valor: number };
    participanteSemDocumento: { linhas: number; participantes: number }; semParticipante: number; vencidosEmAberto: number;
    produtorSemEndereco: boolean; imoveisSemNirf: string[]; imoveisSemIe: string[];
  };
  obrigacao: ObrigacaoDoAno;
}

const objeto = (v: unknown): Record<string, unknown> => (ehLinha(v) ? v : {});
const nomes = (v: unknown): string[] => linhas(v).map((l) => txt(l.nome) ?? '').filter(Boolean);

/** a resposta da `fn_fiscal_livro_caixa_resumo` (jsonb) → o resumo da tela; lixo vira nulo, nunca número inventado */
export function lerResumo(v: unknown): ResumoDoLivro | null {
  if (!ehLinha(v) || typeof v.ano !== 'number') return null;
  const t = objeto(v.totais); const fora = objeto(v.fora); const p = objeto(v.pendencias); const o = objeto(v.obrigacao);
  const prod = objeto(v.produtor);
  const semLimite = o.limite === null || o.limite === undefined;
  return {
    ano: v.ano, produtor: { id: txt(prod.id) ?? '', nome: txt(prod.nome) ?? '' },
    totais: { receita: num(t.receita), custeio: num(t.custeio), investimento: num(t.investimento), outrasSaidas: num(t.outras_saidas),
      resultado: num(t.resultado), linhas: num(t.linhas) },
    meses: linhas(v.meses).map((m) => ({ anoMes: txt(m.ano_mes) ?? '', receita: num(m.receita), saidas: num(m.saidas), custeio: num(m.custeio),
      investimento: num(m.investimento) })),
    fora: { linhas: num(fora.linhas), entradas: num(fora.entradas), saidas: num(fora.saidas) },
    pendencias: {
      semImovel: { linhas: num(objeto(p.sem_imovel).linhas), valor: num(objeto(p.sem_imovel).entradas) + num(objeto(p.sem_imovel).saidas) },
      confirmar: { linhas: num(objeto(p.confirmar).linhas), valor: num(objeto(p.confirmar).valor) },
      participanteSemDocumento: { linhas: num(objeto(p.participante_sem_documento).linhas), participantes: num(objeto(p.participante_sem_documento).participantes) },
      semParticipante: num(p.sem_participante), vencidosEmAberto: num(p.vencidos_em_aberto),
      produtorSemEndereco: p.produtor_sem_endereco === true,
      imoveisSemNirf: nomes(p.imoveis_sem_nirf), imoveisSemIe: nomes(p.imoveis_sem_ie),
    },
    obrigacao: {
      receita: valorDe(o.receita, 'sem receita lida'),
      limite: valorDe(o.limite, 'sem limite do LCDPR cadastrado para o ano'),
      pct: valorDe(o.pct, 'sem limite do LCDPR cadastrado para o ano'),
      obrigado: semLimite ? null : o.obrigado === true, perto: semLimite ? null : o.perto === true, frase: txt(o.frase),
    },
  };
}

/** o que falta para entregar: uma linha por pendência, na ordem do mock; zero pendência = a linha some (não vira "0") */
export interface Falta { chave: string; frase: string; dono: 'cadastro' | 'lancamentos' | 'contador' }
export function oQueFalta(r: ResumoDoLivro): Falta[] {
  const p = r.pendencias; const f: Falta[] = [];
  if (p.produtorSemEndereco) f.push({ chave: 'endereco', frase: 'Endereço / município (IBGE) do produtor', dono: 'cadastro' });
  if (p.imoveisSemNirf.length) f.push({ chave: 'nirf', frase: `NIRF/CIB de ${p.imoveisSemNirf.length} imóvel(is): ${p.imoveisSemNirf.join(', ')}`, dono: 'cadastro' });
  if (p.participanteSemDocumento.linhas) f.push({ chave: 'participante', frase: `${p.participanteSemDocumento.linhas} lançamento(s) com participante sem CPF/CNPJ`, dono: 'cadastro' });
  if (p.confirmar.linhas) f.push({ chave: 'confirmar', frase: `${p.confirmar.linhas} lançamento(s) a confirmar com o contador`, dono: 'contador' });
  if (p.semImovel.linhas) f.push({ chave: 'sem-imovel', frase: `${p.semImovel.linhas} lançamento(s) sem imóvel fiscal (Administrativo)`, dono: 'lancamentos' });
  if (p.vencidosEmAberto) f.push({ chave: 'vencidos', frase: `${p.vencidosEmAberto} vencido(s) em aberto no ano: o mês não fecha`, dono: 'lancamentos' });
  return f;
}

/** o Demonstrativo da Atividade Rural (a mesma soma do livro): receita bruta − custeio − investimento = resultado.
    Real × presumido 20% é ESCOLHA DO CONTADOR (D5): a tela mostra os dois, não escolhe. */
export function demonstrativo(r: ResumoDoLivro) {
  const { receita, custeio, investimento, resultado } = r.totais;
  return { receita, custeio, investimento, resultado, presumido20: Math.round(receita * 20) / 100 };
}

/** a TRAVA DO EXERCÍCIO (115640): sem o lote no banco a tela não inventa — "sem trava ainda" e o botão diz por quê */
export type SituacaoDoExercicio =
  | { lida: true; travado: boolean; podeReabrir: boolean; entregueEm: string | null; recibo: string | null; reaberturas: number }
  | { lida: false; porque: string };
export function lerSituacao(v: unknown): SituacaoDoExercicio {
  if (!ehLinha(v) || typeof v.travado !== 'boolean') return { lida: false, porque: 'não consegui ler a situação do exercício' };
  const e = objeto(v.entrega);
  return { lida: true, travado: v.travado, podeReabrir: v.pode_reabrir === true, entregueEm: txt(e.entregue_em), recibo: txt(e.recibo),
    reaberturas: Array.isArray(v.reaberturas) ? v.reaberturas.length : 0 };
}
export const FRASE_TRAVA_FORA_DO_BANCO = 'A trava do exercício ainda não está no banco (lote 115640 espera o aprovo).';

/** a dívida de um contrato no fim do ano (`fn_financiamento_saldo`): sem saldo aplicável → "—" com o porquê */
export function saldoDoContrato(v: unknown): Valor {
  if (!ehLinha(v)) return { tem: false, porque: 'não consegui ler o saldo do contrato' };
  if (v.aplica_saldo === false) return { tem: false, porque: 'o contrato não tem saldo devedor (natureza sem saldo)' };
  return valorDe(v.saldo, 'o contrato não tem liberação gravada');
}

/** o chip do produtor: % do limite; "perto" (D6) é o do BANCO (`fiscal_limites.aviso_perto_pct`, hoje 20% → a partir de 80%), nunca um número
    da tela; acima do limite "obrigado" */
export function chipDoProdutor(o: ObrigacaoDoAno): { texto: string; tom: 'obrigado' | 'perto' | 'abaixo' | 'sem-limite' } {
  if (!o.pct.tem) return { texto: '—', tom: 'sem-limite' };
  const pct = `${o.pct.valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;
  if (o.obrigado) return { texto: pct, tom: 'obrigado' };
  if (o.perto) return { texto: pct, tom: 'perto' };
  return { texto: pct, tom: 'abaixo' };
}

/** P2 (Chat 29/11 15:13) — a dívida em 31/12 é do TOMADOR do contrato: o titular da conta do contrato (`financeiro_contas_bancarias.
    titular_documento`, gravado pela `fn_fiscal_conta_titular_gravar` com o documento do produtor). Só números (o CPF com ou sem máscara).
    Contrato sem tomador → conta à parte ("—" com o porquê): nunca entra no total de ninguém. */
export interface ContratoComTomador { id: string; nome: string; tomador: string | null; saldo: Valor }
const soDigitos = (s: string | null | undefined) => (s ?? '').replace(/\D/g, '');
export function dividasDoTomador(contratos: ContratoComTomador[], documentoDoProdutor: string) {
  const doc = soDigitos(documentoDoProdutor);
  const meus = doc ? contratos.filter((c) => soDigitos(c.tomador) === doc) : [];
  const semTomador = contratos.filter((c) => !soDigitos(c.tomador));
  const comSaldo = meus.filter((c) => c.saldo.tem);
  const total: Valor = meus.length === 0 ? { tem: false, porque: 'nenhum contrato com este produtor como tomador' }
    : comSaldo.length < meus.length ? { tem: false, porque: 'há contrato do produtor sem saldo lido: o total não fecha' }
      : { tem: true, valor: Math.round(comSaldo.reduce((s, c) => s + (c.saldo.tem ? c.saldo.valor : 0), 0) * 100) / 100 };
  return { meus, semTomador: semTomador.length, total };
}

/** P5 (Chat 29/11 15:13) — a ENTREGA MANUAL até o F3: o .txt que o contador entregou + o recibo + a data; sem os três, o porquê */
export function podeEntregar(p: { txt: File | null; recibo: File | null; data: string }): { ok: true } | { ok: false; porque: string } {
  if (!p.txt) return { ok: false, porque: 'Suba o .txt do LCDPR que o contador entregou.' };
  if (!p.recibo) return { ok: false, porque: 'Suba o recibo da entrega (PDF ou imagem).' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.data)) return { ok: false, porque: 'Informe a data da entrega.' };
  return { ok: true };
}
/** as linhas do .txt (o LCDPR é um registro por linha; a linha vazia do fim não conta) */
export const linhasDoTxt = (texto: string): number => texto.split(/\r?\n/).filter((l) => l.trim() !== '').length;
/** o caminho no armazenamento de documentos: SEMPRE na pasta do cliente (a função do banco confere) */
export const caminhoDaEntrega = (cliente: string, titular: string, ano: number, papel: 'txt' | 'recibo', nome: string, carimbo: string): string =>
  `${cliente}/lcdpr/${titular}/${ano}/${carimbo}-${papel}-${nome.replace(/[^\w.-]+/g, '_')}`;
