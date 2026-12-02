import { describe, it, expect } from 'vitest';
import { apelidoDaConta, siglaDaConta, MAX_APELIDO } from '@/lib/financeiro/apelidoDaConta';

/* nomes no FORMATO dos cadastros reais (sintéticos onde há pessoa) */
describe('FIN-LISTA-CONTA-01 — o apelido da conta (sigla automática sem cadastro)', () => {
  it('conta corrente: banco curto + o que distingue', () => {
    expect(siglaDaConta({ nome: 'Sicredi Lavoura', tipo: 'cc', banco: 'Sicredi' })).toBe('SIC LAV');
    expect(siglaDaConta({ nome: 'Sicredi Pessoal', tipo: 'cc', banco: 'Sicredi' })).toBe('SIC PES');
    expect(siglaDaConta({ nome: 'Sicredi PJ Pecuária', tipo: 'cc', banco: 'Sicredi' })).toBe('SIC PJ');
    expect(siglaDaConta({ nome: 'Banco do Brasil', tipo: 'cc', banco: 'BB' })).toBe('BB CC');
    expect(siglaDaConta({ nome: 'Itau BBA', tipo: 'cc', banco: 'Itaú' })).toBe('ITAÚ BBA');
    expect(siglaDaConta({ nome: 'Caixa Fulano', tipo: 'cc', banco: 'Dinheiro' })).toBe('CX FUL');
    expect(siglaDaConta({ nome: 'Bradesco', tipo: 'cc', banco: 'Bradesco' })).toBe('BRAD');
  });
  it('cartão: banco + o final (do nome ou do número); sem final = CART', () => {
    expect(siglaDaConta({ nome: 'Cartão Sicredi Lavoura Black final 3114', tipo: 'cartao', banco: 'Sicredi', numero: null })).toBe('SIC 3114');
    expect(siglaDaConta({ nome: 'Cartão BB - Ourocard Visa', tipo: 'cartao', banco: 'BB', numero: '4984-3146' })).toBe('BB 3146');
    expect(siglaDaConta({ nome: 'Cartão BB - Visa Infinite', tipo: 'cartao', banco: 'BB', numero: '' })).toBe('BB CART');
  });
  it('investimento e permuta', () => {
    expect(siglaDaConta({ nome: 'Invest-Sicredi Pessoal', tipo: 'inv', banco: 'Sicredi' })).toBe('INV PES');
    expect(siglaDaConta({ nome: 'Invest-Itau BBA', tipo: 'inv', banco: 'Itaú' })).toBe('INV BBA');
    expect(siglaDaConta({ nome: 'Invest-Sicredi', tipo: 'inv', banco: 'Sicredi' })).toBe('INV SIC');
    expect(siglaDaConta({ nome: 'Permuta · Kemp', tipo: 'permuta', banco: 'Permuta' })).toBe('PERM KEM');
  });
  it('nunca passa de 8; o apelido do cadastro vence a sigla (aparado)', () => {
    for (const n of ['Cooperativa de Crédito Exemplo Sintética', 'Conta Muito Comprida Demais', 'Invest-Sicredi PJ Pecuária']) {
      const sg = siglaDaConta({ nome: n, tipo: 'inv' });
      expect(sg.length).toBeLessThanOrEqual(MAX_APELIDO);
      expect(sg).toBe(sg.trim());
    }
    expect(apelidoDaConta({ nome: 'Cartão BB - Ourocard Visa', tipo: 'cartao', apelido: ' OURO ' })).toBe('OURO');
    expect(apelidoDaConta({ nome: 'Sicredi Lavoura', tipo: 'cc', apelido: '' })).toBe('SIC LAV');
  });
});

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { faltasDoFormulario, formularioDaConta, mudancas, type ContaBancariaCadastro } from '@/lib/financeiro/contasBancarias';

/* FIN-LISTA-CONTA-01 — o campo no cadastro (o escritor único recebe SÓ o que mudou) e a coluna na lista (lida da fonte) */
describe('FIN-LISTA-CONTA-01 — o apelido no cadastro e na lista', () => {
  const CONTA: ContaBancariaCadastro = { id: 'c1', nome_conta: 'Sicredi Lavoura', nome_exibicao: 'Sicredi Lavoura', codigo_conta: '10', tipo_conta: 'cc',
    fazenda_id: 'f1', ativa: true, banco: 'Sicredi', agencia: '0001', numero_conta: '5982', conta_digito: '1', apelido: null };
  it('mudar só o apelido manda só { apelido }; apagar manda nulo', () => {
    const f0 = formularioDaConta(CONTA, 'f1');
    expect(f0.apelido).toBe('');
    expect(mudancas(f0, { ...f0, apelido: ' SIC LAV ' })).toEqual({ apelido: 'SIC LAV' });
    const comApelido = formularioDaConta({ ...CONTA, apelido: 'SIC LAV' }, 'f1');
    expect(mudancas(comApelido, { ...comApelido, apelido: '' })).toEqual({ apelido: null });
  });
  it('acima de 8 o Salvar diz o que falta', () => {
    const f0 = formularioDaConta(CONTA, 'f1');
    expect(faltasDoFormulario({ ...f0, apelido: 'SICREDI L' }, false, { original: '10' })).toContain('o apelido com até 8 caracteres');
    expect(faltasDoFormulario({ ...f0, apelido: 'SIC LAV' }, false, { original: '10' })).not.toContain('o apelido com até 8 caracteres');
  });
  it('a lista: o th "Conta" entre Doc. e Forma, a célula com o apelido e o nome inteiro no title; some só no Ampliado com as contas', () => {
    const tela = readFileSync(resolve(__dirname, '../../pages/FinanceiroV2Tab.tsx'), 'utf8');
    const iDoc = tela.indexOf("toggleSort('doc')}>Doc.");
    const iConta = tela.indexOf('data-testid="th-conta">Conta</ThDaLista>');
    const iForma = tela.indexOf('passe o mouse na linha: diz o quê)">Forma</ThDaLista>');
    expect(iDoc).toBeGreaterThan(0);
    expect(iConta).toBeGreaterThan(iDoc);
    expect(iForma).toBeGreaterThan(iConta);
    expect(tela).toContain('const comConta = !(modoIntensivo && contasAmpliado);');
    expect(tela).toContain('title={c?.nome ?? \'sem conta\'} data-testid="celula-conta">{c?.apelido ?? \'—\'}</td>');
    expect(tela).toContain('apelido: apelidoDaConta({ nome, tipo: c.tipo_conta, banco: c.banco, numero: c.numero_conta, apelido: c.apelido ?? null })');
  });
});
