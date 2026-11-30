/**
 * MOBILE-01 (1ª entrega, dono) — o CAIXA DE HOJE e os CARTÕES do cliente saem daqui para as DUAS telas que os mostram: Contas a Pagar e
 * Receber (de onde o código veio, MOVIDO verbatim) e o Início do celular. A mesma consulta, a mesma chave de cache: os dois números são um.
 */
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { paginarTudo } from '@/lib/financeiro/paginarTudo';
import { movimentoNaConta, type LinhaDaPosicao } from '@/hooks/useExtratoDaConta';
import {
  contaSemExtrato, estimarSaldoEmCaixa, grupoDoTipoConta, serieDoSaldoPassado,
  type ContaEmCaixa, type SaldoEmCaixa, type SeriePassado,
} from '@/lib/financeiro/saldoEmCaixa';

/**
 * Quantos meses para trás procurar a âncora conciliada de cada conta.
 *
 * ⚠ SEIS, E O NÚMERO FOI MEDIDO: nesta janela o cliente mais pesado (NJ) tem 3.155 realizados,
 * que cabem em quatro levas do PostgREST, e as 20 contas de todos os clientes do proto acharam
 * âncora dentro dela. Uma janela maior tornaria o card caro para atender a um caso que não
 * existe; uma menor deixaria conta sem âncora — e conta sem âncora fica FORA do total.
 */
const MESES_BUSCA_ANCORA = 6;

export /** O `YYYY-MM` de N meses atrás — o piso da busca pela âncora. */
function mesDeCorte(hoje: Date, meses: number): string {
  const d = new Date(hoje.getFullYear(), hoje.getMonth() - meses, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export /**
 * ⚠ `toISOString()` NÃO SERVE AQUI. Ele converte para UTC, e a três horas de fuso o "hoje"
 * do Brasil vira "amanhã" depois das 21h — a janela inteira anda um dia, e o operador vê a
 * lista mudar à noite sem nada ter mudado. As datas do banco são `date` (sem fuso), então
 * a comparação tem de nascer local.
 */
function isoLocal(d: Date): string {
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/* P82 — os cartões do cliente e o saldo deles hoje (a fatura em aberto), pela MESMA regra do banco que a Visão Geral usa
   (`fn_cpr_cartoes`): a ponta no cartão conta como dentro do caixa e o saldo entra na série em "todas as contas". */
export function useCartoesDoCliente(clienteId: string | null, hoje: Date) {
  return useQuery({
    queryKey: ['cpr-cartoes', clienteId, isoLocal(hoje)],
    enabled: !!clienteId,
    queryFn: async (): Promise<{ ids: ReadonlySet<string>; saldo: number }> => {
      const { data, error } = await (supabase.rpc as any)('fn_cpr_cartoes', { p_cliente: clienteId, p_hoje: isoLocal(hoje) });
      if (error) throw error;
      return { ids: new Set<string>((data?.ids ?? []) as string[]), saldo: Number(data?.saldo ?? 0) };
    },
  });
}

export type CaixaDoCliente = (SaldoEmCaixa & { passado: SeriePassado; argumentos: Parameters<typeof estimarSaldoEmCaixa>[0] }) | null;
export function useCaixaDoCliente(clienteId: string | null, hoje: Date) {
  return useQuery({
    queryKey: ['cpr-caixa', clienteId, isoLocal(hoje)],
    enabled: !!clienteId,
    queryFn: async (): Promise<(SaldoEmCaixa & { passado: SeriePassado; argumentos: Parameters<typeof estimarSaldoEmCaixa>[0] }) | null> => {
      if (!clienteId) return null;
      const { data: contasRaw } = await supabase
        .from('financeiro_contas_bancarias')
        .select('id, nome_conta, nome_exibicao, tipo_conta')
        .eq('cliente_id', clienteId)
        .eq('ativa', true);
      const doCaixa = (contasRaw ?? []).filter((c) => grupoDoTipoConta(c.tipo_conta) !== 'fora');
      if (doCaixa.length === 0) return null;

      /**
       * O acumulado de sempre das contas SEM extrato — só para a nota "a conferir".
       *
       * ⚠ UMA CONSULTA A MAIS, E SÓ PARA A PERMUTA: é a única conta sem extrato do proto (69
       * lançamentos). Ela NÃO entra no total — quem manda no número é o saldo declarado, o
       * mesmo que a tela de Saldos mostra. O que ela responde é se esse declarado explica a
       * conta: a permuta do NJ declara R$ 0,00 em ago/2026 e carrega R$ 264.875,89 de barter
       * entre 2023 e 2026. Sem esta pergunta, essa diferença ficaria invisível.
       */
      const idsSemExtrato = doCaixa.filter((c) => contaSemExtrato(c.tipo_conta)).map((c) => c.id);
      const acumulado = new Map<string, number>();
      if (idsSemExtrato.length > 0) {
        const historico = await paginarTudo<LinhaDaPosicao>(async (de, tamanho) => {
          const { data, error } = await supabase
            .from('financeiro_lancamentos_v2')
            .select('valor, sinal, tipo_operacao, data_pagamento, conta_bancaria_id, conta_destino_id')
            .eq('cliente_id', clienteId)
            .eq('cancelado', false)
            .eq('cenario', 'realizado')
            /* A mesma régua da consulta principal — ver a nota longa abaixo. Aqui o filtro é
               comprovadamente NEUTRO (as 69 linhas da permuta do NJ são todas `realizado`, e o
               acumulado segue 264.875,89); entra para as duas consultas não divergirem no dia
               em que alguém lançar uma permuta programada. */
            .eq('status_transacao', 'realizado')
            .or(`conta_bancaria_id.in.(${idsSemExtrato.join(',')}),`
              + `conta_destino_id.in.(${idsSemExtrato.join(',')})`)
            .order('id', { ascending: true })
            .range(de, de + tamanho - 1);
          if (error) throw error;
          const leva = data ?? [];
          return { linhas: leva, brutas: leva.length };
        });
        for (const id of idsSemExtrato) {
          acumulado.set(id, historico.reduce((soma, l) => soma + movimentoNaConta(l, id), 0));
        }
      }

      const contas: ContaEmCaixa[] = doCaixa.map((c) => ({
        id: c.id,
        nome: c.nome_exibicao || c.nome_conta || 'Conta sem nome',
        tipo: c.tipo_conta,
        acumuladoRealizados: acumulado.get(c.id) ?? null,
      }));

      const mesMinimo = mesDeCorte(hoje, MESES_BUSCA_ANCORA);

      const { data: saldos } = await supabase
        .from('financeiro_saldos_bancarios_v2')
        .select('conta_bancaria_id, ano_mes, saldo_inicial, saldo_final, saldo_data')
        .eq('cliente_id', clienteId)
        .gte('ano_mes', mesMinimo);

      /* Os realizados desde o primeiro mês candidato. `paginarTudo` porque o teto de mil do
         PostgREST não avisa: o NJ tem 3.155 linhas nesta janela, e uma soma silenciosamente
         truncada é o pior defeito possível num card de saldo. */
      const linhas = await paginarTudo<LinhaDaPosicao>(async (de, tamanho) => {
        const { data, error } = await supabase
          .from('financeiro_lancamentos_v2')
          .select('valor, sinal, tipo_operacao, data_pagamento, conta_bancaria_id, conta_destino_id')
          .eq('cliente_id', clienteId)
          .eq('cancelado', false)
          .eq('cenario', 'realizado')
          /**
           * ⚠ `status_transacao = 'realizado'` TAMBÉM — PR-CPR-2B.3.4, e é correção de SSoT.
           * `cenario` e `status_transacao` são eixos diferentes: o primeiro separa realidade de
           * planejamento, o segundo diz se a obrigação ACONTECEU. Existe linha com
           * `cenario='realizado'` e `status='programado'` — planejada como real, mas não paga —
           * e ela vinha para cá como se tivesse saído da conta.
           * ⚠ ISSO FAZIA O CARD DISCORDAR DA TELA DE CONCILIAÇÃO, que sempre filtrou os dois
           * (`ConciliacaoBancariaTab`: `.eq('status_transacao','realizado').eq('cenario',
           * 'realizado')`). No NJ era UMA linha — "Revisão Hilux 6/6", R$ 859,84, saída da
           * Caixa Carlos em 10/08, `programado`: ela sozinha impedia agosto de fechar naquela
           * conta, arrastava o "conciliado até" do cliente inteiro de 31/08 para 31/07 e
           * trocava o saldo âncora por um roll-forward de julho.
           * ⚠ MEDIDO EM 19/09/2026: 2 linhas no NJ e 5 no Teste Cliente em seis meses; Vera,
           * Santa Rita, Agnaldo e RRCC têm ZERO. Só o card do NJ muda — 1.832.544,83 →
           * 1.833.404,67, que é o número que a Conciliação já mostrava.
           */
          .eq('status_transacao', 'realizado')
          .gte('data_pagamento', `${mesMinimo}-01`)
          .lte('data_pagamento', isoLocal(hoje))
          .order('id', { ascending: true })
          .range(de, de + tamanho - 1);
        if (error) throw error;
        const leva = data ?? [];
        return { linhas: leva, brutas: leva.length };
      });

      /**
       * ⚠ A SÉRIE DO PASSADO SAI DAQUI, e não de uma consulta própria — PR-CPR-2B.3. Esta
       * query já tem as três coisas de que ela precisa (contas, saldos e os realizados dos
       * últimos seis meses), e é justamente por partilhar a MESMA entrada que a linha do
       * gráfico fecha no número do card. Buscar de novo abriria a porta para os dois
       * divergirem por um filtro de diferença.
       */
      const argumentos = {
        contas, saldos: saldos ?? [], linhas, hoje: isoLocal(hoje), mesMinimo,
      };
      const card = estimarSaldoEmCaixa(argumentos);
      return {
        ...card,
        /* CPR-CONTA-01: a ENTRADA do cálculo viaja junto — o saldo de UMA conta é a mesma função sobre a mesma entrada. */
        argumentos,
        /* A fronteira do verde é o MESMO "conciliado até" que o rótulo do card mostra — uma
           regra, dois lugares. */
        passado: serieDoSaldoPassado({ ...argumentos, conciliadoAte: card.ancoraMaisAtrasada }),
      };
    },
  });
}
