/**
 * OF-TERMO-01 — as regras de tela do termo. Dados SINTÉTICOS.
 *   S1 um texto por situação: aguardando (com aberturas no link), assinado (nome diferente = âmbar), substituído, vencido
 *   S2 só as contas do produtor entram (documento com ou sem pontuação); sem produtor = nenhuma
 *   S3 o caminho da página pública (48 hex; qualquer outra coisa = nulo) · S4 a linha do banco sem cast
 */
import { describe, expect, it } from 'vitest';
import { caminhoDoTermo, contaDoCadastro, contasDoProdutor, situacaoDoTermo, termoDaLinha, tokenDoCaminho, type TermoDaLista } from './termoTela';

const AGORA = Date.parse('2026-12-04T20:00:00Z');
const BASE: TermoDaLista = { id: 't1', canal: 'link', criado_em: '2026-12-04T18:00:00Z', expira_em: '2026-12-11T18:00:00Z', aberto_em: null, aberturas: 0,
  assinado_em: null, nome_confere: null, substituido_em: null, contas: 2, pdf: false };
const TOK = 'a'.repeat(48);

describe('OF-TERMO-01 — a tela do termo', () => {
  it('S1 um texto por situação', () => {
    expect(situacaoDoTermo(BASE, AGORA)).toMatchObject({ rotulo: 'Aguardando o titular', vivo: true });
    expect(situacaoDoTermo({ ...BASE, aberto_em: '2026-12-04T19:00:00Z', aberturas: 2 }, AGORA).rotulo).toBe('Aguardando o titular · aberto 2×');
    expect(situacaoDoTermo({ ...BASE, canal: 'presencial', aberto_em: '2026-12-04T19:00:00Z', aberturas: 1 }, AGORA).rotulo).toBe('Aguardando o titular');
    expect(situacaoDoTermo({ ...BASE, assinado_em: '2026-12-04T19:30:00Z', nome_confere: true }, AGORA)).toMatchObject({ rotulo: 'Assinado 04/12/2026 16:30', cor: 'text-emerald-700', vivo: false });
    expect(situacaoDoTermo({ ...BASE, assinado_em: '2026-12-04T19:30:00Z', nome_confere: false }, AGORA)).toMatchObject({ rotulo: 'Assinado 04/12/2026 16:30 · nome diferente do cadastro', cor: 'text-amber-700' });
    expect(situacaoDoTermo({ ...BASE, substituido_em: '2026-12-04T19:00:00Z' }, AGORA).rotulo).toBe('Substituído por um mais novo');
    expect(situacaoDoTermo({ ...BASE, expira_em: '2026-12-04T19:59:00Z' }, AGORA)).toMatchObject({ rotulo: 'Vencido (7 dias)', vivo: false });
  });
  it('S2 só as contas do produtor entram', () => {
    const contas = [
      contaDoCadastro({ id: 'c1', tipo_conta: 'cc', nome_conta: 'Itaú', banco: '341', agencia: '0471', numero_conta: '1234', conta_digito: '6', titular_documento: '52998224725' }),
      contaDoCadastro({ id: 'c2', tipo_conta: 'cc', nome_exibicao: 'BB do Outro', titular_documento: '111.444.777-35' }),
      contaDoCadastro({ id: 'c3', tipo_conta: 'cc', nome_conta: 'Sem titular' }),
    ].filter((c): c is NonNullable<typeof c> => !!c);
    expect(contaDoCadastro({ id: 'c4', tipo_conta: 'cartao', nome_conta: 'Cartão' })).toBeNull();
    expect(contas[0]).toMatchObject({ nome: 'Itaú', conta: '1234-6' });
    const r = contasDoProdutor(contas, '529.982.247-25');
    expect(r.dele.map(c => c.id)).toEqual(['c1']);
    expect(r.outras.map(c => c.id)).toEqual(['c2', 'c3']);
    expect(contasDoProdutor(contas, null).dele).toEqual([]);
  });
  it('S3 o caminho da página pública', () => {
    expect(tokenDoCaminho(`/termo/${TOK}`)).toBe(TOK);
    expect(tokenDoCaminho(`/termo/${TOK}/`)).toBe(TOK);
    expect(tokenDoCaminho('/termo/abc')).toBeNull();
    expect(tokenDoCaminho(`/x/termo/${TOK}`)).toBeNull();
    expect(caminhoDoTermo('https://app.exemplo.com/', TOK)).toBe(`https://app.exemplo.com/termo/${TOK}`);
  });
  it('S4 a linha do banco sem cast; sem id/datas = descartada', () => {
    expect(termoDaLinha({ id: 'x', canal: 'presencial', criado_em: BASE.criado_em, expira_em: BASE.expira_em, contas: [{}, {}, {}], pdf_path: 'p', aberturas: 1 }))
      .toMatchObject({ canal: 'presencial', contas: 3, pdf: true, aberturas: 1 });
    expect(termoDaLinha({ id: 'x' })).toBeNull();
  });
});
