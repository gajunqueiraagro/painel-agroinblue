/**
 * CONTAS-TITULAR-COLUNA-01 (Gabriel 05/12 06:46; Chat 06:50) — o TITULAR na lista de Contas bancárias: fonte única (titular_nome/_documento,
 * gravados pela fn_fiscal_conta_titular_gravar), vazio = "falta", caixa = "—", documento SEMPRE mascarado (lista, title, Exportar e a ficha),
 * filtro múltiplo pelo documento (sem ele, pelo nome) + "sem titular", e a coluna nunca some ao estreitar.
 */
import { describe, expect, it } from 'vitest';
import {
  colunasDaListaEscondidas, documentoMascarado, filtrarContas, opcoesDeTitular, titularNaLista, TITULAR_VAZIO, type ContaBancariaCadastro,
} from './contasBancarias';
import { linhasDaExportacao } from '@/components/financeiro-v2/ContasExportMenu';
import { documentoNaFicha } from '@/components/financeiro-v2/FichaDaContaVer';

const base: ContaBancariaCadastro = { id: 'a', cliente_id: 'cli', nome_conta: 'Conta', nome_exibicao: null, codigo_conta: '01', tipo_conta: 'cc',
  fazenda_id: 'f1', ativa: true, banco: 'Itaú', agencia: '1', numero_conta: '2', conta_digito: '3', mes_inicio: '2024-01', saldo_inicial_oficial: 0 };
const RITA: ContaBancariaCadastro = { ...base, id: 'r1', titular_nome: 'Rita Produtora Sintética de Nome Comprido', titular_documento: '529.982.247-25' };
const RITA2: ContaBancariaCadastro = { ...base, id: 'r2', titular_nome: 'RITA PRODUTORA SINTETICA', titular_documento: '52998224725' };
const AGRO: ContaBancariaCadastro = { ...base, id: 'p1', titular_nome: 'Agro Sintética Ltda', titular_documento: '12.345.678/0001-95' };
const SEM: ContaBancariaCadastro = { ...base, id: 's1', titular_nome: null, titular_documento: null };
const CAIXA: ContaBancariaCadastro = { ...base, id: 'k1', tipo_conta: 'cc', banco: 'Dinheiro', titular_nome: null, titular_documento: null };

describe('o titular na lista de contas', () => {
  it('T1 o documento sempre mascarado: CPF e CNPJ; outro tamanho não aparece cru', () => {
    expect(documentoMascarado('529.982.247-25')).toBe('***.982.247-**');
    expect(documentoMascarado('12345678000195')).toBe('**.345.678/0001-**');
    expect(documentoMascarado('12345')).toBe('');
    expect(documentoNaFicha('12.345.678/0001-95')).toBe('**.345.678/0001-**');
  });
  it('T2 nome + documento mascarado no title; vazio = "falta"; caixa = "—" (não se aplica)', () => {
    expect(titularNaLista(RITA)).toMatchObject({ nome: 'Rita Produtora Sintética de Nome Comprido', title: 'Rita Produtora Sintética de Nome Comprido · ***.982.247-**', falta: false });
    expect(titularNaLista(SEM)).toMatchObject({ nome: 'falta', falta: true, chave: TITULAR_VAZIO });
    expect(titularNaLista(CAIXA)).toMatchObject({ nome: '—', naoSeAplica: true, falta: false });
    expect(JSON.stringify(titularNaLista(RITA))).not.toContain('52998224725');
  });
  it('T3 o filtro: uma opção por titular (pelo documento, o mesmo CPF com grafias diferentes = um) + "sem titular"; filtra as linhas', () => {
    const contas = [RITA, RITA2, AGRO, SEM, CAIXA];
    const op = opcoesDeTitular(contas);
    expect(op.map(o => o.label)).toEqual(['Agro Sintética Ltda', 'Rita Produtora Sintética de Nome Comprido', 'Sem titular (falta)']);
    expect(JSON.stringify(op)).not.toMatch(/52998224725|12345678000195/);
    const f = { busca: '', segmento: 'todas' as const, fazendaId: null, mostrarInativas: false };
    expect(filtrarContas(contas, { ...f, titulares: [titularNaLista(RITA).chave] }).map(c => c.id)).toEqual(['r1', 'r2']);
    expect(filtrarContas(contas, { ...f, titulares: [TITULAR_VAZIO] }).map(c => c.id)).toEqual(['s1', 'k1']);
    expect(filtrarContas(contas, { ...f, titulares: [] })).toHaveLength(5);
  });
  it('T4 a coluna Titular nunca some: a 800 px saem Fazenda, Agência e Open Finance; no celular (580) sai também o Banco; o Titular fica', () => {
    expect([...colunasDaListaEscondidas(800, true)].sort()).toEqual(['agencia', 'fazenda', 'openFinance']);
    const s = colunasDaListaEscondidas(580, true);
    expect([...s].sort()).toEqual(['agencia', 'banco', 'fazenda', 'openFinance']);
    expect([...s]).not.toContain('titular');
  });
  it('T5 o Exportar leva a coluna Titular logo depois do nome, com o documento mascarado', () => {
    const [l1, l2] = linhasDaExportacao([RITA, SEM], [], () => '');
    expect(l1[2]).toBe('Rita Produtora Sintética de Nome Comprido · ***.982.247-**');
    expect(l2[2]).toBe('falta');
    expect(l1.join(' ')).not.toContain('529.982.247-25');
  });
});
