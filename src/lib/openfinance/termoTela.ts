/**
 * OF-TERMO-01 — as regras de TELA do termo de autorização (o passo "Termo" da TecnoSpeed e a página pública do titular). Puro.
 *   · situacaoDoTermo — UM texto por situação (Chat 13:48: a pendência é sempre "Aguardando o titular"); assinado diz quando e se o nome confere
 *   · contasDoProdutor — só as contas cujo titular é o produtor do pagador (CONTA-TITULAR-LIVRE; o banco recusa as outras)
 *   · tokenDoCaminho / caminhoDoTermo — a página pública "/termo/<token>" (48 hex; o token só existe na tela de quem gerou e no link)
 */

export const CAMINHO_TERMO = '/termo/';
export const FRASE_EMAIL_EM_CONFIGURACAO = 'Envio por e-mail em configuração: por enquanto, gere o link e envie pelo WhatsApp.';

export function tokenDoCaminho(pathname: string): string | null {
  const m = /^\/termo\/([0-9a-f]{48})\/?$/.exec(pathname);
  return m ? m[1] : null;
}
export const caminhoDoTermo = (origem: string, token: string): string => `${origem.replace(/\/$/, '')}${CAMINHO_TERMO}${token}`;

export interface TermoDaLista {
  id: string; canal: 'presencial' | 'link' | 'email'; criado_em: string; expira_em: string;
  aberto_em: string | null; aberturas: number; assinado_em: string | null; nome_confere: boolean | null; substituido_em: string | null;
  contas: number; pdf: boolean;
}

/** a linha da lista do banco (sem cast: cada campo conferido) */
export function termoDaLinha(r: Record<string, unknown>): TermoDaLista | null {
  const s = (v: unknown) => (typeof v === 'string' && v !== '' ? v : null);
  const id = s(r.id); const criado = s(r.criado_em); const expira = s(r.expira_em);
  if (!id || !criado || !expira) return null;
  const canal = r.canal === 'presencial' || r.canal === 'link' || r.canal === 'email' ? r.canal : 'link';
  return { id, canal, criado_em: criado, expira_em: expira, aberto_em: s(r.aberto_em), aberturas: typeof r.aberturas === 'number' ? r.aberturas : 0,
    assinado_em: s(r.assinado_em), nome_confere: typeof r.nome_confere === 'boolean' ? r.nome_confere : null, substituido_em: s(r.substituido_em),
    contas: Array.isArray(r.contas) ? r.contas.length : 0, pdf: !!s(r.pdf_path) };
}

const dataHora = (iso: string) => new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '');

export interface SituacaoDoTermo { rotulo: string; cor: string; titulo: string; vivo: boolean }
/** um texto por situação; "vivo" = ainda pode ser assinado */
export function situacaoDoTermo(t: TermoDaLista, agoraMs: number): SituacaoDoTermo {
  if (t.assinado_em) {
    const nome = t.nome_confere === false ? ' · nome diferente do cadastro' : '';
    return { rotulo: `Assinado ${dataHora(t.assinado_em)}${nome}`, cor: t.nome_confere === false ? 'text-amber-700' : 'text-emerald-700',
      titulo: t.nome_confere === false ? 'O titular digitou um nome diferente do cadastro (o CPF conferiu): o aceite foi gravado assim; confira.' : 'Termo aceito: o link do banco destas contas já pode sair.', vivo: false };
  }
  if (t.substituido_em) return { rotulo: 'Substituído por um mais novo', cor: 'text-muted-foreground', titulo: 'Um termo mais novo foi gerado: este link não vale mais.', vivo: false };
  if (Date.parse(t.expira_em) < agoraMs) return { rotulo: 'Vencido (7 dias)', cor: 'text-muted-foreground', titulo: 'O link vale 7 dias: gere outro.', vivo: false };
  const aberto = t.aberto_em ? ` · aberto ${t.aberturas}×` : '';
  return { rotulo: `Aguardando o titular${t.canal === 'presencial' ? '' : aberto}`, cor: 'text-amber-700',
    titulo: t.canal === 'presencial' ? 'Termo para assinar aqui na tela.' : `Vale até ${dataHora(t.expira_em)}${t.aberto_em ? `; aberto pela primeira vez em ${dataHora(t.aberto_em)}` : ''}.`, vivo: true };
}

export const ROTULO_DO_CANAL: Readonly<Record<TermoDaLista['canal'], string>> = { presencial: 'Aqui na tela', link: 'Link', email: 'E-mail' };

export interface ContaDoCadastro { id: string; nome: string; banco: string | null; agencia: string | null; conta: string | null; titularDocumento: string | null }
/** a conta do cadastro (só corrente) — sem cast */
export function contaDoCadastro(r: Record<string, unknown>): ContaDoCadastro | null {
  const s = (v: unknown) => (typeof v === 'string' && v.trim() !== '' ? v.trim() : null);
  const id = s(r.id); if (!id || r.tipo_conta !== 'cc') return null;
  const numero = s(r.numero_conta); const dig = s(r.conta_digito);
  return { id, nome: s(r.nome_exibicao) ?? s(r.nome_conta) ?? 'Conta', banco: s(r.banco), agencia: s(r.agencia), conta: numero ? `${numero}${dig ? `-${dig}` : ''}` : null,
    titularDocumento: s(r.titular_documento) };
}
const soDigitos = (v: string | null) => (v ?? '').replace(/[^0-9A-Za-z]/g, '').toUpperCase();
/** as contas do PRODUTOR do pagador (titular da conta = ele) e as outras (ficam de fora do termo, com o porquê no title) */
export function contasDoProdutor(contas: readonly ContaDoCadastro[], documento: string | null): { dele: ContaDoCadastro[]; outras: ContaDoCadastro[] } {
  const d = soDigitos(documento);
  const dele = d ? contas.filter(c => soDigitos(c.titularDocumento) === d) : [];
  return { dele, outras: contas.filter(c => !dele.includes(c)) };
}
