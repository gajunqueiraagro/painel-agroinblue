/**
 * CAIXA-VINCULAR-01 — PARA ONDE cada linha da Caixa pode ir: UMA leitura (`lancamentosPerto`, a janela de cada linha) quando o conjunto
 * de linhas com valor e vencimento muda; a regra pura (`vincularDaCaixa`) decide a melhor sugestão (só mostra) e a única exata (o "Anexar").
 * Falhou a leitura = nenhuma sugestão (a linha segue com o "Vincular…" manual); nunca escolhe sozinho.
 */
import { useEffect, useMemo, useState } from 'react';
import type { LinhaDaCaixa } from '@/lib/financeiro/boleto/caixaPorEmail';
import { lancamentosPerto } from '@/lib/financeiro/boleto/vincularApi';
import { melhorSugestao, numeroDoNomeDoArquivo, sugestaoUnica, type Candidato, type LancamentoParaVincular, type LidoParaVincular } from '@/lib/financeiro/boleto/vincularDaCaixa';

export interface SugestaoDaLinha { lido: LidoParaVincular; melhor: Candidato | null; unica: Candidato | null }

/** o que a linha leu (o beneficiário vem da leitura do arquivo; sem ele, o emitente da linha) */
export function lidoDaLinha(l: LinhaDaCaixa, beneficiario: { documento: string | null; nome: string | null } | null): LidoParaVincular {
  /* CAIXA-DANFSE-01: a NFS-e não tem vencimento — a busca dos prováveis usa a EMISSÃO como data de referência (o serviço do mês) e o
     prestador (CNPJ e razão social) como o beneficiário */
  return { valor: l.valor, vencimento: l.vencimento ?? l.nfse?.emissao ?? null,
    documento: beneficiario?.documento ?? l.nfse?.emitente.documento ?? null, nome: beneficiario?.nome ?? l.nfse?.emitente.nome ?? l.emitente,
    /* Chat 10:30 (Berrante): o nº que o nome do arquivo traz casa com o nº do documento do lançamento */
    numeroDoc: numeroDoArquivoDaLinha(l),
    /* energia (Gabriel 01/12, Elektro): a UC e a instalação da fatura casam com a descrição do lançamento */
    uc: l.fatura ? [l.fatura.uc, l.fatura.instalacao ?? null].filter((x): x is string => !!x) : null };
}
/** Chat 30/11 07:37: a NOTA lida traz o nº dela (NF 763.364); sem nota, o nº que o nome do arquivo traz */
export function numeroDoArquivoDaLinha(l: LinhaDaCaixa): string | null {
  const daNota = (l.nota?.numero ?? l.nfse?.numero ?? '').replace(/\D/g, '').replace(/^0+/, '');
  return daNota || numeroDoNomeDoArquivo(l.arquivoTitulo || l.arquivo);
}

export function useSugestoesDeVinculo(clienteId: string | null, linhas: readonly LinhaDaCaixa[],
  beneficiarioDaFonte: (fonte: string) => { documento: string | null; nome: string | null } | null,
  carregar: typeof lancamentosPerto = lancamentosPerto): Record<string, SugestaoDaLinha> {
  const lidos = useMemo(() => {
    const m = new Map<string, LidoParaVincular>();
    for (const l of linhas) {
      if (l.feito) continue;
      const lido = lidoDaLinha(l, beneficiarioDaFonte(l.fontes[0] ?? ''));
      if ((l.valor != null && l.vencimento) || lido.numeroDoc || lido.uc?.length) m.set(l.chave, lido);
    }
    return m;
  }, [linhas, beneficiarioDaFonte]);
  const chave = useMemo(() => [...lidos.entries()].map(([k, v]) => `${k}|${v.valor}|${v.vencimento}|${v.documento ?? ''}|${v.numeroDoc ?? ''}`).sort().join(';'), [lidos]);
  const [lancs, setLancs] = useState<{ chave: string; dados: LancamentoParaVincular[] } | null>(null);
  useEffect(() => {
    if (!clienteId || !chave) return;
    let vivo = true;
    void carregar(clienteId, [...lidos.values()]).then((r) => {
      if (!vivo) return;
      if (r.ok === false) { console.error('[caixa] sugestões de vínculo', r.motivo); setLancs({ chave, dados: [] }); return; }
      setLancs({ chave, dados: r.valor });
    });
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `chave` resume `lidos`
  }, [clienteId, chave, carregar]);
  return useMemo(() => {
    const out: Record<string, SugestaoDaLinha> = {};
    if (!lancs || lancs.chave !== chave) return out;
    for (const [k, lido] of lidos) out[k] = { lido, melhor: melhorSugestao(lido, lancs.dados), unica: sugestaoUnica(lido, lancs.dados) };
    return out;
  }, [lancs, chave, lidos]);
}
