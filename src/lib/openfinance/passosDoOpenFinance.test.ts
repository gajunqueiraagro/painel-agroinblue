/**
 * OF-TELA-ORDEM-01 — as regras puras do modal único (dados SINTÉTICOS).
 *   Q1 faltas da ficha + o pedido do pagador (nada digitado) · Q2 o pagador: deste / ligável / de outro / nenhum · Q3 a conta do cadastro no
 *   formato da borda (código do banco, agência-dígito, conta-dígito) · Q4 os 5 passos na ordem, bloqueado diz o porquê, o passo que abre ·
 *   Q5 as contas no banco (termo assinado × TecnoSpeed) · Q6 os termos do titular (assinado, aberto, contas liberadas) · Q7 (de F5) as
 *   leituras da chave e do estado (`tecnospeedTela`)
 */
import { describe, expect, it } from 'vitest';
import {
  contaParaTecnoSpeed, contasDoTitular, contasNoBanco, estadoDosPassos, faltasDoCadastro, pagadorDoTitular, passoAberto, pedidoDoPagador,
  termosDoTitular, titularDaLinha, type ContaDoTitular, type EntradaDosPassos, type PagadorDoOF, type TermoDoTitular, type TitularDoOF,
} from './passosDoOpenFinance';
import { autopreenchidoPeloNavegador, fraseDaChave, pagadoresDaTecnoSpeed, recusaDaChave, rotuloDoEstado } from './tecnospeedTela';

const PF: TitularDoOF = { id: 't1', nome: 'Produtora Sintética', documento: '52998224725', rua: 'Rodovia MS-040, km 128', numero: 's/n', bairro: 'Zona Rural',
  municipio: 'Cidade Exemplo', uf: 'MS', cep: '79690-000', ibge: '5000000', repNome: null, repCpf: null, repCargo: null };
const PJ: TitularDoOF = { ...PF, id: 't2', nome: 'Agropecuária Sintética Ltda', documento: '12345678000195', bairro: null, repNome: 'Sócia Sintética', repCpf: '11144477735', repCargo: 'sócia-administradora' };
const conta = (id: string, doc: string, x: Partial<ContaDoTitular> = {}): ContaDoTitular => ({ id, nome: `Conta ${id}`, banco: 'Itaú', agencia: '0471', numero: '12345', digito: '6', fazendaId: null, titularDocumento: doc, ...x });
const pag = (x: Partial<PagadorDoOF> = {}): PagadorDoOF => ({ id: 'g1', titularId: null, documentoTipo: 'cpf', final4: '4725', cadastradoEm: '2026-12-05T10:20:00Z', chaveEm: null, ambiente: 'producao', nome: 'Produtora Sintética', ...x });
const termo = (x: Partial<TermoDoTitular> = {}): TermoDoTitular => ({ id: 'ta', titularId: 't1', canal: 'link', criadoEm: '2026-12-05T09:00:00Z', expiraEm: '2026-12-12T09:00:00Z', abertoEm: null,
  aberturas: 0, assinadoEm: null, nomeConfere: null, substituidoEm: null, contasIds: ['c1'], nContas: 1, pdf: false, ...x });
const AGORA = Date.parse('2026-12-05T12:00:00Z');

describe('OF-TELA-ORDEM-01 — os passos do Open Finance', () => {
  it('Q1 faltas da ficha e o pedido do pagador vindo do cadastro', () => {
    expect(faltasDoCadastro(PF)).toEqual([]);
    expect(pedidoDoPagador(PF)).toEqual({ nome: 'Produtora Sintética', documento: '52998224725',
      endereco: { rua: 'Rodovia MS-040, km 128', numero: 's/n', bairro: 'Zona Rural', cidade: 'Cidade Exemplo', uf: 'MS', cep: '79690000' } });
    expect(faltasDoCadastro(PJ)).toEqual(['bairro']);
    expect(pedidoDoPagador(PJ)).toBeNull();
    expect(faltasDoCadastro({ ...PF, documento: '123', rua: null, numero: null, municipio: null, uf: 'Mato', cep: '7969' })).toEqual(['CPF/CNPJ', 'endereço', 'número', 'município', 'UF', 'CEP']);
    expect(titularDaLinha({ id: 'x', nome: 'N', documento: '529.982.247-25', ativo: false })).toBeNull();
    expect(titularDaLinha({ id: 'x', nome: 'N', documento: '529.982.247-25', cod_municipio_ibge: '5007554' })?.documento).toBe('52998224725');
  });

  it('Q2 o pagador: deste titular, ligável pelo documento, de outro titular, nenhum', () => {
    expect(pagadorDoTitular(PF, [], [PF]).tipo).toBe('nenhum');
    expect(pagadorDoTitular(PF, [pag({ titularId: 't1' })], [PF]).tipo).toBe('deste');
    expect(pagadorDoTitular(PF, [pag()], [PF]).tipo).toBe('ligar');
    expect(pagadorDoTitular(PF, [pag({ final4: '9999' })], [PF]).tipo).toBe('de_outro');
    const outro = pagadorDoTitular(PJ, [pag({ titularId: 't1' })], [PF, PJ]);
    expect(outro.tipo === 'de_outro' && outro.nomeDoOutro).toBe('Produtora Sintética');
  });

  it('Q3 a conta do cadastro no formato da borda: o código pelo nome curto, agência e conta com dígito separados', () => {
    const bancos = [{ codigo_banco: '341', nome_curto: 'Itaú' }, { codigo_banco: '001', nome_curto: 'BB' }, { codigo_banco: '000', nome_curto: 'Dinheiro' }];
    expect(contaParaTecnoSpeed(conta('c1', ''), bancos)).toEqual({ ok: true, banco: '341', agencia: '0471', agenciaDigito: null, conta: '12345', contaDigito: '6' });
    expect(contaParaTecnoSpeed(conta('c2', '', { banco: 'BB', agencia: '2301-7', numero: '77889-0', digito: null }), bancos))
      .toEqual({ ok: true, banco: '001', agencia: '2301', agenciaDigito: '7', conta: '77889', contaDigito: '0' });
    expect(contaParaTecnoSpeed(conta('c3', '', { banco: '748' }), bancos)).toMatchObject({ ok: true, banco: '748' });
    expect(contaParaTecnoSpeed(conta('c4', '', { banco: 'Dinheiro' }), bancos)).toEqual({ ok: false, falta: 'o banco da conta (Cadastros › Contas bancárias)' });
    expect(contaParaTecnoSpeed(conta('c5', '', { agencia: null }), bancos)).toEqual({ ok: false, falta: 'a agência da conta' });
    expect(contasDoTitular([conta('a', '52998224725'), conta('b', '12345678000195'), conta('c', '')], PF)).toMatchObject({ deOutros: 2 });
  });

  it('Q4 os 5 passos NA ORDEM: o bloqueado diz o que falta antes; o que abre é o 1º a fazer', () => {
    const base: EntradaDosPassos = { titular: PF, nDele: 10, nMarcadas: 10, assinado: null, aberto: null, pagador: { tipo: 'nenhum' }, faltas: [], linhas: [] };
    const p0 = estadoDosPassos(base);
    expect(p0.map(p => [p.n, p.estado])).toEqual([[1, 'a_fazer'], [2, 'a_fazer'], [3, 'bloqueado'], [4, 'bloqueado'], [5, 'bloqueado']]);
    expect(p0[2].frase).toContain('termo ainda não foi assinado');
    expect(passoAberto(p0)).toBe(1);
    expect(p0[0].frase).toBe('10 marcadas de 10 contas para o termo.');
    expect(estadoDosPassos({ ...base, nMarcadas: 0 })[0].frase).toBe('Marque as contas que entram no termo (10 contas do titular).');
    /* o termo já preparado (aguardando o titular): o passo 1 está feito e o 2 é o que abre */
    const comAberto = estadoDosPassos({ ...base, aberto: termo({ nContas: 10 }) });
    expect(comAberto.slice(0, 2).map(p => p.estado)).toEqual(['feito', 'a_fazer']);
    expect(comAberto[0].frase).toBe('10 contas no termo enviado');
    expect(comAberto[1].frase).toBe('Aguardando o titular assinar (vale até 12/12/2026 06:00).');
    expect(passoAberto(comAberto)).toBe(2);
    expect(estadoDosPassos({ ...base, titular: null })[0].frase).toBe('Escolha o titular no topo.');
    expect(estadoDosPassos({ ...base, nMarcadas: 0 })[1]).toMatchObject({ estado: 'bloqueado', frase: 'Marque as contas no passo 1.' });
    const assinado = termo({ assinadoEm: '2026-12-05T10:05:00Z', nomeConfere: true, nContas: 10 });
    const p1 = estadoDosPassos({ ...base, assinado, faltas: ['bairro'] });
    expect(p1.map(p => p.estado)).toEqual(['feito', 'feito', 'a_fazer', 'bloqueado', 'bloqueado']);
    expect(p1[2].frase).toBe('Falta no cadastro: bairro.');
    expect(passoAberto(p1)).toBe(3);
    const deOutro = estadoDosPassos({ ...base, assinado, pagador: { tipo: 'de_outro', pagador: pag({ titularId: 't9' }), nomeDoOutro: 'Outro Sintético' } });
    expect(deOutro[2]).toMatchObject({ estado: 'bloqueado', frase: 'Este cliente já tem o pagador de Outro Sintético (hoje é um por cliente).' });
    const comChave = estadoDosPassos({ ...base, assinado, pagador: { tipo: 'deste', pagador: pag({ titularId: 't1', chaveEm: '2026-12-05T10:31:00Z' }) } });
    expect(comChave.map(p => p.estado)).toEqual(['feito', 'feito', 'feito', 'feito', 'a_fazer']);
    expect(comChave[3].frase).toContain('produção');
    expect(passoAberto(comChave)).toBe(5);
  });

  it('Q5 as contas no banco: só as do termo assinado; criada na TecnoSpeed = o estado dela; senão "a criar"', () => {
    const contas = [conta('c1', '52998224725'), conta('c2', '52998224725'), conta('c3', '52998224725')];
    const linhas = contasNoBanco(contas, ['c1', 'c2'], [{ id: 'p1', contaBancariaId: 'c1', estado: 'PENDENTE_ATIVACAO', consultadoEm: null, tipo: 'BANK' }]);
    expect(linhas.map(l => [l.conta.id, l.estado])).toEqual([['c1', 'aguardando'], ['c2', 'a_criar']]);
    expect(contasNoBanco(contas, ['c1'], [{ id: 'p1', contaBancariaId: 'c1', estado: 'ATIVO', consultadoEm: null, tipo: 'BANK' }])[0].estado).toBe('ativo');
  });

  it('Q6 os termos DO TITULAR: o assinado mais novo, o aberto vivo e a união das contas liberadas', () => {
    const t = termosDoTitular([
      termo({ id: 'a', assinadoEm: '2026-12-04T10:00:00Z', contasIds: ['c1'], criadoEm: '2026-12-04T09:00:00Z' }),
      termo({ id: 'b', assinadoEm: '2026-12-05T10:00:00Z', contasIds: ['c2'], criadoEm: '2026-12-05T09:00:00Z' }),
      termo({ id: 'c', criadoEm: '2026-12-05T11:00:00Z' }),
      termo({ id: 'd', titularId: 't2', assinadoEm: '2026-12-05T10:00:00Z', contasIds: ['c9'] }),
      termo({ id: 'e', criadoEm: '2026-11-01T11:00:00Z', expiraEm: '2026-11-08T11:00:00Z' }),
    ], 't1', AGORA);
    expect(t.assinado?.id).toBe('b');
    expect(t.aberto?.id).toBe('c');
    expect(t.liberadas.sort()).toEqual(['c1', 'c2']);
    expect(t.lista.map(x => x.id)).toEqual(['c', 'b', 'a', 'e']);
  });

  it('Q7 (de OF-TECNOSPEED-F5) a chave e o estado em palavras; o autopreenchimento e a cara de login recusados', () => {
    const [p] = pagadoresDaTecnoSpeed([{ id: 'p1', ambiente: 'homologacao', nome: 'Fazenda Sintética', documento_tipo: 'cpf', documento_final4: '4321' }]);
    expect(p.documento).toBe('CPF final 4321');
    expect(fraseDaChave(null)).toContain('cadastre o pagador');
    expect(rotuloDoEstado('PENDENTE_ATIVACAO').rotulo).toBe('aguardando o titular');
    expect(rotuloDoEstado('active').rotulo).toBe('ativo');
    const el = (sim: boolean) => ({ matches: (q: string) => sim && q === ':-webkit-autofill' });
    expect(autopreenchidoPeloNavegador(el(true), () => ({ matches: () => false }))).toBe(true);
    expect(autopreenchidoPeloNavegador(el(true), () => ({ matches: () => true }))).toBe(false);
    expect(recusaDaChave({ clientId: 'a@b.com', clientSecret: 'x'.repeat(40), emailDoLogin: null, autopreenchido: false })).toContain('parece o seu login');
    expect(recusaDaChave({ clientId: 'id-1', clientSecret: 'curta77', emailDoLogin: null, autopreenchido: false })).toContain('parece uma senha pessoal');
    expect(recusaDaChave({ clientId: 'id-1', clientSecret: 'x'.repeat(40), emailDoLogin: 'a@b.com', autopreenchido: false })).toBeNull();
  });
});
