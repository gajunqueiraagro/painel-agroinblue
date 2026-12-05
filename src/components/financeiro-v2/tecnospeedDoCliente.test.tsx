/**
 * OF-TECNOSPEED-F5 — a tela "TecnoSpeed do cliente" (dados SINTÉTICOS; borda e banco falsos).
 *   T1 sem pagador: a chave e a conta ficam desabilitadas, com o motivo · T2 a CHAVE: o par sai CIFRADO (o envelope abre com a privada da
 *   Lambda e só com ela; o segredo não aparece no pedido), os campos se limpam no envio e a frase "cadastrada em … · ambiente" volta do banco ·
 *   T3 a frase da chave e o estado da conta em palavras (nunca o valor da chave) · T4 Cartões: lista só os 4 dígitos que a borda devolveu e
 *   o "Ligar cartão" pede o cartão do sistema antes de sair · T5 (F5b) o par digitado e abandonado não sobrevive ao formulário ·
 *   T6 (BUG 09:48) o login do usuário nos campos é recusado antes de sair
 */
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { abrirPar, gerarChavesDeEnvio } from '../../../supabase/functions/_shared/of/envelopeChave';

const banco = vi.hoisted(() => ({ tabelas: {} as Record<string, unknown[]>, invocacoes: [] as Array<Record<string, unknown>>, publica: '',
  contaResposta: null as unknown }));
vi.mock('@/integrations/supabase/client', () => {
  const consulta = (t: string) => {
    const q: Record<string, unknown> = {};
    const fim = () => Promise.resolve({ data: banco.tabelas[t] ?? [], error: null });
    for (const m of ['select', 'eq', 'order']) q[m] = () => q;
    q.then = (ok: (v: unknown) => unknown, er: (e: unknown) => unknown) => fim().then(ok, er);
    return q;
  };
  return { supabase: { from: consulta, auth: { getUser: async () => ({ data: { user: { email: 'gestor.sintetico@exemplo.com.br' } }, error: null }) }, functions: { invoke: async (_n: string, o: { body: Record<string, unknown> }) => {
    banco.invocacoes.push(o.body);
    if (o.body.acao === 'chave_publica') return { data: { ok: true, publica: banco.publica, ambiente: 'homologacao' }, error: null };
    if (o.body.acao === 'chave') {
      banco.tabelas.openfinance_pagadores = [{ ...(banco.tabelas.openfinance_pagadores?.[0] as object), operational_cadastrada_em: '2026-12-04T13:42:00Z', operational_por: 'u1' }];
      return { data: { ok: true, frase: 'Chave cadastrada no cofre.' }, error: null };
    }
    if (o.body.acao === 'cartoes') return { data: { ok: true, frase: '2 cartão(ões) neste banco.', cartoes: ['9876', '1111'] }, error: null };
    if (o.body.acao === 'conta') return banco.contaResposta ?? { data: { ok: false, frase: 'A TecnoSpeed recusou a conta (HTTP 422: Conta já cadastrada). Nada foi gravado aqui.' }, error: null };
    if (o.body.acao === 'estado') return { data: { ok: true, frase: 'Estado no Open Finance: PENDENTE_ATIVACAO.', status_of: 'PENDENTE_ATIVACAO', link: 'https://staging.exemplo/link-sintetico' }, error: null };
    return { data: { ok: true }, error: null };
  } } } };
});

import { TecnoSpeedDoCliente } from './TecnoSpeedDoCliente';
import { autopreenchidoPeloNavegador, fraseDaChave, pagadoresDaTecnoSpeed, recusaDaChave, rotuloDoEstado } from '@/lib/openfinance/tecnospeedTela';

const CLI = '43f32d07-dba8-4670-900c-bf645440c04a';
const PAG = { id: 'p1', ambiente: 'homologacao', nome: 'Fazenda Sintética', documento_tipo: 'cpf', documento_final4: '4321', payer_cadastrado_em: '2026-12-04T12:00:00Z', operational_cadastrada_em: null, operational_por: null };

describe('OF-TECNOSPEED-F5 — a tela TecnoSpeed do cliente', () => {
  beforeEach(() => { banco.tabelas = {}; banco.invocacoes = []; banco.contaResposta = null; });

  it('T1 sem pagador: chave e conta desabilitadas, com o motivo', async () => {
    render(<TecnoSpeedDoCliente clienteId={CLI} />);
    await waitFor(() => expect(screen.getByTestId('tecnospeed-pagador-frase').textContent).toContain('ainda não está cadastrado'));
    expect(screen.getByTestId('tecnospeed-trocar-chave')).toHaveProperty('disabled', true);
    expect(screen.getByTestId('tecnospeed-trocar-chave').getAttribute('title')).toContain('pagador');
    expect(screen.getByTestId('tecnospeed-nova-conta')).toHaveProperty('disabled', true);
    expect(screen.getByTestId('tecnospeed-cadastrar-pagador')).toBeTruthy();
  });

  it('T2 a chave sai CIFRADA: o envelope abre só com a privada da Lambda; campos limpos; a frase volta do banco', async () => {
    const k = await gerarChavesDeEnvio();
    banco.publica = k.publica;
    banco.tabelas.openfinance_pagadores = [PAG];
    render(<TecnoSpeedDoCliente clienteId={CLI} />);
    await waitFor(() => expect(screen.getByTestId('tecnospeed-chave-frase').textContent).toContain('Sem chave'));
    fireEvent.click(screen.getByTestId('tecnospeed-trocar-chave'));
    /* F5b: o Secret mascarado e sem autocompletar */
    expect(screen.getByTestId('tecnospeed-client-secret').getAttribute('type')).toBe('password');
    expect(screen.getByTestId('tecnospeed-client-secret').getAttribute('autocomplete')).toBe('new-password');
    expect(screen.getByTestId('tecnospeed-client-id').getAttribute('autocomplete')).toBe('off');
    fireEvent.change(screen.getByTestId('tecnospeed-client-id'), { target: { value: 'id-sintetico-1' } });
    fireEvent.change(screen.getByTestId('tecnospeed-client-secret'), { target: { value: 'segredo-sintetico-XYZ' } });
    fireEvent.click(screen.getByTestId('tecnospeed-gravar-chave'));
    await waitFor(() => expect(banco.invocacoes.map((i) => i.acao)).toEqual(['chave_publica', 'chave']));
    const pedido = banco.invocacoes[1];
    expect(JSON.stringify(pedido)).not.toContain('segredo-sintetico-XYZ');
    expect(await abrirPar(k.privada, String(pedido.envelope))).toEqual({ client_id: 'id-sintetico-1', client_secret: 'segredo-sintetico-XYZ' });
    expect(pedido.cliente_id).toBe(CLI);
    await waitFor(() => expect(screen.getByTestId('tecnospeed-chave-frase').textContent).toContain('Chave cadastrada em 04/12/2026 10:42 · homologação'));
    expect(screen.queryByTestId('tecnospeed-client-secret')).toBeNull();
    /* F5b: depois de gravado, nem o ID nem o Secret voltam à tela — nem reabrindo o formulário */
    const tela = screen.getByTestId('tecnospeed-do-cliente');
    expect(tela.textContent).not.toContain('id-sintetico-1');
    fireEvent.click(screen.getByTestId('tecnospeed-trocar-chave'));
    expect(screen.getByTestId('tecnospeed-client-id')).toHaveProperty('value', '');
    expect(screen.getByTestId('tecnospeed-client-secret')).toHaveProperty('value', '');
  });

  it('T5 o par não sobrevive ao formulário: digitado e abandonado por outro botão, volta vazio', async () => {
    banco.tabelas.openfinance_pagadores = [{ ...PAG, operational_cadastrada_em: '2026-12-04T13:42:00Z', operational_por: 'u1' }];
    render(<TecnoSpeedDoCliente clienteId={CLI} />);
    await waitFor(() => expect(screen.getByTestId('tecnospeed-trocar-chave')).toHaveProperty('disabled', false));
    fireEvent.click(screen.getByTestId('tecnospeed-trocar-chave'));
    fireEvent.change(screen.getByTestId('tecnospeed-client-id'), { target: { value: 'id-abandonado' } });
    fireEvent.change(screen.getByTestId('tecnospeed-client-secret'), { target: { value: 'segredo-abandonado' } });
    fireEvent.click(screen.getByTestId('tecnospeed-nova-conta'));
    await waitFor(() => expect(screen.getByTestId('tecnospeed-form-conta')).toBeTruthy());
    fireEvent.click(screen.getByTestId('tecnospeed-trocar-chave'));
    expect(screen.getByTestId('tecnospeed-client-id')).toHaveProperty('value', '');
    expect(screen.getByTestId('tecnospeed-client-secret')).toHaveProperty('value', '');
    expect(banco.invocacoes).toEqual([]);
  });

  it('T3 a frase da chave e o estado da conta em palavras', () => {
    const [p] = pagadoresDaTecnoSpeed([PAG]);
    expect(p.documento).toBe('CPF final 4321');
    expect(fraseDaChave(null)).toContain('cadastre o pagador');
    expect(fraseDaChave({ ...p, operational_cadastrada_em: '2026-12-04T13:42:00Z' })).toBe('Chave cadastrada em 04/12/2026 10:42 · homologação');
    expect(rotuloDoEstado('PENDING').rotulo).toBe('aguardando o titular');
    /* 12:37: a TecnoSpeed fala português — nunca cru */
    expect(rotuloDoEstado('PENDENTE_ATIVACAO').rotulo).toBe('aguardando o titular');
    expect(rotuloDoEstado('REVOGADO').rotulo).toBe('revogado');
    expect(rotuloDoEstado('active').rotulo).toBe('ativo');
    expect(rotuloDoEstado(null).rotulo).toBe('—');
    expect(pagadoresDaTecnoSpeed([{ id: 'x', ambiente: 'outro', nome: 'n' }])).toEqual([]);
  });

  it('T4 Cartões: só os 4 dígitos; o Ligar pede o cartão do sistema antes de sair', async () => {
    banco.tabelas.openfinance_pagadores = [{ ...PAG, operational_cadastrada_em: '2026-12-04T13:42:00Z', operational_por: 'u1' }];
    banco.tabelas.openfinance_contas_permitidas = [{ id: 'ts-1', rotulo: '341 · cc final 3456 → Itaú', tipo: 'BANK', status_of: 'ACTIVE', criado_em: '2026-12-04T14:00:00Z' }];
    render(<TecnoSpeedDoCliente clienteId={CLI} />);
    await waitFor(() => expect(screen.getByTestId('tecnospeed-cartoes')).toBeTruthy());
    fireEvent.click(screen.getByTestId('tecnospeed-cartoes'));
    await waitFor(() => expect(screen.getByTestId('tecnospeed-form-cartao')).toBeTruthy());
    expect(banco.invocacoes.at(-1)).toEqual({ acao: 'cartoes', permitida_id: 'ts-1' });
    expect(screen.getByTestId('tecnospeed-form-cartao').textContent).toContain('final 9876');
    expect(screen.getByTestId('tecnospeed-ligar-cartao')).toHaveProperty('disabled', true);
    expect(screen.getByTestId('tecnospeed-ligar-cartao').getAttribute('title')).toContain('cartão do sistema');
  });
  it('T6 (BUG 09:48) cara de login = recusa ANTES de cifrar: e-mail no Client ID, o próprio login, Secret curto; rótulos visíveis e nada com nome de login', async () => {
    banco.tabelas.openfinance_pagadores = [PAG];
    render(<TecnoSpeedDoCliente clienteId={CLI} />);
    await waitFor(() => expect(screen.getByTestId('tecnospeed-trocar-chave')).toHaveProperty('disabled', false));
    const tentar = async (id: string, segredo: string) => {
      fireEvent.click(screen.getByTestId('tecnospeed-trocar-chave'));
      fireEvent.change(screen.getByTestId('tecnospeed-client-id'), { target: { value: id } });
      fireEvent.change(screen.getByTestId('tecnospeed-client-secret'), { target: { value: segredo } });
      fireEvent.click(screen.getByTestId('tecnospeed-gravar-chave'));
      await waitFor(() => expect(screen.getByTestId('tecnospeed-aviso')).toBeTruthy());
      return screen.getByTestId('tecnospeed-aviso').textContent ?? '';
    };
    fireEvent.click(screen.getByTestId('tecnospeed-trocar-chave'));
    expect(screen.getByLabelText('Client ID')).toBe(screen.getByTestId('tecnospeed-client-id'));
    expect(screen.getByLabelText('Client Secret')).toBe(screen.getByTestId('tecnospeed-client-secret'));
    for (const el of [screen.getByTestId('tecnospeed-client-id'), screen.getByTestId('tecnospeed-client-secret')]) {
      expect(`${el.getAttribute('name')} ${el.id}`).not.toMatch(/email|user|login|password|senha/i);
    }
    fireEvent.click(screen.getByText('Cancelar'));
    expect(await tentar('gestor.sintetico@exemplo.com.br', 'segredo-sintetico-bem-longo-123')).toContain('parece o seu login');
    expect(await tentar('outro@qualquer.com', 'segredo-sintetico-bem-longo-123')).toContain('parece o seu login');
    expect(await tentar('id-sintetico-1', 'curta77')).toContain('parece uma senha pessoal');
    expect(banco.invocacoes).toEqual([]);   // nada saiu: nem a chave pública foi pedida
  });
  it('T7 (BUG 09:48) o autopreenchimento do navegador: detectado e recusado; motor que diz "sim" para tudo não conta', () => {
    const el = (sim: boolean) => ({ matches: (q: string) => sim && q === ':-webkit-autofill' });
    const vazio = () => ({ matches: () => false });
    const mentiroso = () => ({ matches: () => true });
    expect(autopreenchidoPeloNavegador(el(true), vazio)).toBe(true);
    expect(autopreenchidoPeloNavegador(el(false), vazio)).toBe(false);
    expect(autopreenchidoPeloNavegador(el(true), mentiroso)).toBe(false);
    expect(recusaDaChave({ clientId: 'id-1', clientSecret: 'x'.repeat(40), emailDoLogin: null, autopreenchido: true })).toContain('preencheu estes campos sozinho');
    expect(recusaDaChave({ clientId: 'id-1', clientSecret: 'x'.repeat(40), emailDoLogin: 'a@b.com', autopreenchido: false })).toBeNull();
  });

  it('T8 (BUG 10:48) "Criar e gerar link" recusado: a frase aparece DENTRO do formulário (nunca some calada) e o formulário fica', async () => {
    banco.tabelas.openfinance_pagadores = [{ ...PAG, operational_cadastrada_em: '2026-12-04T13:42:00Z', operational_por: 'u1' }];
    banco.tabelas.financeiro_contas_bancarias = [{ id: 'sis-1', nome_conta: 'Itaú Sintético', nome_exibicao: null, tipo_conta: 'cc' }];
    render(<TecnoSpeedDoCliente clienteId={CLI} />);
    await waitFor(() => expect(screen.getByTestId('tecnospeed-nova-conta')).toHaveProperty('disabled', false));
    fireEvent.click(screen.getByTestId('tecnospeed-nova-conta'));
    expect(screen.getByTestId('tecnospeed-frase-form').textContent).toBe('');
    fireEvent.change(screen.getByTestId('tecnospeed-banco'), { target: { value: '341' } });
    fireEvent.change(screen.getByTestId('tecnospeed-agencia'), { target: { value: '0001' } });
    fireEvent.change(screen.getByTestId('tecnospeed-conta-numero'), { target: { value: '123456' } });
    fireEvent.click(within(screen.getByTestId('tecnospeed-conta-sistema')).getByRole('button'));
    const painel = await screen.findByTestId('searchable-select-painel');
    expect(within(painel).queryByText('Todos')).toBeNull();   /* a conta do sistema é UMA: sem "Todos" */
    fireEvent.click(within(painel).getByText('Itaú Sintético'));
    await waitFor(() => expect(screen.getByTestId('tecnospeed-criar-conta')).toHaveProperty('disabled', false));
    fireEvent.click(screen.getByTestId('tecnospeed-criar-conta'));
    await waitFor(() => expect(screen.getByTestId('tecnospeed-frase-form').textContent).toContain('Conta já cadastrada'));
    expect(screen.getByTestId('tecnospeed-form-conta')).toBeTruthy();   // o formulário fica (o dado digitado não se perde)
    expect(screen.getByTestId('tecnospeed-frase-form').className).toContain('text-rose-700');
  });

  it('T9 (BUG 10:48) a conta já criada e pendente: "Ver estado" traz o link e a LINHA oferece "Copiar link"', async () => {
    banco.tabelas.openfinance_pagadores = [{ ...PAG, operational_cadastrada_em: '2026-12-04T13:42:00Z', operational_por: 'u1' }];
    /* consultado AGORA: a consulta automática da abertura não dispara (só a consulta velha > 5 min) */
    banco.tabelas.openfinance_contas_permitidas = [{ id: 'ts-1', rotulo: '341 · cc final 3456 → Itaú', tipo: 'BANK', status_of: 'PENDENTE_ATIVACAO', criado_em: '2026-12-04T14:00:00Z', status_em: new Date().toISOString() }];
    render(<TecnoSpeedDoCliente clienteId={CLI} />);
    await waitFor(() => expect(screen.getByTestId('tecnospeed-ver-estado')).toBeTruthy());
    expect(banco.invocacoes).toEqual([]);
    expect(screen.queryByTestId('tecnospeed-copiar-link-linha')).toBeNull();
    fireEvent.click(screen.getByTestId('tecnospeed-ver-estado'));
    await waitFor(() => expect(screen.getByTestId('tecnospeed-copiar-link-linha')).toBeTruthy());
    expect(banco.invocacoes.at(-1)).toEqual({ acao: 'estado', permitida_id: 'ts-1' });
  });

  it('T10 (OF 13:23) o estado se ATUALIZA SOZINHO ao abrir: a conta pendente com consulta velha vai à TecnoSpeed sem clicar; a ativa não', async () => {
    banco.tabelas.openfinance_pagadores = [{ ...PAG, operational_cadastrada_em: '2026-12-04T13:42:00Z', operational_por: 'u1' }];
    banco.tabelas.openfinance_contas_permitidas = [
      { id: 'ts-velha', rotulo: '341 · cc final 3456 → Itaú', tipo: 'BANK', status_of: 'PENDENTE_ATIVACAO', criado_em: '2026-12-04T14:00:00Z', status_em: '2026-12-04T10:00:00Z' },
      { id: 'ts-ativa', rotulo: '001 · cc final 7788 → BB', tipo: 'BANK', status_of: 'ATIVO', criado_em: '2026-12-04T14:00:00Z', status_em: '2026-12-04T10:00:00Z' }];
    render(<TecnoSpeedDoCliente clienteId={CLI} />);
    await waitFor(() => expect(banco.invocacoes).toEqual([{ acao: 'estado', permitida_id: 'ts-velha' }]));
    expect(screen.getAllByTestId('tecnospeed-estado-celula')[0].getAttribute('title')).toContain('consultado na TecnoSpeed');
  });
});
