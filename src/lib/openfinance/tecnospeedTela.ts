import { estadoTecnoSpeed } from '@/lib/openfinance/openfinanceNaLinha';
/**
 * OF-TECNOSPEED-F5 — as frases e leituras da tela "TecnoSpeed do cliente" (puras; a tela só liga). Nenhum segredo passa por aqui: do
 * pagador vêm o nome, o FINAL do documento e QUANDO/POR QUEM a chave foi cadastrada.
 */
export type AmbienteTela = 'producao' | 'homologacao';
export const ROTULO_DO_AMBIENTE: Record<AmbienteTela, string> = { producao: 'produção', homologacao: 'homologação' };

export interface PagadorTecnoSpeed {
  id: string; ambiente: AmbienteTela; nome: string; documento: string; cadastradoEm: string | null;
  operational_cadastrada_em: string | null; operationalPor: string | null;
}
export interface ContaTecnoSpeed { id: string; rotulo: string; tipo: 'BANK' | 'CREDIT'; estado: string | null; desde: string | null; consultadoEm?: string | null }

const texto = (o: object, k: string): string | null => { const v = Reflect.get(o, k); return typeof v === 'string' && v ? v : null; };

export function pagadoresDaTecnoSpeed(dados: unknown): PagadorTecnoSpeed[] {
  if (!Array.isArray(dados)) return [];
  return dados.flatMap((l): PagadorTecnoSpeed[] => {
    if (!l || typeof l !== 'object') return [];
    const id = texto(l, 'id'); const amb = texto(l, 'ambiente'); const nome = texto(l, 'nome');
    if (!id || !nome || (amb !== 'producao' && amb !== 'homologacao')) return [];
    const tipo = texto(l, 'documento_tipo') === 'cnpj' ? 'CNPJ' : 'CPF';
    const fim = texto(l, 'documento_final4');
    return [{ id, ambiente: amb, nome, documento: fim ? `${tipo} final ${fim}` : tipo, cadastradoEm: texto(l, 'payer_cadastrado_em'),
      operational_cadastrada_em: texto(l, 'operational_cadastrada_em'), operationalPor: texto(l, 'operational_por') }];
  });
}

export function contasDaTecnoSpeed(dados: unknown): ContaTecnoSpeed[] {
  if (!Array.isArray(dados)) return [];
  return dados.flatMap((l): ContaTecnoSpeed[] => {
    if (!l || typeof l !== 'object') return [];
    const id = texto(l, 'id'); const rotulo = texto(l, 'rotulo'); const tipo = texto(l, 'tipo');
    if (!id || !rotulo || (tipo !== 'BANK' && tipo !== 'CREDIT')) return [];
    return [{ id, rotulo, tipo, estado: texto(l, 'status_of'), desde: texto(l, 'criado_em'), consultadoEm: texto(l, 'status_em') }];
  });
}

const dataHora = (iso: string) => new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '');

/** "chave cadastrada em DD/MM/AAAA HH:MM · produção" — nunca o valor (o banco nem o tem) */
export function fraseDaChave(p: PagadorTecnoSpeed | null): string {
  if (!p) return 'Sem pagador: cadastre o pagador antes da chave.';
  if (!p.operational_cadastrada_em) return `Sem chave neste ambiente (${ROTULO_DO_AMBIENTE[p.ambiente]}): gere a operational no Portal e cadastre aqui.`;
  return `Chave cadastrada em ${dataHora(p.operational_cadastrada_em)} · ${ROTULO_DO_AMBIENTE[p.ambiente]}`;
}

/** o estado do Open Finance da conta em palavras e cor (o que a TecnoSpeed devolve; desconhecido = como veio) */
export function rotuloDoEstado(estado: string | null): { rotulo: string; cor: string } {
  const e = (estado ?? '').toUpperCase();
  if (!e) return { rotulo: '—', cor: 'text-muted-foreground' };
  /* OF URGENTE 04/12 12:37: a TecnoSpeed diz "PENDENTE_ATIVACAO" (português) e a aba mostrava cru — a MESMA regra da coluna de Contas
     (`estadoTecnoSpeed`): ativo · aguardando o titular · o resto é erro com o próprio estado */
  const st = estadoTecnoSpeed(e);
  if (st === 'ativo' || ['ENABLED', 'AUTHORIZED'].includes(e)) return { rotulo: 'ativo', cor: 'text-emerald-700' };
  if (st === 'aguardando' || e === 'AWAITING_AUTHORIZATION') return { rotulo: 'aguardando o titular', cor: 'text-amber-700' };
  return { rotulo: e.toLowerCase().replace(/_/g, ' '), cor: 'text-rose-700' };
}

/* ─── OF-F5 BUG 04/12 09:48 — o Chrome AUTOPREENCHEU a chave com o LOGIN do usuário (e-mail + a senha salva). A chave da TecnoSpeed nunca
 * se parece com um login: Client ID sem "@" e sem espaço, Client Secret longo. Parecer login = recusa ANTES de cifrar/enviar (nada sai). ─── */
/** o Client Secret de verdade é longo; senha pessoal costuma ser curta (a do caso tinha 7) */
export const MINIMO_DO_SECRET = 16;
export const FRASE_PARECE_LOGIN = 'Isso parece o seu login (o navegador pode ter preenchido sozinho). Cole o Client ID do Portal da TecnoSpeed.';
export const FRASE_SECRET_CURTO = `O Client Secret do Portal é longo (${MINIMO_DO_SECRET}+ caracteres): isso parece uma senha pessoal. Cole o Client Secret da aplicação Operational.`;
export const FRASE_AUTOPREENCHIDO = 'O navegador preencheu estes campos sozinho. Apague e COLE o Client ID e o Client Secret do Portal.';

/** a recusa da chave antes de sair do navegador (nulo = pode cifrar e enviar) */
export function recusaDaChave(o: { clientId: string; clientSecret: string; emailDoLogin: string | null; autopreenchido: boolean }): string | null {
  const id = o.clientId.trim(); const segredo = o.clientSecret.trim();
  if (o.autopreenchido) return FRASE_AUTOPREENCHIDO;
  if (id.includes('@') || /\s/.test(id) || (o.emailDoLogin && id.toLowerCase() === o.emailDoLogin.trim().toLowerCase())) return FRASE_PARECE_LOGIN;
  if (segredo.length < MINIMO_DO_SECRET) return FRASE_SECRET_CURTO;
  return null;
}

/** o campo foi preenchido SOZINHO pelo navegador? (`:autofill`, ou `:-webkit-autofill` no Chrome/Safari). Um motor que diz "sim" até para um
 *  campo vazio recém-criado não é confiável (o jsdom diz) — aí não se usa; o motor que não conhece a pseudo-classe lança e conta como "não". */
type ComMatches = { matches: (seletor: string) => boolean };
export function autopreenchidoPeloNavegador(el: ComMatches | null, criar: () => ComMatches = () => document.createElement('input')): boolean {
  if (!el) return false;
  for (const sel of [':autofill', ':-webkit-autofill']) {
    try { if (criar().matches(sel)) continue; if (el.matches(sel)) return true; } catch { /* desconhecida neste navegador */ }
  }
  return false;
}
