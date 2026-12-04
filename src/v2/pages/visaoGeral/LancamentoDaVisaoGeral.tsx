/**
 * VG-AJUSTES-02 item 3 (mock v3 aprovado, Gabriel 04/12 10:07) — a linha do "Próximos 30 dias" abre o lançamento no MODAL PADRÃO
 * (`LancamentoV2Dialog`), por cima da Visão geral. O mesmo caminho da Folha (`LancamentoDaFolha`) e da CPR: a linha vem da TABELA
 * (`buscarLancamentoPorId`), os catálogos carregam antes (sem eles o modal não abre). Salvar ou cancelar volta à Visão geral, que relê o
 * bloco e o caixa de hoje (as chaves `vg-proximos-30` e `cpr-caixa`).
 */
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { LancamentoV2Dialog } from '@/components/financeiro-v2/LancamentoV2Dialog';
import { useFinanceiroV2, type LancamentoV2 } from '@/hooks/useFinanceiroV2';
import { useFazenda } from '@/contexts/FazendaContext';

export function LancamentoDaVisaoGeral({ lancamentoId, aoFechar }: { lancamentoId: string; aoFechar: () => void }) {
  const fin = useFinanceiroV2();
  const { fazendas } = useFazenda();
  const qc = useQueryClient();
  const [prontos, setProntos] = useState(false);
  const [lanc, setLanc] = useState<LancamentoV2 | null>(null);
  const reler = async () => {
    await Promise.all([qc.invalidateQueries({ queryKey: ['vg-proximos-30'] }), qc.invalidateQueries({ queryKey: ['cpr-caixa'] })]);
  };
  useEffect(() => {
    let vivo = true;
    void Promise.all([fin.loadContas(), fin.loadClassificacoes(), fin.loadFornecedores(), fin.loadSafras()])
      .then(() => fin.buscarLancamentoPorId(lancamentoId))
      .then(l => { if (!vivo) return; if (l) { setLanc(l); setProntos(true); } else { toast.error('Não consegui abrir o lançamento.'); aoFechar(); } });
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- abre UMA vez por id; os carregadores do hook não mudam
  }, [lancamentoId]);

  const cancelar = async (id: string, motivo?: string): Promise<boolean> => {
    const { error } = await supabase.rpc('fn_cancelar_lancamento_auditoria', { p_lancamento_id: id, ...(motivo ? { p_motivo: motivo } : {}) });
    if (error) { toast.error(error.message || 'Não foi possível cancelar o lançamento.'); return false; }
    await reler();
    toast.success('Lançamento cancelado. Ele sai da lista e fica na auditoria.');
    return true;
  };

  if (!lanc) return null;
  return (
    <LancamentoV2Dialog open carregando={!prontos} onClose={aoFechar} lancamento={lanc}
      onSave={async (form, id) => {
        const ok = id ? await fin.editarLancamento(id, form) : await fin.criarLancamento(form);
        if (ok) await reler();
        return ok;
      }}
      onDelete={cancelar}
      onTrocarLancamento={id => { void (async () => { const l = await fin.buscarLancamentoPorId(id); if (l) setLanc(l); })(); }}
      fazendas={fazendas} contas={fin.contasBancarias} classificacoes={fin.classificacoes} fornecedores={fin.fornecedores} safras={fin.safras}
      onCriarFornecedor={fin.criarFornecedor} />
  );
}
