/**
 * XML-PRIMEIRO-LOCAL (Gabriel 02/12 17:15) — o XML de uma nota que JÁ TEMOS, pela chave, no banco do cliente (NÃO é a consulta à SEFAZ: sem
 * a trava de 1 h). Ordem: a caixa da Receita (`fiscal_dfe_recebidos.xml`) → a nota importada (`nota_fiscal.xml_original`). A RLS do cliente
 * vale nas duas. Falhou a consulta = `null` (quem chama segue pelo leitor do PDF: nunca pior que antes).
 * `lerNotaDoCliente` = a UMA porta das telas (+ Da nota, Novo da nota, a nota do lançamento, Documentos): o `lerNota` com esta busca.
 */
import { supabase } from '@/integrations/supabase/client';
import { lerNota, type NotaDoArquivo } from '@/lib/financeiro/nfe/lerNota';
import { xmlDaCaixaDaReceita } from '@/lib/fiscal/danfeDasNotasGuardadas';
import { lerDaCaixaCom, type LerArquivoDaCaixa } from '@/lib/financeiro/boleto/lerDaCaixa';

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- idioma documentado: `(supabase as any)` (colunas fora dos tipos gerados)
const db = () => supabase as any;

export async function xmlDaNotaImportada(clienteId: string, chave: string): Promise<ArrayBuffer | null> {
  const { data, error } = await db().from('nota_fiscal').select('xml_original').eq('cliente_id', clienteId).eq('chave_acesso', chave)
    .not('xml_original', 'is', null).limit(1).maybeSingle();
  if (error) { console.error('[xmlLocalDaChave] nota_fiscal', error); return null; }
  const x = data ? Reflect.get(data, 'xml_original') : null;
  return typeof x === 'string' && x.includes('<') ? new TextEncoder().encode(x).buffer : null;
}

export async function xmlLocalDaChave(clienteId: string, chave: string,
  g: { daCaixa?: typeof xmlDaCaixaDaReceita; importada?: typeof xmlDaNotaImportada } = {}): Promise<ArrayBuffer | null> {
  const ch = chave.replace(/\D/g, '');
  if (ch.length !== 44) return null;
  return (await (g.daCaixa ?? xmlDaCaixaDaReceita)(clienteId, ch)) ?? (await (g.importada ?? xmlDaNotaImportada)(clienteId, ch));
}

export function lerNotaDoCliente(bytes: ArrayBuffer, clienteId: string | null | undefined): Promise<NotaDoArquivo> {
  return lerNota(bytes, clienteId ? { xmlLocal: (ch) => xmlLocalDaChave(clienteId, ch) } : {});
}

/** XML-PRIMEIRO na CAIXA (Chat 19:32 item 2): o leitor da Caixa com a busca do XML pela chave neste cliente (o leitor puro fica igual na Lambda) */
export const lerDaCaixaDoCliente = (clienteId: string): LerArquivoDaCaixa => lerDaCaixaCom(undefined, (ch) => xmlLocalDaChave(clienteId, ch));
