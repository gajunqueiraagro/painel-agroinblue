import { describe, it, expect } from 'vitest';
import { apelidoDaConta, siglaDaConta, MAX_APELIDO } from '@/lib/financeiro/apelidoDaConta';

/* nomes no FORMATO dos cadastros reais (sintéticos onde há pessoa) */
describe('CPR-REGUA-03 (9) — o apelido automático: banco/bandeira de todo dia + o que distingue; cartão com os 4 últimos (nunca sigla inventada)', () => {
  it('conta corrente: o banco pelo nome curto + o que distingue', () => {
    expect(siglaDaConta({ nome: 'Sicredi Lavoura', tipo: 'cc', banco: 'Sicredi' })).toBe('Sicredi Lav');
    expect(siglaDaConta({ nome: 'Sicredi Pessoal', tipo: 'cc', banco: 'Sicredi' })).toBe('Sicredi Pes');
    expect(siglaDaConta({ nome: 'Sicredi PJ Pecuária', tipo: 'cc', banco: 'Sicredi' })).toBe('Sicredi PJ');
    expect(siglaDaConta({ nome: 'Banco do Brasil', tipo: 'cc', banco: 'BB' })).toBe('BB CC');
    expect(siglaDaConta({ nome: 'Itau BBA', tipo: 'cc', banco: 'Itaú' })).toBe('Itaú BBA');
    expect(siglaDaConta({ nome: 'Caixa Virtual', tipo: 'cc', banco: 'Dinheiro' })).toBe('Caixa Vir');
    expect(siglaDaConta({ nome: 'Banco Bradesco Tito', tipo: 'cc', banco: 'Bradesco' })).toBe('Bradesco Tit');
    expect(siglaDaConta({ nome: 'Bradesco', tipo: 'cc', banco: 'Bradesco' })).toBe('Bradesco');
  });
  it('cartão: a bandeira (ou o banco) + ••os 4 últimos; sem número, "Cartão <marca>" — o Cartão Elo do Agnaldo não vira "CART CAR"', () => {
    expect(siglaDaConta({ nome: 'Cartão Elo', tipo: 'cartao', banco: 'Elo', numero: '' })).toBe('Cartão Elo');
    expect(siglaDaConta({ nome: 'Cartão Elo', tipo: 'cartao', banco: 'Elo', numero: '5067 1234' })).toBe('Elo ••1234');
    expect(siglaDaConta({ nome: 'Cartão BB - Ourocard Visa', tipo: 'cartao', banco: 'BB', numero: '4984-3146' })).toBe('Visa ••3146');
    expect(siglaDaConta({ nome: 'Cartão Sicredi Lavoura Black final 3114', tipo: 'cartao', banco: 'Sicredi', numero: null })).toBe('Sicredi ••3114');
    expect(siglaDaConta({ nome: 'Cartão Nubank', tipo: 'cartao', banco: 'Nubank' })).toBe('Cartão Nubank');
  });
  it('investimento e permuta; sem banco reconhecido, o próprio nome; o apelido do cadastro vence (aparado a 8)', () => {
    expect(siglaDaConta({ nome: 'Invest-Sicredi Pessoal', tipo: 'inv', banco: 'Sicredi' })).toBe('Inv Pes');
    expect(siglaDaConta({ nome: 'Bradesco-CDB', tipo: 'inv', banco: 'Bradesco' })).toBe('Inv CDB');
    expect(siglaDaConta({ nome: 'Permuta · Kemp', tipo: 'permuta', banco: 'Permuta' })).toBe('Permuta Kem');
    expect(siglaDaConta({ nome: 'Sta. Rita PJ', tipo: 'cc', banco: 'Outros' })).toBe('Sta. Rita PJ');
    expect(apelidoDaConta({ nome: 'Cartão BB - Ourocard Visa', tipo: 'cartao', apelido: ' OURO ' })).toBe('OURO');
    expect(apelidoDaConta({ nome: 'Sicredi Lavoura', tipo: 'cc', apelido: '' })).toBe('Sicredi Lav');
    expect(MAX_APELIDO).toBe(8);
  });
});

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { faltasDoFormulario, formularioDaConta, mudancas, type ContaBancariaCadastro } from '@/lib/financeiro/contasBancarias';

/* FIN-LISTA-CONTA-01 — o campo no cadastro (o escritor único recebe SÓ o que mudou) e a coluna na lista (lida da fonte) */
describe('FIN-LISTA-CONTA-01 — o apelido no cadastro e na lista', () => {
  const CONTA: ContaBancariaCadastro = { id: 'c1', nome_conta: 'Sicredi Lavoura', nome_exibicao: 'Sicredi Lavoura', codigo_conta: '10', tipo_conta: 'cc',
    fazenda_id: 'f1', ativa: true, banco: 'Sicredi', agencia: '0001', numero_conta: '5982', conta_digito: '1', apelido: null, mes_inicio: null, saldo_inicial_oficial: null };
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
    const iConta = tela.indexOf('data-testid="th-conta" ordenar={() => toggleSort(\'conta\')}>Conta<SortIndicator field="conta" /></ThDaLista>');   // FIN-ORDENAR-TODAS-01: ordena
    const iForma = tela.indexOf('passe o mouse na linha: diz o quê)" ordenar={() => toggleSort(\'forma\')}>Forma<SortIndicator field="forma" /></ThDaLista>');
    expect(iDoc).toBeGreaterThan(0);
    expect(iConta).toBeGreaterThan(iDoc);
    expect(iForma).toBeGreaterThan(iConta);
    expect(tela).toContain('const comConta = !(modoIntensivo && contasAmpliado);');
    /* LANC-CONTA-COLUNA-01: a célula lê a conta DO LANÇAMENTO (entrada = destino; transferência = origem → destino) — o apelido continua vindo do mapa */
    expect(tela).toContain('const c = textoDaConta(l, contaDaColuna);');
    expect(tela).toContain('title={c.titulo} data-testid="celula-conta">{c.texto}</td>');
    expect(tela).toContain('apelido: apelidoDaConta({ nome, tipo: c.tipo_conta, banco: c.banco, numero: c.numero_conta, apelido: c.apelido ?? null })');
  });
});
