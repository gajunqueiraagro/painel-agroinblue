/**
 * OF-TECNOSPEED-F3/F4 · a borda do Open Finance pela TecnoSpeed (só o admin AGROinBLUE): { acao: 'pagador' | 'conta' | 'estado' | 'buscar' |
 *   'resultado' | 'saldo' | 'cartoes' | 'ligar_cartao' | 'chave_publica' | 'chave', ... }. A chave operational chega CIFRADA (envelope) e a borda não a abre. O extrato volta à TELA (que converte e abre a prévia de sempre).
 * Só liga as peças; a regra mora em `_shared/of/tecnospeed.ts` (provada no vitest). Tudo sai pela Lambda com IP fixo (`chamarPelaSaida`).
 * Secrets: OF_SAIDA_URL, OF_SAIDA_HMAC, OF_TECNOSPEED_AMBIENTE ('producao' | 'homologacao' — o MESMO da pilha agro-of-saida).
 * ⚠ Não loga corpo, cabeçalho, documento, agência/conta, link, URL nem segredo: só a ação e o resultado.
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
import { chamarPelaSaida, configuracaoDaSaida, FalhaDaSaida } from "../_shared/of/clienteSaida.ts";
import { ambienteDoOF, buscarExtrato, cadastrarPagador, cartoesDaConta, chavePublica, criarConta, estadoDaConta, gravarChaveDoPagador, ligarCartao, type PecasExtrato, resultadoDoExtrato, saldoDaConta } from "../_shared/of/tecnospeed.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const json = (status: number, corpo: unknown) =>
    new Response(JSON.stringify(corpo), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  if (req.method !== "POST") return json(405, { ok: false });
  const url = Deno.env.get("SUPABASE_URL");
  const servico = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !servico) return json(503, { ok: false, frase: "O Supabase deste ambiente não está configurado." });
  const admin = createClient(url, servico, { auth: { persistSession: false } });
  let corpo: Record<string, unknown> = {};
  try { const c = await req.json(); if (c && typeof c === "object") corpo = c; } catch { corpo = {}; }
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").trim() || null;
  const config = configuracaoDaSaida({ url: Deno.env.get("OF_SAIDA_URL"), hmac: Deno.env.get("OF_SAIDA_HMAC") });

  const pecas: PecasExtrato = {
    autorDoToken: async (t) => (await admin.auth.getUser(t)).data.user?.id ?? null,
    ehAdmin: async (autor) => (await admin.rpc("is_admin_agroinblue", { _user_id: autor })).data === true,
    ambiente: ambienteDoOF(Deno.env.get("OF_TECNOSPEED_AMBIENTE")),
    saida: async (o) => {
      if (!config) throw new FalhaDaSaida("configuracao");
      return chamarPelaSaida({ config, ...o, agoraSegundos: () => Math.floor(Date.now() / 1000),
        busca: async (u, init) => {
          const resp = await fetch(u, { ...init, signal: AbortSignal.timeout(28_000) });
          return { status: resp.status, header: (n) => resp.headers.get(n), texto: () => resp.text() };
        } });
    },
    rpc: async (nome, args) => {
      const { data, error } = await admin.rpc(nome, args);
      return { data, error: error ? { code: error.code ?? null } : null };
    },
    pagadorVivo: async (clienteId, ambiente) => {
      const { data, error } = await admin.from("openfinance_pagadores").select("id, chave_interna, ambiente, operational_cadastrada_em")
        .eq("cliente_id", clienteId).eq("ambiente", ambiente).eq("ativo", true).maybeSingle();
      return error ? "erro" : data ?? null;
    },
    contaPermitida: async (id) => {
      const { data, error } = await admin.from("openfinance_contas_permitidas").select("id, cliente_id, account_id, tipo, pagador_id, provedor")
        .eq("id", id).eq("ativo", true).maybeSingle();
      return error ? "erro" : data ?? null;
    },
    contaDoExtrato: async (id) => {
      const { data, error } = await admin.from("openfinance_contas_permitidas").select("id, cliente_id, account_id, tipo, final4, pagador_id, provedor, item_id")
        .eq("id", id).eq("ativo", true).maybeSingle();
      return error ? "erro" : data ?? null;
    },
    protocolo: async (uid) => {
      const { data, error } = await admin.from("openfinance_protocolos").select("conta_permitida_id, sucesso, tipo").eq("unique_id", uid).maybeSingle();
      return error ? "erro" : data ?? null;
    },
  };

  const r = corpo.acao === "pagador"
    ? await cadastrarPagador({ token, clienteId: corpo.cliente_id, nome: corpo.nome, documento: corpo.documento, endereco: typeof corpo.endereco === "object" && corpo.endereco ? corpo.endereco : {}, simular: corpo.simular }, pecas)
    : corpo.acao === "conta"
    ? await criarConta({ token, clienteId: corpo.cliente_id, banco: corpo.banco, agencia: corpo.agencia, agenciaDigito: corpo.agencia_digito, conta: corpo.conta,
        contaDigito: corpo.conta_digito, contaBancariaId: corpo.conta_bancaria_id, rotulo: corpo.rotulo, simular: corpo.simular }, pecas)
    : corpo.acao === "estado"
    ? await estadoDaConta({ token, permitidaId: corpo.permitida_id }, pecas)
    : corpo.acao === "buscar"
    ? await buscarExtrato({ token, permitidaId: corpo.permitida_id, de: corpo.de, ate: corpo.ate, hoje: corpo.hoje }, pecas)
    : corpo.acao === "resultado"
    ? await resultadoDoExtrato({ token, uniqueId: corpo.unique_id }, pecas)
    : corpo.acao === "saldo"
    ? await saldoDaConta({ token, permitidaId: corpo.permitida_id }, pecas)
    : corpo.acao === "cartoes"
    ? await cartoesDaConta({ token, permitidaId: corpo.permitida_id }, pecas)
    : corpo.acao === "chave_publica"
    ? await chavePublica({ token }, pecas)
    : corpo.acao === "chave"
    ? await gravarChaveDoPagador({ token, clienteId: corpo.cliente_id, envelope: corpo.envelope }, pecas)
    : corpo.acao === "ligar_cartao"
    ? await ligarCartao({ token, permitidaId: corpo.permitida_id, final4: corpo.final4, contaBancariaId: corpo.conta_bancaria_id, rotulo: corpo.rotulo }, pecas)
    : { status: 400, corpo: { ok: false, frase: "Ação desconhecida." } };
  console.log(JSON.stringify({ acao: typeof corpo.acao === "string" ? corpo.acao.slice(0, 16) : null, status: r.status, ok: r.corpo.ok }));
  return json(r.status, r.corpo);
});
