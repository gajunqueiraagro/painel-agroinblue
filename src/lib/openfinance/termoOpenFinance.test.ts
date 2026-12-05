/**
 * OF-TERMO-01 — a regra do texto do termo (`_shared/of/termo.ts`), a MESMA da página do celular e do PDF. Dados SINTÉTICOS.
 *   R1 preencher: PF (representante "não se aplica"), PJ (o representante e o cargo), as contas na tabela, campo desconhecido = "—"
 *   R2 blocos: título, parágrafo com **negrito**, item, tabela (a linha "|---|" separa), itálico
 *   R3 IP parcial (v4 sem o último octeto; v6 nos 4 primeiros grupos; lixo = nulo) · R4 evidências em Brasília, CPF só o final, nome que não confere dito
 *   R5 (OF-TERMO-V3) `{{representacao}}` só na PJ; `{{assinatura_cliente}}` PF × PJ (razão, CNPJ, representada por, CPF mascarado); o item 6 com "código · nome"
 *   R6 a TRAVA `restosDoModelo`: "[…]", "☐", "não se aplica", "{{ }}", "conferido no aceite", "preencher" (o v2 da PF e da PJ reprovam; o v3 passa)
 */
import { describe, expect, it } from 'vitest';
import { blocosDoTermo, caminhoDoPdf, dataHoraBrasilia, ipParcial, linhasDasEvidencias, preencherTermo, restosDoModelo } from '../../../supabase/functions/_shared/of/termo';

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

  /* OF-TERMO-V3 — o trecho do item 1 e da assinatura como estão na versão 3 (md5 55435898…) e como estavam na 2 */
  const V3 = '**Cliente (titular das contas):** {{cliente_nome}}, CPF/CNPJ {{cliente_documento}}, com endereço em {{cliente_endereco}}{{representacao}}.\n\n'
    + 'Nesse caso, a AGROinBLUE encerra o acesso em até 5 (cinco) dias úteis.\n\n{{contas_tabela}}\n\n**Cliente:** {{assinatura_cliente}}\n\n'
    + '**AGROinBLUE:** Gabriel F. de Rezende Junqueira — CNPJ 34.053.649/0001-92';
  const V2 = '**Cliente (titular das contas):** {{cliente_nome}}, CPF/CNPJ {{cliente_documento}}, com endereço em {{cliente_endereco}}, neste ato representado por {{representante}}.\n\n'
    + 'Nesse caso, a AGROinBLUE encerra o acesso em até [5] dias úteis.\n\n**Opcional (preencher só se aplicável):** o Cliente autoriza [nome do responsável na AGROinBLUE] ☐ Sim ☐ Não\n\n'
    + '**Cliente:** {{assinante_nome}} — CPF/CNPJ {{assinante_documento}}\n\n**AGROinBLUE:** [nome do representante]';
  const PJ = { ...PF, titular_nome: 'Agro Sintética Ltda', titular_documento_mascarado: '11.222.333/0001-81', assinante_nome: 'Representante Sintético',
    representado: { nome: 'Agro Sintética Ltda', cnpj: '11.222.333/0001-81', representante: 'Representante Sintético', cargo: 'sócio-administrador' },
    representante_cpf_mascarado: '***.111.444-**' };
  const BANCOS = [{ codigo_banco: '001', nome_banco: 'Banco do Brasil', nome_curto: 'BB' }, { codigo_banco: '341', nome_banco: 'Itaú Unibanco', nome_curto: 'Itaú' }];

  it('R5 (V3) a cláusula do representante SÓ na PJ; na PF o item 1 termina no endereço', () => {
    const pf = preencherTermo(V3, PF);
    expect(pf).toContain('com endereço em Fazenda Sintética, s/n, Zona Rural · Cidade/MS.\n');
    expect(pf).not.toMatch(/representado|não se aplica/);
    expect(preencherTermo(V3, PJ)).toContain('com endereço em Fazenda Sintética, s/n, Zona Rural · Cidade/MS, neste ato representado por Representante Sintético, sócio-administrador.');
    expect(pf).toContain('**AGROinBLUE:** Gabriel F. de Rezende Junqueira — CNPJ 34.053.649/0001-92');
    /* a linha de assinatura do Cliente: PF com o CPF; PJ com razão, CNPJ, "representada por" e o CPF MASCARADO do representante */
    expect(pf).toContain('**Cliente:** Rita Sintética — CPF \\*\\*\\*.982.247-\\*\\*');
    expect(preencherTermo(V3, PJ)).toContain('**Cliente:** Agro Sintética Ltda — CNPJ 11.222.333/0001-81, representada por Representante Sintético (CPF \\*\\*\\*.111.444-\\*\\*)');
    /* o item 6: o banco como "código · nome" (o cadastro grava o nome curto ou o código) */
    const comBanco = preencherTermo(V3, { ...PF, bancos: BANCOS, contas: [{ banco: 'Itaú', agencia: '0471', conta: '1234-6', tipo: 'cc' }, { banco: '001', agencia: '2301', conta: '7788-9', tipo: 'cc' }] });
    expect(comBanco).toContain('| 341 · Itaú Unibanco | 0471 |');
    expect(comBanco).toContain('| 001 · Banco do Brasil | 2301 |');
  });

  it('R6 (V3) a TRAVA: sobrou "[…]", "☐" ou "não se aplica" = o termo não sai; o v3 preenchido passa (PF e PJ)', () => {
    expect(restosDoModelo(preencherTermo(V3, PF))).toEqual([]);
    expect(restosDoModelo(preencherTermo(V3, PJ))).toEqual([]);
    expect(restosDoModelo(preencherTermo(V2, PF)).sort()).toEqual(['[5]', '[nome do representante]', '[nome do responsável na AGROinBLUE]', 'não se aplica', 'preencher', '☐'].sort());
    /* o texto de INSTRUÇÃO que vazava na assinatura da PJ (v2) também reprova */
    expect(restosDoModelo(preencherTermo(V2, PJ))).toContain('conferido no aceite');
    expect(restosDoModelo('sobrou {{campo}}')).toEqual(['{{', '}}']);
    expect(restosDoModelo('texto com ] solto')).toEqual([']']);
    expect(restosDoModelo('Não se aplica')).toEqual(['Não se aplica']);
    expect(restosDoModelo('CPF \\*\\*\\*.982.247-\\*\\* e **negrito**')).toEqual([]);
  });
});

