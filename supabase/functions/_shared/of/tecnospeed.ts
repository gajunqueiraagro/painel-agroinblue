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
/** o MOTIVO de uma recusa de VALIDAÇÃO do provedor (só 400/409/422): só os campos de mensagem (message/error/errors/details/field), nunca o
 *  corpo inteiro nem cabeçalho; sequência de 6+ dígitos vira "…" (documento, conta); até 240 caracteres. Sem mensagem = nulo. */
export function motivoDoProvedor(status: number, corpo: string): string | null {
  if (status !== 400 && status !== 409 && status !== 422) return null;
  let j: unknown; try { j = JSON.parse(corpo); } catch { return null; }
  const partes: string[] = [];
  const pegar = (v: unknown, prof: number) => {
    if (prof > 3 || partes.length >= 6 || v == null) return;
    if (typeof v === 'string') { if (v.trim()) partes.push(v.trim()); return; }
    if (Array.isArray(v)) { for (const x of v) pegar(x, prof + 1); return; }
    if (typeof v === 'object') {
      const campo = ['field', 'campo', 'property', 'path'].map((k) => Reflect.get(v, k)).find((x) => typeof x === 'string');
      const msg = ['message', 'mensagem', 'msg', 'error', 'erro', 'detail', 'description'].map((k) => Reflect.get(v, k)).find((x) => typeof x === 'string');
      if (typeof msg === 'string' && msg.trim()) partes.push(typeof campo === 'string' ? `${campo}: ${msg.trim()}` : msg.trim());
      for (const k of ['errors', 'erros', 'details', 'detalhes', 'violations']) pegar(Reflect.get(v, k), prof + 1);
    }
  };
  pegar(j, 0);
  const t = [...new Set(partes)].join('; ').replace(/\d{6,}/g, '…').slice(0, 240);
  return t || null;
}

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

/** a conta como a TecnoSpeed devolve: hash, link (uso único) e o estado do Open Finance. A conta pode vir em QUALQUER nível (objeto, lista,
 *  data, data.accounts… — homologação 04/12: criou e a leitura rasa não achou o hash): procura-se o 1º objeto com `accountHash` (ou `hash`)
 *  até 4 níveis; com `alvo` (a conta pedida), prefere o objeto do MESMO número de conta (resposta em lista com várias). */
type Alvo = { banco: string; agencia: string; conta: string };
const HASH_OK = /^[A-Za-z0-9_-]{1,100}$/;
function objetosComHash(v: unknown, prof = 0, acc: object[] = []): object[] {
  if (prof > 4 || !v || typeof v !== 'object') return acc;
  if (Array.isArray(v)) { for (const x of v) objetosComHash(x, prof + 1, acc); return acc; }
  const h = Reflect.get(v, 'accountHash') ?? Reflect.get(v, 'hash');
  if (typeof h === 'string' && HASH_OK.test(h)) acc.push(v);
  for (const k of Object.keys(v)) { const x: unknown = Reflect.get(v, k); if (x && typeof x === 'object') objetosComHash(x, prof + 1, acc); }
  return acc;
}
const soNum = (x: unknown) => (typeof x === 'string' || typeof x === 'number' ? String(x).replace(/\D/g, '') : '');
export function lerContaDaTecnoSpeed(corpo: string, alvo?: Alvo): { hash: string; link: string | null; status: string | null } | null {
  const todos = objetosComHash(json(corpo));
  const doAlvo = alvo ? todos.find((o) => soNum(Reflect.get(o, 'accountNumber')) === alvo.conta.replace(/\D/g, '')
    && (!Reflect.get(o, 'bankCode') || soNum(Reflect.get(o, 'bankCode')) === alvo.banco.replace(/\D/g, ''))) : undefined;
  const j = doAlvo ?? (alvo && todos.length > 1 ? undefined : todos[0]);
  if (!j) return null;
  const hash = String(Reflect.get(j, 'accountHash') ?? Reflect.get(j, 'hash'));
  const link = campo(j, 'openfinanceLink', 'openFinanceLink', 'link');
  const of = campo(j, 'openfinance', 'openFinance');
  const st = campo(j, 'openfinanceStatus', 'openFinanceStatus', 'statusOpenfinance') ?? (of && typeof of === 'object' ? Reflect.get(of, 'status') : null) ?? campo(j, 'status');
  return { hash, link: typeof link === 'string' && /^https:\/\//.test(link) ? link : null, status: typeof st === 'string' ? st.slice(0, 40) : null };
}

/** a FORMA de uma resposta (só os NOMES dos campos, nunca os valores; até 3 níveis, 240 caracteres) — para a frase dizer o que veio */
export function formaDoCorpo(corpo: string): string {
  const f = (v: unknown, prof: number): string => {
    if (Array.isArray(v)) return `[${v.length ? f(v[0], prof + 1) : ''}]`;
    if (v && typeof v === 'object') return prof >= 3 ? '{…}' : `{${Object.keys(v).slice(0, 12).map((k) => { const x: unknown = Reflect.get(v, k); return x && typeof x === 'object' ? `${k}:${f(x, prof + 1)}` : k; }).join(',')}}`;
    return typeof v;
  };
  const j = json(corpo);
  return (j === null ? 'não é JSON' : f(j, 0)).slice(0, 240);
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
  /* O ENDEREÇO VAI NA RAIZ do corpo (homologação 04/12 09:2x: com `address: {…}` a TecnoSpeed respondeu 422 "Campo neighborhood é
     obrigatório"). `neighborhood` está CONFIRMADO pela própria recusa; o número e o CEP vão nas duas grafias usuais (number/addressNumber,
     zipCode/zipcode) até a recusa seguinte ou a doc confirmarem — aí sai a que sobrar. */
  const complemento = txt(e.complemento, 60) ?? undefined;
  const corpo = JSON.stringify({ name: nome, cpfCnpj: doc, statementActived: true,
    street: rua, number: numero, addressNumber: numero, complement: complemento, neighborhood: bairro, city: cidade, state: uf, zipCode: cep, zipcode: cep });
  let r: RespostaDoProvedor;
  try { r = await p.saida({ metodo: 'POST', caminho: '/api/v1/payer', corpo }); } catch (x) { return fim(502, false, fraseDaFalha(falhaDe(x))); }
  if (r.status < 200 || r.status > 299) {
    const motivo = motivoDoProvedor(r.status, r.corpo);
    return fim(502, false, `A TecnoSpeed recusou o cadastro do pagador (HTTP ${r.status}${motivo ? `: ${motivo}` : ''}). Nada foi gravado aqui.`, { http: r.status });
  }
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
/** OF-TERMO-01 — a frase da trava (a tela mostra no formulário e oferece o passo do termo) */
export const FRASE_SEM_TERMO = 'Esta conta ainda não tem o termo de autorização assinado: faça o passo 2 (Termo) e peça a assinatura do titular. Nada foi criado.';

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
  /* OF-TERMO-01 (119930) — a TRAVA: sem o termo de autorização ASSINADO que inclui esta conta do sistema, o link do banco não sai (nem a prévia) */
  const termo = await p.rpc('_fn_of_termo_conta_liberada', { p_conta_bancaria: contaSistema });
  if (termo.error) return fim(500, false, 'Não consegui conferir o termo de autorização agora. Nada foi criado.');
  if (termo.data !== true) return fim(409, false, FRASE_SEM_TERMO, { sem_termo: true });
  if (pedido.simular === true) {
    return fim(200, true, `Vou criar na TecnoSpeed a conta do banco ${banco}, agência ${agencia}, conta final ${conta.slice(-4)} e gerar o link de autorização.`, { simulado: true });
  }
  /* EM LISTA (homologação 04/12: 422 "Corpo da requisição deve ser do tipo um(a) array") — uma conta por pedido */
  const corpo = JSON.stringify([{ bankCode: banco, agency: agencia, agencyDigit: txt(pedido.agenciaDigito, 2) ?? undefined,
    accountNumber: conta, accountNumberDigit: txt(pedido.contaDigito, 2) ?? undefined, statementActived: true }]);
  let r: RespostaDoProvedor;
  try { r = await p.saida({ metodo: 'POST', caminho: '/api/v1/account', corpo, pagador: g.chave_interna }); } catch (x) { return fim(502, false, fraseDaFalha(falhaDe(x))); }
  const alvo = { banco, agencia, conta };
  const motivo = r.status < 200 || r.status > 299 ? motivoDoProvedor(r.status, r.corpo) : null;
  /* já existe lá (um pedido anterior criou e a resposta não foi lida): a conta se acha na LISTA das contas do pagador */
  const jaExiste = (r.status === 409 || r.status === 422) && !!motivo && /j[áa] (existe|cadastrad)|already|duplicad/i.test(motivo);
  if ((r.status < 200 || r.status > 299) && !jaExiste) {
    return fim(502, false, `A TecnoSpeed recusou a conta (HTTP ${r.status}${motivo ? `: ${motivo}` : ''}). Nada foi gravado aqui.`, { http: r.status });
  }
  let lida = jaExiste ? null : lerContaDaTecnoSpeed(r.corpo, alvo);
  let forma = jaExiste ? '' : formaDoCorpo(r.corpo);
  if (!lida) {
    let l: RespostaDoProvedor | null = null;
    try { l = await p.saida({ metodo: 'GET', caminho: '/api/v1/account', pagador: g.chave_interna }); } catch { l = null; }
    if (l && l.status >= 200 && l.status <= 299) { lida = lerContaDaTecnoSpeed(l.corpo, alvo); if (!lida) forma = `${forma} · lista: ${formaDoCorpo(l.corpo)}`; }
  }
  if (!lida) return fim(502, false, `A TecnoSpeed ${jaExiste ? 'diz que a conta já existe' : 'criou a conta'}, mas não achei o accountHash na resposta (forma: ${forma || '—'}). Nada foi gravado aqui.`);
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
  /* BUG 10:48: a conta já criada e ainda PENDENTE — se a TecnoSpeed devolve o link, ele volta à TELA (o "Copiar link" da linha; nunca ao banco) */
  return fim(200, true, lida.status ? `Estado no Open Finance: ${lida.status}.` : 'A TecnoSpeed não informou o estado ainda.', { status_of: lida.status, link: lida.link });
}

/* ─── OF-TECNOSPEED-F4 — o EXTRATO: protocolo (gasta crédito; o limite é do banco: 4/dia de Brasília + 6 h, BANK e CREDIT_CARD separados) →
 * resultado (não gasta) → a TELA converte (`transacoesDaTecnoSpeed`, do Code 2) e segue a MESMA prévia do OFX. Saldo e cartões. ──────── */
export interface ContaDoExtrato { id: string; cliente_id: string; account_id: string; tipo: string; final4: string | null; pagador_id: string | null; provedor: string; item_id: string }
export interface PecasExtrato extends PecasTecnoSpeed {
  contaDoExtrato: (id: string) => Promise<ContaDoExtrato | null | 'erro'>;
  protocolo: (uniqueId: string) => Promise<{ conta_permitida_id: string; sucesso: boolean | null; tipo: string } | null | 'erro'>;
}
/** a FOLGA da busca: a data da transação pode vir antes da do lançamento (boleto; Itaú, Bradesco, Santander) → sempre 2 dias a mais */
export const FOLGA_DIAS = 2;
const DATA = /^\d{4}-\d{2}-\d{2}$/;
export function comFolga(de: string, dias = FOLGA_DIAS): string {
  const d = new Date(`${de}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - dias); return d.toISOString().slice(0, 10);
}
/** o accountHash da conta (o cartão guarda '<hash>#cc<final4>') */
export const hashDaConta = (accountId: string): string => accountId.split('#cc')[0];
const horaBr = (iso: unknown) => {
  if (typeof iso !== 'string') return '';
  const d = new Date(iso); if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

async function contaEPagador(id: unknown, ambiente: Ambiente, p: PecasExtrato): Promise<{ c: ContaDoExtrato; g: PagadorDoBanco } | RespostaDaBorda> {
  const pid = typeof id === 'string' && UUID.test(id) ? id : null;
  if (!pid) return fim(400, false, 'Escolha a conta.');
  const c = await p.contaDoExtrato(pid);
  if (c === 'erro') return fim(500, false, 'Não consegui ler a conta agora.');
  if (!c || c.provedor !== 'tecnospeed') return fim(404, false, 'Esta conta não é da TecnoSpeed.');
  const g = await p.pagadorVivo(c.cliente_id, ambiente);
  if (g === 'erro' || !g || g.id !== c.pagador_id) return fim(409, false, 'O pagador desta conta não está vivo neste ambiente.');
  return { c, g };
}

/** 4.1 BUSCAR = criar o protocolo (o único passo que gasta crédito): reserva no banco ANTES de sair; o uniqueId é gravado na hora */
export async function buscarExtrato(pedido: { token: string | null; permitidaId: unknown; de: unknown; ate: unknown; hoje?: unknown }, p: PecasExtrato): Promise<RespostaDaBorda> {
  const q = await quem(pedido.token, p);
  if (!('autor' in q)) return q;
  const { autor, ambiente } = q;
  const ce = await contaEPagador(pedido.permitidaId, ambiente, p);
  if (!('c' in ce)) return ce;
  const { c, g } = ce;
  const hoje = pedido.hoje === true;
  const de = typeof pedido.de === 'string' && DATA.test(pedido.de) ? pedido.de : null;
  const ate = typeof pedido.ate === 'string' && DATA.test(pedido.ate) ? pedido.ate : null;
  if (!hoje && (!de || !ate || de > ate)) return fim(400, false, 'Escolha o período (de ≤ até).');
  const tipo = c.tipo === 'CREDIT' ? 'CREDIT_CARD' : 'BANK';
  if (tipo === 'CREDIT_CARD' && !(c.final4 && /^\d{4}$/.test(c.final4))) return fim(409, false, 'O cartão está sem os 4 últimos dígitos.');
  const res = await p.rpc('_fn_openfinance_protocolo_reservar', { p_conta: c.id, p_tipo: tipo });
  if (res.error || !res.data || typeof res.data !== 'object') return fim(500, false, 'Não consegui conferir o limite de buscas agora. Nada foi pedido ao banco.');
  if (Reflect.get(res.data, 'ok') !== true) {
    const motivo = String(Reflect.get(res.data, 'motivo') ?? '');
    const prox = horaBr(Reflect.get(res.data, 'proxima_em'));
    const frase = motivo === 'em_andamento' ? 'Já há uma busca em andamento nesta conta: acompanhe o resultado.'
      : motivo === 'limite_do_dia' ? `As 4 buscas de hoje desta conta já foram usadas. Próxima busca possível: ${prox}.`
      : `O banco só permite uma busca a cada 6 horas por conta. Próxima busca possível: ${prox}.`;
    return fim(429, false, frase, { motivo, proxima_em: Reflect.get(res.data, 'proxima_em') ?? null });
  }
  const inicio = de ? comFolga(de) : null;
  const corpo = JSON.stringify({ accountHash: hashDaConta(c.account_id), statementType: tipo, ...(tipo === 'CREDIT_CARD' ? { cardNumber: c.final4 } : {}),
    ...(hoje ? { today: true } : { dateStart: inicio, dateEnd: ate }) });
  let r: RespostaDoProvedor;
  try { r = await p.saida({ metodo: 'POST', caminho: '/api/v1/statement/openfinance', corpo, pagador: g.chave_interna }); } catch (x) { return fim(502, false, fraseDaFalha(falhaDe(x))); }
  if (r.status < 200 || r.status > 299) return fim(502, false, `O banco não aceitou a busca (HTTP ${r.status}). Nada foi gasto do limite.`, { http: r.status });
  const uid = campo(json(r.corpo), 'uniqueId', 'uniqueid', 'protocol');
  if (typeof uid !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(uid)) return fim(502, false, 'A TecnoSpeed aceitou a busca mas não devolveu o protocolo (uniqueId). Me mande este texto.');
  const reg = await p.rpc('_fn_openfinance_protocolo_registrar', { p_conta: c.id, p_tipo: tipo, p_final4: tipo === 'CREDIT_CARD' ? c.final4 : null, p_unique_id: uid,
    p_inicio: hoje ? null : inicio, p_fim: hoje ? null : ate, p_hoje: hoje, p_autor: autor });
  if (reg.error) return fim(500, false, `A busca foi pedida (protocolo ${uid}), mas não consegui gravá-la aqui. Me mande este texto.`, { unique_id: uid });
  return fim(200, true, 'Busca pedida ao banco. O resultado pode levar alguns minutos.', { unique_id: uid, tipo, de: inicio, ate: hoje ? null : ate });
}

/** o estado do protocolo como a TecnoSpeed devolve (statement.status) */
export function estadoDoProtocolo(corpo: unknown): { status: string | null; pronto: boolean; sucesso: boolean | null } {
  const st = campo(corpo, 'statement');
  const s = (st && typeof st === 'object' ? Reflect.get(st, 'status') : null) ?? campo(corpo, 'status');
  const status = typeof s === 'string' ? s.toUpperCase().slice(0, 40) : null;
  if (status === 'SUCCESS' || status === 'SUCESSO' || status === 'COMPLETED') return { status, pronto: true, sucesso: true };
  if (status === 'ERROR' || status === 'FAILED' || status === 'ERRO' || status === 'REJECTED') return { status, pronto: true, sucesso: false };
  return { status, pronto: false, sucesso: null };
}

/** 4.2 RESULTADO (não gasta crédito; o provedor deixa 3/min): pronto → o corpo vai à TELA (que converte e abre a prévia de sempre) */
export async function resultadoDoExtrato(pedido: { token: string | null; uniqueId: unknown }, p: PecasExtrato): Promise<RespostaDaBorda> {
  const q = await quem(pedido.token, p);
  if (!('autor' in q)) return q;
  const { ambiente } = q;
  const uid = typeof pedido.uniqueId === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(pedido.uniqueId) ? pedido.uniqueId : null;
  if (!uid) return fim(400, false, 'Protocolo inválido.');
  const pr = await p.protocolo(uid);
  if (pr === 'erro') return fim(500, false, 'Não consegui ler o protocolo agora.');
  if (!pr) return fim(404, false, 'Protocolo desconhecido.');
  const ce = await contaEPagador(pr.conta_permitida_id, ambiente, p);
  if (!('c' in ce)) return ce;
  let r: RespostaDoProvedor;
  try { r = await p.saida({ metodo: 'GET', caminho: `/api/v1/statement/openfinance/${uid}`, pagador: ce.g.chave_interna }); } catch (x) { return fim(502, false, fraseDaFalha(falhaDe(x))); }
  if (r.status < 200 || r.status > 299) return fim(502, false, `A TecnoSpeed não devolveu o protocolo (HTTP ${r.status}).`, { http: r.status });
  const corpo = json(r.corpo);
  if (!corpo || typeof corpo !== 'object') return fim(502, false, 'Não consegui ler a resposta do protocolo.');
  const e = estadoDoProtocolo(corpo);
  if (!e.pronto) return fim(200, true, 'O banco ainda está preparando o extrato. Tente de novo em 1 minuto.', { pronto: false, status: e.status });
  const st = campo(corpo, 'statement');
  const dentro = st && typeof st === 'object' ? st : corpo;   // o corpo da doc aninha as transações em `statement`
  const tr = campo(dentro, 'transaction', 'transactions') ?? campo(corpo, 'transaction', 'transactions');
  const dup = campo(dentro, 'transactionDuplicated') ?? campo(corpo, 'transactionDuplicated');
  const conta = (v: unknown) => (Array.isArray(v) ? v.length : v && typeof v === 'object'
    ? ['credit', 'debit'].reduce((s, k) => s + (Array.isArray(Reflect.get(v, k)) ? Reflect.get(v, k).length : 0), 0) : 0);
  await p.rpc('_fn_openfinance_protocolo_atualizar', { p_unique_id: uid, p_status: e.status ?? 'FIM', p_sucesso: e.sucesso, p_motivo: null,
    p_n_transacoes: conta(tr), p_n_repetidas: conta(dup) });
  if (!e.sucesso) return fim(200, false, `O banco não conseguiu gerar o extrato (${e.status}). A busca que falha não gasta o limite.`, { pronto: true, status: e.status });
  return fim(200, true, 'Extrato pronto: confira na prévia.', { pronto: true, status: e.status, resposta: corpo, permitida_id: ce.c.id, tipo: pr.tipo, cartao_final4: ce.c.final4 });
}

/** [conferir na doc] o caminho das rotas de SALDO e de LISTAGEM DE CARTÕES (o kickoff confirmou que existem; o caminho exato não está no
 *  resumo). Um lugar só: trocar aqui quando a doc for lida. Ambas ficam sob /api/v1/account (já nos CaminhosPermitidos). */
export const CAMINHO_DO_SALDO = (hash: string) => `/api/v1/account/${hash}/balance`;
export const CAMINHO_DOS_CARTOES = (hash: string) => `/api/v1/account/${hash}/cards`;

/** 4.3 SALDO atual (6 em 6 h no provedor) → `openfinance_saldos` pela MESMA função da Pluggy (item = chave do pagador, account = hash) */
export async function saldoDaConta(pedido: { token: string | null; permitidaId: unknown }, p: PecasExtrato): Promise<RespostaDaBorda> {
  const q = await quem(pedido.token, p);
  if (!('autor' in q)) return q;
  const { autor, ambiente } = q;
  const ce = await contaEPagador(pedido.permitidaId, ambiente, p);
  if (!('c' in ce)) return ce;
  if (ce.c.tipo !== 'BANK') return fim(400, false, 'Saldo só da conta corrente.');
  let r: RespostaDoProvedor;
  try { r = await p.saida({ metodo: 'GET', caminho: CAMINHO_DO_SALDO(ce.c.account_id), pagador: ce.g.chave_interna }); } catch (x) { return fim(502, false, fraseDaFalha(falhaDe(x))); }
  if (r.status === 404) return fim(502, false, 'A rota de saldo da TecnoSpeed ainda não confere com a documentação (HTTP 404): me chame.');
  if (r.status === 429) return fim(429, false, 'O banco só deixa ler o saldo a cada 6 horas.');
  if (r.status < 200 || r.status > 299) return fim(502, false, `A TecnoSpeed não devolveu o saldo (HTTP ${r.status}).`, { http: r.status });
  const j = json(r.corpo);
  const bruto = campo(j, 'balance', 'saldo', 'amount', 'availableAmount');
  const saldo = typeof bruto === 'number' ? bruto : typeof bruto === 'string' && /^-?\d+(\.\d+)?$/.test(bruto.trim()) ? Number(bruto) : null;
  if (saldo === null) return fim(502, false, 'Não consegui ler o saldo na resposta da TecnoSpeed.');
  const em = campo(j, 'balanceDate', 'updatedAt', 'lastUpdate', 'date');
  const quando = typeof em === 'string' && !Number.isNaN(new Date(em).getTime()) ? em : null;
  const g = await p.rpc('_fn_openfinance_saldo_registrar', { p_item: ce.c.item_id, p_account: ce.c.account_id, p_saldo: saldo, p_saldo_em: quando, p_autor: autor });
  if (g.error) return fim(g.error.code === '22023' ? 409 : 500, false, g.error.code === '22023' ? 'Ligue esta conta do banco a uma conta do sistema antes de gravar o saldo.' : 'Não consegui gravar o saldo.', { saldo });
  return fim(200, true, 'Saldo do banco gravado.', { saldo, saldo_em: quando });
}

/** 4.4 CARTÕES: a autorização da conta já libera os cartões do mesmo banco; listar → ligar cada um (linha CREDIT '<hash>#cc<final4>') */
export async function cartoesDaConta(pedido: { token: string | null; permitidaId: unknown }, p: PecasExtrato): Promise<RespostaDaBorda> {
  const q = await quem(pedido.token, p);
  if (!('autor' in q)) return q;
  const ce = await contaEPagador(pedido.permitidaId, q.ambiente, p);
  if (!('c' in ce)) return ce;
  if (ce.c.tipo !== 'BANK') return fim(400, false, 'Os cartões se listam pela conta corrente.');
  let r: RespostaDoProvedor;
  try { r = await p.saida({ metodo: 'GET', caminho: CAMINHO_DOS_CARTOES(ce.c.account_id), pagador: ce.g.chave_interna }); } catch (x) { return fim(502, false, fraseDaFalha(falhaDe(x))); }
  if (r.status === 404) return fim(502, false, 'A rota de cartões da TecnoSpeed ainda não confere com a documentação (HTTP 404): me chame.');
  if (r.status < 200 || r.status > 299) return fim(502, false, `A TecnoSpeed não devolveu os cartões (HTTP ${r.status}).`, { http: r.status });
  const j = json(r.corpo);
  const lista = Array.isArray(j) ? j : campo(j, 'cards', 'creditCards', 'data');
  const finais = (Array.isArray(lista) ? lista : []).map((x) => {
    const n = x && typeof x === 'object' ? campo(x, 'cardNumber', 'lastDigits', 'number', 'finalNumber') : null;
    const d = typeof n === 'string' || typeof n === 'number' ? String(n).replace(/\D/g, '').slice(-4) : '';
    return d.length === 4 ? d : null;
  }).filter((d): d is string => d !== null);
  return fim(200, true, finais.length ? `${finais.length} cartão(ões) neste banco.` : 'Nenhum cartão liberado ainda (os cartões demoram um pouco mais que o extrato).', { cartoes: [...new Set(finais)] });
}

export async function ligarCartao(pedido: { token: string | null; permitidaId: unknown; final4: unknown; contaBancariaId: unknown; rotulo: unknown }, p: PecasExtrato): Promise<RespostaDaBorda> {
  const q = await quem(pedido.token, p);
  if (!('autor' in q)) return q;
  const ce = await contaEPagador(pedido.permitidaId, q.ambiente, p);
  if (!('c' in ce)) return ce;
  const final4 = typeof pedido.final4 === 'string' && /^\d{4}$/.test(pedido.final4) ? pedido.final4 : null;
  const contaSistema = typeof pedido.contaBancariaId === 'string' && UUID.test(pedido.contaBancariaId) ? pedido.contaBancariaId : null;
  const rotulo = txt(pedido.rotulo, 80);
  if (ce.c.tipo !== 'BANK' || !final4 || !contaSistema || !rotulo) return fim(400, false, 'Escolha o cartão (4 dígitos) e o cartão do sistema que recebe a fatura.');
  const w = await p.rpc('_fn_openfinance_tecnospeed_conta_gravar', { p_pagador: ce.g.id, p_account_hash: ce.c.account_id, p_tipo: 'CREDIT', p_final4: final4, p_rotulo: rotulo,
    p_conta_bancaria: contaSistema, p_status: null, p_link: false, p_autor: q.autor, p_simular: false });
  if (w.error) return fim(w.error.code === '42501' || w.error.code === '23505' ? 409 : 500, false,
    w.error.code === '42501' ? 'O cartão do sistema não é deste cliente.' : w.error.code === '23505' ? 'Este cartão (ou o do sistema) já está ligado.' : 'Não consegui ligar o cartão.');
  return fim(200, true, `Cartão final ${final4} ligado.`, { permitida_id: w.data && typeof w.data === 'object' ? Reflect.get(w.data, 'id') : null });
}

/* ─── OF-TECNOSPEED-F5 (D1–D3) — a "Chave da TecnoSpeed" do cliente: a tela pede a chave PÚBLICA, cifra o par NO NAVEGADOR e manda só o
 * envelope; a borda o repassa à Lambda (que testa no /oauth/token e grava no segredo do pagador) e só então marca no banco
 * "cadastrada em DD/MM · ambiente · por". A borda nunca abre o envelope. ──────────────────────────────────────────────────────────── */
export const CAMINHO_DA_CHAVE_PUBLICA_BORDA = '/agro-chave-publica';
export const CAMINHO_GRAVAR_OPERATIONAL_BORDA = '/agro-gravar-operational';

export async function chavePublica(pedido: { token: string | null }, p: PecasTecnoSpeed): Promise<RespostaDaBorda> {
  const q = await quem(pedido.token, p);
  if (!('autor' in q)) return q;
  let r: RespostaDoProvedor;
  try { r = await p.saida({ metodo: 'GET', caminho: CAMINHO_DA_CHAVE_PUBLICA_BORDA }); } catch (x) { return fim(502, false, fraseDaFalha(falhaDe(x))); }
  if (r.status !== 200 || !/^[A-Za-z0-9+/=]{200,2000}$/.test(r.corpo)) return fim(502, false, 'A Lambda não devolveu a chave de envio (suba o of-saida.zip novo e o template da F5).');
  return fim(200, true, 'ok', { publica: r.corpo, ambiente: q.ambiente });
}

export async function gravarChaveDoPagador(pedido: { token: string | null; clienteId: unknown; envelope: unknown }, p: PecasTecnoSpeed): Promise<RespostaDaBorda> {
  const q = await quem(pedido.token, p);
  if (!('autor' in q)) return q;
  const clienteId = typeof pedido.clienteId === 'string' && UUID.test(pedido.clienteId) ? pedido.clienteId : null;
  const env = typeof pedido.envelope === 'string' && pedido.envelope.length <= 8192 && pedido.envelope.startsWith('{"v":1,') ? pedido.envelope : null;
  if (!clienteId || !env) return fim(400, false, 'Cole o Client ID e o Client Secret da chave operational.');
  const g = await p.pagadorVivo(clienteId, q.ambiente);
  if (g === 'erro') return fim(500, false, 'Não consegui ler o cadastro agora. Nada foi gravado.');
  if (!g) return fim(409, false, 'Cadastre primeiro o pagador deste cliente na TecnoSpeed (neste ambiente).');
  let r: RespostaDoProvedor;
  try { r = await p.saida({ metodo: 'POST', caminho: CAMINHO_GRAVAR_OPERATIONAL_BORDA, corpo: env, pagador: g.chave_interna }); }
  catch (x) {
    const f = falhaDe(x);
    if (f === 'credencial') return fim(422, false, 'A TecnoSpeed recusou esta chave: confira se é a OPERATIONAL deste pagador, do ambiente certo, e se o segredo foi colado inteiro. Nada foi gravado.');
    if (f === 'pedido') return fim(422, false, 'A chave não chegou inteira à Lambda (cifra). Recarregue a tela e cole de novo. Nada foi gravado.');
    return fim(502, false, fraseDaFalha(f));
  }
  if (r.status !== 200) return fim(502, false, 'A Lambda não confirmou a gravação. Nada foi marcado aqui.');
  const m = await p.rpc('_fn_openfinance_operational_marcar', { p_pagador: g.id, p_autor: q.autor });
  if (m.error || !m.data || typeof m.data !== 'object') return fim(500, false, 'A chave foi gravada no cofre, mas não consegui marcar aqui. Clique em Atualizar.');
  return fim(200, true, Reflect.get(m.data, 'troca') === true ? 'Chave trocada no cofre.' : 'Chave cadastrada no cofre.',
    { cadastrada_em: Reflect.get(m.data, 'cadastrada_em') ?? null, ambiente: q.ambiente, troca: Reflect.get(m.data, 'troca') === true });
}
