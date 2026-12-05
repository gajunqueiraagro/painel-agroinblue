/**
 * OF-TERMO-01 — o passo "Termo de autorização" na tela da TecnoSpeed. Banco e borda FALSOS; dados SINTÉTICOS.
 *   C1 com pagador sem produtor: escolher o produtor → "Ligar ao pagador…" (prévia) → "Ligar ao pagador" (grava); os botões esperam o produtor
 *   C4 (Chat 18:26, Santa Rita) SEM PAGADOR: a lista de produtores vem do cliente, o termo prepara por cliente + produtor; produtor sem conta
 *      dele = a frase que manda escolher o titular em Contas bancárias
 *   C2 com produtor: só as contas DELE marcam (a de outro titular fica apagada); "Gerar link do termo" prepara com as marcadas e mostra o link
 *      "/termo/<token>"; "Enviar por e-mail" desligado com a frase do SES
 *   C3 "Assinar aqui": prepara presencial, abre o TEXTO do doc preenchido, "Li e concordo" manda o CPF só dígitos e pede o PDF
 */
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';

const rpc = vi.hoisted(() => vi.fn());
const borda = vi.hoisted(() => vi.fn());
const estado = vi.hoisted(() => ({ titular: null as string | null }));
vi.mock('@/lib/openfinance/bordaDoTermo', () => ({ bordaDoTermo: borda, FRASE_SEM_CONEXAO: 'x' }));
vi.mock('@/integrations/supabase/client', () => {
  const DADOS: Record<string, unknown> = {
    fiscal_titulares: [{ id: 'pA', nome: 'Rita Sintética', documento: '52998224725', endereco: 'Fazenda Sintética', numero: 's/n', bairro: 'Zona Rural', municipio: 'Cidade', uf: 'MS', ativo: true }],
    financeiro_contas_bancarias: [
      { id: 'c1', tipo_conta: 'cc', nome_conta: 'Itaú Sintético', banco: '341', agencia: '0471', numero_conta: '1234', conta_digito: '6', titular_documento: '52998224725' },
      { id: 'c2', tipo_conta: 'cc', nome_conta: 'BB do Outro', titular_documento: '11144477735' }],
    openfinance_termo_assinaturas: [],
  };
  const cadeia = (t: string) => {
    const c: Record<string, unknown> = {};
    for (const k of ['select', 'eq', 'order', 'limit', 'in']) c[k] = () => c;
    c.maybeSingle = async () => ({ data: t === 'openfinance_pagadores' ? { titular_id: estado.titular }
      : t === 'openfinance_termo_tecnospeed_versoes' ? { texto: '# Termo\n\n**Cliente:** {{cliente_nome}}, {{cliente_documento}}.\n\n{{contas_tabela}}' }
      : { contas: [{ banco: '341', agencia: '0471', conta: '1234-6', tipo: 'cc' }], representado: null }, error: null });
    c.then = (ok: (v: unknown) => unknown) => Promise.resolve({ data: DADOS[t] ?? [], error: null }).then(ok);
    return c;
  };
  return { supabase: { rpc, from: (t: string) => cadeia(t) } };
});
import { TermoDoOpenFinance } from './TermoDoOpenFinance';

const TOK = 'c'.repeat(48);
beforeEach(() => {
  rpc.mockReset(); borda.mockReset(); estado.titular = null;
  rpc.mockImplementation(async (fn: string, a: Record<string, unknown>) => {
    if (fn === 'fn_of_pagador_ligar_titular') return { data: { frase: a.p_simular ? 'O pagador passa a ser de Rita Sintética (CPF final 4725).' : 'Pagador ligado a Rita Sintética.' }, error: null };
    if (fn === 'fn_of_termo_preparar_titular') return { data: a.p_canal === 'link' ? { id: 't1', token: TOK } : { id: 't2', token: null }, error: null };
    if (fn === 'fn_of_termo_assinar_presencial') return { data: { frase: 'Termo assinado.', nome_confere: true }, error: null };
    return { data: null, error: null };
  });
  borda.mockResolvedValue({ ok: true, frase: 'PDF pronto.', corpo: {} });
});
const abrir = (painel: HTMLElement, texto: RegExp) => { fireEvent.click(within(painel).getByText(texto)); };

describe('OF-TERMO-01 — o passo do termo', () => {
  it('C1 com pagador sem produtor: escolher → Ligar ao pagador (prévia → grava); o termo espera o produtor', async () => {
    render(<TermoDoOpenFinance clienteId="cli" pagadorId="pag" />);
    await waitFor(() => expect(screen.getByTestId('termo-gerar-link')).toBeDisabled());
    expect(screen.getByTestId('termo-assinar-aqui').getAttribute('title')).toBe('Escolha o produtor (Cadastros › Produtores).');
    await new Promise(r => setTimeout(r, 400));
    fireEvent.click(within(screen.getByTestId('termo-produtor')).getAllByRole('button')[0]);
    abrir(await screen.findByTestId('searchable-select-painel'), /Rita Sintética/);
    fireEvent.click(screen.getByTestId('termo-ligar'));
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('fn_of_pagador_ligar_titular', { p_pagador: 'pag', p_titular: 'pA', p_simular: true }));
    estado.titular = 'pA';
    fireEvent.click(await screen.findByTestId('termo-ligar-confirmar'));
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('fn_of_pagador_ligar_titular', { p_pagador: 'pag', p_titular: 'pA', p_simular: false }));
    await waitFor(() => expect(screen.queryByTestId('termo-ligar')).toBeNull());
  });

  it('C4 SEM PAGADOR (Santa Rita): produtores do cliente; o termo prepara por cliente + produtor; sem conta do produtor = a frase', async () => {
    render(<TermoDoOpenFinance clienteId="cli" pagadorId={null} />);
    await new Promise(r => setTimeout(r, 400));
    fireEvent.click(within(screen.getByTestId('termo-produtor')).getAllByRole('button')[0]);
    abrir(await screen.findByTestId('searchable-select-painel'), /Rita Sintética/);
    await waitFor(() => expect(screen.getAllByTestId('termo-conta')).toHaveLength(1));
    expect(screen.queryByTestId('termo-ligar')).toBeNull();
    expect(screen.getByTestId('termo-aviso').textContent).toBe('O termo vem antes do pagador (cadastrado depois na TecnoSpeed): escolha o produtor, marque as contas e gere o link.');
    fireEvent.click(screen.getByTestId('termo-conta'));
    fireEvent.click(screen.getByTestId('termo-gerar-link'));
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('fn_of_termo_preparar_titular', { p_cliente: 'cli', p_titular: 'pA', p_contas: ['c1'], p_canal: 'link', p_simular: false }));
    expect((await screen.findByTestId('termo-link')).textContent).toBe(`${window.location.origin}/termo/${TOK}`);
  });
  it('C2 só as contas do produtor; o link prepara com as marcadas; o e-mail desligado com a frase', async () => {
    estado.titular = 'pA';
    render(<TermoDoOpenFinance clienteId="cli" pagadorId="pag" />);
    await waitFor(() => expect(screen.getAllByTestId('termo-conta')).toHaveLength(1));
    expect(screen.getAllByTestId('termo-conta')).toHaveLength(1);
    expect(screen.getByTestId('termo-conta-outra').textContent).toContain('BB do Outro');
    expect(screen.getByTestId('termo-enviar-email')).toBeDisabled();
    expect(screen.getByTestId('termo-enviar-email').getAttribute('title')).toContain('Envio por e-mail em configuração');
    expect(screen.getByTestId('termo-gerar-link')).toBeDisabled();
    fireEvent.click(screen.getByTestId('termo-conta'));
    await waitFor(() => expect(screen.getByTestId('termo-gerar-link')).not.toBeDisabled());
    fireEvent.click(screen.getByTestId('termo-gerar-link'));
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('fn_of_termo_preparar_titular', { p_cliente: 'cli', p_titular: 'pA', p_contas: ['c1'], p_canal: 'link', p_simular: false }));
    expect((await screen.findByTestId('termo-link')).textContent).toBe(`${window.location.origin}/termo/${TOK}`);
  });
  it('C3 assinar aqui: o texto do doc preenchido; o CPF vai só dígitos; o PDF é pedido', async () => {
    estado.titular = 'pA';
    render(<TermoDoOpenFinance clienteId="cli" pagadorId="pag" />);
    await waitFor(() => expect(screen.getAllByTestId('termo-conta')).toHaveLength(1));
    fireEvent.click(screen.getByTestId('termo-conta'));
    await waitFor(() => expect(screen.getByTestId('termo-assinar-aqui')).not.toBeDisabled());
    fireEvent.click(screen.getByTestId('termo-assinar-aqui'));
    const dlg = await screen.findByTestId('termo-dialogo');
    expect(rpc).toHaveBeenCalledWith('fn_of_termo_preparar_titular', { p_cliente: 'cli', p_titular: 'pA', p_contas: ['c1'], p_canal: 'presencial', p_simular: false });
    expect(within(dlg).getByTestId('termo-texto').textContent).toContain('Rita Sintética, ***.982.247-**.');
    fireEvent.change(within(dlg).getByTestId('termo-nome'), { target: { value: 'Rita Sintética' } });
    fireEvent.change(within(dlg).getByTestId('termo-cpf'), { target: { value: '52998224725' } });
    fireEvent.click(within(dlg).getByTestId('termo-concordo'));
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('fn_of_termo_assinar_presencial', expect.objectContaining({ p_id: 't2', p_nome: 'Rita Sintética', p_cpf: '52998224725' })));
    await waitFor(() => expect(borda).toHaveBeenCalledWith({ acao: 'pdf', id: 't2' }));
    await waitFor(() => expect(screen.getByTestId('termo-aviso').textContent).toBe('Termo assinado. PDF com as evidências guardado.'));
  });
});
