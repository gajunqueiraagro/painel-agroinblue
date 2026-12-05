/**
 * OF-TELA-ORDEM-01 (mock v1 aprovado, Gabriel 05/12) — as regras PURAS do modal único "Bancos conectados · TecnoSpeed": o TITULAR no topo e
 * os 5 passos NA ORDEM REAL (1 Contas do titular · 2 Termo · 3 Cadastro na TecnoSpeed · 4 Chave · 5 Contas no banco), cada um com o estado
 * (feito / a fazer / bloqueado) e a frase do porquê. A tela só desenha; nada aqui fala com o banco.
 *   · faltasDoCadastro — o que falta na ficha do produtor para o pagador (a TecnoSpeed exige o endereço inteiro); nada se digita no modal
 *   · pagadorDoTitular — o pagador vivo do cliente é DESTE titular, de outro, ligável (mesmo documento, sem titular) ou não existe
 *   · contaParaTecnoSpeed — a conta do CADASTRO no formato da borda (código do banco pelo `bancos_referencia`, agência e dígito separados)
 *   · contasNoBanco / estadoDosPassos / passoAberto
 */
import { estadoTecnoSpeed } from '@/lib/openfinance/openfinanceNaLinha';

export type EstadoDoPasso = 'feito' | 'a_fazer' | 'bloqueado';
export interface Passo { n: 1 | 2 | 3 | 4 | 5; titulo: string; estado: EstadoDoPasso; frase: string }

export interface TitularDoOF {
  id: string; nome: string; documento: string; rua: string | null; numero: string | null; bairro: string | null; municipio: string | null;
  uf: string | null; cep: string | null; ibge: string | null; repNome: string | null; repCpf: string | null; repCargo: string | null;
}
export const ehPJ = (t: Pick<TitularDoOF, 'documento'>): boolean => t.documento.replace(/\D/g, '').length === 14;

const s = (v: unknown): string | null => (typeof v === 'string' && v.trim() !== '' ? v.trim() : null);
/** a linha de `fiscal_titulares` (sem cast: cada campo conferido); inativo ou sem id/nome = nulo */
export function titularDaLinha(r: Record<string, unknown>): TitularDoOF | null {
  const id = s(r.id); const nome = s(r.nome);
  if (!id || !nome || r.ativo === false) return null;
  return { id, nome, documento: (s(r.documento) ?? '').replace(/\D/g, ''), rua: s(r.endereco), numero: s(r.numero), bairro: s(r.bairro), municipio: s(r.municipio),
    uf: s(r.uf), cep: s(r.cep), ibge: s(r.cod_municipio_ibge), repNome: s(r.rep_nome), repCpf: s(r.rep_cpf), repCargo: s(r.rep_cargo) };
}

/** o que falta na ficha para cadastrar o pagador (a mesma lista que a borda exige: rua, número, bairro, cidade, UF, CEP de 8) */
export function faltasDoCadastro(t: TitularDoOF): string[] {
  const f: string[] = [];
  const doc = t.documento.replace(/\D/g, '');
  if (doc.length !== 11 && doc.length !== 14) f.push('CPF/CNPJ');
  if (!t.rua) f.push('endereço');
  if (!t.numero) f.push('número');
  if (!t.bairro) f.push('bairro');
  if (!t.municipio) f.push('município');
  if (!t.uf || !/^[A-Za-z]{2}$/.test(t.uf)) f.push('UF');
  if ((t.cep ?? '').replace(/\D/g, '').length !== 8) f.push('CEP');
  return f;
}
/** o pedido da borda (`acao: 'pagador'`) montado da ficha — nulo quando falta algo */
export function pedidoDoPagador(t: TitularDoOF): { nome: string; documento: string; endereco: Record<string, string> } | null {
  if (faltasDoCadastro(t).length) return null;
  return { nome: t.nome, documento: t.documento, endereco: { rua: t.rua ?? '', numero: t.numero ?? '', bairro: t.bairro ?? '', cidade: t.municipio ?? '',
    uf: (t.uf ?? '').toUpperCase(), cep: (t.cep ?? '').replace(/\D/g, '') } };
}

export interface PagadorDoOF { id: string; titularId: string | null; documentoTipo: string | null; final4: string | null; cadastradoEm: string | null; chaveEm: string | null; ambiente: string | null; nome: string }
export function pagadorDaLinha(r: Record<string, unknown>): PagadorDoOF | null {
  const id = s(r.id); if (!id) return null;
  return { id, titularId: s(r.titular_id), documentoTipo: s(r.documento_tipo), final4: s(r.documento_final4), cadastradoEm: s(r.payer_cadastrado_em),
    chaveEm: s(r.operational_cadastrada_em), ambiente: s(r.ambiente), nome: s(r.nome) ?? '' };
}
export type SituacaoDoPagador =
  | { tipo: 'deste'; pagador: PagadorDoOF }
  | { tipo: 'ligar'; pagador: PagadorDoOF }
  | { tipo: 'de_outro'; pagador: PagadorDoOF; nomeDoOutro: string }
  | { tipo: 'nenhum' };
/** hoje há UM pagador vivo por cliente e ambiente (ux_openfinance_pagadores_vivo): ele é deste titular, de outro, ou ligável pelo documento */
export function pagadorDoTitular(t: TitularDoOF, pagadores: readonly PagadorDoOF[], titulares: readonly TitularDoOF[]): SituacaoDoPagador {
  const g = pagadores[0];
  if (!g) return { tipo: 'nenhum' };
  if (g.titularId === t.id) return { tipo: 'deste', pagador: g };
  const tipo = ehPJ(t) ? 'cnpj' : 'cpf';
  if (!g.titularId && (g.documentoTipo ?? '').toLowerCase() === tipo && g.final4 === t.documento.slice(-4)) return { tipo: 'ligar', pagador: g };
  return { tipo: 'de_outro', pagador: g, nomeDoOutro: titulares.find(x => x.id === g.titularId)?.nome ?? g.nome ?? 'outro titular' };
}

export interface ContaDoTitular { id: string; nome: string; banco: string | null; agencia: string | null; numero: string | null; digito: string | null; fazendaId: string | null; titularDocumento: string }
/** a conta CORRENTE ativa do cadastro (só corrente: o Open Finance da TecnoSpeed lê conta) */
export function contaDaLinha(r: Record<string, unknown>): ContaDoTitular | null {
  const id = s(r.id); if (!id || r.tipo_conta !== 'cc') return null;
  return { id, nome: s(r.nome_exibicao) ?? s(r.nome_conta) ?? 'Conta', banco: s(r.banco), agencia: s(r.agencia), numero: s(r.numero_conta), digito: s(r.conta_digito),
    fazendaId: s(r.fazenda_id), titularDocumento: (s(r.titular_documento) ?? '').replace(/[^0-9A-Za-z]/g, '').toUpperCase() };
}
/** só as contas cujo titular é ESTE (as de outro titular não aparecem; quantas são vai na frase) */
export function contasDoTitular(contas: readonly ContaDoTitular[], t: TitularDoOF | null): { dele: ContaDoTitular[]; deOutros: number } {
  if (!t || !t.documento) return { dele: [], deOutros: contas.length };
  const doc = t.documento.toUpperCase();
  const dele = contas.filter(c => c.titularDocumento === doc);
  return { dele, deOutros: contas.length - dele.length };
}
export const contaComDigito = (c: Pick<ContaDoTitular, 'numero' | 'digito'>): string => (c.numero ? `${c.numero}${c.digito ? `-${c.digito}` : ''}` : '—');

export interface BancoDaReferencia { codigo_banco: string; nome_curto: string; nome_banco?: string | null }
/** a conta do cadastro no formato da borda (`acao: 'conta'`): o código de 3 dígitos vem do `bancos_referencia` pelo nome curto */
export function contaParaTecnoSpeed(c: ContaDoTitular, bancos: readonly BancoDaReferencia[]):
  { ok: true; banco: string; agencia: string; agenciaDigito: string | null; conta: string; contaDigito: string | null } | { ok: false; falta: string } {
  const nome = (c.banco ?? '').trim();
  const ref = /^\d{3}$/.test(nome) ? { codigo_banco: nome } : bancos.find(b => b.nome_curto === nome);
  if (!ref || !/^\d{3}$/.test(ref.codigo_banco) || ref.codigo_banco === '000') return { ok: false, falta: 'o banco da conta (Cadastros › Contas bancárias)' };
  const [ag, agDig] = (c.agencia ?? '').split('-').map(x => x.replace(/\D/g, ''));
  if (!ag) return { ok: false, falta: 'a agência da conta' };
  let numero = (c.numero ?? '').replace(/\D/g, ''); let dig = (c.digito ?? '').replace(/\D/g, '') || null;
  if (!dig && /-\w$/.test(c.numero ?? '')) { const p = (c.numero ?? '').split('-'); numero = p[0].replace(/\D/g, ''); dig = p[1] ?? null; }
  if (!numero) return { ok: false, falta: 'o número da conta' };
  return { ok: true, banco: ref.codigo_banco, agencia: ag, agenciaDigito: agDig || null, conta: numero, contaDigito: dig };
}
export const nomeDoBanco = (c: Pick<ContaDoTitular, 'banco'>, bancos: readonly BancoDaReferencia[]): string => {
  const ref = bancos.find(b => b.nome_curto === c.banco || b.codigo_banco === c.banco);
  return ref ? `${ref.codigo_banco} · ${ref.nome_curto}` : c.banco ?? '—';
};

export interface TermoDoTitular { id: string; titularId: string | null; canal: string; criadoEm: string; expiraEm: string; abertoEm: string | null; aberturas: number;
  assinadoEm: string | null; nomeConfere: boolean | null; substituidoEm: string | null; contasIds: string[]; nContas: number; pdf: boolean }
export function termoDaLinhaDoTitular(r: Record<string, unknown>): TermoDoTitular | null {
  const id = s(r.id); const criado = s(r.criado_em); const expira = s(r.expira_em);
  if (!id || !criado || !expira) return null;
  const contas = Array.isArray(r.contas) ? r.contas : [];
  const ids = contas.flatMap((c: unknown) => (c && typeof c === 'object' && typeof Reflect.get(c, 'conta_bancaria_id') === 'string' ? [String(Reflect.get(c, 'conta_bancaria_id'))] : []));
  return { id, titularId: s(r.titular_id), canal: s(r.canal) ?? 'link', criadoEm: criado, expiraEm: expira, abertoEm: s(r.aberto_em), aberturas: typeof r.aberturas === 'number' ? r.aberturas : 0,
    assinadoEm: s(r.assinado_em), nomeConfere: typeof r.nome_confere === 'boolean' ? r.nome_confere : null, substituidoEm: s(r.substituido_em),
    contasIds: ids, nContas: contas.length, pdf: !!s(r.pdf_path) };
}
/** o termo assinado mais novo do titular, o aberto (vivo) e as contas liberadas (a união das contas dos termos assinados) */
export function termosDoTitular(termos: readonly TermoDoTitular[], titularId: string | null, agoraMs: number) {
  const dele = termos.filter(t => t.titularId === titularId).sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
  const assinados = dele.filter(t => t.assinadoEm);
  const aberto = dele.find(t => !t.assinadoEm && !t.substituidoEm && Date.parse(t.expiraEm) >= agoraMs) ?? null;
  return { lista: dele, assinado: assinados[0] ?? null, aberto, liberadas: [...new Set(assinados.flatMap(t => t.contasIds))] };
}

export interface PermitidaDoOF { id: string; contaBancariaId: string | null; estado: string | null; consultadoEm: string | null; tipo: string | null }
export function permitidaDaLinha(r: Record<string, unknown>): PermitidaDoOF | null {
  const id = s(r.id); if (!id) return null;
  return { id, contaBancariaId: s(r.conta_bancaria_id), estado: s(r.status_of), consultadoEm: s(r.status_em), tipo: s(r.tipo) };
}
export type EstadoNoBanco = 'ativo' | 'aguardando' | 'erro' | 'a_criar';
export interface LinhaNoBanco { conta: ContaDoTitular; permitida: PermitidaDoOF | null; estado: EstadoNoBanco }
/** as contas do termo assinado × as contas criadas na TecnoSpeed (BANK, pela conta do sistema) */
export function contasNoBanco(contas: readonly ContaDoTitular[], liberadas: readonly string[], permitidas: readonly PermitidaDoOF[]): LinhaNoBanco[] {
  return contas.filter(c => liberadas.includes(c.id)).map(c => {
    const p = permitidas.find(x => x.contaBancariaId === c.id && (x.tipo ?? 'BANK') === 'BANK') ?? null;
    return { conta: c, permitida: p, estado: p ? estadoTecnoSpeed(p.estado) : 'a_criar' };
  });
}
export const ROTULO_NO_BANCO: Readonly<Record<EstadoNoBanco, { rotulo: string; cor: string }>> = {
  ativo: { rotulo: 'Ativo · extrato chegando', cor: 'text-emerald-700' },
  aguardando: { rotulo: 'Aguardando o titular', cor: 'text-amber-700' },
  erro: { rotulo: 'Recusada pelo banco', cor: 'text-rose-700' },
  a_criar: { rotulo: 'Ainda não criada', cor: 'text-muted-foreground' },
};

/** o número com a palavra no singular ou no plural (nunca "(s)"): 1 conta · 10 contas */
export const plural = (n: number, um: string, varios: string): string => `${n} ${n === 1 ? um : varios}`;
/** de quem são as contas: "da empresa" (PJ) ou "do titular" (PF — o cadastro não diz o gênero, e o nome não decide) */
export const doTitular = (t: Pick<TitularDoOF, 'documento'> | null): string => (t && ehPJ(t) ? 'da empresa' : 'do titular');
const dataHora = (iso: string) => new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '');
const AMB: Readonly<Record<string, string>> = { producao: 'produção', homologacao: 'homologação' };

export interface EntradaDosPassos {
  titular: TitularDoOF | null; nDele: number; nMarcadas: number;
  assinado: TermoDoTitular | null; aberto: TermoDoTitular | null;
  pagador: SituacaoDoPagador; faltas: readonly string[]; linhas: readonly LinhaNoBanco[];
}
/** os 5 passos na ordem real, com o estado e a frase do porquê (bloqueado sempre diz o que falta antes) */
export function estadoDosPassos(e: EntradaDosPassos): Passo[] {
  const { titular, assinado, aberto, pagador } = e;
  const p1: Passo = !titular ? { n: 1, titulo: 'Contas do titular', estado: 'bloqueado', frase: 'Escolha o titular no topo.' }
    : assinado ? { n: 1, titulo: 'Contas do titular', estado: 'feito', frase: `${plural(assinado.nContas, 'conta', 'contas')} no termo assinado` }
    /* o termo já foi preparado (link enviado / assinar aqui): as contas estão escolhidas — o passo 1 está feito e o 2 abre */
    : aberto ? { n: 1, titulo: 'Contas do titular', estado: 'feito', frase: `${plural(aberto.nContas, 'conta', 'contas')} no termo enviado` }
    : e.nDele === 0 ? { n: 1, titulo: 'Contas do titular', estado: 'a_fazer', frase: 'Nenhuma conta corrente tem este titular: escolha o titular em Cadastros › Contas bancárias.' }
    : { n: 1, titulo: 'Contas do titular', estado: 'a_fazer', frase: e.nMarcadas ? `${plural(e.nMarcadas, 'marcada', 'marcadas')} de ${plural(e.nDele, 'conta', 'contas')} para o termo.`
      : `Marque as contas que entram no termo (${plural(e.nDele, 'conta', 'contas')} ${doTitular(titular)}).` };
  const p2: Passo = assinado ? { n: 2, titulo: 'Termo de autorização', estado: 'feito', frase: `Assinado ${dataHora(assinado.assinadoEm ?? '')}${assinado.nomeConfere === false ? ' · nome diferente do cadastro' : ' · nome confere'}` }
    : aberto ? { n: 2, titulo: 'Termo de autorização', estado: 'a_fazer', frase: `Aguardando o titular assinar (vale até ${dataHora(aberto.expiraEm)}).` }
    : !titular || e.nMarcadas === 0 ? { n: 2, titulo: 'Termo de autorização', estado: 'bloqueado', frase: 'Marque as contas no passo 1.' }
    : { n: 2, titulo: 'Termo de autorização', estado: 'a_fazer', frase: 'Gere o link (WhatsApp) ou assine aqui com o titular.' };
  const p3: Passo = pagador.tipo === 'deste' && pagador.pagador.cadastradoEm ? { n: 3, titulo: 'Cadastro na TecnoSpeed (pagador)', estado: 'feito', frase: `Cadastrado ${dataHora(pagador.pagador.cadastradoEm)}` }
    : !assinado ? { n: 3, titulo: 'Cadastro na TecnoSpeed (pagador)', estado: 'bloqueado', frase: 'Bloqueado: o termo ainda não foi assinado.' }
    : pagador.tipo === 'de_outro' ? { n: 3, titulo: 'Cadastro na TecnoSpeed (pagador)', estado: 'bloqueado', frase: `Este cliente já tem o pagador de ${pagador.nomeDoOutro} (hoje é um por cliente).` }
    : pagador.tipo === 'ligar' ? { n: 3, titulo: 'Cadastro na TecnoSpeed (pagador)', estado: 'a_fazer', frase: 'O pagador deste documento já existe na TecnoSpeed: ligue a este titular.' }
    : e.faltas.length ? { n: 3, titulo: 'Cadastro na TecnoSpeed (pagador)', estado: 'a_fazer', frase: `Falta no cadastro: ${e.faltas.join(', ')}.` }
    : { n: 3, titulo: 'Cadastro na TecnoSpeed (pagador)', estado: 'a_fazer', frase: 'Os dados vêm do cadastro do produtor: nada se digita aqui.' };
  const chaveEm = pagador.tipo === 'deste' ? pagador.pagador.chaveEm : null;
  const p4: Passo = chaveEm && p3.estado === 'feito' ? { n: 4, titulo: 'Chave da TecnoSpeed', estado: 'feito', frase: `Cadastrada ${dataHora(chaveEm)}${pagador.tipo === 'deste' && pagador.pagador.ambiente ? ` · ${AMB[pagador.pagador.ambiente] ?? pagador.pagador.ambiente}` : ''}` }
    : p3.estado !== 'feito' ? { n: 4, titulo: 'Chave da TecnoSpeed', estado: 'bloqueado', frase: 'Bloqueado: falta o cadastro na TecnoSpeed (passo 3).' }
    : { n: 4, titulo: 'Chave da TecnoSpeed', estado: 'a_fazer', frase: 'Gere a chave operational deste pagador no Portal da TecnoSpeed e cole aqui.' };
  const n = (x: EstadoNoBanco) => e.linhas.filter(l => l.estado === x).length;
  const resumo = [plural(n('ativo'), 'ativa', 'ativas'), n('aguardando') && `${n('aguardando')} aguardando o titular`, n('erro') && plural(n('erro'), 'recusada', 'recusadas'), n('a_criar') && `${n('a_criar')} a criar`].filter(Boolean).join(' · ');
  const p5: Passo = p4.estado !== 'feito' ? { n: 5, titulo: 'Contas no banco', estado: 'bloqueado', frase: 'Bloqueado: falta a chave (passo 4).' }
    : e.linhas.length > 0 && n('ativo') === e.linhas.length ? { n: 5, titulo: 'Contas no banco', estado: 'feito', frase: resumo }
    : { n: 5, titulo: 'Contas no banco', estado: 'a_fazer', frase: e.linhas.length ? resumo : 'Nenhuma conta do termo assinado.' };
  return [p1, p2, p3, p4, p5];
}
/** o passo que abre: o 1º "a fazer"; tudo feito = o 5 (as contas no banco) */
export function passoAberto(passos: readonly Passo[]): Passo['n'] {
  return passos.find(p => p.estado === 'a_fazer')?.n ?? 5;
}
