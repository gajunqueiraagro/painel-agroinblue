-- CAIXA-VINCULAR-01 · LOTE (Gabriel 28/11 06:24): o único documento de pagamento já LIGADO cujo lançamento ficou para trás — o DARF
-- E-Social 11/2026 da Vera (boleto b9506692…, R$ 1.013,23, venc 18/12/2026) no lançamento "E-Social" (ec185342…: previsto, R$ 1.013,23,
-- venc 20/12/2026, forma PIX sem chave → ponto âmbar). Medido 28/11 em TODOS os clientes: 24 boletos ligados a lançamento em aberto; os
-- outros 23 já estão programados com forma Boleto (nada a fazer).
-- Aplica a regra da 113640 (`_fn_boleto_programar`, a MESMA da Caixa): programado, venc 18/12 ('boleto'), forma Boleto, a linha digitável
-- nos dados de pagamento; o valor é igual (nada a confirmar). Trilha em `boleto_trilha` ('programado', motivo "lote 113650"); desfaz
-- pela `fn_boleto_programar_desfazer`. GUARDA: só se o lançamento ainda está como medido (previsto, 1.013,23, 20/12, PIX); senão não toca.
-- Depende da 113640.

SET LOCAL lock_timeout = '2s';
SET LOCAL statement_timeout = '30s';

DO $lote$
declare r jsonb;
begin
  if exists (select 1 from public.financeiro_lancamentos_v2 l
              where l.id = 'ec185342-8153-4a6e-9fd9-c6219ec36dd8' and l.status_transacao = 'previsto' and l.valor = 1013.23
                and l.data_vencimento = '2026-12-20' and l.forma_pagamento = 'PIX' and not coalesce(l.cancelado, false)) then
    r := public._fn_boleto_programar('b9506692-fa54-48a8-97c2-df42457885fd', 'ec185342-8153-4a6e-9fd9-c6219ec36dd8', false, false,
                                     'lote 113650 — DARF ligado na Caixa, lançamento ficou previsto (Gabriel 28/11)');
    if (r->>'ok')::boolean is not true then raise exception 'lote 113650: %', r; end if;
  end if;
end $lote$;
