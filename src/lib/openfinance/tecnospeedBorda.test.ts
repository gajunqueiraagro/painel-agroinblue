/**
 * OF-TECNOSPEED-F3 — a borda TecnoSpeed (pagador → conta → link → estado) com o provedor e o banco FALSOS; dados SINTÉTICOS.
 *   B1 só o admin, e só com o ambiente configurado · B2 pagador: prévia não chama a TecnoSpeed nem grava; gravar = POST /api/v1/payer SEM
 *   pagador (management) e só depois o banco; recusa do provedor = nada gravado · B3 já cadastrado = nada sai · B4 conta: sem a chave do
 *   pagador = recusa antes da saída; POST /api/v1/account COM a chave interna; o link volta à tela e NUNCA vai ao banco · B5 resposta sem
 *   accountHash = nada gravado · B6 estado pelo GET da conta grava só o estado · B7 nenhuma resposta leva CPF inteiro, agência/conta ou corpo
 *   B8 (F5) a chave pública pelo caminho especial · B9 (F5) a chave do pagador: o ENVELOPE vai intacto à Lambda com a chave interna; só o
 *   aceite da Lambda marca no banco; recusa = nada marcado; sem pagador = nada sai
 */
import { describe, expect, it } from 'vitest';
import { FRASE_SEM_TERMO, formaDoCorpo, motivoDoProvedor, cadastrarPagador, chaveInternaDoPagador, chavePublica, criarConta, estadoDaConta, gravarChaveDoPagador, lerContaDaTecnoSpeed, type PecasTecnoSpeed, type PagadorDoBanco } from '../../../supabase/functions/_shared/of/tecnospeed';
import { FalhaDaSaida } from '../../../supabase/functions/_shared/of/clienteSaida';

const CLI = '43f32d07-dba8-4670-900c-bf645440c04a';
const CONTA_SIS = '11111111-2222-3333-4444-555555555555';
const PERM = '99999999-8888-7777-6666-555555555555';
const DOC = '12345678901';
const END = { rua: 'Rua Sintética', numero: '10', bairro: 'Centro', cidade: 'Cidade Teste', uf: 'mg', cep: '38.000-000' };

function pecas(o: { admin?: boolean; ambiente?: 'producao' | 'homologacao' | null; pagador?: PagadorDoBanco | null; resposta?: { status: number; corpo: string }; falha?: string;
  respostas?: Array<{ status: number; corpo: string }>; semTermo?: boolean } = {}) {
  const saidas: Array<{ metodo: string; caminho: string; corpo?: string; pagador?: string }> = [];
  const rpcs: Array<{ nome: string; args: Record<string, unknown> }> = [];
  const p: PecasTecnoSpeed = {
    autorDoToken: async () => 'u-admin',
    ehAdmin: async () => o.admin ?? true,
    ambiente: o.ambiente === undefined ? 'homologacao' : o.ambiente,
    saida: async (x) => {
      saidas.push(x);
      if (o.falha) throw new FalhaDaSaida(o.falha);
      return o.respostas?.shift() ?? o.resposta ?? { status: 201, corpo: '{}' };
    },
    rpc: async (nome, args) => {
      rpcs.push({ nome, args });
      /* OF-TERMO-01: a trava da conta (o termo assinado inclui a conta do sistema) */
      if (nome === '_fn_of_termo_conta_liberada') return { data: !o.semTermo, error: null };
      return { data: { ok: true, id: PERM }, error: null };
    },
    pagadorVivo: async () => (o.pagador === undefined ? null : o.pagador),
    contaPermitida: async () => ({ id: PERM, cliente_id: CLI, account_id: 'hashSint1', tipo: 'BANK', pagador_id: 'pag-1', provedor: 'tecnospeed' }),
  };
  return { p, saidas, rpcs };
}
/** OF-TERMO-01: as GRAVAÇÕES (a conferência do termo não grava nada) */
const gravacoes = (l: Array<{ nome: string; args: Record<string, unknown> }>) => l.filter(r => r.nome !== '_fn_of_termo_conta_liberada');
const PAG: PagadorDoBanco = { id: 'pag-1', chave_interna: chaveInternaDoPagador(CLI, 'homologacao'), ambiente: 'homologacao', operational_cadastrada_em: '2026-12-03T20:00:00Z' };

describe('OF-TECNOSPEED-F3 — a borda TecnoSpeed', () => {
  it('B12 (OF-TERMO-01) sem o termo assinado da conta do sistema: a conta NÃO sai (nem a prévia), nada gravado; com ele, segue', async () => {
    const pedido = { token: 't', clienteId: CLI, banco: '341', agencia: '1234', conta: '56789', contaBancariaId: CONTA_SIS, rotulo: 'Itaú Sintético' };
    const a = pecas({ pagador: PAG, semTermo: true });
    const r = await criarConta(pedido, a.p);
    expect(r.status).toBe(409);
    expect(r.corpo).toMatchObject({ ok: false, frase: FRASE_SEM_TERMO, sem_termo: true });
    expect(a.saidas).toHaveLength(0);
    expect(a.rpcs.map(x => x.nome)).toEqual(['_fn_of_termo_conta_liberada']);
    expect(a.rpcs[0].args).toEqual({ p_conta_bancaria: CONTA_SIS });
    expect((await criarConta({ ...pedido, simular: true }, pecas({ pagador: PAG, semTermo: true }).p)).status).toBe(409);
    const b = pecas({ pagador: PAG });
    expect((await criarConta({ ...pedido, simular: true }, b.p)).corpo).toMatchObject({ ok: true, simulado: true });
  });

  it('B1 só o admin, só com o ambiente configurado; a chave interna é determinística e sem dado pessoal', async () => {
    expect((await cadastrarPagador({ token: 't', clienteId: CLI, nome: 'X', documento: DOC, endereco: END }, pecas({ admin: false }).p)).status).toBe(403);
    expect((await cadastrarPagador({ token: 't', clienteId: CLI, nome: 'X', documento: DOC, endereco: END }, pecas({ ambiente: null }).p)).status).toBe(503);
    expect((await cadastrarPagador({ token: null, clienteId: CLI, nome: 'X', documento: DOC, endereco: END }, pecas().p)).status).toBe(401);
    expect(chaveInternaDoPagador(CLI, 'producao')).toBe('c43f32d07dba8-prod');
    expect(chaveInternaDoPagador(CLI, 'homologacao')).toMatch(/^[A-Za-z0-9_-]{1,64}$/);
  });

  it('B2 pagador: a prévia não sai; gravar = POST /api/v1/payer pela MANAGEMENT (sem pagador) e só depois o banco; recusa = nada gravado', async () => {
    const a = pecas();
    const previa = await cadastrarPagador({ token: 't', clienteId: CLI, nome: 'Fazenda Sintética', documento: DOC, endereco: END, simular: true }, a.p);
    expect(previa.corpo).toMatchObject({ ok: true, simulado: true });
    expect(a.saidas).toHaveLength(0);
    expect(a.rpcs.map((r) => r.args.p_simular)).toEqual([true]);
    const b = pecas();
    const g = await cadastrarPagador({ token: 't', clienteId: CLI, nome: 'Fazenda Sintética', documento: DOC, endereco: END }, b.p);
    expect(g.corpo).toMatchObject({ ok: true, novo: true, chave_interna: 'c43f32d07dba8-homolog' });
    expect(b.saidas).toHaveLength(1);
    expect(b.saidas[0]).toMatchObject({ metodo: 'POST', caminho: '/api/v1/payer' });
    expect(b.saidas[0].pagador).toBeUndefined();
    /* o endereço na RAIZ (a recusa de homologação 04/12: "Campo neighborhood é obrigatório" com o endereço aninhado) */
    const enviado = JSON.parse(b.saidas[0].corpo ?? '{}');
    expect(enviado).toMatchObject({ cpfCnpj: DOC, statementActived: true, neighborhood: END.bairro, city: END.cidade, state: 'MG', zipCode: '38000000', street: END.rua });
    expect(enviado.address).toBeUndefined();
    expect(b.rpcs.map((r) => r.args.p_simular)).toEqual([true, false]);
    expect(b.rpcs[1].args.p_documento_final4).toBe('8901');
    const c = pecas({ resposta: { status: 422, corpo: '{"erro":"cpf sintético"}' } });
    const rec = await cadastrarPagador({ token: 't', clienteId: CLI, nome: 'Fazenda Sintética', documento: DOC, endereco: END }, c.p);
    expect(rec.corpo.ok).toBe(false);
    expect(c.rpcs.map((r) => r.args.p_simular)).toEqual([true]);
    /* 04/12 07:5x: a recusa de VALIDAÇÃO traz o motivo do provedor (só mensagens; ver B10) — o corpo inteiro nunca */
    expect(rec.corpo.frase).toContain('HTTP 422: cpf sintético');
    const d = pecas({ falha: 'credencial' });
    expect((await cadastrarPagador({ token: 't', clienteId: CLI, nome: 'F', documento: DOC, endereco: END }, d.p)).corpo.frase).toContain('recusou a chave');
    expect((await cadastrarPagador({ token: 't', clienteId: CLI, nome: 'F', documento: '123', endereco: END }, pecas().p)).status).toBe(400);
    expect((await cadastrarPagador({ token: 't', clienteId: CLI, nome: 'F', documento: DOC, endereco: { ...END, cep: '1' } }, pecas().p)).status).toBe(400);
  });

  it('B3 pagador já cadastrado neste ambiente: nada sai, nada se grava', async () => {
    const a = pecas({ pagador: PAG });
    const r = await cadastrarPagador({ token: 't', clienteId: CLI, nome: 'F', documento: DOC, endereco: END }, a.p);
    expect(r.corpo).toMatchObject({ ok: true, novo: false });
    expect(a.saidas).toHaveLength(0);
    expect(gravacoes(a.rpcs)).toHaveLength(0);
  });

  it('B4 conta: sem pagador ou sem a chave dele = recusa ANTES da saída; com ela, POST /api/v1/account com a chave interna; o link volta à tela e nunca ao banco', async () => {
    const pedido = { token: 't', clienteId: CLI, banco: '341', agencia: '0001', conta: '12345-6', contaBancariaId: CONTA_SIS, rotulo: 'Itaú · cc' };
    const sem = pecas();
    expect((await criarConta(pedido, sem.p)).status).toBe(409);
    const semChave = pecas({ pagador: { ...PAG, operational_cadastrada_em: null } });
    const r0 = await criarConta(pedido, semChave.p);
    expect(r0.corpo.frase).toContain('chave da TecnoSpeed');
    expect(semChave.saidas).toHaveLength(0);
    const LINK = 'https://link.sintetico.exemplo/abc';
    const a = pecas({ pagador: PAG, resposta: { status: 201, corpo: JSON.stringify({ accountHash: 'hashSint1', openfinanceLink: LINK, openfinance: { status: 'PENDING' } }) } });
    const r = await criarConta(pedido, a.p);
    expect(r.corpo).toMatchObject({ ok: true, link: LINK, status_of: 'PENDING', permitida_id: PERM });
    expect(a.saidas[0]).toMatchObject({ metodo: 'POST', caminho: '/api/v1/account', pagador: PAG.chave_interna });
    /* EM LISTA (o 422 de homologação: "deve ser do tipo array"), uma conta */
    const enviada = JSON.parse(a.saidas[0].corpo ?? '[]');
    expect(Array.isArray(enviada) && enviada.length === 1).toBe(true);
    expect(enviada[0]).toMatchObject({ bankCode: '341', agency: '0001', accountNumber: '123456', statementActived: true });
    expect(gravacoes(a.rpcs)).toHaveLength(1);
    expect(gravacoes(a.rpcs)[0].args).toMatchObject({ p_account_hash: 'hashSint1', p_tipo: 'BANK', p_link: true, p_status: 'PENDING', p_conta_bancaria: CONTA_SIS });
    expect(JSON.stringify(a.rpcs)).not.toContain(LINK);
    const prev = pecas({ pagador: PAG });
    expect((await criarConta({ ...pedido, simular: true }, prev.p)).corpo.frase).toContain('final 3456');
    expect(prev.saidas).toHaveLength(0);
  });

  it('B5 resposta sem accountHash: nada gravado; a leitura aceita a variante openFinanceLink e o hash dentro de data', async () => {
    const a = pecas({ pagador: PAG, resposta: { status: 200, corpo: '{"ok":true}' } });
    const r = await criarConta({ token: 't', clienteId: CLI, banco: '341', agencia: '1', conta: '2', contaBancariaId: CONTA_SIS, rotulo: 'x' }, a.p);
    expect(r.corpo.ok).toBe(false);
    expect(gravacoes(a.rpcs)).toHaveLength(0);
    expect(lerContaDaTecnoSpeed('{"data":{"accountHash":"h2","openFinanceLink":"https://x.exemplo/1","status":"ACTIVE"}}')).toEqual({ hash: 'h2', link: 'https://x.exemplo/1', status: 'ACTIVE' });
    expect(lerContaDaTecnoSpeed('{"accountHash":"h 3"}')).toBeNull();
    /* a resposta em lista (ou data: [...]): a 1ª conta */
    expect(lerContaDaTecnoSpeed('[{"accountHash":"h5","openfinanceLink":"https://x.exemplo/5"}]')).toMatchObject({ hash: 'h5', link: 'https://x.exemplo/5' });
    expect(lerContaDaTecnoSpeed('{"data":[{"accountHash":"h6"}]}')?.hash).toBe('h6');
    expect(lerContaDaTecnoSpeed('{"accountHash":"h4","openfinanceLink":"javascript:x"}')?.link).toBeNull();
  });

  it('B6 estado: GET /api/v1/account/{hash} com a chave interna; grava só o estado; hash diferente = não grava', async () => {
    const a = pecas({ pagador: PAG, resposta: { status: 200, corpo: '{"accountHash":"hashSint1","openfinance":{"status":"ACTIVE"}}' } });
    const r = await estadoDaConta({ token: 't', permitidaId: PERM }, a.p);
    expect(r.corpo).toMatchObject({ ok: true, status_of: 'ACTIVE' });
    expect(a.saidas[0]).toMatchObject({ metodo: 'GET', caminho: '/api/v1/account/hashSint1', pagador: PAG.chave_interna });
    expect(a.rpcs[0].args).toMatchObject({ p_status: 'ACTIVE', p_link: false, p_simular: false });
    const b = pecas({ pagador: PAG, resposta: { status: 200, corpo: '{"accountHash":"outro","status":"ACTIVE"}' } });
    expect((await estadoDaConta({ token: 't', permitidaId: PERM }, b.p)).corpo.ok).toBe(false);
    expect(b.rpcs).toHaveLength(0);
  });

  it('B7 nenhuma resposta da borda leva o CPF inteiro, a agência/conta inteira ou o corpo do provedor', async () => {
    const a = pecas({ pagador: PAG, resposta: { status: 500, corpo: '{"segredo":"corpo-do-provedor-sintetico"}' } });
    const r1 = await criarConta({ token: 't', clienteId: CLI, banco: '341', agencia: '0001', conta: '987654', contaBancariaId: CONTA_SIS, rotulo: 'x' }, a.p);
    const r2 = await cadastrarPagador({ token: 't', clienteId: CLI, nome: 'F', documento: DOC, endereco: END, simular: true }, pecas().p);
    const tudo = JSON.stringify([r1, r2]);
    for (const proibido of [DOC, '987654', 'corpo-do-provedor-sintetico']) expect(tudo).not.toContain(proibido);
  });

  it('B8 a chave pública vem da Lambda pelo caminho especial (sem pagador)', async () => {
    const PUB = 'M'.repeat(392);
    const a = pecas({ resposta: { status: 200, corpo: PUB } });
    const r = await chavePublica({ token: 't' }, a.p);
    expect(r.corpo).toMatchObject({ ok: true, publica: PUB, ambiente: 'homologacao' });
    expect(a.saidas[0]).toEqual({ metodo: 'GET', caminho: '/agro-chave-publica' });
    expect((await chavePublica({ token: 't' }, pecas({ resposta: { status: 200, corpo: '' } }).p)).corpo.ok).toBe(false);
  });

  it('B9 a chave do pagador: o envelope vai INTACTO à Lambda com a chave interna; só o aceite marca no banco', async () => {
    const ENV = '{"v":1,"k":"kSint","iv":"ivSint","c":"cSint"}';
    const a = pecas({ pagador: PAG, resposta: { status: 200, corpo: '' } });
    const r = await gravarChaveDoPagador({ token: 't', clienteId: CLI, envelope: ENV }, a.p);
    expect(r.corpo.ok).toBe(true);
    expect(a.saidas[0]).toEqual({ metodo: 'POST', caminho: '/agro-gravar-operational', corpo: ENV, pagador: PAG.chave_interna });
    expect(a.rpcs).toEqual([{ nome: '_fn_openfinance_operational_marcar', args: { p_pagador: 'pag-1', p_autor: 'u-admin' } }]);
    const b = pecas({ pagador: PAG, falha: 'credencial' });
    const rb = await gravarChaveDoPagador({ token: 't', clienteId: CLI, envelope: ENV }, b.p);
    expect(rb.corpo.frase).toContain('recusou esta chave');
    expect(b.rpcs).toHaveLength(0);
    const c = pecas();
    expect((await gravarChaveDoPagador({ token: 't', clienteId: CLI, envelope: ENV }, c.p)).status).toBe(409);
    expect(c.saidas).toHaveLength(0);
    expect((await gravarChaveDoPagador({ token: 't', clienteId: CLI, envelope: '{"client_secret":"em claro"}' }, pecas({ pagador: PAG }).p)).status).toBe(400);
  });
  it('B10 recusa de VALIDAÇÃO (422): a frase traz o motivo do provedor (só as mensagens; dígitos longos mascarados); 5xx nunca traz corpo', async () => {
    const c = pecas({ resposta: { status: 422, corpo: '{"message":"Validation failed","errors":[{"field":"cpfCnpj","message":"documento 11222333000181 inválido"},{"field":"address.zipCode","message":"obrigatório"}],"token":"x-sintetico"}' } });
    const r = await cadastrarPagador({ token: 't', clienteId: CLI, nome: 'F', documento: DOC, endereco: END }, c.p);
    expect(r.corpo.frase).toBe('A TecnoSpeed recusou o cadastro do pagador (HTTP 422: Validation failed; cpfCnpj: documento … inválido; address.zipCode: obrigatório). Nada foi gravado aqui.');
    expect(JSON.stringify(r)).not.toContain('x-sintetico');
    expect(motivoDoProvedor(500, '{"message":"interno"}')).toBeNull();
    expect(motivoDoProvedor(422, 'não é json')).toBeNull();
    expect(motivoDoProvedor(422, '{"outra":"coisa"}')).toBeNull();
  });
  it('B11 a conta em QUALQUER nível da resposta; sem hash na resposta = procura na LISTA (GET) pelo número; já existe = a lista; nada = a FORMA sem valores', async () => {
    const base = { token: 't', clienteId: CLI, banco: '341', agencia: '0001', conta: '123456', contaBancariaId: CONTA_SIS, rotulo: 'x' };
    /* aninhada */
    expect(lerContaDaTecnoSpeed('{"data":{"accounts":[{"accountHash":"h7","openfinanceLink":"https://x.exemplo/7"}]}}')).toMatchObject({ hash: 'h7', link: 'https://x.exemplo/7' });
    /* resposta sem hash → a lista acha pelo número */
    const a = pecas({ pagador: PAG, respostas: [{ status: 201, corpo: '{"message":"ok"}' },
      { status: 200, corpo: '{"data":[{"accountHash":"outra","accountNumber":"999"},{"accountHash":"h8","accountNumber":"123456","bankCode":"341"}]}' }] });
    const r = await criarConta(base, a.p);
    expect(r.corpo.ok).toBe(true);
    expect(a.saidas.map((x) => `${x.metodo} ${x.caminho}`)).toEqual(['POST /api/v1/account', 'GET /api/v1/account']);
    expect(a.rpcs.find((x) => x.nome === '_fn_openfinance_tecnospeed_conta_gravar')?.args.p_account_hash).toBe('h8');
    /* já existe lá → a lista */
    const b = pecas({ pagador: PAG, respostas: [{ status: 422, corpo: '{"message":"Conta já cadastrada"}' }, { status: 200, corpo: '[{"accountHash":"h9","accountNumber":"123456"}]' }] });
    expect((await criarConta(base, b.p)).corpo.ok).toBe(true);
    expect(b.rpcs.find((x) => x.nome === '_fn_openfinance_tecnospeed_conta_gravar')?.args.p_account_hash).toBe('h9');
    /* nada: a frase diz a FORMA (só nomes), nunca valores; nada gravado */
    const c = pecas({ pagador: PAG, respostas: [{ status: 201, corpo: '{"conta":{"numero":"123456","segredoSintetico":"valor-xyz"}}' }, { status: 200, corpo: '{"itens":[]}' }] });
    const rc = await criarConta(base, c.p);
    expect(rc.corpo.ok).toBe(false);
    expect(String(rc.corpo.frase)).toContain('forma: {conta:{numero,segredoSintetico}} · lista: {itens:[]}');
    expect(String(rc.corpo.frase)).not.toContain('valor-xyz');
    expect(c.rpcs.some((x) => x.nome === '_fn_openfinance_tecnospeed_conta_gravar')).toBe(false);
    expect(formaDoCorpo('não json')).toBe('não é JSON');
  });
});
