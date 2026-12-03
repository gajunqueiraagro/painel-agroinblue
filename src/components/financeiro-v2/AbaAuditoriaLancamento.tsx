/**
 * A ABA AUDITORIA DO LANÇAMENTO — PR-FIN-AUDIT-01.
 *
 * ⚠ LÊ AO ABRIR A ABA, NÃO AO ABRIR O MODAL. São 41.241 eventos de lançamento e 5.004 de
 * conciliação no proto — medido em 09/09/2026. Quem abre o modal para corrigir um valor não
 * deve pagar por uma trilha que não vai ler.
 *
 * ⚠ DUAS TRILHAS, UMA LISTA. `audit_log` guarda o que mudou no lançamento e
 * `conciliacao_audit_log` guarda o que aconteceu entre ele e o extrato. Separá-las em duas
 * listas obrigaria o operador a intercalar datas de cabeça para entender que o valor mudou
 * DEPOIS da conciliação — que é justamente a pergunta que ele veio fazer.
 *
 * ⚠ A CRIAÇÃO: desde o AUDIT-SEG-01 (20/10) o gatilho grava o "criou" no `audit_log`, e é ELE que a trilha mostra (P116 — a linha
 * montada do próprio registro duplicava: "06:12 criou" e "06:12 criou PRODUCE… 1/4"). Só o lançamento antigo, sem esse evento,
 * ganha a linha montada do registro (`created_by`/`created_at`).
 * ⚠ P116 — A COLUNA DO AUTOR APARECE SEMPRE (`autorSempre`), e a gravação sem mudança (só campo interno) não aparece nem conta.
 *
 * ⚠ O NOME DO AUTOR TEM UMA FONTE (ACESSOS-PERFIL-01): `fn_nomes_dos_autores(cliente, ids)` — perfil, login ou "usuário
 * removido". O "nome da sessão" saiu. AUTOR NULO NÃO É "sistema" POR CONTA DA TELA: "sistema · <via>" quando o evento diz
 * por onde entrou (a coluna `via` do `audit_log`, AUDIT-SEG-01), senão "autor não registrado". A coluna `via` pode ainda não
 * existir no banco: a leitura tenta com ela e, sem ela, lê de novo sem.
 */
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useCliente } from '@/contexts/ClienteContext';
import { TabelaDeAuditoria } from '@/components/ui/tabela-de-auditoria';
import { agruparNoMinuto, eventoDaConciliacao, eventoDoLancamento, type EventoDaTrilha, type LinhaDaTrilha } from '@/lib/auditoria/linhasDaTrilha';
import { buscarNomesDosAutores } from '@/hooks/useNomesDosAutores';
import { autorNaTrilha, mapaDosNomes, type NomeDoAutor } from '@/lib/acessos/nomesDosAutores';
import { type CatalogosAuditoria } from '@/v2/lib/auditoriaLancamento';

interface Props {
  lancamentoId: string | null;
  criadoPor: string | null;
  criadoEm: string | null;
  descricao: string | null;
  catalogos: CatalogosAuditoria;
}

interface LinhaAudit {
  id: string; acao: string; usuario_id: string | null; created_at: string;
  dados_anteriores: unknown; dados_novos: unknown; via?: string | null;
}
const COLUNAS_AUDIT = 'id, acao, usuario_id, created_at, dados_anteriores, dados_novos';
/* "coluna nao existe" (Postgres 42703 / PostgREST PGRST204): a `via` ainda nao chegou ao banco. */
const semColuna = (e: unknown) => e != null && typeof e === 'object'
  && ['42703', 'PGRST204'].includes(String(Reflect.get(e, 'code') ?? ''));
interface LinhaConcil {
  id: string; acao: string; actor_user_id: string | null; created_at: string;
  extrato_id: string | null; motivo: string | null;
  payload_antes: unknown; payload_depois: unknown; via?: string | null;
}
const COLUNAS_CONCIL = 'id, acao, actor_user_id, created_at, extrato_id, motivo, payload_antes, payload_depois';

export function AbaAuditoriaLancamento({ lancamentoId, criadoPor, criadoEm, descricao, catalogos }: Props) {
  const { clienteAtual } = useCliente();
  const clienteId = clienteAtual?.id ?? null;
  /* AUDITORIA-ABA-01 (mock v2 aprovado 17:55): as linhas da tabela única (uma por evento, uma sublinha por campo; o mesmo minuto junto) */
  const [eventos, setEventos] = useState<LinhaDaTrilha[] | null>(null);

  useEffect(() => {
    if (!lancamentoId) { setEventos([]); return; }
    let cancelado = false;
    setEventos(null);
    (async () => {
      const lerAudit = (colunas: string) => supabase.from('audit_log')
        .select(colunas)
        .eq('tabela_origem', 'financeiro_lancamentos_v2')
        .eq('registro_id', lancamentoId)
        .order('created_at', { ascending: false });
      /* P116 — a `via` da conciliação (20261028112390); sem ela no banco, lê de novo sem, como a do `audit_log` */
      const lerConcil = (colunas: string) => supabase.from('conciliacao_audit_log')
        .select(colunas)
        .eq('lancamento_id', lancamentoId)
        .order('created_at', { ascending: false });
      const [resAuditComVia, resConcilComVia] = await Promise.all([
        lerAudit(`${COLUNAS_AUDIT}, via`),
        lerConcil(`${COLUNAS_CONCIL}, via`),
      ]);

      const resAudit = semColuna(resAuditComVia.error) ? await lerAudit(COLUNAS_AUDIT) : resAuditComVia;
      const resConcil = semColuna(resConcilComVia.error) ? await lerConcil(COLUNAS_CONCIL) : resConcilComVia;

      const linhasAudit: unknown[] = Array.isArray(resAudit.data) ? resAudit.data : [];
      const audits = linhasAudit.map(lerLinhaAudit).filter((x): x is LinhaAudit => x !== null);
      const linhasConcil: unknown[] = Array.isArray(resConcil.data) ? resConcil.data : [];
      const concils = linhasConcil.map(lerLinhaConcil).filter((x): x is LinhaConcil => x !== null);

      /* Os nomes: a fonte única, com a guarda do cliente (quem não aparece na trilha deste cliente não volta). */
      const ids = [...new Set([criadoPor, ...audits.map((r) => r.usuario_id), ...concils.map((r) => r.actor_user_id)].filter((x): x is string => !!x))];
      let lidos: NomeDoAutor[] = [];
      if (ids.length && clienteId) {
        try { lidos = await buscarNomesDosAutores(clienteId, ids); } catch { lidos = []; }
      }
      const nomes = mapaDosNomes(lidos);
      const autorDe = (id: string | null, via?: string | null) => autorNaTrilha(id, nomes, via);

      /* o dicionário único: cada evento vira os campos de gente; a gravação sem mudança de gente não aparece (P116) */
      const evs: EventoDaTrilha[] = [
        ...audits.map((r) => eventoDoLancamento({ id: r.id, acao: r.acao, criadoEm: r.created_at, autorId: r.usuario_id, antes: r.dados_anteriores, depois: r.dados_novos },
          autorDe(r.usuario_id, r.via), catalogos)),
        ...concils.map((r) => eventoDaConciliacao({ id: r.id, acao: r.acao, criadoEm: r.created_at, autorId: r.actor_user_id, antes: r.payload_antes, depois: r.payload_depois,
          motivo: r.motivo }, autorDe(r.actor_user_id, r.via))),
      ].filter((e): e is EventoDaTrilha => e !== null);

      /* A linha de criação montada do registro: só no lançamento antigo, sem o "criou" do gatilho. */
      if (criadoEm && !audits.some((r) => r.acao === 'criou')) {
        evs.push({ id: `criacao-${lancamentoId}`, quando: criadoEm, autorId: criadoPor, autor: autorDe(criadoPor), acao: 'criou',
          titulo: descricao ? `Criou "${descricao}"` : 'Criou', campos: [], tecnico: [] });
      }
      const linhas = agruparNoMinuto(evs);

      if (!cancelado) setEventos(linhas);
    })();
    return () => { cancelado = true; };
  }, [lancamentoId, criadoPor, criadoEm, descricao, catalogos, clienteId]);

  return (
    <div className="flex h-full min-h-[240px] flex-col gap-1.5">
      <TabelaDeAuditoria linhas={eventos ?? []} carregando={eventos === null} vazio="Sem histórico." />
    </div>
  );
}

/** A linha do `audit_log` lida sem cast (a leitura tem a `via` ou não, conforme o banco). */
function lerLinhaAudit(r: unknown): LinhaAudit | null {
  if (r == null || typeof r !== 'object') return null;
  const txt = (k: string): string | null => { const v: unknown = Reflect.get(r, k); return typeof v === 'string' ? v : null; };
  const id = txt('id'); const acao = txt('acao'); const criado = txt('created_at');
  if (!id || !acao || !criado) return null;
  return { id, acao, usuario_id: txt('usuario_id'), created_at: criado,
    dados_anteriores: Reflect.get(r, 'dados_anteriores'), dados_novos: Reflect.get(r, 'dados_novos'), via: txt('via') };
}

/** A linha da trilha da conciliação lida sem cast (com ou sem a `via`, conforme o banco). */
function lerLinhaConcil(r: unknown): LinhaConcil | null {
  if (r == null || typeof r !== 'object') return null;
  const txt = (k: string): string | null => { const v: unknown = Reflect.get(r, k); return typeof v === 'string' ? v : null; };
  const id = txt('id'); const acao = txt('acao'); const criado = txt('created_at');
  if (!id || !acao || !criado) return null;
  return { id, acao, actor_user_id: txt('actor_user_id'), created_at: criado, extrato_id: txt('extrato_id'), motivo: txt('motivo'),
    payload_antes: Reflect.get(r, 'payload_antes'), payload_depois: Reflect.get(r, 'payload_depois'), via: txt('via') };
}


