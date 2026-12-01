/**
 * CONSUMO-VALOR-KG-ARROBA-01 D2 (mock aprovado 30/11 16:31) — a SUGESTÃO de preço quando o mês não tem preço de estoque. Ordem: (a) o valor do
 * rebanho do ÚLTIMO mês fechado da categoria na fazenda (`valor_rebanho_mensal`, a mesma fonte do preço de estoque); sem ele, (b) a última
 * venda REALIZADA da categoria na fazenda ANTES do mês (R$/kg = valor_total ÷ (quantidade × peso)). Sempre com a FONTE, e nada entra sem o operador
 * clicar "Usar" — a sugestão não preenche o campo sozinha.
 * ⚠ Só lê. Falhou a leitura = sem sugestão (o aviso "Sem preço de estoque" continua e o operador informa); nunca zero.
 */
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { SugestaoDePreco } from '@/lib/rebanho/valorDaMovimentacao';

export function useSugestaoDePreco(
  clienteId: string | null | undefined,
  fazendaId: string | null | undefined,
  anoMes: string | null | undefined,
  categoria: string | null | undefined,
): SugestaoDePreco | null {
  const [sugestao, setSugestao] = useState<SugestaoDePreco | null>(null);
  useEffect(() => {
    let vivo = true;
    setSugestao(null);
    if (!clienteId || !fazendaId || !anoMes || !categoria) return () => { vivo = false; };
    (async () => {
      try {
        const vr = await supabase.from('valor_rebanho_mensal').select('ano_mes, preco_kg')
          .eq('cliente_id', clienteId).eq('fazenda_id', fazendaId).eq('categoria', categoria)
          .lt('ano_mes', anoMes).gt('preco_kg', 0).order('ano_mes', { ascending: false }).limit(1);
        if (vr.error) throw vr.error;
        const linha = vr.data?.[0];
        if (linha && Number(linha.preco_kg) > 0) {
          if (vivo) setSugestao({ precoKg: Number(linha.preco_kg), fonte: { tipo: 'valor_rebanho', anoMes: linha.ano_mes } });
          return;
        }
        const vd = await supabase.from('lancamentos').select('data, valor_total, quantidade, peso_medio_kg')
          .eq('cliente_id', clienteId).eq('fazenda_id', fazendaId).eq('categoria', categoria).eq('tipo', 'venda')
          .eq('cenario', 'realizado').eq('cancelado', false).gt('valor_total', 0).gt('peso_medio_kg', 0).gt('quantidade', 0)
          .lt('data', `${anoMes}-01`).order('data', { ascending: false }).limit(1);
        if (vd.error) throw vd.error;
        const v = vd.data?.[0];
        if (v && vivo) {
          const kg = Number(v.quantidade) * Number(v.peso_medio_kg);
          const precoKg = Math.round((Number(v.valor_total) / kg) * 100) / 100;
          if (Number.isFinite(precoKg) && precoKg > 0) setSugestao({ precoKg, fonte: { tipo: 'venda', data: v.data } });
        }
      } catch (e) {
        console.error('[useSugestaoDePreco] falha ao ler a sugestão de preço', e);
      }
    })();
    return () => { vivo = false; };
  }, [clienteId, fazendaId, anoMes, categoria]);
  return sugestao;
}
