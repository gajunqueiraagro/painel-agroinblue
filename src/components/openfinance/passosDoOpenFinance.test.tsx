/**
 * OF-TELA-ORDEM-01 + OF-PLUGGY-SAIR-01 — o modal único "Bancos conectados · TecnoSpeed" (dados SINTÉTICOS; banco e bordas falsos).
 *   M1 só o admin vê os passos (os outros, a frase); nada da Pluggy · M2 o "Conectar" da linha abre no titular DESSA conta, só ela marcada;
 *   as contas de outro titular não aparecem · M3 o termo prepara por cliente + titular com as marcadas; Copiar/WhatsApp só com o link ·
 *   M4 PJ com bairro faltando: "Falta no cadastro: bairro", o botão do rodapé desabilitado com o motivo, nenhum campo em branco ·
 *   M5 o pagador em UM clique com os dados do CADASTRO, depois ligado ao titular · M6 a chave sai CIFRADA; cara de login recusada antes de
 *   sair · M7 a conta criada pelo CADASTRO (código 341, agência e dígitos) e o link aparece na linha
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { abrirPar, gerarChavesDeEnvio } from '../../../supabase/functions/_shared/of/envelopeChave';

const quem = vi.hoisted(() => ({ isAdmin: true, perfil: 'admin_agroinblue' }));
const banco = vi.hoisted(() => ({ tabelas: {} as Record<string, unknown[]>, invocacoes: [] as Array<Record<string, unknown>>, rpcs: [] as Array<[string, Record<string, unknown>]>, publica: '' }));
vi.mock('@/contexts/ClienteContext', () => ({ useCliente: () => ({ isAdmin: quem.isAdmin, clienteAtual: { perfil: quem.perfil } }) }));
vi.mock('@/contexts/FazendaContext', () => ({ useFazenda: () => ({ fazendas: [{ id: 'f1', nome: 'Fazenda Santa Rita Sintética – Retiro São Sebastião' }] }) }));
vi.mock('@/integrations/supabase/client', () => {
  const consulta = (t: string) => {
    const q: Record<string, unknown> = {};
    const linhas = () => banco.tabelas[t] ?? [];
    for (const m of ['select', 'eq', 'order', 'limit']) q[m] = () => q;
    q.maybeSingle = () => Promise.resolve({ data: linhas()[0] ?? null, error: null });
    q.then = (ok: (v: unknown) => unknown, er: (e: unknown) => unknown) => Promise.resolve({ data: linhas(), error: null }).then(ok, er);
    return q;
  };
  return { supabase: {
    from: consulta,
    rpc: async (fn: string, a: Record<string, unknown>) => {
      banco.rpcs.push([fn, a]);
      if (fn === 'fn_of_termo_preparar_titular') return { data: { ok: true, id: 'ta-novo', token: a.p_canal === 'link' ? 'a'.repeat(48) : null }, error: null };
      if (fn === 'fn_of_pagador_ligar_titular') { banco.tabelas.openfinance_pagadores = [{ ...(banco.tabelas.openfinance_pagadores?.[0] as object), titular_id: a.p_titular }]; return { data: { ok: true, frase: 'Pagador ligado.' }, error: null }; }
      return { data: null, error: null };
    },
    auth: { getUser: async () => ({ data: { user: { email: 'gestor.sintetico@exemplo.com.br' } }, error: null }) },
    functions: { invoke: async (_n: string, o: { body: Record<string, unknown> }) => {
      banco.invocacoes.push(o.body);
      if (o.body.acao === 'chave_publica') return { data: { ok: true, publica: banco.publica }, error: null };
      if (o.body.acao === 'pagador') { banco.tabelas.openfinance_pagadores = [{ id: 'g-novo', titular_id: null, ambiente: 'homologacao', nome: 'Produtora', documento_tipo: 'cpf', documento_final4: '4725', payer_cadastrado_em: '2026-12-05T10:20:00Z' }]; return { data: { ok: true, frase: 'Pagador cadastrado.' }, error: null }; }
      if (o.body.acao === 'conta') return { data: { ok: true, frase: 'Conta criada.', link: 'https://staging.exemplo/link-banco-sintetico' }, error: null };
      return { data: { ok: true, frase: 'ok' }, error: null };
    } },
  } };
});

import { OpenFinanceDoAdmin } from '@/components/financeiro-v2/OpenFinanceDoAdmin';

const RITA = { id: 't1', nome: 'Rita de Cássia Sintética de Oliveira', documento: '52998224725', endereco: 'Rodovia MS-040, km 128', numero: 's/n', bairro: 'Zona Rural',
  municipio: 'Cidade Exemplo', uf: 'MS', cep: '79690000', cod_municipio_ibge: '5000000', ativo: true };
const PJ = { id: 't2', nome: 'Agropecuária Santa Rita Sintética Ltda', documento: '12345678000195', endereco: 'Rodovia MS-040, km 130', numero: '10', bairro: null,
  municipio: 'Cidade Exemplo', uf: 'MS', cep: '79690000', rep_nome: 'Sócia Sintética', rep_cpf: '11144477735', rep_cargo: 'sócia', ativo: true };
const cc = (id: string, doc: string, nome: string) => ({ id, nome_conta: nome, nome_exibicao: null, tipo_conta: 'cc', banco: 'Itaú', agencia: '0471', numero_conta: '12345', conta_digito: '6', titular_documento: doc, fazenda_id: 'f1' });
const ASSINADO = (titular: string, contas: string[]) => ({ id: `ta-${titular}`, titular_id: titular, canal: 'link', criado_em: '2026-12-05T09:00:00Z', expira_em: '2026-12-12T09:00:00Z',
  aberto_em: null, aberturas: 1, assinado_em: '2026-12-05T10:05:00Z', nome_confere: true, substituido_em: null, contas: contas.map(id => ({ conta_bancaria_id: id })), pdf_path: 'p' });

const abrir = async (pedido: Parameters<typeof OpenFinanceDoAdmin>[0]['pedido'] = { tipo: 'lista' }) => {
  render(<OpenFinanceDoAdmin clienteId="cli" pedido={pedido} onFechar={() => {}} />);
  await waitFor(() => expect(screen.getByTestId('openfinance-modal')).toBeTruthy());
};
const linhaDoPasso = (n: number) => screen.getByTestId(`of-passo-${n}`);

describe('OF-TELA-ORDEM-01 — o modal único da TecnoSpeed', () => {
  beforeEach(() => {
    quem.isAdmin = true; quem.perfil = 'admin_agroinblue';
    banco.tabelas = { fiscal_titulares: [RITA, PJ], financeiro_contas_bancarias: [cc('c1', '52998224725', 'Itaú Movimento Sintético'), cc('c2', '52998224725', 'BB Custeio Sintético'), cc('c9', '12345678000195', 'Conta da Empresa Sintética')],
      bancos_referencia: [{ codigo_banco: '341', nome_curto: 'Itaú', nome_banco: 'Itaú Unibanco' }] };
    banco.invocacoes = []; banco.rpcs = [];
  });

  it('M1 só o admin vê os passos; o gestor vê a frase; nada da Pluggy', async () => {
    await abrir();
    await waitFor(() => expect(linhaDoPasso(5)).toBeTruthy());
    const modal = screen.getByTestId('openfinance-modal');
    expect(modal.textContent).toContain('Bancos conectados · TecnoSpeed');
    expect(modal.textContent).not.toMatch(/Pluggy|Escolher contas|Desconectar/);
    expect(screen.getAllByTestId(/^of-passo-\d$/).map(e => e.getAttribute('data-testid'))).toEqual(['of-passo-1', 'of-passo-2', 'of-passo-3', 'of-passo-4', 'of-passo-5']);
  });
  it('M1b o gestor do cliente abre e vê a frase de quem conduz (nenhum passo, nada chamado)', async () => {
    quem.isAdmin = false; quem.perfil = 'gestor_cliente';
    await abrir();
    await waitFor(() => expect(screen.getByTestId('openfinance-so-admin').textContent).toContain('conduzido pela equipe AGROinBLUE'));
    expect(screen.queryByTestId('of-passos')).toBeNull();
    expect(banco.invocacoes).toEqual([]);
  });

  it('M2 o "Conectar" da linha: o titular DESSA conta, só ela marcada; as de outro titular não aparecem', async () => {
    await abrir({ tipo: 'conectar', contaId: 'c2' });
    await waitFor(() => expect(screen.getAllByTestId('termo-conta-linha')).toHaveLength(2));
    expect(screen.getByTestId('of-titular').textContent).toContain('Rita de Cássia');
    expect(screen.getByTestId('of-contas-do-titular').textContent).not.toContain('Conta da Empresa');
    expect(screen.getByTestId('of-titular-resumo').textContent).toContain('2 contas do titular · 1 conta de outro titular fora');
    const marcadas = screen.getAllByTestId('termo-conta').map(c => c.getAttribute('data-state'));
    expect(marcadas).toEqual(['unchecked', 'checked']);
    expect(screen.getByTestId('of-passo-1-frase').textContent).toBe('1 marcada de 2 contas para o termo.');
  });

  it('M3 o termo prepara por cliente + titular com as marcadas; Copiar e WhatsApp só depois do link', async () => {
    await abrir();
    await waitFor(() => expect(screen.getAllByTestId('termo-conta-linha')).toHaveLength(2));
    fireEvent.click(screen.getByTestId('of-rodape-acao'));                    // "Seguir para o termo"
    await waitFor(() => expect(screen.getByTestId('termo-gerar-link')).toBeTruthy());
    expect(screen.getByTestId('termo-copiar-link')).toHaveProperty('disabled', true);
    expect(screen.getByTestId('termo-whatsapp')).toHaveProperty('disabled', true);
    expect(screen.getByTestId('termo-enviar-email')).toHaveProperty('disabled', true);
    fireEvent.click(screen.getByTestId('termo-gerar-link'));
    await waitFor(() => expect(screen.getByTestId('termo-link').textContent).toContain(`/termo/${'a'.repeat(48)}`));
    expect(banco.rpcs.find(r => r[0] === 'fn_of_termo_preparar_titular')?.[1]).toEqual({ p_cliente: 'cli', p_titular: 't1', p_contas: ['c1', 'c2'], p_canal: 'link', p_simular: false });
    expect(screen.getByTestId('termo-copiar-link')).toHaveProperty('disabled', false);
  });

  it('M4 PJ com o bairro faltando: a frase, o botão desabilitado com o motivo, nenhum campo em branco', async () => {
    banco.tabelas.openfinance_termo_assinaturas = [ASSINADO('t2', ['c9'])];
    await abrir({ tipo: 'conectar', contaId: 'c9' });
    await waitFor(() => expect(screen.getByTestId('of-ficha-pagador')).toBeTruthy());
    expect(screen.getByTestId('of-passo-3-frase').textContent).toBe('Falta no cadastro: bairro.');
    expect(screen.getByTestId('of-falta-no-cadastro').textContent).toContain('Abrir a ficha do produtor');
    expect(screen.getByTestId('of-titular-resumo').textContent).toContain('assina Sócia Sintética');
    const botao = screen.getByTestId('of-rodape-acao');
    expect(botao.textContent).toBe('Cadastrar na TecnoSpeed');
    expect(botao).toHaveProperty('disabled', true);
    expect(botao.getAttribute('title')).toBe('Falta no cadastro: bairro.');
    expect(within(screen.getByTestId('of-passo-3')).queryAllByRole('textbox')).toHaveLength(0);
  });

  it('M5 o pagador em UM clique com os dados do cadastro; depois ligado ao titular', async () => {
    banco.tabelas.openfinance_termo_assinaturas = [ASSINADO('t1', ['c1', 'c2'])];
    await abrir();
    await waitFor(() => expect(screen.getByTestId('of-rodape-acao').textContent).toBe('Cadastrar na TecnoSpeed'));
    fireEvent.click(screen.getByTestId('of-rodape-acao'));
    await waitFor(() => expect(banco.rpcs.some(r => r[0] === 'fn_of_pagador_ligar_titular')).toBe(true));
    expect(banco.invocacoes[0]).toEqual({ acao: 'pagador', cliente_id: 'cli', nome: 'Rita de Cássia Sintética de Oliveira', documento: '52998224725',
      endereco: { rua: 'Rodovia MS-040, km 128', numero: 's/n', bairro: 'Zona Rural', cidade: 'Cidade Exemplo', uf: 'MS', cep: '79690000' } });
    expect(banco.rpcs.find(r => r[0] === 'fn_of_pagador_ligar_titular')?.[1]).toEqual({ p_pagador: 'g-novo', p_titular: 't1', p_simular: false });
    await waitFor(() => expect(linhaDoPasso(3).getAttribute('data-estado')).toBe('feito'));
    expect(linhaDoPasso(4).getAttribute('data-estado')).toBe('a_fazer');
  });

  it('M6 a chave sai CIFRADA (o segredo nunca no pedido); cara de login é recusada antes de sair', async () => {
    const k = await gerarChavesDeEnvio(); banco.publica = k.publica;
    banco.tabelas.openfinance_termo_assinaturas = [ASSINADO('t1', ['c1'])];
    banco.tabelas.openfinance_pagadores = [{ id: 'g1', titular_id: 't1', ambiente: 'homologacao', nome: 'Rita', documento_tipo: 'cpf', documento_final4: '4725', payer_cadastrado_em: '2026-12-05T10:20:00Z' }];
    await abrir();
    await waitFor(() => expect(screen.getByTestId('tecnospeed-client-secret')).toBeTruthy());
    expect(screen.getByTestId('tecnospeed-client-secret').getAttribute('autocomplete')).toBe('new-password');
    fireEvent.change(screen.getByTestId('tecnospeed-client-id'), { target: { value: 'gestor.sintetico@exemplo.com.br' } });
    fireEvent.change(screen.getByTestId('tecnospeed-client-secret'), { target: { value: 'segredo-sintetico-bem-longo-123' } });
    fireEvent.click(screen.getByTestId('of-rodape-acao'));
    await waitFor(() => expect(screen.getByTestId('of-rodape-frase').textContent).toContain('parece o seu login'));
    expect(banco.invocacoes).toEqual([]);
    fireEvent.change(screen.getByTestId('tecnospeed-client-id'), { target: { value: 'id-sintetico-1' } });
    fireEvent.change(screen.getByTestId('tecnospeed-client-secret'), { target: { value: 'segredo-sintetico-XYZ-longo' } });
    fireEvent.click(screen.getByTestId('of-rodape-acao'));
    await waitFor(() => expect(banco.invocacoes.map(i => i.acao)).toEqual(['chave_publica', 'chave']));
    expect(JSON.stringify(banco.invocacoes[1])).not.toContain('segredo-sintetico-XYZ-longo');
    expect(await abrirPar(k.privada, String(banco.invocacoes[1].envelope))).toEqual({ client_id: 'id-sintetico-1', client_secret: 'segredo-sintetico-XYZ-longo' });
    expect(screen.getByTestId('tecnospeed-client-id')).toHaveProperty('value', '');
  });

  it('M7 a conta criada pelo CADASTRO (código pelo nome curto, agência, conta e dígito) e o link na linha', async () => {
    banco.tabelas.openfinance_termo_assinaturas = [ASSINADO('t1', ['c1', 'c2'])];
    banco.tabelas.openfinance_pagadores = [{ id: 'g1', titular_id: 't1', ambiente: 'homologacao', nome: 'Rita', documento_tipo: 'cpf', documento_final4: '4725',
      payer_cadastrado_em: '2026-12-05T10:20:00Z', operational_cadastrada_em: '2026-12-05T10:31:00Z' }];
    banco.tabelas.openfinance_contas_permitidas = [{ id: 'p1', conta_bancaria_id: 'c2', status_of: 'PENDENTE_ATIVACAO', status_em: '2026-12-05T10:40:00Z', tipo: 'BANK' }];
    await abrir();
    await waitFor(() => expect(screen.getAllByTestId('tecnospeed-conta')).toHaveLength(2));
    expect(screen.getAllByTestId('tecnospeed-conta').map(l => l.getAttribute('data-estado'))).toEqual(['a_criar', 'aguardando']);
    expect(screen.getByTestId('of-rodape-acao').textContent).toBe('Criar a que falta');
    fireEvent.click(screen.getByTestId('tecnospeed-criar-conta'));
    await waitFor(() => expect(banco.invocacoes.some(i => i.acao === 'conta')).toBe(true));
    expect(banco.invocacoes.find(i => i.acao === 'conta')).toEqual({ acao: 'conta', cliente_id: 'cli', banco: '341', agencia: '0471', agencia_digito: null, conta: '12345',
      conta_digito: '6', conta_bancaria_id: 'c1', rotulo: '341 · cc final 2345 → Itaú Movimento Sintético' });
    await waitFor(() => expect(screen.getByTestId('tecnospeed-copiar-link-linha')).toBeTruthy());
  });
});
