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
export interface ContaTecnoSpeed { id: string; rotulo: string; tipo: 'BANK' | 'CREDIT'; estado: string | null; desde: string | null }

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
    return [{ id, rotulo, tipo, estado: texto(l, 'status_of'), desde: texto(l, 'criado_em') }];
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
  if (['ACTIVE', 'ATIVO', 'ENABLED', 'AUTHORIZED'].includes(e)) return { rotulo: 'ativo', cor: 'text-emerald-700' };
  if (['PENDING', 'PENDENTE', 'WAITING', 'AWAITING_AUTHORIZATION', 'PENDING_ACTIVATION'].includes(e)) return { rotulo: 'esperando o titular', cor: 'text-amber-700' };
  if (['REVOKED', 'REVOGADO', 'EXPIRED', 'EXPIRADO', 'ERROR', 'FAILED', 'INACTIVE'].includes(e)) return { rotulo: e.toLowerCase(), cor: 'text-rose-700' };
  return { rotulo: e.toLowerCase(), cor: 'text-muted-foreground' };
}
