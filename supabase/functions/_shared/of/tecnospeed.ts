/**
 * OF-TECNOSPEED-F3 (Gabriel 03/12 "D1–D4 sim"; meta: produção nesta semana) — a BORDA do provedor TecnoSpeed: pagador → conta → link →
 * status. Só o admin AGROinBLUE. Tudo sai pela Lambda com IP fixo (`chamarPelaSaida`, injetada como `saida`): a borda manda método, caminho,
 * corpo e a CHAVE INTERNA do pagador — nunca segredo, nunca token. O banco grava só depois que a TecnoSpeed aceitou (funções internas do
 * lote 119900). Regra pura aqui (provada no vitest com provedor falso); `openfinance-tecnospeed/index.ts` só liga as peças.
 * ⚠ Nunca loga nem devolve CPF/CNPJ inteiro, agência/conta, link, corpo do provedor, token ou segredo.
 * [conferir na doc] os nomes de campo do pagador/conta/estado: a leitura aceita as variantes vistas na doc de 27/11 (openfinanceLink e
 * openFinanceLink; accountHash na raiz ou em `data`); campo desconhecido = "não consegui ler a resposta", nunca chute gravado.
 */
export type Ambiente = 'producao' | 'homologacao';
export const ambienteDoOF = (v: string | undefined | null): Ambiente | null => {
  const t = (v ?? '').trim().toLowerCase();
  return t === 'producao' ? 'producao' : t === 'homologacao' ? 'homologacao' : null;
};

export interface RespostaDoProvedor { status: number; corpo: string }
export interface Rpc { data: unknown; error: { code?: string | null } | null }
export interface PagadorDoBanco { id: string; chave_interna: string; ambiente: Ambiente; operational_cadastrada_em: string | null }
export interface ContaDoBanco { id: string; cliente_id: string; account_id: string; tipo: string; pagador_id: string | null; provedor: string }

export interface PecasTecnoSpeed {
  autorDoToken: (t: string) => Promise<string | null>;
  ehAdmin: (autor: string) => Promise<boolean>;
  ambiente: Ambiente | null;
  /** a Lambda (lança FalhaDaSaida com `.falha`) */
  saida: (o: { metodo: 'GET' | 'POST' | 'PUT'; caminho: string; corpo?: string; pagador?: string }) => Promise<RespostaDoProvedor>;
  rpc: (nome: string, args: Record<string, unknown>) => Promise<Rpc>;
  pagadorVivo: (clienteId: string, ambiente: Ambiente) => Promise<PagadorDoBanco | null | 'erro'>;
  contaPermitida: (id: string) => Promise<ContaDoBanco | null | 'erro'>;
}
export interface RespostaDaBorda { status: number; corpo: { ok: boolean; frase?: string; [k: string]: unknown } }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const so = (v: unknown) => (typeof v === 'string' ? v.replace(/\D/g, '') : '');
const txt = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
const fim = (status: number, ok: boolean, frase: string, extra: Record<string, unknown> = {}): RespostaDaBorda => ({ status, corpo: { ok, frase, ...extra } });

/** a chave interna do pagador = o nome do segredo no cofre: determinística, sem dado pessoal (o começo do id do cliente + o ambiente) */
export function chaveInternaDoPagador(clienteId: string, ambiente: Ambiente): string {
  return `c${clienteId.replace(/-/g, '').slice(0, 12).toLowerCase()}-${ambiente === 'producao' ? 'prod' : 'homolog'}`;
}

/** a falha da Lambda/provedor em frase (nunca o corpo do provedor) */
export function fraseDaFalha(falha: string): string {
  const f: Record<string, string> = {
    credencial: 'A TecnoSpeed recusou a chave deste passo (confira se a chave é do ambiente certo e se foi colada inteira).',
    pagador: 'Este cliente ainda não tem a chave da TecnoSpeed cadastrada no cofre (Chave da TecnoSpeed › Cadastrar).',
    caminho: 'A Lambda não deixa passar este caminho: falta atualizar os CaminhosPermitidos da pilha.',
    configuracao: 'A Lambda está sem a configuração do provedor (DestinoBase ou a chave management no cofre).',
    tls: 'O TLS com a TecnoSpeed não fechou. Me mande este texto.',
    tempo: 'A TecnoSpeed não respondeu a tempo. Tente de novo em alguns minutos.',
    conexao: 'Não consegui falar com a TecnoSpeed agora. Tente de novo em alguns minutos.',
    nao_autorizado: 'A Lambda recusou a assinatura do Supabase (OF_SAIDA_HMAC).',
  };
  return f[falha] ?? `Falha na saída para a TecnoSpeed (${falha}). Nada foi gravado.`;
}

async function quem(token: string | null, p: PecasTecnoSpeed): Promise<{ autor: string; ambiente: Ambiente } | RespostaDaBorda> {
  if (!token) return fim(401, false, 'Entre de novo no sistema.');
  const autor = await p.autorDoToken(token);
  if (!autor) return fim(401, false, 'Entre de novo no sistema.');
  if (!(await p.ehAdmin(autor))) return fim(403, false, 'Só o admin AGROinBLUE liga o Open Finance da TecnoSpeed.');
  if (!p.ambiente) return fim(503, false, 'O ambiente da TecnoSpeed (OF_TECNOSPEED_AMBIENTE) não está configurado no Supabase.');
  return { autor, ambiente: p.ambiente };
}

const json = (t: string): unknown => { try { return JSON.parse(t); } catch { return null; } };
const campo = (o: unknown, ...nomes: string[]): unknown => {
  for (const base of [o, o && typeof o === 'object' ? Reflect.get(o, 'data') : null]) {
    if (!base || typeof base !== 'object') continue;
    for (const n of nomes) { const v = Reflect.get(base, n); if (v !== undefined && v !== null) return v; }
  }
  return null;
};

/** a conta como a TecnoSpeed devolve: hash, link (uso único) e o estado do Open Finance */
export function lerContaDaTecnoSpeed(corpo: string): { hash: string; link: string | null; status: string | null } | null {
  const j = json(corpo);
  const hash = campo(j, 'accountHash', 'hash');
  if (typeof hash !== 'string' || !/^[A-Za-z0-9_-]{1,100}$/.test(hash)) return null;
  const link = campo(j, 'openfinanceLink', 'openFinanceLink', 'link');
  const of = campo(j, 'openfinance', 'openFinance');
  const st = campo(j, 'openfinanceStatus', 'openFinanceStatus', 'statusOpenfinance') ?? (of && typeof of === 'object' ? Reflect.get(of, 'status') : null) ?? campo(j, 'status');
  return { hash, link: typeof link === 'string' && /^https:\/\//.test(link) ? link : null, status: typeof st === 'string' ? st.slice(0, 40) : null };
}

/* ─── 1. o PAGADOR (management) ─────────────────────────────────────────────────────────────────────────────────────────────────── */
export interface PedidoPagador {
  token: string | null; clienteId: unknown; nome: unknown; documento: unknown; simular?: unknown;
  endereco?: { rua?: unknown; numero?: unknown; complemento?: unknown; bairro?: unknown; cidade?: unknown; uf?: unknown; cep?: unknown };
}
export async function cadastrarPagador(pedido: PedidoPagador, p: PecasTecnoSpeed): Promise<RespostaDaBorda> {
  const q = await quem(pedido.token, p);
  if (!('autor' in q)) return q;
  const { autor, ambiente } = q;
  const clienteId = typeof pedido.clienteId === 'string' && UUID.test(pedido.clienteId) ? pedido.clienteId : null;
  const nome = txt(pedido.nome, 120);
  const doc = so(pedido.documento);
  if (!clienteId || !nome || (doc.length !== 11 && doc.length !== 14)) return fim(400, false, 'Preencha o nome e o CPF (11 dígitos) ou CNPJ (14 dígitos) do titular.');
  const e = pedido.endereco ?? {};
  const cep = so(e.cep); const uf = txt(e.uf, 2)?.toUpperCase() ?? null;
  const rua = txt(e.rua, 120); const numero = txt(e.numero, 20); const bairro = txt(e.bairro, 80); const cidade = txt(e.cidade, 80);
  if (!rua || !numero || !bairro || !cidade || !uf || !/^[A-Z]{2}$/.test(uf) || cep.length !== 8) return fim(400, false, 'Preencha o endereço completo do titular (rua, número, bairro, cidade, UF e CEP).');

  const existente = await p.pagadorVivo(clienteId, ambiente);
  if (existente === 'erro') return fim(500, false, 'Não consegui ler o cadastro agora. Nada foi gravado.');
  if (existente) return fim(200, true, 'Este cliente já está cadastrado na TecnoSpeed neste ambiente.', { novo: false, chave_interna: existente.chave_interna, ambiente });
  const chave = chaveInternaDoPagador(clienteId, ambiente);
  const args = { p_cliente: clienteId, p_ambiente: ambiente, p_chave: chave, p_nome: nome, p_documento_tipo: doc.length === 11 ? 'cpf' : 'cnpj', p_documento_final4: doc.slice(-4), p_autor: autor };
  const previa = await p.rpc('_fn_openfinance_pagador_gravar', { ...args, p_simular: true });
  if (previa.error) return fim(previa.error.code === '23505' ? 409 : 500, false, previa.error.code === '23505' ? 'A chave interna deste cliente já foi usada (pagador desligado): me chame.' : 'Não consegui conferir o cadastro. Nada foi gravado.');
  if (pedido.simular === true) {
    return fim(200, true, `Vou cadastrar na TecnoSpeed (${ambiente === 'producao' ? 'produção' : 'homologação'}): ${nome} · ${doc.length === 11 ? 'CPF' : 'CNPJ'} final ${doc.slice(-4)}.`,
      { simulado: true, chave_interna: chave, ambiente });
  }
  /* [conferir na doc] os nomes do corpo do POST /api/v1/payer (doc de 27/11: name, cpfCnpj, endereço, statementActived) */
  const corpo = JSON.stringify({ name: nome, cpfCnpj: doc, statementActived: true,
    address: { street: rua, number: numero, complement: txt(e.complemento, 60) ?? undefined, neighborhood: bairro, city: cidade, state: uf, zipCode: cep } });
  let r: RespostaDoProvedor;
  try { r = await p.saida({ metodo: 'POST', caminho: '/api/v1/payer', corpo }); } catch (x) { return fim(502, false, fraseDaFalha(falhaDe(x))); }
  if (r.status < 200 || r.status > 299) return fim(502, false, `A TecnoSpeed recusou o cadastro do pagador (HTTP ${r.status}). Nada foi gravado aqui.`, { http: r.status });
  const g = await p.rpc('_fn_openfinance_pagador_gravar', { ...args, p_simular: false });
  if (g.error) return fim(500, false, 'A TecnoSpeed cadastrou, mas não consegui gravar aqui. Tente de novo: o cadastro lá não se repete.');
  return fim(200, true, 'Pagador cadastrado na TecnoSpeed. Próximo passo: gerar a chave operational dele no Portal e cadastrá-la aqui.', { novo: true, chave_interna: chave, ambiente });
}

export const falhaDe = (x: unknown): string => (x && typeof x === 'object' && typeof Reflect.get(x, 'falha') === 'string' ? String(Reflect.get(x, 'falha')) : 'conexao');

/* ─── 2. a CONTA (operational do pagador) → o LINK de consentimento (uso único; volta à tela, nunca ao banco) ───────────────────────── */
export interface PedidoConta {
  token: string | null; clienteId: unknown; banco: unknown; agencia: unknown; agenciaDigito?: unknown; conta: unknown; contaDigito?: unknown;
  contaBancariaId: unknown; rotulo: unknown; simular?: unknown;
}
export async function criarConta(pedido: PedidoConta, p: PecasTecnoSpeed): Promise<RespostaDaBorda> {
  const q = await quem(pedido.token, p);
  if (!('autor' in q)) return q;
  const { autor, ambiente } = q;
  const clienteId = typeof pedido.clienteId === 'string' && UUID.test(pedido.clienteId) ? pedido.clienteId : null;
  const banco = so(pedido.banco); const agencia = so(pedido.agencia); const conta = so(pedido.conta);
  const contaSistema = typeof pedido.contaBancariaId === 'string' && UUID.test(pedido.contaBancariaId) ? pedido.contaBancariaId : null;
  const rotulo = txt(pedido.rotulo, 80);
  if (!clienteId || banco.length !== 3 || agencia.length < 1 || agencia.length > 6 || conta.length < 1 || conta.length > 20 || !contaSistema || !rotulo) {
    return fim(400, false, 'Preencha o banco (3 dígitos), a agência, a conta e a conta do sistema que recebe o extrato.');
  }
  const g = await p.pagadorVivo(clienteId, ambiente);
  if (g === 'erro') return fim(500, false, 'Não consegui ler o cadastro agora. Nada foi gravado.');
  if (!g) return fim(409, false, 'Cadastre primeiro o pagador deste cliente na TecnoSpeed.');
  if (!g.operational_cadastrada_em) return fim(409, false, fraseDaFalha('pagador'));
  if (pedido.simular === true) {
    return fim(200, true, `Vou criar na TecnoSpeed a conta do banco ${banco}, agência ${agencia}, conta final ${conta.slice(-4)} e gerar o link de autorização.`, { simulado: true });
  }
  const corpo = JSON.stringify({ bankCode: banco, agency: agencia, agencyDigit: txt(pedido.agenciaDigito, 2) ?? undefined,
    accountNumber: conta, accountNumberDigit: txt(pedido.contaDigito, 2) ?? undefined, statementActived: true });
  let r: RespostaDoProvedor;
  try { r = await p.saida({ metodo: 'POST', caminho: '/api/v1/account', corpo, pagador: g.chave_interna }); } catch (x) { return fim(502, false, fraseDaFalha(falhaDe(x))); }
  if (r.status < 200 || r.status > 299) return fim(502, false, `A TecnoSpeed recusou a conta (HTTP ${r.status}). Nada foi gravado aqui.`, { http: r.status });
  const lida = lerContaDaTecnoSpeed(r.corpo);
  if (!lida) return fim(502, false, 'A TecnoSpeed criou a conta, mas não consegui ler a resposta (sem accountHash). Me mande este texto; nada foi gravado aqui.');
  const w = await p.rpc('_fn_openfinance_tecnospeed_conta_gravar', { p_pagador: g.id, p_account_hash: lida.hash, p_tipo: 'BANK', p_final4: null, p_rotulo: rotulo,
    p_conta_bancaria: contaSistema, p_status: lida.status, p_link: !!lida.link, p_autor: autor, p_simular: false });
  if (w.error) {
    const frase = w.error.code === '42501' ? 'A conta do sistema não é deste cliente.' : w.error.code === '23505' ? 'Esta conta do banco (ou a do sistema) já está ligada.' : 'Não consegui gravar a conta aqui.';
    return fim(w.error.code === '42501' || w.error.code === '23505' ? 409 : 500, false, `${frase} A conta foi criada na TecnoSpeed; tente de novo depois do ajuste.`);
  }
  const id = w.data && typeof w.data === 'object' ? Reflect.get(w.data, 'id') : null;
  return fim(200, true, lida.link ? 'Conta criada. Envie o link ao titular: ele escolhe o banco e autoriza no app (o link vale UMA vez).' : 'Conta criada, mas a TecnoSpeed não devolveu o link: me chame.',
    { permitida_id: id, link: lida.link, status_of: lida.status });
}

/* ─── 3. o ESTADO da conta (pendente → ativo; o banco leva de 6 a 24 h depois da autorização) ──────────────────────────────────────── */
export async function estadoDaConta(pedido: { token: string | null; permitidaId: unknown }, p: PecasTecnoSpeed): Promise<RespostaDaBorda> {
  const q = await quem(pedido.token, p);
  if (!('autor' in q)) return q;
  const { autor, ambiente } = q;
  const id = typeof pedido.permitidaId === 'string' && UUID.test(pedido.permitidaId) ? pedido.permitidaId : null;
  if (!id) return fim(400, false, 'Escolha a conta.');
  const c = await p.contaPermitida(id);
  if (c === 'erro') return fim(500, false, 'Não consegui ler a conta agora.');
  if (!c || c.provedor !== 'tecnospeed' || c.tipo !== 'BANK') return fim(404, false, 'Esta conta não é da TecnoSpeed.');
  const g = await p.pagadorVivo(c.cliente_id, ambiente);
  if (g === 'erro' || !g || g.id !== c.pagador_id) return fim(409, false, 'O pagador desta conta não está vivo neste ambiente.');
  let r: RespostaDoProvedor;
  try { r = await p.saida({ metodo: 'GET', caminho: `/api/v1/account/${c.account_id}`, pagador: g.chave_interna }); } catch (x) { return fim(502, false, fraseDaFalha(falhaDe(x))); }
  if (r.status < 200 || r.status > 299) return fim(502, false, `A TecnoSpeed não devolveu a conta (HTTP ${r.status}).`, { http: r.status });
  const lida = lerContaDaTecnoSpeed(r.corpo);
  if (!lida || lida.hash !== c.account_id) return fim(502, false, 'Não consegui ler o estado da conta na resposta da TecnoSpeed.');
  if (lida.status) {
    await p.rpc('_fn_openfinance_tecnospeed_conta_gravar', { p_pagador: g.id, p_account_hash: c.account_id, p_tipo: 'BANK', p_final4: null, p_rotulo: 'conta',
      p_conta_bancaria: null, p_status: lida.status, p_link: false, p_autor: autor, p_simular: false });
  }
  return fim(200, true, lida.status ? `Estado no Open Finance: ${lida.status}.` : 'A TecnoSpeed não informou o estado ainda.', { status_of: lida.status });
}
