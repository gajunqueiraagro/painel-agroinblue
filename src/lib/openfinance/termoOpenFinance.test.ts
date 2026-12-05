/**
 * OF-TERMO-01 — a regra do texto do termo (`_shared/of/termo.ts`), a MESMA da página do celular e do PDF. Dados SINTÉTICOS.
 *   R1 preencher: PF (representante "não se aplica"), PJ (o representante e o cargo), as contas na tabela, campo desconhecido = "—"
 *   R2 blocos: título, parágrafo com **negrito**, item, tabela (a linha "|---|" separa), itálico
 *   R3 IP parcial (v4 sem o último octeto; v6 nos 4 primeiros grupos; lixo = nulo) · R4 evidências em Brasília, CPF só o final, nome que não confere dito
 */
import { describe, expect, it } from 'vitest';
import { blocosDoTermo, caminhoDoPdf, dataHoraBrasilia, ipParcial, linhasDasEvidencias, preencherTermo } from '../../../supabase/functions/_shared/of/termo';

const TEXTO = '# Termo\n\n**Cliente:** {{cliente_nome}}, CPF/CNPJ {{cliente_documento}}, em {{cliente_endereco}}, representado por {{representante}}.\n\n'
  + '- leitura;\n- sem pagamento.\n\n{{contas_tabela}}\n\n**Cliente:** {{assinante_nome}} — {{assinante_documento}} {{campo_novo}}\n\n*Modelo de referência.*';
const PF = { titular_nome: 'Rita Sintética', titular_documento_mascarado: '***.982.247-**', titular_endereco: 'Fazenda Sintética, s/n, Zona Rural · Cidade/MS',
  assinante_nome: 'Rita Sintética', contas: [{ banco: '341', agencia: '0471', conta: '1234-6', tipo: 'cc' }] };

describe('OF-TERMO-01 — o texto do termo', () => {
  it('R1 preencher PF e PJ; as contas na tabela; campo desconhecido = —', () => {
    const t = preencherTermo(TEXTO, PF);
    expect(t).toContain('**Cliente:** Rita Sintética, CPF/CNPJ \\*\\*\\*.982.247-\\*\\*, em Fazenda Sintética, s/n, Zona Rural · Cidade/MS, representado por não se aplica (pessoa física).');
    expect(t).toContain('| 341 | 0471 | 1234-6 | Conta corrente | Rita Sintética (\\*\\*\\*.982.247-\\*\\*) |');
    expect(t).toContain('Rita Sintética — \\*\\*\\*.982.247-\\*\\* —');
    expect(t).not.toContain('{{');
    const j = preencherTermo(TEXTO, { ...PF, titular_nome: 'Agro Sintética Ltda', titular_documento_mascarado: '11.222.333/0001-81', assinante_nome: 'Representante Sintético',
      representado: { nome: 'Agro Sintética Ltda', cnpj: '11.222.333/0001-81', representante: 'Representante Sintético', cargo: 'sócio-administrador' } });
    expect(j).toContain('representado por Representante Sintético, sócio-administrador.');
    expect(j).toContain('Representante Sintético — CPF do representante, conferido no aceite');
  });
  it('R2 os blocos do markdown do doc', () => {
    const b = blocosDoTermo(preencherTermo(TEXTO, PF));
    expect(b.map(x => x.tipo)).toEqual(['titulo', 'paragrafo', 'item', 'item', 'tabela', 'paragrafo', 'paragrafo']);
    /* o CPF mascarado (com "**") NÃO vira negrito: o texto volta literal */
    expect(b[1]).toEqual({ tipo: 'paragrafo', italico: false, trechos: [{ texto: 'Cliente:', negrito: true },
      { texto: ' Rita Sintética, CPF/CNPJ ***.982.247-**, em Fazenda Sintética, s/n, Zona Rural · Cidade/MS, representado por não se aplica (pessoa física).', negrito: false }] });
    expect(b[4]).toMatchObject({ tipo: 'tabela', cabecalho: ['Banco', 'Agência', 'Conta / final do cartão', 'Tipo', 'Titular (CPF/CNPJ)'], linhas: [['341', '0471', '1234-6', 'Conta corrente', 'Rita Sintética (***.982.247-**)']] });
    expect(b[6]).toMatchObject({ tipo: 'paragrafo', italico: true, trechos: [{ texto: 'Modelo de referência.' }] });
  });
  it('R3 o endereço de rede sem o último pedaço', () => {
    expect(ipParcial('187.10.20.33, 10.0.0.1')).toBe('187.10.20.0');
    expect(ipParcial('2804:14c:5b:1:aaaa:bbbb:cccc:dddd')).toBe('2804:14c:5b:1::');
    expect(ipParcial('')).toBeNull();
    expect(ipParcial('lixo')).toBeNull();
  });
  it('R4 as evidências: Brasília, CPF só o final, nome que não confere dito; o caminho do PDF sem dado pessoal', () => {
    expect(dataHoraBrasilia('2026-12-04T23:05:09Z')).toBe('04/12/2026 20:05:09 (Brasília)');
    const l = new Map(linhasDasEvidencias({ protocolo: 'p-1', versao: 2, texto_md5: 'abc', canal: 'link', criado_em: '2026-12-04T20:00:00Z', aberturas: 2,
      aberto_em: '2026-12-04T21:00:00Z', assinado_em: '2026-12-04T21:05:00Z', nome_digitado: 'Rita Souza', nome_confere: false, cpf_final4: '4725',
      ip_parcial: '187.10.20.0', user_agent: 'celular', assinante_nome: 'Rita Sintética' }));
    expect(l.get('CPF informado no aceite')).toBe('final 4725 (conferido com o cadastro)');
    expect(l.get('Nome informado no aceite')).toBe('Rita Souza (diferente do cadastro)');
    expect(l.get('Aberto em')).toBe('04/12/2026 18:00:00 (Brasília) · 2 abertura(s)');
    expect(l.get('E-mail para onde o link foi enviado')).toBe('— (não enviado por e-mail)');
    expect(caminhoDoPdf('cli', 'p-1')).toBe('openfinance/termos/cli/p-1.pdf');
  });
});
