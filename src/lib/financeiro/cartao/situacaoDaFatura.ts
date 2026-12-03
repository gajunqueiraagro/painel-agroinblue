/**
 * CARTAO-FATURA-03 (mock aprovado 30/11, ui-validar/cartao-fatura-03-aprovado.html; ajustes do Chat 08:46/08:48) — a fatura NUMA TABELA SÓ.
 * PURO: lê os grupos da prévia (`gruposDaFatura`) e diz, por linha, a SITUAÇÃO (o ícone, o filtro e a frase do ⓘ), a conta e a fazenda que a
 * linha mostra, a CONTA QUE FECHA da fatura e o PEDIDO ao modal padrão. Nada grava.
 *  · ✓ já lançado (a conta e a fazenda REAIS do lançamento) · ⇄ mover · Δ ajustar · + lançar · − anuidade e desconto se anulam ·
 *    ⇢ pagamento (transferência, casa com o débito no banco);
 *  · lançar, ajustar e mover = o MODAL PADRÃO preenchido pela linha (Chat 08:46: nada na linha, nada em lote): o novo leva conta do cartão,
 *    valor, data da compra (competência), vencimento da fatura, descrição, a sugestão do histórico; o existente abre ELE MESMO com o cartão e
 *    o vencimento da fatura (e o valor da fatura quando a diferença é de valor) — quem grava é o Salvar do modal.
 */
import type { FaturaLida } from './lerFaturaOurocard';
import type { LinhaDoGrupo } from './gruposDaFatura';
import { parcelaDaDescricao as parcelaDoTexto, type LancamentoNoCartao } from './linhasDaFatura';

export type Situacao = 'ja_lancado' | 'mover' | 'ajustar' | 'lancar' | 'anulam' | 'pagamento';
/** os chips do mock, na ordem: "Todas" e um por situação (o anulam conta em "encargos") */
export type Chip = 'todas' | 'ja_lancado' | 'mover' | 'ajustar' | 'lancar' | 'encargos' | 'pagamento';
export const ORDEM_DOS_CHIPS: readonly Chip[] = ['todas', 'ja_lancado', 'mover', 'ajustar', 'lancar', 'encargos', 'pagamento'];
export const ROTULO_DO_CHIP: Record<Chip, string> = {
  todas: 'Todas', ja_lancado: '✓ já lançado', mover: '⇄ mover', ajustar: 'Δ ajustar', lancar: '+ lançar', encargos: 'encargos', pagamento: 'pagamento',
};
export const ICONE: Record<Situacao, string> = { ja_lancado: '✓', mover: '⇄', ajustar: 'Δ', lancar: '+', anulam: '−', pagamento: '⇢' };
/** o rótulo do botão da linha que abre o modal padrão (só as 3 que mudam algo) */
export const GESTO_DO_MODAL: Partial<Record<Situacao, string>> = { lancar: '+ lançar', ajustar: 'Δ ajustar', mover: '⇄ mover' };

const ddmmaaaa = (iso: string | null | undefined) => (iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '—');
const reais = (cent: number) => (cent / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function situacaoDaLinha(x: LinhaDoGrupo): Situacao {
  if (x.gesto === 'transferencia') return 'pagamento';
  if (x.gesto === 'mover') return 'mover';
  if (x.gesto === 'ajustar') return 'ajustar';
  if (x.gesto === 'lancar') return 'lancar';
  return x.grupo === 'encargos' ? 'anulam' : 'ja_lancado';
}
export const chipDaSituacao = (s: Situacao): Exclude<Chip, 'todas'> => (s === 'anulam' ? 'encargos' : s);
/** a linha de encargo a lançar (anuidade sem o desconto, IOF, juros) aparece em "+ lançar" e em "encargos" */
export function passaNoChip(x: LinhaDoGrupo, chip: Chip): boolean {
  if (chip === 'todas') return true;
  const s = situacaoDaLinha(x);
  if (chip === 'encargos') return x.grupo === 'encargos';
  return chipDaSituacao(s) === chip;
}
export function contagemDosChips(linhas: readonly LinhaDoGrupo[]): Record<Chip, number> {
  const c: Record<Chip, number> = { todas: 0, ja_lancado: 0, mover: 0, ajustar: 0, lancar: 0, encargos: 0, pagamento: 0 };
  for (const x of linhas) for (const k of ORDEM_DOS_CHIPS) if (passaNoChip(x, k)) c[k] += 1;
  return c;
}

/** a frase do ⓘ (o mock D: uma frase por situação, com a data e o cartão) */
export function fraseDaLinha(x: LinhaDoGrupo, vencimento: string | null, nomeDaConta: (id: string) => string): string {
  const base = fraseSemAviso(x, vencimento, nomeDaConta);
  return x.avisos?.length ? `${base} Aviso: ${x.avisos.join(' · ')}.` : base;
}
function fraseSemAviso(x: LinhaDoGrupo, vencimento: string | null, nomeDaConta: (id: string) => string): string {
  const s = situacaoDaLinha(x);
  const venc = ddmmaaaa(vencimento);
  const e = x.existente;
  switch (s) {
    case 'ja_lancado':
      return x.grupo === 'parcela_casa' && x.linha.parcela
        ? `Casa com a parcela ${x.linha.parcela.k}/${x.linha.parcela.n} já lançada neste cartão${e ? `, venc. ${ddmmaaaa(e.vencimento)}` : ''}. Nada a fazer.`
        : `Já lançado neste cartão, mesmo valor${e ? `, venc. ${ddmmaaaa(e.vencimento)}` : ''}. Nada a fazer.`;
    case 'mover':
      return `Está lançado em ${e ? nomeDaConta(e.contaId) : 'outra conta'}${e ? ` (venc. ${ddmmaaaa(e.vencimento)})` : ''} — ⇄ mover abre o lançamento com este cartão e o venc. ${venc}.`;
    case 'ajustar':
      return `${x.oQueFaz.replace(/ · ajustar\?$/, '')} — Δ ajustar abre o lançamento com o venc. ${venc}${diferencaDeValor(x) ? ` e o valor da fatura (${reais(x.linha.valorCent)})` : ''}.`;
    case 'lancar':
      return `Não está no sistema: + lançar abre o Novo lançamento neste cartão, venc. ${venc}${x.sugestao ? ` (sugestão: ${x.sugestao.rotulo}, do mesmo estabelecimento em 12 meses)` : ''}.`;
    case 'anulam':
      return 'A anuidade e o desconto dela se anulam: nada a lançar.';
    case 'pagamento':
      return 'Pagamento da fatura = transferência: casa com o débito no banco, nunca é saída.';
  }
}
const diferencaDeValor = (x: LinhaDoGrupo) => !!x.existente && x.existente.valorCent !== Math.abs(x.linha.valorCent);

/** o que a linha mostra em Conta e Fazenda: a REAL do lançamento (✓ ⇄ Δ), a sugestão (+, em azul itálico) ou o que falta */
export interface ContaDaLinha { conta: string; fazenda: string; tom: 'real' | 'sugestao' | 'falta' | 'nenhum' }
export function contaDaLinha(x: LinhaDoGrupo, nomeDoPlano: (id: string) => string | null, nomeDaFazenda: (id: string) => string | null): ContaDaLinha {
  const s = situacaoDaLinha(x);
  if (s === 'pagamento') return { conta: 'Transferência', fazenda: '—', tom: 'nenhum' };
  if (s === 'anulam') return { conta: '—', fazenda: '—', tom: 'nenhum' };
  if (s === 'lancar') {
    if (!x.sugestao) return { conta: 'escolher no modal', fazenda: '—', tom: 'falta' };
    return { conta: x.sugestao.rotulo, fazenda: x.sugestao.fazendaId ? nomeDaFazenda(x.sugestao.fazendaId) ?? '—' : '—', tom: 'sugestao' };
  }
  const e = x.existente;
  return {
    conta: e?.planoContaId ? nomeDoPlano(e.planoContaId) ?? '—' : '—',
    fazenda: e?.fazendaId ? nomeDaFazenda(e.fazendaId) ?? '—' : '—',
    tom: 'real',
  };
}

/** "A conta que fecha": saldo anterior + créditos/pagamentos (−) + compras e encargos (+) = total da fatura */
export interface ContaQueFecha { texto: string; fecha: boolean | null }
export function contaQueFecha(f: Pick<FaturaLida, 'saldoAnteriorCent' | 'totalCent' | 'linhas'>): ContaQueFecha {
  const creditos = f.linhas.filter((l) => l.valorCent < 0).reduce((s, l) => s + l.valorCent, 0);
  const debitos = f.linhas.filter((l) => l.valorCent > 0).reduce((s, l) => s + l.valorCent, 0);
  const anterior = f.saldoAnteriorCent ?? 0;
  const calculado = anterior + creditos + debitos;
  const partes = `anterior ${reais(anterior)} − pagamentos ${reais(-creditos)} + compras ${reais(debitos)} = ${reais(calculado)}`;
  if (f.totalCent == null) return { texto: `${partes} · total da fatura não lido`, fecha: null };
  const fecha = calculado === f.totalCent;
  return { texto: `${partes} · fatura ${reais(f.totalCent)} ${fecha ? '✓ fecha' : `✗ difere ${reais(calculado - f.totalCent)}`}`, fecha };
}

/** o pedido ao MODAL PADRÃO: o Novo preenchido pela linha, ou o lançamento existente aberto com o que a fatura diz */
export type PedidoDoModal =
  | { k: 'novo'; prefill: {
      conta_bancaria_id: string; valor: number; data_competencia: string; data_vencimento?: string; descricao: string; tipo_operacao: string;
      status_transacao: string; forma_pagamento: string; plano_conta_id?: string; fazenda_id?: string } }
  | { k: 'editar'; id: string; mudar: { conta_bancaria_id: string; data_vencimento?: string; valor?: number } };

export function pedidoDoModal(x: LinhaDoGrupo, contaDoCartao: string, vencimento: string | null): PedidoDoModal | null {
  const s = situacaoDaLinha(x);
  if (s === 'lancar') {
    const entrada = x.linha.valorCent < 0;
    return { k: 'novo', prefill: {
      conta_bancaria_id: contaDoCartao, valor: Math.abs(x.linha.valorCent) / 100, data_competencia: x.linha.dataCompra,
      ...(vencimento ? { data_vencimento: vencimento } : {}), descricao: x.linha.descricao, tipo_operacao: entrada ? '1-Entradas' : '2-Saídas',
      status_transacao: 'programado', forma_pagamento: 'Cartão de crédito',
      ...(x.sugestao ? { plano_conta_id: x.sugestao.planoContaId } : {}), ...(x.sugestao?.fazendaId ? { fazenda_id: x.sugestao.fazendaId } : {}),
    } };
  }
  if ((s === 'ajustar' || s === 'mover') && x.existente) {
    return { k: 'editar', id: x.existente.id, mudar: {
      conta_bancaria_id: contaDoCartao, ...(vencimento ? { data_vencimento: vencimento } : {}),
      ...(s === 'ajustar' && diferencaDeValor(x) ? { valor: Math.abs(x.linha.valorCent) / 100 } : {}),
    } };
  }
  return null;
}

/** o rodapé: quantas e o que falta fazer (cada uma pelo modal) */
export function rodapeDaTabela(linhas: readonly LinhaDoGrupo[]): string {
  const c = contagemDosChips(linhas);
  const falta = [c.lancar ? `${c.lancar} lançar` : null, c.ajustar ? `${c.ajustar} ajustar` : null, c.mover ? `${c.mover} mover` : null].filter(Boolean);
  return `${c.todas} linhas · ✓ ${c.ja_lancado} · ${falta.length ? `faltam ${falta.join(' · ')}` : 'nada a fazer'}`;
}

/**
 * CARTAO-FATURA-04 (mock v2 aprovado 01/12 16:00 + a regra do Chat): o "Aplicar os N ajustes" — a LISTA antes de gravar (lançamento ·
 * campo · hoje · fica · por quê). Entra só o Δ ajustar NESTE cartão cuja diferença de valor é ≤ 10% do valor da fatura; acima disso, o
 * "já paga em outra fatura" e o favorecido diferente vão como CONFIRA (o operador decide no detalhe, com os dois lados à vista).
 */
export const LIMITE_DO_LOTE = 0.1;
export interface AjusteDoLote { ordem: number; lancamentoId: string; campo: 'valor' | 'vencimento'; hoje: string; fica: string; porque: string }
export interface LoteDeAjustes { vao: AjusteDoLote[]; confira: { ordem: number; porque: string }[] }

export function loteDeAjustes(linhas: readonly LinhaDoGrupo[], contaDoCartao: string, vencimento: string | null,
  avisosDe: (x: LinhaDoGrupo) => readonly string[] = (x) => x.avisos ?? []): LoteDeAjustes {
  const vao: AjusteDoLote[] = []; const confira: { ordem: number; porque: string }[] = [];
  for (const x of linhas) {
    if (situacaoDaLinha(x) !== 'ajustar' || !x.existente) continue;
    const e = x.existente; const o = x.linha.ordem;
    const fatura = Math.abs(x.linha.valorCent);
    const delta = fatura - e.valorCent;
    if (e.contaId !== contaDoCartao) { confira.push({ ordem: o, porque: 'está em outra conta' }); continue; }
    if (delta !== 0 && Math.abs(delta) > LIMITE_DO_LOTE * fatura) {
      confira.push({ ordem: o, porque: `diferença de ${reais(Math.abs(delta))} (${Math.round((Math.abs(delta) / fatura) * 100)}% do valor) — acima de 10%, confira` });
      continue;
    }
    const pedeConfira = [...avisosDe(x), ...x.oQueFaz.split(' · ')].find((t) => /confira/.test(t));
    if (pedeConfira) { confira.push({ ordem: o, porque: pedeConfira }); continue; }
    if (delta !== 0) vao.push({ ordem: o, lancamentoId: e.id, campo: 'valor', hoje: reais(e.valorCent), fica: reais(fatura), porque: 'o valor da fatura' });
    if (vencimento && e.vencimento !== vencimento) {
      vao.push({ ordem: o, lancamentoId: e.id, campo: 'vencimento', hoje: ddmmaaaa(e.vencimento), fica: ddmmaaaa(vencimento), porque: 'o vencimento desta fatura' });
    }
  }
  return { vao, confira };
}

/* ═══ CARTAO-FATURA-04 · a tabela v2 e o DETALHE (Campo · Fatura · Sistema · ✓/≠) ═══ */

/** a descrição CURTA do lançamento na tabela: sem o "NF 10.025 · " da frente e o " · 6 itens 1/6" do fim (o inteiro vai no title) */
export function descricaoCurta(d: string): string {
  const s = d.replace(/^NF\s+[\d.]+\s*·\s*/i, '').replace(/\s*·\s*\d+\s+itens?\b.*$/i, '').trim();
  return s || d;
}
/** a coluna Δ: o valor com sinal (fatura − sistema), ou "venc." quando só o vencimento difere; nada quando bate */
export function deltaDaLinha(x: LinhaDoGrupo, vencimento: string | null): string {
  const e = x.existente;
  if (!e) return '';
  const d = Math.abs(x.linha.valorCent) - e.valorCent;
  if (d !== 0) return `${d > 0 ? '+' : '−'}${reais(Math.abs(d))}`;
  return vencimento && e.vencimento !== vencimento && situacaoDaLinha(x) !== 'ja_lancado' ? 'venc.' : '';
}
/** a ordem padrão: o que falta fazer primeiro (Δ · ⇄ · +), depois o resto na ordem da fatura */
const PESO: Record<Situacao, number> = { ajustar: 0, mover: 1, lancar: 2, ja_lancado: 3, anulam: 4, pagamento: 5 };
export function emOrdemDeFazer<T extends LinhaDoGrupo>(linhas: readonly T[]): T[] {
  return [...linhas].sort((a, b) => PESO[situacaoDaLinha(a)] - PESO[situacaoDaLinha(b)] || a.linha.ordem - b.linha.ordem);
}

export type Marca = 'igual' | 'difere' | 'sem';
export interface CampoDoDetalhe { campo: string; fatura: string; sistema: string; marca: Marca; nota?: string }
export function camposDoDetalhe(x: LinhaDoGrupo, f: { vencimento: string | null; produto: string | null; finalCartao: string | null }, o: {
  nomeDaConta: (id: string) => string; nomeDoPlano: (id: string) => string | null; nomeDaFazenda: (id: string) => string | null; nf: (s: string) => string;
}): CampoDoDetalhe[] {
  const l = x.linha; const e = x.existente;
  const par = (a: string, b: string): Marca => (!e ? 'sem' : a === b ? 'igual' : 'difere');
  const pf = l.parcela ? `${l.parcela.k}/${l.parcela.n}` : '—';
  const qs = e ? (e.parcela ?? parcelaDoTexto(e.descricao)) : null;
  const ps = qs ? `${qs.k}/${qs.n}` : e ? '—' : '';
  const vf = reais(Math.abs(l.valorCent)); const vs = e ? reais(e.valorCent) : '';
  const d = e ? Math.abs(l.valorCent) - e.valorCent : 0;
  return [
    { campo: 'Data / competência', fatura: ddmmaaaa(l.dataCompra), sistema: e ? ddmmaaaa(e.competencia) : '', marca: par(l.dataCompra, e?.competencia ?? '') },
    { campo: 'Descrição', fatura: l.descricao, sistema: e?.descricao ?? '', marca: 'sem' },
    { campo: 'Fornecedor', fatura: '—', sistema: e ? e.fornecedor ?? '—' : '', marca: 'sem' },
    { campo: 'NF', fatura: '—', sistema: e?.nf ? o.nf(e.nf) : e ? '—' : '', marca: 'sem' },
    { campo: 'Parcela', fatura: pf, sistema: ps, marca: l.parcela ? par(pf, ps) : 'sem' },
    { campo: 'Cartão', fatura: [f.produto, f.finalCartao ? `final ${f.finalCartao}` : null].filter(Boolean).join(' ') || '—', sistema: e ? o.nomeDaConta(e.contaId) : '', marca: 'sem' },
    { campo: 'Vencimento', fatura: ddmmaaaa(f.vencimento), sistema: e ? ddmmaaaa(e.vencimento) : '', marca: par(f.vencimento ?? '', e?.vencimento ?? '') },
    { campo: 'Valor', fatura: vf, sistema: vs, marca: par(vf, vs), ...(d !== 0 && e ? { nota: `${d > 0 ? '+' : '−'}${reais(Math.abs(d))}` } : {}) },
    { campo: 'Conta', fatura: '—', sistema: e?.planoContaId ? o.nomeDoPlano(e.planoContaId) ?? '—' : e ? '—' : '', marca: 'sem' },
    { campo: 'Fazenda', fatura: '—', sistema: e?.fazendaId ? o.nomeDaFazenda(e.fazendaId) ?? '—' : e ? '—' : '', marca: 'sem' },
  ];
}
/** "Escolher outro…": os lançamentos que podem ser o desta linha (o mesmo valor, ou a mesma compra), fora o já escolhido; os deste cartão
 *  e do venc. desta fatura primeiro. Escolher um = abri-lo no MODAL PADRÃO com o cartão, o venc. e o valor da fatura. */
export function outrosCandidatos(x: LinhaDoGrupo, existentes: readonly LancamentoNoCartao[], contaDoCartao: string, vencimento: string | null,
  limite = 8): LancamentoNoCartao[] {
  const v = Math.abs(x.linha.valorCent);
  const palavras = x.linha.descricao.toLowerCase().split(/[^a-z0-9]+/).filter((p) => p.length >= 4);
  const parecido = (e: LancamentoNoCartao) => palavras.some((p) => `${e.descricao} ${e.fornecedor ?? ''}`.toLowerCase().includes(p));
  return existentes.filter((e) => e.id !== x.existente?.id && (e.valorCent === v || parecido(e)))
    .sort((a, b) => Number(b.contaId === contaDoCartao) - Number(a.contaId === contaDoCartao)
      || Number(b.vencimento === vencimento) - Number(a.vencimento === vencimento) || Number(b.valorCent === v) - Number(a.valorCent === v))
    .slice(0, limite);
}
