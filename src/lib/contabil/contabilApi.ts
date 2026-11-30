/** CONTADOR-CONTATOS-01 — a porta do banco do escritório e dos contatos (injetável no teste e na bancada). */
import { supabase } from '@/integrations/supabase/client';
import { areasDoBanco, contatosDoBanco, escritorioDoBanco, type DadosContabil } from './contabil';

export type ResultadoContabil<T> = { ok: true; dados: T } | { ok: false; erro: string };
export interface ContabilApi {
  ler: (clienteId: string) => Promise<ResultadoContabil<DadosContabil>>;
  gravarEscritorio: (clienteId: string, dados: Record<string, unknown>, simular: boolean) => Promise<ResultadoContabil<true>>;
  gravarContato: (clienteId: string, id: string | null, dados: Record<string, unknown>, simular: boolean) => Promise<ResultadoContabil<true>>;
}

/** a mensagem do banco que já é frase (as RAISE das RPCs) passa; o resto vira frase pronta (o texto vai ao console) */
export function fraseDoErroContabil(e: { message?: string; code?: string } | null): string {
  if (!e) return 'Não consegui falar com o banco. Tente de novo.';
  if (e.code === '42501') return 'Você não tem acesso a este cliente.';
  const m = e.message ?? '';
  if (/^(Informe|CNPJ|E-mail|Telefone|Área desconhecida|Contato não encontrado|Só a equipe)/.test(m)) return m;
  console.error('[contabilidade]', e);
  return 'Não consegui gravar. Tente de novo.';
}

export const contabilApi: ContabilApi = {
  async ler(clienteId) {
    const [esc, con, ar] = await Promise.all([
      (supabase as any).from('fiscal_contador').select('nome, documento, crc, email, fone, cidade, uf').eq('cliente_id', clienteId).is('substituida_em', null).maybeSingle(),
      (supabase as any).from('contabil_contatos').select('id, nome, email, fone, areas, ativo').eq('cliente_id', clienteId),
      (supabase as any).from('contabil_areas').select('codigo, rotulo, ordem, ativo'),
    ]);
    const erro = esc.error ?? con.error ?? ar.error;
    if (erro) { console.error('[contabilidade] ler', erro); return { ok: false, erro: 'Não consegui ler o escritório de contabilidade. Tente de novo.' }; }
    return { ok: true, dados: { escritorio: escritorioDoBanco(esc.data), contatos: contatosDoBanco(con.data), areas: areasDoBanco(ar.data) } };
  },
  async gravarEscritorio(clienteId, dados, simular) {
    const { error } = await (supabase as any).rpc('fn_fiscal_contador_gravar', { p_cliente_id: clienteId, p_dados: dados, p_simular: simular });
    return error ? { ok: false, erro: fraseDoErroContabil(error) } : { ok: true, dados: true };
  },
  async gravarContato(clienteId, id, dados, simular) {
    const { error } = await (supabase as any).rpc('fn_contabil_contato_gravar', { p_cliente_id: clienteId, p_id: id, p_dados: dados, p_simular: simular });
    return error ? { ok: false, erro: fraseDoErroContabil(error) } : { ok: true, dados: true };
  },
};
